"""Sail in an older build, then open this one at the same origin: records and bells carry over.

The Windows player serves the game at https://chromatica.invalid/ from one profile, so an
upgrade is new game code reading what the old code wrote. This test does the same in Chromium
with the committed preview.6 build (or any --previous file). The old build sails with its own
code; nothing is copied or rewritten between the two builds.
desktop/pc/test_upgrade.py does the same with the real Windows packages and the story save.
"""
import argparse
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
from run_tests import launch
from test_lanternwake import PILOT

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://chromatica.invalid/'

# The preview.6 tests' pilot. It reads only the visible band and needle, as a player would,
# so it drives that build with no knowledge of later changes.
OLD_PILOT = r"""({steer,bells})=>{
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

BOOK = "JSON.parse(localStorage.getItem('chromatica.wake.v1')||'{}')"
AWARDS = "Object.fromEntries(CH.Harbours.towns.map(t=>[t.id,CH.Wake.award(t)]))"
# The bells hang on Nightjar's forestay; the Atlas viewer shows the boat and counts them.
BELLS = """Object.fromEntries(CH.Harbours.towns.map(t=>[t.id,[
    !!CH.Nightjar.view.scene.getObjectByName('Ship bell / '+t.name)?.visible,
    !!CH.Nightjar.view.scene.getObjectByName('Gold rim / '+t.name)?.visible]]))"""


def sail(page, route, pilot, setting, retries=1):
    """Sail one route from the title chart with the given pilot; return to the title.

    The current pilot is armed before Set sail; the preview.6 pilot takes the helm after it,
    as that build's own tests did.
    """
    for attempt in range(retries+1):
        page.click('#b-sail')
        page.wait_for_function("CH.Game.state==='helm' && document.querySelector('#s-helm').dataset.state==='chart'")
        page.click('#wake-'+route)
        if pilot is PILOT:
            page.evaluate(pilot, setting)
            page.click('#wake-start')
        else:
            page.click('#wake-start')
            page.evaluate(pilot, setting)
        page.wait_for_function('window.trace.done', timeout=150000)
        summary = page.inner_text('#wake-task')+' | '+page.inner_text('#wake-record')
        page.click('#wake-leave')
        page.wait_for_function("CH.Game.state==='title'")
        hits = page.evaluate(BOOK).get(route, {}).get('hits', 0)
        if hits or attempt == retries:
            return summary
        print(f'NOTE {route}: no record on attempt {attempt+1}; sailing again', flush=True)
    return ''


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--file', type=Path, default=ROOT / 'Chromatica.html')
    parser.add_argument('--previous', type=Path, help='older single-file build; default is the committed preview.6')
    parser.add_argument('--ref', default='c1a92c3', help='commit whose Chromatica.html is the older build')
    parser.add_argument('--shots', type=Path)
    args = parser.parse_args()
    if args.previous:
        old_html = args.previous.read_bytes()
    else:
        old_html = subprocess.run(['git', 'show', args.ref+':Chromatica.html'], cwd=ROOT,
                                  capture_output=True, check=True).stdout
    new_html = args.file.read_bytes()
    assert old_html != new_html
    if args.shots:
        args.shots.mkdir(parents=True, exist_ok=True)
    installed = {'html': old_html}
    problems = []

    def serve(route):
        url = route.request.url
        if url == ORIGIN or url.startswith(ORIGIN+'?'):
            route.fulfill(status=200, content_type='text/html; charset=utf-8', body=installed['html'])
        else:
            problems.append('request '+url)
            route.abort()

    with sync_playwright() as pw:
        browser = launch(pw)
        context = browser.new_context(viewport={'width': 1280, 'height': 800}, locale='en',
                                      reduced_motion='no-preference')
        context.route('**/*', serve)
        page = context.new_page()
        page.set_default_timeout(45000)
        page.on('pageerror', lambda exc: problems.append(str(exc)))

        def boot():
            page.goto(ORIGIN+'?mute')
            page.click('#b-begin')
            page.wait_for_function("CH.Game.state==='title'")
            return page.evaluate('CH.VERSION')

        def photo(name):
            if args.shots:
                page.wait_for_timeout(300)
                page.screenshot(path=args.shots / (name+'.png'))

        before = boot()
        assert page.evaluate(BOOK) == {}, 'start from an empty profile'
        # A full song on Starwell and a quiet, steering-only crossing at Cinder's kilns.
        for route, setting in [('ray', {'steer': True, 'bells': True}), ('ember', {'steer': True, 'bells': False})]:
            print('Sailed', route, 'in', before+':', sail(page, route, OLD_PILOT, setting), flush=True)
        old_book = page.evaluate(BOOK)
        old_awards = page.evaluate(AWARDS)
        old_title = page.inner_text('#wake-earned')
        print('PASS', before, 'sailed with its own code:', old_book, old_awards, repr(old_title), flush=True)
        assert set(old_book) == {'ray', 'ember'}, old_book
        assert old_awards['ray'] >= 1 and old_awards['ember'] >= 1, old_awards
        assert old_book['ember']['echo'] == 0, old_book

        installed['html'] = new_html
        after = boot()
        assert after != before, (before, after)
        assert page.evaluate(BOOK) == old_book, 'opening the new build must not rewrite the log'
        new_awards = page.evaluate(AWARDS)
        assert new_awards == old_awards, (old_awards, new_awards)
        assert page.inner_text('#wake-earned') == old_title, page.inner_text('#wake-earned')
        page.click('#b-atlas')
        page.click('#atlas-havens')
        page.click('#nj-preview')
        page.wait_for_function("CH.Game.state==='sailing' && !!CH.Nightjar.view")
        bells = page.evaluate(BELLS)
        aboard = page.inner_text('#nj-lights')
        earned = sum(1 for t in new_awards if new_awards[t])
        assert all(bells[t] == [new_awards[t] > 0, new_awards[t] > 1] for t in bells), (bells, new_awards)
        assert aboard.split()[-3:] == [str(earned), '/', '4'], aboard
        photo('nightjar-bells-after-upgrade')
        page.click('#nj-end')
        page.wait_for_function("CH.Game.state==='atlas'")
        page.click('#atlas-back')
        page.wait_for_function("CH.Game.state==='title'")
        page.click('#b-sail')
        page.wait_for_function("CH.Game.state==='helm' && document.querySelector('#s-helm').dataset.state==='chart'")
        chips = page.evaluate("Object.fromEntries(CH.Harbours.towns.map(t=>[t.id,document.getElementById('wake-best-'+t.id)?.textContent]))")
        for route, total in [('ray', 8), ('ember', 10)]:
            entry = old_book[route]
            assert chips[route].startswith(f"{entry['hits']}/{total} · {entry['echo']} "), (route, chips)
        assert chips['cerulean'] == chips['rose'] == 'Not sailed', chips
        photo('chart-after-upgrade')
        page.click('#wake-leave')
        page.wait_for_function("CH.Game.state==='title'")
        print('PASS', after, 'reads the same log: awards', new_awards, 'title', repr(page.inner_text('#wake-earned')),
              'chart', chips, 'boat bells', bells, flush=True)

        # A weaker crossing in the new build must keep the better record the old build wrote.
        print('Sailed ray in', after+':', sail(page, 'ray', PILOT, {'steer': True, 'bells': False}), flush=True)
        kept = page.evaluate(BOOK)
        ray_old, ray_new = old_book['ray'], kept['ray']
        assert (ray_new['hits'], ray_new['echo']) >= (ray_old['hits'], ray_old['echo']), (ray_old, ray_new)
        assert kept['ember'] == old_book['ember'], kept
        photo('title-after-upgrade')
        assert not problems, problems
        print('PASS a new-build crossing kept the better preview record:', kept, flush=True)
        browser.close()


if __name__ == '__main__':
    main()
