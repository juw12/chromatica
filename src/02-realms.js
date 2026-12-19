/* Chromatica realms: the twelve archetypes as places, keys and fights, plus the wave script for each. */
(() => {
  'use strict';
  const CH = window.CH;
  const U = CH.U;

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

  /* Twelve realms, ordered around the colour wheel; keys follow the circle of fifths. */
  const R = (o) => o;
  const REALMS = [
    R({ id: 'ray', name: 'Ray', main: '#ffd36e', acc: '#ff8a3d', top: '#100c1c', hor: '#6a4228', fog: '#2a1c18',
      key: 0, mode: 'lydian', bpm: 116, prog: [0, 1, 5, 4], motif: 'pillars', ground: 'dunes', sig: 'vee',
      sound: { pad: 'sawtooth', padCut: 1500, arp: [0, 1, 2, 3, 2, 1, 2, 3], arpWave: 'triangle', kit: 'soft', bass: 'pulse', swing: 0, bell: 'glass' },
      boss: { shape: 'sun', layout: 'ring', segs: 8, core: 8, attacks: ['volley', 'spiral'] } }),
    R({ id: 'citrine', name: 'Citrine', main: '#f7e03c', acc: '#a8e05a', top: '#0c120c', hor: '#56561a', fog: '#1e2010',
      key: 7, mode: 'ionian', bpm: 124, prog: [0, 4, 5, 3], motif: 'hex', ground: 'hex', sig: 'hex',
      sound: { pad: 'square', padCut: 1300, arp: [0, 2, 1, 3, 0, 2, 1, 3], arpWave: 'square', kit: 'punch', bass: 'offbeat', swing: 0.08, bell: 'pluck' },
      boss: { shape: 'hive', layout: 'double', segs: 12, core: 9, attacks: ['volley', 'minions', 'spiral'] } }),
    R({ id: 'ember', name: 'Ember', main: '#ff5a1f', acc: '#ffb020', top: '#140706', hor: '#6a200e', fog: '#2a0e08',
      key: 2, mode: 'harmonic', bpm: 132, prog: [0, 5, 6, 4], motif: 'embers', ground: 'lava', sig: 'streak',
      sound: { pad: 'sawtooth', padCut: 1800, arp: [0, 1, 2, 1, 3, 2, 1, 0], arpWave: 'sawtooth', kit: 'punch', bass: 'roll', swing: 0, bell: 'pluck' },
      boss: { shape: 'flame', layout: 'crown', segs: 9, core: 10, attacks: ['volley', 'beam', 'spiral'] } }),
    R({ id: 'rose', name: 'Rose', main: '#ff5c8a', acc: '#ffb3c7', top: '#16070d', hor: '#62203a', fog: '#2a0e18',
      key: 9, mode: 'ionian', bpm: 104, prog: [0, 2, 5, 3], motif: 'petals', ground: 'waves', sig: 'petals',
      sound: { pad: 'triangle', padCut: 1600, arp: [0, 1, 2, 3, 4, 3, 2, 1], arpWave: 'triangle', kit: 'soft', bass: 'half', swing: 0.12, bell: 'glass' },
      boss: { shape: 'rose', layout: 'petals', segs: 10, core: 10, attacks: ['spiral', 'volley', 'minions'] } }),
    R({ id: 'bloom', name: 'Bloom', main: '#f04bd0', acc: '#ff9df0', top: '#140716', hor: '#561c5a', fog: '#26102a',
      key: 4, mode: 'lydian', bpm: 120, prog: [0, 3, 4, 5], motif: 'flowers', ground: 'dunes', sig: 'bloomers',
      sound: { pad: 'square', padCut: 1400, arp: [0, 2, 4, 2, 1, 3, 4, 3], arpWave: 'square', kit: 'punch', bass: 'offbeat', swing: 0.1, bell: 'bell' },
      boss: { shape: 'flower', layout: 'bloom', segs: 10, core: 11, attacks: ['minions', 'spiral', 'volley'] } }),
    R({ id: 'violet', name: 'Violet', main: '#a066ff', acc: '#e0c8ff', top: '#0d0717', hor: '#3e2470', fog: '#1c1230',
      key: 11, mode: 'dorian', bpm: 128, prog: [0, 3, 6, 4], motif: 'storm', ground: 'grid', sig: 'storm',
      sound: { pad: 'sawtooth', padCut: 1200, arp: [0, 3, 1, 2, 0, 3, 2, 1], arpWave: 'sawtooth', kit: 'punch', bass: 'roll', swing: 0, bell: 'bell' },
      boss: { shape: 'storm', layout: 'crown', segs: 10, core: 12, attacks: ['beam', 'volley', 'spiral'] } }),
    R({ id: 'indigo', name: 'Indigo', main: '#5b5bff', acc: '#9fa8ff', top: '#05051a', hor: '#1e2066', fog: '#0e0e2a',
      key: 6, mode: 'aeolian', bpm: 110, prog: [0, 5, 2, 6], motif: 'rings', ground: 'grid', sig: 'orbit',
      sound: { pad: 'sawtooth', padCut: 900, arp: [0, 1, 2, 3, 2, 3, 1, 2], arpWave: 'triangle', kit: 'soft', bass: 'half', swing: 0, bell: 'glass' },
      boss: { shape: 'eye', layout: 'atom', segs: 12, core: 12, attacks: ['spiral', 'beam', 'minions'] } }),
    R({ id: 'cerulean', name: 'Cerulean', main: '#38b6ff', acc: '#bdebff', top: '#04111f', hor: '#145276', fog: '#0a2236',
      key: 1, mode: 'ionian', bpm: 112, prog: [0, 3, 5, 4], motif: 'sky', ground: 'ocean', sig: 'sine',
      sound: { pad: 'triangle', padCut: 1700, arp: [0, 2, 1, 3, 2, 4, 3, 2], arpWave: 'triangle', kit: 'soft', bass: 'pulse', swing: 0.06, bell: 'glass' },
      boss: { shape: 'wave', layout: 'serpent', segs: 12, core: 12, attacks: ['volley', 'spiral', 'beam'] } }),
    R({ id: 'teal', name: 'Teal', main: '#1ed8c0', acc: '#9cfff0', top: '#031313', hor: '#0e5250', fog: '#062624',
      key: 8, mode: 'dorian', bpm: 108, prog: [0, 3, 0, 6], motif: 'kelp', ground: 'ocean', sig: 'school',
      sound: { pad: 'sine', padCut: 1400, arp: [0, 1, 2, 1, 3, 2, 1, 2], arpWave: 'sine', kit: 'tribal', bass: 'half', swing: 0.14, bell: 'bell' },
      boss: { shape: 'jelly', layout: 'tentacles', segs: 12, core: 13, attacks: ['minions', 'spiral', 'volley'] } }),
    R({ id: 'jade', name: 'Jade', main: '#3be08a', acc: '#c8ffb0', top: '#041108', hor: '#14522e', fog: '#082414',
      key: 3, mode: 'ionian', bpm: 100, prog: [0, 3, 4, 0], motif: 'crystals', ground: 'dunes', sig: 'rise',
      sound: { pad: 'triangle', padCut: 1500, arp: [0, 2, 4, 2, 0, 2, 4, 5], arpWave: 'triangle', kit: 'tribal', bass: 'pulse', swing: 0.1, bell: 'glass' },
      boss: { shape: 'crystal', layout: 'tree', segs: 12, core: 13, attacks: ['beam', 'minions', 'spiral'] } }),
    R({ id: 'stone', name: 'Stone', main: '#cfc6ba', acc: '#ffe2b8', top: '#0d0c0b', hor: '#423d37', fog: '#1e1c1a',
      key: 10, mode: 'phrygian', bpm: 96, prog: [0, 1, 0, 6], motif: 'monoliths', ground: 'grid', sig: 'cross',
      sound: { pad: 'sawtooth', padCut: 800, arp: [0, 0, 2, 0, 1, 0, 2, 3], arpWave: 'square', kit: 'heavy', bass: 'half', swing: 0, bell: 'pluck' },
      boss: { shape: 'golem', layout: 'golem', segs: 12, core: 15, attacks: ['volley', 'beam', 'minions'] } }),
    R({ id: 'dusk', name: 'Dusk', main: '#7f8fd9', acc: '#ff9e7a', top: '#06071a', hor: '#40264a', fog: '#140e1e',
      key: 5, mode: 'aeolian', bpm: 104, prog: [0, 5, 3, 4], motif: 'moon', ground: 'waves', sig: 'twilight',
      sound: { pad: 'sawtooth', padCut: 1100, arp: [0, 1, 2, 3, 4, 3, 2, 1], arpWave: 'triangle', kit: 'soft', bass: 'pulse', swing: 0.08, bell: 'bell' },
      boss: { shape: 'eclipse', layout: 'halo', segs: 14, core: 16, attacks: ['spiral', 'beam', 'minions', 'volley'] } }),
  ];
  const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  REALMS.forEach((r, i) => {
    r.index = i;
    r.numeral = NUMERALS[i];
    r.keyName = KEYS[r.key] + ' ' + (MODE_NAMES[r.mode] || r.mode);
    r.speed = 15 + r.bpm / 14;
  });
  CH.REALMS = REALMS;
  CH.realmById = (id) => REALMS.find((r) => r.id === id);

  /* Sections, in bars: intro 0-3, three movements of 16 bars, then the Hollow (boss). */
  CH.SECTIONS = [
    { start: 0, end: 4, key: 'intro' },
    { start: 4, end: 20, key: 'movement1' },
    { start: 20, end: 36, key: 'movement2' },
    { start: 36, end: 52, key: 'movement3' },
    { start: 52, end: 9999, key: 'finale' },
  ];
  CH.BOSS_BAR = 52;
  CH.sectionAt = (bar) => {
    for (let i = CH.SECTIONS.length - 1; i >= 0; i--) if (bar >= CH.SECTIONS[i].start) return i;
    return 0;
  };

  const DIFF = {
    calm: { dens: 0.72, shots: 0.5, shotSpeed: 0.75, hp: 1 },
    vivid: { dens: 1, shots: 1, shotSpeed: 1, hp: 1 },
    prismatic: { dens: 1.3, shots: 1.55, shotSpeed: 1.2, hp: 1.25 },
  };
  CH.DIFF = DIFF;

  /* Wave script: deterministic per realm and difficulty, so a retry plays the same notes. */
  CH.buildScript = (realm, diffName) => {
    const d = DIFF[diffName] || DIFF.vivid;
    const i = realm.index;
    const dens = d.dens * (0.82 + 0.035 * i);
    const r = U.rng(U.hash(realm.id + ':' + diffName));
    const ev = [];
    const add = (bar, beat, kind, extra) =>
      ev.push(Object.assign({ bar, beat, kind, seed: Math.floor(r() * 1e9), side: r() < 0.5 ? -1 : 1, dens }, extra || {}));

    const shooters = i === 0 ? ['vee', 'line'] : ['lancers'];
    const poolA = ['line', 'vee', 'ring', 'column', 'scatter', realm.sig];
    const poolB = ['ring', 'helix', 'vee', 'shells', 'bloomers', realm.sig, realm.sig].concat(shooters);
    const poolC = ['helix', 'ring', 'bloomers', 'shells', 'column', realm.sig, realm.sig].concat(shooters, shooters);
    add(2, 0, 'line', { n: 5 });
    for (let bar = 4; bar < CH.BOSS_BAR; bar += 2) {
      const sec = bar < 20 ? 0 : bar < 36 ? 1 : 2;
      const pool = [poolA, poolB, poolC][sec];
      let kind = U.pick(r, pool);
      if (i === 0 && bar < 12) kind = U.pick(r, ['line', 'vee', 'column']);
      if (i === 0 && bar === 20) kind = 'lancers';
      add(bar, 0, kind);
      if (sec >= 1 && r() < 0.3 * dens) add(bar + 1, 0, U.pick(r, ['scatter', 'line', 'column']));
      if (sec === 2 && r() < 0.45 * dens) add(bar + 1, 2, U.pick(r, [realm.sig, 'vee', 'helix', i > 0 ? 'lancers' : 'line']));
    }
    [9, 25, 41].forEach((b) => add(b, 2, 'shard'));
    [15, 31, 47].forEach((b) => add(b, 2, 'orb'));
    add(44, 0, 'sentinel');
    ev.sort((a, b) => a.bar - b.bar || a.beat - b.beat);
    return ev;
  };
})();
