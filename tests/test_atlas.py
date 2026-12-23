"""Acceptance checks for the offline Living Atlas, including a real walk out from the Prism."""
import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright

from run_tests import launch

ROOT = Path(__file__).resolve().parents[1]


def exercise(browser, target, shots):
    page = browser.new_page(viewport={'width': 1380, 'height': 860}, locale='en', reduced_motion='reduce')
    page.set_default_timeout(30000)
    errors = []
    outside = []
    page.on('pageerror', lambda e: errors.append(str(e.stack)))
    page.on('request', lambda req: outside.append(req.url) if req.url.startswith(('http:', 'https:')) else None)

    def photo(name):
        if not shots:
            return
        shots.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(shots / (name + '.png')), timeout=45000)

    page.goto(target.as_uri() + '?test&mute')
    page.wait_for_function('!!window.CH?.debug')
    page.evaluate('document.fonts.ready')
    photo('boot')
    page.click('#b-begin')
    photo('title')
    page.click('#b-atlas')
    assert page.locator('#atlas-caption').inner_text().endswith('0/12')
    assert page.locator('.merit.earned').count() == 0
    page.click('#atlas-back')
    page.evaluate('CH.Save.settings.textSpeed = 0')
    page.click('#b-new')
    page.locator('#rf-answers button').filter(has_text='Jade').click()
    for i in range(3):
        page.locator('#rf-answers button').nth(i % 2).click()
    page.wait_for_function("CH.Game.state === 'explore'")
    page.evaluate('CH.Game.tut = null; CH.UI.tutorial(null)')
    page.keyboard.press('KeyT')
    page.click('[data-region="ray"]')
    page.wait_for_function("!!CH.Waystars.target() && !document.querySelector('#b-trail').hidden")
    assert page.evaluate("CH.Waystars.target().r.id") == 'ray'
    # Stop well before the star (z 124): on a loaded host the key can come up seconds late,
    # and a walker who has run past it never meets the prompt.
    page.keyboard.down('w')
    try:
        page.wait_for_function('CH.Player.pos.z > 92', polling='raf', timeout=45000)
    finally:
        page.keyboard.up('w')
    page.wait_for_function('CH.Player.vel.length() < 1')
    photo('bridge')
    page.keyboard.down('w')
    try:
        page.wait_for_function("CH.Game.prompt?.text.includes('Waystar')", polling='raf')
    except Exception:
        print('no Waystar prompt; the walker is at', page.evaluate('CH.Player.pos.toArray()'), flush=True)
        raise
    finally:
        page.keyboard.up('w')
    page.keyboard.press('e')
    page.locator('#rf-answers button[data-v="later"]').click()
    assert page.evaluate('CH.Waystars.count() === 0')
    page.wait_for_function("CH.Game.prompt?.text.includes('Waystar')")
    page.keyboard.press('e')
    page.locator('#rf-answers button[data-v="0"]').wait_for()
    photo('waystar')
    page.locator('#rf-answers button[data-v="0"]').click()
    page.locator('#rf-answers button[data-v="return"]').click()
    assert page.evaluate('CH.Waystars.count() === 1 && !CH.Waystars.target()')
    assert page.evaluate('CH.Atlas.earned()') == 2
    print('PASS real keyboard walk from the Prism to Ray, tracker, defer, answer and first two achievements.', flush=True)
    page.keyboard.press('Escape')
    page.click('#b-pz-atlas')
    page.click('#atlas-colours')
    before = page.evaluate('JSON.stringify(CH.Save.data)')
    page.locator('.atlas-trial button').first.click()
    assert page.locator('.atlas-result').inner_text().startswith('With this choice')
    assert page.evaluate('JSON.stringify(CH.Save.data)') == before
    page.click('#atlas-back')
    assert page.evaluate("CH.Game.state === 'paused'")
    page.click('#b-resume')
    page.reload()
    page.wait_for_function('!!window.CH?.debug')
    page.click('#b-begin')
    page.click('#b-continue')
    page.wait_for_function("CH.Game.state === 'explore'")
    assert page.evaluate("CH.Waystars.answer('ray') === 0 && CH.Atlas.earned() === 2")
    print('PASS alternate-answer preview left the entire save unchanged and the first star survived reload.', flush=True)

    # Deterministic fixtures cover the rest of the state space, not a claim of 48 human playthroughs.
    answers = page.evaluate("""() => {
        const W = CH.Waystars;
        const d = CH.Save.data;
        const verdicts = new Set();
        const choose = v => document.querySelector(`#rf-answers [data-v="${v}"]`).click();
        const assert = (ok, message) => { if (!ok) throw Error(message); };
        d.settings.textSpeed = 0;
        for (const lang of ['en', 'id']) {
            d.settings.lang = lang;
            for (const site of W.sites) {
                const id = site.r.id;
                assert(site.y > CH.WORLD.sea && CH.WORLD.sector(site.x, site.z) === site.r.index, id + ' placement');
                assert(W.update({x: site.x, y: site.y, z: site.z}) === site, id + ' reach');
                const q = W.stories[id];
                for (const pick of [0, 1]) {
                    delete d.waystars[id];
                    CH.Game.scene(done => W.visit(site, done));
                    choose(pick);
                    const result = document.getElementById('rf-speech').textContent;
                    assert(result === q.paths[pick].result[lang], id + ' result');
                    verdicts.add(result);
                    choose('return');
                    CH.Game.scene(done => W.visit(site, done));
                    assert(document.getElementById('rf-answers').childElementCount === 1, id + ' replay');
                    choose('return');
                    assert(W.answer(id) === pick, id + ' saved');
                }
            }
        }
        assert(W.count() === 12, 'star total');
        assert(CH.Atlas.bearings().every(([a,b]) => a === 0 && b === 4), 'axis counts');
        d.settings.lang = 'en';
        CH.UI.applyText();
        return verdicts.size;
    }""")
    assert answers == 48, answers
    print('PASS all 12 dry sites, 48 distinct localized results and locked-in memories; three 4-choice axes.', flush=True)
    page.evaluate("""() => {
        const d = CH.Save.data;
        d.waystars.rose = 0;
        d.waystars.jade = 0;
        d.waystars.bloom = 0;
        d.waystars.stone = 0;
        d.waystars.citrine = 0;
        d.waystars.dusk = 0;
        for (let i=0; i<CH.Colours.MOMENTS.length; i++) CH.debug.answer(i, (i + 1) % CH.Colours.MOMENTS[i].o.length);
        for (const r of CH.REALMS) {
            d.seen[r.id] = true;
            d.restored[r.id] = true;
        }
        d.lensUsed = {rose:1,cerulean:1};
        d.scenes.bara = 1;
        CH.Story.STORY_REGIONS.forEach(id => d.puzzles[id] = {solved:true,found:true});
        Object.keys(CH.Side.SIDE).forEach(id => d.side[id] = {done:true});
        CH.Game.finale();
    }""")
    assert page.evaluate('CH.Atlas.earned()') == 11
    page.locator('#b-ferry').wait_for()
    photo('aura')
    page.click('#b-ferry')
    assert page.locator('#ferry').is_visible()
    page.locator('.fy-choice').nth(2).click()
    assert page.locator('#ferry').get_attribute('data-step') == 'sail'
    page.locator('.fy-buoy').first.click()
    page.locator('.fy-buoy').nth(1).click()
    page.locator('.fy-choice').first.click()
    page.locator('.fy-choice').last.click()
    photo('ferry')
    page.locator('.fy-choice').last.click()
    assert page.evaluate("CH.Game.state === 'aura' && CH.Atlas.earned() === 12")
    page.click('#s-aura [data-open-atlas="colours"]')
    photo('reading')
    page.click('#atlas-stars')
    photo('atlas')
    page.click('#atlas-merits')
    photo('merits')
    assert page.locator('.merit.earned').count() == 12
    print('PASS Aura to the ferry, old answer reused, home again, all 12 achievement conditions checked.', flush=True)
    for width, height in [(320, 568), (390, 844), (768, 1024), (844, 390)]:
        page.set_viewport_size({'width':width, 'height':height})
        for lang in ['en', 'id']:
            page.evaluate('(lang) => {CH.Save.settings.lang=lang; CH.UI.applyText()}',lang)
            for tab in ['colours', 'merits', 'stars']:
                page.click('#atlas-' + tab)
                overflow = page.evaluate("""() => [...document.querySelectorAll('#s-atlas, .atlas-window, .atlas-columns, #atlas-body, #s-atlas .atlas-tabs')]
                    .filter(el => el.scrollWidth > el.clientWidth + 2).map(el => [el.id || el.className, el.scrollWidth, el.clientWidth])""")
                assert not overflow, (width, lang, tab, overflow)
                if width == 390 and lang == 'en':
                    photo('phone-' + tab)
    page.set_viewport_size({'width':1280, 'height':800})
    page.click('#atlas-back')
    page.click('#b-au-again')
    page.click('#cf-yes')
    page.wait_for_function("CH.UI.current === 's-reflect'")
    assert page.evaluate('CH.Atlas.earned() === 12 && CH.Waystars.count() === 0 && CH.Save.data.acts.length === 0')
    page.evaluate('CH.Save.reset()')
    assert page.evaluate('CH.Atlas.earned() === 0 && CH.Waystars.count() === 0')
    assert not outside, outside
    assert not errors, errors[:1]
    print('PASS 24 Atlas layouts, restart vs full reset, zero external requests or script errors.', flush=True)
    page.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--file', type=Path, default=ROOT / 'Chromatica.html')
    parser.add_argument('--shots', type=Path)
    args = parser.parse_args()
    with sync_playwright() as p:
        browser = launch(p)
        exercise(browser, args.file.resolve(), args.shots)
        browser.close()
