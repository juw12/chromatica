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
    if (CH.Save.settings.quality !== 'auto' || CH.Game.state !== 'play') return;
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
        if (CH.R.dyn > 0.8) {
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
  function frame(ts) {
    requestAnimationFrame(frame);
    const dt = last ? Math.min(0.05, Math.max(0.001, (ts - last) / 1000)) : 1 / 60;
    last = ts;
    CH.Audio.tick(dt);
    const pad = CH.Player.pollPad();
    if (pad.any && CH.Game.state === 'boot') CH.Game.begin();
    else {
      if (pad.start) {
        if (CH.Game.state === 'play') CH.Game.pause();
        else if (CH.Game.state === 'paused') CH.Game.resume();
      }
      CH.UI.padMenu(pad);
    }
    CH.G.uTime.value += dt;
    const beat = CH.Audio.song ? CH.Audio.beat() : CH.G.uTime.value * 1.4;
    CH.G.uBeat.value = beat;
    const ph = beat - Math.floor(beat);
    CH.G.uPulse.value = Math.exp(-ph * 7);
    const t0 = performance.now();
    CH.Game.update(dt);
    const t1 = performance.now();
    CH.R.render();
    const t2 = performance.now();
    CH.Player.drawHud(CH.Game.state === 'play');
    const t3 = performance.now();
    const sp = perf.split || (perf.split = { update: 0, render: 0, hud: 0, n: 0 });
    sp.update += t1 - t0;
    sp.render += t2 - t1;
    sp.hud += t3 - t2;
    sp.n++;
    autoQuality(dt);
  }

  function boot() {
    const status = $('boot-status');
    if (!window.THREE || !CH.R.init($('gl'))) {
      status.textContent = CH.t('noWebgl');
      $('b-begin').disabled = true;
      return;
    }
    CH.FX.init();
    CH.Enemies.init();
    CH.Player.init();
    CH.Player.initInput();
    CH.R.resize();
    CH.UI.applyText();
    CH.UI.buildDots();
    CH.Game.bind();
    CH.World.buildHub();
    requestAnimationFrame(frame);
    window.addEventListener('keydown', (e) => {
      if (CH.Game.state === 'boot' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        CH.Game.begin();
      }
    });
    if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !CH.flags.test) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    /* test hooks: only with ?test in the address */
    if (CH.flags.test) {
      CH.debug = {
        state: () => ({
          state: CH.Game.state, realm: CH.Game.realm && CH.Game.realm.id, bar: CH.Audio.bar(), score: CH.Game.stats && CH.Game.stats.score,
          kills: CH.Enemies.killed, spawned: CH.Enemies.spawned, layers: CH.Player.layers, boss: CH.Boss.active, bossT: CH.Boss.t,
          dpr: CH.R.renderer.getPixelRatio(), samples: CH.R.post.samples, level: CH.R.level, half: CH.R.post.half, enemies: CH.Enemies.list.length,
          particles: CH.FX.count, ui: CH.UI.current,
        }),
        jump: (bar) => CH.Game.startRealm(CH.Game.realm ? CH.Game.realm.index : 0, bar),
        start: (i, bar) => CH.Game.startRealm(i, bar || 0),
        unlockAll: () => {
          CH.Save.data.unlocked = 12;
          CH.Save.save();
        },
        frames: () => perf.frames.slice(),
        winBoss: () => {
          const B = CH.Boss;
          if (!B.active || B.dead) return false;
          B.segs.forEach((s) => (s.alive = false));
          B.phase = 3;
          B.core.invuln = false;
          B.closed = false;
          B.damage(B.core, B.core.hp);
          return true;
        },
        hurt: () => CH.Game.hurt(),
        /* frame cost with a one-pixel read-back after each frame, which waits for the GPU; browser frame pacing does not count */
        bench: (n) => {
          const gl = CH.R.renderer.getContext();
          const px = new Uint8Array(4);
          const ts = [];
          for (let i = 0; i < (n || 60); i++) {
            const t0 = performance.now();
            CH.Game.update(1 / 60);
            CH.R.render();
            CH.Player.drawHud(true);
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
