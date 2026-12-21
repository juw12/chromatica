// A closed set of integration checks. No executable input, external pages or player profile are accepted.
using System;
using System.IO;
using System.Drawing;
using System.Diagnostics;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

namespace Chromatica {
    internal sealed partial class Player {
        void Record(string line) {
            File.AppendAllText(Path.Combine(CheckDir, test+".log"),line+Environment.NewLine);
        }
        async Task Require(string expression,string label) {
            var result = await core.ExecuteScriptAsync("Boolean("+expression+")");
            if (result!="true") throw new Exception(label+" was "+result);
            Record("PASS "+label);
        }
        async Task Until(string expression,string label) {
            var clock=Stopwatch.StartNew();
            while (clock.ElapsedMilliseconds<34000) {
                if (await core.ExecuteScriptAsync("Boolean("+expression+")")=="true") return;
                await Task.Delay(130);
            }
            string where=await core.ExecuteScriptAsync(
                "({screen:window.CH?.UI?.current,state:window.CH?.Game?.state,ready:document.readyState,"+
                "title:document.title,position:window.CH?.Player?.pos?.toArray(),note:document.querySelector('#boot-status')?.textContent})");
            throw new TimeoutException(label+" timed out: "+where);
        }
        async Task ClickGame(string selector) {
            string find="document.querySelector(\""+selector+"\")";
            await Until(find+" && !"+find+".disabled && "+find+".getClientRects().length>0",selector);
            await core.ExecuteScriptAsync(find+".click()");
        }
        async Task Key(string key,bool down) {
            var evt=down?"keydown":"keyup";
            await core.ExecuteScriptAsync("document.dispatchEvent(new KeyboardEvent('"+evt+"',"+
                "{key:'"+key+"',code:'"+key+"',bubbles:true,cancelable:true}))");
        }
        async Task Press(string key) {
            await Key(key,true);
            await Key(key,false);
        }
        async Task Walk(int target, bool acrossPier = false) {
            // The host polls more slowly than the game renders. Release W in the
            // frame that crosses the marker, then wait for normal braking.
            string axis = acrossPier ? "x" : "z";
            await core.ExecuteScriptAsync(@"(() => {
                window.__pcStopped = false;
                const send = type => document.dispatchEvent(new KeyboardEvent(type, {
                    key: 'w', code: 'KeyW', bubbles: true, cancelable: true
                }));
                function stopAtMarker() {
                    if (CH.Player.pos." + axis + " >= " + target + @") {
                        send('keyup');
                        window.__pcStopped = true;
                    } else {
                        requestAnimationFrame(stopAtMarker);
                    }
                }
                send('keydown');
                stopAtMarker();
            })()");
            await Until("window.__pcStopped && CH.Player.vel.length()<0.6", "Walk to " + axis + "=" + target);
        }
        async Task TakePicture(string name) {
            await Task.Delay(280);
            using (var file=File.Create(Path.Combine(CheckDir,name+".png"))) {
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
            }
        }
        // 120 rendered frame intervals in this real window, logged as-is. The host decides the
        // refresh rate and load, so the numbers are a record for this PC, not a pass/fail gate.
        async Task SampleFrames(string label) {
            await core.ExecuteScriptAsync(@"(() => {
                const weights=[]; let t0=null; window.__sample=null;
                function step(t) {
                    if(t0!==null) weights.push(t-t0);
                    t0=t;
                    if(weights.length<120){requestAnimationFrame(step); return;}
                    weights.sort((a,b)=>a-b);
                    window.__sample={n:weights.length,median:weights[59],p95:weights[113],max:weights[119],
                        width:innerWidth,height:innerHeight,level:CH.R.level,state:CH.Game.state};
                }
                requestAnimationFrame(step);
            })()");
            await Until("window.__sample!==null","120 frame sample: "+label);
            Record(label+" "+await core.ExecuteScriptAsync("window.__sample"));
        }
        async Task CheckTitle(string label) {
            await Task.Delay(400);
            await Require(@"(() => {
                const area = document.querySelector('#s-title');
                const title = area.querySelector('.title-col');
                const word = area.querySelector('.logo-word').getBoundingClientRect();
                const buttons = Array.from(area.querySelectorAll('button')).filter(b=>b.offsetParent!==null);
                const fits = b=>{const r=b.getBoundingClientRect();return r.left>=0 && r.top>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1 && b.scrollWidth<=b.clientWidth+1};
                return area.scrollWidth<=area.clientWidth+1 && title.scrollWidth<=title.clientWidth+1 &&
                    word.left>=0 && word.right<=title.getBoundingClientRect().right+1 && buttons.every(fits);
            })()",label+" title and menu fit the visible player");
            Record("TITLE "+await core.ExecuteScriptAsync("[innerWidth,innerHeight,document.documentElement.lang]"));
        }
        async Task Probe() {
            Record("START "+test+"  runtime "+core.Environment.BrowserVersionString);
            await Until("window.CH?.Game?.state==='boot' && window.ChromaticaPC && document.querySelector('#pc-full')", "Start the embedded game");
            await Require("location.href==='https://chromatica.invalid/' && !CH.flags.test && !CH.debug && CH.VERSION==='4.0.0-preview.7'", "embedded Lanternwake, no debug build");
            await Require("CH.R.renderer && !CH.R.renderer.getContext().isContextLost() && CH.REALMS.length===12 && CH.Harbours.towns.length===4", "real 3D scene, twelve zones, four harbours");
            await core.ExecuteScriptAsync("window.__pcErrors=[];window.addEventListener('error',e=>__pcErrors.push(e.message));window.addEventListener('unhandledrejection',()=>__pcErrors.push('promise'))");
            if (test=="first") {
                await Require("!CH.Save.data.started && !localStorage.getItem('chromatica.garden.v1')","clean dedicated verification profile");
                await TakePicture("start");
            }
            await ClickGame("#b-begin");
            await Until("CH.Game.state==='title'","Open title");
            if (test=="first") {
                await CheckTitle("Standard");
                await TakePicture("title");
                await ClickGame("#b-sail");
                await Until("CH.Game.state==='helm' && document.querySelector('#s-helm').dataset.state==='chart'", "Choose a passage");
                await ClickGame("#wake-start");
                // Ring from inside the page on the first glowing frame. A host round trip can outlast
                // the 0.78 s glow on a busy PC; the key event is the same one Press sends.
                await core.ExecuteScriptAsync(@"(() => {
                    const bell=document.querySelector('#wake-bell');
                    const ring=()=>{
                        if (!bell.classList.contains('ready')) return requestAnimationFrame(ring);
                        for (const type of ['keydown','keyup'])
                            document.dispatchEvent(new KeyboardEvent(type,{key:'Space',code:'Space',bubbles:true,cancelable:true}));
                    };
                    requestAnimationFrame(ring);
                })()");
                await Until("document.querySelector('#wake-song .gold')!==null", "First arch and echo");
                await Key("ArrowLeft",true);
                await Until("parseFloat(document.querySelector('#wake-needle').style.left)<37", "Move the helm");
                await Key("ArrowLeft",false);
                await SampleFrames("FRAME-HELM");
                await TakePicture("lanternwake");
                await PauseWorld();
                await Require("document.querySelector('#s-helm').dataset.state==='paused'", "helm pauses on focus loss");
                await ClickGame("#wake-leave");
                await Until("CH.Game.state==='title' && !CH.Save.data.started && !CH.Nightjar.view", "Return from the channel without a story save");
                Record("PASS live helm, timed echo and rudder in the Windows build");
                await ClickGame("#b-atlas");
                await ClickGame("#atlas-havens");
                await ClickGame("#nj-preview");
                await Until("CH.Game.state==='sailing' && !!CH.Nightjar.view", "Inspect Nightjar");
                await Require("CH.Nightjar.view.scene.getObjectByName('Nightjar / hull & sails')?.geometry.attributes.position.count===38700 && CH.R.scene.getObjectByName('Keeper bell')", "Blender boat and sculpted casting present in WebGL");
                await Task.Delay(750);
                await TakePicture("nightjar");
                await ClickGame("#nj-end");
                await Until("CH.Game.state==='atlas' && !CH.Save.data.started", "Leave preview with no save changes");
                await ClickGame("#atlas-back");
                var previousSize=ClientSize;
                ClientSize=new Size(880,550);
                await CheckTitle("Compact");
                await TakePicture("compact");
                await core.ExecuteScriptAsync("CH.Save.settings.lang='id';CH.UI.applyText()");
                await CheckTitle("Compact ID");
                await core.ExecuteScriptAsync("CH.Save.settings.lang='en';CH.UI.applyText()");
                ClientSize=previousSize;
                await Task.Delay(300);
                await ClickGame("#pc-full");
                await Task.Delay(600);
                if (!full || FormBorderStyle!=FormBorderStyle.None) throw new Exception("Fullscreen failed");
                await CheckTitle("Fullscreen");
                await Press("F11");
                await Task.Delay(650);
                if (full || FormBorderStyle!=FormBorderStyle.Sizable) throw new Exception("Window restoration failed");
                Record("PASS native fullscreen and F11 restore");
                await ClickGame("#b-new");
                await Until("CH.Game.state==='story' && CH.UI.current==='s-reflect'","Light speaks");
                await ClickGame("#s-reflect .speech");
                await ClickGame("#rf-answers [data-v='jade']");
                for (int i=0;i<3;i++) {
                    await ClickGame("#s-reflect .speech");
                    await ClickGame("#rf-answers button");
                }
                await Until("CH.Game.state==='explore' && CH.Save.data.prologue && CH.Save.data.acts.length===3", "Three answers and entry into the world");
                await Require("CH.Save.data.declared==='jade' && CH.Atlas.earned()>=1", "prologue, declared colour and achievement");
                await Walk(51);
                await Require("CH.Save.data.bridgeNotes===1", "Collected first bridge note");
                await Press("F5");
                await Require("JSON.parse(localStorage.getItem('chromatica.save.v2')).pos[2]>=51 && !document.querySelector('#pc-note').hidden", "F5 writes the real position");
                await PauseWorld();
                await Require("CH.Game.state==='paused' && CH.UI.current==='s-pause'", "focus-loss handler paused the game");
                await TakePicture("paused");
                await ClickGame("#b-resume");
                await Press("KeyT");
                await ClickGame("#atlas-garden");
                await ClickGame("#grow-palette");
                await ClickGame("#grow-colour-ember");
                await ClickGame("#grow-path-5");
                await ClickGame("#grow-cue-break");
                await ClickGame("#grow-keep");
                await TakePicture("garden");
                await ClickGame("#atlas-back");
                await Until("CH.Game.state==='explore'", "Back to the world");
                await SampleFrames("FRAME");
                await Walk(69);
                await TakePicture("bridge");
                Record("POSITION "+await core.ExecuteScriptAsync("CH.Player.pos.toArray().map(v=>Math.round(v*10)/10)"));
                await Require("CH.Player.pos.z>=69 && CH.Game.state==='explore'", "W input and release beyond the manual save");
            } else {
                await Require("CH.Save.data.declared==='jade' && CH.Save.data.acts.length===3 && CH.Save.data.pos[2]>=69 && CH.Atlas.earned()>=1", "second process restored choices, achievement and exit position");
                await Require("JSON.parse(localStorage.getItem('chromatica.garden.v1')).plan.id==='ember'", "separate garden persisted across processes");
                await CheckTitle("Continue");
                await ClickGame("#b-continue");
                await Until("CH.Game.state==='explore' && CH.Player.pos.z>=69", "Continue beyond the manual save");
                Record("POSITION "+await core.ExecuteScriptAsync("CH.Player.pos.toArray().map(v=>Math.round(v*10)/10)"));
                await Walk(75);
                await Require("CH.Save.data.bridgeNotes===7", "Bridge note progress survived restart");
                await Until("CH.Game.prompt?.text.includes('Starwell')","Find the new harbour");
                await Press("KeyE");
                await Until("CH.Player.yaw>1.5 && CH.Player.yaw<1.65", "Turn onto pier");
                await Until("!CH.Game.prompt?.text?.includes('Turn to')", "Leaving the turn cue behind");
                await Walk(9, true);
                await Until("CH.Save.data.havens.ray?.seen===true && CH.Player.vel.length()<1", "Discover the first harbour");
                await Task.Delay(600);
                await TakePicture("starwell");
                await Press("KeyT");
                await ClickGame("#atlas-havens");
                await core.ExecuteScriptAsync("CH.Save.settings.reduceMotion=false");
                await ClickGame("[data-haven='rose']");
                await Until("CH.Game.state==='sailing' && document.querySelector('#nj-name').textContent==='Thornwake'", "Crossing started");
                await Task.Delay(950);
                await TakePicture("nightjar-at-sea");
                await SampleFrames("FRAME-CROSSING");
                await Until("CH.Game.state==='explore' && CH.Save.data.harbourRoute==='rose'","Sail to Thornwake");
                await Task.Delay(1500);
                await TakePicture("thornwake");
                Record("PASS continued journey and sailed from Starwell to Thornwake");
            }
            await Require("window.__pcErrors.length===0 && !CH.R.renderer.getContext().isContextLost()", "no game exceptions or lost WebGL context");
            if(outsideRequests!=0) throw new Exception("External network request from game");
            Record("PASS no off-origin HTTP(S) game requests observed");
            BeginInvoke(new Action(Close));
        }
    }
}
