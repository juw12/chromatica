"""A dialogue panel never shows the previous panel's words or choices.

Typing ends 350 ms before a panel's choices appear. If the next panel opens inside that window
(a fast click, a scripted scene change), the old reveal used to fire into the new panel: it
stopped the new text typing and added the old choices, which still acted on the old scene.
"""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright
from run_tests import launch

ROOT = Path(__file__).resolve().parents[1]
OPEN_NEXT_IN_GAP = """() => new Promise(resolve => {
    window.chosen = [];
    CH.Save.settings.textSpeed = 1;
    CH.UI.panel({speaker:'First', text:'One two three.', choices:[{text:'Old choice', value:'old'}],
        onChoose:v => chosen.push(v)});
    const speech = document.getElementById('rf-speech'), answers = document.getElementById('rf-answers');
    let complete = 0;
    const watch = setInterval(() => {
        // The last word is typed; one more 70 ms tick schedules the 350 ms reveal. Open the next
        // panel after that tick, while the first panel's choices are still waiting.
        if (!complete && speech.textContent === 'One two three.') complete = performance.now();
        if (complete && performance.now() - complete > 160 && answers.childElementCount === 0) {
            clearInterval(watch);
            CH.UI.panel({speaker:'Second', text:'A longer second line that types for a while before its choice.',
                choices:[{text:'New choice', value:'new'}], onChoose:v => chosen.push(v)});
            resolve(true);
        }
    }, 5);
})"""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--file', type=Path, default=ROOT / 'Chromatica.html')
    args = parser.parse_args()
    problems = []
    with sync_playwright() as pw:
        browser = launch(pw)
        page = browser.new_page(viewport={'width': 1280, 'height': 800}, offline=True, locale='en')
        page.on('pageerror', lambda exc: problems.append(str(exc)))
        page.goto(args.file.resolve().as_uri() + '?mute')
        page.click('#b-begin')
        page.wait_for_function("CH.Game.state==='title'")
        for attempt in range(3):
            assert page.evaluate(OPEN_NEXT_IN_GAP)
            page.wait_for_timeout(700)
            speech = page.inner_text('#rf-speech')
            buttons = page.locator('#rf-answers button').all_inner_texts()
            assert 'One two three' not in speech, ('old words came back', speech)
            assert not any('Old choice' in b for b in buttons), ('old choices came back', buttons)
            page.wait_for_function("document.querySelectorAll('#rf-answers button').length>0", timeout=15000)
            buttons = page.locator('#rf-answers button').all_inner_texts()
            assert len(buttons) == 1 and 'New choice' in buttons[0], buttons
            assert page.inner_text('#rf-speech').startswith('A longer second line'), page.inner_text('#rf-speech')
            page.click('#rf-answers button')
            assert page.evaluate('chosen') == ['new'], page.evaluate('chosen')
        assert not problems, problems
        print('PASS a panel opened in the 350 ms before the last one revealed its choices keeps its own '
              'words and choices (3 of 3)', flush=True)
        browser.close()


if __name__ == '__main__':
    main()
