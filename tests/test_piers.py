"""Check the four round piers: no corner to get wedged in, a view that is never just a wall, and an answer to every press."""
import argparse
from collections import Counter
from io import BytesIO
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright
from run_tests import launch
from test_first_walk import FOLLOW

ROOT = Path(__file__).resolve().parents[1]

# The real walker and the real camera, one step of 1/60 s at a time.
STEPS = """()=>{
    const P=CH.Player, H=CH.Harbours, dt=1/60;
    const key=(type,code)=>dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}));
    // One push in a fixed direction, as a person tries it.
    window.push=(x,z,yaw,seconds=1.2)=>{
        P.release();
        P.place(x,z,yaw);
        key('keydown','KeyW');
        for (let i=0;i<seconds*60;i++) { P.yaw=yaw; P.update(dt,true); }
        key('keyup','KeyW');
        return Math.hypot(P.pos.x-x,P.pos.z-z);
    };
    window.spots=(t,step)=>{
        const out=[];
        for (let lx=-11.5; lx<=11.5; lx+=step) for (let lz=-11.5; lz<=11.5; lz+=step) {
            const p=H.point(t,lx,lz);
            if (H.floor(p.x,p.z)!==null && CH.World.free(p.x,p.z,.69)) out.push([lx,lz,p.x,p.z]);
        }
        return out;
    };
}"""


def ways_out(page):
    """From every spot on a pier at least half of all directions lead somewhere."""
    tight = page.evaluate("""()=>{
        const out=[];
        let count=0;
        for (const t of CH.Harbours.towns) for (const [lx,lz,x,z] of spots(t,.5)) {
            count++;
            let ways=0;
            for (let k=0;k<12;k++) if (push(x,z,k*Math.PI/6)>1.5) ways++;
            if (ways<6) out.push([t.name,lx,lz,ways]);
        }
        return {count,out};
    }""")
    assert tight['count'] > 4000 and not tight['out'], tight
    print('PASS from all', tight['count'], 'spots on the four piers at least half of all directions are open', flush=True)


def arrow(page):
    """From all over a pier the line at the top leads to its letter, both neighbours and the boat."""
    lost = page.evaluate("""()=>{
        const H=CH.Harbours, D=CH.Save.data, out=[];
        let walks=0;
        for (const t of H.towns) {
            const from=[];
            for (const r of [10.2,8.2,4.5]) for (let k=0;k<12;k++) {
                const p=H.point(t,Math.sin(k*Math.PI/6+.13)*r,Math.cos(k*Math.PI/6+.13)*r);
                if (H.floor(p.x,p.z)!==null && CH.World.free(p.x,p.z,.75)) from.push([p.x,p.z]);
            }
            const steps=t.friend ? [
                ['letter',{seen:true,clues:0,open:false},t.places[0]],
                ['first voice',{seen:true,clues:2,open:true},t.places[1]],
                ['second voice',{seen:true,clues:1,open:true},t.places[2]],
                ['reply',{seen:true,clues:3,open:true},t.places[0]],
            ] : [['boat',{seen:true,clues:0,open:false},t.places[0]]];
            for (const [what,haven,goal] of steps) for (const [x,z] of from) {
                walks++;
                reset({harbourRoute:t.id,havens:{[t.id]:{...haven}}});
                const bad=follow(x,z,within(goal,3),30);
                if (bad) out.push([t.name,what,...bad]);
            }
        }
        reset({});
        return {walks,out};
    }""")
    assert lost['walks'] > 350 and not lost['out'], lost
    print('PASS the arrow leads', lost['walks'], 'of', lost['walks'], 'walks to the letter, the neighbours and the boat', flush=True)


def camera(page):
    """Standing, turning and walking, the camera never ends up inside a house."""
    inside = page.evaluate("""()=>{
        const P=CH.Player, H=CH.Harbours, out=[], dt=1/60;
        const key=type=>dispatchEvent(new KeyboardEvent(type,{code:'KeyW',bubbles:true}));
        let frames=0;
        const look=(what,t)=>{
            P.updateCamera(dt);
            frames++;
            const c=CH.R.camera.position;
            if (CH.Lanterns.indoors(c.x,c.y,c.z)) out.push([what,t.name,P.pos.x,P.pos.z,P.yaw,P.camDist].map(v=>typeof v==='number'?Math.round(v*100)/100:v));
        };
        for (const t of H.towns) for (const [lx,lz,x,z] of spots(t,2)) {
            P.release();
            P.place(x,z,0);
            P.pitch=.19;
            P.camInit=false;
            for (let i=0;i<240;i++) { P.yaw=i*Math.PI/120; P.update(dt,true); look('turning',t); }
            key('keydown');
            for (let i=0;i<90;i++) { P.yaw+=.02; P.update(dt,true); look('walking',t); }
            key('keyup');
        }
        return {frames,out:out.slice(0,8),count:out.length};
    }""")
    assert inside['frames'] > 60000 and inside['count'] == 0, inside
    print('PASS', inside['frames'], 'frames of turning and walking on the piers, the camera never in a house', flush=True)


