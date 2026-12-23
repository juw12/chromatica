"""Check the note, story pins, handoff from the helm and a pre-Lanternwake save."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright
from run_tests import launch
from test_lanternwake import PILOT

ROOT = Path(__file__).resolve().parents[1]


def play(browser, file, shots, previous):
    problems = []
    page = browser.new_page(viewport={'width':1280, 'height':800}, offline=True,
                            locale='en', reduced_motion='no-preference')
    page.set_default_timeout(45000)
    page.on('pageerror', lambda exc: problems.append(str(exc)))
    page.on('request', lambda req: problems.append(req.url) if req.url.startswith(('http:', 'https:')) else None)
    wait = page.wait_for_function
    if shots:
        shots.mkdir(parents=True, exist_ok=True)

    def photo(name):
        if shots:
            page.wait_for_timeout(280)
            page.screenshot(path=shots / (name+'.png'))

    def old_user():
        page.goto((previous or file).resolve().as_uri()+'?mute')
        page.click('#b-begin')
        page.evaluate('CH.Save.settings.textSpeed=0')
        page.click('#b-new')
        page.locator('#rf-answers button').filter(has_text='Jade').click()
        for index in [1, 0, 1]:
            page.locator('#rf-answers button').nth(index).click()
        wait("CH.Game.state==='explore' && CH.Save.data.acts.length===3")
        page.keyboard.press('Escape')
        page.click('#b-quit')
        wait("CH.Game.state==='title'")
        data = page.evaluate("JSON.parse(localStorage.getItem('chromatica.save.v2'))")
        if previous:
            assert 'roadPin' not in data and 'bridgeNotes' not in data
        else:
            data.pop('bridgeNotes')
            data.pop('roadPin')
        return data

    original = old_user()
    page.goto(file.resolve().as_uri()+'?mute')
    page.evaluate('''data=>{
        localStorage.setItem('chromatica.save.v2', JSON.stringify(data));
        localStorage.setItem('chromatica.wake.v1',JSON.stringify({
            ray:{hits:9,echo:1}, rose:{hits:14,echo:16}, ember:{hits:-2,echo:4},
            cerulean:{hits:'12',echo:4}, invalid:'bad'
        }));
    }''',original)
    page.reload()
    page.click('#b-begin')
    page.click('#b-continue')
    wait("CH.Game.state==='explore'")
    assert page.evaluate('CH.Save.data.acts')==original['acts']
    assert page.evaluate('CH.Save.data.roadPin===null && !CH.Save.data.bridgeNotes')
    assert page.evaluate('CH.Harbours.towns.every(t=>CH.Wake.award(t)===0)')
    print('PASS pre-upgrade story loaded, invalid sailing scores ignored', flush=True)

    for w,h in [(320,568),(390,844),(844,390),(1280,800)]:
        page.set_viewport_size({'width':w, 'height':h})
        page.wait_for_timeout(360)
        wait("!document.querySelector('#b-trail').hidden && !document.querySelector('#b-lens').hidden")
        a=page.locator('#b-trail').bounding_box()
        b=page.locator('#b-lens').bounding_box()
        assert a['x']>=b['x']+b['width'] or a['y']>=b['y']+b['height'], (w,h,a,b)
        photo('bridge-'+str(w))
    print('PASS Lens and trail do not overlap on the bridge', flush=True)
    page.keyboard.press('j')
    page.wait_for_selector('[data-road=ember]')
    photo('journal')
    page.click('[data-road=ember]')
    wait("CH.Game.state==='explore' && CH.Save.data.roadPin==='ember'")
    assert 'Prism' in page.inner_text('#b-trail')
    page.reload()
    page.click('#b-begin')
    page.click('#b-continue')
    wait("CH.Game.state==='explore' && CH.Save.data.roadPin==='ember'")
    page.keyboard.press('t')
    page.click('#atlas-havens')
    page.click('[data-haven=ray]')
    wait("CH.Game.state==='explore' && CH.Save.data.harbourRoute==='ray' && CH.Save.data.roadPin===null")
    page.keyboard.press('j')
    page.click('[data-road=rose]')
    wait("CH.Game.state==='explore' && CH.Save.data.roadPin==='rose' && !CH.Save.data.harbourRoute")
    # Read-only position queries and reversible fixtures cover all stages on each road.
    cases = page.evaluate('''()=>{
        const D=CH.Save.data, guide=CH.Side.guide;
        const save={acts:D.acts, roadPin:D.roadPin, puzzles:D.puzzles, enc:D.enc};
        const cases=[];
        const same=(t,p)=>Math.hypot(t.x-p.x,t.z-p.z)<.001;
        try {
            for (const ch of CH.Story.STORY_REGIONS) {
                D.roadPin=ch;
                D.puzzles={};
                D.enc={};
                D.acts=[...save.acts];
                const realm=CH.realmById(ch);
                const stones=CH.Story.stones.filter(s=>s.ch===ch);
                for (const s of stones) {
                    cases.push(same(guide(s),s));
                    D.acts.push({i:s.mi,k:0});
                }
                const tower=CH.Quest.towers[ch], spirit=CH.Spirits.list[realm.index];
                cases.push(same(guide(tower),tower));
                const before=guide(tower).title;
                D.puzzles[ch]={found:true,solved:false};
                cases.push(guide(tower).title!==before);
                D.puzzles[ch].solved=true;
                cases.push(same(guide(tower),spirit.sh));
                const home=CH.Harbours.port(ch);
                cases.push(same(guide(home),home.turn));
                // From another causeway: onto the island, then to the foot of the right bridge, never into the Prism.
                const back=guide({x:0,z:60});
                cases.push(Math.hypot(back.x,back.z)>6 && Math.hypot(back.x,back.z)<26 && Math.abs(back.x)<1 && back.title!==realm.name);
                const walk={x:0,z:60};
                let steps=0;
                while (steps++<900 && !(CH.WORLD.sector(walk.x,walk.z)===realm.index && Math.hypot(walk.x,walk.z)>60)) {
                    const g=guide(walk), d=Math.hypot(g.x-walk.x,g.z-walk.z);
                    if (d<.2) break;
                    walk.x+=(g.x-walk.x)/d*.4;
                    walk.z+=(g.z-walk.z)/d*.4;
                    if (Math.hypot(walk.x,walk.z)<5.6) break;
                }
                cases.push(CH.WORLD.sector(walk.x,walk.z)===realm.index && Math.hypot(walk.x,walk.z)>60);
            }
        } finally { Object.assign(D,save); }
        return cases;
    }''')
    assert len(cases)==36 and all(cases), cases
    print('PASS Journal pin persists; Atlas supersedes it and vice versa; all 36 road, tower, shrine, harbour and island bearings', flush=True)

    # Exercise the old dialogue and landing callback rather than injecting an arrival.
    page.evaluate('''()=>{
        const H=CH.Harbours, town=H.towns[0];
        const p=town.places[0];
        CH.Player.place(p.x,p.z,town.yaw);
        CH.Player.camInit=false;
    }''')
    wait("CH.Game.prompt?.text.includes('the boat')")
    page.keyboard.press('e')
    page.click('#rf-answers [data-v=cerulean]')
    # The first crossing asks who steers, so nobody has to find the helm in a five-second trip.
    page.click('#rf-answers [data-v=helm]')
    assert page.evaluate('CH.Save.data.crossed===true')
    assert page.is_hidden('#wake-routes')
    assert page.inner_text('#wake-name')=='Windmere'
    page.click('#wake-start')
    page.evaluate(PILOT,{'steer':True,'bells':True})
    wait('window.trace.done', timeout=125000)
    assert page.inner_text('#wake-leave')=='Go ashore'
    # The bell is won and the harbour is next, so that button leads and has the focus.
    assert page.evaluate("document.activeElement.id")=='wake-leave'
    assert page.evaluate("[...document.querySelectorAll('#wake-actions .lead')].map(e=>e.id).join()")=='wake-leave'
    assert page.evaluate("CH.Wake.award(CH.Harbours.port('cerulean'))===2")
    photo('homecoming')
    page.click('#wake-leave')
    wait("CH.Game.state==='explore' && CH.Save.data.harbourRoute==='cerulean'")
    assert page.evaluate('CH.Player.enabled && !CH.Nightjar.view && !CH.Save.data.roadPin')
    assert page.evaluate('CH.Save.data.acts')==original['acts']
    assert page.evaluate("CH.Harbours.active(CH.Player.pos)?.id==='cerulean'")
    assert page.evaluate("CH.R.scene.getObjectByName('Ship bell / Windmere')?.visible")
    photo('ashore')
    assert not problems,problems
    print('PASS full story crossing: guided pier to Windmere, won gold, went ashore, answers unchanged', flush=True)
    page.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--shots', type=Path)
    parser.add_argument('--file', type=Path, default=ROOT / 'Chromatica.html')
    parser.add_argument('--previous', type=Path)
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=launch(pw)
        play(browser,args.file,args.shots,args.previous)
        browser.close()
