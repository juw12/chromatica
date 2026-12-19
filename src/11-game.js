/* Chromatica game flow: title, the Wheel, a realm from intro to the Hollow, reflection, results,
   the Aura, pause, retry from the last movement, scoring and saving. */
(() => {
  'use strict';
  const CH = window.CH;
  const U = CH.U;
  const A = CH.Audio;
  const $ = (id) => document.getElementById(id);
  const V = THREE.Vector3;

  const MENU_SONG = {
    id: 'menu', key: 0, mode: 'lydian', bpm: 84, prog: [0, 4, 5, 3],
    sound: { pad: 'triangle', padCut: 1400, arp: [0, 1, 2, 3, 2, 1], arpWave: 'sine', kit: 'soft', bass: 'half', swing: 0, bell: 'glass' },
  };

  const Game = (CH.Game = {
    state: 'boot', diff: CH.Save.settings.difficulty, sel: 0, realm: null, camS: 0, lastClock: 0,
    script: [], evIdx: 0, stats: null, checkpoint: null, settingsFrom: 'title', bossStarted: false, endTimer: 0, fxScale: 1, tut: null,
  });
  const camVel = new V();
  const frameTmp = CH.Rail.newFrame();

  /* ---------- top level ---------- */
  Game.begin = () => {
    A.init();
    A.ui('select');
    Game.title();
  };
  Game.title = () => {
    Game.state = 'title';
    Game.leaveRealm();
    CH.World.buildHub();
    UI().setAccent('#ffd36e');
    UI().refreshTitle();
    UI().show('s-title');
    A.playSong(MENU_SONG, { intensity: 0 });
  };
  Game.openWheel = (sel) => {
    Game.state = 'wheel';
    Game.leaveRealm();
    if (!CH.World.hub) CH.World.buildHub();
    UI().show('s-wheel');
    const s = sel === undefined ? Math.min(CH.Save.data.unlocked - 1, CH.Save.data.lastRealm || 0) : sel;
    Game.selectRealm(s, true);
  };
  Game.selectRealm = (i, quiet) => {
    i = ((i % 12) + 12) % 12;
    const changed = i !== Game.sel;
    Game.sel = i;
    UI().wheel(i);
    CH.World.hubSelect(i);
    if (!quiet) A.ui('move');
    if (changed || quiet || !A.song || A.song.realm.id !== CH.REALMS[i].id) A.playSong(CH.REALMS[i], { intensity: 0 });
  };
  Game.openSettings = (from) => {
    Game.settingsFrom = from;
    Game.state = from === 'pause' ? 'paused' : 'settings';
    UI().buildSettings();
    UI().show('s-settings', from === 'pause' ? { keep: ['s-hud'] } : undefined);
  };
  Game.closeSettings = () => {
    Game.diff = CH.Save.settings.difficulty;
    if (Game.settingsFrom === 'pause') UI().show('s-pause', { keep: ['s-hud'] });
    else Game.title();
  };
  Game.back = () => {
    const cur = UI().current;
    A.ui('back');
    if (Game.state === 'play') return Game.pause();
    if (cur === 's-settings') return Game.closeSettings();
    if (cur === 's-pause') return Game.resume();
    if (cur === 's-wheel' || cur === 's-about' || cur === 's-versions') return Game.title();
    if (cur === 's-aura') return Game.openWheel();
    if (cur === 's-confirm') return UI().closeConfirm();
  };
  Game.continueJourney = () => {
    const d = CH.Save.data;
    Game.startRealm(Math.min(d.unlocked - 1, d.lastRealm || 0));
  };
  Game.newJourney = () => {
    const go = () => {
      CH.Save.data.lastRealm = 0;
      CH.Save.save();
      Game.startRealm(0);
    };
    const any = CH.REALMS.some((r) => CH.Save.realm(r.id).cleared);
    if (any) UI().confirm(CH.t('confirmNew'), go);
    else go();
  };

  /* ---------- a realm ---------- */
  Game.leaveRealm = () => {
    CH.Player.enabled = false;
    CH.Player.avatar && (CH.Player.avatar.g.visible = false);
    CH.Enemies.hideAll();
    CH.Boss.stop();
    CH.FX.clear();
    UI().tutorial(null);
    document.body.classList.remove('playing');
    $('s-intro').classList.remove('on');
    CH.R.post.comp.uniforms.uSat.value = 1;
    Game.realm = null;
  };

  Game.startRealm = (i, startBar, snap) => {
    const realm = CH.REALMS[i];
    Game.diff = CH.Save.settings.difficulty;
    UI().fade(true);
    setTimeout(() => {
      Game.leaveRealm();
      Game.realm = realm;
      Game.sel = i;
      CH.Save.data.lastRealm = i;
      CH.Save.save();
      CH.World.buildRealm(realm);
      CH.World.hub = null;
      CH.Enemies.reset(realm);
      CH.Player.setColor(realm);
      CH.Player.reset(snap ? snap.layers : Game.diff === 'calm' ? 3 : 2);
      CH.Player.od = snap ? snap.od : 0;
      UI().hudRealm(realm);
      UI().setAccent(realm.main);
      Game.script = CH.buildScript(realm, Game.diff);
      const bar0 = startBar || 0;
      Game.evIdx = Game.script.findIndex((e) => e.bar >= bar0);
      if (Game.evIdx < 0) Game.evIdx = Game.script.length;
      Game.stats = snap ? Object.assign({}, snap.stats) : { score: 0, kills: 0, volleys: 0, octaves: 0, chain: 0, maxChain: 0, hits: 0, time: 0, realm };
      Game.stats.realm = realm;
      Game.checkpoint = { bar: bar0, layers: CH.Player.layers, od: CH.Player.od, stats: Object.assign({}, Game.stats) };
      Game.section = CH.sectionAt(bar0);
      Game.bossStarted = false;
      Game.won = false;
      Game.endTimer = 0;
      Game.restore = 0.45;
      Game.restoreTarget = 0.46;
      CH.G.uRestore.value = 0.45;
      A.playSong(realm, { startBar: bar0, intensity: Game.intensityFor(Game.section) });
      Game.camS = bar0 * 4 * (60 / realm.bpm) * realm.speed;
      Game.lastClock = A.now();
      CH.Player.speed = realm.speed;
      CH.Player.enabled = true;
      Game.state = 'play';
      document.body.classList.add('playing');
      UI().show('s-hud', { noFocus: true });
      if (bar0 === 0) UI().intro(realm);
      else UI().toast(CH.t(CH.SECTIONS[Game.section].key));
      Game.tut = i === 0 && !CH.Save.data.tutorialSeen ? { step: 0, seenShard: false, seenOrb: false, seenShot: false } : null;
      CH.R.precompile();
      Game.lastClock = A.now();
      UI().fade(false);
    }, 450);
  };

  Game.intensityFor = (section) => [1, 2, 3, 3, 4][section] || 1;

  Game.update = (dt) => {
    const t = CH.G.uTime.value;
    if (Game.state === 'title' || Game.state === 'wheel' || Game.state === 'settings' || (Game.state === 'aura' && CH.World.hub) || (!Game.realm && CH.World.hub)) {
      CH.World.updateHub(dt, t, Game.state === 'wheel' ? 'wheel' : 'title');
      CH.World.update(dt, 0, CH.R.camera);
      CH.FX.update(dt, A.now(), 0, CH.R.camera);
      return;
    }
    if (!Game.realm) return;
    const now = A.now();
    let dC = now - Game.lastClock;
    Game.lastClock = now;
    if (dC < 0 || dC > 0.25) dC = Math.min(0.25, Math.max(0, dC));
    const playing = Game.state === 'play';
    const realm = Game.realm;
    const speedMul = Game.bossStarted ? 0.55 : 1;
    if (playing || Game.state === 'won') Game.camS += realm.speed * speedMul * dC;
    if (playing) {
      Game.stats.time += dC;
      const bar = A.bar();
      /* sections and checkpoints */
      const sec = CH.sectionAt(Math.floor(bar));
      if (sec !== Game.section) {
        Game.section = sec;
        A.setIntensity(Game.intensityFor(sec));
        if (sec >= 1 && sec <= 3) {
          UI().toast(CH.t(CH.SECTIONS[sec].key));
          Game.checkpoint = { bar: CH.SECTIONS[sec].start, layers: Math.max(CH.Player.layers, 1), od: CH.Player.od, stats: Object.assign({}, Game.stats) };
        }
      }
      /* the script */
      while (Game.evIdx < Game.script.length) {
        const ev = Game.script[Game.evIdx];
        if (ev.bar + ev.beat / 4 > bar) break;
        Game.evIdx++;
        CH.Enemies.spawnEvent(ev);
        Game.tutorialEvent(ev);
      }
      /* the Hollow */
      if (!Game.bossStarted && bar >= CH.BOSS_BAR) {
        const enemiesLeft = CH.Enemies.list.some((e) => e.kind === 'enemy' && e.alive);
        if (!enemiesLeft || bar >= CH.BOSS_BAR + 2) {
          Game.bossStarted = true;
          Game.checkpoint = { bar: CH.BOSS_BAR, layers: Math.max(CH.Player.layers, 1), od: CH.Player.od, stats: Object.assign({}, Game.stats) };
          CH.Boss.start(realm);
          CH.R.precompile();
          A.setIntensity(4);
          CH.FX.flash(0.25);
          CH.FX.shake(0.6);
          UI().toast(CH.t('hollow', { name: realm.name }));
        }
      }
      const progress = Game.bossStarted ? 1 : U.clamp(bar / CH.BOSS_BAR, 0, 1);
      const E = CH.Enemies;
      const ratio = E.spawned ? E.killed / E.spawned : 1;
      Game.restoreTarget = 0.46 + 0.42 * progress * (0.35 + 0.65 * ratio);
      Game.tutorialTick();
    }
    if (Game.state === 'won') Game.restoreTarget = 1;
    if (Game.state === 'faded') Game.restoreTarget = 0;
    Game.restore = U.damp(Game.restore, Game.restoreTarget, Game.state === 'won' ? 1.4 : 0.8, dt);
    CH.G.uRestore.value = Game.restore;

    const camS = Game.camS;
    CH.Player.update(dt, camS, playing);
    if (playing || Game.state === 'won') {
      CH.Enemies.update(dC, camS);
      CH.Boss.update(dC, camS);
    }
    CH.World.update(dt, camS, CH.R.camera);
    const F = CH.Rail.frame(camS, frameTmp);
    camVel.copy(F.t).multiplyScalar(realm.speed * speedMul * 0.9);
    CH.FX.update(dt * Game.fxScale, now, camS, CH.R.camera);
    Game.fxScale = U.damp(Game.fxScale, 1, 1.5, dt);

    if (playing) {
      UI().hud({
        score: Game.stats.score,
        chain: Game.chainMult(),
        progress: Game.bossStarted ? 1 - CH.Boss.progress() : U.clamp(A.bar() / CH.BOSS_BAR, 0, 1),
        layers: CH.Player.layers,
        octs: CH.Player.octs,
        od: CH.Player.od,
        boss: CH.Boss.active && CH.Boss.t > 2.5,
        bossName: CH.t('hollow', { name: realm.name }),
        bossHp: CH.Boss.progress(),
      });
    }
    if (Game.state === 'won') {
      Game.endTimer += dt;
      if (Game.endTimer > 4.2 && !Game.reflected) {
        Game.reflected = true;
        Game.afterWin();
      }
    }
  };

  /* ---------- scoring ---------- */
  Game.chainMult = () => Math.min(4, 1 + Math.floor((Game.stats ? Game.stats.chain : 0) / 5));
  Game.volleyFired = (n) => {
    const s = Game.stats;
    s.volleys++;
    if (n >= 2) {
      s.chain++;
      s.maxChain = Math.max(s.maxChain, s.chain);
    }
    if (n === 8) {
      s.octaves++;
      CH.Player.octs++;
      UI().toast(CH.t('octave'));
      if (CH.Player.octs >= 4) {
        CH.Player.octs = 0;
        if (CH.Player.layers < 5) {
          CH.Player.layers++;
          A.evolve();
          setTimeout(() => UI().toast(CH.t('layerUp')), 700);
        }
      }
    }
    if (Game.tut) Game.tut.fired = true;
  };
  const burstPos = new V();
  Game.beamArrive = (b) => {
    const t = b.target;
    t.pending = Math.max(0, t.pending - 1);
    if (!t.alive) return;
    const killed = t.boss ? CH.Boss.damage(t, 1) : CH.Enemies.damage(t, 1);
    burstPos.copy(t.world);
    const col = t.boss ? t.mat.uniforms.uColor.value : t.type === 'orb' ? new THREE.Color().setHSL(Math.random(), 0.9, 0.6) : CH.Enemies.colors[t.type];
    if (!killed) {
      CH.FX.burst(burstPos, col, 8, 9, 0.6, 0.35, camVel, true);
      return;
    }
    const mult = (b.idx + 1) * Game.chainMult();
    Game.stats.score += t.score * mult;
    Game.stats.kills++;
    const big = t.type === 'sentinel' || t.type === 'shell' || t.boss;
    CH.FX.burst(burstPos, col, big ? 60 : t.type === 'shot' ? 10 : 30, big ? 22 : 15, big ? 1.3 : 0.9, big ? 0.9 : 0.6, camVel, true);
    CH.FX.ring(burstPos, col, 0.6, big ? 9 : 4.5, big ? 0.7 : 0.45);
    if (big) CH.FX.shake(0.25);
    if (b.idx >= 7) {
      CH.FX.aberrate(0.007);
      CH.FX.flash(0.12);
    }
    if (t.type === 'shard') {
      if (CH.Player.layers < 5) CH.Player.layers++;
      A.evolve();
      UI().toast(CH.t('layerUp'));
    } else if (t.type === 'orb') {
      CH.Player.od = Math.min(3, CH.Player.od + 1);
      A.pickup();
      UI().toast(CH.t('overdriveReady'));
    }
    if (big) A.explode(b.t1, 1.2);
  };
  Game.onOverdrive = () => {};
  Game.toast = (text) => UI().toast(text);

  /* ---------- damage ---------- */
  Game.shotReached = (e) => {
    if (Game.state !== 'play') return;
    if (CH.Player.invuln > 0) return;
    const d = Math.hypot(e.local.x - CH.Player.local.x, e.local.y - CH.Player.local.y);
    if (d > 4.2) return;
    Game.hurt();
  };
  Game.beamHit = () => {
    if (Game.state !== 'play' || CH.Player.invuln > 0) return;
    CH.FX.flash(0.6);
    Game.hurt();
  };
  Game.enemyEscaped = () => {};
  Game.hurt = () => {
    const P = CH.Player;
    Game.stats.hits++;
    Game.stats.chain = 0;
    CH.FX.hurt();
    CH.FX.shake(1.1);
    A.hurt();
    CH.Enemies.clearShots();
    if (P.layers <= 0) return Game.fade();
    P.layers--;
    P.invuln = 1.6;
    UI().toast(CH.t('layerLost'));
  };
  Game.fade = () => {
    Game.state = 'faded';
    CH.Player.enabled = false;
    CH.Player.locks = [];
    document.body.classList.remove('playing');
    A.setIntensity(0);
    A.fadeMuffle(true);
    setTimeout(() => {
      A.stopSong();
      A.fadeMuffle(false);
      UI().show('s-faded');
    }, 1500);
  };
  Game.retry = () => {
    const c = Game.checkpoint;
    Game.startRealm(Game.realm.index, c.bar, c);
  };

  /* ---------- winning ---------- */
  Game.bossDefeated = () => {
    Game.state = 'won';
    Game.endTimer = 0;
    Game.reflected = false;
    CH.Player.enabled = false;
    CH.Player.locks = [];
    document.body.classList.remove('playing');
    CH.Enemies.list.forEach((e) => (e.alive = false));
    A.bossDown();
    A.setIntensity(1);
    CH.FX.flash(1);
    CH.FX.shake(1.4);
    Game.fxScale = 0.25;
    const c = CH.Boss.core;
    const col = CH.col(Game.realm.main);
    const acc = CH.col(Game.realm.acc);
    for (let i = 0; i < 4; i++) {
      setTimeout(() => {
        CH.FX.burst(c.world, i % 2 ? acc : col, 120, 30 + i * 6, 1.6, 1.6, camVel, true);
        CH.FX.ring(c.world, i % 2 ? acc : col, 1, 16 + i * 7, 1.3, 0.55);
      }, i * 180);
    }
    setTimeout(() => {
      CH.Boss.stop();
    }, 700);
    UI().tutorial(null);
    $('h-boss').hidden = true;
  };
  Game.afterWin = () => {
    const realm = Game.realm;
    const answered = CH.Save.data.answers[realm.id] !== undefined;
    const proceed = () => Game.showResults();
    if (!answered) {
      Game.state = 'reflect';
      A.setIntensity(0);
      UI().reflect(realm, (k) => {
        CH.Save.data.answers[realm.id] = k;
        CH.Save.save();
        proceed();
      });
    } else proceed();
  };
  Game.rankFor = (ratio, hits) => {
    if (ratio >= 0.95 && hits === 0) return 'S';
    if (ratio >= 0.85 && hits <= 1) return 'A';
    if (ratio >= 0.7) return 'B';
    if (ratio >= 0.5) return 'C';
    return 'D';
  };
  Game.showResults = () => {
    const realm = Game.realm;
    const st = Game.stats;
    const E = CH.Enemies;
    st.ratio = E.spawned ? U.clamp(E.killed / E.spawned, 0, 1) : 1;
    st.rank = Game.rankFor(st.ratio, st.hits);
    const prev = CH.Save.realm(realm.id);
    const isBest = st.score > (prev.best || 0);
    const order = ['D', 'C', 'B', 'A', 'S'];
    CH.Save.setRealm(realm.id, {
      best: Math.max(prev.best || 0, st.score),
      rank: order.indexOf(st.rank) > order.indexOf(prev.rank || 'D') || !prev.rank ? st.rank : prev.rank,
      cleared: true,
      plays: (prev.plays || 0) + 1,
    });
    const d = CH.Save.data;
    d.unlocked = Math.max(d.unlocked, Math.min(12, realm.index + 2));
    d.lastRealm = Math.min(11, realm.index + 1);
    if (realm.index === 0) d.tutorialSeen = true;
    CH.Save.save();
    Game.state = 'results';
    UI().results(st, isBest, () => {
      const allClear = CH.REALMS.every((r) => CH.Save.realm(r.id).cleared);
      if (allClear && (!d.aura || realm.index === 11)) Game.showAura(true);
      else Game.openWheel(Math.min(11, d.unlocked - 1 > realm.index ? realm.index + 1 : realm.index));
    }, () => Game.startRealm(realm.index));
  };

  /* ---------- the Aura ---------- */
  Game.computeAura = () => {
    const score = {};
    CH.REALMS.forEach((r) => (score[r.id] = 0));
    Object.keys(CH.Save.data.answers).forEach((id) => {
      const lore = CH.LORE[id];
      const a = lore && lore.answers[CH.Save.data.answers[id]];
      if (a) Object.keys(a[1]).forEach((k) => (score[k] += a[1][k]));
    });
    /* ties: the realm you played best breaks them */
    const best = (id) => CH.Save.realm(id).best || 0;
    const ids = Object.keys(score).sort((x, y) => score[y] - score[x] || best(y) - best(x));
    return { top: ids[0], second: ids[1], score };
  };
  Game.showAura = (fresh) => {
    const res = Game.computeAura();
    CH.Save.data.aura = { top: res.top, second: res.second };
    CH.Save.save();
    Game.state = 'aura';
    Game.leaveRealm();
    CH.World.buildHub();
    if (fresh) UI().toast(CH.t('finaleLine'));
    UI().aura(res);
    A.playSong(CH.realmById(res.top), { intensity: 0 });
  };

  /* ---------- pause ---------- */
  Game.pause = () => {
    if (Game.state !== 'play') return;
    Game.state = 'paused';
    const P = CH.Player;
    P.locks.forEach((l) => (l.target.pending = Math.max(0, l.target.pending - 1)));
    P.locks = [];
    P.holding = false;
    A.pause(true);
    document.body.classList.remove('playing');
    $('pz-realm').textContent = Game.realm.numeral + ' · ' + Game.realm.name;
    UI().show('s-pause', { keep: ['s-hud'] });
  };
  Game.resume = () => {
    if (Game.state !== 'paused') return;
    A.pause(false);
    Game.lastClock = A.now();
    Game.state = 'play';
    document.body.classList.add('playing');
    UI().show('s-hud', { noFocus: true });
  };
  Game.quitToWheel = () => {
    A.pause(false);
    Game.openWheel(Game.realm ? Game.realm.index : 0);
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && Game.state === 'play') Game.pause();
  });
  window.addEventListener('keydown', (e) => {
    if ((e.code === 'Escape' || e.code === 'KeyP') && Game.state === 'play') {
      Game.pause();
      e.preventDefault();
    }
  });

  /* ---------- tutorial (first realm, first time) ---------- */
  const tutText = (n) => {
    const dev = CH.Player.device;
    const k = dev === 'touch' ? 'tutTouch' : dev === 'pad' ? 'tutPad' : dev === 'keys' ? 'tutKeys' : 'tutMouse';
    return CH.t(k + n);
  };
  Game.tutorialEvent = (ev) => {
    const tu = Game.tut;
    if (!tu) return;
    if (ev.kind === 'shard' && !tu.seenShard) {
      tu.seenShard = true;
      tu.msg = { text: CH.t('tutShard'), until: A.now() + 5 };
    }
    if (ev.kind === 'orb' && !tu.seenOrb) {
      tu.seenOrb = true;
      tu.msg = { text: CH.t('tutOrb'), until: A.now() + 5 };
    }
    if (ev.kind === 'lancers' && !tu.seenShot) {
      tu.seenShot = true;
      tu.msg = { text: CH.t('tutShots'), until: A.now() + 5 };
    }
  };
  Game.tutorialTick = () => {
    const tu = Game.tut;
    if (!tu) return;
    const bar = A.bar();
    if (tu.step === 0 && bar > 1.5) tu.step = 1;
    if (tu.step === 1 && CH.Player.locks.length > 0) tu.step = 2;
    if (tu.step === 2 && tu.fired) tu.step = 3;
    let text = null;
    if (tu.step === 1) text = tutText(1);
    else if (tu.step === 2) text = tutText(2);
    else if (tu.msg && A.now() < tu.msg.until) text = tu.msg.text;
    if (text !== tu.shown) {
      tu.shown = text;
      UI().tutorial(text);
    }
  };

  /* ---------- wiring the buttons ---------- */
  const UI = () => CH.UI;
  Game.bind = () => {
    const on = (id, fn) => $(id).addEventListener('click', (e) => {
      e.stopPropagation();
      fn();
    });
    on('b-begin', Game.begin);
    on('b-continue', () => {
      A.ui('select');
      Game.continueJourney();
    });
    on('b-new', () => {
      A.ui('select');
      Game.newJourney();
    });
    on('b-wheel', () => {
      A.ui('select');
      Game.openWheel();
    });
    on('b-aura', () => {
      A.ui('select');
      Game.showAura(false);
    });
    on('b-settings', () => {
      A.ui('select');
      Game.openSettings('title');
    });
    on('b-about', () => {
      A.ui('select');
      UI().show('s-about');
    });
    on('b-versions', () => {
      A.ui('select');
      UI().versions();
    });
    on('b-about-back', Game.title);
    on('b-versions-back', Game.title);
    on('b-wheel-back', Game.title);
    on('b-prev', () => Game.selectRealm(Game.sel - 1));
    on('b-next', () => Game.selectRealm(Game.sel + 1));
    on('b-play', () => {
      A.ui('select');
      Game.startRealm(Game.sel);
    });
    on('b-pause', Game.pause);
    on('b-resume', Game.resume);
    on('b-restart', () => {
      A.pause(false);
      Game.startRealm(Game.realm.index);
    });
    on('b-pz-settings', () => Game.openSettings('pause'));
    on('b-quit', Game.quitToWheel);
    on('b-set-back', Game.closeSettings);
    on('b-reset', () => UI().confirm(CH.t('confirmReset'), () => {
      CH.Save.reset();
      UI().applyText();
      Game.title();
    }));
    on('b-fd-retry', Game.retry);
    on('b-fd-wheel', () => Game.openWheel(Game.realm ? Game.realm.index : 0));
    on('b-au-save', UI().saveAura);
    on('b-au-done', () => Game.openWheel());
    /* swipe the Wheel on a phone */
    let sx = null;
    let sy = null;
    $('s-wheel').addEventListener('pointerdown', (e) => {
      sx = e.clientX;
      sy = e.clientY;
    });
    $('s-wheel').addEventListener('pointerup', (e) => {
      if (sx === null || e.target.closest('button')) return;
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dy) < 70) Game.selectRealm(Game.sel + (dx < 0 ? 1 : -1));
    });
  };

  /* a small confirm panel in the game's own style */
  CH.UI.confirm = (text, onYes) => {
    let scr = $('s-confirm');
    if (!scr) {
      scr = document.createElement('section');
      scr.className = 'screen';
      scr.id = 's-confirm';
      scr.style.cssText = 'align-items:center;justify-content:center;padding:20px;background:rgba(4,4,8,.7);z-index:5';
      scr.innerHTML = '<div class="panel narrow"><p class="note" id="cf-text" style="color:var(--ink);font-size:16px"></p><div class="row"><button class="btn primary" id="cf-yes"></button><button class="btn" id="cf-no"></button></div></div>';
      $('ui').appendChild(scr);
    }
    const prev = CH.UI.current;
    $('cf-text').textContent = text;
    $('cf-yes').textContent = CH.lang() === 'id' ? 'Ya' : 'Yes';
    $('cf-no').textContent = CH.lang() === 'id' ? 'Batal' : 'Cancel';
    CH.UI.closeConfirm = () => {
      scr.classList.remove('on');
      CH.UI.current = prev;
      const back = $(prev) && $(prev).querySelector('.btn');
      if (back && !CH.flags.touch) back.focus();
    };
    $('cf-yes').onclick = () => {
      scr.classList.remove('on');
      CH.UI.current = prev;
      onYes();
    };
    $('cf-no').onclick = () => CH.UI.closeConfirm();
    scr.classList.add('on');
    CH.UI.current = 's-confirm';
    if (!CH.flags.touch) setTimeout(() => $('cf-no').focus(), 30);
  };
})();
