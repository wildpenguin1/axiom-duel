using System;
using System.Diagnostics;
using System.IO;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;

namespace AxiomDuel {
    static class Verification {
        internal static void Run() {
            Directory.CreateDirectory(Program.Home);
            var marker = Path.Combine(Program.Home, "profile-test");
            File.WriteAllText(marker, "preserve");
            var dir = Path.GetDirectoryName(Program.Self);
            File.Copy(Path.Combine(dir, "Newer.exe"), Program.Installed, true);
            Program.Install();
            if (FileVersionInfo.GetVersionInfo(Program.Installed).FileMajorPart != 9) throw new Exception("Downgrade");
            File.Copy(Path.Combine(dir, "Older.exe"), Program.Installed, true);
            if (!Program.UpgradeNeeded()) throw new Exception("Old build not detected");
            Program.Install();
            if (Program.UpgradeNeeded() || File.ReadAllText(marker) != "preserve") throw new Exception("Install failed");
            var stamp = File.GetLastWriteTimeUtc(Program.Installed);
            Program.Install();
            if (File.GetLastWriteTimeUtc(Program.Installed) != stamp) throw new Exception("Reinstalled same version");
            Console.WriteLine("Upgrade, no downgrade, same-version reuse, profile preservation OK: " + FileVersionInfo.GetVersionInfo(Program.Installed).FileVersion);
            using (var show = new EventWaitHandle(false, EventResetMode.AutoReset)) Program.RunGame(show);
        }

        static async Task Check(CoreWebView2 core, string expr) {
            string value = await core.ExecuteScriptAsync(expr);
            if (value != "true") throw new Exception(expr + " -> " + value);
        }

        static async Task Until(CoreWebView2 core, string expr) {
            for (int i = 0; i < 120; i++) {
                if (await core.ExecuteScriptAsync(expr) == "true") return;
                await Task.Delay(50);
            }
            throw new Exception("Timeout: " + expr + " / " +
                await core.ExecuteScriptAsync("[document.title,typeof LocalMatch,scene,lan.stage,lan.message,lan.frame,lan.localPause,lan.remotePause,document.hasFocus()]"));
        }

        static async Task Shot(CoreWebView2 core, string name) {
            string png = await core.ExecuteScriptAsync("canvas.toDataURL().split(',')[1]");
            File.WriteAllBytes(Path.Combine(Program.Home, name + ".png"), Convert.FromBase64String(png.Trim('"')));
        }

        static async Task Match(CoreWebView2 core, bool host) {
            var info = new ProcessStartInfo(Environment.GetEnvironmentVariable("DUEL_JAVA"),
                "-cp .build/win/peer game.newton.lab.Peer " + (host ? "guest" : "host1")) {
                CreateNoWindow = true, UseShellExecute = false
            };
            await Check(core, "lan.open();lan.connect('" + (host ? "host3" : "scan") + "');scene==='lan'");
            using (var peer = Process.Start(info)) {
                if (!host) {
                    await Until(core, "lan.pump();lan.rooms.has('127.0.0.1')");
                    await core.ExecuteScriptAsync("lan.connect('127.0.0.1')");
                } else {
                    await Until(core, "lan.pump();lan.stage==='approve'");
                    await core.ExecuteScriptAsync("lan.send('accept');lan.select()");
                }
                await Until(core, "lan.pump();lan.stage==='select'");
                await Check(core, "lan.seats=['newton','gauss','einstein'].slice(0,lan.mode);lan.key('enter');!!lan.mine");
                await Check(core, "lan.key('enter');!lan.mine&&lan.seats[0]==='newton'");
                await Check(core, "lan.key('enter');!!lan.mine");
                await Until(core, "lan.pump();lan.playing");
                await Check(core, "intro=0;lan.mode===" + (host ? 3 : 1) + " && game.f[1-lan.side].character.id==='hawking'");
                await Until(core, "step(3);lan.playing && lan.frame>=120");
                await Shot(core,host?"host3":"join1");
                await Check(core, "press('Escape','Escape');step(1);scene==='pause'&&lan.localPause");
                await Check(core, "press('Escape','Escape');step(1);scene==='fight'&&lan.playing");
                await Check(core, "lan.leave();lan.stage==='home'");
                await Task.Delay(120);
                if (!peer.WaitForExit(3500) || peer.ExitCode != 0) throw new Exception("Java peer failed");
                Console.WriteLine("Windows " + (host?"host 3v3":"guest 1v1") + " + Android Java: discovery, draft, 120+ frames OK");
            }
        }

