/* Chromatica core: namespace, maths helpers, save data, settings, events. */
(() => {
  'use strict';
  const CH = window.CH = window.CH || {};
  CH.VERSION = '4.0.0-preview.8';
  CH.BUILD = 25;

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
  const SAVE_SLOT = 'chromatica.save.v2'; /* the name of the save in localStorage (not a secret) */
  const defaults = () => ({
    v: 2,
    settings: {
      music: 0.8,
      sfx: 0.8,
      lang: (navigator.language || 'en').toLowerCase().startsWith('id') ? 'id' : 'en',
      quality: 'auto',
      reduceMotion: !!CH.flags.reducedMotion,
      reduceFlash: false,
      glyphs: true,
      invertY: false,
      lookSpeed: 1,
      lensStrength: 1,
      textSpeed: 1,
    },
    started: false,
    tutorialSeen: false,
    pos: null,
    yaw: 0,
    motes: {},
    restored: {},
    answers: {},
    seen: {},
    aura: null,
    finale: false,
    seconds: 0,
    prologue: false,
    declaredOnce: false,
    trail: null,
    restingLens: null,
    echoes: {},
    listening: {},
    declared: null,
    acts: [],
    trust: { bara: 20, tirta: 20, kasih: 20 },
    lenses: [],
    strain: 0,
    lensTime: {},
    puzzles: {},
    joined: {},
    together: {},
    enc: {},
    encSeen: {},
    storyOrder: [],
    camp: null,
    side: {},
    small: {},
    lensSeen: [],
    scenes: {},
    murk: {},
    runs: 1,
    lastAura: null,
    fit: null,
    keepsake: null,
    lensSwitches: 0,
    lensUsed: {},
    havens: {},
    guestLight: null,
    harbourRoute: null,
    crossed: false,
    bridgeNotes: 0,
    waystars: {},
    guiding: null,
    roadPin: null,
    merits: {},
    showCrown: true,
    ferryHome: false,
  });

  // A rolling prior journey only. The separately managed Garden is never put in this slot.
  const PREVIOUS = SAVE_SLOT + '.previous';
  let lastGood = null;
  const isRecord = value => !!value && typeof value === 'object' && !Array.isArray(value);
  function decode(raw) {
    if (!raw) return null;
    let parsed;
    try { parsed=JSON.parse(raw); } catch { return null; }
    if (!isRecord(parsed) || (parsed.v ?? 2)!==2 || !isRecord(parsed.settings) || typeof parsed.started!=='boolean') return null;
    const base=defaults();
    const d={};
    for (const [key,fallback] of Object.entries(base)) {
      const value=Object.hasOwn(parsed,key) ? parsed[key] : fallback;
      if (Array.isArray(fallback) && !Array.isArray(value)) return null;
      if (isRecord(fallback) && !isRecord(value)) return null;
      if (typeof fallback==='number' && !Number.isFinite(value)) return null;
      if (typeof fallback==='boolean' && typeof value!=='boolean') return null;
      d[key]=value;
    }
    const settings=base.settings;
    for (const [k,v] of Object.entries(parsed.settings)) {
      if (!Object.hasOwn(settings,k) || typeof v!==typeof settings[k]) continue;
      if (typeof v==='number' && !Number.isFinite(v)) continue;
      settings[k]=v;
    }
    if (!['auto','high','balanced','battery'].includes(settings.quality)) settings.quality='auto';
    if (!['en','id'].includes(settings.lang)) settings.lang='en';
    settings.music=U.clamp(settings.music,0,1);
    settings.sfx=U.clamp(settings.sfx,0,1);
    settings.lookSpeed=U.clamp(settings.lookSpeed,0.3,3);
    settings.lensStrength=U.clamp(settings.lensStrength,0,2);
    settings.textSpeed=U.clamp(settings.textSpeed,0,4);
    d.settings=settings;
    const lens=v=>['ember','cerulean','rose'].includes(v);
    if (!lens(d.roadPin)) d.roadPin=null;
    if (!lens(d.restingLens)) d.restingLens=null;
    if (!Number.isInteger(d.bridgeNotes) || d.bridgeNotes < 0 || d.bridgeNotes > 7) d.bridgeNotes=0;
    const {MOMENTS,IDS}=CH.Colours;
    const ids=new Set();
    for (const a of d.acts) {
      if (!isRecord(a) || !Number.isInteger(a.i) || !Number.isInteger(a.k) || !MOMENTS[a.i]?.o[a.k] || ids.has(a.i)) return null;
      ids.add(a.i);
    }
    if (d.pos!==null && (!Array.isArray(d.pos) || d.pos.length!==3 || !d.pos.every(Number.isFinite) || Math.hypot(d.pos[0],d.pos[2])>650)) return null;
    if (d.declared!==null && !IDS.includes(d.declared)) return null;
    if (d.trail!=='prism' && !IDS.includes(d.trail)) d.trail=null;
    if (Object.values(d.motes).some(a=>!Array.isArray(a)) || Object.values(d.encSeen).some(a=>!Array.isArray(a))) return null;
    if (Object.values(d.side).some(v=>!isRecord(v)) || (d.side.map?.marks && !Array.isArray(d.side.map.marks))) return null;
    for (const result of [d.aura,d.lastAura]) {
      if (result && (!IDS.includes(result.top) || !IDS.includes(result.second))) return null;
    }
    for (const who of Object.keys(base.trust)) {
      if (!Number.isFinite(d.trust[who])) d.trust[who]=base.trust[who];
    }
    d.lenses=d.lenses.filter(lens);
    d.storyOrder=d.storyOrder.filter(lens);
    return d;
  }
  const Save = (CH.Save = {
    data: defaults(),
    notice: '',
    notify(code) {
      this.notice=code;
      const note=document.getElementById('save-warning');
      if (!note) return;
      note.hidden=!code;
      note.textContent=code ? CH.t(code) : '';
    },
    load() {
      lastGood=null;
      try {
        const current=localStorage.getItem(SAVE_SLOT);
        const main=decode(current);
        if (main) {
          lastGood=current;
          this.data=main;
          this.notify('');
        } else {
          const backup=localStorage.getItem(PREVIOUS);
          const previous=decode(backup);
          this.data=previous || defaults();
          if (previous) lastGood=backup;
          this.notify(previous ? 'recoveredJourney' : current || backup ? 'damagedJourney' : '');
        }
      } catch {
        this.data=defaults();
        this.notify('storageOff');
      }
      return this.data;
    },
    save() {
      if (CH.Atlas) CH.Atlas.check();
      CH.Lanterns?.sync();
      // Keep damaged data intact unless a player explicitly elects to start or reset.
      if (this.notice==='damagedJourney' && !this.data.started) return false;
      try {
        const next=JSON.stringify(this.data);
        if (lastGood && next!==lastGood) {
          try { localStorage.setItem(PREVIOUS,lastGood); } catch { /* the primary has priority */ }
        }
        localStorage.setItem(SAVE_SLOT,next);
        lastGood=next;
        if (this.notice==='storageOff' || this.notice==='damagedJourney') this.notify('');
        return true;
      } catch {
        this.notify('storageOff');
        return false;
      }
    },
    reset(keep) {
      const lang = this.data.settings.lang;
      lastGood=null;
      this.data = defaults();
      this.data.settings.lang = lang;
      if (keep) Object.assign(this.data,keep);
      this.notify('');
      try {
        localStorage.removeItem(PREVIOUS);
        if (!keep) {
          localStorage.removeItem(SAVE_SLOT);
          localStorage.removeItem('chromatica.ferry.coda.v1');
        }
      } catch { this.notify('storageOff'); }
      return this.save();
    },
    get settings() {
      return this.data.settings;
    },
    motes(id) {
      if (!this.data.motes[id]) this.data.motes[id] = [false, false, false, false, false];
      return this.data.motes[id];
    },
    moteCount(id) {
      return this.motes(id).filter(Boolean).length;
    },
    restoredCount() {
      return Object.keys(this.data.restored).filter((k) => this.data.restored[k]).length;
    },
  });
})();
