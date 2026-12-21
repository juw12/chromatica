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
    window.trace={inputs:0,echo:0,frames:[],done:false};
    const drive=now=>{
        if (el('s-helm').dataset.state!=='playing') {
            release();
            trace.done=true;
            return;
        }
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

    def play(label, steer=True, bells=True):
        start()
        page.evaluate(PILOT, {'steer':steer,'bells':bells})
        if shots:
            page.wait_for_timeout(1150)
            capture(label+'-way')
        page.wait_for_function('window.trace.done', timeout=160000)
        phase('result')
        trials = page.evaluate('''() => {
            const deltas=trace.frames.sort((a,b)=>a-b);
            return {arrows:trace.inputs, rings:trace.echo, frames:deltas.length,
                median:deltas[Math.floor(deltas.length*.5)], p95:deltas[Math.floor(deltas.length*.95)],
                gates:document.querySelectorAll('#wake-song i').length,
                lit:document.querySelectorAll('#wake-song .lit,#wake-song .gold').length,
                gold:document.querySelectorAll('#wake-song .gold').length};
        }''')
        print(label, trials, page.inner_text('#wake-record'), flush=True)
        capture(label+'-result')
        assert not problems, problems
        return trials

    page = new_page(1312, 820)
    page.click('#b-begin')
    page.wait_for_timeout(450)
    capture('title')
    story = page.evaluate('JSON.stringify(CH.Save.data)')
    page.click('#b-sail')
    phase('chart')
    assert page.evaluate('document.activeElement.id')=='wake-start'
    capture('chart')
    start()
    page.keyboard.down('ArrowLeft')
    page.wait_for_function("parseFloat(document.querySelector('#wake-needle').style.left)<28")
    page.keyboard.up('ArrowLeft')
    page.evaluate("window.dispatchEvent(new Event('blur'))")
    phase('paused')
    snapshot=page.evaluate("document.querySelector('#wake-needle').style.left")
    page.wait_for_timeout(560)
    assert snapshot==page.evaluate("document.querySelector('#wake-needle').style.left")
    page.click('#wake-next')
    phase('playing')
    assert page.evaluate("parseFloat(document.querySelector('#wake-needle').style.left)")==50
    page.keyboard.press('Escape')
    phase('paused')
    page.keyboard.press('Escape')
    phase('playing')
    page.keyboard.press('Escape')
    page.click('#wake-leave')
    assert best() is None
    report('pause and resume, focus loss, restart and abandoned attempts do not score')

    page.click('#b-sail')
    missed=play('drift', False, False)
    assert missed['lit']<6 and missed['gold']==0
    assert page.inner_text('#wake-caption').lower()=='lights to find'
    assert page.evaluate('CH.Wake.award(CH.Harbours.towns[0])')==0
    report('no-input drift cannot win')
    trial=play('bronze', True, False)
    assert trial['lit']>=6 and trial['gold']==0
    assert page.evaluate('CH.Wake.award(CH.Harbours.towns[0])')==1
    report('earned first ship bell by steering without chimes')

    for i,(port,total) in enumerate([('ray',8),('ember',10),('cerulean',12),('rose',14)]):
        if i:
            page.click('#wake-next')
            phase('chart')
        assert page.get_attribute('#wake-'+port,'aria-pressed')=='true'
        trial=play(port)
        assert trial['arrows']>0 and trial['lit']==trial['gates']==total and trial['gold']==total
        assert best()[port]=={'hits':total,'echo':total}
        assert page.evaluate('port=>CH.Wake.award(CH.Harbours.port(port))',port)==2
        report('earned gold by visible cues alone:',port)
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
    page.wait_for_selector('#wake-bell.ready')
    page.tap('#wake-bell')
    page.wait_for_selector('#wake-song .gold',state='attached')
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
