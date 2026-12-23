/* Chromatica world: one island shaped like a colour wheel. Twelve regions around a lake, bridges to the Prism
   at the centre, a sea all round. The land is a height function shared by the renderer and the walker. */
(() => {
  'use strict';
  const CH = window.CH;
  const U = CH.U;
  const G = CH.G;
  const V = THREE.Vector3;
  const W = CH.WORLD;
  const M = CH.Mat;
  const SECT = Math.PI / 6;

  /* ---------- geometry helpers ---------- */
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
    g.applyMatrix4(new THREE.Matrix4().compose(new V(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V(sx, sy || sx, sz || sx)));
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

  /* ---------- noise ---------- */
  const hash2 = (x, y) => {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const vnoise = (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi);
    const b = hash2(xi + 1, yi);
    const c = hash2(xi, yi + 1);
    const d = hash2(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y, oct) => {
    let s = 0;
    let amp = 0.5;
    let f = 1;
    for (let i = 0; i < oct; i++) {
      s += amp * vnoise(x * f + i * 17.3, y * f - i * 9.1);
      f *= 2.03;
      amp *= 0.5;
    }
    return s;
  };
  CH.noise = { vnoise, fbm, hash2 };

  /* ---------- land styles, one per region ---------- */
  const LAND = {
    dunes: (x, z) => fbm(x * 0.007, z * 0.011, 3) * 18 + Math.sin(x * 0.028 + fbm(x * 0.01, z * 0.01, 2) * 5) * 2.2,
    terraces: (x, z) => {
      const s = (fbm(x * 0.006, z * 0.006, 3) * 34) / 5;
      return (Math.floor(s) + U.smooth(U.clamp((s - Math.floor(s) - 0.75) / 0.25, 0, 1))) * 5;
    },
    ridges: (x, z) => {
      const n = 1 - Math.abs(fbm(x * 0.006, z * 0.006, 4) * 2 - 1);
      return n * n * 40;
    },
    rolling: (x, z) => fbm(x * 0.005, z * 0.005, 3) * 24,
    meadow: (x, z) => fbm(x * 0.007, z * 0.007, 3) * 15,
    peaks: (x, z) => Math.pow(fbm(x * 0.007, z * 0.007, 4), 2.2) * 80,
    craters: (x, z) => fbm(x * 0.006, z * 0.006, 3) * 16 + Math.abs(Math.sin(x * 0.02) * Math.cos(z * 0.02)) * 9,
    coast: (x, z) => fbm(x * 0.006, z * 0.006, 3) * 16 - 3,
    shallows: (x, z) => fbm(x * 0.008, z * 0.008, 3) * 11 - 3.5,
    hills: (x, z) => fbm(x * 0.006, z * 0.006, 4) * 30,
    mesa: (x, z) => {
      const n = fbm(x * 0.005, z * 0.005, 3);
      return U.smooth(U.clamp((n - 0.5) / 0.07, 0, 1)) * 30 + n * 6;
    },
    plain: (x, z) => fbm(x * 0.004, z * 0.004, 3) * 9,
  };

  /* shrines sit on flattened ground on each region's centre line */
  const SHRINES = CH.REALMS.map((r) => {
    const x = Math.sin(r.angle) * W.shrineR;
    const z = Math.cos(r.angle) * W.shrineR;
    return { x, z, y: 0 };
  });

  function rawHeight(x, z) {
    const r = Math.hypot(x, z);
    const a = Math.atan2(x, z);
    const s = a / SECT;
    const i0 = Math.floor(s);
    const f = s - i0;
    const ia = ((i0 % 12) + 12) % 12;
    const ib = (ia + 1) % 12;
    const bl = U.smooth(U.clamp((f - 0.35) / 0.3, 0, 1));
    const ha = LAND[CH.REALMS[ia].land](x, z);
    const hb = bl > 0 ? LAND[CH.REALMS[ib].land](x, z) : ha;
    let h = ha + (hb - ha) * bl + 2;
    const land = U.smooth(U.clamp((r - W.lakeR) / 45, 0, 1)) * U.smooth(U.clamp((W.coastR - r) / 75, 0, 1));
    h = U.lerp(-9, h, land);
    return { h, r, a };
  }
  SHRINES.forEach((s) => (s.y = Math.max(3, rawHeight(s.x, s.z).h + 1.5)));

  function height(x, z) {
    const o = rawHeight(x, z);
    let h = o.h;
    const r = o.r;
    /* bridges over the lake, one to every region, and a dry causeway on to its shrine */
    if (r > W.prismR - 6 && r < W.shrineR + 74) {
      const off = o.a - Math.round(o.a / SECT) * SECT;
      const d = Math.abs(Math.sin(off)) * r;
      const k = U.smooth(U.clamp((10 - d) / 3, 0, 1));
      if (k > 0) {
        if (r < W.lakeR + 40) h = Math.max(h, U.lerp(h, 1.4, k * U.smooth(U.clamp((W.lakeR + 40 - r) / 30, 0, 1))));
        if (h < 1.4) h = U.lerp(h, 1.4, k);
      }
    }
    /* the Prism island */
    if (r < W.prismR + 12) h = Math.max(h, U.lerp(h, 1.8, U.smooth(U.clamp((W.prismR + 12 - r) / 12, 0, 1))));
    /* shrine plateaus */
    for (let i = 0; i < 12; i++) {
      const sh = SHRINES[i];
      const dx = x - sh.x;
      const dz = z - sh.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < 1600) h = U.lerp(h, sh.y, U.smooth(U.clamp((40 - Math.sqrt(d2)) / 18, 0, 1)));
    }
    return h;
  }

  // The solid piers span the water. The original terrain mesh must keep the lake underneath them.
  const walkHeight = (x,z) => CH.Harbours?.floor(x,z) ?? height(x,z);
  const World = (CH.World = { SHRINES, height: walkHeight, group: null, restoreU: [], colliders: new Map(), lamps: [] });
  for (let i = 0; i < 12; i++) World.restoreU.push({ value: 0.14 });

  /* ---------- colliders: circles in a 20-unit grid ---------- */
  const CELL = 20;
  const key = (cx, cz) => cx * 4096 + cz;
  World.addCollider = (x, z, r, top, clear) => {
    const c = { x, z, r, top: top === undefined ? 1e9 : top, clear };
    for (let cx = Math.floor((x - r) / CELL); cx <= Math.floor((x + r) / CELL); cx++) {
      for (let cz = Math.floor((z - r) / CELL); cz <= Math.floor((z + r) / CELL); cz++) {
        const k = key(cx, cz);
        if (!World.colliders.has(k)) World.colliders.set(k, []);
        World.colliders.get(k).push(c);
      }
    }
  };
  World.blocked = (x, z, y) => {
    const list = World.colliders.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (!list) return false;
    for (const c of list) {
      const dx = x - c.x;
      const dz = z - c.z;
      if (!c.clear && dx * dx + dz * dz < (c.r + 0.8) * (c.r + 0.8) && y < c.top) return true;
    }
    return false;
  };
  World.collide = (p, radius) => {
    const list = World.colliders.get(key(Math.floor(p.x / CELL), Math.floor(p.z / CELL)));
    if (!list) return;
    for (const c of list) {
      if (p.y >= c.top - 0.05) continue;
      const dx = p.x - c.x;
      const dz = p.z - c.z;
      const min = c.r + radius;
      const d2 = dx * dx + dz * dz;
      if (d2 < min * min && d2 > 1e-6) {
        const d = Math.sqrt(d2);
        p.x = c.x + (dx / d) * min;
        p.z = c.z + (dz / d) * min;
      }
    }
  };

  /* is a circle clear of every collider? (used to place the puzzle towers) */
  World.free = (x, z, r) => {
    for (let cx = Math.floor((x - r - CELL) / CELL); cx <= Math.floor((x + r + CELL) / CELL); cx++) {
      for (let cz = Math.floor((z - r - CELL) / CELL); cz <= Math.floor((z + r + CELL) / CELL); cz++) {
        const list = World.colliders.get(key(cx, cz));
        if (list && list.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + r)) return false;
      }
    }
    return true;
  };

  /* platforms you can stand on: the tops of the puzzle towers, and ledges that exist only through a Lens */
  World.platforms = [];
  World.platformTop = (x, z, y) => {
    let best = -Infinity;
    for (const p of World.platforms) {
      if (!p.on || p.top <= best || y < p.top - 0.45) continue;
      const dx = x - p.x;
      const dz = z - p.z;
      if (dx * dx + dz * dz < p.r * p.r) best = p.top;
    }
    return best;
  };

  /* ---------- shaders ---------- */
  const LAND_VERT = `uniform float uRes[12];
    attribute vec3 aSector; attribute vec3 aMain; attribute vec3 aAccent;
    varying vec3 vCol; varying vec3 vAcc; varying float vRes; varying vec3 vW; varying vec3 vN; varying float vDepth;
    void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normal;
      vCol = aMain; vAcc = aAccent;
      vRes = mix(uRes[int(aSector.x)], uRes[int(aSector.y)], aSector.z);
      vec4 mv = viewMatrix * w; vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`;
  const LAND_FRAG = `uniform vec3 uSunDir; uniform vec3 uFogColor; uniform float uFogDensity; uniform float uTime; uniform float uPulse;
    varying vec3 vCol; varying vec3 vAcc; varying float vRes; varying vec3 vW; varying vec3 vN; varying float vDepth;
    void main(){ vec3 n = normalize(vN); float lam = max(dot(n, uSunDir), 0.0) * 0.75 + 0.25;
      float q = vW.y / 2.4; float band = max(fwidth(q) * 1.4, 0.00001);
      float line = 1.0 - smoothstep(0.0, band, abs(fract(q + 0.5) - 0.5));
      float major = 1.0 - smoothstep(0.0, band * 0.25, abs(fract(q * 0.25 + 0.5) - 0.5));
      float slope = 1.0 - n.y;
      vec2 gp = vW.xz / 12.0; vec2 gg = abs(fract(gp - 0.5) - 0.5) / max(fwidth(gp), vec2(0.00001)); float grid = (1.0 - min(min(gg.x, gg.y), 1.0)) * (1.0 - smoothstep(0.15, 0.4, slope));
      vec3 base = mix(vCol * 0.05, vAcc * 0.03, smoothstep(0.25, 0.6, slope)) * (lam * 0.7 + 0.3) + vec3(0.008);
      base += vCol * 0.04 * smoothstep(-1.0, 1.2, vW.y) * (1.0 - smoothstep(1.2, 3.0, vW.y));
      float fade = exp(-vDepth * 0.004);
      vec3 col = base + vCol * (line * 0.5 + major * 0.8 + grid * 0.16) * (0.8 + uPulse * 0.2) * fade;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col = mix(vec3(l) * 0.85, col, vRes);
      float fog = 1.0 - exp(-uFogDensity * uFogDensity * vDepth * vDepth);
      gl_FragColor = vec4(mix(col, uFogColor, fog), 1.0); }`;
  const WATER_VERT = `varying vec3 vW; varying float vDepth; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`;
  const WATER_FRAG = `uniform vec3 uDeep; uniform vec3 uSky; uniform vec3 uFogColor; uniform float uFogDensity; uniform float uTime; uniform vec3 uCam;
    varying vec3 vW; varying float vDepth;
    float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
    void main(){ vec3 v = normalize(uCam - vW); float fres = pow(1.0 - max(v.y, 0.0), 3.0);
      vec2 p = vW.xz * 1.6 + vec2(uTime * 0.3, uTime * 0.2); vec2 c = floor(p); vec2 f = fract(p) - 0.5;
      float sp = step(0.992, h(c)) * smoothstep(0.12, 0.0, length(f)) * (0.5 + 0.5 * sin(uTime * 3.0 + h(c + 3.0) * 30.0)) * 0.6 * exp(-vDepth * 0.02);
      float ripple = sin(vW.x * 0.15 + uTime * 0.8) * sin(vW.z * 0.13 - uTime * 0.6) * 0.5 + 0.5;
      // Slivers of starlight on the water connect the walking view to the ferry.
      float swell=vW.z+.28*sin(.74*vW.x+uTime*.8);
      float reflectWave=sin(16.*swell+vW.x*1.7+uTime)+sin(3.4*vW.x-24.*swell+uTime*.59)+.68*cos(8.*swell+uTime);
      float light=smoothstep(1.91,2.65,reflectWave)*exp(-.036*vDepth);
      float band=exp(-abs(vW.x-2.5+.57*reflectWave)*.54)*smoothstep(32.,62.,vW.z);
      vec3 col = uDeep * (0.61 + ripple * 0.24) + uSky * fres * 0.51 + vec3(sp)*.83;
      col+=vec3(.044,.137,.19)*light + vec3(.57,.286,.13)*band*(light+.015);
      float fog = 1.0 - exp(-uFogDensity * uFogDensity * vDepth * vDepth);
      gl_FragColor = vec4(mix(col, uFogColor, fog), 1.0); }`;
  const SKY_VERT = 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }';
  const SKY_FRAG = `uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uBot; uniform vec3 uSun; uniform vec3 uSunCol; uniform float uSunSize; uniform float uMoon;
    uniform float uFlashSky; varying vec3 vDir;
    void main(){ vec3 d = normalize(vDir); float y = d.y;
      vec3 c = mix(uHor, uTop, smoothstep(0.0, 0.55, y)); c = mix(c, uBot, smoothstep(0.02, -0.25, y));
      float sd = max(dot(d, uSun), 0.0);
      float disc = uSunSize > 0.0 ? smoothstep(1.0 - uSunSize, 1.0 - uSunSize * 0.82, sd) : 0.0;
      c += uSunCol * (disc * 1.4 + pow(sd, 40.0) * 0.3 + pow(sd, 6.0) * 0.06);
      if (uMoon > 0.5) { vec3 sh = normalize(uSun + vec3(0.03, 0.02, 0.0)); float cut = smoothstep(1.0 - uSunSize * 0.9, 1.0 - uSunSize * 0.7, max(dot(d, sh), 0.0)); c -= uSunCol * cut * disc * 0.9; }
      c += uFlashSky * vec3(0.5, 0.45, 0.75);
      gl_FragColor = vec4(max(c, vec3(0.0)), 1.0); }`;

  /* ---------- building ---------- */
  const R = () => CH.R;
  const SUNS = {
    dawn: { dir: [0, 0.08, 1], size: 0.003 },
    noon: { dir: [0, 0.75, 0.6], size: 0.0026 },
    low: { dir: [0, 0.2, 1], size: 0.003 },
    none: { dir: [0, 0.4, 1], size: 0 },
    moon: { dir: [0, 0.35, 1], size: 0.008 },
  };
  const tmpC = new THREE.Color();

  World.build = () => {
    if (World.group) return;
    const group = (World.group = new THREE.Group());
    R().scene.add(group);
    G.uFogDensity.value = 0.0042;

    /* land */
    const geo = new THREE.PlaneGeometry(1340, 1340, 190, 190);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)));
    geo.computeVertexNormals();
    const cols = CH.REALMS.map((r) => CH.col(r.glow));
    const accs = CH.REALMS.map((r) => CH.col(r.acc));
    // The terrain does not move: compute sector weights and base tints once,
    // not per vertex on every frame. Only the twelve restore levels change.
    const sectors = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3);
    const main = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3);
    const accent = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3);
    const tone = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const turn = Math.atan2(pos.getX(i), pos.getZ(i)) / SECT;
      const left = (Math.floor(turn) + 12) % 12;
      const right = (left + 1) % 12;
      const mix = U.smooth(U.clamp((turn - Math.floor(turn) - 0.35) / 0.3, 0, 1));
      sectors.setXYZ(i, left, right, mix);
      tone.copy(cols[left]).lerp(cols[right], mix);
      main.setXYZ(i, tone.r, tone.g, tone.b);
      tone.copy(accs[left]).lerp(accs[right], mix);
      accent.setXYZ(i, tone.r, tone.g, tone.b);
    }
    geo.setAttribute('aSector', sectors);
    geo.setAttribute('aMain', main);
    geo.setAttribute('aAccent', accent);
    World.landMat = new THREE.ShaderMaterial({
      vertexShader: LAND_VERT,
      fragmentShader: LAND_FRAG,
      uniforms: {
        uRes: { value: World.restoreU.map((u) => u.value) },
        uSunDir: { value: new V(0.3, 0.8, 0.4).normalize() }, uFogColor: G.uFogColor, uFogDensity: G.uFogDensity, uTime: G.uTime, uPulse: G.uPulse,
      },
    });
    World.landMat.extensions = { derivatives: true };
    // Share the vertex buffers across conservatively culled tiles. A camera
    // looking out to sea shouldn't run every vertex on the far side of land.
    const tiles = 5;
    const edge = 190 / tiles;
    const faces = geo.index.array;
    for (let row = 0; row < tiles; row++) {
      for (let col = 0; col < tiles; col++) {
        const tile = new THREE.BufferGeometry();
        for (const name of Object.keys(geo.attributes)) tile.setAttribute(name, geo.attributes[name]);
        const indices = new Uint16Array(edge * edge * 6);
        const bounds = new THREE.Box3();
        const v = new V();
        for (let j = 0; j < edge; j++) {
          const first = ((row * edge + j) * 190 + col * edge) * 6;
          indices.set(faces.subarray(first, first + edge * 6), j * edge * 6);
        }
        for (const i of indices) bounds.expandByPoint(v.fromBufferAttribute(pos, i));
        tile.setIndex(new THREE.BufferAttribute(indices, 1));
        tile.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());
        const land = new THREE.Mesh(tile, World.landMat);
        group.add(land);
      }
    }

    /* sea and lake */
    World.waterMat = new THREE.ShaderMaterial({
      vertexShader: WATER_VERT,
      fragmentShader: WATER_FRAG,
      uniforms: { uDeep: { value: new THREE.Color(.009, .027, .067) }, uSky: { value: new THREE.Color() }, uFogColor: G.uFogColor, uFogDensity: G.uFogDensity, uTime: G.uTime, uCam: { value: new V() } },
    });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000, 1, 1).rotateX(-Math.PI / 2), World.waterMat);
    water.position.y = W.sea;
    water.renderOrder = 30;
    water.frustumCulled = false;
    group.add(water);

    /* sky */
    World.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      uniforms: {
        uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uBot: { value: new THREE.Color() }, uSun: { value: new V(0, 0.3, 1).normalize() },
        uSunCol: { value: new THREE.Color() }, uSunSize: { value: 0.003 }, uMoon: { value: 0 }, uFlashSky: G.uFlashSky,
      },
      side: THREE.BackSide,
      depthWrite: false,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 40, 20), World.skyMat);
    sky.frustumCulled = false;
    // Depth test the sky after drawing opaque scenery instead of shading it
    // twice behind the ground. Transparent motes and stars still follow it.
    sky.renderOrder = 40;
    group.add(sky);
    World.sky = sky;
    buildStars(group);

    /* the set pieces of each region */
    CH.REALMS.forEach((realm) => buildRegion(group, realm));
    buildBridges(group);
  };

  function buildStars(group) {
    const count = 1200;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const alpha = new Float32Array(count);
    const r = U.rng(7);
    for (let i = 0; i < count; i++) {
      const th = r() * Math.PI * 2;
      const y = 0.08 + Math.pow(r(), 0.7) * 0.92;
      const rr = Math.sqrt(1 - y * y);
      pos.set([Math.cos(th) * rr * 1300, y * 1300, Math.sin(th) * rr * 1300], i * 3);
      col.set([0.85, 0.88, 1], i * 3);
      size[i] = 2 + r() * 3.2;
      alpha[i] = 0.3 + r() * 0.7;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
    const mat = M.points(0);
    mat.uniforms.uScale.value = 1;
    mat.vertexShader = mat.vertexShader.replace('aSize * uScale / max(0.5, -mv.z)', 'aSize * uScale');
    World.starMat = mat;
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.renderOrder = -9;
    group.add(pts);
    World.stars = pts;
  }

  /* place instances inside one region's wedge */
  function wedgePoint(rr, realm, rMin, rMax, spread) {
    const a = realm.angle + (rr() - 0.5) * 2 * spread * SECT;
    const r = rMin + rr() * (rMax - rMin);
    return { x: Math.sin(a) * r, z: Math.cos(a) * r, a, r };
  }
  function scatter(group, realm, o) {
    const rr = U.rng(U.hash(realm.id + ':' + o.name));
    const geo = M.bary(o.geo, o.hideLongest);
    const mat = M.edge({ color: '#ffffff', fill: o.additive ? undefined : '#404040', restore: true, restoreU: World.restoreU[realm.index], glow: (o.glow || 2.1) * 0.72, fres: o.fres || 0.35, width: 2, pulse: o.pulse || 0, opacity: o.opacity, additive: o.additive });
    const mesh = new THREE.InstancedMesh(geo, mat, o.count);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const sh = SHRINES[realm.index];
    const ca = CH.col(realm.glow);
    const cb = CH.col(realm.acc);
    let n = 0;
    for (let tries = 0; n < o.count && tries < o.count * 12; tries++) {
      const p = wedgePoint(rr, realm, o.rMin || 135, o.rMax || 540, o.spread || 0.48);
      const h = height(p.x, p.z);
      if (h < W.sea + 1.2 && !o.water) continue;
      if (Math.hypot(p.x - sh.x, p.z - sh.z) < (o.clear || 44)) continue;
      const axis = p.a - Math.round(p.a / SECT) * SECT;
      const fromRoad = Math.abs(Math.sin(axis)) * p.r;
      if (p.r < W.shrineR + 80 && fromRoad < 12) continue;
      const it = { x: p.x, z: p.z, y: h, sx: 1, sy: 1, sz: 1, rx: 0, ry: rr() * 6.28, rz: 0 };
      o.place(rr, it, p);
      if (it.solid && p.r < W.shrineR + 80 && fromRoad < 10 + it.solid) continue;
      e.set(it.rx, it.ry, it.rz);
      q.setFromEuler(e);
      m4.compose(new V(it.x, it.y, it.z), q, new V(it.sx, it.sy, it.sz));
      mesh.setMatrixAt(n, m4);
      mesh.setColorAt(n, tmpC.copy(ca).lerp(cb, it.mix === undefined ? rr() * 0.6 : it.mix));
      if (it.solid) World.addCollider(it.x, it.z, it.solid, it.y + it.sy * 0.5);
      n++;
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    const rc = ((o.rMin || 135) + (o.rMax || 540)) / 2;
    geo.boundingSphere = new THREE.Sphere(new V(Math.sin(realm.angle) * rc, 30, Math.cos(realm.angle) * rc), 300);
    mesh.frustumCulled = true;
    group.add(mesh);
    return mesh;
  }

  const B = () => new THREE.BoxGeometry(1, 1, 1);
  const REGION = {
    pillars: (g, r) => {
      scatter(g, r, { name: 'pillars', geo: B(), hideLongest: true, count: 70, place(rr, it) { const h = 14 + rr() * 60; it.sx = it.sz = 1.4 + rr() * 2.2; it.sy = h; it.y += h / 2 - 1; it.solid = it.sx * 0.7; } });
      scatter(g, r, { name: 'arches', geo: new THREE.TorusGeometry(1, 0.03, 4, 48, Math.PI), count: 12, glow: 2.5, place(rr, it) { const s = 8 + rr() * 8; it.sx = it.sy = it.sz = s; it.y -= 0.5; } });
    },
    hex: (g, r) => {
      scatter(g, r, { name: 'hexes', geo: new THREE.CylinderGeometry(1, 1, 1, 6), hideLongest: true, count: 120, place(rr, it) { const h = 3 + Math.pow(rr(), 2) * 30; it.sx = it.sz = 4 + rr() * 3; it.sy = h; it.y += h / 2 - 2; it.solid = it.sx * 0.9; } });
    },
    embers: (g, r) => {
      scatter(g, r, { name: 'spires', geo: new THREE.ConeGeometry(1, 1, 5), count: 90, glow: 2, place(rr, it) { const h = 12 + rr() * 50; it.sy = h; it.sx = it.sz = 3 + rr() * 5; it.y += h / 2 - 1; it.rz = (rr() - 0.5) * 0.25; it.solid = it.sx * 0.6; } });
    },
    petals: (g, r) => {
      scatter(g, r, { name: 'arches', geo: new THREE.TorusGeometry(1, 0.014, 4, 64, Math.PI), count: 16, glow: 2.6, place(rr, it) { const s = 14 + rr() * 14; it.sx = it.sy = it.sz = s; it.y -= 1; } });
      scatter(g, r, { name: 'petals', geo: new THREE.IcosahedronGeometry(1, 0), count: 80, fres: 0.6, place(rr, it) { it.sx = 2 + rr() * 4; it.sy = 0.3; it.sz = it.sx * 1.6; it.y += 1 + rr() * 14; it.rx = rr() * 3; it.rz = rr() * 3; } });
    },
    flowers: (g, r) => {
      scatter(g, r, { name: 'flowers', geo: CH.Geo.flower(), count: 110, glow: 2.1, pulse: 0.06, place(rr, it) { const s = 1.6 + rr() * 4.5; it.sx = it.sy = it.sz = s; it.y += 6 * s - 0.5; it.rx = (rr() - 0.5) * 0.4; it.solid = s > 4 ? 0.8 : 0; } });
    },
    storm: (g, r) => {
      scatter(g, r, { name: 'shards', geo: new THREE.OctahedronGeometry(1, 0), count: 80, glow: 2.2, place(rr, it) { const h = 10 + rr() * 40; it.sy = h; it.sx = it.sz = 2 + rr() * 3; it.y += h * 0.35; it.rz = (rr() - 0.5) * 0.5; it.solid = it.sx * 0.5; } });
      scatter(g, r, { name: 'clouds', geo: new THREE.IcosahedronGeometry(1, 1), count: 30, glow: 0.4, fres: 0.9, opacity: 0.5, additive: true, place(rr, it) { it.sx = 30 + rr() * 40; it.sy = 5 + rr() * 6; it.sz = it.sx; it.y = 80 + rr() * 50; } });
    },
    rings: (g, r) => {
      scatter(g, r, { name: 'halos', geo: new THREE.TorusGeometry(1, 0.01, 4, 96), count: 10, glow: 2.2, place(rr, it) { const s = 16 + rr() * 26; it.sx = it.sy = it.sz = s; it.y += s * 0.6 + 4; it.rx = rr() * 3; it.ry = rr() * 3; } });
      scatter(g, r, { name: 'cubes', geo: B(), hideLongest: true, count: 70, place(rr, it) { it.sx = it.sy = it.sz = 1.2 + rr() * 4; it.y += 4 + rr() * 30; it.rx = rr() * 3; it.rz = rr() * 3; } });
    },
    sky: (g, r) => {
      scatter(g, r, { name: 'islands', geo: CH.Geo.island(), count: 40, place(rr, it) { const s = 5 + rr() * 12; it.sx = it.sz = s; it.sy = s * 0.8; it.y += 16 + rr() * 40; } });
      scatter(g, r, { name: 'arcs', geo: new THREE.TorusGeometry(1, 0.012, 4, 64, Math.PI), count: 8, glow: 1.4, water: true, place(rr, it) { const s = 40 + rr() * 50; it.sx = it.sy = it.sz = s; it.y = W.sea; } });
    },
    kelp: (g, r) => {
      const curve = new THREE.CatmullRomCurve3([new V(0, 0, 0), new V(0.6, 1, 0), new V(-0.4, 2, 0.2), new V(0.5, 3, -0.2), new V(0, 4, 0)]);
      scatter(g, r, { name: 'kelp', geo: new THREE.TubeGeometry(curve, 24, 0.12, 4, false), count: 110, glow: 1.9, water: true, place(rr, it) { const s = 2 + rr() * 5; it.sx = it.sz = s; it.sy = s * (1.4 + rr()); it.y -= 1; it.solid = 0.6; } });
    },
    crystals: (g, r) => {
      scatter(g, r, { name: 'crystals', geo: new THREE.OctahedronGeometry(1, 0), count: 140, glow: 2.3, fres: 0.6, place(rr, it) { const h = 6 + rr() * 26; it.sy = h; it.sx = it.sz = 1.5 + rr() * 3; it.y += h * 0.3; it.rz = (rr() - 0.5) * 0.7; it.rx = (rr() - 0.5) * 0.4; it.solid = it.sx * 0.5; } });
    },
    monoliths: (g, r) => {
      scatter(g, r, { name: 'monoliths', geo: B(), hideLongest: true, count: 70, glow: 1.8, place(rr, it) { const h = 14 + rr() * 50; it.sy = h; it.sx = 4 + rr() * 6; it.sz = 2 + rr() * 4; it.y += h / 2 - 1; it.solid = Math.max(it.sx, it.sz) * 0.55; } });
      scatter(g, r, { name: 'gates', geo: CH.Geo.arch(), count: 10, glow: 2.2, place(rr, it) { it.sx = 10; it.sy = 20; it.sz = 10; it.y -= 0.5; } });
    },
    moon: (g, r) => {
      scatter(g, r, { name: 'spires', geo: new THREE.ConeGeometry(1, 1, 4), count: 60, glow: 1.6, place(rr, it) { const h = 16 + rr() * 60; it.sy = h; it.sx = it.sz = 2 + rr() * 4; it.y += h / 2 - 1; it.solid = it.sx * 0.5; } });
    },
  };

  function buildRegion(group, realm) {
    REGION[realm.motif](group, realm);
  }

  /* lanterns along every bridge (two instanced meshes); a lantern takes its region's colour when it wakes */
  function buildBridges(group) {
    const posts = new THREE.InstancedMesh(M.bary(new THREE.BoxGeometry(0.25, 3, 0.25), true), M.edge({ color: '#9a96ad', glow: 1.2 }), 96);
    // A lantern sits on its post. The floating diamonds are the things you can listen to.
    const lamps = new THREE.InstancedMesh(M.bary(new THREE.CylinderGeometry(0.42, 0.28, 0.7, 6)), M.edge({ color: '#ffffff', glow: 2.6, fres: 1 }), 96);
    const m4 = new THREE.Matrix4();
    let n = 0;
    CH.REALMS.forEach((realm) => {
      for (let k = 0; k < 4; k++) {
        const r = W.prismR + 14 + k * 22;
        [-1, 1].forEach((side) => {
          const a = realm.angle + side * Math.atan(6.2 / r);
          const x = Math.sin(a) * r;
          const z = Math.cos(a) * r;
          const y = height(x, z);
          posts.setMatrixAt(n, m4.makeTranslation(x, y + 1.5, z));
          lamps.setMatrixAt(n, m4.makeTranslation(x, y + 3.35, z));
          lamps.setColorAt(n, tmpC.setRGB(0.42, 0.42, 0.48));
          World.lamps.push({ realm: realm.index, n });
          n++;
        });
      }
    });
    lamps.instanceColor.needsUpdate = true;
    posts.frustumCulled = lamps.frustumCulled = false;
    group.add(posts, lamps);
    World.lampMesh = lamps;
  }
  World.lightLamps = () => {
    const mesh = World.lampMesh;
    World.lamps.forEach((l) => {
      const realm = CH.REALMS[l.realm];
      mesh.setColorAt(l.n, CH.Save.data.restored[realm.id] ? CH.col(realm.glow) : tmpC.setRGB(0.42, 0.42, 0.48));
    });
    mesh.instanceColor.needsUpdate = true;
  };

  /* ---------- sky and fog follow where the walker stands ---------- */
  const cA = new THREE.Color();
  const cB = new THREE.Color();
  const islandTop = new THREE.Color(.006,.013,.055);
  const islandHorizon = new THREE.Color(.192,.094,.189);
  const islandFog = new THREE.Color(.021,.028,.092);
  const grey = (c, k) => {
    const l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
    return c.setRGB(U.lerp(l, c.r, k), U.lerp(l, c.g, k), U.lerp(l, c.b, k));
  };
  const blendCol = (field, ia, ib, t, res) => grey(cA.copy(CH.col(CH.REALMS[ia][field])).lerp(cB.copy(CH.col(CH.REALMS[ib][field])), t), res);
  World.mood = { ia: 0, ib: 1, t: 0, center: 1 };
  World.update = (dt, pos, cam) => {
    const a = Math.atan2(pos.x, pos.z);
    const s = a / SECT;
    const i0 = Math.floor(s);
    const ia = ((i0 % 12) + 12) % 12;
    const ib = (ia + 1) % 12;
    const t = U.smooth(U.clamp((s - i0 - 0.3) / 0.4, 0, 1));
    const r = Math.hypot(pos.x, pos.z);
    const center = U.smooth(U.clamp((W.lakeR + 20 - r) / 90, 0, 1));
    const res = U.lerp(World.restoreU[ia].value, World.restoreU[ib].value, t) * (1 - center) + center * (0.35 + 0.65 * CH.Save.restoredCount() / 12);
    World.mood = { ia, ib, t, center, res };
    const sk = World.skyMat.uniforms;
    const k = 1 - Math.exp(-dt * 2.5);
    const top = blendCol('top', ia, ib, t, res).lerp(new THREE.Color(0.004, 0.004, 0.012), center * 0.6);
    const harbour=U.smooth(U.clamp((129-r)/31,0,1));
    const hush=harbour*(1-CH.Save.restoredCount()*.034);
    sk.uTop.value.lerp(top.lerp(islandTop,hush), k);
    /* the Murk after a lost encounter: a darker horizon and a thicker fog on that road */
    const murk = World.murk || 0;
    G.uFogDensity.value = 0.0042 * (1 + 0.6 * murk);
    const hor = blendCol('hor', ia, ib, t, res).multiplyScalar(0.55 * (1 - 0.45 * murk)).lerp(new THREE.Color(0.03, 0.03, 0.06), center * 0.5);
    sk.uHor.value.lerp(hor.lerp(islandHorizon,hush), k);
    const fog = blendCol('fog', ia, ib, t, res).multiplyScalar(0.8 * (1 - 0.55 * murk));
    fog.lerp(islandFog,hush);
    G.uFogDensity.value+=.0042*harbour;
    sk.uBot.value.lerp(fog, k);
    G.uFogColor.value.lerp(fog, k);
    const sunA = SUNS[CH.REALMS[ia].sun];
    const sunB = SUNS[CH.REALMS[ib].sun];
    const dir = new V(...sunA.dir).lerp(new V(...sunB.dir), t);
    const out = new V(Math.sin(a), 0, Math.cos(a));
    sk.uSun.value.set(out.x * dir.z, dir.y, out.z * dir.z).normalize();
    sk.uSunSize.value = U.lerp(sunA.size, sunB.size, t) * (1 - center*.55);
    sk.uMoon.value = (t < 0.5 ? CH.REALMS[ia].sun : CH.REALMS[ib].sun) === 'moon' ? 1 : 0;
    sk.uSunCol.value.copy(blendCol('glow', ia, ib, t, Math.max(0.5, res)));
    World.waterMat.uniforms.uSky.value.copy(sk.uHor.value).multiplyScalar(1.4);
    World.waterMat.uniforms.uCam.value.copy(cam.position);
    World.sky.position.copy(cam.position);
    World.stars.position.copy(cam.position);
    World.starMat.uniforms.uScale.value = Math.max(1, CH.R.dpr || 1);
    const ru = World.landMat.uniforms.uRes.value;
    for (let i = 0; i < 12; i++) ru[i] = World.restoreU[i].value;
    G.uRestore.value = res;
  };
})();
