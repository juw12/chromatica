"""Timed soak in an isolated, offline browser. Uses real frame callbacks, not simulated game time.
    Movement and choices use normal inputs. Deterministic placement at the head of each
    bridge tests repeatability; this is not a timed human playthrough.
"""
from pathlib import Path
from datetime import datetime
import argparse
import hashlib
import json
import time
from playwright.sync_api import sync_playwright
from run_tests import launch

ROOT = Path(__file__).resolve().parents[1]
MONITOR = """() => {
  const r = CH.R.renderer;
  const state = window.counters = {lost:0, timings:[]};
  r.domElement.addEventListener('webglcontextlost',()=>state.lost++);
  let last=0;
  function frame(t) {
    if(last && CH.Game.state==='explore') state.timings.push(t-last);
    last=t;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}"""
SAMPLE = """() => {
  const a = window.counters;
  const sorted = a.timings.splice(0).sort((x,y)=>x-y);
  const t = CH.R.renderer.info;
  const q = pct => sorted[Math.floor(sorted.length*pct)]||0;
  const stored=JSON.parse(localStorage.getItem('chromatica.save.v2'));
  return {scene:CH.Game.state,quality:CH.R.level,frames:sorted.length,median:q(.5),p95:q(.95),p99:q(.99),max:sorted[sorted.length-1]||0,
    geometry:t.memory.geometries,textures:t.memory.textures,programs:t.programs?.length,
    severe:sorted.filter(v=>v>100).length,stars:CH.Waystars.count(),answers:stored.acts.length,
    havens:Object.keys(stored.havens).length,heap:performance.memory?.usedJSHeapSize||0,
    lost:a.lost,finite:CH.Player.pos.toArray().every(Number.isFinite)};
}"""


