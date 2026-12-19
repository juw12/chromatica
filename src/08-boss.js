/* Chromatica bosses: the Hollow of each archetype. One framework, twelve shapes and layouts:
   phase 1 a shield of segments, phase 2 the exposed core, phase 3 the shield returns with charged beams. */
(() => {
  'use strict';
  const CH = window.CH;
  const U = CH.U;
  const V = THREE.Vector3;
  const part = CH.Geo.part;
  const Boss = (CH.Boss = { active: false, parts: [], group: null });

  const CORE = {
    sun: () => CH.Mat.merge([part(new THREE.IcosahedronGeometry(4.2, 1), 0, 0, 0, 0, 0, 0, 1)].concat(
      Array.from({ length: 10 }, (_, i) => part(new THREE.ConeGeometry(0.7, 3.4, 4), Math.cos((i / 10) * 6.283) * 5.6, Math.sin((i / 10) * 6.283) * 5.6, 0, 0, 0, (i / 10) * 6.283 - Math.PI / 2, 1)))),
    hive: () => new THREE.DodecahedronGeometry(5, 0),
    flame: () => CH.Mat.merge([part(new THREE.OctahedronGeometry(3.6, 0), 0, 0, 0, 0, 0, 0, 1, 1.6, 1), part(new THREE.ConeGeometry(1.2, 5, 5), -2.4, 4, 0, 0, 0, 0.4, 1), part(new THREE.ConeGeometry(1.2, 5, 5), 2.4, 4, 0, 0, 0, -0.4, 1)]),
    rose: () => new THREE.TorusKnotGeometry(3.4, 0.9, 72, 5, 2, 5),
    flower: () => CH.Mat.merge([part(new THREE.IcosahedronGeometry(2.8, 1), 0, 0, 0, 0, 0, 0, 1)].concat(
      Array.from({ length: 8 }, (_, i) => part(new THREE.ConeGeometry(1.1, 4.4, 4), Math.cos((i / 8) * 6.283) * 4.2, Math.sin((i / 8) * 6.283) * 4.2, 0, 0, 0, (i / 8) * 6.283 - Math.PI / 2, 1, 1, 0.4)))),
    storm: () => new THREE.IcosahedronGeometry(4.6, 0),
    eye: () => CH.Mat.merge([part(new THREE.SphereGeometry(3.8, 18, 10), 0, 0, 0, 0, 0, 0, 1), part(new THREE.TorusGeometry(6, 0.25, 4, 48), 0, 0, 0, 0, 0, 0, 1)]),
    wave: () => new THREE.TorusGeometry(4.2, 1.5, 6, 20),
    jelly: () => new THREE.SphereGeometry(5, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    crystal: () => CH.Mat.merge([0, 1, 2, 3, 4].map((i) => part(new THREE.OctahedronGeometry(1.6, 0), i === 0 ? 0 : Math.cos(i * 1.57) * 2, i === 0 ? 0 : Math.sin(i * 1.57) * 1.2, 0, 0, 0, i === 0 ? 0 : (i - 2.5) * 0.4, 1, i === 0 ? 3.6 : 2.4, 1))),
    golem: () => CH.Mat.merge([part(new THREE.BoxGeometry(1, 1, 1), 0, 0, 0, 0, 0, 0, 6, 7, 4.5), part(new THREE.BoxGeometry(1, 1, 1), 0, 5.2, 0, 0, 0.6, 0, 3, 3, 3)]),
    eclipse: () => CH.Mat.merge([part(new THREE.SphereGeometry(4.6, 24, 12), 0, 0, 0, 0, 0, 0, 1), part(new THREE.TorusGeometry(7.5, 0.12, 4, 72), 0, 0, 0, 1.2, 0, 0, 1)]),
  };
  const SEG = {
    sun: () => new THREE.ConeGeometry(1.1, 3, 4),
    hive: () => new THREE.CylinderGeometry(1.4, 1.4, 0.9, 6),
    flame: () => new THREE.ConeGeometry(1, 3.2, 5),
    rose: () => part(new THREE.IcosahedronGeometry(1.6, 0), 0, 0, 0, 0, 0, 0, 1, 0.5, 1.3),
    flower: () => new THREE.ConeGeometry(1.1, 3, 4),
    storm: () => new THREE.OctahedronGeometry(1.4, 0),
    eye: () => new THREE.SphereGeometry(1.2, 10, 6),
    wave: () => new THREE.TorusGeometry(1.1, 0.4, 4, 12),
    jelly: () => new THREE.TetrahedronGeometry(1.4, 0),
    crystal: () => part(new THREE.OctahedronGeometry(1, 0), 0, 0, 0, 0, 0, 0, 1, 2.4, 1),
    golem: () => new THREE.BoxGeometry(2, 2, 2),
    eclipse: () => new THREE.IcosahedronGeometry(1.2, 0),
  };

  /* segment offsets (boss space, x right, y up) for each layout */
  const LAYOUT = {
    ring: (i, n, t) => { const a = (i / n) * 6.283 + t * 0.8; return [Math.cos(a) * 9, Math.sin(a) * 9, 0]; },
    double: (i, n, t) => { const inner = i % 2 === 0; const a = (i / n) * 6.283 + t * (inner ? 0.9 : -0.6); const r = inner ? 7 : 11; return [Math.cos(a) * r, Math.sin(a) * r, 0]; },
    crown: (i, n, t) => { const a = 0.2 + (i / Math.max(1, n - 1)) * 2.74; return [Math.cos(a) * 9.5, Math.sin(a) * 8 + Math.sin(t * 2 + i) * 0.6 + 1, 0]; },
    petals: (i, n, t) => { const a = (i / n) * 6.283 + t * (i % 2 ? 0.5 : -0.5); const r = (i % 2 ? 10 : 7) * (1 + CH.G.uPulse.value * 0.12); return [Math.cos(a) * r, Math.sin(a) * r, i % 2 ? -2 : 2]; },
    bloom: (i, n, t) => { const a = (i / n) * 6.283; const r = 6 + 4.5 * (0.5 + 0.5 * Math.sin(t * 1.3)); return [Math.cos(a) * r, Math.sin(a) * r, Math.sin(t * 1.3) * 3]; },
    atom: (i, n, t) => { const orbit = i % 3; const a = (Math.floor(i / 3) / Math.ceil(n / 3)) * 6.283 + t * (1 + orbit * 0.3); const tilt = orbit * 1.05; const x = Math.cos(a) * 10; const y = Math.sin(a) * 10; return [x * Math.cos(tilt), y, x * Math.sin(tilt)]; },
    serpent: (i, n, t) => { const k = i + 1; return [Math.sin(t * 1.4 - k * 0.5) * (4 + k * 0.6), -k * 1.6 + Math.cos(t * 1.1 - k * 0.4) * 1.5, k * 1.2]; },
    tentacles: (i, n, t) => { const strand = i % 4; const k = Math.floor(i / 4) + 1; const bx = (strand - 1.5) * 3.2; return [bx + Math.sin(t * 1.6 + k * 0.7 + strand) * k * 0.7, -3 - k * 3, 0]; },
    tree: (i, n, t) => { const side = i % 2 ? 1 : -1; const k = Math.floor(i / 2) + 1; return [side * (2 + k * 1.6) + Math.sin(t + k) * 0.4, -4 + k * 2.6, Math.cos(t * 0.8 + k) * 1.2]; },
    golem: (i, n, t) => { const P = [[-7, 3], [7, 3], [-8.5, -1], [8.5, -1], [-9.5, -5], [9.5, -5], [-3, -8], [3, -8], [-3, -11.5], [3, -11.5], [-5, 6.5], [5, 6.5], [0, 9], [0, -14]]; const p = P[i % P.length]; return [p[0] + Math.sin(t * 1.5 + i) * 0.3, p[1] + Math.cos(t * 1.2 + i) * 0.3, 0]; },
    halo: (i, n, t) => { const a = (i / n) * 6.283 + t * 0.35; const r = 12 + Math.sin(t * 2 + i) * 0.8; return [Math.cos(a) * r, Math.sin(a) * r * 0.85, Math.sin(a * 2 + t) * 1.5]; },
  };

  const SPREAD = 1.45;
  const mkPart = (geo, color, kind, hp, scale) => {
    const mat = CH.Mat.edge({ color, glow: 2.4, fres: 0.8, fill: '#050308' });
    const mesh = new THREE.Mesh(CH.Mat.bary(geo), mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    mesh.scale.setScalar(scale || 1);
    Boss.group.add(mesh);
    return { kind: 'boss', boss: true, part: kind, alive: true, hp, maxHp: hp, pending: 0, local: new V(), world: new V(), r: kind === 'core' ? 8 : 2.6, flash: 0, mesh, mat, baseColor: mat.uniforms.uColor.value.clone(), score: kind === 'core' ? 600 : 220, base: scale || 1 };
  };

  Boss.start = (realm) => {
    Boss.stop();
    const cfg = realm.boss;
    const d = CH.DIFF[CH.Game.diff] || CH.DIFF.vivid;
    Boss.realm = realm;
    Boss.cfg = cfg;
    Boss.group = new THREE.Group();
    CH.R.scene.add(Boss.group);
    Boss.t = 0;
    Boss.phase = 1;
    Boss.active = true;
    Boss.dead = false;
    Boss.lastBar = Math.floor(CH.Audio.bar());
    Boss.center = new V(0, 0, 220);
    Boss.nx = 0;
    Boss.ny = 0.2;
    Boss.z = 220;
    Boss.core = mkPart(CORE[cfg.shape](), CH.col(realm.main).lerp(new THREE.Color(1, 1, 1), 0.2), 'core', Math.round(cfg.core * 7 * d.hp), 1.6);
    Boss.core.invuln = true;
    Boss.parts = [Boss.core];
    Boss.segs = [];
    Boss.spawnSegs(cfg.segs, Math.round(3 * d.hp));
    Boss.emitters = [];
    Boss.beamAt = -1;
    Boss.maxTotal = cfg.segs * Math.round(3 * d.hp) + Boss.core.maxHp + Math.ceil(cfg.segs / 2) * Math.round(4 * d.hp);
    /* a soft halo behind the core */
    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
    const hc = CH.col(realm.main);
    hg.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array([hc.r, hc.g, hc.b]), 3));
    hg.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array([46]), 1));
    hg.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array([0.5]), 1));
    Boss.halo = new THREE.Points(hg, CH.Mat.points(0));
    Boss.halo.frustumCulled = false;
    Boss.halo.renderOrder = 1;
    Boss.group.add(Boss.halo);
  };

  Boss.spawnSegs = (n, hp) => {
    const realm = Boss.realm;
    for (let i = 0; i < n; i++) {
      const p = mkPart(SEG[Boss.cfg.shape](), CH.col(i % 2 ? realm.acc : realm.main).lerp(new THREE.Color(1, 1, 1), 0.15), 'seg', hp, 1.5);
      p.i = i;
      p.n = n;
      p.scale = 0;
      Boss.segs.push(p);
      Boss.parts.push(p);
    }
  };

  Boss.stop = () => {
    if (Boss.group) {
      CH.R.scene.remove(Boss.group);
      Boss.group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
    }
    Boss.group = null;
    Boss.parts = [];
    Boss.segs = [];
    Boss.active = false;
  };

  Boss.progress = () => {
    if (!Boss.active) return 0;
    const segHp = Boss.segs.reduce((a, s) => a + (s.alive ? s.hp : 0), 0);
    const d = CH.DIFF[CH.Game.diff] || CH.DIFF.vivid;
    const pending = Boss.phase === 1 ? Math.ceil(Boss.cfg.segs / 2) * Math.round(4 * d.hp) : 0;
    return U.clamp((segHp + Boss.core.hp + pending) / Boss.maxTotal, 0, 1);
  };

  const off = new V();
  const tmp = new V();
  Boss.update = (dt, camS) => {
    if (!Boss.active) return;
    Boss.t += dt;
    const t = Boss.t;
    const enter = U.clamp(t / 3, 0, 1);
    Boss.z = U.lerp(220, 72, U.easeOut(enter));
    Boss.nx = Math.sin(t * 0.45) * 0.3 * enter;
    Boss.ny = 0.22 + Math.sin(t * 0.9) * 0.12 * enter;
    const h = CH.R.halfAt(Boss.z);
    Boss.center.set(Boss.nx * h.hw * 0.86, CH.Enemies.CAM_Y + Boss.ny * h.hh * 0.8, Boss.z);

    const core = Boss.core;
    core.local.copy(Boss.center);
    const lay = LAYOUT[Boss.cfg.layout];
    Boss.segs.forEach((s) => {
      if (!s.alive) return;
      s.scale = Math.min(1, (s.scale || 0) + dt * 1.5);
      const o = lay(s.i, s.n, t);
      s.local.set(Boss.center.x + o[0] * SPREAD, Boss.center.y + o[1] * SPREAD, Boss.center.z + o[2] * SPREAD);
    });
    Boss.emitters.forEach((e, k) => {
      if (!e.alive) return;
      e.local.set(Boss.center.x + (k ? 13 : -13), Boss.center.y - 2, Boss.center.z - 4);
      e.charge = Math.min(1, e.charge + dt / e.chargeTime);
    });

    /* phases */
    const segsAlive = Boss.segs.filter((s) => s.alive).length;
    if (Boss.phase === 1 && segsAlive === 0 && t > 3) {
      Boss.phase = 2;
      core.invuln = false;
      CH.Game.toast(CH.t('hollow', { name: Boss.realm.name }));
      CH.FX.flash(0.35);
    }
    if (Boss.phase === 2 && core.hp <= Math.ceil(core.maxHp / 2)) {
      Boss.phase = 3;
      const dd = CH.DIFF[CH.Game.diff] || CH.DIFF.vivid;
      Boss.spawnSegs(Math.ceil(Boss.cfg.segs / 2), Math.round(4 * dd.hp));
      CH.FX.flash(0.4);
      CH.Audio.warn();
    }
    const barNow = Math.floor(CH.Audio.bar());
    Boss.closed = Boss.phase >= 2 && barNow % 3 === 2;
    const shield = Boss.phase === 1 || (Boss.phase === 3 && Boss.segs.some((s) => s.alive));
    core.invuln = shield || Boss.closed;
    if (Boss.closed && Boss.closedBar !== barNow && t > 3.5) {
      Boss.closedBar = barNow;
      Boss.attack('spiral', CH.DIFF[CH.Game.diff] || CH.DIFF.vivid);
    }

    /* attacks on bar lines */
    const bar = Math.floor(CH.Audio.bar());
    if (bar !== Boss.lastBar && t > 3.5 && !Boss.dead) {
      Boss.lastBar = bar;
      const atk = Boss.cfg.attacks;
      const d = CH.DIFF[CH.Game.diff] || CH.DIFF.vivid;
      const pick = atk[bar % atk.length];
      if (bar % 2 === 0 || Boss.phase === 3) Boss.attack(pick, d);
    }
    if (Boss.emitters.length) {
      const live = Boss.emitters.filter((e) => e.alive);
      if (!live.length) Boss.emitters = [];
      else if (live.some((e) => e.charge >= 1)) {
        live.forEach((e) => (e.alive = false));
        Boss.emitters = [];
        CH.Game.beamHit();
      }
    }

    /* draw */
    if (Boss.halo) {
      CH.Rail.toWorld(camS, Boss.center.x, Boss.center.y, Boss.center.z + 2, Boss.halo.position);
      Boss.halo.material.uniforms.uScale.value = CH.Mat.pointScale || 300;
      Boss.halo.geometry.attributes.aAlpha.array[0] = (core.invuln ? 0.22 : 0.5) + CH.G.uPulse.value * 0.25;
      Boss.halo.geometry.attributes.aAlpha.needsUpdate = true;
      Boss.halo.visible = core.alive;
    }
    Boss.parts.forEach((p) => {
      p.flash = Math.max(0, p.flash - dt * 5);
      if (!p.alive) {
        p.mesh.visible = false;
        return;
      }
      CH.Rail.toWorld(camS, p.local.x, p.local.y, p.local.z, p.world);
      p.mesh.visible = true;
      p.mesh.position.copy(p.world);
      if (p.part === 'core') {
        p.mesh.rotation.set(t * 0.2, t * 0.35, 0);
        p.mesh.scale.setScalar(p.base * (Boss.closed ? 0.82 : 1) * (1 + CH.G.uPulse.value * 0.04));
        const inv = p.invuln ? 0.45 : 1;
        p.mat.uniforms.uGlow.value = 2.4 * inv + p.flash * 4;
        p.mat.uniforms.uFres.value = p.invuln ? 0.4 : 1.2 + CH.G.uPulse.value;
      } else if (p.part === 'emitter') {
        p.mesh.rotation.set(t * 3, t * 2, 0);
        p.mesh.scale.setScalar(1 + p.charge * 1.4);
        p.mat.uniforms.uGlow.value = 2 + p.charge * 6 + p.flash * 4;
      } else {
        p.mesh.scale.setScalar((p.scale || 1) * p.base);
        p.mesh.lookAt(tmp.copy(CH.R.camera.position));
        p.mesh.rotateZ(t + p.i);
        p.mat.uniforms.uGlow.value = 2.4 + p.flash * 4;
      }
    });
  };

  Boss.attack = (kind, d) => {
    const core = Boss.core;
    if (kind === 'volley') {
      const live = Boss.segs.filter((s) => s.alive);
      const src = live.length ? live : [core];
      const k = Math.min(src.length, Math.round(3 * d.shots + Boss.phase));
      for (let i = 0; i < k; i++) CH.Enemies.fireShot(src[(i * 3) % src.length].local.clone(), 3 + i * 0.5);
    } else if (kind === 'spiral') {
      const k = Math.round(4 + 3 * d.shots);
      for (let i = 0; i < k; i++) {
        const a = (i / k) * 6.283;
        off.set(Math.cos(a) * 5, Math.sin(a) * 5, 0).add(core.local);
        CH.Enemies.fireShot(off.clone(), 3.5 + i * 0.25);
      }
    } else if (kind === 'minions') {
      CH.Enemies.spawnEvent({ kind: ['ring', 'vee', Boss.realm.sig][Math.floor(Math.random() * 3)], seed: Math.floor(Math.random() * 1e9), side: Math.random() < 0.5 ? -1 : 1, dens: 0.8, bar: 99 });
    } else if (kind === 'beam' && !Boss.emitters.length && Boss.phase >= 2) {
      const beat = CH.Audio.song ? CH.Audio.song.beatDur : 0.5;
      for (let k = 0; k < 2; k++) {
        const e = mkPart(new THREE.OctahedronGeometry(1.3, 0), new THREE.Color(1.4, 0.35, 0.45), 'emitter', 2, 1);
        e.charge = 0;
        e.chargeTime = (beat * 8) / d.shotSpeed;
        Boss.emitters.push(e);
        Boss.parts.push(e);
      }
      CH.Audio.warn();
      CH.Game.toast(CH.t('hollow', { name: Boss.realm.name }) + ' · !');
    }
  };

  Boss.damage = (p, amount) => {
    if (!p.alive || (p.part === 'core' && p.invuln)) return false;
    p.hp -= amount;
    p.flash = 1;
    if (p.hp > 0) return false;
    p.alive = false;
    if (p === Boss.core) Boss.defeat();
    return true;
  };

  Boss.defeat = () => {
    Boss.dead = true;
    Boss.parts.forEach((p) => {
      if (p.alive && p !== Boss.core) p.alive = false;
    });
    CH.Game.bossDefeated();
  };

  Boss.lockables = (out) => {
    if (!Boss.active || Boss.dead) return out;
    Boss.parts.forEach((p) => {
      if (p.alive && !(p.part === 'core' && p.invuln) && Boss.t > 3) out.push(p);
    });
    return out;
  };
})();
