"""Bells must not depend on the machine's frame rate.

Every requestAnimationFrame is held to a fixed clock (30 Hz by default, like a slow laptop), so the
game, its HUD and the pilots all see only those frames. The frame-precise pilot and the 250 ms
human-paced pilot sail all four routes; each must still earn the bell, and the results are printed
next to the bell targets so a change in margin is visible.
"""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from run_tests import launch
from test_lanternwake import PILOT, HUMAN

ROOT = Path(__file__).resolve().parents[1]
PORTS = ['ray', 'ember', 'cerulean', 'rose']
NEED = {'ray': 6, 'ember': 7, 'cerulean': 9, 'rose': 11}
# A fixed-cadence stand-in for the display: queued frame callbacks run together on each tick.
CLOCK = """hz => {
    const period = 1000 / hz;
    let queue = [];
    setInterval(() => {
        const now = performance.now();
        const callbacks = queue;
        queue = [];
        for (const callback of callbacks) {
            try { callback(now); } catch (error) { setTimeout(() => { throw error; }); }
        }
    }, period);
    window.requestAnimationFrame = callback => { queue.push(callback); return queue.length; };
    window.cancelAnimationFrame = () => {};
}"""
RESULT = """() => {
    const sorted=[...trace.frames].sort((a,b)=>a-b);
    return {gates:document.querySelectorAll('#wake-song i').length,
        lit:document.querySelectorAll('#wake-song .lit,#wake-song .gold').length,
        gold:document.querySelectorAll('#wake-song .gold').length,
        frame:+(sorted[Math.floor(sorted.length/2)]||0).toFixed(1)};
}"""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--file', type=Path, default=ROOT / 'Chromatica.html')
    parser.add_argument('--hz', type=float, default=30)
    parser.add_argument('--out', type=Path)
    args = parser.parse_args()
    problems = []
    results = {}
    with sync_playwright() as pw:
        browser = launch(pw)
        page = browser.new_page(viewport={'width': 1312, 'height': 820}, offline=True, locale='en')
        page.set_default_timeout(45000)
        page.on('pageerror', lambda exc: problems.append(str(exc)[:240]))
        page.add_init_script(script=f'({CLOCK})({args.hz})')
        page.goto(args.file.resolve().as_uri() + '?mute')
        page.click('#b-begin')
        page.click('#b-sail')
        page.wait_for_function('document.querySelector("#s-helm").dataset.state==="chart"')
        page.wait_for_function('CH.Wake.warm()', timeout=20000)
        for port in PORTS:
            for kind in ('precise', 'paced'):
                if page.evaluate('document.querySelector("#s-helm").dataset.state') == 'result':
                    page.click('#wake-next')
                    page.wait_for_function('document.querySelector("#s-helm").dataset.state==="chart"')
                page.click('#wake-' + port)
                if kind == 'precise':
                    page.evaluate(PILOT, {'steer': True, 'bells': True})
                else:
                    page.evaluate(HUMAN, {'lag': 250})
                page.click('#wake-start')
                page.wait_for_function('window.trace.done', timeout=200000)
                page.wait_for_function('document.querySelector("#s-helm").dataset.state==="result"')
                result = page.evaluate(RESULT)
                results[f'{port}-{kind}'] = result
                print(f"{port:9} {kind:8} {result['lit']}/{result['gates']} lit, {result['gold']} echoes "
                      f"(bell at {NEED[port]}), frame median {result['frame']} ms", flush=True)
                assert abs(result['frame'] - 1000 / args.hz) < 0.35 * 1000 / args.hz, result
        browser.close()
    if args.out:
        args.out.write_text(json.dumps(results, indent=2), encoding='utf-8')
    assert not problems, problems
    short = {k: v for k, v in results.items() if v['lit'] < NEED[k.split('-')[0]]}
    assert not short, ('a bell was lost at this frame rate', short)
    print(f'PASS at {args.hz:g} Hz both pilots earned all four bells', flush=True)


if __name__ == '__main__':
    main()
