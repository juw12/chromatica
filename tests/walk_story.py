"""Input-only acceptance walk, from a fresh profile to the Aura in the offline release.

Run the normal suite first. This slower test uses DOM, keyboard and pointer events and
reads positions to aim; it never writes game state, grants a Lens or invokes debug travel.
It is a regression test, not a substitute for a first-time human playtest.
"""
import argparse
import json
import sys
from pathlib import Path
from time import monotonic

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ROADS = ('ember', 'cerulean', 'rose')

WALK = r"""async ({order, pin}) => {
  const P = CH.Player;
  const G = CH.Game;
  const Q = CH.Quest;
  const save = () => CH.Save.data;
  const trace = [];
  const checked = [];
  const assert = (condition, label) => {
    if (!condition) throw new Error(label);
    checked.push(label);
  };
  const $ = id => document.getElementById(id);
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  const later = ms => new Promise(resolve => setTimeout(resolve,ms));
  const here = () => P.pos.toArray().map(x => Number(x.toFixed(1)));
  const log = (msg) => {
    const detail = [msg, G.state, here(), Q.lens, Math.round(save().strain), G.prompt?.text || ''];
    console.log('TRACE ' + JSON.stringify(detail));
    trace.push(detail);
  };
  const button = (key) => document.querySelector(`#rf-answers [data-v="${key}"]`);
  const key = (code, up=false) => window.dispatchEvent(new KeyboardEvent(up ? 'keyup' : 'keydown', {
    code, key:code==='Space'?' ':code.replace('Key','').toLowerCase(), bubbles:true, cancelable:true
  }));
  const tap = code => {
    key(code);
    key(code,true);
  };
  const waitUntil = async (fn, ms, msg='timeout') => {
    const start = performance.now();
    while (!fn()) {
      if (performance.now()-start > ms) throw new Error(msg);
      await frame();
    }
  };
  const dist = pt => Math.hypot(pt.x-P.pos.x,pt.z-P.pos.z);
  const turn = pt => {
    const want = Math.atan2(pt.x-P.pos.x,pt.z-P.pos.z);
    const d = Math.atan2(Math.sin(P.yaw-want),Math.cos(P.yaw-want));
    const dx = d/(0.0055*CH.Save.settings.lookSpeed);
    const drag = (name,x) => $('gl').dispatchEvent(new PointerEvent(name, {
      pointerId:1,pointerType:'mouse',clientX:x,clientY:160,bubbles:true
    }));
    drag('pointerdown',90);
    drag('pointermove',90+dx);
    drag('pointerup',90+dx);
  };
  const walkTo = async (g,r=3.5,limit=26000) => {
    if (dist(g)<r) return;
    const start = performance.now();
    let best=dist(g),progress=start,avoid=0;
    turn(g);
    key('KeyW');
    try {
      while(dist(g)>r) {
        await frame();
        if (G.state!=='explore') throw new Error('unexpected mode while walking '+G.state);
        const now=performance.now();
        if (now-start>limit) throw new Error('approach stalled at '+dist(g).toFixed(1)+'m');
        if (dist(g)+0.25<best) {
          progress=now;
          best=dist(g);
        }
        if (now-progress>1050 && P.grounded) {
          const side=avoid%2 ? 'KeyA':'KeyD';
          key(side);
          tap('Space');
          await later(490+190*avoid);
          key(side,true);
          progress=performance.now();
          avoid++;
        }
        if (dist(g)>1.7) turn(g);
      }
    } finally {
      key('KeyW',true);
    }
    await later(360);
  };
  const answer = async (v) => {
    await waitUntil(()=>CH.UI.current==='s-reflect',12000,'no voice');
    $('rf-speech').click();
    await waitUntil(()=>$('rf-answers').childElementCount,3200,'no replies');
    const chosen=(v!==undefined?button(v):null) || $('rf-answers').firstElementChild;
    chosen.click();
    await later(190);
  };
  const act = async () => {
    await waitUntil(()=>G.prompt && G.prompt.action,4500,'no interaction');
    tap('KeyE');
    await frame();
    await frame();
  };
  const map = async id => {
    tap('KeyM');
    await waitUntil(()=>G.state==='map',2200,'map');
    (id==='prism' ? $('b-home') : document.querySelector(`[data-road="${id}"]`)).click();
    await later(450);
  };
  const lens = async id => {
    if (Q.lens!==id) tap('Digit'+(1+['ember','cerulean','rose'].indexOf(id)));
    await waitUntil(()=>Q.lens===id && Q.vis[id]>.6,3800,'lens '+id);
  };
  const jump = async (target) => {
    turn(target);
    key('KeyW');
    tap('Space');
    let air=false;
    let released=false;
    const start=performance.now();
    while(performance.now()-start<3900) {
      await frame();
      if (!P.grounded) air=true;
      if (dist(target)<1.5 && !released) {
        key('KeyW',true);
        released=true;
      }
      if (air && P.grounded) break;
    }
    key('KeyW',true);
    await later(410);
    return Math.abs(P.pos.y-target.top)<.18;
  };
  const tower = async id => {
    const tw=Q.towers[id];
    await lens(tw.P.see);
    const foot=tw.ledges[0];
    const approach={ x:foot.x+(foot.x-tw.x)*0.51,z:foot.z+(foot.z-tw.z)*0.51 };
    await walkTo(approach,2.1);
    log('base of '+id);
    await waitUntil(()=>Q.found(id),2300,'tower does not appear');
    assert(!Q.foothold(P.pos), id + ': seeing the item alone does not guide a jump');
    await lens(tw.P.climb);
    // Exercise steering cancellation on a real first jump, without moving the avatar by hand.
    const inRange = () => Q.foothold(P.pos)?.n === 1;
    if (!inRange()) {
      await walkTo({x:foot.x+(foot.x-tw.x)*.40, z:foot.z+(foot.z-tw.z)*.40}, .55);
    }
    assert(inRange(), id + ': only the adjacent lit step is selected');
    if (id === order[0]) {
      turn(foot);
      tap('Space');
      await waitUntil(() => !P.grounded && !!P.landing, 1400, 'jump guidance did not start');
      key('KeyS');
      try {
        await waitUntil(() => !P.landing, 700, 'steering back did not cancel the guided arc');
        assert(!P.grounded, id + ': steering away cancelled guidance in midair');
      } finally {
        key('KeyS', true);
      }
      await waitUntil(() => P.grounded, 2800, 'no ground after cancelling a jump');
      await walkTo(approach, 1.4);
    }
    const targets=tw.ledges.concat([tw]);
    let step=0;
    for (let j=0; j<22 && step<targets.length; j++) {
      const to=targets[step];
      if (Q.lens!==tw.P.climb) {
        await waitUntil(()=>!Q.locked,13000,'strained');
        await lens(tw.P.climb);
      }
      if (await jump(to)) step++;
      else {
        log('miss '+step+' offset '+dist(to).toFixed(1)+'m');
        step=targets.findIndex(t=>t.top>P.pos.y+.25);
        if (step===-1) break;
        if (step===0) await walkTo(approach,2.3);
      }
    }
    log('climb '+id+' '+step+'/'+targets.length);
    if (!Q.near(P.pos)) throw new Error('item not in reach');
    await act();
    await waitUntil(()=>Q.solved(id),2000,'not solved');
    await lens(tw.P.climb);
    tap('Digit'+(1+['ember','cerulean','rose'].indexOf(tw.P.climb)));
  };
  const encounter = async id => {
    const spirit=CH.Spirits.list[CH.realmById(id).index];
    await walkTo(spirit.sh,10);
    log('shrine '+id);
    await act();
    await waitUntil(()=>CH.UI.current==='s-reflect',10000,'encounter');
    for (let n=0;n<22 && G.state!=='explore';n++) {
      if (CH.UI.current!=='s-reflect') {
        await later(450);
        continue;
      }
      $('rf-speech').click();
      await frame();
      const st=Q.enc;
      const need=st?.knots.find(k=>!k.hidden && !k.loose);
      const approach=button('look') || (need && button('c:'+need.c)) || $('rf-answers').firstElementChild;
      if (approach) approach.click();
      await later(275);
    }
    await waitUntil(()=>G.state==='explore',13000,'spirit still speaking');
    log('awake '+id);
    if (!save().restored[id]) throw new Error('spirit remains asleep');
  };
  try {
    $('b-begin').click();
    $('b-new').click();
    await answer('jade');
    await answer('1');
    await answer('0');
    await answer(['ember','cerulean','rose'].indexOf(order[0]));
    await waitUntil(()=>G.state==='explore',4000,'enter');
    for (let i=0; i<order.length; i++) {
      const id=order[i];
      if (i===2) {
        await map('prism');
        if (CH.UI.current==='s-reflect') {
          await answer('both');
          for (let n=0;n<3 && CH.UI.current==='s-reflect';n++) await answer();
        }
        await waitUntil(()=>G.state==='explore',5000,'camp');
        log('camp '+save().camp);
      }
      // Since 4.0 every journey begins beside Starwell: the first road is reached by the map as well.
      await map(id);
      log('starting '+id);
      for (let k=0;k<6;k++) {
        const stone=CH.Story.stones.find(s=>s.mi===CH.Story.next(id));
        await walkTo(stone);
        await act();
        const option = pin && k===0 ? ({ember:1,cerulean:1,rose:3})[id] : (k+i)%3;
        await answer(option);
        await waitUntil(()=>G.state==='explore',4800,'return from scene');
        if (!save().acts.some(a=>a.i===stone.mi)) throw new Error('missing answer at '+stone.mi);
        if (pin && k===0) {
          const site=CH.Keepsakes.sites.find(s=>s.id===id);
          await walkTo(site,2.5);
          await act();
          await waitUntil(()=>!!CH.Keepsakes.view,2500,'no field note');
          await answer('carry');
          assert(CH.Keepsakes.worn()?.road===id, id+': pinned the choice actually made');
          const heading=P.yaw;
          tap('KeyF');
          await waitUntil(()=>CH.Keepsakes.life>0,2200,'no safe footlights');
          assert(Math.abs(P.yaw-heading)<.001,id+': chimed without moving the camera');
          log('carrying '+CH.Keepsakes.worn().memory.title.en);
        }
      }
      log('six decisions '+id);
      await tower(id);
      await encounter(id);
    }
    await map('prism');
    await act();
    await answer();
    await waitUntil(()=>CH.UI.current==='s-aura',8500,'finale');
    log('Aura '+$('au-name').textContent);
    assert(save().acts.length === 21, 'three opening choices and eighteen story stones were recorded');
    assert(order.every((id,i) => save().storyOrder[i] === id && save().restored[id]), 'three roads restored in the chosen order');
    assert(save().camp === 'both', 'the camp retained the chosen answer');
    const memory=CH.Keepsakes.worn()?.memory.title.en || null;
    if (pin) assert(!!memory && $('au-kept').textContent.includes(memory),'the last chosen memory reached the Aura');
    return { success:true, memory, awake:save().storyOrder, acts:save().acts.length, camp:save().camp, checked, trace };
  } catch(error) {
    log(String(error));
    return {success:false, error:String(error), state:G.state, answers:$('rf-answers').textContent.slice(0,120), act:save().acts.length, trace};
  } finally {
    for (const code of ['KeyW','KeyA','KeyD','Space']) key(code,true);
  }
}"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--first', choices=ROADS, default='ember', help='Rotate the road order.')
    parser.add_argument('--pin', action='store_true', help='Visit all three roadside witnesses and carry their marks.')
    parser.add_argument('--html', type=Path, default=ROOT / 'Chromatica.html')
    parser.add_argument('--report', type=Path, help='Optional JSON evidence from this run.')
    parser.add_argument('--picture', type=Path, help='Optional JPEG of the final state.')
    arguments = parser.parse_args()
    first = ROADS.index(arguments.first)
    order = ROADS[first:] + ROADS[:first]
    game = arguments.html.resolve(strict=True)
    started = monotonic()
    errors = []
    trace = []

    def record(message):
        if message.text.startswith('TRACE '):
            print(message.text, flush=True)
            trace.append(json.loads(message.text[6:]))

    with sync_playwright() as playwright:
        flags = ['--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio']
        if sys.platform == 'darwin':
            flags.append('--use-angle=metal')
        browser = playwright.chromium.launch(channel='chrome', headless=True, args=flags)
        context = browser.new_context(viewport={'width': 960, 'height': 600}, device_scale_factor=1)
        context.set_offline(True)
        page = context.new_page()
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('console', record)
        build = None
        result = {'success': False}
        try:
            page.goto(game.as_uri() + '?mute')
            page.wait_for_function('window.CH && CH.R.ok')
            build = page.evaluate('CH.BUILD')
            result = page.evaluate(WALK, {'order':order, 'pin':arguments.pin})
            if arguments.picture:
                page.wait_for_timeout(500)
                page.screenshot(path=str(arguments.picture), type='jpeg', quality=88)
        except Exception as error:
            errors.append(str(error))
        finally:
            context.close()
            browser.close()
        result.update(build=build, order=order, errors=errors, seconds=round(monotonic() - started, 1), trace=trace)
        if arguments.report:
            arguments.report.write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8')
        summary = {key: value for key, value in result.items() if key != 'trace'}
        print(json.dumps(summary, indent=2), flush=True)
        return 0 if result['success'] and not errors else 1


if __name__ == '__main__':
    raise SystemExit(main())
