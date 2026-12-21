"""Exercise the exact offline bundle in a real browser. Run: python lab/ferry/test_ferry.py."""
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

from build import bundle


def play(browser, chapter, folder):
    page = browser.new_page(viewport={'width': 1240, 'height': 880}, locale='en', reduced_motion='reduce')
    page.set_default_timeout(15000)
    errors = []
    requests = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda req: requests.append(req.url) if req.url.startswith(('https:', 'http:')) else None)
    page.goto(chapter.as_uri())
    page.evaluate('document.fonts.ready')
    page.locator('.fy-sound').click()
    assert page.locator('.fy-sound').get_attribute('aria-pressed') == 'false'
    assert page.evaluate("getComputedStyle(document.querySelector('.fy-boat canvas')).animationName") == 'none'
    # Work through actual UI buttons. Use keyboard and pointer as well as real touch in the separate mobile flow.
    progress = page.evaluate("""() => {
        const query = selector => document.querySelector(selector);
        const buttons = selector => [...document.querySelectorAll(selector)];
        const step = () => query('#ferry').dataset.step;
        const press = n => buttons('.fy-choice')[n].click();
        const light = n => buttons('.fy-buoy')[n].click();
        const check = (test, msg) => {
            if (!test) throw Error(msg);
        };
        const memories = new Set(), endings = new Set(), secrets = new Set();
        let runs = 0;
        const ids = [4, 10, 15];
        for (const lang of ['en', 'id']) {
            if (query('#ferry').lang !== lang) query('.fy-lang').click();
            for (const [r, route] of CH.FerryStories.entries()) {
                const moment = CH.Colours.MOMENTS[ids[r]];
                check(route.moment === ids[r] && moment.q.en.includes(route.name), 'wrong moment');
                for (let k = 0; k < 4; k++) {
                    for (let e = 0; e <= 1; e++) {
                        press(r);
                        check(step() === 'memory' && query('.fy-copy').textContent === moment.q[lang], 'road question');
                        check(buttons('.fy-choice').length === 4, 'road answers');
                        press(k);
                        const reply = query('.fy-copy').textContent;
                        check(step() === 'sail' && reply === route.memory[k][lang], 'wrong response');
                        memories.add(reply);
                        const first = (r + k) % 3;
                        light(first);
                        light(first);
                        check(buttons('.fy-choice').length === 1, 'revisit counted twice');
                        check(query('.fy-copy').textContent === route.finds[first][lang], 'wrong find');
                        light((first + 1) % 3);
                        check(buttons('.fy-choice').length === 2, 'no landing after two lights');
                        const all = (k + e) % 2 === 0;
                        if (all) light((first + 2) % 3);
                        press(0);
                        check(step() === 'shore', 'cannot choose an ending');
                        press(e);
                        check(step() === 'end' && query('h1').textContent === route.endings[e].title[lang], 'wrong ending');
                        check(query('.fy-extra').hidden !== all, 'secret at wrong time');
                        if (all) {
                            check(query('.fy-extra').textContent === route.secret[lang], 'wrong secret');
                            secrets.add(query('.fy-extra').textContent);
                        }
                        endings.add(query('h1').textContent);
                        press(1);
                        check(step() === 'pier', 'replay');
                        runs++;
                    }
                }
            }
        }
        return [runs, memories.size, endings.size, secrets.size];
    }""")
    assert progress == [48, 24, 12, 6], progress
    print('PASS: 48 crossings, 24 different replies, 12 ending texts and 6 secret texts in two languages.', flush=True)
    page.keyboard.press('2')
    page.keyboard.press('4')
    page.keyboard.press('1')
    page.keyboard.press('3')
    page.reload()
    assert page.locator('#ferry').get_attribute('lang') == 'id'
    assert page.locator('#ferry').get_attribute('data-step') == 'sail'
    assert page.locator('.fy-buoy[data-visited=true]').count() == 2
    page.keyboard.press('2')
    page.keyboard.press('Enter')
    page.keyboard.press('1')
    assert page.locator('#ferry').get_attribute('data-step') == 'end'
    assert page.locator('.fy-note').inner_text().startswith('6 dari 6')
    page.keyboard.press('1')
    page.locator('.fy-card').evaluate('img => img.decode()')
    assert page.locator('.fy-card').evaluate('img => [img.naturalWidth, img.naturalHeight]') == [1080, 1350]
    with page.expect_download() as event:
        page.get_by_role('button', name='Simpan kartu pos').click()
    download = event.value
    assert download.suggested_filename == 'Chromatica-Kestrel-1-id.png'
    destination = folder / download.suggested_filename
    download.save_as(destination)
    assert destination.read_bytes()[:8] == bytes.fromhex('89504e470d0a1a0a')
    page.keyboard.press('Escape')
    assert page.locator('#ferry').get_attribute('data-step') == 'end'
    print('PASS: keyboard, saved progress across reload, mute, reduced motion, 1080 x 1350 PNG download.', flush=True)
    page.evaluate("""() => {
        localStorage.setItem('chromatica.ferry.v1', JSON.stringify({
            current: {route:'bara', memory:99, seen:[-1, 7], ending:42}, completed:['impossible']
        }));
    }""")
    page.reload()
    assert page.locator('#ferry').get_attribute('data-step') == 'pier'
    page.evaluate("""() => {
        localStorage.clear();
        Storage.prototype.setItem = () => { throw new Error('private storage'); };
    }""")
    page.locator('.fy-choice').first.click()
    assert 'until you close' in page.locator('.fy-note').inner_text()
    assert not errors and not requests, (errors, requests)
    print('PASS: malformed and unavailable local storage, zero external requests and zero page errors.', flush=True)
    page.close()


