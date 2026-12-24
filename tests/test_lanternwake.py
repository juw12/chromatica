"""Play the offline game through the HUD with no debug flag or score hooks."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright
from run_tests import launch
from test_pc_controls import VIRTUAL, step, tap

ROOT = Path(__file__).resolve().parents[1]

# A test player. Read the alignment band, not world coordinates or course data.
PILOT = r"""({steer,bells})=>{
    const el=id=>document.getElementById(id);
    let held='',oldDelta=0,priorTime=0;
    const key=(type,code)=>document.dispatchEvent(new KeyboardEvent(type,{
        code, key:code, bubbles:true,cancelable:true
    }));
    const release=()=>{
        if (held) key('keyup',held);
        held='';
    };
    window.trace={inputs:0,echo:0,frames:[],done:false,said:[],events:[]};
    let lastSaid='',lastEvent='',begun=false;
    const drive=now=>{
        // Armed before Set sail, the pilot takes the helm on the first sailing frame.
        if (el('s-helm').dataset.state!=='playing') {
            if (!begun) return requestAnimationFrame(drive);
            release();
            trace.done=true;
            return;
        }
        begun=true;
        // Keep what the cockpit told the player: hit, miss side, currents, harbour moments.
        const said=el('wake-echo').textContent, shown=el('wake-event').textContent;
        if (said && said!==lastSaid) trace.said.push(said);
        if (shown && shown!==lastEvent) trace.events.push(shown);
        lastSaid=said;
        lastEvent=shown;
        const band=el('wake-range').style;
        const needle=parseFloat(el('wake-needle').style.left);
        const delta=parseFloat(band.left)+parseFloat(band.width)/2-needle;
        const dt=now-priorTime;
        if (priorTime) trace.frames.push(dt);
        const motion=dt>0 && dt<180 ? (delta-oldDelta)/Math.max(dt,14) : 0;
        oldDelta=delta;
        priorTime=now;
        const aim=delta+Math.min(3.8,Math.max(-3.8,motion*59));
        let dir=aim>1.4 ? 'ArrowRight' : aim< -1.4 ? 'ArrowLeft' : '';
        if (!steer || el('wake-radar').hidden || Math.abs(delta)<1.4) dir='';
        if (dir!==held) {
            release();
            if (dir) {
                held=dir;
                key('keydown',held);
                trace.inputs++;
            }
        }
        if (bells && el('wake-bell').classList.contains('ready')) {
            key('keydown','Space');
            key('keyup','Space');
            trace.echo++;
        }
        requestAnimationFrame(drive);
    };
    requestAnimationFrame(drive);
}"""


# A slower test player: it acts on what the HUD showed a quarter of a second ago,
# never predicts motion, and steers in taps, waiting to see each tap's result.
HUMAN = r"""({lag})=>{
    const el=id=>document.getElementById(id);
    const key=(type,code)=>document.dispatchEvent(new KeyboardEvent(type,{
        code, key:code, bubbles:true,cancelable:true
    }));
    const seen=[];
    let held='',releaseAt=0,nextLook=0,rangAt=-1e9,priorTime=0;
    window.trace={inputs:0,echo:0,frames:[],done:false,said:[],events:[]};
    let lastSaid='',lastEvent='',begun=false;
    const drive=now=>{
        if (el('s-helm').dataset.state!=='playing') {
            if (!begun) return requestAnimationFrame(drive);
            if (held) key('keyup',held);
            trace.done=true;
            return;
        }
        begun=true;
        if (priorTime) trace.frames.push(now-priorTime);
        priorTime=now;
        const said=el('wake-echo').textContent, shown=el('wake-event').textContent;
        if (said && said!==lastSaid) trace.said.push(said);
        if (shown && shown!==lastEvent) trace.events.push(shown);
        lastSaid=said;
        lastEvent=shown;
        const band=el('wake-range').style;
        seen.push({t:now, half:parseFloat(band.width)/2, hidden:el('wake-radar').hidden,
            delta:parseFloat(band.left)+parseFloat(band.width)/2-parseFloat(el('wake-needle').style.left),
            ready:el('wake-bell').classList.contains('ready')});
        while (seen.length>1 && now-seen[1].t>=lag) seen.shift();
        const view=seen[0];
        if (held && now>=releaseAt) {
            key('keyup',held);
            held='';
            nextLook=now+lag;
        }
        if (now-view.t>=lag) {
            if (!held && now>=nextLook && !view.hidden && Math.abs(view.delta)>Math.max(1.2,view.half*.35)) {
                held=view.delta>0 ? 'ArrowRight' : 'ArrowLeft';
                key('keydown',held);
                trace.inputs++;
                releaseAt=now+Math.min(600,Math.max(45,Math.abs(view.delta)/56*800));
            }
            if (view.ready && now-rangAt>lag+250) {
                key('keydown','Space');
                key('keyup','Space');
                trace.echo++;
                rangAt=now;
            }
        }
        requestAnimationFrame(drive);
    };
    requestAnimationFrame(drive);
}"""


def report(stage, *detail):
    print('PASS', stage, *detail, flush=True)


def run(browser, path, shots):
    problems = []
    if shots:
        shots.mkdir(exist_ok=True, parents=True)

    def capture(name):
        if shots:
            page.screenshot(path=shots / (name + '.png'))

    def new_page(width, height, touch=False, reduced=False):
        client = browser.new_page(
            viewport={'width':width, 'height':height},
            locale='id' if touch else 'en',
            has_touch=touch,
            offline=True,
            reduced_motion='reduce' if reduced else 'no-preference',
        )
        client.set_default_timeout(42000)
        client.on('pageerror', lambda exc: problems.append(str(exc)))
        client.on('console', lambda m: problems.append(m.text[:280]) if m.type=='error' else None)
        client.on('request', lambda req: problems.append(req.url) if req.url.startswith(('https:', 'http:')) else None)
        client.add_init_script(VIRTUAL)
        client.goto(path.as_uri())
        client.wait_for_function('window.CH?.Game?.state==="boot"')
        assert client.evaluate('!CH.debug && CH.R.renderer && !CH.R.renderer.getContext().isContextLost()')
        return client

    def phase(name):
        page.wait_for_function('v=>document.querySelector("#s-helm").dataset.state===v', arg=name)

    def start():
        page.click('#wake-start')
        phase('playing')

    def best():
        return page.evaluate("JSON.parse(localStorage.getItem('chromatica.wake.v1'))")

    def play(label, steer=True, bells=True, lag=0):
        page.evaluate('CH.perf.helm=[]')
        if lag:
            page.evaluate(HUMAN, {'lag':lag})
        else:
            page.evaluate(PILOT, {'steer':steer,'bells':bells})
        start()
        if shots:
            page.wait_for_timeout(1150)
            capture(label+'-way')
        page.wait_for_function('window.trace.done', timeout=160000)
        phase('result')
        trials = page.evaluate('''() => {
            const sorted=list=>[...list].sort((a,b)=>a-b);
            const at=(list,q)=>list.length ? +list[Math.min(list.length-1,Math.floor(list.length*q))].toFixed(2) : null;
            const deltas=sorted(trace.frames), cost=sorted(CH.perf.helm||[]);
            return {arrows:trace.inputs, rings:trace.echo, frames:deltas.length,
                median:at(deltas,.5), p95:at(deltas,.95), cpu50:at(cost,.5), cpu90:at(cost,.9), cpu95:at(cost,.95), cpuFrames:cost.length,
                gates:document.querySelectorAll('#wake-song i').length,
                lit:document.querySelectorAll('#wake-song .lit,#wake-song .gold').length,
                gold:document.querySelectorAll('#wake-song .gold').length,
                said:trace.said, events:trace.events};
        }''')
        summary = {k:v for k,v in trials.items() if k not in ('said','events')}
        print(label, summary, page.inner_text('#wake-record'), flush=True)
        print('   cockpit:', ' | '.join(trials['events']), '||', ' | '.join(trials['said'][:6]), flush=True)
        capture(label+'-result')
        assert not problems, problems
        # In-frame wall time includes any time the OS takes the thread away, so gate its
        # median and 90th percentile here; tests/test_frame_cpu.py gates the tail on
        # thread CPU time from a Chrome trace, which host load cannot inflate.
        assert trials['cpuFrames']>100 and trials['cpu50']<5 and trials['cpu90']<16.7, summary
        return trials

    page = new_page(1312, 820)
    page.click('#b-begin')
    page.wait_for_timeout(450)
    capture('title')
    story = page.evaluate('JSON.stringify(CH.Save.data)')
    page.click('#b-sail')
    phase('chart')
    assert page.evaluate('document.activeElement.id')=='wake-start'
    page.wait_for_function('CH.Wake.warm()', timeout=8000)
    report('all four crossings built and uploaded while the chart is open')
    capture('chart')
    # The bell is the prize and the press is an extra echo: the chart and the cockpit must not mix them up.
    assert 'to earn a ship bell' in page.inner_text('#wake-task') and 'extra echo' in page.inner_text('#wake-task')
    start()
    assert page.inner_text('#wake-target')=='6 arches earn a ship bell', page.inner_text('#wake-target')
    assert not page.evaluate("document.querySelector('#wake-target').classList.contains('met')")
    page.keyboard.down('ArrowLeft')
    page.wait_for_function("parseFloat(document.querySelector('#wake-needle').style.left)<28")
    page.keyboard.up('ArrowLeft')
    page.evaluate("window.dispatchEvent(new Event('blur'))")
    phase('paused')
    # A pause the player did not make says why on the anchor card.
    assert 'in the background' in page.inner_text('#wake-task'), page.inner_text('#wake-task')
    snapshot=page.evaluate("document.querySelector('#wake-needle').style.left")
    page.wait_for_timeout(560)
    assert snapshot==page.evaluate("document.querySelector('#wake-needle').style.left")
    page.click('#wake-next')
    phase('playing')
    assert page.evaluate("parseFloat(document.querySelector('#wake-needle').style.left)")==50
    page.keyboard.press('Escape')
    phase('paused')
    assert 'in the background' not in page.inner_text('#wake-task') and 'dropped anchor' in page.inner_text('#wake-task'), page.inner_text('#wake-task')
    page.keyboard.press('Escape')
    phase('playing')
    page.keyboard.press('Escape')
    page.click('#wake-leave')
    assert best() is None
    report('pause and resume, focus loss, restart and abandoned attempts do not score')

    page.click('#b-sail')
    missed=play('drift', False, False)
    assert missed['lit']<=3 and missed['gold']==0, missed
    assert page.inner_text('#wake-caption').lower()=='lights to find'
    assert 'arches short of the ship bell' in page.inner_text('#wake-line'), page.inner_text('#wake-line')
    assert page.evaluate('document.activeElement.id')=='wake-start'
    assert page.evaluate('CH.Wake.award(CH.Harbours.towns[0])')==0
    misses=[s for s in missed['said'] if 'too far' in s]
    assert misses and all(('left' in s) or ('right' in s) for s in misses), missed['said']
    report('no-input drift cannot win; each miss names the side and distance:', misses[0])
    # Practice the stretch that went wrong: same timing, no effect on records.
    assert page.is_visible('#wake-drill') and 'Practise from arch' in page.inner_text('#wake-drill')
    kept = best()
    page.evaluate(PILOT, {'steer':True,'bells':True})
    page.click('#wake-drill')
    phase('playing')
    page.wait_for_function('window.trace.done', timeout=160000)
    phase('result')
    drilled = page.evaluate("document.querySelectorAll('#wake-song i').length")
    assert page.inner_text('#wake-caption').lower()=='practice' and 0 < drilled < 8, drilled
    assert page.evaluate("document.querySelectorAll('#wake-song .lit,#wake-song .gold').length")==drilled
    assert best()==kept and page.evaluate('CH.Wake.award(CH.Harbours.towns[0])')==0
    assert page.inner_text('#wake-start').lower().startswith('practise again')
    assert page.evaluate('document.activeElement.id')=='wake-drill', 'a clean practice leads on to the full crossing'
    report('practised the last', drilled, 'arches from the first miss; records and bells untouched')
    page.click('#wake-drill')
    phase('chart')
    trial=play('bronze', True, False)
    assert trial['lit']>=6 and trial['gold']==0
    assert 'Ship bell earned' in trial['said'], trial['said']
    # Every arch on the way counts down to the bell, and only lit ones do.
    left=[int(s.split('·')[1].split()[0]) for s in trial['said'] if 'to the bell' in s]
    assert left==[5,4,3,2,1], trial['said']
    assert f"{trial['lit']} arches lit: the ship bell now hangs on Nightjar." in page.inner_text('#wake-record'), page.inner_text('#wake-record')
    assert page.evaluate('CH.Wake.award(CH.Harbours.towns[0])')==1
    # The rule stays on the water after the bell is won, now with a tick.
    assert page.evaluate("document.querySelector('#wake-target').textContent").startswith('6 arches earn a ship bell')
    assert page.evaluate("document.querySelector('#wake-target').classList.contains('met')")
    report('earned first ship bell by steering without chimes; each lit arch counted down to it')

    for i,(port,total) in enumerate([('ray',8),('ember',10),('cerulean',12),('rose',14)]):
        if i:
            page.click('#wake-next')
            phase('chart')
        assert page.get_attribute('#wake-'+port,'aria-pressed')=='true'
        # A frame-by-frame bot can still clip an arch by a few centimetres when the host
        # stalls; gold must come within two sails, and a first-try miss is printed.
        trial=play(port)
        tries=1
        if not (trial['lit']==trial['gates']==total and trial['gold']==total):
            print('   first sail', trial['lit'], 'lit', trial['gold'], 'echoes; sailing again', flush=True)
            trial=play(port+'-again')
            tries=2
        assert trial['arrows']>0 and trial['lit']==trial['gates']==total and trial['gold']==total
        assert best()[port]=={'hits':total,'echo':total}
        assert page.evaluate('port=>CH.Wake.award(CH.Harbours.port(port))',port)==2
        moment={'ray':'sky lanterns','ember':'kilns are firing','cerulean':'great kite','rose':'floating orchard'}[port]
        assert any(moment in e for e in trial['events']), trial['events']
        currents=[e for e in trial['events'] if 'current pulls' in e]
        assert bool(currents)==(port!='ray'), trial['events']
        assert page.evaluate('p=>document.getElementById("wake-best-"+p).textContent',port)==f'{total}/{total} · {total} echoes'
        report('earned gold by visible cues alone:',port,'· moment and',len(currents),'currents read from the cockpit',
               '' if tries==1 else '(second sail)')
    for port,total,need in [('ray',8,6),('ember',10,7),('cerulean',12,9),('rose',14,11)]:
        page.click('#wake-next')
        phase('chart')
        assert page.get_attribute('#wake-'+port,'aria-pressed')=='true'
        paced=play('paced-'+port, lag=250)
        # The bell should be earned with two lights to spare, not on the last light.
        if paced['lit']<need+2:
            print('   first paced sail', paced['lit'], 'lit; sailing again', flush=True)
            paced=play('paced-'+port+'-again', lag=250)
        assert paced['lit']>=need+2, paced
        report(f'human-paced pilot (250 ms reaction, no prediction) earned the {port} bell:',
               f"{paced['lit']}/{total} lit, {paced['gold']} echoes, {paced['arrows']} taps")
    page.click('#wake-leave')
    page.wait_for_selector('#b-new')
    assert story==page.evaluate('JSON.stringify(CH.Save.data)')
    assert not page.is_visible('#b-continue')
    assert page.evaluate("document.querySelector('#wake-earned').textContent.includes('4 / 4')")
    assert page.evaluate("CH.Audio.ctx?.state==='running'")
    page.reload()
    page.click('#b-begin')
    page.click('#b-atlas')
    page.click('#atlas-havens')
    page.click('#nj-preview')
    page.wait_for_function("CH.Game.state==='sailing'")
    assert page.evaluate('''() => CH.Harbours.towns.every(t=>{
        const scene=CH.Nightjar.view.scene;
        return scene.getObjectByName('Ship bell / '+t.name)?.visible &&
            scene.getObjectByName('Gold rim / '+t.name)?.visible;
    })''')
    capture('four-bells')
    page.click('#nj-helm')
    page.click('#wake-leave')
    page.wait_for_selector('#nj-preview')
    assert page.evaluate('CH.Game.state==="atlas" && !CH.Nightjar.view && !CH.Save.data.started')
    report('four gold bells after reload, returned to Atlas, Web Audio active, story unchanged')
    page.close()

    page=new_page(390,844,touch=True,reduced=True)
    page.tap('#b-begin')
    page.tap('#b-sail')
    phase('chart')
    assert page.evaluate('CH.Save.settings.reduceMotion && CH.lang()==="id"')
    assert 'Berlayar' in page.inner_text('#wake-start')
    capture('id-chart')
    page.tap('#wake-start')
    try:
        page.wait_for_function('document.querySelector("#s-helm").dataset.state==="playing"', timeout=8000)
    except Exception:
        print('   the first tap on Berlayar did not start the run; tapping again', flush=True)
        page.tap('#wake-start')
        phase('playing')
    # The bell glows for 0.78 s before each arch. On a loaded host a tap can arrive after the glow,
    # so try the glow of up to four arches and print each retry. A chime proves the tap rang.
    rang=False
    for attempt in range(4):
        page.wait_for_selector('#wake-bell.ready')
        page.tap('#wake-bell',force=True)
        try:
            page.wait_for_function("['Denting','Chime'].includes(document.getElementById('wake-echo').textContent)"
                                   " || !!document.querySelector('#wake-song .gold')",timeout=1500)
            rang=True
            break
        except Exception:
            print('   a tap on the bell came after its glow; trying the next arch',flush=True)
            page.wait_for_selector('#wake-bell:not(.ready)',state='attached')
    assert rang,'no tap on the bell rang in four glows'
    pos=page.locator('#wake-right').bounding_box()
    session=page.context.new_cdp_session(page)
    session.send('Input.dispatchTouchEvent',{'type':'touchStart', 'touchPoints':[
        {'x':pos['x']+pos['width']/2, 'y':pos['y']+pos['height']/2}
    ]})
    page.wait_for_function("parseFloat(document.querySelector('#wake-needle').style.left)>63")
    session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    capture('id-rudder')
    page.tap('#wake-pause')
    phase('paused')
    page.tap('#wake-start')
    tap(page,9)
    phase('paused')
    tap(page,0)
    phase('playing')
    step(page,'p.axes[0]=-1;')
    page.wait_for_function("parseFloat(document.querySelector('#wake-needle').style.left)<41")
    # A first-time player holds whichever stick comes to hand.
    step(page,'p.axes[0]=0; p.axes[2]=1;')
    page.wait_for_function("parseFloat(document.querySelector('#wake-needle').style.left)>59")
    step(page,'p.axes[2]=0;')
    step(page,'f.unplugged=true;')
    phase('paused')
    page.tap('#wake-leave')
    page.wait_for_selector('#b-new')
    assert not problems,problems
    report('phone touch, Indonesian, reduced motion, simulated stick and unplug pause')
    page.close()
    report('no network requests, script errors or lost contexts')


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--shots',type=Path)
    parser.add_argument('--file',type=Path,default=ROOT / 'Chromatica.html')
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=launch(pw)
        run(browser,args.file.resolve(),args.shots)
        browser.close()


if __name__=='__main__':
    main()
