/* Chromatica world: the rail, sky, ground and the set pieces of each realm, plus the Wheel hub. */
(() => {
  'use strict';
  const CH = window.CH;
  const U = CH.U;
  const G = CH.G;
  const V = THREE.Vector3;
  const UP = new V(0, 1, 0);
  const GROUND_Y = -30;

  /* ---------- the rail: a smooth analytic path, so any distance has a position and a frame ---------- */
  const Rail = (CH.Rail = { a1: 40, f1: 0.002, p1: 0, a2: 14, f2: 0.006, p2: 0, h: 6, f3: 0.004, p3: 0 });
  Rail.set = (seedStr) => {
    const r = U.rng(U.hash(seedStr + ':rail'));
    Object.assign(Rail, {
      a1: 26 + r() * 34, f1: 0.0016 + r() * 0.0014, p1: r() * 6.28,
      a2: 6 + r() * 12, f2: 0.005 + r() * 0.004, p2: r() * 6.28,
      h: 4 + r() * 6, f3: 0.0025 + r() * 0.003, p3: r() * 6.28,
    });
  };
  Rail.pos = (s, out) =>
    out.set(Rail.a1 * Math.sin(Rail.f1 * s + Rail.p1) + Rail.a2 * Math.sin(Rail.f2 * s + Rail.p2), Rail.h * Math.sin(Rail.f3 * s + Rail.p3), s);
  Rail.frame = (s, F) => {
    Rail.pos(s, F.p);
    F.t.set(
      Rail.a1 * Rail.f1 * Math.cos(Rail.f1 * s + Rail.p1) + Rail.a2 * Rail.f2 * Math.cos(Rail.f2 * s + Rail.p2),
      Rail.h * Rail.f3 * Math.cos(Rail.f3 * s + Rail.p3),
      1
    ).normalize();
    F.r.crossVectors(F.t, UP).normalize();
    F.u.crossVectors(F.r, F.t).normalize();
    return F;
  };
  Rail.newFrame = () => ({ p: new V(), t: new V(), r: new V(), u: new V() });
  const F0 = Rail.newFrame();
  /* rail-local (x right, y up, z ahead of the camera) to world */
  Rail.toWorld = (camS, x, y, z, out) => {
    Rail.frame(camS + z, F0);
    return out.copy(F0.p).addScaledVector(F0.r, x).addScaledVector(F0.u, y);
  };

  /* ---------- helpers ---------- */
  const M = CH.Mat;
  M.merge = (parts) => {
    let n = 0;
    parts.forEach((g) => (n += g.attributes.position.count));
    const pos = new Float32Array(n * 3);
    const nor = new Float32Array(n * 3);
    let o = 0;
    parts.forEach((g) => {
      pos.set(g.attributes.position.array, o * 3);
      nor.set(g.attributes.normal.array, o * 3);
      o += g.attributes.position.count;
    });
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    return out;
  };
  const part = (geo, px, py, pz, rx, ry, rz, sx, sy, sz) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const m = new THREE.Matrix4().compose(new V(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V(sx, sy || sx, sz || sx));
    g.applyMatrix4(m);
    return g;
  };
  CH.Geo = {
    part,
    flower() {
      const parts = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        parts.push(part(new THREE.ConeGeometry(0.42, 1.5, 4), Math.cos(a) * 0.85, 0.15, Math.sin(a) * 0.85, 0, -a, Math.PI / 2 - 0.35, 1, 1, 0.5));
      }
      parts.push(part(new THREE.IcosahedronGeometry(0.42, 0), 0, 0.2, 0, 0, 0, 0, 1));
      parts.push(part(new THREE.CylinderGeometry(0.05, 0.08, 6, 4, 1, true), 0, -3, 0, 0, 0, 0, 1));
      return M.merge(parts);
    },
    island() {
      return M.merge([part(new THREE.CylinderGeometry(1, 0.85, 0.35, 7), 0, 0, 0, 0, 0, 0, 1), part(new THREE.ConeGeometry(0.85, 1.6, 7), 0, -0.98, 0, Math.PI, 0, 0, 1)]);
    },
    arch() {
      return M.merge([
        part(new THREE.BoxGeometry(1, 1, 1), -1, 0.5, 0, 0, 0, 0, 0.18, 1, 0.18),
        part(new THREE.BoxGeometry(1, 1, 1), 1, 0.5, 0, 0, 0, 0, 0.18, 1, 0.18),
        part(new THREE.BoxGeometry(1, 1, 1), 0, 1.06, 0, 0, 0, 0, 2.4, 0.14, 0.24),
      ]);
    },
  };

  /* ---------- scatter: instanced set pieces recycled ahead of the camera ---------- */
  const tmpM = new THREE.Matrix4();
  const tmpQ = new THREE.Quaternion();
  const tmpE = new THREE.Euler();
  const tmpP = new V();
  const tmpS = new V();
  const tmpA = new V();
  const F1 = Rail.newFrame();
  function scatter(world, o) {
    const geo = M.bary(o.geo, o.hideLongest);
    const mesh = new THREE.InstancedMesh(geo, o.mat, o.count);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const r = U.rng(U.hash(world.seed + ':' + o.name));
    const items = [];
    const colA = CH.col(o.colors ? o.colors[0] : '#ffffff');
    const colB = CH.col(o.colors ? o.colors[1] : '#ffffff');
    const c = new THREE.Color();
    for (let i = 0; i < o.count; i++) {
      const it = { s: -60 + (i / o.count) * o.span + r() * (o.span / o.count), x: 0, y: 0, sx: 1, sy: 1, sz: 1, rx: 0, ry: 0, rz: 0, align: !!o.align };
      o.place(r, it, i);
      items.push(it);
      c.copy(colA).lerp(colB, it.mix === undefined ? r() : it.mix);
      mesh.setColorAt(i, c);
    }
    const write = (i) => {
      const it = items[i];
      Rail.frame(it.s, F1);
      tmpP.copy(F1.p).addScaledVector(F1.r, it.x);
      tmpP.y = it.absY ? it.y : tmpP.y + it.y;
      if (it.align) {
        tmpM.makeBasis(tmpA.copy(F1.r).negate(), F1.u, F1.t);
        tmpQ.setFromRotationMatrix(tmpM);
        tmpE.set(it.rx, it.ry, it.rz);
        tmpQ.multiply(new THREE.Quaternion().setFromEuler(tmpE));
      } else {
        tmpE.set(it.rx, it.ry, it.rz);
        tmpQ.setFromEuler(tmpE);
      }
      tmpS.set(it.sx, it.sy, it.sz);
      tmpM.compose(tmpP, tmpQ, tmpS);
      mesh.setMatrixAt(i, tmpM);
    };
    items.forEach((_, i) => write(i));
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    world.group.add(mesh);
    const layer = {
      mesh,
      update(camS) {
        let dirty = false;
        for (let i = 0; i < items.length; i++) {
          if (items[i].s < camS - (o.behind || 50)) {
            items[i].s += o.span;
            o.place(r, items[i], i);
            write(i);
            dirty = true;
          }
        }
        if (dirty) mesh.instanceMatrix.needsUpdate = true;
      },
    };
    world.layers.push(layer);
    return layer;
  }

  /* ---------- sky, ground, stars, dust ---------- */
  const SKY_VERT = 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }';
  const SKY_FRAG = `uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uBot; uniform vec3 uSun; uniform vec3 uSunCol; uniform float uSunSize; uniform float uMoon;
    uniform float uRestore; uniform float uFlashSky; varying vec3 vDir;
    void main(){ vec3 d = normalize(vDir); float y = d.y;
      vec3 c = mix(uHor, uTop, smoothstep(0.0, 0.6, y)); c = mix(c, uBot, smoothstep(0.02, -0.3, y));
      float sd = max(dot(d, uSun), 0.0);
      float disc = uSunSize > 0.0 ? smoothstep(1.0 - uSunSize, 1.0 - uSunSize * 0.82, sd) : 0.0;
      c += uSunCol * (disc * (uMoon > 0.5 ? 1.1 : 1.5) + pow(sd, 40.0) * 0.3 + pow(sd, 6.0) * 0.05);
      if (uMoon > 0.5) { vec3 sh = normalize(uSun + vec3(0.03, 0.02, 0.0)); float cut = smoothstep(1.0 - uSunSize * 0.9, 1.0 - uSunSize * 0.7, max(dot(d, sh), 0.0)); c -= uSunCol * cut * disc * 0.9; }
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, uRestore);
      c += uFlashSky * vec3(0.55, 0.5, 0.8);
      gl_FragColor = vec4(max(c, vec3(0.0)), 1.0); }`;
  const GROUND_VERT = `uniform float uTime; uniform float uStyle; uniform float uPulse; uniform vec3 uRail1; uniform vec3 uRail2; varying vec3 vW; varying float vDepth; varying float vH;
    float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vn(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hsh(i), hsh(i + vec2(1.0, 0.0)), f.x), mix(hsh(i + vec2(0.0, 1.0)), hsh(i + vec2(1.0, 1.0)), f.x), f.y); }
    float height(vec2 p){
      if (uStyle < 0.5) return vn(p * 0.012) * 20.0 + vn(p * 0.04) * 4.0;
      if (uStyle < 1.5) return sin(p.x * 0.045 + uTime * 0.9) * 1.6 + sin(p.y * 0.03 + uTime * 1.2) * 2.2 + sin((p.x + p.y) * 0.08 + uTime * 1.7) * 0.6;
      if (uStyle < 2.5) return (1.0 - abs(vn(p * 0.02) * 2.0 - 1.0)) * 16.0 + vn(p * 0.08) * 2.0;
      if (uStyle < 3.5) return sin(p.x * 0.02) * cos(p.y * 0.017) * 7.0;
      return vn(p * 0.01) * 6.0; }
    void main(){ vec4 w = modelMatrix * vec4(position, 1.0);
      float rx = uRail1.x * sin(uRail1.y * w.z + uRail1.z) + uRail2.x * sin(uRail2.y * w.z + uRail2.z);
      float valley = smoothstep(18.0, 110.0, abs(w.x - rx));
      float raw = height(w.xz); float h = raw * mix(0.18, 1.0, valley) + valley * valley * 6.0; w.y += h; vH = raw; vW = w.xyz;
      vec4 mv = viewMatrix * w; vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`;
  const GROUND_FRAG = `uniform vec3 uMain; uniform vec3 uAcc; uniform vec3 uFogColor; uniform float uFogDensity; uniform float uRestore;
    uniform float uCell; uniform float uStyle; uniform float uPulse; uniform float uTime; varying vec3 vW; varying float vDepth; varying float vH;
    float grid(vec2 p){ vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p); return 1.0 - min(min(g.x, g.y), 1.0); }
    float hexgrid(vec2 p){ const vec2 s = vec2(1.0, 1.7320508); vec2 a = mod(p, s) - s * 0.5; vec2 b = mod(p - s * 0.5, s) - s * 0.5;
      vec2 h = dot(a, a) < dot(b, b) ? a : b; vec2 q = abs(h); float e = max(dot(q, vec2(0.5, 0.8660254)), q.x);
      float w = fwidth(p.x) * 1.5; return 1.0 - smoothstep(0.0, w, abs(e - 0.5)); }
    void main(){ vec2 p = vW.xz / uCell; float line;
      if (uStyle > 4.5) line = hexgrid(vW.xz / (uCell * 1.4)); else line = grid(p);
      float fade = exp(-vDepth * 0.0016);
      vec3 base = mix(vec3(0.006), uMain * 0.018, 0.6) + uMain * smoothstep(-2.0, 22.0, vH) * 0.04;
      vec3 col = base + uMain * line * (0.32 + uPulse * 0.4) * fade;
      if (uStyle > 1.5 && uStyle < 2.5) col += uAcc * smoothstep(15.2, 17.2, vH) * 0.75 * fade;
      if (uStyle > 0.5 && uStyle < 1.5) col += uAcc * smoothstep(3.0, 3.8, vH) * 0.12 * fade;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col = mix(vec3(l) * 0.9, col, uRestore);
      float fog = 1.0 - exp(-uFogDensity * uFogDensity * vDepth * vDepth);
      gl_FragColor = vec4(mix(col, uFogColor, fog), 1.0); }`;
  const GROUND_STYLE = { dunes: 0, ocean: 1, lava: 2, waves: 3, grid: 4, hex: 5 };

  const World = (CH.World = { group: null, layers: [], seed: 'hub', extras: [], timeAcc: 0 });

  World.clear = () => {
    if (World.group) {
      R().scene.remove(World.group);
      World.group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
    }
    World.group = new THREE.Group();
    World.layers = [];
    World.extras = [];
    R().scene.add(World.group);
  };
  const R = () => CH.R;

  function makeSky(c, sunDir, sunCol, sunSize, moon) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      uniforms: {
        uTop: { value: CH.col(c.top).multiplyScalar(0.8) }, uHor: { value: CH.col(c.hor).multiplyScalar(0.5) }, uBot: { value: CH.col(c.fog).multiplyScalar(0.5) },
        uSun: { value: sunDir.clone().normalize() }, uSunCol: { value: CH.col(sunCol).multiplyScalar(sunSize > 0 ? 1 : 0.35) }, uSunSize: { value: sunSize }, uMoon: { value: moon ? 1 : 0 },
        uRestore: G.uRestore, uFlashSky: G.uFlashSky,
      },
      side: THREE.BackSide,
      depthWrite: false,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 40, 20), mat);
    sky.frustumCulled = false;
    sky.renderOrder = -10;
    World.group.add(sky);
    World.sky = sky;
  }
  function makeGround(style, cell) {
    const geo = new THREE.PlaneGeometry(1500, 1500, 150, 150);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.ShaderMaterial({
      vertexShader: GROUND_VERT,
      fragmentShader: GROUND_FRAG,
      uniforms: {
        uTime: G.uTime, uPulse: G.uPulse, uMain: G.uMain, uAcc: G.uAcc, uFogColor: G.uFogColor, uFogDensity: G.uFogDensity, uRestore: G.uRestore,
        uCell: { value: cell || 12 }, uStyle: { value: GROUND_STYLE[style] || 0 },
        uRail1: { value: new THREE.Vector3(Rail.a1, Rail.f1, Rail.p1) }, uRail2: { value: new THREE.Vector3(Rail.a2, Rail.f2, Rail.p2) },
      },
    });
    mat.extensions = { derivatives: true };
    const g = new THREE.Mesh(geo, mat);
    g.frustumCulled = false;
    g.position.y = GROUND_Y;
    World.group.add(g);
    World.ground = g;
  }
  function makeStars(count, color) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const alpha = new Float32Array(count);
    const r = U.rng(U.hash(World.seed + ':stars'));
    const c = CH.col(color || '#dfe6ff');
    for (let i = 0; i < count; i++) {
      const u = r() * 2 - 1;
      const th = r() * Math.PI * 2;
      const y = 0.05 + Math.abs(u) * 0.95;
      const rr = Math.sqrt(1 - y * y);
      pos.set([Math.cos(th) * rr * 900, y * 900, Math.sin(th) * rr * 900], i * 3);
      col.set([c.r, c.g, c.b], i * 3);
      size[i] = 2 + r() * 3.5;
      alpha[i] = 0.35 + r() * 0.65;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
    const mat = M.points(0);
    mat.uniforms.uScale.value = 1;
    mat.vertexShader = mat.vertexShader.replace('aSize * uScale / max(0.5, -mv.z)', 'aSize * uScale');
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.renderOrder = -9;
    World.group.add(pts);
    World.stars = pts;
  }
  function makeDust(count, colors) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const alpha = new Float32Array(count);
    const r = U.rng(U.hash(World.seed + ':dust'));
    const a = CH.col(colors[0]);
    const b = CH.col(colors[1]);
    const c = new THREE.Color();
    const local = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      c.copy(a).lerp(b, r());
      col.set([c.r, c.g, c.b], i * 3);
      size[i] = 0.12 + r() * 0.3;
      alpha[i] = 0.3 + r() * 0.7;
      local.set([(r() - 0.5) * 120, (r() - 0.5) * 70, r() * 260], i * 3);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
    const mat = M.points(1);
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    World.group.add(pts);
    World.dust = { pts, local, r };
  }

  /* ---------- realm motifs ---------- */
  const edgeW = (color, o) => M.edge(Object.assign({ color, restore: true, glow: 2.2, fres: 0.35, width: 2.2 }, o || {}));
  const MOTIFS = {
    pillars(w, c) {
      scatter(w, { name: 'pillars', geo: new THREE.BoxGeometry(1, 1, 1), hideLongest: true, mat: edgeW('#ffffff', { pulse: 0 }), count: 90, span: 1600, colors: [c.main, c.acc],
        place(r, it) { const side = r() < 0.5 ? -1 : 1; it.x = side * (26 + r() * 170); const h = 30 + r() * 150; it.sy = h; it.sx = it.sz = 1.2 + r() * 2.5; it.y = GROUND_Y + h / 2; it.absY = true; it.ry = r() * 3; } });
      scatter(w, { name: 'gates', geo: new THREE.TorusGeometry(15, 0.16, 4, 48), mat: edgeW('#ffffff', { pulse: 0.05, glow: 2.6 }), count: 9, span: 1620, colors: [c.main, c.main], align: true,
        place(r, it) { it.x = 0; it.y = 0; } });
    },
    hex(w, c) {
      scatter(w, { name: 'hexcols', geo: new THREE.CylinderGeometry(1, 1, 1, 6), hideLongest: true, mat: edgeW('#ffffff'), count: 150, span: 1500, colors: [c.main, c.acc],
        place(r, it) { const side = r() < 0.5 ? -1 : 1; it.x = side * (22 + Math.floor(r() * 14) * 12); const h = 6 + Math.pow(r(), 2) * 70; it.sy = h; it.sx = it.sz = 6.5; it.y = GROUND_Y + h / 2 - 4; it.absY = true; } });
      scatter(w, { name: 'hexrings', geo: new THREE.TorusGeometry(13, 0.2, 4, 6), mat: edgeW('#ffffff', { glow: 2.8, pulse: 0.06 }), count: 10, span: 1500, colors: [c.main, c.acc], align: true,
        place(r, it) { it.x = 0; it.y = 0; it.rz = Math.PI / 6; } });
    },
    embers(w, c) {
      scatter(w, { name: 'spires', geo: new THREE.ConeGeometry(1, 1, 5), mat: edgeW('#ffffff', { glow: 2 }), count: 110, span: 1500, colors: [c.main, c.acc],
        place(r, it) { const side = r() < 0.5 ? -1 : 1; it.x = side * (24 + r() * 160); const h = 20 + r() * 90; it.sy = h; it.sx = it.sz = 4 + r() * 8; it.y = GROUND_Y + h / 2 + 6; it.absY = true; it.rz = (r() - 0.5) * 0.3; it.ry = r() * 3; } });
      w.ambient = { kind: 'embers', rate: 40, colors: [c.main, c.acc] };
    },
    petals(w, c) {
      scatter(w, { name: 'arches', geo: new THREE.TorusGeometry(1, 0.012, 4, 64, Math.PI), mat: edgeW('#ffffff', { glow: 2.6 }), count: 14, span: 1540, colors: [c.main, c.acc], align: true,
        place(r, it) { it.x = 0; it.y = -6; const s = 30 + r() * 26; it.sx = it.sy = it.sz = s; it.rz = (r() - 0.5) * 0.9; } });
      scatter(w, { name: 'petals', geo: new THREE.IcosahedronGeometry(1, 0), mat: edgeW('#ffffff', { glow: 1.6, fres: 0.6 }), count: 70, span: 1400, colors: [c.main, c.acc],
        place(r, it) { const side = r() < 0.5 ? -1 : 1; it.x = side * (20 + r() * 90); it.y = -10 + r() * 50; it.sx = 3 + r() * 6; it.sy = 0.35; it.sz = it.sx * 1.6; it.rx = r() * 3; it.ry = r() * 3; it.rz = r() * 3; } });
    },
    flowers(w, c) {
      scatter(w, { name: 'flowers', geo: CH.Geo.flower(), mat: edgeW('#ffffff', { glow: 2.1, pulse: 0.08 }), count: 90, span: 1500, colors: [c.main, c.acc],
        place(r, it) { const side = r() < 0.5 ? -1 : 1; it.x = side * (22 + r() * 140); const s = 4 + r() * 9; it.sx = it.sy = it.sz = s; it.y = GROUND_Y + 6 * s + r() * 4; it.absY = true; it.ry = r() * 6; it.rx = (r() - 0.5) * 0.5; } });
    },
    storm(w, c) {
      scatter(w, { name: 'shards', geo: new THREE.OctahedronGeometry(1, 0), mat: edgeW('#ffffff', { glow: 2.2 }), count: 80, span: 1500, colors: [c.main, c.acc],
        place(r, it) { const side = r() < 0.5 ? -1 : 1; it.x = side * (32 + r() * 160); const h = 18 + r() * 70; it.sy = h; it.sx = it.sz = 3 + r() * 4; it.y = GROUND_Y + h * 0.4; it.absY = true; it.rz = side * Math.abs((r() - 0.5) * 0.6); } });
      scatter(w, { name: 'clouds', geo: new THREE.IcosahedronGeometry(1, 1), mat: edgeW('#ffffff', { glow: 0.5, fres: 0.9, opacity: 0.5, additive: true }), count: 40, span: 1500, colors: [c.main, c.top],
        place(r, it) { it.x = (r() - 0.5) * 400; it.y = 60 + r() * 60; it.sx = 30 + r() * 50; it.sy = 6 + r() * 8; it.sz = it.sx; } });
      w.ambient = { kind: 'lightning', colors: [c.acc, c.main] };
    },
    rings(w, c) {
      scatter(w, { name: 'halos', geo: new THREE.TorusGeometry(1, 0.008, 4, 96), mat: edgeW('#ffffff', { glow: 2.2 }), count: 12, span: 1600, colors: [c.main, c.acc], align: true,
        place(r, it) { const s = 46 + r() * 60; it.sx = it.sy = it.sz = s; it.x = 0; it.y = 4; it.rx = (r() - 0.5) * 0.5; it.ry = (r() - 0.5) * 0.5; } });
      scatter(w, { name: 'cubes', geo: new THREE.BoxGeometry(1, 1, 1), hideLongest: true, mat: edgeW('#ffffff', { glow: 2 }), count: 80, span: 1400, colors: [c.main, c.acc],
        place(r, it) { const side = r() < 0.5 ? -1 : 1; it.x = side * (18 + r() * 120); it.y = -14 + r() * 60; it.sx = it.sy = it.sz = 1.5 + r() * 5; it.rx = r() * 3; it.ry = r() * 3; } });
      w.ambient = { kind: 'nebula', colors: [c.main, c.acc] };
    },
    sky(w, c) {
      scatter(w, { name: 'islands', geo: CH.Geo.island(), mat: edgeW('#ffffff', { glow: 2 }), count: 50, span: 1500, colors: [c.main, c.acc],
        place(r, it) { const side = r() < 0.5 ? -1 : 1; it.x = side * (26 + r() * 150); it.y = -12 + r() * 40; const s = 6 + r() * 14; it.sx = it.sz = s; it.sy = s * 0.8; it.ry = r() * 6; } });
      scatter(w, { name: 'arcs', geo: new THREE.TorusGeometry(1, 0.01, 4, 64, Math.PI), mat: edgeW('#ffffff', { glow: 1.3 }), count: 8, span: 1600, colors: [c.acc, c.main],
        place(r, it) { const s = 90 + r() * 80; it.sx = it.sy = it.sz = s; it.x = (r() - 0.5) * 60; it.y = GROUND_Y; it.ry = Math.PI / 2 + (r() - 0.5) * 0.6; } });
    },
    kelp(w, c) {
      const curve = new THREE.CatmullRomCurve3([new V(0, 0, 0), new V(0.6, 1, 0), new V(-0.4, 2, 0.2), new V(0.5, 3, -0.2), new V(0, 4, 0)]);
      scatter(w, { name: 'kelp', geo: new THREE.TubeGeometry(curve, 24, 0.12, 4, false), mat: edgeW('#ffffff', { glow: 1.9 }), count: 110, span: 1500, colors: [c.main, c.acc],
        place(r, it) { const side = r() < 0.5 ? -1 : 1; it.x = side * (34 + r() * 150); const s = 6 + r() * 12; it.sx = it.sz = s; it.sy = s * (1.4 + r()); it.y = GROUND_Y - 2; it.absY = true; it.ry = r() * 6; } });
      w.ambient = { kind: 'bubbles', rate: 30, colors: [c.acc, c.main] };
    },
    crystals(w, c) {
      scatter(w, { name: 'crystals', geo: new THREE.OctahedronGeometry(1, 0), mat: edgeW('#ffffff', { glow: 2.3, fres: 0.6 }), count: 140, span: 1500, colors: [c.main, c.acc],
        place(r, it) { const side = r() < 0.5 ? -1 : 1; it.x = side * (30 + r() * 150); const h = 10 + r() * 45; it.sy = h; it.sx = it.sz = 2 + r() * 4; it.y = GROUND_Y + h * 0.35; it.absY = true; it.rz = side * Math.abs((r() - 0.5) * 0.9); it.rx = (r() - 0.5) * 0.5; } });
      scatter(w, { name: 'vines', geo: new THREE.TorusGeometry(1, 0.012, 4, 64, Math.PI), mat: edgeW('#ffffff', { glow: 2.4 }), count: 10, span: 1500, colors: [c.acc, c.main], align: true,
        place(r, it) { it.x = 0; it.y = -10; const s = 26 + r() * 10; it.sx = it.sy = it.sz = s; it.rz = (r() - 0.5) * 0.4; } });
    },
    monoliths(w, c) {
      scatter(w, { name: 'monoliths', geo: new THREE.BoxGeometry(1, 1, 1), hideLongest: true, mat: edgeW('#ffffff', { glow: 1.7 }), count: 80, span: 1500, colors: [c.main, c.acc],
        place(r, it) { const side = r() < 0.5 ? -1 : 1; it.x = side * (26 + r() * 150); const h = 30 + r() * 100; it.sy = h; it.sx = 6 + r() * 8; it.sz = 3 + r() * 5; it.y = GROUND_Y + h / 2; it.absY = true; it.ry = r() * 3; } });
      scatter(w, { name: 'gates', geo: CH.Geo.arch(), mat: edgeW('#ffffff', { glow: 2.2 }), count: 8, span: 1600, colors: [c.acc, c.main], align: true,
        place(r, it) { it.x = 0; it.y = GROUND_Y; it.sx = 22; it.sy = 50; it.sz = 22; } });
      scatter(w, { name: 'blocks', geo: new THREE.BoxGeometry(1, 1, 1), hideLongest: true, mat: edgeW('#ffffff', { glow: 2 }), count: 50, span: 1400, colors: [c.main, c.acc],
        place(r, it) { const side = r() < 0.5 ? -1 : 1; it.x = side * (16 + r() * 90); it.y = 4 + r() * 40; it.sx = it.sy = it.sz = 2 + r() * 6; it.rx = r() * 3; it.ry = r() * 3; } });
    },
    moon(w, c) {
      scatter(w, { name: 'spires', geo: new THREE.ConeGeometry(1, 1, 4), mat: edgeW('#ffffff', { glow: 1.6 }), count: 70, span: 1500, colors: [c.main, c.acc],
        place(r, it) { const side = r() < 0.5 ? -1 : 1; it.x = side * (30 + r() * 170); const h = 30 + r() * 110; it.sy = h; it.sx = it.sz = 3 + r() * 5; it.y = GROUND_Y + h / 2; it.absY = true; it.ry = r() * 3; } });
      w.ambient = { kind: 'aurora', colors: [c.acc, c.main] };
    },
  };

  World.buildRealm = (realm) => {
    World.clear();
    World.seed = realm.id;
    World.realm = realm;
    Rail.set(realm.id);
    G.uMain.value.copy(CH.col(realm.main));
    G.uAcc.value.copy(CH.col(realm.acc));
    G.uFogColor.value.copy(CH.col(realm.fog));
    G.uFogDensity.value = 0.0042;
    const sunDir = realm.motif === 'moon' ? new V(0.25, 0.32, 1) : new V(-0.35, 0.16, 1);
    const noSun = realm.motif === 'storm' || realm.motif === 'rings' || realm.motif === 'monoliths';
    makeSky(realm, sunDir, realm.motif === 'moon' ? '#f3e9d8' : realm.main, realm.motif === 'moon' ? 0.008 : noSun ? 0 : 0.0028, realm.motif === 'moon');
    makeGround(realm.ground, realm.ground === 'ocean' ? 10 : 14);
    makeStars(realm.motif === 'moon' || realm.motif === 'rings' ? 900 : 420, realm.acc);
    makeDust(Math.round(300 * CH.R.cfg().particles), [realm.main, realm.acc]);
    World.ambient = null;
    MOTIFS[realm.motif](World, realm);
  };

  /* ---------- the Wheel hub ---------- */
  World.buildHub = () => {
    World.clear();
    World.seed = 'hub';
    World.realm = null;
    Rail.set('hub');
    G.uMain.value.copy(CH.col('#c9c3ff'));
    G.uAcc.value.copy(CH.col('#ffd36e'));
    G.uFogColor.value.copy(CH.col('#07070c'));
    G.uFogDensity.value = 0.006;
    makeSky({ top: '#05050b', hor: '#16142a', fog: '#07070c' }, new V(0, 0.3, 1), '#8c86c8', 0.0, false);
    makeGround('grid', 12);
    makeStars(900, '#dfe6ff');
    const hub = new THREE.Group();
    const crystals = [];
    CH.REALMS.forEach((realm, i) => {
      const geo = M.bary(new THREE.OctahedronGeometry(1.6, 0));
      const mat = M.edge({ color: realm.main, glow: 2.4, fres: 0.7, noFog: true });
      const m = new THREE.Mesh(geo, mat);
      const ring = new THREE.Mesh(M.bary(new THREE.TorusGeometry(2.6, 0.03, 4, 40)), M.edge({ color: realm.main, glow: 2.2, noFog: true }));
      ring.rotation.x = Math.PI / 2;
      m.add(ring);
      m.userData = { realm, i, base: (i / 12) * Math.PI * 2 };
      hub.add(m);
      crystals.push(m);
    });
    const core = new THREE.Mesh(M.bary(new THREE.IcosahedronGeometry(2.2, 0)), M.edge({ color: '#ffffff', glow: 2.6, fres: 0.9, noFog: true, pulse: 0.05 }));
    hub.add(core);
    const wheelRing = new THREE.Mesh(M.bary(new THREE.TorusGeometry(14, 0.02, 4, 120)), M.edge({ color: '#9d97d8', glow: 1.6, noFog: true }));
    wheelRing.rotation.x = Math.PI / 2;
    hub.add(wheelRing);
    World.group.add(hub);
    World.hub = { group: hub, crystals, core, sel: 0, spin: 0, targetSpin: 0 };
  };

  World.hubSelect = (i) => {
    if (!World.hub) return;
    World.hub.sel = i;
    const step = (Math.PI * 2) / 12;
    let target = -i * step;
    const cur = World.hub.targetSpin;
    while (target - cur > Math.PI) target -= Math.PI * 2;
    while (target - cur < -Math.PI) target += Math.PI * 2;
    World.hub.targetSpin = target;
  };

  World.updateHub = (dt, t, mode) => {
    const h = World.hub;
    if (!h) return;
    h.spin = U.damp(h.spin, h.targetSpin, 5, dt);
    const unlocked = CH.Save.data.unlocked;
    h.crystals.forEach((m) => {
      const { realm, i, base } = m.userData;
      const a = base + h.spin + (mode === 'title' ? t * 0.08 : 0);
      const rad = 14;
      m.position.set(Math.sin(a) * rad, 2.5 + Math.sin(t * 0.9 + i) * 0.5, Math.cos(a) * rad);
      m.rotation.y = t * 0.6 + i;
      const cleared = CH.Save.realm(realm.id).cleared;
      const sel = mode === 'wheel' && i === h.sel;
      const s = sel ? 1.55 : 1;
      m.scale.setScalar(U.damp(m.scale.x, s, 8, dt));
      const lit = cleared ? 1 : i < unlocked ? 0.55 : 0.12;
      m.material.uniforms.uGlow.value = 2.4 * lit + (sel ? 1.2 : 0);
      m.material.uniforms.uFres.value = 0.7 * lit;
      m.children[0].material.uniforms.uGlow.value = sel ? 2.6 : cleared ? 1.2 : 0.25;
    });
    h.core.rotation.y = t * 0.3;
    h.core.rotation.x = t * 0.17;
    const cam = CH.R.camera;
    if (mode === 'title') {
      if (CH.R.camera.aspect < 0.9) {
        cam.position.set(Math.sin(t * 0.05) * 38, 20 + Math.sin(t * 0.13) * 2, Math.cos(t * 0.05) * 38);
        cam.lookAt(0, -9, 0);
      } else {
        cam.position.set(Math.sin(t * 0.05) * 30 - 6, 9 + Math.sin(t * 0.13) * 2, Math.cos(t * 0.05) * 30);
        cam.lookAt(-7, 2, 0);
      }
    } else {
      const portrait = CH.R.camera.aspect < 0.9;
      cam.position.set(0, portrait ? 16 : 11, portrait ? 44 : 33);
      cam.lookAt(0, portrait ? -12 : -9, 0);
    }
    const cleared = CH.REALMS.filter((r) => CH.Save.realm(r.id).cleared).length;
    G.uRestore.value = 0.35 + (cleared / 12) * 0.65;
  };

  /* ---------- per-frame ---------- */
  const tmpV = new V();
  World.update = (dt, camS, cam) => {
    if (World.sky) World.sky.position.copy(cam.position);
    if (World.stars) World.stars.position.copy(cam.position);
    if (World.ground) {
      World.ground.position.x = Math.round(cam.position.x / 14) * 14;
      World.ground.position.z = Math.round(cam.position.z / 14) * 14;
    }
    World.layers.forEach((l) => l.update(camS));
    if (World.dust) {
      const d = World.dust;
      const arr = d.pts.geometry.attributes.position.array;
      const L = d.local;
      for (let i = 0; i < arr.length; i += 3) {
        if (L[i + 2] < camS - 4) {
          L[i + 2] += 260 * Math.ceil((camS - 4 - L[i + 2]) / 260);
          L[i] = (d.r() - 0.5) * 120;
          L[i + 1] = (d.r() - 0.5) * 70;
        }
        Rail.frame(L[i + 2], F1);
        tmpV.copy(F1.p).addScaledVector(F1.r, L[i]).addScaledVector(F1.u, L[i + 1]);
        arr[i] = tmpV.x;
        arr[i + 1] = tmpV.y;
        arr[i + 2] = tmpV.z;
      }
      d.pts.geometry.attributes.position.needsUpdate = true;
      d.pts.material.uniforms.uScale.value = M.pointScale || 300;
    }
  };
  World.GROUND_Y = GROUND_Y;
})();
