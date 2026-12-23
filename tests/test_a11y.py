"""Accessibility audit with axe-core on the title and every Lanternwake screen, desktop and phone.

Fails on any WCAG 2.x A/AA or best-practice violation. This is an automated audit, not a screen-reader session.
"""
from pathlib import Path
import argparse
import json
from playwright.sync_api import sync_playwright
from run_tests import launch
from test_pc_controls import VIRTUAL

ROOT = Path(__file__).resolve().parents[1]
AXE = Path(__file__).resolve().parent / 'vendor' / 'axe.min.js'
RUN = """async () => {
  const r = await axe.run(document, {resultTypes:['violations'],
    runOnly:{type:'tag', values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}});
  return r.violations.map(v => ({id:v.id, impact:v.impact, help:v.help, nodes:v.nodes.map(n => n.target.join(' ')).slice(0,5)}));
}"""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--file', type=Path, default=ROOT / 'Chromatica.html')
    parser.add_argument('--out', type=Path)
    args = parser.parse_args()
    found = {}
    with sync_playwright() as pw:
        browser = launch(pw)
        for label, view, touch in [('desktop', {'width': 1312, 'height': 820}, False),
                                   ('phone', {'width': 390, 'height': 844}, True)]:
            page = browser.new_page(viewport=view, has_touch=touch, offline=True)
            page.set_default_timeout(60000)
            page.add_init_script(VIRTUAL)
            page.goto(args.file.resolve().as_uri())
            page.wait_for_function('window.CH?.Game?.state==="boot"')
            press = page.tap if touch else page.click

            def audit(state):
                page.add_script_tag(path=str(AXE))
                found[label + '/' + state] = page.evaluate(RUN)
                print(label, state, len(found[label + '/' + state]), 'violations', flush=True)

            def helm(state):
                page.wait_for_function('s=>document.querySelector("#s-helm").dataset.state===s', arg=state, timeout=120000)

            audit('boot')
            press('#b-begin')
            page.wait_for_function('CH.Game.state==="title"')
            audit('title')
            press('#b-sail')
            helm('chart')
            audit('chart')
            press('#wake-start')
            helm('playing')
            page.wait_for_timeout(1200)
            audit('cockpit')
            press('#wake-pause')
            helm('paused')
            audit('paused')
            press('#wake-start')
            helm('result')
            audit('result')
            assert page.is_visible('#wake-drill')
            press('#wake-drill')
            helm('playing')
            helm('result')
            audit('practice-result')
            page.close()
        browser.close()
    if args.out:
        args.out.write_text(json.dumps(found, indent=2), encoding='utf-8')
    problems = {k: v for k, v in found.items() if v}
    for k, v in problems.items():
        for item in v:
            print('VIOLATION', k, item['impact'], item['id'], item['help'], item['nodes'], flush=True)
    assert not problems, sorted(problems)
    print('PASS axe-core: no WCAG A/AA or best-practice violations on 14 screens (desktop and phone)', flush=True)


if __name__ == '__main__':
    main()
