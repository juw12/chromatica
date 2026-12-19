/* Chromatica core: namespace, maths helpers, save data, settings, events. */
(() => {
  'use strict';
  const CH = window.CH = window.CH || {};
  CH.VERSION = '1.0.0';
  CH.BUILD = 1;

  const U = CH.U = {
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    smooth: (t) => t * t * (3 - 2 * t),
    easeOut: (t) => 1 - Math.pow(1 - t, 3),
    easeInOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    damp: (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt)),
    rng(seed) {
      let s = seed >>> 0;
      return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    },
    hash(str) {
      let h = 2166136261;
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return h >>> 0;
    },
    pick: (r, arr) => arr[Math.floor(r() * arr.length) % arr.length],
    score: (n) => String(Math.max(0, Math.floor(n))).padStart(7, '0'),
    plural: (n, one, many) => (n === 1 ? one : many),
  };

  /* sRGB hex -> linear THREE.Color (the post pass does the final tone map and gamma) */
  CH.col = (hex) => new THREE.Color(hex).convertSRGBToLinear();
  CH.vec3 = (hex) => {
    const c = CH.col(hex);
    return new THREE.Vector3(c.r, c.g, c.b);
  };

  /* Tiny event bus */
  const listeners = {};
  CH.on = (name, fn) => {
    (listeners[name] = listeners[name] || []).push(fn);
  };
  CH.emit = (name, data) => {
    (listeners[name] || []).forEach((fn) => fn(data));
  };

  /* Device facts */
  const params = new URLSearchParams(location.search);
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  const small = Math.min(screen.width, screen.height) < 820;
  CH.flags = {
    params,
    touch: coarse || 'ontouchstart' in window,
    phone: coarse && small,
    reducedMotion: window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches,
    autoplay: params.has('autoplay'),
    mute: params.has('mute'),
    speed: Math.max(0.25, Math.min(8, parseFloat(params.get('speed') || '1') || 1)),
    test: params.has('test'),
  };

  /* Save data: one JSON object in localStorage */
  const KEY = 'chromatica.save.v1';
  const defaults = () => ({
    v: 1,
    settings: {
      music: 0.8,
      sfx: 0.8,
      lang: (navigator.language || 'en').toLowerCase().startsWith('id') ? 'id' : 'en',
      quality: 'auto',
      reduceMotion: !!CH.flags.reducedMotion,
      reduceFlash: false,
      assist: true,
      autoFire: false,
      difficulty: 'vivid',
      glyphs: true,
    },
    tutorialSeen: false,
    unlocked: 1,
    realms: {},
    answers: {},
    aura: null,
    lastRealm: 0,
    seconds: 0,
  });

  const Save = (CH.Save = {
    data: defaults(),
    load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          const base = defaults();
          this.data = Object.assign(base, parsed);
          this.data.settings = Object.assign(base.settings, parsed.settings || {});
        }
      } catch (err) {
        this.data = defaults();
      }
      return this.data;
    },
    save() {
      try {
        localStorage.setItem(KEY, JSON.stringify(this.data));
      } catch (err) {
        /* private mode or full storage: the game still plays */
      }
    },
    reset() {
      const lang = this.data.settings.lang;
      this.data = defaults();
      this.data.settings.lang = lang;
      this.save();
    },
    get settings() {
      return this.data.settings;
    },
    realm(id) {
      return this.data.realms[id] || { best: 0, rank: '', cleared: false, plays: 0 };
    },
    setRealm(id, patch) {
      this.data.realms[id] = Object.assign(this.realm(id), patch);
      this.save();
    },
  });
  Save.load();
})();
