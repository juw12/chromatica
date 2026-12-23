/* Chromatica walker: the Wanderer, its scarf of colours, walking, jumping and gliding over the height field,
   an orbiting third-person camera, and input from keys, mouse, touch and gamepad. */
(() => {
  'use strict';
  const CH = window.CH;
  const U = CH.U;
  const V = THREE.Vector3;
  const W = CH.WORLD;
  const P = (CH.Player = {
    pos: new V(0, 2, 34), vel: new V(), yaw: Math.PI, pitch: 0.32, dist: 11, facing: Math.PI, grounded: true,
    device: CH.flags.touch ? 'touch' : 'mouse', move: new THREE.Vector2(), look: new THREE.Vector2(), jumpHeld: false, enabled: false,
    lastLook: 0, stride: 0, gliding: false, airTime: 0, interactPressed: false, chimePressed: false, mapPressed: false,
  });
  const GRAVITY = 20;
  const JUMP = 10.5;
  const WALK = 8.5;
  const RUN = 13.5;

  /* ---------- input ---------- */
  const keys = new Set();
  const inPlay = () => P.enabled && CH.Game.state === 'explore';
  let drag = null;
  let stick = null;
  let tap = null;
  P.initInput = () => {
    window.addEventListener('keydown', (e) => {
      if (!inPlay() || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      keys.add(e.code);
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        P.device = 'mouse';
        e.preventDefault();
      }
      if (e.code === 'Space' && !e.repeat) P.jumpPress = true;
      if (e.code === 'KeyE' && !e.repeat) P.interactPressed = true;
      if ((e.code === 'KeyF' || e.code === 'KeyC') && !e.repeat) P.chimePressed = true;
      if (e.code === 'KeyM' && !e.repeat) P.mapPressed = true;
      if (e.code === 'KeyQ' && !e.repeat) CH.Quest.useLens('cycle');
      if (e.code === 'KeyR' && !e.repeat) CH.Game.orient();
      if (e.code === 'KeyJ' && !e.repeat) P.journalPressed = true;
      if (/^Digit[123]$/.test(e.code) && !e.repeat) CH.Quest.useLens(['ember', 'cerulean', 'rose'][Number(e.code.slice(5)) - 1]);
    });
    window.addEventListener('keyup', (e) => keys.delete(e.code));
    // A lost key-up or touch release must not move the traveller after returning.
    window.addEventListener('blur', () => {
      keys.clear();
      if (stick) up({pointerId:stick.id});
      drag = null;
      P.touchMove = P.padMove = null;
      P.touchJump = P.padJump = P.jumpPress = false;
      P.interactPressed = P.chimePressed = P.mapPressed = P.journalPressed = false;
      P.lensPress = null;
    });
    const gl = document.getElementById('gl');
    window.addEventListener('pointerdown', (e) => {
      if (!inPlay() || (e.target.closest && e.target.closest('button, .prompt'))) return;
      // People tap the thing itself, not only its label. A resting thumb on the stick does not count.
      const thumb = e.pointerType === 'touch' && e.clientX < window.innerWidth * 0.45 && e.clientY > window.innerHeight * 0.6;
      tap = thumb || e.button > 0 ? null : { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
      if (e.pointerType === 'touch') {
        P.device = 'touch';
        if (e.clientX < window.innerWidth * 0.45 && !stick) {
          stick = { id: e.pointerId, x: e.clientX, y: e.clientY };
          const el = document.getElementById('h-stick');
          el.style.left = e.clientX - 60 + 'px';
          el.style.top = e.clientY - 60 + 'px';
          el.style.bottom = 'auto';
          return;
        }
      } else P.device = 'mouse';
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    window.addEventListener('pointermove', (e) => {
      if (stick && e.pointerId === stick.id) {
        const dx = U.clamp((e.clientX - stick.x) / 50, -1, 1);
        const dy = U.clamp((e.clientY - stick.y) / 50, -1, 1);
        P.touchMove = { x: dx, y: -dy };
        document.getElementById('h-knob').style.transform = 'translate(' + dx * 34 + 'px,' + dy * 34 + 'px)';
      } else if (drag && e.pointerId === drag.id) {
        const sp = 0.0055 * CH.Save.settings.lookSpeed;
        P.yaw -= (e.clientX - drag.x) * sp;
        P.pitch = U.clamp(P.pitch + (e.clientY - drag.y) * sp * (CH.Save.settings.invertY ? -1 : 1), -0.2, 1.15);
        drag.x = e.clientX;
        drag.y = e.clientY;
        P.lastLook = CH.G.uTime.value;
      }
    });
    /* A press on the world far from anything does nothing. After two, say how to get there (twice at most). */
    let idle = 0;
    let idleAt = -99;
    let told = 0;
    const idlePress = () => {
      const now = CH.G.uTime.value;
      idle = now - idleAt < 12 ? idle + 1 : 1;
      idleAt = now;
      if (idle < 2 || told > 1) return;
      idle = 0;
      told++;
      CH.UI.toast(CH.t(P.device === 'touch' ? 'pressTouch' : 'pressMouse'), 4800);
    };
    const up = (e) => {
      if (tap && e.type === 'pointerup' && e.pointerId === tap.id && performance.now() - tap.t < 300 &&
        Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 10 && inPlay()) {
        if (CH.Game.prompt?.action) P.interactPressed = true;
        else idlePress();
      }
      tap = null;
      if (stick && e.pointerId === stick.id) {
        stick = null;
        P.touchMove = null;
        document.getElementById('h-knob').style.transform = '';
        const el = document.getElementById('h-stick');
        el.style.left = '';
        el.style.top = '';
        el.style.bottom = '';
      }
      if (drag && e.pointerId === drag.id) drag = null;
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    gl.addEventListener('wheel', (e) => {
      if (!inPlay()) return;
      P.dist = U.clamp(P.dist + Math.sign(e.deltaY) * 1.2, 5, 22);
    }, { passive: true });
    window.addEventListener('contextmenu', (e) => {
      if (inPlay()) e.preventDefault();
    });
    const tb = (id, down, upFn) => {
      const el = document.getElementById(id);
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        down();
      });
      if (upFn) {
        el.addEventListener('pointerup', upFn);
        el.addEventListener('pointercancel', upFn);
        el.addEventListener('pointerleave', upFn);
      }
    };
    tb('b-t-jump', () => {
      P.jumpPress = true;
      P.touchJump = true;
    }, () => (P.touchJump = false));
    tb('b-t-chime', () => (P.chimePressed = true));
    tb('b-t-lens', () => CH.Quest.useLens('cycle'));
  };

  let deniedUntil = 0;
  P.pollPad = (seconds = 1 / 60) => {
    let pad = null;
    // An embedded browser may deny this API. Keep keyboard and touch responsive.
    if (performance.now() >= deniedUntil) {
      try {
        for (const p of navigator.getGamepads?.() || []) {
          if (p?.connected) { pad = p; break; }
        }
      } catch {
        deniedUntil = performance.now() + 2000;
      }
    }
    const out = { up: false, down: false, left: false, right: false, a: false, b: false, start: false, any: false };
    if (!pad) {
      const wasActive = P.device === 'pad' && P.padConnected;
      P.padMove = null;
      P.padJump = false;
      P.padPrev = P.padAxPrev = null;
      P.padConnected = false;
      if (wasActive) {
        P.device = CH.flags.touch ? 'touch' : 'mouse';
        if (inPlay()) CH.Game.pause();
      }
      return out;
    }
    P.padConnected = true;
    const b = pad.buttons.map((x) => x.pressed);
    const prev = P.padPrev || [];
    const edge = (i) => b[i] && !prev[i];
    const ax = pad.axes[0] || 0;
    const ay = pad.axes[1] || 0;
    const prevAx = P.padAxPrev || [0, 0];
    out.up = edge(12) || (ay < -0.6 && prevAx[1] >= -0.6);
    out.down = edge(13) || (ay > 0.6 && prevAx[1] <= 0.6);
    out.left = edge(14) || (ax < -0.6 && prevAx[0] >= -0.6);
    out.right = edge(15) || (ax > 0.6 && prevAx[0] <= 0.6);
    // Sailing needs a held rudder, not just a single menu edge. Either stick steers; other mappings can
    // report a resting trigger on axis 2.
    const rx = pad.mapping === 'standard' ? pad.axes[2] || 0 : 0;
    const helm = Math.abs(rx) > Math.abs(ax) ? rx : ax;
    out.rudder = b[14] || b[15] ? Number(b[15]) - Number(b[14]) :
      Math.sign(helm) * U.clamp((Math.abs(helm) - 0.16) / 0.84, 0, 1);
    out.a = edge(0);
    out.b = edge(1);
    out.start = edge(9);
    out.any = b.some((x) => x) || Math.abs(ax) > 0.3 || Math.abs(ay) > 0.3;
    P.padAxPrev = [ax, ay];
    if (inPlay()) {
      const dz = (v) => (Math.abs(v) < 0.18 ? 0 : v);
      const mx = dz(ax);
      const my = dz(ay);
      const lx = dz(pad.axes[2] || 0);
      const ly = dz(pad.axes[3] || 0);
      if (mx || my || lx || ly || b.some((x) => x)) P.device = 'pad';
      P.padMove = mx || my ? { x: mx, y: -my } : null;
      if (lx || ly) {
        P.yaw -= lx * 2.4 * CH.Save.settings.lookSpeed * seconds;
        P.pitch = U.clamp(P.pitch + ly * 1.6 * CH.Save.settings.lookSpeed * seconds * (CH.Save.settings.invertY ? -1 : 1), -0.2, 1.15);
        P.lastLook = CH.G.uTime.value;
      }
      if (edge(0)) {
        if (CH.Game.prompt && CH.Game.prompt.action) P.interactPressed = true;
        else P.jumpPress = true;
      }
      P.padJump = b[0];
      if (edge(2)) P.chimePressed = true;
      if (edge(3)) P.mapPressed = true;
      if (edge(4)) CH.Quest.useLens('cycle');
      if (edge(5)) CH.Game.orient();
      if (edge(8)) P.journalPressed = true;
    }
    P.padPrev = b;
    return out;
  };

  /* ---------- the Wanderer ---------- */
  const SCARF = 26;
  P.init = () => {
    const g = new THREE.Group();
    const M = CH.Mat;
    // Faceted travelling mantle: a deep folded hem, luminous shoulder clasp,
    // a cowl which reads in silhouette and two pleats that open when gliding.
    const cloth = M.edge({ color: '#b9cbff', glow: 1.15, width: 1.2, fres: 0.6, fill: '#181635', noFog: true });
    const enamel = M.edge({ color: '#ffefd9', glow: 1.9, fres: 0.5, fill: '#987143', noFog: true });
    const seam = M.edge({ color: '#ffe09e', glow: 1.6, fres: 0.3, fill: '#362454', noFog: true });
    const cloak = new THREE.Mesh(M.bary(new THREE.CylinderGeometry(0.31, 0.82, 1.62, 8), true), cloth);
    cloak.position.y = 1.16;
    const head = new THREE.Mesh(M.bary(new THREE.DodecahedronGeometry(0.47, 0), true),
      M.edge({ color: '#eceaff', glow: 1.4, fres: 0.85, fill: '#39335b', noFog: true }));
    head.position.y = 2.36;
    head.scale.set(1.02, 1.12, 1);
    const collar = new THREE.Mesh(M.bary(new THREE.CylinderGeometry(0.34, 0.67, 0.38, 8), true), enamel);
    collar.position.y = 1.87;
    const lantern = new THREE.Mesh(M.bary(new THREE.OctahedronGeometry(0.18, 0)), seam);
    lantern.position.set(0, 1.57, -0.52);
    lantern.scale.y = 1.45;
    const crest = new THREE.Mesh(M.bary(new THREE.TorusGeometry(0.57, 0.026, 4, 6), true), enamel);
    crest.position.set(0, 2.48, -0.05);
    crest.rotation.x = -0.27;
    const sleeves = [];
    for (const s of [-1, 1]) {
      const sail = new THREE.Mesh(M.bary(new THREE.OctahedronGeometry(1, 0)), seam);
      sail.scale.set(0.21, 0.8, 0.28);
      sail.position.set(s * 0.53, 1.14, -0.14);
      sail.rotation.z = s * 0.28;
      const boot = new THREE.Mesh(M.bary(new THREE.OctahedronGeometry(0.18, 0)), cloth);
      boot.position.set(0.24 * s, 0.25, 0.02);
      boot.scale.set(0.84, 1.5, 1.3);
      const eye = new THREE.Mesh(M.bary(new THREE.OctahedronGeometry(0.054, 0)), enamel);
      eye.position.set(0.14 * s, 2.34, 0.427);
      eye.scale.y = 1.5;
      g.add(sail, boot, eye);
      sleeves.push({ sail, boot, s });
    }
    g.add(cloak, head, collar, lantern, crest);
    CH.R.scene.add(g);
    const sgeo = new THREE.BufferGeometry();
    sgeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SCARF * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage));
    sgeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(SCARF * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const idx = [];
    for (let i = 0; i < SCARF - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    sgeo.setIndex(idx);
    const smat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const scarf = new THREE.Mesh(sgeo, smat);
    scarf.frustumCulled = false;
    CH.R.scene.add(scarf);
    P.av = { g, cloak, head, scarf, seam, crest, sleeves, trail: [] };
    P.refreshScarf(); // A saved Aura or the Atlas can open before starting the walk.
    g.visible = false;
    scarf.visible = false;
  };

  P.place = (x, z, yaw, savedY) => {
    let ground = CH.World.height(x, z);
    if (Number.isFinite(savedY)) {
      const top = CH.World.platformTop(x, z, savedY);
      if (Number.isFinite(top) && top > ground && top <= savedY + 0.5) ground = top;
    }
    P.pos.set(x, ground + 0.05, z);
    P.grounded = true;
    P.gliding = false;
    P.landing = null;
    P.airTime = 0;
    P.vel.set(0, 0, 0);
    if (yaw !== undefined) P.yaw = P.facing = yaw;
    P.av.trail = [];
  };

  /* scarf colours: one band for every awake region, in the order of the Wheel */
  const scarfCols = [];
  P.refreshScarf = () => {
    scarfCols.length = 0;
    CH.REALMS.forEach((r) => {
      if (CH.Save.data.restored[r.id]) scarfCols.push(CH.col(r.glow));
      const note = CH.Side.outcome(r.id);
      if (note) scarfCols.push(CH.col(CH.realmById(note.hue).glow));
    });
    if (!scarfCols.length) scarfCols.push(CH.col('#ff8354'),CH.col('#ffcf81'));
    const worn = CH.Keepsakes.worn();
    CH.Keepsakes.refreshPin(worn);
    if (worn) scarfCols.push(CH.col(CH.realmById(CH.Keepsakes.hue(worn.road,worn.k)).glow));
    const hue = CH.Save.data.declared;
    const r = CH.realmById(hue);
    const tint = r ? CH.col(r.glow) : scarfCols[scarfCols.length - 1];
    P.av.seam.uniforms.uColor.value.copy(tint);
  };

  const tmp = new V();
  const fwd = new V();
  const right = new V();
  P.release = () => {
    keys.clear();
    P.mapPressed = P.interactPressed = P.chimePressed = P.journalPressed = false;
    P.touchMove = P.padMove = null;
    P.padJump = P.touchJump = P.jumpPress = false;
    stick = null;
    drag = null;
    document.getElementById('h-stick').removeAttribute('style');
    document.getElementById('h-knob').style.transform = '';
    if (P.gliding) CH.Audio.glide(0);
  };
  /* Deep water stops only the part of a step that leads into it: a slanted walk follows the shore or the edge of a pier. */
  const deep = (x, z) => CH.World.height(x, z) < W.sea - 0.2;
  function alongShore(ox, oz) {
    const e = 0.6;
    let nx = CH.World.height(ox + e, oz) - CH.World.height(ox - e, oz);
    let nz = CH.World.height(ox, oz + e) - CH.World.height(ox, oz - e);
    const slope = Math.hypot(nx, nz) || 1;
    nx /= slope;
    nz /= slope;
    const out = Math.min(0, (P.pos.x - ox) * nx + (P.pos.z - oz) * nz);
    const push = Math.min(0, P.vel.x * nx + P.vel.z * nz);
    P.pos.x += nx * (0.03 - out);
    P.pos.z += nz * (0.03 - out);
    P.vel.x -= nx * push;
    P.vel.z -= nz * push;
    if (!deep(P.pos.x, P.pos.z)) return;
    /* In a notch, where a pier meets a bank, the slope leads nowhere: turn the step until it lands on something dry. */
    const step = Math.hypot(P.pos.x - ox, P.pos.z - oz) || 0.03;
    const way = Math.atan2(P.pos.x - ox, P.pos.z - oz);
    for (const turn of [0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.57, -1.57]) {
      P.pos.x = ox + Math.sin(way + turn) * step;
      P.pos.z = oz + Math.cos(way + turn) * step;
      if (!deep(P.pos.x, P.pos.z)) return;
    }
    P.pos.x = ox;
    P.pos.z = oz;
    P.vel.x = P.vel.z = 0;
  }
  /* The edge of the deep water feels like an invisible wall. Spray shows what stops the walk; words say it twice at most. */
  const SPRAY = CH.col('#cfeeff');
  let pushing = 0;
  let warned = 0;
  let warnedAt = -99;
  function waterSays(dt) {
    /* a round pier has a rail: that says it without words */
    if (CH.Harbours.nearby(P.pos)) return;
    pushing += dt;
    if (pushing < 0.5) return;
    pushing = 0;
    const x = P.pos.x + Math.sin(P.yaw) * 0.5;
    const z = P.pos.z + Math.cos(P.yaw) * 0.5;
    for (let i = 0; i < 9 && !CH.Save.settings.reduceMotion; i++) {
      const a = Math.random() * Math.PI * 2;
      CH.FX.emit(x, Math.max(P.pos.y, W.sea) + 0.15, z, Math.sin(a) * 1.3, 2.4 + Math.random() * 1.4, Math.cos(a) * 1.3, SPRAY, 0.26, 0.6, 0, 9);
    }
    const now = CH.G.uTime.value;
    if (warned > 1 || now - warnedAt < 40) return;
    warned++;
    warnedAt = now;
    CH.UI.toast(CH.t(Math.hypot(P.pos.x, P.pos.z) < W.lakeR + 45 ? 'deepLake' : 'deepSea'), 3600);
  }
  P.update = (dt, active) => {
    if (!active) {
      if (!P.camHold && !P.camInit) P.updateCamera(dt);
      return;
    }
    const s = CH.Save.settings;
    let mx = 0;
    let my = 0;
    if (active) {
      if (keys.has('KeyW') || keys.has('ArrowUp')) my += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) my -= 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
      const tm = P.touchMove || P.padMove;
      if (tm) {
        mx = tm.x;
        my = tm.y;
      }
      if (CH.flags.autoplay) {
        const goal = CH.Game.autoGoal ? CH.Game.autoGoal() : null;
        if (goal) {
          const want = Math.atan2(goal.x - P.pos.x, goal.z - P.pos.z);
          P.yaw = U.damp(P.yaw, P.yaw + Math.atan2(Math.sin(want - P.yaw), Math.cos(want - P.yaw)), 3, dt);
          my = 1;
          if (Math.random() < 0.01) P.jumpPress = true;
        }
      }
    }
    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }
    // The first bridge and the piers are short. A walk leaves time to look at them; Shift still runs.
    const stroll = CH.Harbours.active(P.pos) || CH.Wake.leads(P.pos);
    const running = keys.has('ShiftLeft') || keys.has('ShiftRight') || CH.flags.autoplay || (len > 0.92 && !stroll);
    const speed = (running ? RUN : WALK) * Math.min(1, len);
    fwd.set(Math.sin(P.yaw), 0, Math.cos(P.yaw));
    right.set(-Math.cos(P.yaw), 0, Math.sin(P.yaw));
    tmp.set(0, 0, 0).addScaledVector(fwd, my).addScaledVector(right, mx);
    if (tmp.lengthSq() > 1e-4) tmp.normalize();
    const want = tmp.multiplyScalar(speed);
    const accel = P.grounded ? 10 : 2.5;
    P.vel.x = U.damp(P.vel.x, want.x, accel, dt);
    P.vel.z = U.damp(P.vel.z, want.z, accel, dt);

    /* jump and glide */
    const holding = keys.has('Space') || P.touchJump || P.padJump || (CH.flags.autoplay && P.airTime < 0.6);
    if (P.jumpPress && active) {
      if (P.grounded) {
        P.landing = CH.Quest.foothold(P.pos);
        P.vel.y = JUMP;
        P.grounded = false;
        CH.Audio.jump();
      }
      P.jumpPress = false;
    }
    P.gliding = !P.grounded && holding && P.vel.y < 0;
    P.vel.y -= GRAVITY * dt;
    if (P.gliding) {
      P.vel.y = Math.max(P.vel.y, -2.4);
      const gs = Math.hypot(P.vel.x, P.vel.z);
      if (gs > 0.5 && gs < 15) {
        P.vel.x *= 1 + dt * 0.6;
        P.vel.z *= 1 + dt * 0.6;
      }
    }
    CH.Audio.glide(P.gliding ? 0.5 + Math.hypot(P.vel.x, P.vel.z) / 20 : 0);

    if (P.landing) {
      const { id, goal, lens } = P.landing;
      const dx = goal.x - P.pos.x;
      const dz = goal.z - P.pos.z;
      const distance = Math.hypot(dx, dz);
      const away = distance > 0.35 && want.x * dx + want.z * dz < -2 * distance;
      if (away || CH.Quest.lens !== lens || CH.Quest.solved(id) || goal.on === false) {
        P.landing = null;
      } else {
        // Aim the horizontal part of the arc for the descending crossing of
        // the next ledge. Gravity, height checks and collision stay physical.
        const disc = P.vel.y * P.vel.y + 2 * GRAVITY * (P.pos.y - goal.top);
        const remaining = (P.vel.y + Math.sqrt(Math.max(0, disc))) / GRAVITY;
        const duration = Math.max(dt, remaining, distance / RUN);
        P.vel.x = dx / duration;
        P.vel.z = dz / duration;
      }
    }

    /* move, keep out of deep water and inside the colliders */
    const ox = P.pos.x;
    const oz = P.pos.z;
    P.pos.x += P.vel.x * dt;
    P.pos.z += P.vel.z * dt;
    CH.World.collide(P.pos, 0.7);
    if (deep(P.pos.x, P.pos.z)) {
      alongShore(ox, oz);
      if (len > 0.3 && Math.hypot(P.vel.x, P.vel.z) < speed * 0.5 && !CH.flags.autoplay) waterSays(dt);
    }
    let ground = CH.World.height(P.pos.x, P.pos.z);
    /* tower tops, and ledges that exist only through a Lens (checked before the fall, so you land from above) */
    const plat = CH.World.platformTop(P.pos.x, P.pos.z, P.pos.y);
    if (plat > ground) ground = plat;
    P.pos.y += P.vel.y * dt;
    const wasGrounded = P.grounded;
    if (P.pos.y <= ground) {
      if (!wasGrounded && P.airTime > 0.35) {
        CH.Audio.land(P.vel.y < -14);
        P.landT = 0;
        P.landHard = Math.min(1, -P.vel.y / 18);
      }
      P.pos.y = ground;
      if (P.landing) {
        P.landing = null;
        P.vel.x = 0;
        P.vel.z = 0;
      }
      P.vel.y = 0;
      P.grounded = true;
      P.airTime = 0;
    } else if (P.pos.y > ground + 0.25) {
      P.grounded = false;
      P.airTime += dt;
    } else if (P.grounded) P.pos.y = ground;

    /* face where we walk; footsteps */
    const hs = Math.hypot(P.vel.x, P.vel.z);
    if (hs > 0.4) P.facing = Math.atan2(P.vel.x, P.vel.z);
    if (P.grounded && hs > 1) {
      P.stride += dt * hs * 0.32;
      if (P.stride > 1) {
        P.stride -= 1;
        P.steps = (P.steps || 0) + 1;
        const r = Math.hypot(P.pos.x, P.pos.z);
        const realm = r > W.lakeR - 10 ? CH.REALMS[W.sector(P.pos.x, P.pos.z)] : null;
        CH.Audio.step(Math.min(1, hs / RUN), realm ? realm.land : 'bridge');
      }
    }
    // Movement is camera relative. Rotating the camera towards a strafe each
    // frame makes a held direction trace a circle, especially on a bridge.
    P.updateAvatar(dt, hs);
    if (!P.camHold) P.updateCamera(dt);
  };

  const camTarget = new V();
  const camPos = new V();
  P.updateCamera = (dt) => {
    const cam = CH.R.camera;
    camTarget.set(P.pos.x, P.pos.y + 2.3, P.pos.z);
    const cp = Math.cos(P.pitch);
    const dx = -Math.sin(P.yaw) * cp;
    const dy = Math.sin(P.pitch);
    const dz = -Math.cos(P.yaw) * cp;
    /* pull the camera in front of anything standing between it and the walker */
    let dist = P.dist;
    for (let s = 1; s <= 8; s++) {
      const d = (P.dist * s) / 8;
      if (CH.World.blocked(camTarget.x + dx * d, camTarget.z + dz * d, camTarget.y + dy * d)) {
        dist = Math.max(2.2, d - 1.2);
        break;
      }
    }
    /* never inside a harbour house: stop in front of it or, with your back to its wall, look in from behind through the window */
    const indoors = (d) => CH.Lanterns.indoors(camTarget.x + dx * d, camTarget.y + dy * d, camTarget.z + dz * d);
    if (indoors(dist)) {
      let near = dist;
      while (near > 3 && indoors(near)) near -= 0.4;
      if (near > 3) dist = near;
      else while (dist < 26 && indoors(dist)) dist += 0.4;
    }
    P.camDist = U.damp(P.camDist || dist, dist, dist < (P.camDist || dist) ? 20 : 3, dt);
    if (indoors(P.camDist)) P.camDist = dist;
    /* close behind the walker, look over the cowl: the figure must not cover the way ahead */
    camTarget.y += 1.7 * U.clamp(1 - P.camDist / Math.min(P.dist, 7), 0, 1);
    camPos.set(camTarget.x + dx * P.camDist, camTarget.y + dy * P.camDist, camTarget.z + dz * P.camDist);
    /* from a pier the camera stays above its deck, also where it hangs over the water */
    const g = Math.max(CH.World.height(camPos.x, camPos.z), CH.Harbours.active(P.pos) ? CH.Harbours.level : W.sea) + 1.2;
    if (camPos.y < g) camPos.y = g;
    if (!P.camInit) {
      cam.position.copy(camPos);
      P.camInit = true;
    } else {
      cam.position.lerp(camPos, 1 - Math.exp(-dt * 10));
      /* to the other side of a house it is a cut, not a flight through the rooms */
      if (CH.Lanterns.indoors(cam.position.x, cam.position.y, cam.position.z)) cam.position.copy(camPos);
    }
    cam.up.set(0, 1, 0);
    cam.lookAt(camTarget);
  };

  P.updateAvatar = (dt, hs) => {
    const av = P.av;
    const t = CH.G.uTime.value;
    const calm = CH.Save.settings.reduceMotion ? 0.4 : 1;
    const bob = P.grounded ? Math.abs(Math.sin(P.stride * Math.PI)) * 0.12 * Math.min(1, hs / 6) * calm : 0;
    av.g.position.set(P.pos.x, P.pos.y + bob + Math.sin(t * 2) * 0.03, P.pos.z);
    av.g.rotation.y = P.facing;
    av.cloak.rotation.x = U.damp(av.cloak.rotation.x, Math.min(0.35, hs * 0.025) * (P.gliding ? 1.4 : 1), 6, dt);
    av.cloak.scale.x = av.cloak.scale.z = U.damp(av.cloak.scale.x, P.gliding ? 1.6 : 1, 6, dt);
    /* a sway from foot to foot, a squash when you land, a stretch on the way up */
    P.landT = (P.landT === undefined ? 9 : P.landT) + dt;
    const foot = (P.steps || 0) % 2 ? 1 : -1;
    const sway = P.grounded ? foot * Math.sin(P.stride * Math.PI) * 0.07 * Math.min(1, hs / 6) * calm : 0;
    av.g.rotation.z = U.damp(av.g.rotation.z, sway, 12, dt);
    const squash = Math.exp(-P.landT * 12) * (0.1 + 0.12 * (P.landHard || 0));
    const stretch = !P.grounded && P.vel.y > 3 ? 0.07 : 0;
    av.cloak.scale.y = U.damp(av.cloak.scale.y, 1 - squash + stretch, 18, dt);
    av.crest.rotation.z = Math.PI / 6 + Math.sin(t * 0.8) * 0.1 * calm;
    av.head.rotation.y = Math.sin(t * 1.5) * 0.08 * calm;
    av.seam.uniforms.uGlow.value = 1.45 + CH.G.uPulse.value * 0.42;
    for (const { sail, boot, s } of av.sleeves) {
      const phase = Math.sin(P.stride * Math.PI) * foot * s;
      boot.position.z = P.grounded ? phase * Math.min(0.34, hs * 0.04) : -0.15;
      boot.position.y = 0.25 + (P.grounded ? Math.max(0, phase) * 0.16 * Math.min(1, hs / 6) : 0);
      sail.position.x = U.damp(sail.position.x, s * (P.gliding ? 1.05 : 0.54), 9, dt);
      sail.rotation.z = U.damp(sail.rotation.z, s * (P.gliding ? 1.48 : 0.28 + phase * 0.06), 9, dt);
      sail.scale.y = U.damp(sail.scale.y, P.gliding ? 1.28 : 0.8, 9, dt);
      sail.position.z = -0.14 - Math.min(0.27, hs * 0.02) + phase * 0.1 * calm;
    }

    /* scarf: a ribbon through the last positions of the neck */
    const neck = tmp.set(P.pos.x, P.pos.y + 1.95 + bob, P.pos.z);
    const tr = av.trail;
    // Take samples relative to the previous anchor, not the previous frame.
    // Otherwise the ribbon never grows on a high-refresh display.
    if (tr.length < 2 || tr[1].distanceTo(neck) > 0.18) {
      tr.unshift(tr.length === SCARF ? tr.pop().copy(neck) : neck.clone());
    } else tr[0].copy(neck);
    const pos = av.scarf.geometry.attributes.position;
    const col = av.scarf.geometry.attributes.color;
    const cam = CH.R.camera.position;
    const side = new V();
    const dir = new V();
    for (let i = 0; i < SCARF; i++) {
      const p = tr[Math.min(i, tr.length - 1)] || neck;
      const q = tr[Math.min(i + 1, tr.length - 1)] || p;
      dir.subVectors(p, q);
      if (dir.lengthSq() < 1e-6) dir.set(Math.sin(P.facing), 0, Math.cos(P.facing));
      side.subVectors(cam, p).cross(dir).normalize();
      const k = i / (SCARF - 1);
      const w = 0.21 * (1 - k * 0.78);
      const slack = CH.Save.settings.reduceMotion ? 0 : Math.sin(t*3.6+i*.43)*.12*k;
      const sag = k*k*.48+slack;
      const wind = k*(.61+Math.max(0,1-hs/4)*.72);
      const rx = p.x+Math.cos(P.facing)*wind;
      const rz = p.z-Math.sin(P.facing)*wind;
      pos.setXYZ(i * 2,rx+side.x*w,p.y+side.y*w-sag,rz+side.z*w);
      pos.setXYZ(i * 2 + 1,rx-side.x*w,p.y-side.y*w-sag,rz-side.z*w);
      const c = scarfCols[Math.min(scarfCols.length - 1, Math.floor(k * scarfCols.length))];
      const fade = (1 - k * 0.85) * 0.85;
      col.setXYZ(i * 2, c.r * fade, c.g * fade, c.b * fade);
      col.setXYZ(i * 2 + 1, c.r * fade, c.g * fade, c.b * fade);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
  };

  P.show = (on) => {
    P.av.g.visible = on;
    P.av.scarf.visible = on;
  };
})();