def view(page):
    """Places where the camera stood inside a house in 4.0.0 and the whole picture was its wall."""
    for town, x, z, yaw in [(0, .5, -3, -110), (1, 4.1, -10.8, -121), (2, 3.2, -11.1, -128), (3, .5, -3, -110)]:
        page.evaluate("""([town,x,z,yaw])=>{
            const t=CH.Harbours.towns[town], P=CH.Player, H=CH.Harbours;
            let best=null;
            for (const [lx,lz,wx,wz] of spots(t,.5)) {
                const d=Math.hypot(lx-x,lz-z);
                if (!best || d<best.d) best={d,wx,wz};
            }
            P.release();
            P.place(best.wx,best.wz,t.yaw+yaw*Math.PI/180);
            P.pitch=.19;
            P.camInit=false;
        }""", [town, x, z, yaw])
        page.wait_for_timeout(700)
        shot = page.screenshot(clip={'x': 390, 'y': 150, 'width': 580, 'height': 430})
        picture = Image.open(BytesIO(shot)).convert('RGB').resize((58, 43)).tobytes()
        colours = Counter(tuple(value // 24 for value in picture[i:i + 3]) for i in range(0, len(picture), 3))
        most = colours.most_common(1)[0][1] / (58 * 43)
        assert most < .6 and len(colours) > 12, (town, x, z, yaw, most, len(colours))
    print('PASS with a back to the wall you still see the walker and the pier', flush=True)


def presses(page):
    """E with nothing in reach, the road button on the spot, a page with one way on, and a letter once read."""
    wait = page.wait_for_function

    def stand(town, x, z, yaw=0):
        page.evaluate("""([town,x,z,yaw])=>{
            const t=CH.Harbours.towns[town], p=CH.Harbours.point(t,x,z);
            CH.Player.release();
            CH.Player.place(p.x,p.z,t.yaw+yaw);
            CH.Player.camInit=false;
        }""", [town, x, z, yaw])
        page.wait_for_timeout(350)

    page.evaluate("()=>{ reset({harbourRoute:'ember'}); CH.Game.tut=null; CH.UI.tutorial(null); }")
    stand(1, 0, 6.5)
    assert page.evaluate("CH.Game.prompt") is None
    page.keyboard.press('e')
    page.wait_for_timeout(150)
    said = page.inner_text('#h-toast')
    assert said.startswith('Nothing to use here. Next: Cinder') and ' m ' in said, said
    page.click('#b-trail')
    page.wait_for_timeout(150)
    assert page.evaluate("CH.Game.state") == 'explore'
    print('PASS E with nothing in reach names the next goal:', said, flush=True)

    stand(1, .6, -1.6)
    wait("CH.Game.prompt?.text.includes('Cinder')")
    page.click('#b-trail')
    wait("CH.UI.current==='s-reflect'")
    assert page.locator('#rf-answers button').count() == 2
    page.wait_for_timeout(1000)
    page.keyboard.press('d')
    page.mouse.click(683, 60)
    page.wait_for_timeout(150)
    assert page.evaluate("CH.UI.current") == 's-reflect', 'a page with a choice waits for it'
    page.locator('#rf-answers button').first.click()
    wait("CH.Game.state==='explore'")
    print('PASS on the spot the road button opens the letter; a page with a choice waits for it', flush=True)

    for leave in [lambda: page.keyboard.press('d'), lambda: page.mouse.click(683, 60)]:
        page.evaluate("()=>{ CH.Save.data.havens.ember.clues=0; }")
        stand(1, 6.2, .6)
        wait("CH.Game.prompt?.text.includes('Pip')")
        page.keyboard.press('e')
        wait("CH.UI.current==='s-reflect'")
        assert page.locator('#rf-answers button').count() == 1
        leave()
        page.wait_for_timeout(100)
        assert page.evaluate("CH.UI.current") == 's-reflect', 'not before there was time to read'
        page.wait_for_timeout(1000)
        page.mouse.click(683, 690)
        assert page.evaluate("CH.UI.current") == 's-reflect', 'a press on the words keeps them'
        leave()
        wait("CH.Game.state==='explore'")
    print('PASS a page with one way on closes with a walk key or a press beside it, not at once', flush=True)

    page.evaluate("()=>{ Object.assign(CH.Save.data.havens.ember,{clues:3,open:true}); }")
    stand(1, .6, -1.6)
    wait("CH.Game.prompt?.text.includes('Answer Cinder')")
    page.keyboard.press('e')
    page.locator('#rf-answers button').first.click()
    page.locator('#rf-answers button').first.click()
    wait("CH.Game.state==='explore'")
    stand(1, .6, -1.6)
    wait("CH.Game.prompt?.text.includes('A new letter')")
    page.keyboard.press('e')
    page.locator('#rf-answers button').last.click()
    wait("CH.Game.state==='explore'")
    wait("/Read Cinder.s letter again/.test(CH.Game.prompt?.text)")
    page.evaluate("()=>{ CH.Save.data.havens=JSON.parse(JSON.stringify(CH.Save.data.havens)); CH.Harbours.restore(); }")
    wait("/Read Cinder.s letter again/.test(CH.Game.prompt?.text)")
    print('PASS a letter is new until it is read', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--file', type=Path, default=ROOT / 'Chromatica.html')
    args = parser.parse_args()
    problems = []
    with sync_playwright() as pw:
        browser = launch(pw)
        page = browser.new_page(viewport={'width': 1366, 'height': 768}, offline=True, locale='en')
        page.set_default_timeout(90000)
        page.on('pageerror', lambda exc: problems.append(str(exc)))
        page.goto(args.file.resolve().as_uri() + '?mute')
        page.wait_for_timeout(700)
        page.mouse.click(90, 90)
        page.wait_for_function("CH.Game.state==='title'")
        page.evaluate('CH.Save.settings.textSpeed=0')
        page.click('#b-new')
        page.locator('#rf-answers button').first.click()
        for index in [1, 0, 1]:
            page.locator('#rf-answers button').nth(index).click()
        page.wait_for_function("CH.Game.state==='explore'")
        page.evaluate(FOLLOW)
        page.evaluate(STEPS)
        for check in (presses, view, camera, arrow, ways_out):
            check(page)
        browser.close()
    assert not problems, problems
    print('PASS no script errors', flush=True)