        internal static async Task Play(GameWindow window, CoreWebView2 core) {
            await Until(core, "typeof images==='object' && Object.values(images).length>10 && Object.values(images).every(i=>i.naturalWidth>0)");
            await Check(core, "typeof LocalMatch==='object' && scene==='menu'");
            // Step the hidden verification window explicitly; occlusion throttles requestAnimationFrame.
            await Check(core, "window.requestAnimationFrame=()=>{};window.step=n=>{while(n--)loop(last+1000/60)};step(3);scene==='menu'");
            await Shot(core,"menu");
            await Check(core, "window.press=(code,key='Process')=>dispatchEvent(new KeyboardEvent('keydown',{key,code}));true");
            await Check(core, "typeof navigator.getGamepads==='function' && !!window.desktopPad && !!window.desktopPointer");
            await Check(core, "window.mouse=(type,x,y,buttons=0)=>{const r=canvas.getBoundingClientRect();canvas.dispatchEvent(new PointerEvent(type,{pointerType:'mouse',bubbles:true,buttons,clientX:r.x+x*r.width/1280,clientY:r.y+y*r.height/720}))};mouse('pointermove',277,351);document.documentElement.dataset.cursor==='hover' && getComputedStyle(canvas).cursor.includes('svg')");
            await Check(core, "mouse('pointerdown',277,351,1);scene==='select'");
            await Check(core, "press('Escape','Escape');step(2);scene==='menu'");
            await Check(core, "window.pads=[];Object.defineProperty(navigator,'getGamepads',{value:()=>pads});window.pad=(id,b=[],x=0,y=0)=>{pads=id?[{id,index:0,connected:true,mapping:'standard',axes:[x,y],buttons:Array.from({length:16},(_,i)=>({pressed:b.includes(i)}))}]:[];step(2)};window.xb='Xbox Wireless Controller';window.ps='DualSense (Vendor: 054c Product: 0ce6)';pad(xb,[13]);desktopPad.active?.title==='Xbox'");
            await Shot(core,"xbox");
            await Check(core, "pad(xb);pad(xb,[12]);pad(xb);pad(xb,[0]);scene==='select' && !draft.teams");
            await Check(core, "pad(ps,[1]);scene==='menu'&&desktopPad.active?.title==='PlayStation'");
            await Shot(core,"ps");
            await Check(core, "pad('USB Gamepad',[12]);desktopPad.active?.title==='标准手柄'");
            await Check(core, "mouse('pointerdown',277,518,1);step(2);scene==='select'&&draft.train&&!desktopPad.active");
            await Check(core, "pad(ps,[9]);intro=0;pad(ps,[],.8,-.7);game.train&&game.f[0].dx>0&&game.f[0].dy<0");
            await Check(core, "pad(ps,[2]);step(6);game.f[0].auto && document.documentElement.dataset.cursor==='fight'");
            await Check(core, "c.getTransform().isIdentity");
            await Shot(core,"ps-fight");
            await Check(core, "press('KeyD');step(2);!desktopPad.active&&!game.f[0].auto&&game.f[0].dx>0");
            await Check(core, "dispatchEvent(new KeyboardEvent('keyup',{key:'d',code:'KeyD'}));pad(ps);pad(ps,[2]);game.f[0].auto");
            await Check(core, "pad(null);!game.f[0].auto&&!game.f[0].dx&&!game.f[0].dy&&!desktopPad.active");
            await Check(core, "choices[0]='hawking';start(true,true);pad(xb,[3]);game.f[0].oneHeld");
            await Task.Delay(175);
            await Check(core, "step(18);game.f[0].orb?.x>game.f[0].x+300");
            await Check(core, "pad(xb,[1]);step(1);game.f[0].disk?.remote && game.f[0].mass>0");
            await Check(core, "pad(null);!game.f[0].oneHeld");
            await Check(core, "pad(xb,[9]);scene==='pause'");
            await Check(core, "mouse('pointerdown',880,573,1);step(2);scene==='fight'&&!desktopPad.active");
            await Check(core, "press('Escape','Escape');step(2);scene==='pause' && document.documentElement.dataset.cursor!=='fight'");
            await Check(core, "mouse('pointerdown',400,573,1);step(2);scene==='menu'");
            await Check(core, "pad(ps,[0]);pad(ps);pad(ps,[9]);intro=0;pad(ps);pad(ps,[9]);scene==='pause'");
            await Shot(core,"ps-guide");
            await Check(core, "pad(null);mouse('pointerdown',400,573,1);step(2);scene==='menu'");
            core.PostWebMessageAsString("pad 8192 0 0");
            await Until(core, "step(1);desktopPad.active?.title==='Xbox'");
            core.PostWebMessageAsString("pad -1 0 0");
            await Until(core, "step(1);!desktopPad.active");
            Console.WriteLine("Xbox/PS/standard hot swap, direction, charge, disconnect, ESC, mouse OK");
            await Check(core, "press('KeyT');scene==='select'");
            await Check(core, "press('Enter','Enter');intro=0;step(2);scene==='fight'&&game.train");
            await Check(core, "game.f[1].x=game.f[0].x+60;press('KeyJ');step(22);game.f[1].hp<13000");
            await Shot(core,"fight");
            Console.WriteLine("WebView2 assets, menu, keyboard, training and attack OK");
            await Check(core, "start(true,true);intro=.02;press('KeyJ');step(4);game.f[0].auto");
            await Check(core, "mouse('pointerdown',1162,602,1);mouse('pointerup',1162,602);game.f[0].auto");
            await Check(core, "mouse('pointerdown',1162,602,1);dispatchEvent(new KeyboardEvent('keyup',{code:'KeyJ',key:'j'}));game.f[0].auto");
            await Check(core, "mouse('pointerup',1162,602);!game.f[0].auto");
            await Check(core, "start(true,true);pad(ps,[2]);dispatchEvent(new PointerEvent('pointermove',{movementX:20,clientX:722}));step(2);game.f[0].auto");
            await Check(core, "pad(null);start(true,true);!game.f[0].auto");
            core.PostWebMessageAsString("pad 4 0 0");
            core.PostWebMessageAsString("pad 0 0 0");
            await Task.Delay(100);
            await Check(core, "step(2);game.f[0].a?.k==='atk'&&!game.f[0].auto");
            core.PostWebMessageAsString("pad 512 0 0");
            core.PostWebMessageAsString("pad 0 0 0");
            await Task.Delay(100);
            await Check(core, "step(2);scene==='pause'");
            core.PostWebMessageAsString("pad -1 0 0");
            await Check(core, "press('Escape','Escape');step(2);scene==='fight'");
            Console.WriteLine("Mixed keys/mouse, held intro attack, controller drift + rapid XInput edges OK");
            await Check(core, "choices[0]='mendel';start(true,true);pad(ps,[3]);pad(ps);game.f[0].traits===2 && game.f[0].stock===3");
            await Check(core, "pad(ps,[1]);pad(ps,[1,3]);pad(ps);game.f[0].plants[0].kind===2 && game.f[0].stock===2");
            await Check(core, "pad(null);step(15);mouse('pointerdown',990,609,1);mouse('pointermove',1042,473,1);mouse('pointerup',1042,473);step(1);game.f[0].stock===1 && game.f[0].traits===2");
            await Check(core, "choices[1]='mendel';start(true,true);step(2);pause();step(2);scene==='pause' && game.f.every(f=>f.plants)");
            Console.WriteLine("Mendel PS chord, mouse slide and training mirror OK");
            await Check(core, "mouse('pointerdown',400,573,1);step(2);scene==='menu'");
            await Match(core, false);
            await Match(core, true);
            window.Close();
        }
    }
}