def verify(browser, file, out, duration, stop):
    out.mkdir(exist_ok=True,parents=True)
    stats_path=out/'sample.jsonl'
    assert not stats_path.exists(), 'Use fresh output directory'
    stats=[]
    errors=[]
    remote=[]
    context=browser.new_context(viewport={'width':1280,'height':800},device_scale_factor=1,locale='en',offline=True)
    page=context.new_page()
    page.set_default_timeout(25000)
    page.on('pageerror',lambda error:errors.append(str(error)[:220]))
    page.on('request',lambda request:remote.append(request.url) if request.url.startswith(('https:', 'http:')) else None)
    page.on('crash',lambda _:errors.append('crash'))
    page.goto(file.as_uri()+'?mute')
    page.wait_for_function('!!window.CH?.R?.renderer')
    assert page.evaluate('CH.VERSION')=='4.0.0-preview.6'
    print('START',datetime.now().astimezone().isoformat(),hashlib.sha256(file.read_bytes()).hexdigest(),flush=True)
    page.click('#b-begin')
    page.evaluate('CH.Save.settings.textSpeed=0;CH.Save.data.tutorialSeen=true;')
    page.click('#b-new')
    page.locator('#rf-answers button').filter(has_text='Jade').click()
    for i in [0,1,0]:
        page.locator('#rf-answers button').nth(i).click()
    page.wait_for_function("CH.Game.state==='explore'")
    start=time.monotonic()
    page.evaluate(MONITOR)
    deadline=min(stop-75,time.time()+duration)
    laps=0
    resumes=0

    def wait_frames(n):
        page.evaluate("""n=>new Promise(resolve=>{
            function frame(){if(--n<=0)resolve();else requestAnimationFrame(frame);}
            requestAnimationFrame(frame);
        })""",n)

    def capture(label):
        m=page.evaluate(SAMPLE)
        m.update(zone=label,lap=laps,elapsed=round(time.monotonic()-start,1))
        assert not remote and not errors,(errors[:2],remote[:1])
        assert m['lost']==0 and m['finite'] and m['answers']==3 and m['frames']>0,m
        stats.append(m)
        with stats_path.open('a',encoding='utf-8') as f:
            f.write(json.dumps(m)+'\n')
        if len(stats)%4==0:
            print('SAMPLE',len(stats),round(m['elapsed']),'seconds',label,'p95',round(m['p95'],1),'ms',m['geometry'],'geometries',m['textures'],'textures',flush=True)

    def press_walk(condition):
        page.evaluate("""() => {
            window.arrived=false;
            function step() {
                if ("""+condition+""") {
                    window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w'}));
                    window.arrived=true;
                } else requestAnimationFrame(step);
            }
            requestAnimationFrame(step);
        }""")
        page.keyboard.down('w')
        try:
            page.wait_for_function('window.arrived')
        finally:
            page.keyboard.up('w')
        page.wait_for_function('CH.Player.vel.length()<1')

    while time.time()<deadline:
        for i in range(12):
            if time.time()>=deadline:
                break
            realm=page.evaluate("""i=>{
                const r=CH.REALMS[i];
                CH.Player.place(Math.sin(r.angle)*34,Math.cos(r.angle)*34,r.angle);
                CH.Player.camInit=false;
                CH.Player.pitch=.25;
                return r.id;
            }""",i)
            wait_frames(6)
            page.keyboard.press('f')
            press_walk('Math.hypot(CH.Player.pos.x,CH.Player.pos.z)>120.6')
            page.wait_for_function("CH.Game.prompt?.action && /Waystar|Recall/.test(CH.Game.prompt.text)")
            page.keyboard.press('e')
            page.wait_for_function("CH.Game.state==='story'")
            if page.locator('#rf-answers button[data-v="return"]').count()==0:
                page.locator('#rf-answers button[data-v="'+str(i%2)+'"]').click()
            page.locator('#rf-answers button[data-v="return"]').click()
            page.wait_for_function("CH.Game.state==='explore'")
            if i%3==0:
                page.keyboard.press('t')
                page.click('#atlas-colours')
                page.click('#atlas-havens')
                page.click('#atlas-garden')
                page.click('#atlas-back')
            if i%3==1:
                page.keyboard.press('Escape')
                page.click('#b-pz-journal')
                page.keyboard.press('Escape')
                page.click('#b-resume')
            if i%3==2:
                page.keyboard.press('m')
                page.wait_for_function("CH.Game.state==='map'")
                page.keyboard.press('Escape')
            page.wait_for_function("CH.Game.state==='explore'")
            wait_frames(10)
            capture(realm)
        for i in range(4):
            if time.time()>=deadline:
                break
            name=page.evaluate("""i=>{
                const t=CH.Harbours.towns[i];
                CH.Harbours.land(t,CH.Game.toWorld);
                return t.name;
            }""",i)
            wait_frames(8)
            press_walk('!!CH.Harbours.nearby(CH.Player.pos)')
            wait_frames(15)
            page.keyboard.press('t')
            page.click('#atlas-havens')
            page.click('#atlas-back')
            wait_frames(12)
            capture(name)
        if time.time()>=deadline:
            break
        laps+=1
        assert page.evaluate('CH.Waystars.count()')==12
        assert page.evaluate('Object.keys(CH.Save.data.havens).length')==4
        if laps==1 or laps%3==0:
            page.keyboard.press('Escape')
            page.wait_for_function("CH.Game.state==='paused'")
            before=page.evaluate('JSON.stringify([CH.Save.data.acts,CH.Save.data.waystars,CH.Save.data.havens])')
            page.reload()
            page.click('#b-begin')
            page.click('#b-continue')
            page.wait_for_function("CH.Game.state==='explore'")
            after=page.evaluate('JSON.stringify([CH.Save.data.acts,CH.Save.data.waystars,CH.Save.data.havens])')
            if before!=after:
                for category,old,new in zip(['acts','stars','havens'],json.loads(before),json.loads(after)):
                    if old!=new:
                        print('Different',category,old,new,flush=True)
            assert before==after, 'Checkpoint must restore every field and the original serialization'
            page.evaluate(MONITOR)
            resumes+=1
            print('RELOAD',resumes,'complete; acts, stars and havens intact',flush=True)
    elapsed=time.monotonic()-start
    assert len(stats)>0 and not errors and not remote
    summary={'elapsed':round(elapsed,1),'laps':laps,'samples':len(stats),'resumes':resumes,
             'frames':sum(m['frames'] for m in stats),'remote':len(remote),'errors':len(errors),
             'contextLosses':sum(m['lost'] for m in stats),'over100':sum(m['severe'] for m in stats),
             'peakTextures':max(m['textures'] for m in stats),'peakGeometries':max(m['geometry'] for m in stats)}
    print('FINISHED',json.dumps(summary),flush=True)
    (out/'summary.json').write_text(json.dumps(summary,indent=2),encoding='utf-8')
    context.close()


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--seconds',type=int,default=300)
    p.add_argument('--until',type=float,required=True,help='Absolute safety cap, epoch seconds')
    p.add_argument('--out',type=Path,required=True)
    p.add_argument('--file',type=Path,default=ROOT/'Chromatica.html')
    a=p.parse_args()
    if not 15<=a.seconds<=5400 or a.until<time.time()+110:
        p.error('Outside active verification window')
    with sync_playwright() as engine:
        browser=launch(engine)
        verify(browser,a.file.resolve(),a.out,a.seconds,a.until)
        browser.close()
