/* Chromatica boot and frame loop. */
(() => {
  'use strict';
  const CH = window.CH;
  const U = CH.U;
  const $ = (id) => document.getElementById(id);

  const perf = { acc: 0, n: 0, slow: 0, fast: 0, frames: [] };
  CH.perf = perf;

  function autoQuality(dt) {
    perf.frames.push(dt);
    if (perf.frames.length > 600) perf.frames.shift();
    if (CH.Save.settings.quality !== 'auto' || CH.Game.state !== 'explore') return;
    perf.acc += dt;
    perf.n++;
    if (perf.acc < 2.5) return;
    const avg = perf.acc / perf.n;
    perf.acc = 0;
    perf.n = 0;
    const order = ['high', 'balanced', 'battery'];
    const i = order.indexOf(CH.R.level);
    if (avg > 1 / 50) {
      perf.slow++;
      perf.fast = 0;
      if (perf.slow >= 2) {
        perf.slow = 0;
        if (CH.R.dyn > 0.8 && CH.R.dprFor(.8) < CH.R.dpr - .001) {
          CH.R.dyn = 0.8;
          CH.R.resize();
        } else if (i < order.length - 1) {
          CH.R.dyn = 1;
          CH.R.setLevel(order[i + 1]);
        }
      }
    } else if (avg < 1 / 57) {
      perf.fast++;
      perf.slow = 0;
      if (perf.fast >= 4 && (CH.R.dyn < 1 || i > 0)) {
        perf.fast = 0;
        if (CH.R.dyn < 1) {
          CH.R.dyn = 1;
          CH.R.resize();
        } else CH.R.setLevel(order[i - 1]);
      }
    }
  }

  let last = 0;
  let lastPortrait = -Infinity;
  let previousFrame = '';
  CH.on('resize', () => { previousFrame = ''; });
  let lastRender = 0;

  // A crowded device can take the graphics away from a running page. The world
  // holds still until they are back; if they stay away, the player is told and
  // can load the page again. three.js rebuilds its own buffers on return.
  let lost = null;
  function watchPicture(canvas) {
    canvas.addEventListener('webglcontextlost', () => {
      lost = { since: 0 };
      if (CH.Game.state === 'explore') CH.Game.saveNow();
      if (CH.Game.state === 'helm' && $('s-helm').dataset.state === 'playing') CH.Wake.back();
    });
    canvas.addEventListener('webglcontextrestored', () => {
      lost = null;
      last = 0;
      previousFrame = '';
      if ($('lost').hidden) return;
      $('lost').hidden = true;
      $('ui').inert = false;
    });
    $('b-lost').onclick = () => location.reload();
  }
  function waitForPicture(ts) {
    last = 0;
    lost.since = lost.since || ts;
    const pad = CH.Player.pollPad();
    if (!$('lost').hidden) {
      if (pad.a) location.reload();
    } else if (ts - lost.since > 1200) {
      $('ui').inert = true;
      $('lost').hidden = false;
      $('b-lost').focus({ preventScroll: true });
    }
  }

  function frame(ts) {
    requestAnimationFrame(frame);
    if (document.hidden) {
      last = 0;
      return;
    }
    const dt = last ? Math.min(0.12, Math.max(0.001, (ts - last) / 1000)) : 1 / 60;
    last = ts;
    if (CH.Game.state === 'ferry') {
      CH.Game.ferry?.pad(CH.Player.pollPad());
      return;
    }
    if (lost) return waitForPicture(ts);
    CH.Audio.tick(dt);
    const pad = CH.Player.pollPad(dt);
    const previous = previousFrame;
    previousFrame = CH.Game.state;
    if (CH.Game.state === 'helm') {
      // Poll input on every frame even when the water is at rest. Keep the
      // last displayed image under Pause; repaint only for a viewport change.
      const phase = $('s-helm').dataset.state;
      const began = performance.now();
      CH.Wake.tick(dt,pad);
      if (CH.Game.state !== 'helm') return;
      const next = $('s-helm').dataset.state;
      if (next === 'playing' || phase !== next || previous !== 'helm' ||
          (next !== 'paused' && ts-lastPortrait>=32)) {
        lastPortrait=ts;
        CH.R.render(CH.Nightjar.view);
      }
      // Main-thread cost of each sailing frame (input, HUD, scene and draw calls).
      if (next === 'playing' && phase === 'playing') {
        const cost = perf.helm || (perf.helm = []);
        cost.push(performance.now()-began);
        if (cost.length > 900) cost.shift();
      }
      return;
    }
    if (pad.any && CH.Game.state === 'boot') CH.Game.begin();
    else {
      if (pad.start) {
        if (CH.Game.state === 'explore') CH.Game.pause();
        else if (CH.Game.state === 'paused') CH.Game.resume();
      }
      CH.UI.padMenu(pad);
    }
    // Keep controller navigation and music active, but do not redraw the hidden world under a static Atlas.
    if (['atlas','boot','helm'].includes(CH.Game.state)) return;
    if (CH.Game.state === 'title') {
      if (previous !== 'title' || ts-lastPortrait>=32) {
        const elapsed = previous === 'title' ? Math.min(.08,(ts-lastPortrait)/1000) : 0;
        lastPortrait=ts;
        CH.R.render(CH.Nightjar.title(elapsed));
      }
      return;
    }
    CH.G.uTime.value += dt;
    const beat = CH.Audio.song ? CH.Audio.beat() : CH.G.uTime.value * 1.4;
    CH.G.uBeat.value = beat;
    const ph = beat - Math.floor(beat);
    CH.G.uPulse.value = Math.exp(-ph * 7);
    const t0 = performance.now();
    // Short physics steps preserve jumping at lower frame rates. The clock
    // still advances only once per animation frame, even after a tab switch.
    const steps = CH.Game.state === 'explore' ? Math.ceil(dt / 0.0334) : 1;
    for (let i = 0; i < steps; i++) CH.Game.update(dt / steps);
    const t1 = performance.now();
    // Menus cover a world at rest: a dozen frames a second is enough behind them.
    const resting = ['paused', 'map', 'journal', 'mirror', 'settings', 'about', 'aura'].includes(CH.Game.state);
    if (!resting || ts - lastRender >= 80) {
      CH.R.render(CH.Nightjar.view);
      lastRender = ts;
    }
    const t2 = performance.now();
    const t3 = performance.now();
    const sp = perf.split || (perf.split = { update: 0, render: 0, hud: 0, n: 0 });
    sp.update += t1 - t0;
    sp.render += t2 - t1;
    sp.hud += t3 - t2;
    sp.n++;
    autoQuality(dt);
  }

  // The graphics can also be taken away while three.js is still setting up (a busy phone). That is
  // not a browser without WebGL, so the 2D ferry is not offered: the player is told, and when the
  // graphics come back the world is built on a fresh canvas.
  function waitForFirstPicture() {
    CH.UI.applyText();
    $('b-lost').onclick = () => location.reload();
    const tell = setTimeout(() => {
      $('ui').inert = true;
      $('lost').hidden = false;
      $('b-lost').focus({ preventScroll: true });
    }, 1200);
    CH.R.lostAtStart.back = () => {
      clearTimeout(tell);
      CH.R.lostAtStart = null;
      $('lost').hidden = true;
      $('ui').inert = false;
      const old = $('gl');
      old.replaceWith(old.cloneNode(false));
      boot();
    };
  }

  function boot() {
    // Validate saved choices against the loaded colour catalogue before creating the world.
    CH.Save.load();
    const status = $('boot-status');
    const made = !!window.THREE && CH.R.init($('gl'));
    if (!made && CH.R.lostAtStart) return waitForFirstPicture();
    if (!made) {
      // This chapter runs on a 2D canvas with its own save, even without the 3D renderer.
      CH.UI.applyText();
      const start = $('b-begin');
      status.textContent = CH.t('noWebgl');
      start.textContent = CH.t('ferryOnly');
      start.onclick = () => {
        $('ui').inert = true;
        CH.Ferry.open($('ferry'), {
          muted: CH.flags.mute,
          onClose() {
            $('ui').inert = false;
            start.focus({ preventScroll: true });
          },
        });
      };
      return;
    }
    CH.FX.init();
    CH.World.build();
    CH.Spirits.build(CH.World.group);
    CH.Story.build(CH.World.group);
    CH.Quest.build(CH.World.group);
    CH.Side.build(CH.World.group);
    CH.Waystars.build(CH.World.group);
    CH.Harbours.restore();
    CH.Lanterns.build(CH.World.group);
    CH.Keepsakes.build(CH.World.group);
    CH.Player.init();
    CH.Atlas.buildCrown();
    CH.Atlas.bind();
    CH.Atlas.check(false);
    CH.Player.initInput();
    CH.R.resize();
    CH.UI.applyText();
    CH.Game.bind();
    watchPicture($('gl'));
    requestAnimationFrame(frame);
    window.addEventListener('keydown', (e) => {
      if (CH.Game.state === 'boot' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        CH.Game.begin();
      }
    });
    if (!window.CH_VERSIONS && 'serviceWorker' in navigator && location.protocol.startsWith('http') && !CH.flags.test) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    /* test hooks: only with ?test in the address */
    if (CH.flags.test) {
      CH.debug = {
        state: () => ({
          state: CH.Game.state, region: CH.Game.region, pos: CH.Player.pos.toArray().map((v) => Math.round(v * 10) / 10), grounded: CH.Player.grounded,
          motes: CH.Spirits.motes.filter((x) => x.found).length, awake: CH.Save.restoredCount(), prompt: CH.Game.prompt && CH.Game.prompt.text,
          dpr: CH.R.renderer.getPixelRatio(), samples: CH.R.post.samples, level: CH.R.level, half: CH.R.post.half, particles: CH.FX.count, ui: CH.UI.current,
        }),
        teleport: (x, z, yaw) => CH.Player.place(x, z, yaw),
        toShrine: (i) => {
          const s = CH.World.SHRINES[i];
          CH.Player.place(s.x - Math.sin(CH.REALMS[i].angle) * 8, s.z - Math.cos(CH.REALMS[i].angle) * 8, CH.REALMS[i].angle);
        },
        collect: (i) => {
          CH.Spirits.motes.filter((x) => x.i === i && !x.found).forEach((x) => CH.Spirits.collect(x));
          const id = CH.REALMS[i].id;
          if (CH.Story.isStory(id)) {
            const d = CH.Save.data;
            CH.Colours.CHAPTERS[id].forEach((mi) => {
              if (!CH.Story.done(mi)) d.acts.push({ i: mi, k: 0, at: 0 });
            });
            d.puzzles[id] = { found: true, solved: true };
            CH.Save.save();
          }
        },
        quest: () => CH.Quest.debugState(),
        tower: (id) => CH.Quest.debugTower(id),
        winEncounter: () => CH.Quest.debugWin(),
        side: () => CH.Side.debugState(),
        person: (id) => ({ x: CH.Side.people[id].x, z: CH.Side.people[id].z }),
        grant: (l) => CH.Quest.grant(l, true),
        answer: (mi, k) => {
          const d = CH.Save.data;
          d.acts = d.acts.filter((a) => a.i !== mi).concat([{ i: mi, k, at: 0 }]);
          CH.Save.save();
        },
        skipPrologue: () => {
          const d = CH.Save.data;
          CH.Colours.CHAPTERS.prism.forEach((mi) => {
            if (!CH.Story.done(mi)) d.acts.push({ i: mi, k: 0, at: 0 });
          });
          d.prologue = true;
          CH.Save.save();
        },
        frames: () => perf.frames.slice(),
        bench: (n) => {
          const gl = CH.R.renderer.getContext();
          const px = new Uint8Array(4);
          const ts = [];
          for (let i = 0; i < (n || 60); i++) {
            const t0 = performance.now();
            CH.Game.update(1 / 60);
            CH.R.render();
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
            ts.push(performance.now() - t0);
          }
          ts.sort((a, b) => a - b);
          return { p50: ts[ts.length >> 1], p90: ts[Math.floor(ts.length * 0.9)], dpr: CH.R.dpr, level: CH.R.level, w: CH.R.post.w, h: CH.R.post.h };
        },
      };
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