def check_saved_choices(browser, chapter):
    page = browser.new_page(viewport={'width': 390, 'height': 730}, has_touch=True)
    page.add_init_script("""window.example = {settings: {lang:'id', sfx:0, reduceMotion:true},
        acts: [{i:4,k:1}, {i:10,k:3}, {i:15,k:2}], aura:{top:'jade', second:'rose'}, trust:{kasih:87}};
    window.before = JSON.stringify(example);""")
    # Open as a guest of the game, passing a sample journey without replacing any game data.
    hosted = chapter.read_text(encoding='utf-8').replace(
        "CH.Ferry.open(document.getElementById('ferry'));",
        "CH.Ferry.open(document.getElementById('ferry'), {journey: example, onClose: () => window.returned = true});",
    )
    host = chapter.with_name('guest.html')
    host.write_text(hosted, encoding='utf-8')
    page.goto(host.as_uri())
    for i in range(3):
        page.locator('.fy-choice').nth(i).tap()
        assert page.locator('#ferry').get_attribute('data-step') == 'sail'
        expected = page.evaluate('i => CH.FerryStories[i].memory[example.acts[i].k].id', i)
        assert page.locator('.fy-copy').inner_text() == expected
        assert not page.locator('.fy-sound').is_visible()
        page.locator('.fy-buoy').first.tap()
        page.locator('.fy-buoy').nth(2).tap()
        page.locator('.fy-choice').first.tap()
        page.locator('.fy-choice').first.tap()
        page.locator('.fy-choice').nth(1).tap()
    page.locator('.fy-back').tap()
    assert page.evaluate('returned && JSON.stringify(example) === before')
    assert page.evaluate("localStorage.getItem('chromatica.ferry.v1') === null")
    print('PASS: all 3 previous answers, guest journey unchanged, independent progress, touch and return.', flush=True)


def main():
    with TemporaryDirectory() as name, sync_playwright() as p:
        folder = Path(name)
        chapter = folder / 'index.html'
        chapter.write_bytes(bundle().encode('utf-8'))
        browser = p.chromium.launch()
        play(browser, chapter, folder)
        check_saved_choices(browser, chapter)
        browser.close()


if __name__ == '__main__':
    main()
