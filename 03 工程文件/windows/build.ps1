param([switch]$Verify, [ValidateRange(0,65534)][int]$Revision = 1)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$work = '.build\win'
New-Item -ItemType Directory -Force -Path $work | Out-Null
$compiler = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$sdk = '1.0.2903.40'
$hash = 'EF128016DD1E51C59178C827ED5B8AA3322C57AFA8675D930F8109505542AD74'
$package = "$work\webview-$sdk.nupkg"
if (!(Test-Path -LiteralPath $package)) {
    Invoke-WebRequest -UseBasicParsing -Uri "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$sdk/microsoft.web.webview2.$sdk.nupkg" -OutFile $package
}
if ((Get-FileHash $package).Hash -ne $hash) { throw 'WebView2 SDK hash mismatch' }
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [IO.Compression.ZipFile]::OpenRead((Resolve-Path $package))
try {
    foreach ($item in @('LICENSE.txt','NOTICE.txt','build/native/x64/WebView2Loader.dll',
                        'lib/net462/Microsoft.Web.WebView2.Core.dll','lib/net462/Microsoft.Web.WebView2.WinForms.dll')) {
        $entry = $archive.GetEntry($item)
        [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, (Join-Path $PWD "$work\$($entry.Name)"), $true)
    }
} finally { $archive.Dispose() }
& node build.cjs
if ($LASTEXITCODE) { throw 'Game build failed' }
$manifest = Get-Content android/AndroidManifest.xml -Raw -Encoding utf8
$wire = Get-Content android/LocalDuel.java -Raw -Encoding utf8
if ($manifest -notmatch 'versionName="(\d+\.\d+\.\d+)"') { throw 'Missing Android release' }
$release = $Matches[1]
if ($wire -notmatch 'String VERSION = "(AXIOM-\d+)"') { throw 'Missing Android protocol' }
$protocol = $Matches[1]
if ($protocol -ne ('AXIOM-' + $release.Replace('.',''))) { throw 'Android protocol/release mismatch' }
@"
using System.Reflection;
[assembly: AssemblyProduct("Axiom Duel Windows")]
[assembly: AssemblyTitle("公理之外")]
[assembly: AssemblyVersion("$release.$Revision")]
[assembly: AssemblyFileVersion("$release.$Revision")]
namespace AxiomDuel {
    static class Build {
        internal const string Release = "$release";
        internal const string Sdk = "WebView2-$sdk";
        internal const string Protocol = "$protocol";
    }
}
"@ | Set-Content "$work\Build.cs" -Encoding utf8
Get-Content LICENSE,assets/LICENSE.md,DISCLAIMER.md -Encoding utf8 | Set-Content "$work\credits.txt" -Encoding utf8

# Encode a 256 px PNG icon from the existing game emblem.
Add-Type -AssemblyName System.Drawing
$image = [Drawing.Image]::FromFile((Resolve-Path 'android/res/drawable-nodpi/emblem.png'))
$icon = New-Object Drawing.Bitmap(256,256)
$graphics = [Drawing.Graphics]::FromImage($icon)
$png = New-Object IO.MemoryStream
$writer = New-Object IO.BinaryWriter([IO.File]::Create((Join-Path $PWD "$work\game.ico")))
try {
    $graphics.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.DrawImage($image, 0, 0, 256, 256)
    $icon.Save($png, [Drawing.Imaging.ImageFormat]::Png)
    $writer.Write([byte[]](0,0,1,0,1,0,0,0,0,0,1,0,32,0))
    $writer.Write([int]$png.Length)
    $writer.Write([int]22)
    $writer.Write($png.ToArray())
} finally {
    $writer.Dispose()
    $graphics.Dispose()
    $icon.Dispose()
    $image.Dispose()
    $png.Dispose()
}
$flags = @('/nologo','/optimize+','/platform:x64','/codepage:65001','/win32manifest:windows\app.manifest',
    "/win32icon:$work\game.ico",'/r:System.Windows.Forms.dll','/r:System.Drawing.dll','/r:Microsoft.CSharp.dll',
    '/resource:play\index.html,game.html','/resource:windows\bridge.js,bridge.js',
    '/resource:windows\pointer.js,pointer.js','/resource:windows\gamepad.js,gamepad.js',"/resource:$work\credits.txt,credits")
