/* Chromatica enemies: formations from the wave script, shots, items, and their instanced drawing.
   Everything lives in rail-local space (x right, y up, z ahead of the camera), so a formation stays
   framed on any screen shape: positions are written as fractions of the view at their depth. */
(() => {
  'use strict';
  const CH = window.CH;
  const U = CH.U;
  const V = THREE.Vector3;
  const E = (CH.Enemies = { list: [], types: {}, spawned: 0, missed: 0, killed: 0 });
  const CAM_Y = 2.2;
  E.CAM_Y = CAM_Y;

  const TYPES = {
    mote: { geo: () => new THREE.TetrahedronGeometry(1.7, 0), hp: 1, score: 100, r: 1.9, cap: 96 },
    weaver: { geo: () => new THREE.OctahedronGeometry(1.75, 0), hp: 1, score: 120, r: 1.9, cap: 64 },
    lancer: { geo: () => new THREE.OctahedronGeometry(1.5, 0), hp: 2, score: 300, r: 2.3, cap: 24, scale: [1, 1, 2.4] },
    shell: { geo: () => new THREE.IcosahedronGeometry(2.5, 0), hp: 3, score: 420, r: 2.8, cap: 16 },
    bloomer: { geo: () => new THREE.DodecahedronGeometry(2.1, 0), hp: 2, score: 260, r: 2.4, cap: 24 },
    sentinel: { geo: () => new THREE.IcosahedronGeometry(4.2, 1), hp: 8, score: 1500, r: 4.6, cap: 4 },
    shot: { geo: () => new THREE.OctahedronGeometry(0.85, 0), hp: 1, score: 30, r: 1.4, cap: 96 },
    shard: { geo: () => new THREE.OctahedronGeometry(1.4, 0), hp: 1, score: 500, r: 2.2, cap: 4, scale: [0.8, 1.6, 0.8] },
    orb: { geo: () => new THREE.IcosahedronGeometry(1.5, 1), hp: 1, score: 500, r: 2.2, cap: 4 },
  };
  E.TYPES = TYPES;

  E.init = () => {
    Object.keys(TYPES).forEach((name) => {
      const T = TYPES[name];
      const geo = CH.Mat.bary(T.geo());
      const flash = new THREE.InstancedBufferAttribute(new Float32Array(T.cap), 1);
      flash.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aFlash', flash);
      const mat = CH.Mat.edge({ color: '#ffffff', glow: 2.6, fres: 0.8, flash: true, fill: '#030306', pulse: name === 'shot' ? 0 : 0.07 });
      const mesh = new THREE.InstancedMesh(geo, mat, T.cap);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.setColorAt(0, new THREE.Color(1, 1, 1));
      mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.renderOrder = 2;
      CH.R.scene.add(mesh);
      E.types[name] = { T, mesh, flash };
    });
  };

  E.reset = (realm) => {
    E.list.length = 0;
    E.spawned = E.missed = E.killed = 0;
    E.realm = realm;
    const main = CH.col(realm.main).lerp(new THREE.Color(1, 1, 1), 0.25);
    const acc = CH.col(realm.acc).lerp(new THREE.Color(1, 1, 1), 0.25);
    E.colors = {
      mote: main, weaver: acc, lancer: main.clone().lerp(new THREE.Color(1, 0.35, 0.35), 0.35), shell: acc, bloomer: main,
      sentinel: acc, shot: CH.col('#ff3a5c'), shard: new THREE.Color(1.4, 1.4, 1.5), orb: new THREE.Color(1, 1, 1),
    };
    Object.values(E.types).forEach((t) => (t.mesh.count = 0));
  };

  /* view fractions to rail-local space */
  E.place = (e) => {
    const h = CH.R.halfAt(Math.max(4, e.z));
    e.local.set(e.nx * h.hw * 0.86, CAM_Y + e.ny * h.hh * 0.8, e.z);
  };

  let nextId = 1;
  E.spawn = (type, o) => {
    const T = TYPES[type];
    const hpMul = type === 'shell' || type === 'sentinel' ? (CH.DIFF[CH.Game.diff] || CH.DIFF.vivid).hp : 1;
    const e = Object.assign({
      id: nextId++, type, alive: true, hp: Math.round(T.hp * hpMul), pending: 0, t: 0, nx: 0, ny: 0, z: 120, local: new V(), world: new V(),
      flash: 0, spin: (Math.random() - 0.5) * 3, rot: Math.random() * 6, scale: 0, score: T.score, r: T.r, kind: type === 'shot' ? 'shot' : type === 'shard' || type === 'orb' ? 'item' : 'enemy',
      fireEvery: 0, lastBeat: -1, life: 30,
    }, o);
    e.maxHp = e.hp;
    E.place(e);
    E.list.push(e);
    if (e.kind === 'enemy') E.spawned++;
    return e;
  };

  /* ---------- formations ---------- */
  const approach = (e, z0, z1, dur) => {
    const k = U.clamp(e.t / dur, 0, 1);
    e.z = U.lerp(z0, z1, U.easeOut(k));
  };
  const B = {
    line(e, dt) {
      approach(e, 90, 52, 1.2);
      e.nx = e.p.x0 - e.p.side * e.t * e.p.v;
      e.ny = e.p.y0 + Math.sin(e.t * 2 + e.p.i) * 0.06;
      if (Math.abs(e.nx) > 1.35 && e.t > 1) return false;
    },
    vee(e) {
      approach(e, 160, 46, 2.4);
      const spread = 1 + Math.max(0, e.t - 2.6) * 0.9;
      e.nx = e.p.cx + e.p.ox * spread;
      e.ny = e.p.cy + e.p.oy * spread - Math.max(0, e.t - 2.6) * 0.15;
      if (e.t > 7) return false;
    },
    ring(e) {
      approach(e, 130, 48, 2.2);
      const a = e.p.a0 + e.t * 1.1 * e.p.dir;
      const lift = Math.max(0, e.t - e.p.stay) * 0.5;
      e.nx = e.p.cx + Math.cos(a) * 0.34;
      e.ny = e.p.cy + Math.sin(a) * 0.34 + lift;
      if (lift > 1.6) return false;
    },
    helix(e) {
      const t = e.t - e.p.delay;
      if (t < 0) {
        e.z = 170;
        e.hidden = true;
        return;
      }
      e.hidden = false;
      e.z = 170 - t * 34;
      const a = e.p.a0 + t * 1.6;
      e.nx = Math.cos(a) * 0.42 + e.p.cx;
      e.ny = Math.sin(a) * 0.42;
      if (e.z < 9) return false;
    },
    scatter(e) {
      approach(e, 150, e.p.zEnd, 2.6);
      e.nx = e.p.x0 + Math.sin(e.t * 0.9 + e.p.ph) * 0.12 + e.p.vx * e.t;
      e.ny = e.p.y0 + Math.cos(e.t * 1.1 + e.p.ph) * 0.1;
      if (e.t > e.p.life || Math.abs(e.nx) > 1.4) return false;
    },
    column(e) {
      approach(e, 80, 50, 1);
      e.nx = e.p.x0 - e.p.side * e.t * 0.38;
      e.ny = e.p.y0;
      if (Math.abs(e.nx) > 1.35 && e.t > 1) return false;
    },
    hover(e) {
      approach(e, 150, e.p.zEnd || 50, 2.4);
      e.nx = e.p.x0 + Math.sin(e.t * 0.7 + e.p.ph) * 0.1;
      e.ny = e.p.y0 + Math.cos(e.t * 0.5 + e.p.ph) * 0.06 + Math.max(0, e.t - e.p.stay) * 0.6;
      if (e.ny > 1.5) return false;
    },
    streak(e) {
      const t = e.t - e.p.delay;
      if (t < 0) {
        e.hidden = true;
        e.z = 200;
        return;
      }
      e.hidden = false;
      e.z = 200 - t * 95;
      e.nx = e.p.x0 * (e.z / 200) * 1.3;
      e.ny = e.p.y0;
      if (e.z < 10) return false;
    },
    petals(e) {
      approach(e, 140, 50, 2.2);
      const th = e.p.a0 + e.t * 0.7;
      const rr = Math.cos(2 * th) * 0.45;
      e.nx = Math.cos(th) * rr * 1.2;
      e.ny = Math.sin(th) * rr + Math.max(0, e.t - 7) * 0.5;
      if (e.t > 10) return false;
    },
    zigzag(e) {
      approach(e, 140, 48, 2);
      const beat = Math.floor(CH.Audio.beat());
      if (beat !== e.lastZig) {
        e.lastZig = beat;
        e.p.ty = (Math.random() - 0.5) * 1.1;
      }
      e.ny = U.lerp(e.ny, e.p.ty || 0, 0.12);
      e.nx = e.p.x0 + Math.sin(e.t) * 0.2;
      if (e.t > 8) e.nx += (e.t - 8) * e.p.side;
      if (Math.abs(e.nx) > 1.4) return false;
    },
    orbit(e) {
      approach(e, 150, 52, 2.6);
      const a = e.p.a0 + e.t * 1.4;
      const x = Math.cos(a) * 0.4;
      const y = Math.sin(a) * 0.4;
      const tilt = e.p.tilt;
      e.nx = x;
      e.ny = y * Math.cos(tilt) + Math.max(0, e.t - 8) * 0.5;
      e.z += Math.sin(a) * 6 * Math.sin(tilt);
      if (e.t > 11) return false;
    },
    sine(e) {
      approach(e, 90, 50, 1);
      e.nx = e.p.x0 - e.p.side * e.t * 0.42;
      e.ny = Math.sin(e.nx * 4 + e.p.ph) * 0.35;
      if (Math.abs(e.nx) > 1.35 && e.t > 1) return false;
    },
    school(e) {
      const t = e.t - e.p.lag;
      approach(e, 140, 46, 2.4);
      e.nx = Math.sin(t * 0.55 + e.p.ph) * 0.75 + e.p.ox;
      e.ny = Math.sin(t * 1.1 + e.p.ph) * 0.3 + e.p.oy + Math.max(0, e.t - 9) * 0.5;
      if (e.t > 11) return false;
    },
    rise(e) {
      e.z = e.p.z;
      e.nx = e.p.x0;
      e.ny = Math.min(e.p.y1, -1.3 + e.t * 0.7) + Math.max(0, e.t - 7) * 0.6;
      if (e.ny > 1.4) return false;
    },
    split(e) {
      e.nx = e.p.x0 + Math.cos(e.p.a) * e.t * 0.5;
      e.ny = e.p.y0 + Math.sin(e.p.a) * e.t * 0.5;
      e.z = Math.max(20, e.p.z0 - e.t * 6);
      if (Math.abs(e.nx) > 1.4 || Math.abs(e.ny) > 1.4) return false;
    },
    item(e) {
      approach(e, 150, 36, 3);
      e.nx = e.p.x0 + Math.sin(e.t * 1.3) * 0.15;
      e.ny = e.p.y0 + Math.cos(e.t * 0.9) * 0.1 + Math.max(0, e.t - 7) * 0.4;
      if (e.ny > 1.4) return false;
    },
    shot(e, dt) {
      e.local.addScaledVector(e.p.v, dt);
      e.z = e.local.z;
      e.direct = true;
      if (e.z <= 8.5) {
        CH.Game.shotReached(e);
        return false;
      }
    },
  };

  E.spawnEvent = (ev) => {
    const r = U.rng(ev.seed);
    const d = CH.DIFF[CH.Game.diff] || CH.DIFF.vivid;
    const n = (base) => Math.max(2, Math.round(base * Math.min(1.3, ev.dens)));
    const side = ev.side;
    const sp = (type, beh, p, extra) => E.spawn(type, Object.assign({ beh, p }, extra || {}));
    switch (ev.kind) {
      case 'line': {
        const k = ev.n || n(6);
        const y0 = (r() - 0.5) * 0.9;
        for (let i = 0; i < k; i++) sp('mote', 'line', { x0: side * (1.25 + i * 0.2), y0, side, v: 0.42, i });
        break;
      }
      case 'vee': {
        const k = n(7);
        const cx = (r() - 0.5) * 0.6;
        const cy = (r() - 0.5) * 0.4;
        for (let i = 0; i < k; i++) {
          const j = i - (k - 1) / 2;
          sp('mote', 'vee', { cx, cy, ox: j * 0.13, oy: Math.abs(j) * 0.09 });
        }
        break;
      }
      case 'ring': {
        const k = n(8);
        const cx = (r() - 0.5) * 0.7;
        const cy = (r() - 0.5) * 0.4;
        const dir = r() < 0.5 ? -1 : 1;
        for (let i = 0; i < k; i++) sp('weaver', 'ring', { cx, cy, a0: (i / k) * Math.PI * 2, dir, stay: 6 });
        break;
      }
      case 'helix': {
        const k = n(8);
        const cx = (r() - 0.5) * 0.5;
        for (let i = 0; i < k; i++) sp('mote', 'helix', { delay: i * 0.22, a0: i * 0.45, cx });
        break;
      }
      case 'scatter': {
        const k = n(5);
        for (let i = 0; i < k; i++) sp('mote', 'scatter', { x0: (r() - 0.5) * 1.5, y0: (r() - 0.5) * 1.1, zEnd: 36 + r() * 30, ph: r() * 6, vx: (r() - 0.5) * 0.12, life: 6 + r() * 3 });
        break;
      }
      case 'column': {
        const k = n(6);
        for (let i = 0; i < k; i++) sp('mote', 'column', { x0: side * 1.25, y0: -0.8 + (1.6 * i) / Math.max(1, k - 1), side });
        break;
      }
      case 'lancers': {
        const k = Math.min(3, Math.max(1, Math.round(2 * ev.dens)));
        for (let i = 0; i < k; i++) {
          const x0 = k === 1 ? 0 : -0.55 + (1.1 * i) / (k - 1);
          sp('lancer', 'hover', { x0, y0: 0.35 + r() * 0.2, ph: r() * 6, stay: 9, zEnd: 55 }, { fireEvery: Math.max(1, Math.round(4 / d.shots)), fireOffset: i });
        }
        break;
      }
      case 'shells': {
        const k = r() < 0.5 ? 1 : 2;
        for (let i = 0; i < k; i++) sp('shell', 'hover', { x0: k === 1 ? 0 : i ? 0.45 : -0.45, y0: (r() - 0.5) * 0.4, ph: r() * 6, stay: 9, zEnd: 44 });
        break;
      }
      case 'bloomers': {
        for (let i = 0; i < 2; i++) sp('bloomer', 'hover', { x0: i ? 0.5 : -0.5, y0: (r() - 0.5) * 0.5, ph: r() * 6, stay: 8, zEnd: 48 }, { splits: true });
        break;
      }
      case 'sentinel': {
        sp('sentinel', 'hover', { x0: 0, y0: 0.25, ph: 0, stay: 15, zEnd: 62 }, { fireEvery: Math.max(1, Math.round(4 / d.shots)), burst: 3, spin: 0.6 });
        break;
      }
      case 'hex': {
        const cx = (r() - 0.5) * 0.6;
        const cy = (r() - 0.5) * 0.3;
        for (let i = 0; i < 6; i++) sp('weaver', 'ring', { cx, cy, a0: (i / 6) * Math.PI * 2, dir: 1, stay: 6 });
        sp('mote', 'hover', { x0: cx, y0: cy, ph: 0, stay: 6, zEnd: 48 });
        break;
      }
      case 'streak': {
        const k = n(6);
        for (let i = 0; i < k; i++) sp('mote', 'streak', { delay: i * 0.3, x0: (r() - 0.5) * 1.4, y0: (r() - 0.5) * 0.9 });
        break;
      }
      case 'petals': {
        const k = n(8);
        for (let i = 0; i < k; i++) sp('mote', 'petals', { a0: (i / k) * Math.PI * 2 });
        break;
      }
      case 'storm': {
        for (let i = 0; i < 4; i++) sp('mote', 'zigzag', { x0: -0.6 + i * 0.4, side: i < 2 ? -1 : 1 });
        if (ev.bar > 12) sp('lancer', 'hover', { x0: 0, y0: 0.5, ph: 1, stay: 8, zEnd: 60 }, { fireEvery: Math.max(1, Math.round(4 / d.shots)) });
        break;
      }
      case 'orbit': {
        for (let i = 0; i < 8; i++) sp('weaver', 'orbit', { a0: (i % 4) * (Math.PI / 2) + (i >= 4 ? Math.PI / 4 : 0), tilt: i >= 4 ? 1.1 : 0.2 });
        break;
      }
      case 'sine': {
        const k = n(8);
        const ph = r() * 6;
        for (let i = 0; i < k; i++) sp('mote', 'sine', { x0: side * (1.25 + i * 0.16), side, ph });
        break;
      }
      case 'school': {
        const k = n(10);
        const ph = r() * 6;
        for (let i = 0; i < k; i++) sp('mote', 'school', { lag: i * 0.12, ph, ox: (r() - 0.5) * 0.25, oy: (r() - 0.5) * 0.25 });
        break;
      }
      case 'rise': {
        const k = n(6);
        for (let i = 0; i < k; i++) sp('mote', 'rise', { x0: -0.75 + (1.5 * i) / Math.max(1, k - 1), y1: 0.1 + r() * 0.5, z: 40 + r() * 20 });
        break;
      }
      case 'cross': {
        sp('shell', 'hover', { x0: 0, y0: 0.1, ph: 0, stay: 8, zEnd: 50 });
        [[0.35, 0], [-0.35, 0], [0, 0.4], [0, -0.3]].forEach(([x, y]) => sp('mote', 'hover', { x0: x, y0: y + 0.1, ph: r() * 6, stay: 8, zEnd: 50 }));
        break;
      }
      case 'twilight': {
        for (let i = 0; i < 5; i++) sp('mote', 'petals', { a0: (i / 5) * Math.PI });
        if (ev.bar > 10) sp('lancer', 'hover', { x0: side * 0.5, y0: 0.45, ph: 2, stay: 8, zEnd: 58 }, { fireEvery: Math.max(1, Math.round(4 / d.shots)) });
        break;
      }
      case 'shard':
        sp('shard', 'item', { x0: (r() - 0.5) * 0.8, y0: (r() - 0.5) * 0.4 + 0.1 });
        break;
      case 'orb':
        sp('orb', 'item', { x0: (r() - 0.5) * 0.8, y0: (r() - 0.5) * 0.4 + 0.1 });
        break;
      default:
        break;
    }
  };

  /* An enemy shot aimed at where the player is now; it lands after a fixed number of beats. */
  E.fireShot = (from, beats) => {
    const d = CH.DIFF[CH.Game.diff] || CH.DIFF.vivid;
    const target = CH.Player.local;
    const travel = (CH.Audio.song ? CH.Audio.song.beatDur : 0.5) * (beats || 3) / d.shotSpeed;
    const e = E.spawn('shot', { beh: 'shot', p: { v: new V() }, nx: 0, ny: 0, z: from.z });
    e.local.copy(from);
    e.p.v.subVectors(target, from).divideScalar(Math.max(0.5, travel));
    e.z = from.z;
    return e;
  };

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const eul = new THREE.Euler();
  const sc = new V();
  const tmpC = new THREE.Color();
  E.update = (dt, camS) => {
    const beat = Math.floor(CH.Audio.beat());
    for (let i = E.list.length - 1; i >= 0; i--) {
      const e = E.list[i];
      if (!e.alive) {
        E.list.splice(i, 1);
        continue;
      }
      e.t += dt;
      e.rot += e.spin * dt;
      e.flash = Math.max(0, e.flash - dt * 6);
      e.scale = Math.min(1, e.scale + dt * 3);
      const res = B[e.beh](e, dt);
      if (!e.direct) E.place(e);
      if (res === false || e.t > e.life) {
        e.alive = false;
        if (e.kind === 'enemy' && e.type !== 'shot') {
          E.missed++;
          CH.Game.enemyEscaped(e);
        }
        E.list.splice(i, 1);
        continue;
      }
      if (e.fireEvery && beat !== e.lastBeat && e.z < 120 && e.t > 2.2 && e.t < (e.p.stay || 9) + 1) {
        e.lastBeat = beat;
        if ((beat + (e.fireOffset || 0)) % e.fireEvery === 0) {
          const count = e.burst || 1;
          for (let k = 0; k < count; k++) {
            const from = e.local.clone();
            from.x += (k - (count - 1) / 2) * 2.5;
            E.fireShot(from, 3 + k * 0.5);
          }
          e.flash = 0.6;
        }
      }
      CH.Rail.toWorld(camS, e.local.x, e.local.y, e.local.z, e.world);
    }
    /* write instances */
    const counts = {};
    Object.keys(E.types).forEach((k) => (counts[k] = 0));
    const t = CH.G.uTime.value;
    for (let i = 0; i < E.list.length; i++) {
      const e = E.list[i];
      if (e.hidden) continue;
      const ty = E.types[e.type];
      const idx = counts[e.type];
      if (idx >= ty.T.cap) continue;
      counts[e.type]++;
      const s = ty.T.scale;
      const pulse = 1 + e.flash * 0.25;
      sc.set((s ? s[0] : 1) * e.scale * pulse, (s ? s[1] : 1) * e.scale * pulse, (s ? s[2] : 1) * e.scale * pulse);
      if (e.type === 'shell') sc.multiplyScalar(0.7 + 0.3 * (e.hp / e.maxHp));
      eul.set(e.rot * 0.7, e.rot, e.type === 'shard' ? 0 : e.rot * 0.3);
      q.setFromEuler(eul);
      m4.compose(e.world, q, sc);
      ty.mesh.setMatrixAt(idx, m4);
      ty.flash.array[idx] = e.flash + (e.pending > 0 ? 0.25 : 0);
      if (e.type === 'orb') tmpC.setHSL((t * 0.4 + i * 0.1) % 1, 0.9, 0.62).convertSRGBToLinear();
      else tmpC.copy(E.colors[e.type]);
      ty.mesh.setColorAt(idx, tmpC);
    }
    Object.keys(E.types).forEach((k) => {
      const ty = E.types[k];
      ty.mesh.count = counts[k];
      ty.mesh.instanceMatrix.needsUpdate = true;
      ty.mesh.instanceColor.needsUpdate = true;
      ty.flash.needsUpdate = true;
    });
  };

  /* Damage from one beam; returns true when it kills. */
  E.damage = (e, amount) => {
    if (!e.alive) return false;
    e.hp -= amount;
    e.flash = 1;
    if (e.hp <= 0) {
      e.alive = false;
      if (e.kind === 'enemy') E.killed++;
      if (e.splits) {
        for (let k = 0; k < 4; k++) {
          const m = E.spawn('mote', { beh: 'split', p: { x0: e.nx, y0: e.ny, z0: e.z, a: (k / 4) * Math.PI * 2 + 0.4 } });
          m.scale = 0.5;
        }
      }
      return true;
    }
    return false;
  };

  E.clearShots = () => {
    E.list.forEach((e) => {
      if (e.type === 'shot') e.alive = false;
    });
  };
  E.hideAll = () => {
    E.list.length = 0;
    Object.values(E.types).forEach((t) => (t.mesh.count = 0));
  };
})();
