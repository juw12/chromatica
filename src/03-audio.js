/* Chromatica audio: a live-synthesised score. Every realm has its own key, mode, tempo and kit;
   locks and hits are notes of the chord that is playing, landed on the sixteenth-note grid. */
(() => {
  'use strict';
  const CH = window.CH;
  const U = CH.U;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  const A = (CH.Audio = {
    ctx: null,
    song: null,
    silent: 0,
    paused: false,
    intensityTarget: 0,
  });

  /* ---------- clock: the audio clock when sound runs, a game-driven clock otherwise ---------- */
  A.now = () => (A.ctx ? A.ctx.currentTime : A.silent);
  A.tick = (dt) => {
    if (!A.ctx && !A.paused) A.silent += dt * CH.flags.speed;
    if (A.ctx && A.song) A.schedule();
  };
  A.pause = (on) => {
    A.paused = on;
    if (A.ctx) {
      if (on) A.ctx.suspend();
      else A.ctx.resume();
    }
  };

  /* ---------- setup ---------- */
  A.init = () => {
    if (A.ctx || CH.flags.mute) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    let ctx;
    try {
      ctx = new AC({ latencyHint: 'interactive' });
    } catch (err) {
      return;
    }
    A.ctx = ctx;
    const g = (v) => {
      const n = ctx.createGain();
      n.gain.value = v;
      return n;
    };
    A.master = g(0.9);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 12;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.2;
    A.master.connect(comp);
    comp.connect(ctx.destination);
    A.out = comp;

    A.muffle = ctx.createBiquadFilter();
    A.muffle.type = 'lowpass';
    A.muffle.frequency.value = 20000;
    A.muffle.Q.value = 0.7;
    A.music = g(0.7);
    A.music.connect(A.muffle);
    A.muffle.connect(A.master);
    A.duck = g(1);
    A.duck.connect(A.music);
    A.drums = g(0.9);
    A.drums.connect(A.music);
    A.sfx = g(0.8);
    A.sfx.connect(A.master);

    /* reverb: a generated hall */
    const len = Math.floor(ctx.sampleRate * 2.8);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
    }
    // Return the wet sound through its own volume fader, just like the dry
    // sound. The impulses are shared, not the music/effects signal paths.
    function ambience(output) {
      const reverb = ctx.createConvolver();
      reverb.buffer = ir;
      const revOut = g(0.42);
      reverb.connect(revOut);
      revOut.connect(output);
      const delay = ctx.createDelay(2);
      delay.delayTime.value = 0.375;
      const feedback = g(0.36);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2600;
      delay.connect(filter);
      filter.connect(feedback);
      feedback.connect(delay);
      const delOut = g(0.5);
      filter.connect(delOut);
      delOut.connect(output);
      return { reverb, delay };
    }
    A.musicRoom = ambience(A.music);
    A.effectsRoom = ambience(A.sfx);
    A.delay = A.musicRoom.delay;
    A.reverb = A.musicRoom.reverb;

    const nlen = ctx.sampleRate * 2;
    A.noise = ctx.createBuffer(1, nlen, ctx.sampleRate);
    const nd = A.noise.getChannelData(0);
    for (let i = 0; i < nlen; i++) nd[i] = Math.random() * 2 - 1;

    A.applyVolumes();
    ctx.resume();
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !A.paused && ctx.state !== 'running') ctx.resume();
    });
  };

  A.applyVolumes = () => {
    if (!A.ctx) return;
    const s = CH.Save.settings;
    const t = A.ctx.currentTime;
    A.music.gain.setTargetAtTime(0.75 * s.music * s.music, t, 0.05);
    A.sfx.gain.setTargetAtTime(0.9 * s.sfx * s.sfx, t, 0.05);
  };

  /* ---------- building blocks ---------- */
  const send = (node, bus, amount) => {
    if (!amount) return;
    const s = A.ctx.createGain();
    s.gain.value = amount;
    node.connect(s);
    s.connect(bus);
  };
  const noiseHit = (t, dur, type, freq, gain, dest, q, sweepTo) => {
    const ctx = A.ctx;
    const src = ctx.createBufferSource();
    src.buffer = A.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    f.Q.value = q || 0.8;
    const gn = ctx.createGain();
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(gain, t + 0.003);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(gn);
    gn.connect(dest);
    src.start(t, Math.random() * 1.5);
    src.stop(t + dur + 0.02);
    return gn;
  };
  const tone = (t, freq, dur, o) => {
    const ctx = A.ctx;
    const osc = ctx.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (o.glideTo) osc.frequency.exponentialRampToValueAtTime(o.glideTo, t + (o.glideTime || dur));
    if (o.detune) osc.detune.value = o.detune;
    const gn = ctx.createGain();
    const a = o.attack || 0.004;
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(o.gain || 0.2, t + a);
    if (o.hold) gn.gain.setValueAtTime(o.gain || 0.2, t + a + o.hold);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let last = osc;
    if (o.cutoff) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.Q.value = o.q || 1;
      f.frequency.setValueAtTime(o.cutoff, t);
      if (o.cutoffTo) f.frequency.exponentialRampToValueAtTime(o.cutoffTo, t + (o.cutoffTime || dur));
      osc.connect(f);
      last = f;
    }
    last.connect(gn);
    const output = o.dest || A.sfx;
    const room = output === A.sfx ? A.effectsRoom : A.musicRoom;
    gn.connect(output);
    if (o.rev) send(gn, room.reverb, o.rev);
    if (o.del) send(gn, room.delay, o.del);
    osc.start(t);
    osc.stop(t + dur + 0.05);
    return gn;
  };

  /* ---------- drum kit ---------- */
  const kick = (t, vel, kit) => {
    const heavy = kit === 'heavy';
    tone(t, heavy ? 120 : 155, heavy ? 0.6 : 0.42, { glideTo: 40, glideTime: heavy ? 0.18 : 0.12, gain: 0.95 * vel, dest: A.drums });
    noiseHit(t, 0.02, 'highpass', 2200, 0.22 * vel, A.drums);
    const d = A.duck.gain;
    d.cancelScheduledValues(t);
    d.setValueAtTime(0.38, t);
    d.linearRampToValueAtTime(1, t + 0.24);
  };
  const snare = (t, vel, kit) => {
    if (kit === 'soft' || kit === 'tribal') {
      for (let i = 0; i < 3; i++) noiseHit(t + i * 0.011, 0.09 + i * 0.04, 'bandpass', 1500, 0.3 * vel, A.drums, 1.2);
    } else {
      noiseHit(t, 0.2, 'bandpass', 1900, 0.42 * vel, A.drums, 0.9);
      tone(t, 190, 0.09, { type: 'triangle', glideTo: 150, gain: 0.25 * vel, dest: A.drums });
    }
  };
  const hat = (t, vel, open) => noiseHit(t, open ? 0.24 : 0.045, 'highpass', open ? 6500 : 8200, (open ? 0.12 : 0.1) * vel, A.drums);
  const tom = (t, vel, f) => tone(t, f, 0.32, { glideTo: f * 0.6, gain: 0.45 * vel, dest: A.drums, rev: 0.15 });

  /* ---------- pitched voices ---------- */
  const bass = (t, m, dur, cut) => {
    const f = mtof(m);
    tone(t, f, dur, { type: 'sawtooth', gain: 0.22, cutoff: cut * 2.2, cutoffTo: cut * 0.6, cutoffTime: dur * 0.8, q: 5, dest: A.duck, hold: dur * 0.3 });
    tone(t, f / 2, dur, { type: 'sine', gain: 0.32, dest: A.duck, hold: dur * 0.4 });
  };
  const padChord = (t, notes, dur, s) => {
    notes.forEach((m, k) => {
      [-7, 7].forEach((det) => {
        tone(t, mtof(m), dur + 0.9, { type: s.pad, gain: 0.034, attack: 0.5, hold: dur * 0.6, cutoff: s.padCut * 0.5, cutoffTo: s.padCut, cutoffTime: dur * 0.7, detune: det + k, dest: A.duck, rev: 0.55 });
      });
    });
  };
  const arpNote = (t, m, vel, s) =>
    tone(t, mtof(m), 0.24, { type: s.arpWave, gain: 0.07 * vel, cutoff: 3200, cutoffTo: 700, cutoffTime: 0.18, q: 2, dest: A.music, del: 0.32, rev: 0.18 });
  const leadNote = (t, m, dur) =>
    tone(t, mtof(m), dur, { type: 'triangle', gain: 0.09, attack: 0.02, hold: dur * 0.5, cutoff: 2600, dest: A.music, del: 0.25, rev: 0.35 });
  const bell = (t, m, vel, kind) => {
    const f = mtof(m);
    const dest = A.sfx;
    if (kind === 'pluck') {
      tone(t, f, 0.5, { type: 'triangle', gain: 0.2 * vel, cutoff: 5000, cutoffTo: 900, cutoffTime: 0.3, dest, rev: 0.25, del: 0.15 });
      tone(t, f * 2, 0.25, { type: 'sine', gain: 0.06 * vel, dest });
    } else if (kind === 'glass') {
      tone(t, f, 1.1, { gain: 0.17 * vel, dest, rev: 0.4 });
      tone(t, f * 3, 0.5, { gain: 0.05 * vel, dest, rev: 0.4 });
      tone(t, f * 4.2, 0.18, { gain: 0.03 * vel, dest });
    } else {
      tone(t, f, 1.4, { gain: 0.16 * vel, dest, rev: 0.45 });
      tone(t, f * 2.76, 0.6, { gain: 0.06 * vel, dest, rev: 0.3 });
      tone(t, f * 5.4, 0.2, { gain: 0.025 * vel, dest });
    }
  };

  /* ---------- harmony ---------- */
  const scaleNote = (song, degree, octave) => {
    const mode = CH.MODES[song.realm.mode];
    const oct = Math.floor(degree / 7);
    const d = ((degree % 7) + 7) % 7;
    return 12 * (octave + 1) + song.realm.key + mode[d] + 12 * oct;
  };
  const chordDegrees = (song, bar) => {
    const prog = song.realm.prog;
    const root = prog[((bar % prog.length) + prog.length) % prog.length];
    return [root, root + 2, root + 4, root + 6];
  };
  A.chordTones = (count) => {
    const s = A.song;
    if (!s) return [72, 76, 79, 84, 88, 91, 96, 100].slice(0, count || 8);
    const bar = Math.floor(A.bar());
    const deg = chordDegrees(s, bar).slice(0, 3);
    const out = [];
    for (let o = 0; out.length < (count || 8); o++) deg.forEach((d) => out.push(scaleNote(s, d + 7 * o, 4)));
    return out.slice(0, count || 8);
  };

  /* ---------- song control ---------- */
  A.playSong = (realm, opts) => {
    opts = opts || {};
    const beatDur = 60 / realm.bpm;
    const startBar = opts.startBar || 0;
    const now = A.now();
    const r = U.rng(U.hash(realm.id + ':lead'));
    const lead = [];
    for (let i = 0; i < 6; i++) lead.push({ step: [0, 3, 6, 8, 10, 12, 14][Math.floor(r() * 7)], deg: 7 + Math.floor(r() * 7) });
    lead.sort((a, b) => a.step - b.step);
    A.song = {
      realm,
      beatDur,
      stepDur: beatDur / 4,
      t0: now + 0.12 - startBar * 4 * beatDur,
      nextStep: startBar * 16,
      intensity: opts.intensity === undefined ? 1 : opts.intensity,
      lead,
    };
    if (A.ctx) {
      for (const room of [A.musicRoom, A.effectsRoom]) {
        room.delay.delayTime.setTargetAtTime(Math.min(1.5, beatDur * 0.75), A.ctx.currentTime, 0.05);
      }
      A.music.gain.cancelScheduledValues(A.ctx.currentTime);
      A.applyVolumes();
    }
  };
  A.stopSong = () => {
    A.song = null;
  };
  A.setIntensity = (level) => {
    if (A.song) A.song.intensity = level;
  };
  A.beat = () => (A.song ? (A.now() - A.song.t0) / A.song.beatDur : A.now() * 2);
  A.bar = () => A.beat() / 4;
  A.nextGrid = (perBeat, minAhead) => {
    const s = A.song;
    const now = A.now() + (minAhead || 0);
    if (!s) return now;
    const g = s.beatDur / perBeat;
    return s.t0 + Math.ceil((now - s.t0) / g - 1e-6) * g;
  };
  A.stepDur = () => (A.song ? A.song.stepDur : 0.125);

  A.schedule = () => {
    const s = A.song;
    const ctx = A.ctx;
    if (!s || !ctx || ctx.state !== 'running') return;
    const horizon = ctx.currentTime + 0.14;
    for (let guard = 0; guard < 64; guard++) {
      const swing = s.nextStep % 2 === 1 ? s.realm.sound.swing * s.stepDur : 0;
      const t = s.t0 + s.nextStep * s.stepDur + swing;
      if (t > horizon) break;
      if (t >= ctx.currentTime - 0.03) playStep(s, s.nextStep, t);
      s.nextStep++;
    }
  };

  function playStep(s, step, t) {
    if (step < 0) return;
    const snd = s.realm.sound;
    const I = s.intensity;
    const bar = Math.floor(step / 16);
    const i16 = step % 16;
    const deg = chordDegrees(s, bar);
    const kit = snd.kit;

    if (i16 === 0) padChord(t, deg.map((d) => scaleNote(s, d, 3) + (d >= 5 ? 0 : 12)), s.beatDur * 4, snd);

    if (I >= 2) {
      let k = false;
      if (kit === 'heavy') k = i16 === 0 || i16 === 10 || (I >= 4 && i16 === 8);
      else if (kit === 'tribal') k = i16 === 0 || i16 === 6 || i16 === 10 || (I >= 4 && i16 === 12);
      else k = i16 % 4 === 0;
      if (k) kick(t, i16 === 0 ? 1 : 0.85, kit);
      if (kit === 'tribal' && I >= 3 && (i16 === 3 || i16 === 13)) tom(t, 0.5, 140);
      if (kit === 'heavy' && I >= 3 && i16 === 14) tom(t, 0.6, 90);
    }
    if (I >= 1) {

      const root = scaleNote(s, deg[0], 1);
      const cut = 420 + 120 * I;
      const b = snd.bass;
      if (b === 'pulse' && i16 % 2 === 0) bass(t, root + (i16 % 8 === 6 ? 12 : 0), s.stepDur * 1.6, cut);
      else if (b === 'offbeat' && i16 % 4 === 2) bass(t, root, s.stepDur * 1.8, cut);
      else if (b === 'roll' && (I >= 3 || i16 % 2 === 0)) bass(t, root + (i16 % 4 === 3 ? 7 : 0), s.stepDur * 0.9, cut);
      else if (b === 'half' && (i16 === 0 || i16 === 8 || (I >= 3 && i16 === 14))) bass(t, root, s.stepDur * (i16 === 14 ? 1.5 : 7), cut);
    }
    if (I >= 3) {
      if (i16 % 2 === 0) hat(t, i16 % 4 === 2 ? 0.8 : 0.4, false);
      if (i16 === 14 && bar % 2 === 1) hat(t, 0.6, true);
    }
    if (I >= 4) {
      const sn = kit === 'heavy' ? i16 === 8 : i16 === 4 || i16 === 12;
      if (sn) snare(t, 1, kit);
      if (I >= 4 && i16 === 15 && bar % 4 === 3) snare(t, 0.6, kit);
    }
    /* arpeggio: quiet eighths in menus, sixteenths once the realm opens up */
    const arpEvery = I >= 3 ? 1 : 2;
    if (i16 % arpEvery === 0) {
      const pat = snd.arp;
      const idx = pat[(step / arpEvery) % pat.length | 0];
      const tones = [deg[0], deg[1], deg[2], deg[0] + 7, deg[1] + 7, deg[2] + 7];
      const m = scaleNote(s, tones[idx % tones.length], 4);
      arpNote(t, m, I === 0 ? 0.85 : I === 1 ? 0.8 : 1, snd);
    }
    if (I >= 3 && bar % 2 === 0) {
      s.lead.forEach((n) => {
        if (n.step === i16) leadNote(t, scaleNote(s, n.deg, 4), s.stepDur * 3);
      });
    }
  }

  /* ---------- sounds of walking the Wheel ---------- */
  const GROUND = {
    dunes: ['lowpass', 1800, 0.09, 0.8], terraces: ['bandpass', 1200, 0.05, 1.2], ridges: ['bandpass', 900, 0.05, 1.6], rolling: ['lowpass', 600, 0.07, 0.7],
    meadow: ['lowpass', 500, 0.08, 0.6], peaks: ['bandpass', 1500, 0.04, 1.8], craters: ['bandpass', 1100, 0.05, 1.4], coast: ['highpass', 1400, 0.1, 0.7],
    shallows: ['highpass', 2200, 0.12, 0.6], hills: ['lowpass', 700, 0.06, 0.8], mesa: ['bandpass', 800, 0.04, 2], plain: ['lowpass', 650, 0.06, 0.7],
  };
  A.step = (vol, land) => {
    if (!A.ctx) return;
    const g = GROUND[land] || ['lowpass', 900, 0.06, 0.7];
    noiseHit(A.ctx.currentTime, g[2], g[0], g[1] * (0.85 + Math.random() * 0.3), 0.045 * (vol || 1), A.sfx, g[3]);
  };
  A.jump = () => {
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    noiseHit(t, 0.28, 'bandpass', 450, 0.06, A.sfx, 1.2, 1700);
    tone(t, 330, 0.2, { type: 'sine', glideTo: 560, gain: 0.035, dest: A.sfx });
  };
  A.land = (hard) => {
    if (!A.ctx) return;
    noiseHit(A.ctx.currentTime, 0.14, 'lowpass', 520, 0.06 + (hard ? 0.06 : 0), A.sfx, 0.7, 160);
  };
  A.glide = (amount) => {
    if (!A.ctx) return;
    if (!A.wind) {
      const src = A.ctx.createBufferSource();
      src.buffer = A.noise;
      src.loop = true;
      const f = A.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 0.9;
      f.frequency.value = 500;
      const g = A.ctx.createGain();
      g.gain.value = 0;
      src.connect(f);
      f.connect(g);
      g.connect(A.sfx);
      src.start();
      A.wind = { f, g };
    }
    const t = A.ctx.currentTime;
    A.wind.g.gain.setTargetAtTime(0.075 * U.clamp(amount, 0, 1.4), t, 0.15);
    A.wind.f.frequency.setTargetAtTime(380 + amount * 900, t, 0.2);
  };
  A.chime = () => {
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    const kind = A.song ? A.song.realm.sound.bell : 'glass';
    A.chordTones(4).forEach((m, i) => bell(t + i * 0.085, m + 12, 0.75, kind));
  };
  // A personal four-note call: the contour belongs to the chosen memory,
  // the timbre to its road, and the harmony to wherever the player is now.
  A.memoryPhrase = (road, degrees) => {
    if (!A.ctx || A.ctx.state !== 'running') return;
    const t = A.ctx.currentTime;
    if (t < (A.nextMemoryAt || 0)) return;
    A.nextMemoryAt = t + .68;
    const song = A.song || {realm: CH.realmById(road)};
    const sound = {ember:'pluck', cerulean:'glass', rose:'bell'}[road];
    const beat = A.song ? A.song.beatDur : .56;
    const rhythm = {ember:[0,.42,.76,1.38], cerulean:[0,.56,1.12,1.62], rose:[0,.71,1.02,1.74]}[road];
    degrees.forEach((degree,i) => bell(t+rhythm[i]*beat,scaleNote(song,degree,5),i===0?.80:.61,sound));
  };
  A.mote = (n) => {
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    const tones = A.chordTones(8);
    bell(t, tones[Math.min(7, 2 + n)] + 12, 1, 'glass');
    bell(t + 0.07, tones[Math.min(7, 3 + n)] + 12, 0.7, 'glass');
    noiseHit(t, 0.6, 'highpass', 6000, 0.04, A.sfx, 0.5, 12000);
  };
  A.stir = () => {
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    A.chordTones(6).forEach((m, i) => bell(t + i * 0.12, m + 12, 0.7, 'bell'));
  };
  A.awaken = () => {
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    noiseHit(t, 2.4, 'lowpass', 300, 0.12, A.sfx, 0.7, 5000);
    tone(t, 55, 2.6, { type: 'sine', gain: 0.25, attack: 0.6, dest: A.sfx, rev: 0.3 });
    A.chordTones(8).forEach((m, i) => bell(t + 0.5 + i * 0.11, m + 12, 0.85, 'bell'));
  };
  /* a Lens adds its own layer to the music: a held chord in the region's key, filtered to the Lens's colour */
  const LENS_VOICE = {
    ember: { type: 'sawtooth', cut: 900, q: 3, trem: 5.5, oct: 3 },
    cerulean: { type: 'sine', cut: 5000, q: 0.7, trem: 0, oct: 5 },
    rose: { type: 'triangle', cut: 1700, q: 1, trem: 1.4, oct: 4 },
  };
  A.lensState = null;
  A.lensLayer = (id) => {
    A.lensState = id;
    if (!A.ctx) return;
    const ctx = A.ctx;
    const t = ctx.currentTime;
    const old = A.lensNodes;
    if (old) {
      old.gain.gain.cancelScheduledValues(t);
      old.gain.gain.setTargetAtTime(0.0001, t, 0.25);
      old.oscs.forEach((o) => o.stop(t + 1.5));
      A.lensNodes = null;
    }
    if (!id) return;
    const v = LENS_VOICE[id];
    const realm = A.song ? A.song.realm : { key: 0, mode: 'ionian' };
    const mode = CH.MODES[realm.mode] || CH.MODES.ionian;
    const root = 12 * (v.oct + 1) + realm.key;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.setTargetAtTime(0.07, t, 0.45);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = v.cut;
    f.Q.value = v.q;
    f.connect(gain);
    gain.connect(A.music);
    send(gain, A.musicRoom.reverb, 0.5);
    const oscs = [root, root + mode[2], root + mode[4], root + 12].map((m, i) => {
      const o = ctx.createOscillator();
      o.type = v.type;
      o.frequency.value = mtof(m);
      o.detune.value = i % 2 ? 6 : -6;
      const g = ctx.createGain();
      g.gain.value = i === 3 ? 0.14 : 0.28;
      o.connect(g);
      g.connect(f);
      o.start(t);
      return o;
    });
    if (v.trem) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = v.trem;
      const depth = ctx.createGain();
      depth.gain.value = 0.025;
      lfo.connect(depth);
      depth.connect(gain.gain);
      lfo.start(t);
      oscs.push(lfo);
    }
    A.lensNodes = { gain, oscs };
  };
  /* opening a Lens: Ember crackles, Cerulean rings like glass, Rose hums a warm chord */
  A.lensOpen = (id) => {
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    const key = A.song ? A.song.realm.key : 0;
    if (id === 'ember') {
      noiseHit(t, 0.35, 'bandpass', 2400, 0.08, A.sfx, 2, 900);
      tone(t, mtof(48 + key), 0.5, { type: 'sawtooth', gain: 0.05, cutoff: 900, dest: A.sfx });
    } else if (id === 'cerulean') {
      [84, 91, 96].forEach((m, i) => bell(t + i * 0.06, m + key, 0.45, 'glass'));
    } else if (id === 'rose') {
      [60, 64, 67].forEach((m) => tone(t, mtof(m + key), 0.9, { type: 'triangle', gain: 0.045, attack: 0.08, dest: A.sfx, rev: 0.4 }));
    }
  };
  /* a knot that tightens: two notes a half step apart */
  A.tighten = () => {
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    const key = A.song ? A.song.realm.key : 0;
    tone(t, mtof(52 + key), 0.6, { type: 'sawtooth', gain: 0.05, cutoff: 1200, dest: A.sfx });
    tone(t, mtof(53 + key), 0.6, { type: 'sawtooth', gain: 0.05, cutoff: 1200, dest: A.sfx });
  };
  /* a companion joins: three rising notes of the home chord */
  A.joinMotif = () => {
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    const realm = A.song ? A.song.realm : { key: 0, mode: 'ionian' };
    const mode = CH.MODES[realm.mode] || CH.MODES.ionian;
    [0, mode[2], 7, 12].forEach((d, i) => bell(t + i * 0.13, 72 + realm.key + d, 0.6, 'bell'));
  };
  /* loosening a knot: a suspended chord that resolves to the region's home chord */
  A.resolve = () => {
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    const realm = A.song ? A.song.realm : { key: 0, mode: 'ionian' };
    const mode = CH.MODES[realm.mode] || CH.MODES.ionian;
    const root = 72 + realm.key;
    [root, root + mode[3], root + 7].forEach((m, i) => bell(t + i * 0.05, m, 0.5, 'bell'));
    [root, root + mode[2], root + 7, root + 12].forEach((m, i) => bell(t + 0.42 + i * 0.07, m, 0.75, 'glass'));
    tone(t + 0.42, mtof(root - 36), 1.8, { type: 'sine', gain: 0.16, attack: 0.05, dest: A.sfx, rev: 0.3 });
  };
  /* the Quiet Bell: three low strokes */
  A.toll = () => {
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    const key = A.song ? A.song.realm.key : 0;
    [0, 1.3, 2.6].forEach((dt) => {
      bell(t + dt, 48 + key, 1, 'bell');
      tone(t + dt, mtof(36 + key), 2.4, { type: 'sine', gain: 0.2, attack: 0.01, dest: A.sfx, rev: 0.6 });
    });
  };
  A.ui = (kind) => {
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    if (kind === 'move') tone(t, 1320, 0.05, { type: 'triangle', gain: 0.03, dest: A.sfx });
    else if (kind === 'back') tone(t, 660, 0.12, { type: 'triangle', gain: 0.05, glideTo: 440, dest: A.sfx });
    else {
      tone(t, 880, 0.18, { type: 'triangle', gain: 0.06, dest: A.sfx, rev: 0.2 });
      tone(t + 0.07, 1320, 0.25, { type: 'triangle', gain: 0.05, dest: A.sfx, rev: 0.2 });
    }
  };
  A.word = (when) => {
    /* the soft tick of text appearing in a dialogue */
    if (!A.ctx) return;
    tone(when || A.ctx.currentTime, 1760 + Math.random() * 200, 0.03, { type: 'sine', gain: 0.012, dest: A.sfx });
  };
  A.fadeMuffle = (on) => {
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    A.muffle.frequency.cancelScheduledValues(t);
    A.muffle.frequency.setTargetAtTime(on ? 700 : 20000, t, on ? 0.15 : 0.4);
  };
})();
