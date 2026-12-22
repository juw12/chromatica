"""Controller simulation and interrupted-save checks. No real player profiles or data."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright
from run_tests import launch

ROOT = Path(__file__).resolve().parents[1]
VIRTUAL = """
(() => {
  const virtual = {id:'Playtest Controller', connected:true, index:0, mapping:'standard',
    axes:[0,0,0,0], buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
  window.fixture={virtual,unplugged:false,unavailable:false};
  Object.defineProperty(navigator,'getGamepads',{value:()=>{
    if(fixture.unavailable) throw new DOMException('Controller access disabled','SecurityError');
    return fixture.unplugged ? [null] : [virtual];
  }});
})();
"""


def step(page, script=''):
    page.evaluate("""async () => {
        const p=window.fixture?.virtual;
        const f=window.fixture;
        """ + script + """
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    }""")


def tap(page,index):
    step(page,f'p.buttons[{index}].pressed=true;')
    step(page,f'p.buttons[{index}].pressed=false;')


def check_pad(browser,url):
    page=browser.new_page(viewport={'width':1200,'height':760},locale='en')
    page.set_default_timeout(25000)
    page.add_init_script(VIRTUAL)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url)
    page.wait_for_function('window.CH?.Game?.state==="boot"')
    tap(page,0)
    page.wait_for_function('CH.Game.state==="title" && document.activeElement.id==="b-new"')
    tap(page,13)
    assert page.evaluate('document.activeElement.id')=='b-atlas'
    tap(page,0)
    page.wait_for_function('CH.Game.state==="atlas"')
    where='[document.activeElement.id, document.querySelector("#s-atlas").dataset.page].join()'
    assert page.evaluate(where)=='atlas-stars,stars'
    tap(page,15)
    assert page.evaluate(where)=='atlas-colours,colours', page.evaluate(where)
    tap(page,13)
    assert page.evaluate(where)=='atlas-back,colours', page.evaluate(where)
    tap(page,12)
    tap(page,14)
    assert page.evaluate(where)=='atlas-stars,stars', page.evaluate(where)
    print('PASS left and right turn the Atlas page at once, down leaves the tabs, up returns to the open one')
    tap(page,1)
    assert page.evaluate('CH.Game.state')=='title'
    print('PASS virtual pad boot, d-pad to Atlas and B back')
    page.evaluate('CH.Save.settings.textSpeed=0')
    page.click('#b-new')
    page.wait_for_function('CH.Game.state==="story" && document.activeElement.matches("#rf-answers button")')
    tap(page,0)
    for i in range(3):
        page.wait_for_function('document.activeElement.matches("#rf-answers button")')
        tap(page,0)
    page.wait_for_function('CH.Game.state==="explore"')
    start=page.evaluate('CH.Player.pos.z')
    step(page,'p.axes[1]=-1;')
    page.wait_for_function('z=>CH.Player.pos.z>z+3',arg=start)
    step(page,'p.axes[1]=0;')
    tap(page,9)
    page.wait_for_function('CH.Game.state==="paused"')
    tap(page,9)
    page.wait_for_function('CH.Game.state==="explore"')
    tap(page,3)
    page.wait_for_function('CH.Game.state==="map"')
    tap(page,1)
    page.wait_for_function('CH.Game.state==="explore"')
    step(page,'CH.Player.yaw+=1.2;')
    turned=page.evaluate('CH.Player.yaw')
    tap(page,5)
    page.wait_for_function('y=>CH.Game.state==="explore" && Math.abs(CH.Player.yaw-y)>.4',arg=turned)
    tap(page,8)
    page.wait_for_function('CH.Game.state==="journal"')
    tap(page,1)
    page.wait_for_function('CH.Game.state==="explore"')
    print('PASS prologue, analogue walk, start pause/resume, RB faces the trail, View journal, map and B back')
    step(page,'p.buttons[0].pressed=true; p.axes[1]=-1;')
    step(page,'f.unplugged=true;')
    unplug=page.evaluate("""() => ({jump:!!CH.Player.padJump, move:!!CH.Player.padMove,
        held:(CH.Player.padPrev||[]).some(Boolean),state:CH.Game.state})""")
    print('Disconnect while moving and jumping',unplug)
    step(page,'p.buttons[0].pressed=false; p.axes[1]=0; f.unplugged=false;')
    if page.evaluate('CH.Game.state')=='paused':
        tap(page,9)
    page.wait_for_function('CH.Game.state==="explore"')
    step(page,'f.unavailable=true;')
    step(page,'f.unavailable=false;')
    print('Gamepad permission errors',errors[:2])
    if page.evaluate('CH.Game.state')=='paused':
        page.keyboard.press('Escape')
        page.wait_for_function('CH.Game.state==="explore"')
    page.keyboard.press('Escape')
    page.wait_for_function('CH.Game.state==="paused"')
    page.keyboard.press('Escape')
    page.wait_for_function('CH.Game.state==="explore"')
    page.keyboard.press('KeyT')
    page.wait_for_function('CH.Game.state==="atlas"')
    page.keyboard.press('Escape')
    assert page.evaluate('CH.Game.state')=='explore'
    print('PASS Escape toggles pause, closes Atlas and resumes without re-pausing')
    page.keyboard.press('Escape')
    page.click('#b-quit')
    page.click('#b-new')
    page.wait_for_function('CH.UI.current==="s-confirm"')
    assert page.evaluate('document.activeElement.id')=='cf-no'
    for _ in range(4):
        page.keyboard.press('ArrowDown')
        assert page.evaluate('document.activeElement.id') in ['cf-no','cf-yes']
    page.keyboard.press('Escape')
    assert page.evaluate('CH.UI.current==="s-title" && CH.Save.data.acts.length===3')
    print('PASS confirmation focus stays on the two visible decisions, cancel keeps progress')
    print('PASS fallback keyboard navigation on disconnect')
    assert not any((unplug['jump'],unplug['move'],unplug['held'])),unplug
    assert not errors,errors[:1]
    page.close()


def check_prologue(browser,url):
    page=browser.new_page(viewport={'width':1024,'height':700},locale='en')
    page.set_default_timeout(18000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url)
    page.click('#b-begin')
    page.evaluate('CH.Save.settings.textSpeed=0')
    page.click('#b-new')
    page.locator('#rf-answers button').filter(has_text='Jade').click()
    for count in range(1,4):
        page.locator('#rf-answers button').first.click()
        page.wait_for_function('n=>CH.Save.data.acts.length===n',arg=count)
        page.reload()
        page.click('#b-begin')
        page.click('#b-continue')
        wanted='explore' if count==3 else 'story'
        page.wait_for_function('v=>CH.Game.state===v',arg=wanted)
        assert page.evaluate('CH.Save.data.acts.map(x=>x.i)')==list(range(count))
    print('PASS restart after each of the three prologue answers')
    # Model an interruption after the third answer was written but before its completion flag.
    page.evaluate("""() => {
        const slot='chromatica.save.v2';
        const d=JSON.parse(localStorage.getItem(slot));
        d.prologue=false;
        localStorage.setItem(slot,JSON.stringify(d));
    }""")
    page.reload()
    page.click('#b-begin')
    page.click('#b-continue')
    page.wait_for_function('CH.Game.state==="story" || CH.Game.state==="explore"')
    step(page)
    print('Interrupted at last-answer boundary',page.evaluate('CH.Game.state'),errors[:1])
    assert not errors and page.evaluate('CH.Game.state==="explore" && CH.Save.data.acts.length===3')
    page.close()


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--file',type=Path,default=ROOT/'Chromatica.html')
    args=ap.parse_args()
    failed=[]
    with sync_playwright() as p:
        browser=launch(p)
        for case in [check_prologue,check_pad]:
            try:
                case(browser,args.file.resolve().as_uri()+'?mute')
                print('PASS',case.__name__)
            except Exception as exc:
                print('FAIL',case.__name__,str(exc)[:350])
                failed.append(case.__name__)
                for context in list(browser.contexts):
                    context.close()
        browser.close()
    raise SystemExit(1 if failed else 0)
