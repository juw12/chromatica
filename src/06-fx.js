/* Chromatica effects: particles, homing beams, shockwave rings, ambient weather, screen effects. */
(() => {
  'use strict';
  const CH = window.CH;
  const U = CH.U;
  const G = CH.G;
  const V = THREE.Vector3;
  const FX = (CH.FX = { count: 0, shakeAmt: 0, flashAmt: 0, hurtAmt: 0, caAmt: 0, beams: [], rings: [], bolts: [] });
  const MAX = 5000;

  FX.init = () => {
    const geo = new THREE.BufferGeometry();
    FX.pos = new Float32Array(MAX * 3);
    FX.col = new Float32Array(MAX * 3);
    FX.size = new Float32Array(MAX);
    FX.alpha = new Float32Array(MAX);
    FX.vel = new Float32Array(MAX * 3);
    FX.life = new Float32Array(MAX);
    FX.maxLife = new Float32Array(MAX);
    FX.size0 = new Float32Array(MAX);
    FX.drag = new Float32Array(MAX);
    FX.grav = new Float32Array(MAX);
    geo.setAttribute('position', new THREE.BufferAttribute(FX.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aColor', new THREE.BufferAttribute(FX.col, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aSize', new THREE.BufferAttribute(FX.size, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(FX.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setDrawRange(0, 0);
    FX.mat = CH.Mat.points(0);
    FX.points = new THREE.Points(geo, FX.mat);
    FX.points.frustumCulled = false;
    FX.points.renderOrder = 5;
    CH.R.scene.add(FX.points);

    /* shockwave rings */
    const ringGeo = new THREE.RingGeometry(0.86, 1, 64);
    for (let i = 0; i < 28; i++) {
      const mat = new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color() }, uOpacity: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform vec3 uColor; uniform float uOpacity; void main(){ gl_FragColor = vec4(uColor * uOpacity, 1.0); }',
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      });
      const m = new THREE.Mesh(ringGeo, mat);
      m.visible = false;
      m.frustumCulled = false;
      CH.R.scene.add(m);
      FX.rings.push({ m, life: 0, max: 1, s0: 1, s1: 5 });
    }
    FX.budget = () => Math.floor(MAX * CH.R.cfg().particles);
  };

  FX.clear = () => {
    FX.count = 0;
    FX.beams.length = 0;
    FX.rings.forEach((r) => {
      r.life = 0;
      r.m.visible = false;
    });
    FX.bolts.forEach((b) => {
      CH.R.scene.remove(b.line);
      b.line.geometry.dispose();
      b.line.material.dispose();
    });
    FX.bolts.length = 0;
    if (FX.aurora) {
      CH.R.scene.remove(FX.aurora);
      FX.aurora = null;
    }
    if (FX.nebula) {
      CH.R.scene.remove(FX.nebula);
      FX.nebula = null;
    }
    FX.shakeAmt = FX.flashAmt = FX.hurtAmt = FX.caAmt = 0;
  };

  FX.emit = (x, y, z, vx, vy, vz, color, size, life, drag, grav) => {
    if (FX.count >= FX.budget()) return;
    const i = FX.count++;
    const i3 = i * 3;
    FX.pos[i3] = x;
    FX.pos[i3 + 1] = y;
    FX.pos[i3 + 2] = z;
    FX.vel[i3] = vx;
    FX.vel[i3 + 1] = vy;
    FX.vel[i3 + 2] = vz;
    FX.col[i3] = color.r;
    FX.col[i3 + 1] = color.g;
    FX.col[i3 + 2] = color.b;
    FX.size0[i] = size;
    FX.size[i] = size;
    FX.life[i] = life;
    FX.maxLife[i] = life;
    FX.drag[i] = drag || 0;
    FX.grav[i] = grav || 0;
    FX.alpha[i] = 1;
  };

  /* A spherical burst; inherit is a world velocity added to every particle (the camera's drift). */
  FX.burst = (p, color, n, speed, size, life, inherit, white) => {
    const c2 = new THREE.Color(1, 1, 1);
    for (let k = 0; k < n; k++) {
      const u = Math.random() * 2 - 1;
      const th = Math.random() * Math.PI * 2;
      const rr = Math.sqrt(1 - u * u);
      const sp = speed * (0.35 + Math.random() * 0.65);
      const c = white && k % 4 === 0 ? c2 : color;
      FX.emit(p.x, p.y, p.z, rr * Math.cos(th) * sp + (inherit ? inherit.x : 0), u * sp + (inherit ? inherit.y : 0), rr * Math.sin(th) * sp + (inherit ? inherit.z : 0),
        c, size * (0.6 + Math.random() * 0.8), life * (0.6 + Math.random() * 0.6), 2.2, 0);
    }
  };

  FX.ring = (p, color, s0, s1, life, alpha) => {
    const r = FX.rings.find((x) => x.life <= 0) || FX.rings[0];
    r.life = r.max = life || 0.5;
    r.s0 = s0;
    r.s1 = s1;
    r.alpha = alpha === undefined ? 1.6 : alpha;
    r.m.position.copy(p);
    r.m.material.uniforms.uColor.value.copy(color);
    r.m.visible = true;
  };

  FX.shake = (a) => {
    if (CH.Save.settings.reduceMotion) return;
    FX.shakeAmt = Math.min(1.6, FX.shakeAmt + a);
  };
  FX.flash = (a) => {
    FX.flashAmt = Math.max(FX.flashAmt, a * (CH.Save.settings.reduceFlash ? 0.25 : 1));
  };
  FX.hurt = () => {
    FX.hurtAmt = 1;
    FX.caAmt = 0.02;
  };
  FX.aberrate = (a) => {
    FX.caAmt = Math.max(FX.caAmt, a);
  };

  /* ---------- beams: from the player to a target, arriving exactly on a grid time ---------- */
  FX.beam = (o) => {
    FX.beams.push(Object.assign({ done: false, lastW: null }, o));
  };
  const bz = new V();
  const prevW = new V();
  const headW = new V();
  function updateBeams(now, camS) {
    for (let i = FX.beams.length - 1; i >= 0; i--) {
      const b = FX.beams[i];
      const span = Math.max(0.05, b.t1 - b.t0);
      const u = U.clamp((now - b.t0) / span, 0, 1);
      const tp = b.target.alive || b.target.boss ? b.target.local : b.lastTarget || b.target.local;
      b.lastTarget = b.lastTarget || new V();
      b.lastTarget.copy(tp);
      const e = 1 - Math.pow(1 - u, 1.6);
      const a = b.from;
      const c = b.ctrl;
      const omt = 1 - e;
      bz.set(omt * omt * a.x + 2 * omt * e * c.x + e * e * tp.x, omt * omt * a.y + 2 * omt * e * c.y + e * e * tp.y, omt * omt * a.z + 2 * omt * e * c.z + e * e * tp.z);
      CH.Rail.toWorld(camS, bz.x, bz.y, bz.z, headW);
      if (b.lastW) {
        prevW.copy(b.lastW);
        for (let k = 0; k < 4; k++) {
          const f = k / 4;
          FX.emit(U.lerp(prevW.x, headW.x, f), U.lerp(prevW.y, headW.y, f), U.lerp(prevW.z, headW.z, f), 0, 0, 0, b.color, 0.55, 0.22, 0, 0);
        }
      } else b.lastW = new V();
      FX.emit(headW.x, headW.y, headW.z, 0, 0, 0, FX.white, 1.4, 0.06, 0, 0);
      b.lastW.copy(headW);
      if (u >= 1) {
        FX.beams.splice(i, 1);
        if (b.onArrive) b.onArrive(b);
      }
    }
  }

  /* ---------- ambient weather per realm ---------- */
  const tmpW = new V();
  const F = CH.Rail.newFrame();
  let ambAcc = 0;
  let lastBoltBar = -1;
  function updateAmbient(dt, camS, cam) {
    const w = CH.World;
    const a = w.ambient;
    if (!a || !w.realm) return;
    const ca = CH.col(a.colors[0]);
    const cb = CH.col(a.colors[1]);
    if (a.kind === 'embers' || a.kind === 'bubbles') {
      ambAcc += dt * a.rate * CH.R.cfg().particles;
      while (ambAcc > 1) {
        ambAcc -= 1;
        const s = camS + 30 + Math.random() * 220;
        CH.Rail.frame(s, F);
        tmpW.copy(F.p).addScaledVector(F.r, (Math.random() - 0.5) * 180);
        tmpW.y = CH.World.GROUND_Y + Math.random() * 12;
        const up = a.kind === 'embers' ? 8 + Math.random() * 10 : 4 + Math.random() * 5;
        FX.emit(tmpW.x, tmpW.y, tmpW.z, (Math.random() - 0.5) * 2, up, (Math.random() - 0.5) * 2, Math.random() < 0.5 ? ca : cb, a.kind === 'embers' ? 0.55 : 0.7, 3.5 + Math.random() * 2, 0.05, a.kind === 'embers' ? -1.2 : -0.5);
      }
    } else if (a.kind === 'lightning') {
      const bar = Math.floor(CH.Audio.bar());
      if (bar !== lastBoltBar && bar % 2 === 1) {
        lastBoltBar = bar;
        const s = camS + 140 + Math.random() * 160;
        CH.Rail.frame(s, F);
        const base = new V().copy(F.p).addScaledVector(F.r, (Math.random() < 0.5 ? -1 : 1) * (30 + Math.random() * 90));
        const pts = [];
        let x = base.x;
        let z = base.z;
        for (let k = 0; k <= 14; k++) {
          const y = 130 - (k / 14) * (130 - CH.World.GROUND_Y);
          pts.push(new V(x, y, z));
          x += (Math.random() - 0.5) * 14;
          z += (Math.random() - 0.5) * 8;
        }
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: ca.clone().multiplyScalar(4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        line.frustumCulled = false;
        CH.R.scene.add(line);
        FX.bolts.push({ line, life: 0.22 });
        G.uFlashSky.value = CH.Save.settings.reduceFlash ? 0.05 : 0.35;
      }
    } else if (a.kind === 'aurora' && !FX.aurora) {
      const mat = new THREE.ShaderMaterial({
        uniforms: { uTime: G.uTime, uA: { value: ca }, uB: { value: cb }, uRestore: G.uRestore },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float uTime; uniform vec3 uA; uniform vec3 uB; uniform float uRestore; varying vec2 vUv;
          void main(){ float w = sin(vUv.x * 9.0 + uTime * 0.25) * 0.6 + sin(vUv.x * 23.0 - uTime * 0.4) * 0.4;
            float y = vUv.y + w * 0.08;
            float band = smoothstep(0.05, 0.3, y) * smoothstep(1.0, 0.5, y);
            float streak = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(vUv.x * 140.0 + w * 5.0), 2.0);
            float edge = smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x);
            vec3 c = mix(uB, uA, smoothstep(0.1, 0.8, y)) * band * streak * edge;
            float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, uRestore);
            gl_FragColor = vec4(c * 0.42, 1.0); }`,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      });
      FX.aurora = new THREE.Mesh(new THREE.PlaneGeometry(1600, 340, 1, 1), mat);
      FX.aurora.frustumCulled = false;
      FX.aurora.renderOrder = -8;
      CH.R.scene.add(FX.aurora);
    } else if (a.kind === 'nebula' && !FX.nebula) {
      const n = 40;
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(n * 3);
      const col = new Float32Array(n * 3);
      const size = new Float32Array(n);
      const alpha = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const th = (i / n) * Math.PI * 2 + Math.random();
        pos.set([Math.cos(th) * 700, 60 + Math.random() * 300, Math.sin(th) * 700], i * 3);
        const c = Math.random() < 0.5 ? ca : cb;
        col.set([c.r, c.g, c.b], i * 3);
        size[i] = 260 + Math.random() * 420;
        alpha[i] = 0.05 + Math.random() * 0.08;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
      geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
      geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
      const mat = CH.Mat.points(1);
      mat.uniforms.uScale.value = 1;
      mat.vertexShader = mat.vertexShader.replace('aSize * uScale / max(0.5, -mv.z)', 'aSize * uScale');
      FX.nebula = new THREE.Points(geo, mat);
      FX.nebula.frustumCulled = false;
      FX.nebula.renderOrder = -8;
      CH.R.scene.add(FX.nebula);
    }
    if (FX.aurora) {
      CH.Rail.frame(camS + 700, F);
      FX.aurora.position.copy(F.p).add(new V(0, 230, 0));
      FX.aurora.lookAt(cam.position.x, FX.aurora.position.y, cam.position.z);
    }
    if (FX.nebula) FX.nebula.position.copy(cam.position);
  }

  FX.white = new THREE.Color(1.6, 1.6, 1.6);

  FX.update = (dt, now, camS, cam) => {
    /* particles */
    let n = FX.count;
    for (let i = 0; i < n; i++) {
      FX.life[i] -= dt;
      if (FX.life[i] <= 0) {
        n--;
        if (i !== n) {
          const a = i * 3;
          const b = n * 3;
          for (let k = 0; k < 3; k++) {
            FX.pos[a + k] = FX.pos[b + k];
            FX.vel[a + k] = FX.vel[b + k];
            FX.col[a + k] = FX.col[b + k];
          }
          FX.life[i] = FX.life[n];
          FX.maxLife[i] = FX.maxLife[n];
          FX.size0[i] = FX.size0[n];
          FX.drag[i] = FX.drag[n];
          FX.grav[i] = FX.grav[n];
          i--;
        }
        continue;
      }
      const i3 = i * 3;
      const dr = Math.max(0, 1 - FX.drag[i] * dt);
      FX.vel[i3] *= dr;
      FX.vel[i3 + 1] = FX.vel[i3 + 1] * dr - FX.grav[i] * dt;
      FX.vel[i3 + 2] *= dr;
      FX.pos[i3] += FX.vel[i3] * dt;
      FX.pos[i3 + 1] += FX.vel[i3 + 1] * dt;
      FX.pos[i3 + 2] += FX.vel[i3 + 2] * dt;
      const k = FX.life[i] / FX.maxLife[i];
      FX.alpha[i] = k < 0.3 ? k / 0.3 : 1;
      FX.size[i] = FX.size0[i] * (0.35 + 0.65 * k);
    }
    FX.count = n;
    const g = FX.points.geometry;
    g.setDrawRange(0, n);
    g.attributes.position.needsUpdate = true;
    g.attributes.aColor.needsUpdate = true;
    g.attributes.aSize.needsUpdate = true;
    g.attributes.aAlpha.needsUpdate = true;
    FX.mat.uniforms.uScale.value = CH.Mat.pointScale || 300;

    updateBeams(now, camS);

    FX.rings.forEach((r) => {
      if (r.life <= 0) return;
      r.life -= dt;
      const k = 1 - Math.max(0, r.life) / r.max;
      r.m.scale.setScalar(U.lerp(r.s0, r.s1, U.easeOut(k)));
      r.m.quaternion.copy(cam.quaternion);
      r.m.material.uniforms.uOpacity.value = (1 - k) * (1 - k) * r.alpha;
      if (r.life <= 0) r.m.visible = false;
    });
    for (let i = FX.bolts.length - 1; i >= 0; i--) {
      const b = FX.bolts[i];
      b.life -= dt;
      b.line.material.opacity = Math.max(0, b.life / 0.22);
      if (b.life <= 0) {
        CH.R.scene.remove(b.line);
        b.line.geometry.dispose();
        b.line.material.dispose();
        FX.bolts.splice(i, 1);
      }
    }
    updateAmbient(dt, camS, cam);
    G.uFlashSky.value = Math.max(0, G.uFlashSky.value - dt * 2.5);

    /* screen effects decay */
    const c = CH.R.post.comp.uniforms;
    FX.flashAmt = Math.max(0, FX.flashAmt - dt * 2.2);
    FX.hurtAmt = Math.max(0, FX.hurtAmt - dt * 1.4);
    FX.caAmt = Math.max(0.0015, FX.caAmt - dt * 0.05);
    FX.shakeAmt = Math.max(0, FX.shakeAmt - dt * 3);
    c.uFlash.value = FX.flashAmt * 0.6;
    c.uHurt.value = FX.hurtAmt * 0.6;
    c.uCA.value = FX.caAmt;
  };
})();
