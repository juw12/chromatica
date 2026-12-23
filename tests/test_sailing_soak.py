"""Sailing soak: loop all four crossings in one offline session with HUD-reading input.

Checks that repeated runs keep the same GPU resources (no pool or geometry growth),
keep the game's own main-thread time per frame inside a 60 Hz budget (median and p90), and never
lose the WebGL context. The JavaScript heap is read after a forced garbage collection at every
result screen (performance.memory is coarse and cached, so it cannot show a leak) and must not
grow after the first lap. Frame-to-frame intervals are recorded too; on a busy host a hidden
browser can be descheduled, so they are reported, not gated.
"""
from pathlib import Path
from datetime import datetime
import argparse
import hashlib
import json
import time
from playwright.sync_api import sync_playwright
from run_tests import launch
from test_lanternwake import PILOT
from test_pc_controls import VIRTUAL

ROOT = Path(__file__).resolve().parents[1]
PORTS = ['ray', 'ember', 'cerulean', 'rose']
SAMPLE = """() => {
  const sorted=list=>[...list].sort((a,b)=>a-b);
  const at=(list,q)=>list.length ? +list[Math.min(list.length-1,Math.floor(list.length*q))].toFixed(2) : 0;
  const frames=sorted(trace.frames), cost=sorted(CH.perf.helm||[]);
  const info=CH.R.renderer.info;
  return {gates:document.querySelectorAll('#wake-song i').length,
    lit:document.querySelectorAll('#wake-song .lit,#wake-song .gold').length,
    gold:document.querySelectorAll('#wake-song .gold').length,
    raf50:at(frames,.5), raf95:at(frames,.95), rafMax:at(frames,1), cpu50:at(cost,.5), cpu90:at(cost,.9), cpu95:at(cost,.95), cpuFrames:cost.length,
    geometries:info.memory.geometries, textures:info.memory.textures, programs:info.programs?.length || 0,
    lost:window.lostContexts||0};
}"""
# Heap growth allowed from the end of the first lap to the end of the last, after forced GC.
HEAP_GROWTH_MB = 2.0


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--seconds', type=int, default=600)
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--file', type=Path, default=ROOT / 'Chromatica.html')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    log = args.out / 'runs.jsonl'
    assert not log.exists(), 'Use a fresh output directory'
    errors = []
    with sync_playwright() as pw:
        browser = launch(pw)
        page = browser.new_page(viewport={'width': 1312, 'height': 820}, offline=True)
        page.set_default_timeout(42000)
        page.on('pageerror', lambda exc: errors.append(str(exc)[:240]))
        page.on('console', lambda m: errors.append(m.text[:240]) if m.type == 'error' else None)
        page.on('request', lambda req: errors.append(req.url) if req.url.startswith(('https:', 'http:')) else None)
        page.add_init_script(VIRTUAL)
        page.goto(args.file.resolve().as_uri())
        page.wait_for_function('window.CH?.Game?.state==="boot"')
        cdp = page.context.new_cdp_session(page)

        def heap_after_gc():
            cdp.send('HeapProfiler.collectGarbage')
            return round(cdp.send('Runtime.getHeapUsage')['usedSize'] / 1e6, 2)

        print('START', datetime.now().astimezone().isoformat(), page.evaluate('CH.VERSION'),
              hashlib.sha256(args.file.read_bytes()).hexdigest()[:16], flush=True)
        page.evaluate("CH.R.renderer.domElement.addEventListener('webglcontextlost',()=>window.lostContexts=(window.lostContexts||0)+1)")
        page.click('#b-begin')
        page.click('#b-sail')
        page.wait_for_function('document.querySelector("#s-helm").dataset.state==="chart"')
        page.wait_for_function('CH.Wake.warm()', timeout=8000)
        start = time.monotonic()
        runs = []
        lap = 0
        while time.monotonic() - start < args.seconds:
            lap += 1
            for port in PORTS:
                if page.evaluate('document.querySelector("#s-helm").dataset.state') == 'result':
                    page.click('#wake-next')
                    page.wait_for_function('document.querySelector("#s-helm").dataset.state==="chart"')
                page.click('#wake-' + port)
                page.evaluate('CH.perf.helm=[]')
                page.evaluate(PILOT, {'steer': True, 'bells': True})
                page.click('#wake-start')
                page.wait_for_function('document.querySelector("#s-helm").dataset.state==="playing"')
                page.wait_for_function('window.trace.done', timeout=160000)
                page.wait_for_function('document.querySelector("#s-helm").dataset.state==="result"')
                sample = page.evaluate(SAMPLE)
                sample.update(lap=lap, port=port, elapsed=round(time.monotonic() - start, 1), heap=heap_after_gc())
                runs.append(sample)
                with log.open('a', encoding='utf-8') as fh:
                    fh.write(json.dumps(sample) + '\n')
                print('RUN', lap, port, f"{sample['lit']}/{sample['gates']} lit {sample['gold']} echoes",
                      'cpu p95', sample['cpu95'], 'ms · frame p95', sample['raf95'], 'ms ·',
                      sample['geometries'], 'geometries', sample['programs'], 'programs ·',
                      sample['heap'], 'MB heap after GC', flush=True)
                assert not errors, errors[:3]
                assert sample['lost'] == 0
                assert sample['lit'] == sample['gates'] == sample['gold'], sample
                # Wall time in the frame: median and p90 gated, p95 reported (see test_frame_cpu.py).
                assert sample['cpuFrames'] > 100 and sample['cpu50'] < 5 and sample['cpu90'] < 16.7, sample
        browser.close()
    first = [r for r in runs if r['lap'] == 1]
    later = [r for r in runs if r['lap'] > 1]
    assert later, 'Soak needs at least two laps'
    # After the first lap every pool exists: GPU resources must stay flat from then on.
    settled = max(r['geometries'] for r in first)
    assert max(r['geometries'] for r in later) <= settled, 'geometry count grew across laps'
    assert max(r['programs'] for r in later) <= max(r['programs'] for r in first), 'shader programs grew'
    heap_first, heap_last = first[-1]['heap'], runs[-1]['heap']
    assert heap_last <= heap_first + HEAP_GROWTH_MB, ('heap grew after the first lap', heap_first, heap_last)
    cpu = sorted(r['cpu95'] for r in runs)
    summary = {'seconds': round(time.monotonic() - start, 1), 'laps': lap, 'runs': len(runs),
               'allGold': all(r['lit'] == r['gates'] == r['gold'] for r in runs),
               'worstCpu95': cpu[-1], 'medianCpu95': cpu[len(cpu) // 2],
               'medianFrame95': sorted(r['raf95'] for r in runs)[len(runs) // 2],
               'geometries': [min(r['geometries'] for r in runs), max(r['geometries'] for r in runs)],
               'programs': [min(r['programs'] for r in runs), max(r['programs'] for r in runs)],
               'heapAfterGcMB': {'firstLapEnd': heap_first, 'lastRun': heap_last,
                                 'range': [min(r['heap'] for r in runs), max(r['heap'] for r in runs)]},
               'contextLosses': 0, 'errors': len(errors)}
    (args.out / 'summary.json').write_text(json.dumps(summary, indent=2), encoding='utf-8')
    print('FINISHED', json.dumps(summary), flush=True)


if __name__ == '__main__':
    main()
