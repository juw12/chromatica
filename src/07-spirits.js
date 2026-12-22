/* Chromatica spirits: the twelve archetypes asleep on their shrines, the five motes of light in every region,
   and the Prism at the centre of the Wheel. */
(() => {
  'use strict';
  const CH = window.CH;
  const U = CH.U;
  const V = THREE.Vector3;
  const W = CH.WORLD;
  const M = CH.Mat;
  const part = CH.Geo.part;
  const SECT = Math.PI / 6;

  const ring = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2, i));
  const CORE = {
    sun: () => M.merge([part(new THREE.IcosahedronGeometry(4.2, 1), 0, 0, 0, 0, 0, 0, 1)].concat(ring(10, (a) => part(new THREE.ConeGeometry(0.7, 3.4, 4), Math.cos(a) * 5.6, Math.sin(a) * 5.6, 0, 0, 0, a - Math.PI / 2, 1)))),
    hive: () => new THREE.DodecahedronGeometry(5, 0),
    flame: () => M.merge([part(new THREE.OctahedronGeometry(3.6, 0), 0, 0, 0, 0, 0, 0, 1, 1.6, 1), part(new THREE.ConeGeometry(1.2, 5, 5), -2.4, 4, 0, 0, 0, 0.4, 1), part(new THREE.ConeGeometry(1.2, 5, 5), 2.4, 4, 0, 0, 0, -0.4, 1)]),
    rose: () => new THREE.TorusKnotGeometry(3.4, 0.9, 72, 5, 2, 5),
    flower: () => M.merge([part(new THREE.IcosahedronGeometry(2.8, 1), 0, 0, 0, 0, 0, 0, 1)].concat(ring(8, (a) => part(new THREE.ConeGeometry(1.1, 4.4, 4), Math.cos(a) * 4.2, Math.sin(a) * 4.2, 0, 0, 0, a - Math.PI / 2, 1, 1, 0.4)))),
    storm: () => new THREE.IcosahedronGeometry(4.6, 0),
    eye: () => M.merge([part(new THREE.SphereGeometry(3.8, 18, 10), 0, 0, 0, 0, 0, 0, 1), part(new THREE.TorusGeometry(6, 0.25, 4, 48), 0, 0, 0, 0, 0, 0, 1)]),
    wave: () => new THREE.TorusGeometry(4.2, 1.5, 6, 20),
    jelly: () => new THREE.SphereGeometry(5, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    crystal: () => M.merge([0, 1, 2, 3, 4].map((i) => part(new THREE.OctahedronGeometry(1.6, 0), i === 0 ? 0 : Math.cos(i * 1.57) * 2, i === 0 ? 0 : Math.sin(i * 1.57) * 1.2, 0, 0, 0, i === 0 ? 0 : (i - 2.5) * 0.4, 1, i === 0 ? 3.6 : 2.4, 1))),
    golem: () => M.merge([part(new THREE.BoxGeometry(1, 1, 1), 0, 0, 0, 0, 0, 0, 6, 7, 4.5), part(new THREE.BoxGeometry(1, 1, 1), 0, 5.2, 0, 0, 0.6, 0, 3, 3, 3)]),
    eclipse: () => M.merge([part(new THREE.SphereGeometry(4.6, 24, 12), 0, 0, 0, 0, 0, 0, 1), part(new THREE.TorusGeometry(7.5, 0.12, 4, 72), 0, 0, 0, 1.2, 0, 0, 1)]),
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

  /* a soft vertical column of light, brightest at the bottom */
  const columnMat = (color, opacity) =>
    new THREE.ShaderMaterial({
      uniforms: { uColor: { value: CH.col(color) }, uOpacity: { value: opacity } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv; void main(){ float a = pow(1.0 - vUv.y, 2.2) * uOpacity; gl_FragColor = vec4(uColor * a, 1.0); }',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });

  const S = (CH.Spirits = { list: [], motes: [], prism: null, waves: [] });
  const greyOf = (c) => {
    const l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
    return new THREE.Color(l, l, l);
  };

  S.build = (group) => {
    S.group = group;
    CH.REALMS.forEach((realm, i) => {
      const sh = CH.World.SHRINES[i];
      const plinth = new THREE.Mesh(M.bary(new THREE.CylinderGeometry(10, 11.5, 1.6, 12), true), M.edge({ color: realm.glow, restore: true, restoreU: CH.World.restoreU[i], glow: 1.7 }));
      plinth.position.set(sh.x, sh.y - 0.8, sh.z);
      group.add(plinth);
      const color = CH.col(realm.glow);
      const core = new THREE.Mesh(M.bary(CORE[realm.spirit]()), M.edge({ color: greyOf(color), glow: 0.8, fres: 0.4, fill: '#050308' }));
      core.position.set(sh.x, sh.y + 11, sh.z);
      core.scale.setScalar(1.15);
      group.add(core);
      const segs = new THREE.InstancedMesh(M.bary(SEG[realm.spirit]()), M.edge({ color: '#ffffff', glow: 2.4, fres: 0.8 }), 8);
      for (let k = 0; k < 8; k++) segs.setColorAt(k, CH.col(k % 2 ? realm.acc : realm.glow));
      segs.instanceColor.needsUpdate = true;
      segs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      segs.visible = false;
      segs.frustumCulled = false;
      group.add(segs);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 420, 16, 1, true), columnMat('#9a98a8', 0.12));
      beam.position.set(sh.x, sh.y + 210, sh.z);
      beam.frustumCulled = false;
      group.add(beam);
      const story = CH.Story && CH.Story.isStory(realm.id);
      const ready = story ? CH.Story.ready(realm.id) : CH.Save.moteCount(realm.id) >= 5;
      const state = CH.Save.data.restored[realm.id] ? 'awake' : ready ? 'stirring' : 'asleep';
      S.list.push({ realm, i, sh, core, segs, beam, color, state, t: Math.random() * 10 });
      if (state === 'awake') CH.World.restoreU[i].value = 1;

      /* five motes, spread through the region */
      const rr = U.rng(U.hash(realm.id + ':motes'));
      const placed = [];
      for (let m = 0; m < 5; m++) {
        let best = null;
        for (let tries = 0; tries < 60 && !best; tries++) {
          const cands = [];
          for (let c = 0; c < (m === 0 ? 8 : 3); c++) {
            // The trail follows this region. Never plant its target under a different compass.
            const a = realm.angle + (rr() - 0.5) * 0.82 * SECT;
            const r = 150 + rr() * 360;
            const x = Math.sin(a) * r;
            const z = Math.cos(a) * r;
            const h = CH.World.height(x, z);
            if (h < W.sea + 1.5) continue;
            // Reject isolated columns that a walker could not approach from any direction.
            if (Math.hypot(x - Math.sin(realm.angle) * 372, z - Math.cos(realm.angle) * 372) < 22) continue;
            if ([0, Math.PI / 2, Math.PI, Math.PI * 1.5].every((angle) =>
              CH.World.height(x + Math.sin(angle) * 3, z + Math.cos(angle) * 3) < W.sea)) continue;
            if (Math.hypot(x - sh.x, z - sh.z) < 55) continue;
            if (CH.World.blocked(x, z, h + 2) || CH.World.blocked(x + 2, z, h + 2) || CH.World.blocked(x - 2, z, h + 2) || CH.World.blocked(x, z + 2, h + 2) || CH.World.blocked(x, z - 2, h + 2)) continue;
            if (placed.some((p) => Math.hypot(p.x - x, p.z - z) < 70)) continue;
            cands.push({ x, z, h });
          }
          if (cands.length) best = cands.sort((p, q) => q.h - p.h)[0];
        }
        if (!best) {
          const a = realm.angle + (m - 2) * 0.092;
          best = { x: Math.sin(a) * (200 + m * 50), z: Math.cos(a) * (200 + m * 50) };
          best.h = Math.max(W.sea + 1, CH.World.height(best.x, best.z));
        }
        placed.push(best);
        const mesh = { position: new V(best.x, best.h + 2.4, best.z), visible: true, rotation: { x: 0, y: m } };
        const column = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 160, 10, 1, true), columnMat(realm.glow, 0));
        column.position.set(best.x, best.h + 80, best.z);
        column.frustumCulled = false;
        const found = CH.Save.motes(realm.id)[m];
        mesh.visible = !found;
        column.visible = false;
        group.add(column);
        S.motes.push({ realm, i, k: m, mesh, column, found, revealed: 0, base: best.h + 2.4, color });
      }
    });

    S.moteMesh = new THREE.InstancedMesh(M.bary(new THREE.IcosahedronGeometry(0.9, 0)), M.edge({ color: '#ffffff', glow: 3, fres: 1.4, fill: '#7a7a7a', noFog: true }), S.motes.length);
    S.motes.forEach((m, k) => S.moteMesh.setColorAt(k, m.color));
    S.moteMesh.instanceColor.needsUpdate = true;
    S.moteMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    S.moteMesh.frustumCulled = false;
    group.add(S.moteMesh);

    /* the Prism */
    const prism = new THREE.Group();
    const crystal = new THREE.Mesh(M.bary(new THREE.OctahedronGeometry(1, 0)), M.edge({ color: '#ffffff', glow: 2.6, fres: 1.2, fill: '#0b0b14' }));
    crystal.scale.set(5, 13, 5);
    crystal.position.y = 18;
    prism.add(crystal);
    const rings = CH.REALMS.map((realm, i) => {
      const r = new THREE.Mesh(M.bary(new THREE.TorusGeometry(9 + i * 0.55, 0.06, 4, 64)), M.edge({ color: '#6f6c80', glow: 1.2 }));
      r.position.y = 6 + i * 2.2;
      r.rotation.x = Math.PI / 2;
      r.userData.color = CH.col(realm.glow);
      prism.add(r);
      return r;
    });
    const pbeam = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 600, 20, 1, true), columnMat('#ffffff', 0));
    pbeam.position.y = 300;
    pbeam.frustumCulled = false;
    prism.add(pbeam);
    prism.position.set(0, 1.8, 0);
    group.add(prism);
    S.prism = { group: prism, crystal, rings, beam: pbeam };
    CH.World.addCollider(0, 0, 4);
  };

  /* ---------- state changes ---------- */
  S.collect = (m) => {
    if (m.found) return 0;
    m.found = true;
    m.mesh.visible = false;
    m.column.visible = false;
    const list = CH.Save.motes(m.realm.id);
    list[m.k] = true;
    CH.Save.save();
    const n = CH.Save.moteCount(m.realm.id);
    const sp = S.list[m.i];
    if (n >= 5 && sp.state === 'asleep' && !(CH.Story && CH.Story.isStory(m.realm.id))) sp.state = 'stirring';
    return n;
  };
  S.awaken = (i) => {
    const sp = S.list[i];
    sp.state = 'awake';
    sp.waking = 0;
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: sp.color.clone().multiplyScalar(2.2), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    wave.position.set(sp.sh.x, sp.sh.y + 0.4, sp.sh.z);
    wave.frustumCulled = false;
    S.group.add(wave);
    S.waves.push({ mesh: wave, t: 0 });
  };
  S.chime = (pos) => {
    let n = 0;
    S.motes.forEach((m) => {
      if (m.found) return;
      const d = Math.hypot(m.mesh.position.x - pos.x, m.mesh.position.z - pos.z);
      if (d < 120) {
        m.revealed = 7;
        n++;
      }
    });
    return n;
  };
  S.nearestMote = (pos, regionIndex) => {
    let best = null;
    let bd = Infinity;
    S.motes.forEach((m) => {
      if (m.found || (regionIndex !== undefined && m.i !== regionIndex)) return;
      const d = Math.hypot(m.mesh.position.x - pos.x, m.mesh.position.z - pos.z);
      if (d < bd) {
        bd = d;
        best = m;
      }
    });
    return best ? { m: best, d: bd } : null;
  };
  /* The trail stays with one mote until you find it. It only moves on when another is close enough to glow, or far closer. */
  const GLOW = 30;
  S.goalMote = (pos, regionIndex) => {
    const near = S.nearestMote(pos, regionIndex);
    const kept = S.goal;
    if (!near || near.d < GLOW || !kept || kept.found || kept.i !== regionIndex) return near && near.m;
    const d = Math.hypot(kept.mesh.position.x - pos.x, kept.mesh.position.z - pos.z);
    return d < near.d * 2 + GLOW ? kept : near.m;
  };
  S.allAwake = () => S.list.every((s) => s.state === 'awake');

  /* ---------- per frame ---------- */
  const tmp = new V();
  const RING_GREY = new THREE.Color(0.4, 0.4, 0.45);
  const dummy = new THREE.Object3D();
  S.update = (dt, playerPos) => {
    const t = CH.G.uTime.value;
    const pulse = CH.G.uPulse.value;
    S.list.forEach((sp) => {
      sp.t += dt;
      const u = sp.core.material.uniforms;
      const bu = sp.beam.material.uniforms;
      sp.core.rotation.set(sp.t * 0.15, sp.t * 0.3, 0);
      sp.core.position.y = sp.sh.y + 11 + Math.sin(sp.t * 0.8) * 0.8;
      if (sp.state === 'asleep') {
        u.uColor.value.copy(greyOf(sp.color)).multiplyScalar(0.8);
        u.uGlow.value = 0.9;
        bu.uColor.value.set(0.45, 0.45, 0.5);
        bu.uOpacity.value = 0.12;
      } else if (sp.state === 'stirring') {
        u.uColor.value.copy(greyOf(sp.color)).lerp(sp.color, 0.55 + 0.25 * Math.sin(t * 3));
        u.uGlow.value = 1.8 + pulse;
        bu.uColor.value.copy(sp.color);
        bu.uOpacity.value = 0.28 + 0.08 * Math.sin(t * 2);
      } else {
        u.uColor.value.copy(sp.color);
        u.uGlow.value = 2.6 + pulse * 0.6;
        u.uFres.value = 1.1;
        bu.uColor.value.copy(sp.color);
        bu.uOpacity.value = 0.42;
        if (sp.waking !== undefined && sp.waking < 1) {
          sp.waking = Math.min(1, sp.waking + dt / 3.5);
          CH.World.restoreU[sp.i].value = Math.max(CH.World.restoreU[sp.i].value, U.lerp(0.14, 1, U.easeInOut(sp.waking)));
        } else CH.World.restoreU[sp.i].value = 1;
        sp.segs.visible = true;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + sp.t * 0.6;
          dummy.position.set(sp.sh.x + Math.cos(a) * 9, sp.core.position.y + Math.sin(a * 2 + sp.t) * 1.5, sp.sh.z + Math.sin(a) * 9);
          dummy.lookAt(sp.core.position);
          dummy.updateMatrix();
          sp.segs.setMatrixAt(k, dummy.matrix);
        }
        sp.segs.instanceMatrix.needsUpdate = true;
      }
    });
    S.waves = S.waves.filter((w) => {
      w.t += dt / 3.5;
      const s = 10 + U.easeOut(Math.min(1, w.t)) * 420;
      w.mesh.scale.setScalar(s);
      w.mesh.material.opacity = Math.max(0, 1 - w.t);
      if (w.t >= 1) {
        S.group.remove(w.mesh);
        w.mesh.geometry.dispose();
        w.mesh.material.dispose();
        return false;
      }
      return true;
    });
    S.motes.forEach((m, idx) => {
      if (m.found) {
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        S.moteMesh.setMatrixAt(idx, dummy.matrix);
        return;
      }
      m.mesh.rotation.y += dt * 1.5;
      m.mesh.rotation.x += dt * 0.7;
      m.mesh.position.y = m.base + Math.sin(t * 1.6 + m.k) * 0.4;
      dummy.position.copy(m.mesh.position);
      dummy.rotation.set(m.mesh.rotation.x, m.mesh.rotation.y, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      S.moteMesh.setMatrixAt(idx, dummy.matrix);
      const near = Math.hypot(m.mesh.position.x - playerPos.x, m.mesh.position.z - playerPos.z) < GLOW;
      m.revealed = Math.max(0, m.revealed - dt);
      /* the mote the trail points to can always be seen */
      const show = m.revealed > 0 || near || m === S.goal;
      m.column.visible = show;
      if (show) m.column.material.uniforms.uOpacity.value = Math.min(0.55, m.revealed > 0 ? m.revealed * 0.25 : 0.25);
    });
    S.moteMesh.instanceMatrix.needsUpdate = true;
    dummy.scale.setScalar(1);
    /* the Prism lights a ring for every awake region */
    const P = S.prism;
    if (P) {
      P.crystal.rotation.y = t * 0.2;
      P.crystal.position.y = 18 + Math.sin(t * 0.7) * 0.6;
      let awake = 0;
      P.rings.forEach((r, i) => {
        const on = S.list[i].state === 'awake';
        if (on) awake++;
        /* a Color, not the shared Vector3 (copying a Vector3 into a Color gave NaN, which the bloom spread into black blocks) */
        r.material.uniforms.uColor.value.copy(on ? r.userData.color : RING_GREY);
        r.material.uniforms.uGlow.value = on ? 2.6 : 0.8;
        r.rotation.z = t * (0.1 + i * 0.01) * (i % 2 ? 1 : -1);
      });
      const all = awake === 12;
      P.beam.material.uniforms.uOpacity.value = all ? 0.5 + 0.1 * Math.sin(t * 2) : 0;
      if (all) P.crystal.material.uniforms.uColor.value.setHSL((t * 0.05) % 1, 0.6, 0.75);
    }
  };
})();
