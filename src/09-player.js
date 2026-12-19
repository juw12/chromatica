/* Chromatica player: input (mouse, touch, keys, gamepad), the rail camera, the Prism avatar,
   locking, firing on the grid, Overdrive, and the HUD canvas (reticle, lock marks, warnings). */
(() => {
  'use strict';
  const CH = window.CH;
  const U = CH.U;
  const V = THREE.Vector3;
  const A = CH.Audio;
  const P = (CH.Player = {
    aim: new THREE.Vector2(0, 0), aimPx: { x: 0, y: 0 }, local: new V(0, 0, 9), world: new V(),
    locks: [], holding: false, layers: 2, octs: 0, od: 0, odTime: 0, invuln: 0, device: CH.flags.touch ? 'touch' : 'mouse',
    keys: { x: 0, y: 0 }, keyVel: new THREE.Vector2(), padPrev: [], lockCool: 0, enabled: false, camS: 0, speed: 20,
  });
  const MAX_LOCKS = 8;

  /* ---------- input ---------- */
  const pointers = new Map();
  let lockPointer = null;
  const setAimFromPx = (x, y, touch) => {
    const yy = touch ? y - 70 : y;
    P.aim.set(U.clamp((x / CH.R.w) * 2 - 1, -1, 1), U.clamp(-((yy / CH.R.h) * 2 - 1), -1, 1));
  };
  const inPlay = () => P.enabled && CH.Game.state === 'play';

  P.initInput = () => {
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') {
        if (lockPointer === e.pointerId) setAimFromPx(e.clientX, e.clientY, true);
      } else {
        P.device = 'mouse';
        setAimFromPx(e.clientX, e.clientY, false);
      }
    }, { passive: true });
    window.addEventListener('pointerdown', (e) => {
      if (!inPlay()) return;
      if (e.target.closest && e.target.closest('button')) return;
      pointers.set(e.pointerId, e.pointerType);
      if (e.pointerType === 'touch') {
        P.device = 'touch';
        if (lockPointer === null) {
          lockPointer = e.pointerId;
          setAimFromPx(e.clientX, e.clientY, true);
          P.holding = true;
        } else P.overdrive();
      } else {
        P.device = 'mouse';
        setAimFromPx(e.clientX, e.clientY, false);
        if (e.button === 2) P.overdrive();
        else if (e.button === 0) P.holding = true;
      }
    });
    const up = (e) => {
      pointers.delete(e.pointerId);
      if (e.pointerType === 'touch') {
        if (lockPointer === e.pointerId) {
          lockPointer = null;
          if (P.holding) P.release();
        }
      } else if (e.button === 0 && P.holding) P.release();
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('contextmenu', (e) => {
      if (P.enabled) e.preventDefault();
    });
    const KEYMAP = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] };
    const held = new Set();
    const recompute = () => {
      let x = 0;
      let y = 0;
      held.forEach((k) => {
        x += KEYMAP[k][0];
        y += KEYMAP[k][1];
      });
      P.keys.x = U.clamp(x, -1, 1);
      P.keys.y = U.clamp(y, -1, 1);
    };
    window.addEventListener('keydown', (e) => {
      if (!inPlay()) return;
      if (KEYMAP[e.code]) {
        held.add(e.code);
        recompute();
        P.device = 'keys';
        e.preventDefault();
      } else if ((e.code === 'Space' || e.code === 'KeyJ' || e.code === 'KeyZ') && !e.repeat) {
        P.holding = true;
        P.device = P.device === 'mouse' ? 'mouse' : 'keys';
        e.preventDefault();
      } else if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyX' || e.code === 'KeyK') && !e.repeat) {
        P.overdrive();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (KEYMAP[e.code]) {
        held.delete(e.code);
        recompute();
      } else if (e.code === 'Space' || e.code === 'KeyJ' || e.code === 'KeyZ') {
        if (P.holding && inPlay()) P.release();
        P.holding = false;
      }
    });
    window.addEventListener('blur', () => {
      held.clear();
      recompute();
    });
  };

  /* gamepad: returns pressed-this-frame flags for the menus as well */
  P.pollPad = () => {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let pad = null;
    for (const p of pads) if (p && p.connected) pad = pad || p;
    const out = { up: false, down: false, left: false, right: false, a: false, b: false, start: false, any: false };
    if (!pad) return out;
    const b = pad.buttons.map((x) => x.pressed);
    const prev = P.padPrev;
    const edge = (i) => b[i] && !prev[i];
    const ax = pad.axes[0] || 0;
    const ay = pad.axes[1] || 0;
    const prevAx = P.padAxPrev || [0, 0];
    out.up = edge(12) || (ay < -0.6 && prevAx[1] >= -0.6);
    out.down = edge(13) || (ay > 0.6 && prevAx[1] <= 0.6);
    out.left = edge(14) || (ax < -0.6 && prevAx[0] >= -0.6);
    out.right = edge(15) || (ax > 0.6 && prevAx[0] <= 0.6);
    out.a = edge(0);
    out.b = edge(1);
    out.start = edge(9);
    out.any = b.some((x) => x) || Math.abs(ax) > 0.3 || Math.abs(ay) > 0.3;
    P.padAxPrev = [ax, ay];
    if (inPlay()) {
      const dz = (v) => (Math.abs(v) < 0.15 ? 0 : v);
      if (Math.abs(ax) > 0.15 || Math.abs(ay) > 0.15 || b[0]) P.device = 'pad';
      P.padStick = { x: dz(ax), y: -dz(ay) };
      const lockBtn = b[0] || b[7];
      if (lockBtn && !(prev[0] || prev[7])) P.holding = true;
      if (!lockBtn && (prev[0] || prev[7]) && P.holding) P.release();
      if (edge(3) || edge(6) || edge(2)) P.overdrive();
    }
    P.padPrev = b;
    return out;
  };

  /* ---------- avatar ---------- */
  P.init = () => {
    const g = new THREE.Group();
    const core = new THREE.Mesh(CH.Mat.bary(new THREE.OctahedronGeometry(0.9, 0)), CH.Mat.edge({ color: '#ffffff', glow: 2.8, fres: 1.2, fill: '#0b0b14', noFog: true }));
    core.scale.set(1, 1.35, 1);
    g.add(core);
    const ring = new THREE.Mesh(CH.Mat.bary(new THREE.TorusGeometry(1.5, 0.03, 4, 40)), CH.Mat.edge({ color: '#ffffff', glow: 2.2, noFog: true }));
    g.add(ring);
    const sats = [];
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Mesh(CH.Mat.bary(new THREE.OctahedronGeometry(0.2, 0)), CH.Mat.edge({ color: '#ffffff', glow: 3, fres: 1, noFog: true }));
      g.add(s);
      sats.push(s);
    }
    g.visible = false;
    CH.R.scene.add(g);
    P.avatar = { g, core, ring, sats };
    P.hud = document.getElementById('hud');
    P.ctx = P.hud.getContext('2d');
    CH.on('resize', ({ w, h, dpr }) => {
      const d = Math.min(dpr, 2);
      P.hud.width = Math.floor(w * d);
      P.hud.height = Math.floor(h * d);
      P.hudScale = d;
    });
  };

  P.setColor = (realm) => {
    const c = CH.col(realm.main).lerp(new THREE.Color(1, 1, 1), 0.45);
    P.avatar.core.material.uniforms.uColor.value.copy(c);
    P.avatar.ring.material.uniforms.uColor.value.copy(CH.col(realm.main));
    P.avatar.sats.forEach((s) => s.material.uniforms.uColor.value.copy(CH.col(realm.acc)));
    P.beamColor = CH.col(realm.main).lerp(new THREE.Color(1, 1, 1), 0.3).multiplyScalar(1.6);
    P.realmCss = realm.main;
  };

  P.reset = (layers) => {
    P.locks.forEach((l) => (l.target.pending = Math.max(0, l.target.pending - 1)));
    P.locks = [];
    P.holding = false;
    P.layers = layers;
    P.octs = 0;
    P.odTime = 0;
    P.invuln = 0;
    P.aim.set(0, 0);
    lockPointer = null;
  };

  /* ---------- locking and firing ---------- */
  const proj = new V();
  P.screenOf = (world, out) => {
    proj.copy(world).project(CH.R.camera);
    out.x = ((proj.x + 1) / 2) * CH.R.w;
    out.y = ((1 - proj.y) / 2) * CH.R.h;
    out.front = proj.z < 1 && proj.z > -1;
    return out;
  };
  const cands = [];
  const sp = { x: 0, y: 0, front: false };
  P.lockables = () => {
    cands.length = 0;
    CH.Enemies.list.forEach((e) => {
      if (e.alive && !e.hidden && e.z > 10 && e.hp - e.pending > 0) cands.push(e);
    });
    CH.Boss.lockables(cands);
    return cands;
  };
  P.tryLock = (dt) => {
    P.lockCool -= dt;
    if (!P.holding || P.locks.length >= MAX_LOCKS || P.lockCool > 0) return;
    const radius = (CH.Save.settings.assist ? 62 : 44) + (P.device === 'touch' ? 14 : 0);
    let best = null;
    let bestD = Infinity;
    P.lockables().forEach((e) => {
      if (e.hp - e.pending <= 0 || (e.part === 'core' && (e.invuln || e.pending >= 6))) return;
      P.screenOf(e.world, sp);
      if (!sp.front) return;
      const dist = Math.hypot(sp.x - P.aimPx.x, sp.y - P.aimPx.y);
      const reach = radius + Math.min(60, (e.r * CH.R.h) / Math.max(10, e.local.z) * 0.5);
      if (dist < reach && dist < bestD) {
        bestD = dist;
        best = e;
      }
    });
    if (best) {
      best.pending++;
      P.locks.push({ target: best, t: A.now() });
      A.lock(P.locks.length - 1);
      P.lockCool = 0.06;
      if (P.locks.length === MAX_LOCKS && CH.Save.settings.autoFire) P.release();
    }
  };

  const tmpCtrl = new V();
  P.launch = (target, idx, arrive) => {
    const from = P.local.clone();
    const side = idx % 2 ? 1 : -1;
    tmpCtrl.set(from.x + side * (5 + Math.random() * 7), from.y + 4 + Math.random() * 7, (from.z + target.local.z) * 0.35);
    CH.FX.beam({ from, ctrl: tmpCtrl.clone(), target, t0: A.now(), t1: arrive, color: P.beamColor, idx, onArrive: (b) => CH.Game.beamArrive(b) });
    A.hit(idx, arrive, true);
  };
  P.release = () => {
    P.holding = false;
    if (!P.locks.length) return;
    const n = P.locks.length;
    const t0 = A.nextGrid(4, 0.12);
    const step = A.stepDur();
    P.locks.forEach((l, i) => P.launch(l.target, i, t0 + i * step));
    A.fire();
    CH.Game.volleyFired(n, P.locks.map((l) => l.target));
    P.locks = [];
  };

  P.overdrive = () => {
    if (!inPlay() || P.odTime > 0 || P.od <= 0) return;
    P.od--;
    P.odTime = 5;
    A.overdrive();
    CH.FX.flash(0.3);
    CH.Game.toast(CH.t('overdriveGo'));
    CH.Game.onOverdrive();
  };
  let odNext = 0;
  const updateOverdrive = (dt) => {
    if (P.odTime <= 0) return;
    P.odTime -= dt;
    const now = A.now();
    if (now < odNext) return;
    const list = P.lockables().filter((e) => e.hp - e.pending > 0);
    if (!list.length) return;
    list.sort((a, b) => (a.type === 'shot' ? -1 : 0) - (b.type === 'shot' ? -1 : 0) || a.local.z - b.local.z);
    const t = A.nextGrid(4, 0.08);
    odNext = t;
    const target = list[0];
    target.pending++;
    P.launch(target, Math.floor(A.beat() * 4) % 8, t);
  };

  /* ---------- per frame ---------- */
  const F = CH.Rail.newFrame();
  const look = new V();
  P.update = (dt, camS, playing) => {
    P.camS = camS;
    if (P.device === 'keys' || P.device === 'pad') {
      const ix = P.device === 'pad' && P.padStick ? P.padStick.x : P.keys.x;
      const iy = P.device === 'pad' && P.padStick ? P.padStick.y : P.keys.y;
      P.keyVel.x = U.damp(P.keyVel.x, ix * 1.7, 10, dt);
      P.keyVel.y = U.damp(P.keyVel.y, iy * 1.7, 10, dt);
      P.aim.x = U.clamp(P.aim.x + P.keyVel.x * dt, -1, 1);
      P.aim.y = U.clamp(P.aim.y + P.keyVel.y * dt, -1, 1);
    }
    if (CH.flags.autoplay && playing) P.autopilot(dt);
    P.aimPx.x = ((P.aim.x + 1) / 2) * CH.R.w;
    P.aimPx.y = ((1 - P.aim.y) / 2) * CH.R.h;
    if (playing) {
      P.tryLock(dt);
      updateOverdrive(dt);
    }
    P.invuln = Math.max(0, P.invuln - dt);

    /* camera on the rail, swaying a little towards the aim */
    const cam = CH.R.camera;
    const sh = CH.FX.shakeAmt;
    const shx = sh ? (Math.random() - 0.5) * sh * 0.6 : 0;
    const shy = sh ? (Math.random() - 0.5) * sh * 0.6 : 0;
    const sway = CH.Save.settings.reduceMotion ? 0.4 : 1;
    CH.Rail.toWorld(camS, P.aim.x * 1.4 * sway + shx, CH.Enemies.CAM_Y + P.aim.y * 0.9 * sway + shy, 0, cam.position);
    CH.Rail.frame(camS, F);
    cam.up.copy(F.u);
    CH.Rail.toWorld(camS, P.aim.x * 5 * sway, CH.Enemies.CAM_Y + P.aim.y * 3 * sway, 60, look);
    cam.lookAt(look);

    /* the Prism */
    const av = P.avatar;
    const hh = CH.R.halfAt(11);
    P.local.set(P.aim.x * Math.min(3.6, hh.hw * 0.5), CH.Enemies.CAM_Y - 3.1 + P.aim.y * 1.9, 11);
    CH.Rail.toWorld(camS, P.local.x, P.local.y, P.local.z, P.world);
    av.g.position.copy(P.world);
    av.g.quaternion.copy(cam.quaternion);
    av.g.scale.setScalar(0.72);
    const t = CH.G.uTime.value;
    av.core.rotation.set(P.aim.y * -0.4, t * 1.4, P.aim.x * -0.5);
    av.ring.rotation.set(1.2 + Math.sin(t) * 0.2, t * 0.7, 0);
    av.ring.visible = P.layers >= 3;
    const blink = P.invuln > 0 && Math.floor(P.invuln * 14) % 2 === 0;
    av.g.visible = playing && !blink;
    const pulse = 1 + CH.G.uPulse.value * 0.12 + (P.odTime > 0 ? 0.2 : 0);
    av.core.scale.set(pulse, 1.35 * pulse, pulse);
    av.sats.forEach((s, i) => {
      s.visible = i < P.layers;
      const a = t * 2.2 + (i / Math.max(1, P.layers)) * Math.PI * 2;
      s.position.set(Math.cos(a) * 1.9, Math.sin(a * 1.3) * 0.5, Math.sin(a) * 1.9);
      s.rotation.y = t * 3;
    });
    if (P.odTime > 0) av.core.material.uniforms.uColor.value.setHSL((t * 0.9) % 1, 0.9, 0.7);
  };

  /* A simple bot for tests and the attract mode: sweep across targets and fire. */
  let botT = 0;
  P.autopilot = (dt) => {
    botT += dt;
    const list = P.lockables().filter((e) => e.hp - e.pending > 0);
    if (P.locks.length && (P.locks.length >= 6 || !list.length || botT > 0.9)) {
      P.release();
      botT = 0;
      return;
    }
    if (!list.length) return;
    list.sort((a, b) => (a.type === 'shot' ? -1 : 1) - (b.type === 'shot' ? -1 : 1) || a.local.z - b.local.z);
    P.screenOf(list[0].world, sp);
    P.aim.x = U.damp(P.aim.x, U.clamp((sp.x / CH.R.w) * 2 - 1, -1, 1), 14, dt);
    P.aim.y = U.damp(P.aim.y, U.clamp(-((sp.y / CH.R.h) * 2 - 1), -1, 1), 14, dt);
    P.holding = true;
    if (P.od > 0 && CH.Boss.active) P.overdrive();
  };

  /* ---------- HUD canvas ---------- */
  const hexA = (hex, a) => {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  };
  P.drawHud = (playing) => {
    const ctx = P.ctx;
    const s = P.hudScale || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, P.hud.width, P.hud.height);
    if (!playing) return;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    const rc = P.realmCss || '#ffffff';
    const t = CH.G.uTime.value;
    ctx.lineCap = 'round';

    /* incoming shots: a thin red ring when close */
    CH.Enemies.list.forEach((e) => {
      if (e.type !== 'shot' || !e.alive || e.local.z > 40) return;
      P.screenOf(e.world, sp);
      if (!sp.front) return;
      const k = 1 - e.local.z / 40;
      ctx.strokeStyle = 'rgba(255,70,95,' + (0.35 + k * 0.5) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 10 + k * 8, 0, Math.PI * 2);
      ctx.stroke();
    });
    /* charging beam emitters */
    if (CH.Boss.active) {
      CH.Boss.emitters.forEach((e) => {
        if (!e.alive) return;
        P.screenOf(e.world, sp);
        if (!sp.front) return;
        ctx.strokeStyle = 'rgba(255,80,110,0.9)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 26, -Math.PI / 2, -Math.PI / 2 + e.charge * Math.PI * 2);
        ctx.stroke();
      });
    }
    /* lock marks */
    const seen = new Map();
    P.locks.forEach((l) => seen.set(l.target, (seen.get(l.target) || 0) + 1));
    seen.forEach((n, target) => {
      if (!target.alive) return;
      P.screenOf(target.world, sp);
      if (!sp.front) return;
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(P.aimPx.x, P.aimPx.y);
      ctx.lineTo(sp.x, sp.y);
      ctx.stroke();
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(Math.PI / 4 + t * 2);
      ctx.strokeStyle = rc;
      ctx.lineWidth = 2;
      const r = 13;
      ctx.strokeRect(-r, -r, r * 2, r * 2);
      ctx.restore();
      if (n > 1) {
        ctx.fillStyle = '#ffffff';
        ctx.font = '600 12px Unbounded, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(n), sp.x, sp.y - 22);
      }
    });
    /* reticle */
    const x = P.aimPx.x;
    const y = P.aimPx.y;
    const n = P.locks.length;
    const od = P.odTime > 0;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = od ? 'hsl(' + ((t * 300) % 360) + ',90%,70%)' : 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < MAX_LOCKS; i++) {
      const a0 = -Math.PI / 2 + (i / MAX_LOCKS) * Math.PI * 2 + 0.07 + (P.holding ? t * 1.5 : 0);
      ctx.strokeStyle = i < n ? rc : 'rgba(255,255,255,0.28)';
      ctx.lineWidth = i < n ? 4 : 2;
      ctx.beginPath();
      ctx.arc(x, y, 29, a0, a0 + (Math.PI * 2) / MAX_LOCKS - 0.14);
      ctx.stroke();
    }
    ctx.fillStyle = n ? rc : 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
    if (n) {
      ctx.fillStyle = hexA('#ffffff', 0.95);
      ctx.font = '600 13px Unbounded, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(String(n), x + 36, y + 5);
    }
  };
})();
