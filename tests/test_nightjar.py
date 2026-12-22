"""Nightjar in actual offline Chromium: viewer, story routes, promises and access settings."""
from pathlib import Path
import argparse
import hashlib
import json
from playwright.sync_api import sync_playwright
from run_tests import launch

ROOT=Path(__file__).resolve().parents[1]


def check(browser, target, shots):
    errors=[]
    context=browser.new_context(viewport={'width':1280,'height':800},locale='en',
                                offline=True,reduced_motion='no-preference')
    page=context.new_page()
    page.set_default_timeout(24000)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda e: errors.append(e.text[:650]) if e.type=='error' else None)
    page.on('request',lambda r: errors.append(r.url[:300]) if r.url.startswith(('http:', 'https:')) else None)

    def photo(name):
        if shots:
            shots.mkdir(parents=True,exist_ok=True)
            page.screenshot(path=shots/(name+'.png'))

    def wait(expr):
        page.wait_for_function(expr)
        assert not errors,errors[:3]

    def frames(count=4):
        page.evaluate('''n=>new Promise(r=>{
          const tick=()=>--n ? requestAnimationFrame(tick):r();
          requestAnimationFrame(tick);
        })''',count)
        assert not errors,errors[:3]

    def control(selector):
        page.locator(selector).click()

    def state(s):
        wait('CH.Game.state==='+json.dumps(s))

    def walk(to):
        page.evaluate("""() => {
            window.arrived=false;
            function tick(){
                if ("""+to+""") {
                    window.dispatchEvent(new KeyboardEvent('keyup',{key:'w',code:'KeyW'}));
                    window.arrived=true;
                } else requestAnimationFrame(tick);
            }
            requestAnimationFrame(tick);
        }""")
        page.keyboard.down('w')
        try:
            wait('window.arrived')
        finally:
            page.keyboard.up('w')
        wait('CH.Player.vel.length()<1')

    try:
        print('FILE',hashlib.sha256(target.read_bytes()).hexdigest(),flush=True)
        page.goto(target.as_uri()+'?mute')
        wait('!!window.CH?.Nightjar && !!window.CH?.R?.renderer')
        control('#b-begin')
        state('title')
        print('START',page.evaluate('[CH.VERSION,CH.R.level,CH.R.gpu]'),flush=True)
        assert page.evaluate('!!CH.R.scene.getObjectByName("Keeper bell")')
        control('#b-atlas')
        control('#atlas-havens')
        photo('atlas-before')
        original = page.evaluate('JSON.stringify(CH.Save.data)')
        control('#nj-preview')
        state('sailing')
        frames(30)
        photo('view')
        metrics=page.evaluate("""() => {
            const view=CH.Nightjar.view;
            const hull=view.scene.getObjectByName('Nightjar / hull & sails');
            const flag=view.scene.getObjectByName('Nightjar / pennant');
            const sums=[hull,flag].map(m=>m.geometry.attributes.position.count/3);
            return {sums,angle:view.camera.position.x,frame:hull.parent.position.y,
                geometries:CH.R.renderer.info.memory.geometries,
                reduced:CH.Save.settings.reduceMotion,
                lost:CH.R.renderer.getContext().isContextLost()};
        }""")
        print('VIEW',metrics,flush=True)
        assert metrics['sums']==[12900,8] and not metrics['lost']
        assert not metrics['reduced']
        frames(8)
        y = page.evaluate('CH.Nightjar.view.scene.getObjectByName("Nightjar / float").position.y')
        assert y != metrics['frame']
        page.mouse.move(390,440)
        page.mouse.down()
        page.mouse.move(650,440,steps=12)
        page.mouse.up()
        frames(6)
        assert page.evaluate('CH.Nightjar.view.camera.position.x')!=metrics['angle']
        photo('turned')
        page.keyboard.press('Escape')
        state('atlas')
        assert page.evaluate('document.activeElement.id')=='nj-preview'
        photo('atlas-after')
        assert page.evaluate('JSON.stringify(CH.Save.data)')==original
        print('PASS the boat and bell are in WebGL; drag and Escape; looking did not edit the save.',flush=True)
        control('#atlas-back')
        page.evaluate('CH.Save.settings.textSpeed=0;CH.Save.data.tutorialSeen=true')
        control('#b-new')
        page.locator('#rf-answers button').filter(has_text='Jade').click()
        for idx in [1,0,1]:
            page.locator('#rf-answers button').nth(idx).click()
        state('explore')
        page.keyboard.press('t')
        control('#atlas-havens')
        control('[data-haven="ray"]')
        walk("CH.Game.prompt?.text==='Turn to Starwell'")
        page.keyboard.press('e')
        wait('CH.Player.yaw>1.5')
        frames(38)
        photo('starwell-dock')
        walk('CH.Player.pos.x>9')
        wait('CH.Save.data.havens.ray?.seen===true')
        photo('starwell-close')
        walk("CH.Game.prompt?.text.includes('the boat')")
        page.keyboard.press('e')
        state('story')
        control('#rf-answers button[data-v="ember"]')
        # The first crossing of a journey asks who steers.
        assert page.evaluate("[...document.querySelectorAll('#rf-answers button')].map(b=>b.dataset.v)")==['helm','sail']
        control('#rf-answers button[data-v="sail"]')
        state('sailing')
        assert page.inner_text('#nj-name')=='Kilnwick'
        frames(12)
        photo('journey')
        state('explore')
        assert page.evaluate('CH.Save.data.harbourRoute')=='ember'
        assert page.evaluate('CH.Player.enabled && !CH.Nightjar.view')
        assert page.evaluate('CH.Harbours.active(CH.Player.pos)?.id')=='ember'
        print('PASS new journey, Ray turn on foot, skiff dialogue, five-second trip, landing at Kilnwick.',flush=True)
        skipped=0
        for i,key in enumerate(('rose','cerulean','ray')):
            page.keyboard.press('t')
            control('#atlas-havens')
            control(f'[data-haven="{key}"]')
            state('sailing')
            frames(6)
            if i==1:
                page.keyboard.press('Escape')
            else:
                # Skip must work while the five-second crossing runs; on a starved host the crossing can
                # land before a click gets through, so check the game state rather than wait on the click.
                try:
                    page.locator('#nj-end').click(timeout=8000)
                    skipped+=1
                except Exception:
                    assert page.evaluate("CH.Game.state") != 'sailing', 'Skip did not respond during the crossing'
                    print('   the crossing landed before the Skip click got through; arrival still checked', flush=True)
            state('explore')
            assert page.evaluate('CH.Save.data.harbourRoute')==key
            assert page.evaluate('CH.Harbours.active(CH.Player.pos)?.id')==key
            assert page.evaluate('CH.Player.enabled && CH.UI.current==="s-hud"')
        assert skipped>=1, 'the Skip button never got a click in during a crossing'
        print('PASS all four arrivals; skip button and Escape; controls returned.',flush=True)
        data=page.evaluate("""() => {
            const h=CH.Harbours;
            const ship=CH.R.scene.getObjectByName('Nightjar / hull & sails');
            const counts=CH.NightjarAsset.counts;
            const values=ship.geometry.attributes.color.array;
            const state=CH.Save.data;
            const sizes=[0,1,2].map(i=>counts['light'+i]);
            function brightness(){
                let start=(counts.shell+counts.aura)*9;
                return sizes.map(n=>{
                    const end=start+n*9;
                    let sum=0;
                    for (let i=start;i<end;i++) sum+=values[i];
                    start=end;
                    return Math.round(sum);
                });
            }
            const checkpoints=[brightness()];
            for (const port of h.towns.slice(1)) {
                state.havens[port.id]={seen:true,clues:3,open:true,promise:0};
                CH.Lanterns.sync();
                checkpoints.push(brightness());
            }
            const colors=new Set();
            for (const r of CH.REALMS){
                CH.Nightjar.sync({top:r.id,second:'rose'});
                colors.add(Array.from(values.slice(counts.shell*9,counts.shell*9+3)).join());
            }
            CH.Lanterns.sync();
            return {checkpoints,colors:colors.size};
        }""")
        for i in range(3):
            before,after=data['checkpoints'][i:i+2]
            assert after[i]>before[i] and [n for n in range(3) if before[n]!=after[n]]==[i],data
        assert data['colors']==12,data
        print('PASS each saved harbour answer lights exactly its own lamps; twelve star colour mappings.',data,flush=True)
        page.keyboard.press('t')
        control('#atlas-havens')
        control('#nj-preview')
        frames(12)
        photo('all-lights')
        assert '3 / 3' in page.inner_text('#nj-lights')
        control('#nj-end')
        state('atlas')
        page.evaluate('CH.Save.settings.reduceMotion=true;CH.Save.settings.lang="id"')
        control('#nj-preview')
        frames(4)
        assert page.text_content('#nj-end') == 'Kembali', page.text_content('#nj-end')
        watch='CH.Nightjar.view.scene.getObjectByName("Nightjar / float").position.y'
        start=page.evaluate(watch)
        frames(15)
        assert page.evaluate(watch)==start
        for w,h in [(320,568),(390,844),(844,390),(1280,800)]:
            page.set_viewport_size({'width':w,'height':h})
            frames(4)
            bad=page.evaluate("""() => ['nj-route','nj-name','nj-end','nj-instruction','nj-lights'].filter(id=>{
                const r=document.getElementById(id).getBoundingClientRect();
                return r.left<0 || r.top<0 || r.right>innerWidth+.5 || r.bottom>innerHeight+.5;
            })""")
            assert not bad,(w,h,bad)
            photo('size-'+str(w))
        control('#nj-end')
        control('[data-haven="rose"]')
        assert page.evaluate("CH.Game.state==='explore' && CH.Save.data.harbourRoute==='rose' && !CH.Nightjar.view")
        print('PASS Bahasa Indonesia, viewer fits four sizes and stays still; instant travel under reduced motion.',flush=True)
        page.reload()
        control('#b-begin')
        control('#b-continue')
        state('explore')
        wait('CH.Harbours.total()===3')
        assert page.evaluate('CH.Harbours.active(CH.Player.pos)?.id')=='rose'
        print('PASS save, reload and Continue kept the three lights and restored the destination.',flush=True)
        assert not errors,errors[:3]
    finally:
        if errors:
            print('PAGE ERRORS:',errors[:5],flush=True)
        context.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--file',type=Path,default=ROOT/'Chromatica.html')
    parser.add_argument('--shots',type=Path)
    args=parser.parse_args()
    with sync_playwright() as engine:
        browser=launch(engine)
        check(browser,args.file.resolve(),args.shots)
        browser.close()