$sources = @("$work\Build.cs",'windows\Program.cs','windows\GameWindow.cs','windows\XboxInput.cs','windows\LocalDuel.cs')
foreach ($file in @('Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll','LICENSE.txt','NOTICE.txt')) {
    $flags += "/resource:$work\$file,$file"
    if ($file.StartsWith('Microsoft.')) { $flags += "/reference:$work\$file" }
}
# Keep the compiled EXE away from loose DLLs, including for the verification build.
New-Item -ItemType Directory -Force "$work\bin" | Out-Null
if ($Verify) {
    # Exercise both real transports without advertising on any office adapter.
    $loop = "$work\peer"
    New-Item -ItemType Directory -Force $loop | Out-Null
    $wire.Replace('ip.isSiteLocalAddress() || ip.isLinkLocalAddress()', 'ip.isLoopbackAddress()').
        Replace('Collections.list(NetworkInterface.getNetworkInterfaces())','Collections.<NetworkInterface>emptyList()').
        Replace('new byte[]{-1,-1,-1,-1}', 'new byte[]{127,0,0,1}').
        Replace('new InetSocketAddress(PORT)', 'new InetSocketAddress("127.0.0.1",PORT)').
        Replace('new InetSocketAddress(BEACON)', 'new InetSocketAddress("127.0.0.1",BEACON)') |
        Set-Content "$loop\LocalDuel.java" -Encoding ascii
    $jdk = (Get-ChildItem .build/jdk-17* -Directory | Select-Object -First 1).FullName + '\bin'
    & "$jdk\javac.exe" -encoding UTF-8 -d $loop "$loop\LocalDuel.java" windows/tests/Peer.java
    if ($LASTEXITCODE) { throw 'Java verification peer failed to build' }
    $env:DUEL_JAVA = "$jdk\java.exe"
    $transport = Get-Content windows/LocalDuel.cs -Raw -Encoding utf8
    $transport.Replace('IPAddress.Any','IPAddress.Loopback').Replace('IPAddress.Broadcast','IPAddress.Loopback').
        Replace('NetworkInterface.GetAllNetworkInterfaces()', 'new NetworkInterface[0]').
        Replace('var b = ip.GetAddressBytes();','var b = ip.GetAddressBytes(); if (IPAddress.IsLoopback(ip)) return true;') |
        Set-Content "$loop\LocalDuel.cs" -Encoding utf8
    $sources = $sources -replace '^windows\\LocalDuel.cs$',"$loop\LocalDuel.cs"
    $output = "$work\bin\Check.exe"
    $flags += @('/define:VERIFY','/target:exe')
    $sources += 'windows\tests\Verification.cs'
    foreach ($pair in @('Older:0.0.0.1','Newer:9.0.0.0')) {
        $label,$number = $pair.Split(':')
        @"
using System.Reflection;
[assembly: AssemblyProduct("Axiom Duel Windows")]
[assembly: AssemblyFileVersion("$number")]
class Stub { static void Main() {} }
"@ | Set-Content "$loop\Stub.cs" -Encoding ascii
        & $compiler /nologo "/out:$work\bin\$label.exe" "$loop\Stub.cs"
        if ($LASTEXITCODE) { throw 'Update fixture build failed' }
    }
} else {
    $output = "$work\bin\AxiomDuel.exe"
    $flags += '/target:winexe'
}
& $compiler @flags "/out:$output" @sources
if ($LASTEXITCODE) { throw 'Windows compilation failed' }
if (!$Verify) {
    Copy-Item -LiteralPath $output -Destination '公理之外.exe' -Force
    Get-Item -LiteralPath '公理之外.exe' | Select-Object Name,Length,@{Name='FileVersion';Expression={$_.VersionInfo.FileVersion}}
} else {
    & $output
    if ($LASTEXITCODE) { throw 'Windows verification failed' }
}
