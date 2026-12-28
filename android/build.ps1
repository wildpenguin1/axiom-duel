$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
function Invoke-BuildStep($tool) {
  & $tool @args
  if ($LASTEXITCODE -ne 0) { throw "Failed $tool" }
}
Invoke-BuildStep node build.cjs
$j=(Get-ChildItem .build/jdk-17* -Directory | Select-Object -First 1).FullName+'\bin'
$b='.build\android-15'
$api='.build\android-35\android.jar'
New-Item -Type Directory -Force .build/classes,.build/dex | Out-Null
Invoke-BuildStep "$j\javac.exe" -encoding UTF-8 -source 8 -target 8 -bootclasspath $api -d .build/classes android/Main.java
Invoke-BuildStep "$j\jar.exe" cf .build/code.jar -C .build/classes .
Invoke-BuildStep "$j\java.exe" -cp "$b\lib\d8.jar" com.android.tools.r8.D8 --min-api 26 --lib $api --output .build/dex .build/code.jar
Invoke-BuildStep "$b\aapt2.exe" compile --dir android/res -o .build/brand.zip
Invoke-BuildStep "$b\aapt2.exe" link -I $api --manifest android/AndroidManifest.xml -A play -o .build/app.apk .build/brand.zip
Invoke-BuildStep "$j\jar.exe" uf .build/app.apk -C .build/dex classes.dex
Invoke-BuildStep "$b\zipalign.exe" -f 4 .build/app.apk .build/aligned.apk
if (!(Test-Path .build/debug.jks)) {
  Invoke-BuildStep "$j\keytool.exe" -genkeypair -keystore .build/debug.jks -storepass android -keypass android -alias androiddebugkey -dname "CN=Android Debug,O=Android,C=US" -keyalg RSA -keysize 2048 -validity 3650
}
Invoke-BuildStep "$j\java.exe" -jar "$b\lib\apksigner.jar" sign --ks .build/debug.jks --ks-pass pass:android --out Newton-debug.apk .build/aligned.apk
Invoke-BuildStep "$j\java.exe" -jar "$b\lib\apksigner.jar" verify --verbose Newton-debug.apk
Copy-Item -LiteralPath Newton-debug.apk -Destination '公理之外.apk' -Force
& "$b\aapt.exe" dump badging Newton-debug.apk | Select-Object -First 15
