"""Real input to Starwell, then deterministic fixtures for each harbour, both languages and duets."""
from pathlib import Path
import argparse
import struct
from playwright.sync_api import sync_playwright
from run_tests import launch

ROOT = Path(__file__).resolve().parents[1]


def run(browser, path, shots):
    page = browser.new_page(viewport={'width':1400,'height':862},locale='en',reduced_motion='reduce')
    page.set_default_timeout(45000)
    problems = []
    page.on('pageerror',lambda e: problems.append(str(e)))
    page.on('request',lambda req: problems.append(req.url) if req.url.startswith(('http:','https:')) else None)

    def photo(name):
        if shots:
            shots.mkdir(exist_ok=True,parents=True)
            page.screenshot(path=shots/(name+'.png'))

    def walk(condition):
        # Release on the arrival frame, not one slow test-runner round trip later.
        page.evaluate("""() => {
            window.arrived=false;
            const watch=()=>{
                if ("""+condition+""") {
                    window.dispatchEvent(new KeyboardEvent('keyup',{key:'w',code:'KeyW'}));
                    window.arrived=true;
                } else requestAnimationFrame(watch);
            };
            requestAnimationFrame(watch);
        }""")
        page.keyboard.down('w')
        try:
            page.wait_for_function('window.arrived', polling='raf')
        finally:
            page.keyboard.up('w')
        page.wait_for_function('CH.Player.vel.length()<1')

    def choose(v):
        page.locator(f'#rf-answers button[data-v="{v}"]').click()

    def scene():
        page.wait_for_function('!!CH.Game.prompt?.action')
        page.keyboard.press('e')
        page.wait_for_function("CH.Game.state==='story'")

    page.goto(path.as_uri()+'?test&mute')
    page.wait_for_function('!!window.CH?.debug')
    page.click('#b-begin')
    page.evaluate('CH.Save.settings.textSpeed=0;CH.Save.data.tutorialSeen=true')
    page.click('#b-new')
    page.locator('#rf-answers button').filter(has_text='Jade').click()
    for idx in [1,0,1]:
        page.locator('#rf-answers button').nth(idx).click()
    page.wait_for_function("CH.Game.state==='explore'")
    page.wait_for_function("document.getElementById('h-region').textContent==='The Prism'")
    page.keyboard.press('t')
    page.click('#atlas-havens')
    photo('harbours')
    page.click('[data-haven="ray"]')
    walk('CH.Game.prompt?.text===\'Turn to Starwell\'')
    page.keyboard.press('e')
    page.wait_for_function('CH.Player.yaw>1.5')
    page.wait_for_timeout(550)
    walk('CH.Player.pos.x>9')
    assert page.evaluate('CH.Save.data.havens.ray.seen')
    # A pier stands in the Prism's lake, but the place has a name, and the top of the screen says it.
    page.wait_for_function("document.getElementById('h-region').textContent==='Starwell'")
    photo('well')
    walk("CH.Game.prompt?.text.includes('the boat')")
    scene()
    choose('ember')
    choose('sail')
    page.wait_for_function("CH.Game.state==='explore'")
    walk("CH.Game.prompt?.text.includes('Cinder')")
    page.wait_for_function("document.getElementById('h-region').textContent==='Kilnwick'")
    page.keyboard.press('Escape')
    page.wait_for_function("CH.Game.state==='paused'")
    assert page.text_content('#pz-region')=='Kilnwick',page.text_content('#pz-region')
    page.evaluate('CH.Game.resume()')
    page.wait_for_function("CH.Game.state==='explore'")
    scene()
    choose('start')
    assert page.evaluate('CH.Save.data.havens.ember.open')
    print('PASS normal input: prologue, T, Track, W, E, crossing the side pier on foot, skiff, Cinder at Kilnwick.',flush=True)
    print('PASS on a harbour pier the HUD and the pause page name the town (Starwell, Kilnwick), on the island the Prism',flush=True)
    before = page.evaluate('JSON.stringify(CH.Save.data.acts)')
    page.keyboard.press('t')
    page.click('#atlas-friends')
    stored = page.evaluate('JSON.stringify(CH.Save.data)')
    page.fill('#duet-entry','Ray + Ray')
    page.click('#duet-compare')
    assert page.inner_text('.duet-error')
    page.fill('#duet-entry','')
    page.locator('#duet-entry').press_sequentially('Teal + Ember')
    page.keyboard.press('Enter')
    assert page.locator('#duet-save').is_visible()
    assert stored==page.evaluate('JSON.stringify(CH.Save.data)')
    photo('duet')
    with page.expect_download() as download:
        page.click('#duet-save')
    png=download.value.path().read_bytes()
    assert struct.unpack('>II',png[16:24])==(1080,1350)
    if shots:
        (shots/'card.png').write_bytes(png)
    page.click('#duet-pin')
    assert page.evaluate("CH.Save.data.guestLight.top==='teal' && CH.Harbours.towns[0].badges.length===2")
    page.reload()
    page.wait_for_function('!!window.CH?.debug')
    page.click('#b-begin')
    page.click('#b-continue')
    page.wait_for_function("CH.Game.state==='explore'")
    assert page.evaluate("CH.Save.data.guestLight.second==='ember' && CH.Save.data.havens.ember.open")
    page.keyboard.press('t')
    page.click('#atlas-havens')
    page.click('[data-haven="ray"]')
    page.wait_for_timeout(1050)
    photo('pair-well')
    page.keyboard.press('t')
    page.click('#atlas-friends')
    page.click('#duet-remove')
    assert page.evaluate('!CH.Save.data.guestLight && CH.Harbours.towns[0].badges.length===1')
    page.click('[data-pigment="jade"]')
    page.click('[data-pigment="rose"]')
    assert page.locator('#duet-save').is_visible()
    assert page.evaluate('JSON.stringify(CH.Save.data.acts)')==before
    print('PASS duet privacy, T in text input, colour swatches, card 1080x1350, opt-in save, reload and remove.',flush=True)
    page.click('#atlas-back')
    results=page.evaluate("""() => {
        const H=CH.Harbours, d=CH.Save.data;
        const assert=(cond,what)=>{if(!cond)throw Error(what)};
        const visit=(t,i)=>CH.Game.scene(done=>H.readAt(t,i,done));
        const pick=v=>document.querySelector(`#rf-answers button[data-v="${v}"]`).click();
        const replies=new Set();
        const changes=new Set();
        for(const t of H.towns) {
            for(let z=-20;z<=8;z+=0.1){
                const p=H.point(t,0,z);
                assert(CH.World.height(p.x,p.z)>CH.WORLD.sea,t.id+' pier');
                assert(!CH.World.blocked(p.x,p.z,H.level),t.id+' collider');
            }
            // Beside the boat, on the jetty's edge or on the bank, she can be boarded. The middle of the jetty stays quiet.
            const boat=(x,z)=>/the boat|perahu/.test(H.prompt(H.point(t,x,z))?.text||'');
            assert(boat(-1.5,-13) && boat(-12,-14) && !boat(0,-13.5),t.id+' boat');
            if(!t.friend) continue;
            for(const lang of ['en','id']){
                d.settings.lang=lang;
                for(const n of [0,1]){
                    delete d.havens[t.id];
                    d.trust[t.friend]=45;
                    visit(t,0);
                    pick('start');
                    visit(t,1+n);
                    pick('return');
                    const again={en:' again',id:' lagi'}[lang];
                    const caption=i=>H.prompt(t.places[i]).text;
                    assert(caption(1+n).endsWith(again) && !caption(2-n).endsWith(again),'who has spoken');
                    visit(t,1+n);
                    pick('return');
                    assert(d.havens[t.id].clues!==3,'not the same neighbour twice');
                    visit(t,2-n);
                    pick('return');
                    assert(d.havens[t.id].clues===3,'witnesses');
                    d.harbourRoute=t.id;
                    assert(H.target(t.places[0]).title.includes(t.who),'the pill names the letter');
                    visit(t,0);
                    pick(n);
                    replies.add(document.getElementById('rf-speech').textContent);
                    pick('return');
                    assert(H.complete(t) && t.skylines[n].visible && !t.skylines[1-n].visible,'skyline');
                    changes.add(H.callback(t.friend,lang));
                    visit(t,0);
                    assert(document.getElementById('rf-speech').textContent===H.memory(t).letter[lang],'revisit');
                    pick('return');
                    assert(d.trust[t.friend]===49,'bond award once');
                }
            }
        }
        assert(H.total()===3 && H.towns[0].beacons.every(m=>m.visible),'three return lights');
        const types=new Set();
        const sigils=new Set();
        const profiles=CH.REALMS.flatMap(r=>CH.REALMS.filter(s=>s!==r).map(s=>({top:r.id,second:s.id})));
        for(const lang of ['en','id']){
            d.settings.lang=lang;
            for(const a of profiles) for(const b of profiles){
                const c=CH.Duets.crossing(a,b);
                assert(Object.values(c).every(x=>typeof x==='string' && x.length>4),'comparison');
                types.add(c.title);
            }
        }
        d.settings.lang='en';
        for(const r of CH.REALMS){
           d.guestLight={top:r.id,second:CH.REALMS[(r.index+1)%12].id};
           CH.Lanterns.sync();
           const m=H.towns[0].badges[1];
           const xyz=m.geometry.getAttribute('position').array;
           assert(xyz.every(Number.isFinite),'geometry');
           sigils.add(Array.from(xyz.slice(-90)).join(','));
        }
        d.guestLight=null;
        CH.UI.applyText();
        CH.Save.save();
        return [replies.size,changes.size,types.size,sigils.size];
    }""")
    assert results==[12,12,12,12],results
    print('PASS 4 dry piers with a boat to board from both sides, 6 town choices in EN/ID, both orders, 12 letters and replies, 12 different monuments, 34,848 duet combinations.',flush=True)
    for idx,key in enumerate(['ray','ember','cerulean','rose']):
        page.evaluate("""idx=>{
            const t=CH.Harbours.towns[idx];
            if(idx===1)CH.Save.data.havens.ember.promise=0;
            CH.Harbours.land(t,CH.Game.toWorld);
        }""",idx)
        page.wait_for_timeout(1050)
        photo('town-'+key)
    page.keyboard.press('t')
    page.click('#atlas-havens')
    photo('log')
    for w,h in [(320,568),(390,844),(768,1024),(844,390)]:
        page.set_viewport_size({'width':w,'height':h})
        for lang in ['en','id']:
            page.evaluate('lang=>{CH.Save.settings.lang=lang;CH.UI.applyText()}',lang)
            for name in ['havens','friends']:
                page.click('#atlas-'+name)
                if name=='friends':
                    page.fill('#duet-entry','Rose + Teal')
                    page.click('#duet-compare')
                bad=page.evaluate("""() => [...document.querySelectorAll('#s-atlas, .atlas-window, .atlas-tabs, #atlas-body,.duet-row,.duet-pane,.port')].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>[el.id||el.className,el.scrollWidth,el.clientWidth])""")
                assert not bad,(w,h,lang,name,bad)
                if w==390 and lang=='en':
                    photo('phone-'+name)
    print('PASS 16 additional phone/tablet layouts.',flush=True)
    page.set_viewport_size({'width':1400,'height':862})
    page.evaluate("CH.Save.settings.lang='en';CH.UI.applyText()")
    page.click('#atlas-back')
    page.evaluate("""()=>{
        CH.Colours.MOMENTS.forEach((_,i)=>CH.debug.answer(i,0));
        CH.Game.finale();
    }""")
    page.click('#b-ferry')
    page.locator('.fy-choice').first.click()
    page.locator('.fy-buoy').nth(0).click()
    page.locator('.fy-buoy').nth(1).click()
    page.locator('.fy-choice').first.click()
    page.locator('.fy-choice').first.click()
    assert 'Cinder puts down the oar' in page.inner_text('#ferry')
    photo('ferry')
    page.locator('.fy-choice').last.click()
    page.click('#b-au-again')
    page.click('#cf-yes')
    page.wait_for_function("CH.UI.current==='s-reflect'")
    assert page.evaluate('!CH.Harbours.total() && !CH.Save.data.guestLight && !CH.Harbours.towns[0].badges.length')
    assert not problems,problems[:2]
    print('PASS the chosen bell returns on the ferry, a new journey resets the villages; no external requests or exceptions.',flush=True)
    page.close()


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--file',type=Path,default=ROOT/'Chromatica.html')
    ap.add_argument('--shots',type=Path)
    args=ap.parse_args()
    with sync_playwright() as p:
        browser=launch(p)
        run(browser,args.file.resolve(),args.shots)
        browser.close()
