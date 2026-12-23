/* Chromatica rendering: renderer, pixel-ratio policy, HDR bloom and the final grade, shared materials. */
(() => {
  'use strict';
  const CH = window.CH;
  const U = CH.U;
  const R = (CH.R = { dyn: 1, level: 'high', ok: false });

  /* Shared uniforms: every world shader reads these, so one write per frame drives them all. */
  CH.G = {
    uTime: { value: 0 },
    uBeat: { value: 0 },
    uPulse: { value: 0 },
    uRestore: { value: 0.15 },
    uFogColor: { value: new THREE.Color(0x000000) },
    uFogDensity: { value: 0.0045 },
    uMain: { value: new THREE.Color(1, 1, 1) },
    uAcc: { value: new THREE.Color(1, 1, 1) },
    uFlashSky: { value: 0 },
  };

  const LEVELS = {
    high: { bloom: 6, samples: 4, particles: 1, deskDpr: 2, phoneDpr: 2.5 },
    balanced: { bloom: 4, samples: 2, particles: 0.75, deskDpr: 1.5, phoneDpr: 2 },
    battery: { bloom: 3, samples: 2, particles: 0.5, deskDpr: 1.25, phoneDpr: 1.5 },
  };
  R.LEVELS = LEVELS;
  R.cfg = () => LEVELS[R.level];

  /* Pixel ratio: never under 1, and on a phone never under 1.5 drawn pixels per CSS pixel. */
  R.minDpr = () => {
    const dev = window.devicePixelRatio || 1;
    return CH.flags.phone ? Math.max(1, Math.min(dev, 1.5)) : 1;
  };
  R.dprFor = (scale = R.dyn) => {
    const dev = window.devicePixelRatio || 1;
    const c = R.cfg();
    const cap = CH.flags.phone ? c.phoneDpr : c.deskDpr;
    const want = Math.min(dev, cap) * scale;
    return U.clamp(want, R.minDpr(), Math.max(R.minDpr(), Math.min(dev, cap)));
  };

  const FS_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const DOWN = `uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThreshold; uniform float uKnee; uniform float uPrefilter; varying vec2 vUv;
    vec3 pre(vec3 c){ float br = max(c.r, max(c.g, c.b)); float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
      soft = soft * soft / (4.0 * uKnee + 1e-4); float k = max(soft, br - uThreshold) / max(br, 1e-4); return c * k; }
    void main(){ vec2 h = uTexel;
      // A 4:1 first pass uses four bilinear footprints; together they cover all
      // sixteen source pixels, so small lights don't disappear as you move.
      if (uPrefilter > 1.5) {
        vec3 taps = texture2D(tSrc, vUv - h).rgb + texture2D(tSrc, vUv + h).rgb;
        taps += texture2D(tSrc, vUv + vec2(h.x, -h.y)).rgb + texture2D(tSrc, vUv - vec2(h.x, -h.y)).rgb;
        gl_FragColor = vec4(pre(taps * 0.25), 1.0);
        return;
      }
      vec3 s = texture2D(tSrc, vUv).rgb * 4.0;
      s += texture2D(tSrc, vUv - h).rgb; s += texture2D(tSrc, vUv + h).rgb;
      s += texture2D(tSrc, vUv + vec2(h.x, -h.y)).rgb; s += texture2D(tSrc, vUv - vec2(h.x, -h.y)).rgb;
      s /= 8.0; if (uPrefilter > 0.5) s = pre(s); gl_FragColor = vec4(s, 1.0); }`;
  const UP = `uniform sampler2D tSrc; uniform sampler2D tBase; uniform vec2 uTexel; varying vec2 vUv;
    void main(){ vec2 h = uTexel;
      vec3 s = texture2D(tSrc, vUv + vec2(-h.x * 2.0, 0.0)).rgb + texture2D(tSrc, vUv + vec2(h.x * 2.0, 0.0)).rgb
        + texture2D(tSrc, vUv + vec2(0.0, h.y * 2.0)).rgb + texture2D(tSrc, vUv + vec2(0.0, -h.y * 2.0)).rgb
        + (texture2D(tSrc, vUv + vec2(-h.x, h.y)).rgb + texture2D(tSrc, vUv + vec2(h.x, h.y)).rgb
        + texture2D(tSrc, vUv + vec2(h.x, -h.y)).rgb + texture2D(tSrc, vUv + vec2(-h.x, -h.y)).rgb) * 2.0;
      gl_FragColor = vec4(s / 12.0 + texture2D(tBase, vUv).rgb, 1.0); }`;
  const COMPOSITE = `uniform sampler2D tScene; uniform sampler2D tBloom; uniform float uBloom; uniform float uExposure;
    uniform float uCA; uniform float uGrain; uniform float uTime; uniform float uFlash; uniform vec3 uFlashColor;
    uniform float uSat; uniform float uFade; uniform float uVignette; uniform float uHurt; uniform vec3 uLensCol; uniform float uLensAmt; uniform float uLensKind; varying vec2 vUv;
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    float hash(vec2 p){
      // Interleaved grain: a multiply and two fractional parts instead of a sine per pixel.
      return fract(52.982 * fract(dot(p, vec2(0.06711, 0.00584))));
    }
    void main(){ vec2 d = vUv - 0.5; vec3 c; vec2 o = vec2(0.0);
      if (uLensKind > 0.5 && uLensKind < 1.5) o = vec2(sin(vUv.y * 70.0 + uTime * 5.0), cos(vUv.x * 55.0 + uTime * 4.0)) * 0.0012 * uLensAmt;
      if (uCA > 0.0001) { c.r = texture2D(tScene, vUv + o - d * uCA).r; c.g = texture2D(tScene, vUv + o).g; c.b = texture2D(tScene, vUv + o + d * uCA).b; }
      else c = texture2D(tScene, vUv + o).rgb;
      c += texture2D(tBloom, vUv).rgb * uBloom;
      c = aces(c * uExposure);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, uSat);
      float r = length(d * vec2(1.0, 0.85));
      if (uLensAmt > 0.001) { vec3 tint = uLensCol * l * 1.6 + c * 0.35;
        c = mix(c, tint, uLensAmt * 0.6); c += uLensCol * smoothstep(0.5, 1.0, r) * uLensAmt * 0.04;
        if (uLensKind > 1.5 && uLensKind < 2.5) { vec2 f = fract(gl_FragCoord.xy / 30.0); c += uLensCol * min(1.0, step(f.x, 0.035) + step(f.y, 0.035)) * 0.05 * uLensAmt; }
        if (uLensKind > 2.5) c += uLensCol * pow(r, 2.0) * (0.1 + 0.03 * sin(uTime * 2.0)) * uLensAmt; }
      c *= mix(1.0, (1.0 - smoothstep(0.2, 0.95, r)), uVignette);
      c = mix(c, vec3(0.55, 0.0, 0.05), uHurt * smoothstep(0.25, 0.75, r));
      c = mix(c, uFlashColor, uFlash);
      c = pow(max(c, vec3(0.0)), vec3(1.0 / 2.2));
      c += (hash(gl_FragCoord.xy + fract(uTime) * 97.0) - 0.5) * uGrain;
      c *= 1.0 - uFade;
      gl_FragColor = vec4(c, 1.0); }`;

  function makePost(renderer) {
    const gl2 = renderer.capabilities.isWebGL2;
    const ext = renderer.extensions;
    const half = gl2 ? ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float') : false;
    const type = half ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const rtOpts = { type, depthBuffer: false, stencilBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    const samples = gl2 ? R.cfg().samples : 0;
    const scene = new THREE.WebGLRenderTarget(2, 2, Object.assign({}, rtOpts, { depthBuffer: true, samples }));
    const mips = [];
    const ups = [];
    for (let i = 0; i < 6; i++) {
      mips.push(new THREE.WebGLRenderTarget(1, 1, rtOpts));
      ups.push(new THREE.WebGLRenderTarget(1, 1, rtOpts));
    }
    const mk = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
    const down = mk(DOWN, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: half ? 0.85 : 0.62 }, uKnee: { value: 0.35 }, uPrefilter: { value: 0 } });
    const up = mk(UP, { tSrc: { value: null }, tBase: { value: null }, uTexel: { value: new THREE.Vector2() } });
    const comp = mk(COMPOSITE, {
      tScene: { value: null }, tBloom: { value: null }, uBloom: { value: 0.9 }, uExposure: { value: 1.05 }, uCA: { value: 0.0 },
      uGrain: { value: 0.028 }, uTime: { value: 0 }, uFlash: { value: 0 }, uFlashColor: { value: new THREE.Color(1, 1, 1) },
      uSat: { value: 1 }, uFade: { value: 0 }, uVignette: { value: 0.55 }, uHurt: { value: 0 },
      uLensCol: { value: new THREE.Color(1, 1, 1) }, uLensAmt: { value: 0 }, uLensKind: { value: 0 },
    });
    const quadScene = new THREE.Scene();
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), comp);
    quad.frustumCulled = false;
    quadScene.add(quad);
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    return { half, samples, type, scene, mips, ups, down, up, comp, quadScene, quad, cam, w: 2, h: 2 };
  }

  R.init = (canvas) => {
    // A busy phone can take the graphics away while three.js is still setting up. That renderer is
    // left half made, and its own handler would fail when they come back; this one, added first,
    // keeps it quiet and tells boot (R.lostAtStart) to build again on a fresh canvas.
    let halfMade = false;
    canvas.addEventListener('webglcontextrestored', (e) => {
      if (!halfMade) return;
      e.stopImmediatePropagation();
      if (R.lostAtStart) R.lostAtStart.back();
    });
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false });
    } catch (err) {
      halfMade = true;
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      R.lostAtStart = gl && gl.isContextLost() ? { back() {} } : null;
      return false;
    }
    R.renderer = renderer;
    renderer.setClearColor(0x000000, 1);
    renderer.sortObjects = true;
    R.scene = new THREE.Scene();
    R.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 2400);
    R.scene.add(R.camera);
    const s = CH.Save.settings.quality;
    let gpu = '';
    try {
      const gl = renderer.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    } catch (err) {
      gpu = '';
    }
    R.gpu = gpu;
    const weak = /Intel|Mali|Adreno [1-6]|PowerVR|SwiftShader|llvmpipe|Software/i.test(gpu);
    R.autoLevel = CH.flags.phone || weak ? 'balanced' : 'high';
    if (/SwiftShader|llvmpipe|Software/i.test(gpu)) R.autoLevel = 'battery';
    R.level = s === 'auto' ? R.autoLevel : s;
    R.post = makePost(renderer);
    R.resize();
    window.addEventListener('resize', () => R.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => R.resize(), 200));
    R.ok = true;
    return true;
  };

  R.setLevel = (level) => {
    if (!LEVELS[level] || level === R.level) return;
    R.level = level;
    const samples = R.renderer.capabilities.isWebGL2 ? LEVELS[level].samples : 0;
    if (samples !== R.post.samples) {
      R.post.scene.dispose();
      R.post.scene = new THREE.WebGLRenderTarget(2, 2, { type: R.post.type, depthBuffer: true, stencilBuffer: false, samples, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
      R.post.samples = samples;
    }
    R.resize();
    CH.emit('quality', level);
  };

  R.resize = () => {
    if (!R.renderer) return;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const dpr = R.dprFor();
    const sameBuffer = w === R.w && h === R.h && dpr === R.dpr;
    if (sameBuffer && R.sizeLevel === R.level) return;
    if (!sameBuffer) R.renderer.setDrawingBufferSize(w,h,dpr);
    R.sizeLevel = R.level;
    const W = Math.max(2, Math.floor(w * dpr));
    const H = Math.max(2, Math.floor(h * dpr));
    const p = R.post;
    p.w = W;
    p.h = H;
    p.scene.setSize(W, H);
    // The scene and AA stay full resolution. In the two lighter modes, skip
    // just the most expensive pair of buffers in the diffuse glow pyramid.
    const divisor = R.level === 'high' ? 1 : 2;
    let mw = Math.floor(W / divisor);
    let mh = Math.floor(H / divisor);
    for (let i = 0; i < 6; i++) {
      mw = Math.max(1, Math.floor(mw / 2));
      mh = Math.max(1, Math.floor(mh / 2));
      p.mips[i].setSize(mw, mh);
      p.ups[i].setSize(mw, mh);
    }
    const aspect = w / h;
    R.camera.aspect = aspect;
    R.camera.fov = aspect < 0.75 ? 76 : aspect < 1.1 ? 68 : 62;
    R.camera.updateProjectionMatrix();
    R.w = w;
    R.h = h;
    R.dpr = dpr;
    CH.emit('resize', { w, h, dpr });
  };

  /* Compile every shader in the scene now (hidden objects too), so the first explosion does not stutter. */
  R.precompile = () => {
    const hidden = [];
    R.scene.traverse((o) => {
      if (!o.visible) {
        hidden.push(o);
        o.visible = true;
      }
    });
    try {
      R.renderer.compile(R.scene, R.camera);
    } catch (err) {
      /* compile is an optimisation only */
    }
    hidden.forEach((o) => (o.visible = false));
  };

  /* Half extents of the view at a distance in front of the camera. */
  R.halfAt = (z) => {
    const hh = z * Math.tan((R.camera.fov * Math.PI) / 360);
    return { hw: hh * R.camera.aspect, hh };
  };

  R.render = (view = R) => {
    const r = R.renderer;
    const p = R.post;
    const levels = R.cfg().bloom;
    r.setRenderTarget(p.scene);
    r.render(view.scene, view.camera);
    /* bloom: dual-filter down and up chain */
    p.quad.material = p.down;
    let src = p.scene;
    for (let i = 0; i < levels; i++) {
      p.down.uniforms.tSrc.value = src.texture;
      p.down.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
      p.down.uniforms.uPrefilter.value = i === 0 ? (R.level === 'high' ? 1 : 2) : 0;
      r.setRenderTarget(p.mips[i]);
      r.render(p.quadScene, p.cam);
      src = p.mips[i];
    }
    p.quad.material = p.up;
    let prev = p.mips[levels - 1];
    for (let i = levels - 2; i >= 0; i--) {
      p.up.uniforms.tSrc.value = prev.texture;
      p.up.uniforms.tBase.value = p.mips[i].texture;
      p.up.uniforms.uTexel.value.set(0.5 / prev.width, 0.5 / prev.height);
      r.setRenderTarget(p.ups[i]);
      r.render(p.quadScene, p.cam);
      prev = p.ups[i];
    }
    p.quad.material = p.comp;
    p.comp.uniforms.tScene.value = p.scene.texture;
    p.comp.uniforms.tBloom.value = prev.texture;
    p.comp.uniforms.uBloom.value = 1.15 / levels;
    p.comp.uniforms.uTime.value = CH.G.uTime.value;
    r.setRenderTarget(null);
    // A story Lens belongs to the island. The channel and album carry the
    // actual sail colours, even when a Lens was in use as we stepped aboard.
    const grading = p.comp.uniforms;
    const strength = grading.uLensAmt.value;
    const lens = grading.uLensKind.value;
    if (view!==R) grading.uLensAmt.value=grading.uLensKind.value=0;
    r.render(p.quadScene, p.cam);
    grading.uLensAmt.value=strength;
    grading.uLensKind.value=lens;
  };

  /* ---------- materials ---------- */
  const EDGE_VERT = `attribute vec3 aBary;
    #ifdef FLASH
    attribute float aFlash; varying float vFlash;
    #endif
    uniform float uPulse; uniform float uPulseAmt;
    varying vec3 vBary; varying vec3 vNormal; varying vec3 vViewDir; varying float vDepth; varying vec3 vColor;
    void main(){ vBary = aBary; vec4 p = vec4(position * (1.0 + uPulse * uPulseAmt), 1.0); vec3 n = normal;
      #ifdef USE_INSTANCING
      p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
      #endif
      vColor = vec3(1.0);
      #ifdef USE_INSTANCING_COLOR
      vColor = instanceColor;
      #endif
      #ifdef FLASH
      vFlash = aFlash;
      #endif
      vec4 mv = modelViewMatrix * p; vNormal = normalize(normalMatrix * n); vViewDir = normalize(-mv.xyz); vDepth = -mv.z;
      gl_Position = projectionMatrix * mv; }`;
  const EDGE_FRAG = `uniform vec3 uColor; uniform vec3 uFill; uniform float uEdgeWidth; uniform float uGlow; uniform float uFres; uniform float uOpacity;
    uniform vec3 uFogColor; uniform float uFogDensity; uniform float uRestore; uniform float uUseRestore;
    varying vec3 vBary; varying vec3 vNormal; varying vec3 vViewDir; varying float vDepth; varying vec3 vColor;
    #ifdef FLASH
    varying float vFlash;
    #endif
    void main(){ vec3 d = max(fwidth(vBary), vec3(1e-5)); vec3 a3 = smoothstep(vec3(0.0), d * uEdgeWidth, vBary);
      float edge = 1.0 - min(min(a3.x, a3.y), a3.z);
      /* clamped: a dot product a hair above 1 made pow() return NaN, which the bloom spread into black blocks */
      float fres = pow(clamp(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 0.0, 1.0), 2.5);
      vec3 base = uColor * vColor;
      vec3 col = uFill * vColor + base * (edge * uGlow + fres * uFres);
      #ifdef FLASH
      col += vFlash * (vec3(1.6) + base);
      #endif
      if (uUseRestore > 0.5) { float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col = mix(vec3(l) * 0.9, col, uRestore); }
      float fog = 1.0 - exp(-uFogDensity * uFogDensity * vDepth * vDepth);
      gl_FragColor = vec4(mix(col, uFogColor, fog), uOpacity); }`;

  const M = (CH.Mat = {});
  /* Barycentric coordinates for the edge shader; hideLongest drops the diagonal of quads. */
  M.bary = (geo, hideLongest) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const pos = g.attributes.position;
    const n = pos.count;
    const b = new Float32Array(n * 3);
    const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < n; i += 3) {
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(pos, i + k);
      let hide = -1;
      if (hideLongest) {
        const e = [v[1].distanceTo(v[2]), v[0].distanceTo(v[2]), v[0].distanceTo(v[1])];
        const mx = Math.max(e[0], e[1], e[2]);
        const sorted = e.slice().sort((x, y) => x - y);
        if (mx > sorted[1] * 1.2) hide = e.indexOf(mx);
      }
      for (let k = 0; k < 3; k++) {
        b[(i + k) * 3 + k] = 1;
        if (hide >= 0 && hide !== k) b[(i + k) * 3 + hide] = 1;
      }
    }
    g.setAttribute('aBary', new THREE.BufferAttribute(b, 3));
    if (!g.attributes.normal) g.computeVertexNormals();
    return g;
  };
  M.edge = (o) => {
    o = o || {};
    const defines = {};
    if (o.flash) defines.FLASH = '';
    const mat = new THREE.ShaderMaterial({
      vertexShader: EDGE_VERT,
      fragmentShader: EDGE_FRAG,
      defines,
      uniforms: {
        uColor: { value: o.color ? (o.color.isColor ? o.color : CH.col(o.color)) : new THREE.Color(1, 1, 1) },
        uFill: { value: o.fill ? (o.fill.isColor ? o.fill : CH.col(o.fill)) : new THREE.Color(0.006, 0.006, 0.01) },
        uEdgeWidth: { value: o.width || 1.4 },
        uGlow: { value: o.glow === undefined ? 2.2 : o.glow },
        uFres: { value: o.fres === undefined ? 0.5 : o.fres },
        uOpacity: { value: o.opacity === undefined ? 1 : o.opacity },
        uUseRestore: { value: o.restore ? 1 : 0 },
        uPulseAmt: { value: o.pulse || 0 },
        uPulse: CH.G.uPulse,
        uRestore: o.restoreU || CH.G.uRestore,
        uFogColor: CH.G.uFogColor,
        uFogDensity: o.noFog ? { value: 0 } : CH.G.uFogDensity,
      },
      transparent: !!o.transparent || (o.opacity !== undefined && o.opacity < 1),
      blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: o.depthWrite === undefined ? !o.additive : o.depthWrite,
      side: o.side || THREE.FrontSide,
    });
    mat.extensions = { derivatives: true };
    return mat;
  };

  /* Soft additive points for particles, dust and glows. */
  const PT_VERT = `attribute float aSize; attribute float aAlpha; attribute vec3 aColor; uniform float uScale;
    varying vec3 vColor; varying float vAlpha;
    void main(){ vColor = aColor; vAlpha = aAlpha; vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = clamp(aSize * uScale / max(0.5, -mv.z), 0.0, 256.0); gl_Position = projectionMatrix * mv; }`;
  const PT_FRAG = `varying vec3 vColor; varying float vAlpha; uniform float uRestoreAmt; uniform float uRestore;
    void main(){ vec2 q = gl_PointCoord - 0.5; float d = dot(q, q) * 4.0; float a = exp(-d * 3.2) - 0.04; if (a <= 0.0) discard;
      vec3 c = vColor; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(c, mix(vec3(l), c, uRestore), uRestoreAmt);
      gl_FragColor = vec4(c * a * vAlpha, 1.0); }`;
  M.points = (restoreAmt) =>
    new THREE.ShaderMaterial({
      vertexShader: PT_VERT,
      fragmentShader: PT_FRAG,
      uniforms: { uScale: { value: 300 }, uRestoreAmt: { value: restoreAmt || 0 }, uRestore: CH.G.uRestore },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  CH.on('resize', ({ h, dpr }) => {
    M.pointScale = (h * dpr) / (2 * Math.tan((R.camera.fov * Math.PI) / 360));
  });
})();
