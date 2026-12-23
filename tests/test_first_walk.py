"""Check what a first-time player leans on: the arrow, the prompts, the water's edge and a way out of every page."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright
from run_tests import launch

ROOT = Path(__file__).resolve().parents[1]

# Walks where the line at the top points, one step of the real player at a time. Nothing else steers.
# Held by a rock, it steps aside for a moment and tries again, as people do.
FOLLOW = """()=>{
    const P=CH.Player, H=CH.Harbours, W=CH.WORLD, D=CH.Save.data, S=CH.Spirits, dt=1/60;
    const key=(type,code)=>dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}));
    let down=false;
    const hold=on=>{ if (on!==down) key(on?'keydown':'keyup','KeyW'); down=on; };
    window.reset=set=>Object.assign(D,{harbourRoute:null,roadPin:null,guiding:null,bridgeNotes:0,havens:{},trail:'ray'},set);
    window.dry=(x,z)=>CH.World.height(x,z)>W.sea-.2 && CH.World.free(x,z,.9);
    window.follow=(x,z,arrived,limit=60)=>{
        hold(false);
        P.release();
        P.place(x,z,(x*7+z)%6.28);
        S.goal=null;
        let t=0, mark=[x,z], markT=0, why='late', wet=0, aside=0, side=1, held=0;
        while (t<limit) {
            const g=CH.Game.target();
            S.goal=g.mote||null;
            if (arrived()) { hold(false); return null; }
            if (g.wheel) { why='no arrow'; break; }
            const want=Math.atan2(g.x-P.pos.x,g.z-P.pos.z)+(aside>t ? side*1.3 : 0);
            const turn=Math.atan2(Math.sin(want-P.yaw),Math.cos(want-P.yaw));
            P.yaw+=Math.max(-2.4*dt,Math.min(2.4*dt,turn));
            hold(Math.abs(turn)<1);
            P.update(dt,true);
            CH.Wake.bridge(P.pos,t);
            t+=dt;
            if (CH.World.height(P.pos.x,P.pos.z)<W.sea-.2) wet++;
            const moved=Math.hypot(P.pos.x-mark[0],P.pos.z-mark[1]);
            if (t-markT>1.2 && moved<1 && Math.abs(turn)<1) {
                if (++held>8) { why='stuck'; break; }
                side=-side;
                aside=t+.6+held*.25;
            }
            if (t-markT>1.2 || Math.abs(turn)>=1) { mark=[P.pos.x,P.pos.z]; markT=t; }
        }
        const g=CH.Game.target();
        hold(false);
        return [why, x, z, P.pos.x, P.pos.z, g.text, wet].map(v=>typeof v==='number'?Math.round(v*10)/10:v);
    };
    window.within=(p,r)=>()=>Math.hypot(P.pos.x-p.x,P.pos.z-p.z)<r;
}"""


def arrow(page):
    """Every start leads to every harbour and story road, over bridges, piers, banks and open land."""
    page.evaluate(FOLLOW)
    lost = page.evaluate("""()=>{
        const H=CH.Harbours, out=[];
        const starts=[[0,34],[24.6,59.6],[54.8,44.4],[20,72],[20,77],[14,77],[7.8,60],[-7.8,96],[12,-9]];
        for (const t of H.towns) for (const a of [.4,2,3.6,5.2]) starts.push([t.x+Math.sin(a)*10.6,t.z+Math.cos(a)*10.6]);
        for (let i=0;i<12;i++) for (const r of [122,205,330]) starts.push([Math.sin(i*.5236+.2)*r,Math.cos(i*.5236+.2)*r]);
        const dryStarts=starts.filter(([x,z])=>dry(x,z));
        let walks=0;
        for (const id of CH.Story.STORY_REGIONS) {
            const stone=CH.Story.stones.find(s=>s.mi===CH.Story.next(id));
            for (const [x,z] of dryStarts) { walks++; reset({roadPin:id}); const bad=follow(x,z,within(stone,4)); if (bad) out.push([id,...bad]); }
        }
        for (const t of H.towns) for (const [x,z] of dryStarts) {
            walks++;
            reset({harbourRoute:t.id});
            const bad=follow(x,z,within(t.places[0],4.6));
            if (bad) out.push([t.name,...bad]);
        }
        return {walks,out};
    }""")
    assert lost['walks'] > 250 and len(lost['out']) <= lost['walks'] * .02, lost
    print('PASS the arrow alone leads', lost['walks'] - len(lost['out']), 'of', lost['walks'], 'walks to their goal', flush=True)

    first = page.evaluate("""()=>{
        const out=[];
        for (const [x,z] of [[0,34],[0,46],[7.5,58],[-7.5,70],[3,77],[0,88],[-12,16]]) {
            reset({});
            const boat=CH.Harbours.towns[0].places[0];
            const bad=follow(x,z,()=>within(boat,4.6)() && /the boat/.test(CH.Harbours.prompt(CH.Player.pos)?.text||''));
            if (bad) out.push(bad);
        }
        reset({});
        return out;
    }""")
    assert first == [], first
    print('PASS on the first walk the arrow ends at the boat', flush=True)


def laptop(browser, file, problems):
    page = browser.new_page(viewport={'width': 1366, 'height': 768}, offline=True, locale='en', reduced_motion='no-preference')
    page.set_default_timeout(45000)
    page.on('pageerror', lambda exc: problems.append(str(exc)))
    wait = page.wait_for_function
    page.goto(file.resolve().as_uri() + '?mute')
    page.wait_for_timeout(700)
    page.mouse.click(90, 90)
    wait("CH.Game.state==='title'")
    print('PASS a press anywhere starts, not only on the button', flush=True)

    # Every page opens with a way out you can see, and a press beside it is one too.
    page.click('#b-versions')
    for opener, screen in [('#b-about', 's-about'), ('#b-settings', 's-settings')]:
        page.evaluate("CH.Game.back()")
        wait("CH.Game.state==='title'")
        page.click(opener)
        wait("id=>CH.UI.current===id", arg=screen)
        box = page.locator('#' + screen + ' .cross').bounding_box()
        assert box and box['width'] >= 44 and box['height'] >= 44 and 0 <= box['y'] < 768 - 44, (screen, box)
        page.click('#' + screen + ' .cross')
        wait("CH.Game.state==='title'")
        page.click(opener)
        wait("id=>CH.UI.current===id", arg=screen)

    page.evaluate("CH.Game.back()")
    page.evaluate('CH.Save.settings.textSpeed=0')
    page.click('#b-new')
    page.locator('#rf-answers button').filter(has_text='Jade').click()
    for index in [1, 0, 1]:
        page.locator('#rf-answers button').nth(index).click()
    wait("CH.Game.state==='explore'")
    for opener, screen in [('#b-mirror', 's-mirror'), ('#b-journal', 's-journal'), ('#b-map', 's-map'), ('#b-pause', 's-pause')]:
        page.click(opener)
        wait("id=>CH.UI.current===id", arg=screen)
        page.wait_for_timeout(250)
        cross = page.locator('#' + screen + ' .cross')
        if cross.count():
            box = cross.first.bounding_box()
            assert box and box['width'] >= 44 and box['height'] >= 44 and 0 <= box['y'] < 768 - 44, (screen, box)
            cross.first.click()
        else:
            page.click('#b-resume')
        wait("CH.Game.state==='explore'")
    page.click('#b-mirror')
    wait("CH.UI.current==='s-mirror'")
    page.wait_for_timeout(250)
    page.mouse.click(12, 400)
    wait("CH.Game.state==='explore'")
    print('PASS every page shows a way out, and a press beside it closes it', flush=True)

    # Pushing straight at deep water says why, at most twice. Sliding along the edge stays quiet.
    said = page.evaluate("""()=>{
        const P=CH.Player, key=type=>dispatchEvent(new KeyboardEvent(type,{code:'KeyW'}));
        const push=(yaw,seconds)=>{
            const words=[], toast=CH.UI.toast;
            CH.UI.toast=text=>words.push(text);
            P.place(7.6,60,yaw);
            key('keydown');
            for (let i=0;i<seconds*60;i++) { CH.G.uTime.value+=1/60; P.update(1/60,true); }
            key('keyup');
            CH.UI.toast=toast;
            return words;
        };
        return {slant:push(.5,3), straight:push(Math.PI/2,3), again:push(Math.PI/2,3)};
    }""")
    assert said['slant'] == [] and len(said['straight']) == 1 and 'too deep' in said['straight'][0] and said['again'] == [], said
    print('PASS deep water says why it stops you, once', flush=True)

    # A Waystar that was answered is quiet until you have been away.
    star = page.evaluate("""()=>{
        const s=CH.Waystars.sites[3];
        CH.Player.place(s.x+2,s.z,0);
        CH.Player.camInit=false;
        return s.r.name;
    }""")
    wait("name=>CH.Game.prompt?.text.includes(name)", arg=star)
    page.keyboard.press('e')
    page.locator('#rf-answers button').first.click()
    page.locator('#rf-answers button').first.click()
    wait("CH.Game.state==='explore'")
    page.wait_for_timeout(500)
    assert page.evaluate("!/Waystar/.test(CH.Game.prompt?.text||'')"), page.evaluate('CH.Game.prompt?.text')
    page.evaluate("()=>{ const s=CH.Waystars.sites[3]; CH.Player.place(s.x+14,s.z+14,0); }")
    page.wait_for_timeout(300)
    page.evaluate("()=>{ const s=CH.Waystars.sites[3]; CH.Player.place(s.x+2,s.z,0); }")
    wait("name=>CH.Game.prompt?.text.includes(name)", arg=star)
    print('PASS an answered Waystar does not ask again until you come back', flush=True)
    arrow(page)
    page.close()


def phone(browser, file, problems):
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True,
                              has_touch=True, offline=True, locale='en')
    page = ctx.new_page()
    page.set_default_timeout(45000)
    page.on('pageerror', lambda exc: problems.append(str(exc)))
    wait = page.wait_for_function
    page.goto(file.resolve().as_uri() + '?mute')
    page.wait_for_timeout(700)
    page.tap('#b-begin')
    wait("CH.Game.state==='title'")
    page.evaluate("()=>{ CH.Save.settings.textSpeed=0; CH.Save.data.prologue=1; CH.Save.data.havens.ray={seen:true,clues:0,open:true}; CH.Game.resume(true); }")
    wait("CH.Game.state==='explore'")
    page.evaluate("()=>{ const p=CH.Harbours.towns[0].places[0]; CH.Player.place(p.x,p.z,CH.Harbours.towns[0].yaw); }")
    wait("CH.Game.prompt?.text.includes('the boat')")
    # Android asks for 48 px targets: the buttons that stay on screen while you walk get them on a touch screen.
    sizes = page.evaluate("""() => ['b-journal','b-mirror','b-map','b-pause','b-trail','b-lens'].map(id => {
        const el = document.getElementById(id), r = el.getBoundingClientRect();
        return [id, el.hidden || !r.width ? null : Math.round(r.width), Math.round(r.height)]; })""")
    assert all(w is None or (w >= 48 and h >= 48) for _, w, h in sizes), sizes
    assert sum(1 for _, w, _h in sizes if w) >= 5, sizes
    print('PASS on a touch screen the walking buttons are at least 48 px, as Android asks', flush=True)
    cdp = ctx.new_cdp_session(page)

    def touch(kind, x=0, y=0):
        points = [] if kind == 'touchEnd' else [{'x': x, 'y': y}]
        cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': points})

    touch('touchStart', 300, 340)
    touch('touchMove', 240, 340)
    touch('touchEnd')
    page.wait_for_timeout(400)
    assert page.evaluate("CH.Game.state") == 'explore', 'a drag to look around opened something'
    touch('touchStart', 80, 700)
    touch('touchEnd')
    page.wait_for_timeout(400)
    assert page.evaluate("CH.Game.state") == 'explore', 'a thumb on the stick opened something'
    # A busy machine can stretch one tap past the 300 ms the game allows, so give it a few.
    for _ in range(8):
        touch('touchStart', 230, 380)
        touch('touchEnd')
        page.wait_for_timeout(400)
        if page.evaluate("CH.UI.current") == 's-reflect':
            break
    assert page.evaluate("CH.UI.current") == 's-reflect', 'a tap on the thing itself opens it'
    print('PASS on a phone a tap on the thing itself opens it; looking and walking do not', flush=True)
    ctx.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--file', type=Path, default=ROOT / 'Chromatica.html')
    args = parser.parse_args()
    problems = []
    with sync_playwright() as pw:
        browser = launch(pw)
        laptop(browser, args.file, problems)
        phone(browser, args.file, problems)
        browser.close()
    assert not problems, problems
    print('PASS no script errors', flush=True)
