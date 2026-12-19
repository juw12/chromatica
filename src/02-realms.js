/* Chromatica regions: the twelve archetypes as places on the Wheel, each with its colour, land, sky, key and spirit.
   The archetype colours are the ones from Juwen's Chromatica palette (Ray #F59E0B ... Dusk #3730A3). */
(() => {
  'use strict';
  const CH = window.CH;

  const GLYPHS = {
    ray: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    citrine: '<path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/>',
    ember: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3 0-3-.5-5.5.5-8z"/>',
    rose: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    bloom: '<circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="6.5" r="3"/><circle cx="12" cy="17.5" r="3"/><circle cx="6.5" cy="12" r="3"/><circle cx="17.5" cy="12" r="3"/>',
    violet: '<path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z"/>',
    indigo: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    cerulean: '<path d="M3 9c3-3 6 3 9 0s6-3 9 0M3 15c3-3 6 3 9 0s6-3 9 0"/>',
    teal: '<path d="M12 3c3.5 4.5 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 2.5-6.5 6-11z"/>',
    jade: '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15zM5 19l8-8"/>',
    stone: '<rect x="4.5" y="4.5" width="15" height="15" rx="1"/><path d="M4.5 12h15M12 12v7.5"/>',
    dusk: '<path d="M19 15.5A8 8 0 0 1 8.5 5 8 8 0 1 0 19 15.5z"/>',
  };
  CH.glyph = (id) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (GLYPHS[id] || '') + '</svg>';

  const MODES = {
    ionian: [0, 2, 4, 5, 7, 9, 11],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    phrygian: [0, 1, 3, 5, 7, 8, 10],
    lydian: [0, 2, 4, 6, 7, 9, 11],
    mixolydian: [0, 2, 4, 5, 7, 9, 10],
    aeolian: [0, 2, 3, 5, 7, 8, 10],
    harmonic: [0, 2, 3, 5, 7, 8, 11],
  };
  CH.MODES = MODES;
  const KEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const MODE_NAMES = { ionian: 'major', aeolian: 'minor', harmonic: 'harmonic minor' };

  /* hex helpers */
  const mixHex = (a, b, t) => {
    const pa = parseInt(a.slice(1), 16);
    const pb = parseInt(b.slice(1), 16);
    const ch = (p, s) => (p >> s) & 255;
    const m = (s) => Math.round(ch(pa, s) + (ch(pb, s) - ch(pa, s)) * t);
    return '#' + [16, 8, 0].map((s) => m(s).toString(16).padStart(2, '0')).join('');
  };
  CH.mixHex = mixHex;

  const R = (o) => o;
  const REALMS = [
    R({ id: 'ray', name: 'Ray', main: '#F59E0B', acc: '#ffd27a', top: '#120d1e', hor: '#7a4a24', fog: '#2c1d16', land: 'dunes', motif: 'pillars', ambient: 'motes', spirit: 'sun', sun: 'dawn',
      key: 0, mode: 'lydian', bpm: 92, prog: [0, 1, 5, 4], sound: { pad: 'sawtooth', padCut: 1400, arp: [0, 1, 2, 3, 2, 1, 2, 3], arpWave: 'triangle', kit: 'soft', bass: 'half', swing: 0, bell: 'glass' } }),
    R({ id: 'citrine', name: 'Citrine', main: '#EAB308', acc: '#b5e35a', top: '#0b1310', hor: '#5d5c19', fog: '#1d2010', land: 'terraces', motif: 'hex', ambient: 'fireflies', spirit: 'hive', sun: 'noon',
      key: 7, mode: 'ionian', bpm: 104, prog: [0, 4, 5, 3], sound: { pad: 'square', padCut: 1200, arp: [0, 2, 1, 3, 0, 2, 1, 3], arpWave: 'square', kit: 'soft', bass: 'offbeat', swing: 0.08, bell: 'pluck' } }),
    R({ id: 'ember', name: 'Ember', main: '#EA580C', acc: '#ffb020', top: '#150706', hor: '#6e220e', fog: '#2a0e08', land: 'ridges', motif: 'embers', ambient: 'embers', spirit: 'flame', sun: 'low',
      key: 2, mode: 'harmonic', bpm: 100, prog: [0, 5, 6, 4], sound: { pad: 'sawtooth', padCut: 1500, arp: [0, 1, 2, 1, 3, 2, 1, 0], arpWave: 'sawtooth', kit: 'tribal', bass: 'pulse', swing: 0, bell: 'pluck' } }),
    R({ id: 'rose', name: 'Rose', main: '#E11D48', acc: '#ffb3c7', top: '#16070d', hor: '#66203c', fog: '#2a0e18', land: 'rolling', motif: 'petals', ambient: 'petals', spirit: 'rose', sun: 'low',
      key: 9, mode: 'ionian', bpm: 84, prog: [0, 2, 5, 3], sound: { pad: 'triangle', padCut: 1600, arp: [0, 1, 2, 3, 4, 3, 2, 1], arpWave: 'triangle', kit: 'soft', bass: 'half', swing: 0.12, bell: 'glass' } }),
    R({ id: 'bloom', name: 'Bloom', main: '#DB2777', acc: '#ff9df0', top: '#140716', hor: '#5a1c5c', fog: '#26102a', land: 'meadow', motif: 'flowers', ambient: 'pollen', spirit: 'flower', sun: 'noon',
      key: 4, mode: 'lydian', bpm: 96, prog: [0, 3, 4, 5], sound: { pad: 'square', padCut: 1300, arp: [0, 2, 4, 2, 1, 3, 4, 3], arpWave: 'square', kit: 'soft', bass: 'offbeat', swing: 0.1, bell: 'bell' } }),
    R({ id: 'violet', name: 'Violet', main: '#7C3AED', acc: '#e0c8ff', top: '#0d0717', hor: '#40247a', fog: '#1c1230', land: 'peaks', motif: 'storm', ambient: 'lightning', spirit: 'storm', sun: 'none',
      key: 11, mode: 'dorian', bpm: 100, prog: [0, 3, 6, 4], sound: { pad: 'sawtooth', padCut: 1100, arp: [0, 3, 1, 2, 0, 3, 2, 1], arpWave: 'sawtooth', kit: 'soft', bass: 'pulse', swing: 0, bell: 'bell' } }),
    R({ id: 'indigo', name: 'Indigo', main: '#4F46E5', acc: '#a5adff', top: '#05051a', hor: '#1e2066', fog: '#0e0e2a', land: 'craters', motif: 'rings', ambient: 'nebula', spirit: 'eye', sun: 'none',
      key: 6, mode: 'aeolian', bpm: 80, prog: [0, 5, 2, 6], sound: { pad: 'sawtooth', padCut: 900, arp: [0, 1, 2, 3, 2, 3, 1, 2], arpWave: 'triangle', kit: 'soft', bass: 'half', swing: 0, bell: 'glass' } }),
    R({ id: 'cerulean', name: 'Cerulean', main: '#0284C7', acc: '#bdebff', top: '#04111f', hor: '#16557a', fog: '#0a2236', land: 'coast', motif: 'sky', ambient: 'motes', spirit: 'wave', sun: 'noon',
      key: 1, mode: 'ionian', bpm: 88, prog: [0, 3, 5, 4], sound: { pad: 'triangle', padCut: 1700, arp: [0, 2, 1, 3, 2, 4, 3, 2], arpWave: 'triangle', kit: 'soft', bass: 'pulse', swing: 0.06, bell: 'glass' } }),
    R({ id: 'teal', name: 'Teal', main: '#0D9488', acc: '#9cfff0', top: '#031313', hor: '#0e5552', fog: '#062624', land: 'shallows', motif: 'kelp', ambient: 'bubbles', spirit: 'jelly', sun: 'low',
      key: 8, mode: 'dorian', bpm: 86, prog: [0, 3, 0, 6], sound: { pad: 'sine', padCut: 1400, arp: [0, 1, 2, 1, 3, 2, 1, 2], arpWave: 'sine', kit: 'tribal', bass: 'half', swing: 0.14, bell: 'bell' } }),
    R({ id: 'jade', name: 'Jade', main: '#16A34A', acc: '#c8ffb0', top: '#041108', hor: '#15562f', fog: '#082414', land: 'hills', motif: 'crystals', ambient: 'fireflies', spirit: 'crystal', sun: 'low',
      key: 3, mode: 'ionian', bpm: 82, prog: [0, 3, 4, 0], sound: { pad: 'triangle', padCut: 1500, arp: [0, 2, 4, 2, 0, 2, 4, 5], arpWave: 'triangle', kit: 'tribal', bass: 'pulse', swing: 0.1, bell: 'glass' } }),
    R({ id: 'stone', name: 'Stone', main: '#64748B', acc: '#ffe2b8', top: '#0c0d10', hor: '#3c4350', fog: '#1a1d22', land: 'mesa', motif: 'monoliths', ambient: 'dust', spirit: 'golem', sun: 'none',
      key: 10, mode: 'phrygian', bpm: 76, prog: [0, 1, 0, 6], sound: { pad: 'sawtooth', padCut: 800, arp: [0, 0, 2, 0, 1, 0, 2, 3], arpWave: 'square', kit: 'heavy', bass: 'half', swing: 0, bell: 'pluck' } }),
    R({ id: 'dusk', name: 'Dusk', main: '#3730A3', acc: '#ff9e7a', top: '#06071a', hor: '#45274e', fog: '#140e1e', land: 'plain', motif: 'moon', ambient: 'aurora', spirit: 'eclipse', sun: 'moon',
      key: 5, mode: 'aeolian', bpm: 80, prog: [0, 5, 3, 4], sound: { pad: 'sawtooth', padCut: 1000, arp: [0, 1, 2, 3, 4, 3, 2, 1], arpWave: 'triangle', kit: 'soft', bass: 'half', swing: 0.08, bell: 'bell' } }),
  ];
  const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  REALMS.forEach((r, i) => {
    r.index = i;
    r.numeral = NUMERALS[i];
    r.keyName = KEYS[r.key] + ' ' + (MODE_NAMES[r.mode] || r.mode);
    r.ui = mixHex(r.main, '#ffffff', 0.32);
    r.glow = mixHex(r.main, '#ffffff', 0.18);
    r.angle = (i / 12) * Math.PI * 2;
  });
  CH.REALMS = REALMS;
  CH.realmById = (id) => REALMS.find((r) => r.id === id);

  /* the shape of the Wheel */
  CH.WORLD = {
    prismR: 26, lakeR: 112, landR: 520, coastR: 585, shrineR: 330, sea: -1.2,
    sector: (x, z) => {
      const a = Math.atan2(x, z);
      return ((Math.round(a / (Math.PI / 6)) % 12) + 12) % 12;
    },
  };
})();
