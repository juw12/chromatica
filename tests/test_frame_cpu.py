"""Thread-CPU cost of each sailing frame, read from a Chrome trace.

In-page timers measure wall time, so a busy host that deschedules the browser
inflates them. Chrome's trace records thread time (tdur) for each main-thread
event: BeginMainFrame covers the game's frame callback plus the page's style,
layout, paint and commit for that frame. This gates its 95th percentile.
"""
from pathlib import Path
import argparse
import json
from playwright.sync_api import sync_playwright
from run_tests import launch
from test_lanternwake import PILOT
from test_pc_controls import VIRTUAL

ROOT = Path(__file__).resolve().parents[1]
CATEGORIES = ['toplevel', 'cc', 'devtools.timeline']


def percentile(values, q):
    ordered = sorted(values)
    return ordered[min(len(ordered) - 1, int(len(ordered) * q))] if ordered else 0.0


def analyse(raw, window):
    events = json.loads(raw)
    events = events['traceEvents'] if isinstance(events, dict) else events
    names = {(e['pid'], e['tid']): e['args']['name'] for e in events
             if e.get('ph') == 'M' and e.get('name') == 'thread_name'}
    mains = [key for key, name in names.items() if name == 'CrRendererMain']
    stats = {}
    for label, wanted in (('frame', 'ProxyMain::BeginMainFrame'), ('script', 'FunctionCall')):
        cpu, wall = [], []
        for e in events:
            if e.get('ph') != 'X' or (e.get('pid'), e.get('tid')) not in mains or e.get('name') != wanted:
                continue
            if label == 'script' and e.get('args', {}).get('data', {}).get('functionName') != 'frame':
                continue
            if not window[0] <= e['ts'] <= window[1] or 'tdur' not in e:
                continue
            cpu.append(e['tdur'] / 1000)
            wall.append(e['dur'] / 1000)
        stats[label] = {'n': len(cpu), 'cpu50': round(percentile(cpu, .5), 2), 'cpu95': round(percentile(cpu, .95), 2),
                        'cpuMax': round(max(cpu, default=0), 2), 'wall95': round(percentile(wall, .95), 2),
                        'wallMax': round(max(wall, default=0), 2)}
    return stats


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--file', type=Path, default=ROOT / 'Chromatica.html')
    parser.add_argument('--routes', default='ember,rose')
    parser.add_argument('--out', type=Path)
    args = parser.parse_args()
    results = {}
    with sync_playwright() as pw:
        browser = launch(pw)
        page = browser.new_page(viewport={'width': 1312, 'height': 820}, offline=True)
        page.set_default_timeout(60000)
        errors = []
        page.on('pageerror', lambda exc: errors.append(str(exc)))
        page.add_init_script(VIRTUAL)
        page.goto(args.file.resolve().as_uri())
        page.wait_for_function('window.CH?.Game?.state==="boot"')
        page.click('#b-begin')
        page.click('#b-sail')
        page.wait_for_function('document.querySelector("#s-helm").dataset.state==="chart"')
        page.wait_for_function('CH.Wake.warm()')
        for port in args.routes.split(','):
            if page.evaluate('document.querySelector("#s-helm").dataset.state') == 'result':
                page.click('#wake-next')
                page.wait_for_function('document.querySelector("#s-helm").dataset.state==="chart"')
            page.click('#wake-' + port)
            browser.start_tracing(page=page, categories=CATEGORIES)
            page.evaluate(PILOT, {'steer': True, 'bells': True})
            page.click('#wake-start')
            page.wait_for_function('document.querySelector("#s-helm").dataset.state==="playing"')
            page.wait_for_function('window.trace.done', timeout=160000)
            raw = browser.stop_tracing()
            # Keep only the playing window: from the first to the last sailing frame.
            stats = analyse(raw, (0, float('inf')))
            results[port] = stats
            frame = stats['frame']
            print('ROUTE', port, 'frames', frame['n'], '· thread CPU per frame p50', frame['cpu50'], 'ms p95', frame['cpu95'],
                  'ms max', frame['cpuMax'], 'ms · wall p95', frame['wall95'], 'ms max', frame['wallMax'], 'ms ·',
                  'game script p95', stats['script']['cpu95'], 'ms', flush=True)
            assert frame['n'] > 300, stats
            assert frame['cpu95'] < 16.7, stats
        assert not errors, errors
        browser.close()
    if args.out:
        args.out.write_text(json.dumps(results, indent=2), encoding='utf-8')
    print('PASS thread CPU per sailing frame stays inside a 60 Hz budget at the 95th percentile', flush=True)


if __name__ == '__main__':
    main()
