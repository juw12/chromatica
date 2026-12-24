/* Chromatica game flow: title, walking the Wheel, motes, waking spirits, the Prism and the Aura, pause, map, saving. */
(() => {
  'use strict';
  const CH = window.CH;
  const U = CH.U;
  const A = CH.Audio;
  const $ = (id) => document.getElementById(id);
  const UI = () => CH.UI;

  const MENU_SONG = {
    id: 'menu', key: 0, mode: 'lydian', bpm: 72, prog: [0, 4, 5, 3],
    sound: { pad: 'triangle', padCut: 1400, arp: [0, 1, 2, 3, 2, 1], arpWave: 'sine', kit: 'soft', bass: 'half', swing: 0, bell: 'glass' },
  };
  const PRISM_SONG = {
    id: 'prism', key: 0, mode: 'lydian', bpm: 76, prog: [0, 5, 3, 4],
    sound: { pad: 'triangle', padCut: 1600, arp: [0, 2, 1, 3, 2, 4, 3, 5], arpWave: 'triangle', kit: 'soft', bass: 'half', swing: 0.05, bell: 'glass' },
  };

  const Game = (CH.Game = { state: 'boot', region: null, songId: null, prompt: null, saveT: 0, tut: null });

  Game.begin = () => {
    A.init();
    A.ui('select');
    Game.title();
  };
  Game.title = () => {
    Game.state = 'title';
    CH.Player.enabled = false;
    CH.Player.show(false);
    CH.Keepsakes.reset();
    CH.Quest.reset();
    document.body.classList.remove('playing');
    UI().setAccent('#f59e0b');
    UI().refreshTitle();
    UI().show('s-title');
    A.playSong(MENU_SONG, { intensity: 0 });
    Game.songId = 'menu';
  };

  /* ---------- starting and saving a journey ---------- */
  Game.start = (fresh) => {
    const d = CH.Save.data;
    if (fresh) {
      const keep = { settings: d.settings, merits: d.merits, showCrown: d.showCrown, lastAura: d.aura || d.lastAura, runs: d.started ? (d.runs || 1) + 1 : d.runs || 1 };
      CH.Save.reset(keep);
      CH.Spirits.list.forEach((sp) => {
        sp.state = 'asleep';
        sp.segs.visible = false;
        CH.World.restoreU[sp.i].value = 0.14;
      });
      CH.World.lightLamps();
      CH.Spirits.motes.forEach((m) => {
        m.found = false;
        m.mesh.visible = true;
      });
    }
    CH.Quest.reset();
    CH.Side.reset();
    CH.Keepsakes.reset();
    CH.Wake.roam('ray');
    UI().fade(true);
    setTimeout(() => {
      CH.Save.data.started = true;
      if (CH.Save.notice==='recoveredJourney') CH.Save.notify('');
      const p = CH.Save.data.pos;
      if (p && !fresh) {
        const lens = CH.Save.data.restingLens;
        const quest = CH.Quest;
        if (lens && quest.owned(lens) && CH.Save.data.strain < 100) {
          quest.setLens(lens);
          quest.vis[lens] = 1;
          for (const tw of Object.values(quest.towers)) {
            const solid = tw.P.climb === lens && !quest.solved(tw.ch);
            tw.ledges.forEach((l) => (l.on = solid));
          }
        }
        CH.Player.place(p[0], p[2], CH.Save.data.yaw, p[1]);
      } else CH.Player.place(0, 34, 0);
      CH.Player.camInit = false;
      CH.Player.refreshScarf();
      CH.World.lightLamps();
      CH.Player.show(true);
      Game.region = undefined;
      CH.Save.save();
      CH.R.precompile();
      UI().fade(false);
      const wasThrough = CH.Save.data.prologue;
      const explore = () => {
        if (!p || fresh || !wasThrough) {
          // Every journey opens on the boardwalk to Starwell. The road chosen in
          // the last prologue scene stays the trail once the boat song is over.
          CH.Player.place(0, 34, 0);
          CH.Player.camInit = false;
          CH.Save.data.trail = CH.Quest.firstRoad();
          Game.saveNow();
        }
        CH.Player.refreshScarf();
        CH.Player.enabled = true;
        Game.state = 'explore';
        UI().resetHud();
        UI().show('s-hud', { noFocus: true });
        document.body.classList.add('playing');
        Game.tut = CH.Save.data.tutorialSeen ? null : { step: 0, t: 0, x: CH.Player.pos.x, z: CH.Player.pos.z };
      };
      if (CH.Save.data.prologue) explore();
      else {
        Game.state = 'story';
        CH.Player.enabled = false;
        CH.Story.prologue(explore);
      }
    }, 450);
  };
  Game.saveNow = () => {
    const P = CH.Player;
    CH.Save.data.pos = [Math.round(P.pos.x * 10) / 10, Math.round(P.pos.y * 10) / 10, Math.round(P.pos.z * 10) / 10];
    CH.Save.data.yaw = Math.round(P.yaw * 100) / 100;
    CH.Save.data.restingLens = CH.Quest.lens;
    CH.Save.save();
  };

  // Start at a bridge. Only a completed Echo lets you return beyond its shrine.
  Game.landAt = (id) => {
    const r = CH.realmById(id);
    const P = CH.Player;
    const a = r ? r.angle : Math.PI;
    const radius = r ? (CH.Side.outcome(id) ? 349 : 19) : 11;
    P.place(Math.sin(a) * radius, Math.cos(a) * radius, r ? a : 0);
    P.camInit = false;
    P.pitch = 0.17;
    CH.Save.data.trail = r ? id : 'prism';
    Game.region = undefined;
    Game.prompt = null;
    Game.saveNow();
  };
  Game.travel = (id) => {
    if (Game.state !== 'map') return;
    // The bridge just chosen replaces a guide that points anywhere else.
    const d = CH.Save.data;
    for (const guide of ['roadPin', 'guiding', 'harbourRoute']) if (d[guide] !== id) d[guide] = null;
    CH.Wake.roam(id);
    Game.landAt(id);
    Game.resume();
    A.chime();
  };
  // Same source for map progress and the compass: stones on story roads,
  // motes on the other nine, and never count the wrong collectible.
  Game.roadProgress = (r) => {
    const story = CH.Story.isStory(r.id);
    const list = story && CH.Colours.CHAPTERS[r.id];
    const n = story ? list.filter(CH.Story.done).length : CH.Save.moteCount(r.id);
    return { story, n, total: story ? list.length : 5, awake: !!CH.Save.data.restored[r.id] };
  };
  const wheelHint = () => {
    const q = CH.Quest;
    const key = q.campDue() ? 'routeCamp' : q.finaleReady() && !CH.Save.data.finale ? 'routeEnd' : 'routeMap';
    return { text: CH.t(key), wheel: true, color: '#fff0bf' };
  };
  // A few steps over a border are not a change of plan: the trail takes the next
  // region's road once you are well inside it.
  let road = null;
  const roadAt = (pos, rad) => {
    const here = rad >= CH.WORLD.prismR ? CH.REALMS[CH.WORLD.sector(pos.x, pos.z)] : null;
    if (here && road && here !== road) {
      const half = Math.PI / 12;
      const turn = Math.atan2(pos.x, pos.z) - road.angle;
      const past = (Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) - half) * rad;
      if (past < Math.min(20, half * rad * 0.5)) return road;
    }
    return (road = here);
  };
  // The key with nothing in reach answers with the next goal. Silence looked like a broken key.
  let answeredAt = -9;
  function nothingHere() {
    const now = CH.G.uTime.value;
    if (now - answeredAt < 3) return;
    answeredAt = now;
    const g = Game.target();
    if (g.wheel) return UI().toast(CH.t('nothingMap'), 4200);
    const { pos, yaw } = CH.Player;
    const dx = g.x - pos.x;
    const dz = g.z - pos.z;
    const rest = g.then ? Math.hypot(g.then.x - g.x, g.then.z - g.z) : 0;
    const off = yaw - Math.atan2(dx, dz);
    const right = Math.atan2(Math.sin(off), Math.cos(off)) * 180 / Math.PI;
    const side = Math.abs(right) < 35 ? 'Ahead' : Math.abs(right) > 135 ? 'Behind' : right > 0 ? 'Right' : 'Left';
    UI().toast(CH.t('nothing', { goal: g.text, m: Math.round(Math.hypot(dx, dz) + rest), side: CH.t('side' + side) }), 4200);
  }
  // One guide at a time: a harbour or star route, a pinned road or the boat song
  // leads. Otherwise it is the next step of the road you are on.
  Game.target = () => {
    const pos = CH.Player.pos;
    const d = CH.Save.data;
    const Q = CH.Quest;
    const rad = Math.hypot(pos.x, pos.z);
    const local = roadAt(pos, rad);
    const port = CH.Harbours.active(pos);
    const onPin = !port && local && local.id === d.roadPin;
    const lead = CH.Harbours.target(pos) || (d.roadPin && !onPin && CH.Side.guide(pos)) || CH.Wake.bearing(pos);
    if (lead) return { x: lead.x, z: lead.z, then: lead.then, text: lead.title, color: lead.tint, lead: true };
    if (port) return { ...CH.Harbours.off(port, pos), text: CH.lang() === 'id' ? 'Jembatan' : 'Bridge', color: port.accent, lead: true };
    const r = local || CH.realmById(d.trail);
    if (!r) {
      if (Q.finaleReady()) return { x: 0, z: 0, text: CH.t('routeEnd'), color: '#ffffff' };
      return wheelHint();
    }
    const id = r.id;
    const goal = (at, text) => ({ x: at.x, z: at.z, text, color: r.ui });
    // Over the lake the way is the causeway first. The distance already counts the rest.
    const causeway = (reach, then, text) => Object.assign(goal({ x: Math.sin(r.angle) * reach, z: Math.cos(r.angle) * reach }, text), { then });
    const named = (name) => r.name + ' · ' + name;
    if (d.restored[id]) {
      const echo = CH.Side.echoTarget && CH.Side.echoTarget(id);
      return echo ? goal(echo, echo.label) : wheelHint();
    }
    if (CH.Story.isStory(id)) {
      const next = CH.Story.next(id);
      if (next !== undefined) {
        const stone = CH.Story.stones.find((s) => s.mi === next);
        const label = CH.t('routeStone', { n: stone.n + 1, m: CH.Colours.CHAPTERS[id].length });
        // Point straight down the causeway until walking diagonally is safe.
        return rad < CH.WORLD.lakeR + 6 ? causeway(150, stone, named(label)) : goal(stone, named(label));
      }
      if (!Q.solved(id)) {
        const tw = Q.towers[id];
        const seen = Q.found(id);
        const lens = seen ? tw.P.climb : tw.P.see;
        const name = CH.realmById(lens).name;
        if (!seen || Q.lens !== lens) return goal(tw, CH.t(seen ? 'routeSolve' : 'routeSee', { name }));
        const step = CH.Player.landing || (CH.Player.grounded && Q.foothold(pos));
        if (step && step.id === id) {
          if (!Q.hinted.steps) {
            Q.hinted.steps = true;
            Q.say(CH.t('routeLeapHint'), 4200, () => Q.solved(id));
          }
          return goal(step.goal, CH.t('routeLeap', { n: step.n, m: step.total }));
        }
        const index = tw.ledges.findIndex((l) => l.top > pos.y + 0.2);
        if (index >= 0) return goal(tw.ledges[index], CH.t('routeJump', { n: index + 1 }));
        return goal(tw, Q.solveText(id));
      }
    } else {
      const mote = CH.Spirits.goalMote(pos, r.index);
      if (mote) {
        const label = named(CH.t('routeMote', { n: CH.Save.moteCount(id) + 1 }));
        const at = mote.mesh.position;
        return Object.assign(rad < CH.WORLD.lakeR + 6 ? causeway(136, at, label) : goal(at, label), { mote });
      }
    }
    return goal(CH.Spirits.list[r.index].sh, CH.t('routeSpirit', { name: r.name }));
  };
  Game.arrived = () => {
    const g = Game.target();
    return Game.state === 'explore' && !g.wheel && !g.then && Math.hypot(g.x - CH.Player.pos.x, g.z - CH.Player.pos.z) < 3;
  };
  Game.orient = () => {
    if (Game.state !== 'explore') return;
    const g = Game.target();
    if (g.wheel) return Game.openMap();
    const P = CH.Player;
    if (Math.hypot(g.x - P.pos.x, g.z - P.pos.z) > 0.5) {
      P.yaw = Math.atan2(g.x - P.pos.x, g.z - P.pos.z);
      P.pitch = 0.18;
    }
    A.ui('move');
  };

  /* ---------- each frame ---------- */
  const regionAt = (x, z) => {
    const r = Math.hypot(x, z);
    if (r < CH.WORLD.lakeR - 10) return null;
    return CH.REALMS[CH.WORLD.sector(x, z)];
  };
  Game.update = (dt) => {
    const P = CH.Player;
    if (Game.state === 'sailing' && CH.Nightjar.update(dt)) return;
    if (Game.state === 'atlas') return;
    const exploring = Game.state === 'explore';
    if (Game.state === 'boot' || Game.state === 'settings' || Game.state === 'about') {
      /* a slow flight around the Prism behind the menus */
      const t = CH.G.uTime.value * 0.035;
      const cam = CH.R.camera;
      cam.position.set(Math.sin(t) * 78, 30 + Math.sin(t * 3) * 4, Math.cos(t) * 78);
      cam.lookAt(Math.sin(t + 2.2) * 120, 22, Math.cos(t + 2.2) * 120);
      CH.World.update(dt, cam.position, cam);
      CH.Lanterns.update(cam.position);
      CH.Spirits.update(dt, cam.position);
      CH.FX.update(dt, A.now(), cam.position, cam);
      return;
    }
    P.update(dt, exploring);
    CH.World.update(dt, P.pos, CH.R.camera);
    CH.Lanterns.update(P.pos);
    CH.Spirits.update(dt, P.pos);
    CH.FX.update(dt, A.now(), P.pos, CH.R.camera);
    CH.Quest.update(dt, exploring);
    CH.Side.update(dt, exploring);
    CH.Keepsakes.update(dt, exploring);
    if (!exploring) return;
    CH.Save.data.seconds += dt;

    /* region changes: banner the first time, music always */
    const realm = regionAt(P.pos.x, P.pos.z);
    const id = realm ? realm.id : null;
    if (id !== Game.region) {
      Game.region = id;
      if (realm && !CH.Save.data.seen[id]) {
        CH.Save.data.seen[id] = true;
        UI().intro(realm);
        // Until the first mote is found, a region that counts them says what they are.
        if (!CH.Story.isStory(id) && !CH.REALMS.some((r) => CH.Save.moteCount(r.id))) {
          CH.Quest.say(CH.t('moteHow', { name: realm.name }), 5600, () => CH.Save.moteCount(id) > 0);
        }
      }
    }
    const songId = id || 'prism';
    const progress = realm && CH.Story.isStory(id) ? CH.Story.acts().filter((a) => CH.Colours.CHAPTERS[id].includes(a.i)).length : realm ? CH.Save.moteCount(id) : 0;
    const intensity = realm ? (CH.Save.data.restored[id] ? 3 : Math.min(3, Math.floor(progress / 2) + (progress > 0 ? 1 : 0))) : 1;
    if (songId !== Game.songId) {
      Game.songId = songId;
      A.playSong(realm || PRISM_SONG, { intensity });
    } else if (A.song && A.song.intensity !== intensity) A.setIntensity(intensity);

    /* motes */
    CH.Spirits.motes.forEach((m) => {
      if (m.found) return;
      const dx = m.mesh.position.x - P.pos.x;
      const dz = m.mesh.position.z - P.pos.z;
      const dy = m.mesh.position.y - (P.pos.y + 1.2);
      if (dx * dx + dz * dz < 16 && Math.abs(dy) < 3.6) {
        const n = CH.Spirits.collect(m);
        A.mote(n);
        CH.FX.burst(m.mesh.position, CH.col(m.realm.glow), 50, 9, 0.6, 1.1, null, true);
        CH.FX.ring(m.mesh.position, CH.col(m.realm.glow), 0.5, 7, 0.8, 0.9);
        if (!CH.Story.isStory(m.realm.id)) UI().toast(n >= 5 ? CH.t('allMotes', { name: m.realm.name }) : CH.t('moteFound', { n }));
        if (n >= 5) setTimeout(() => A.stir(), 600);
        Game.saveNow();
      }
    });

    /* story regions: a finished road and its solved puzzle stir the spirit */
    CH.Story.STORY_REGIONS.forEach((ch) => {
      const s = CH.Spirits.list[CH.realmById(ch).index];
      if (s.state === 'asleep' && CH.Story.ready(ch)) {
        s.state = 'stirring';
        UI().toast(CH.t('stirsStory', { name: s.realm.name }));
        A.stir();
      }
    });
    const stone = CH.Story.update(dt, P.pos);
    const waystar = CH.Waystars.update(P.pos);
    CH.Atlas.moveCrown();

    /* what you can do here */
    Game.prompt = null;
    const Q = CH.Quest;
    const sp = CH.Spirits.list.find((s) => Math.hypot(s.sh.x - P.pos.x, s.sh.z - P.pos.z) < 16);
    const puzzle = Q.near(P.pos);
    const harbour = CH.Harbours.prompt(P.pos);
    let sideStory = null;
    if (sp) {
      const sid = sp.realm.id;
      const story = CH.Story.isStory(sid);
      if (sp.state === 'stirring') {
        const text = story && !Q.won(sid) ? CH.t('faceOf', { name: Q.who(sid) }) + ' · ' + sp.realm.name : CH.t('wake', { name: sp.realm.name });
        Game.prompt = { text, action: () => Game.wake(sp) };
      } else if (sp.state === 'asleep') {
        Game.prompt = { text: story ? (CH.Story.chapterDone(sid) ? CH.t('needPuzzle') : CH.t('asleepStory', { name: sp.realm.name })) : CH.t('asleep', { name: sp.realm.name }) };
      }
    } else if (stone) {
      Game.prompt = { text: CH.t('listen') + ' · ' + stone.realm.name, action: () => Game.moment(stone) };
    } else if (puzzle) {
      Game.prompt = { text: Q.solveText(puzzle.ch), action: () => Q.solve(puzzle.ch) };
    } else if (Math.hypot(P.pos.x, P.pos.z) < 16 && Q.finaleReady()) {
      Game.prompt = { text: CH.t('enterPrism'), action: () => Game.scene(() => Q.finale()) };
    } else if (waystar && (CH.Waystars.answer(waystar.r.id) === null || !CH.Side.near())) {
      const key = CH.Waystars.answer(waystar.r.id) === null ? 'starVisit' : 'starRead';
      Game.prompt = { text: CH.t(key, { name: waystar.r.name }), action: () => Game.scene(done => CH.Waystars.visit(waystar, done)) };
    } else if (harbour) {
      Game.prompt = harbour;
    } else if ((sideStory = CH.Keepsakes.near() || CH.Side.near())) {
      const run = sideStory.run;
      Game.prompt = { text: sideStory.text, action: () => Game.scene(run) };
    }
    /* back on the Prism island after two story roads: the Camp */
    if (Q.campDue() && Math.hypot(P.pos.x, P.pos.z) < CH.WORLD.prismR - 2) {
      Game.scene((done) => Q.camp(done));
      return;
    }
    if (P.interactPressed) {
      P.interactPressed = false;
      if (!Game.prompt) nothingHere();
      else if (Game.prompt.action) Game.prompt.action();
      if (Game.state !== 'explore') return;
    }
    if (P.chimePressed) {
      P.chimePressed = false;
      const pin = CH.Keepsakes.worn();
      if (pin) A.memoryPhrase(pin.road,pin.memory.notes);
      else A.chime();
      CH.Keepsakes.footlights(P.pos,Game.target());
      CH.Wake.call(P.pos);
      CH.Spirits.chime(P.pos);
      CH.FX.ring(P.av.head.getWorldPosition(new THREE.Vector3()), CH.col(realm ? realm.glow : '#ffffff'), 0.5, 14, 1, 0.7);
      if (Game.tut && Game.tut.step === 2) Game.tut.chimed = true;
    }
    if (P.mapPressed) {
      P.mapPressed = false;
      Game.openMap();
      return;
    }
    if (P.journalPressed) {
      P.journalPressed = false;
      Game.openJournal('explore');
      return;
    }

    /* compass: the shrine of this region, revealed motes, the Prism */
    const marks = [];
    const ang = (x, z) => Math.atan2(x - P.pos.x, z - P.pos.z);
    CH.Spirits.list.forEach((s) => {
      if (realm && s.realm.id === realm.id) marks.push({ angle: ang(s.sh.x, s.sh.z), cls: s.state === 'stirring' ? 'goal' : '', color: s.realm.ui });
    });
    CH.Spirits.motes.forEach((m) => {
      if (!m.found && m.revealed > 0) marks.push({ angle: ang(m.mesh.position.x, m.mesh.position.z), cls: '', color: '#ffffff' });
    });
    if (realm && CH.Story.isStory(id)) {
      const nextIndex = CH.Story.next(id);
      const next = CH.Story.stones.find((s) => s.mi === nextIndex);
      if (next) marks.push({ angle: ang(next.x, next.z), cls: 'goal', color: realm.ui });
      const tw = Q.towers[id];
      if (tw && !Q.solved(id) && (Q.found(id) || CH.Story.chapterDone(id))) marks.push({ angle: ang(tw.x, tw.z), cls: 'goal', color: CH.realmById(tw.P.see).ui });
      CH.Side.compass(id, ang).forEach((m) => marks.push(m));
    }
    if (!realm) {
      /* on the island and the lake: the three story roads that are still asleep */
      CH.Story.STORY_REGIONS.forEach((ch) => {
        const r = CH.realmById(ch);
        if (!CH.Save.data.restored[ch]) marks.push({ angle: ang(Math.sin(r.angle) * 220, Math.cos(r.angle) * 220), cls: 'goal', color: r.ui });
      });
    }
    marks.push({ angle: ang(0, 0), cls: 'mark', label: '&#9671;', color: '#ffffff' });
    const goal = Game.target();
    CH.Spirits.goal = goal.mote || null;
    if (goal.lead) marks.push({ angle: ang(goal.x, goal.z), cls: 'mark', label: '\u2726', color: goal.color });
    UI().hud({
      region: id, harbour: id ? null : CH.Harbours.active(P.pos)?.id || null,
      motes: id ? CH.Save.moteCount(id) : 0, awake: CH.Save.restoredCount(), prompt: Game.prompt, yaw: P.yaw, marks,
    });
    UI().trail(goal, P);
    Game.tutorialTick(dt);
    Game.saveT += dt;
    if (Game.saveT > 5) {
      Game.saveT = 0;
      Game.saveNow();
    }
  };

  /* ---------- waking a spirit ---------- */
  Game.wake = (sp) => {
    if (sp.state !== 'stirring' || Game.state !== 'explore') return;
    Game.prompt = null;
    Game.state = 'reflect';
    CH.Player.enabled = false;
    CH.Player.vel.set(0, 0, 0);
    document.body.classList.remove('playing');
    A.setIntensity(1);
    const finish = () => {
      Game.prompt = null;
      CH.Save.data.restored[sp.realm.id] = true;
      CH.Spirits.awaken(sp.i);
      CH.World.lightLamps();
      CH.Player.refreshScarf();
      A.awaken();
      CH.FX.flash(0.35);
      CH.FX.burst(sp.core.position, sp.color, 160, 22, 1.2, 1.8, null, true);
      Game.state = 'explore';
      CH.Player.enabled = true;
      UI().show('s-hud', { noFocus: true });
      document.body.classList.add('playing');
      UI().resetHud();
      UI().toast(CH.t('awakeNow', { name: sp.realm.name }));
      const story = CH.Story.isStory(sp.realm.id);
      if (story) {
        const d = CH.Save.data;
        if (d.roadPin===sp.realm.id) d.roadPin=null;
        d.storyOrder = d.storyOrder.filter((x) => x !== sp.realm.id).concat([sp.realm.id]);
      }
      Game.saveNow();
      if (CH.Spirits.allAwake()) setTimeout(() => UI().toast(CH.t('prismCalls')), 3500);
      else if (story && CH.Quest.finaleReady()) setTimeout(() => UI().toast(CH.t('storyCalls'), 3600), 3500);
      Game.songId = null;
      Game.saveNow();
    };
    if (CH.Story.isStory(sp.realm.id)) {
      /* a story spirit wakes once the one caught in its shadow is reached: a Resonance encounter */
      const speak = () => CH.Story.spiritSpeaks(sp.realm, finish);
      if (CH.Quest.won(sp.realm.id)) speak();
      else CH.Quest.encounter(sp.realm.id, speak, () => Game.toWorld());
    } else {
      UI().reflect(sp.realm, (k) => {
        CH.Save.data.answers[sp.realm.id] = k;
        finish();
      });
    }
  };

  /* back to walking after a dialogue */
  Game.toWorld = () => {
    Game.prompt = null;
    Game.state = 'explore';
    CH.Player.enabled = true;
    document.body.classList.add('playing');
    UI().resetHud();
    UI().show('s-hud', { noFocus: true });
    Game.songId = null;
    Game.saveNow();
  };
  /* a scene that stops the walk: the Camp, the finale */
  Game.scene = (run) => {
    if (Game.state !== 'explore') return;
    Game.prompt = null;
    Game.state = 'story';
    CH.Player.enabled = false;
    CH.Player.vel.set(0, 0, 0);
    document.body.classList.remove('playing');
    A.setIntensity(1);
    run(Game.toWorld);
  };

  /* a story moment on the road */
  Game.moment = (stone) => {
    if (Game.state !== 'explore') return;
    Game.prompt = null;
    Game.state = 'story';
    CH.Player.enabled = false;
    CH.Player.vel.set(0, 0, 0);
    document.body.classList.remove('playing');
    A.setIntensity(1);
    CH.Story.play(stone.mi, () => {
      CH.FX.burst(stone.mesh.position, CH.col(stone.realm.glow), 60, 10, 0.7, 1.2, null, true);
      A.mote(stone.n);
      CH.Keepsakes.reveal(stone.mi);
      Game.state = 'explore';
      CH.Player.enabled = true;
      document.body.classList.add('playing');
      UI().resetHud();
      UI().show('s-hud', { noFocus: true });
      Game.songId = null;
      Game.saveNow();
    });
  };

  /* the Mirror: your reading, any time */
  Game.openMirror = (from) => {
    if (Game.state !== 'explore' && Game.state !== 'paused') return;
    Game.mirrorFrom = from || (Game.state === 'paused' ? 'pause' : 'explore');
    Game.state = 'mirror';
    CH.Player.enabled = false;
    document.body.classList.remove('playing');
    UI().mirror();
  };
  /* the Journal: roads, side stories, companions */
  Game.openJournal = (from) => {
    if (Game.state !== 'explore' && Game.state !== 'paused') return;
    Game.journalFrom = from || (Game.state === 'paused' ? 'pause' : 'explore');
    Game.state = 'journal';
    CH.Player.enabled = false;
    document.body.classList.remove('playing');
    $('journal-body').innerHTML = CH.Side.journalHtml();
    UI().show('s-journal');
    $('journal-body').scrollTop = 0;
  };
  Game.closeJournal = () => {
    if (Game.journalFrom === 'pause') {
      Game.state = 'paused';
      UI().show('s-pause', { keep: ['s-hud'] });
    } else Game.resume(true);
  };
  Game.closeMirror = () => {
    if (Game.mirrorFrom === 'pause') {
      Game.state = 'paused';
      UI().show('s-pause', { keep: ['s-hud'] });
    } else Game.resume(true);
  };

  /* ---------- the Prism and the Aura ---------- */
  Game.computeAura = () => {
    if (CH.Story.acts().length >= 6) {
      const R = CH.Story.reading();
      return { top: R.primary, second: R.secondary, score: R.aff };
    }
    const score = {};
    CH.REALMS.forEach((r) => (score[r.id] = 0));
    Object.keys(CH.Save.data.answers).forEach((id) => {
      const lore = CH.LORE[id];
      const a = lore && lore.answers[CH.Save.data.answers[id]];
      if (a) Object.keys(a[1]).forEach((k) => (score[k] += a[1][k]));
    });
    const ids = Object.keys(score).sort((x, y) => score[y] - score[x] || CH.realmById(x).index - CH.realmById(y).index);
    return { top: ids[0], second: ids[1], score };
  };
  Game.finale = () => {
    const res = Game.computeAura();
    CH.Save.data.aura = { top: res.top, second: res.second };
    CH.Save.data.finale = true;
    Game.saveNow();
    A.awaken();
    CH.FX.flash(0.6);
    Game.showAura(res, true);
  };
  Game.showAura = (res, fresh) => {
    // Echoes after the ending can change a reading. Keep the card, copied
    // result and Mirror on the same journey instead of showing a stale pair.
    if (!res && CH.Story.acts().length >= 6) {
      res = Game.computeAura();
      if (CH.Save.data.aura) {
        CH.Save.data.aura = { top: res.top, second: res.second };
        CH.Save.save();
      }
    }
    res = res || (CH.Save.data.aura ? Object.assign({}, CH.Save.data.aura) : Game.computeAura());
    Game.state = 'aura';
    CH.Player.enabled = false;
    document.body.classList.remove('playing');
    if (fresh && CH.Spirits.allAwake()) UI().toast(CH.t('finaleLine'));
    UI().aura(res);
    A.playSong(CH.realmById(res.top), { intensity: fresh ? 3 : 1 });
    Game.songId = res.top;
  };
  Game.leaveAura = () => {
    if (CH.Save.data.started && Game.wasExploring) Game.resume(true);
    else Game.title();
  };

  /* ---------- pause and map ---------- */
  Game.pause = () => {
    if (Game.state !== 'explore') return;
    Game.state = 'paused';
    Game.saveNow();
    CH.Player.enabled = false;
    A.pause(true);
    document.body.classList.remove('playing');
    const r = Game.region ? CH.realmById(Game.region) : null;
    const town = r ? null : CH.Harbours.active(CH.Player.pos);
    $('pz-region').textContent = r ? r.numeral + ' · ' + r.name : town ? town.name : CH.t('prismName');
    UI().show('s-pause', { keep: ['s-hud'] });
  };
  Game.resume = (force) => {
    if (Game.state !== 'paused' && Game.state !== 'map' && !force) return;
    A.pause(false);
    Game.state = 'explore';
    CH.Player.enabled = true;
    document.body.classList.add('playing');
    UI().resetHud();
    UI().show('s-hud', { noFocus: true });
  };
  Game.openMap = () => {
    if (Game.state !== 'explore' && Game.state !== 'paused') return;
    Game.state = 'map';
    CH.Player.enabled = false;
    document.body.classList.remove('playing');
    UI().map(CH.Player.pos);
  };
  Game.openSettings = (from) => {
    Game.settingsFrom = from;
    if (from !== 'pause') Game.state = 'settings';
    UI().buildSettings();
    UI().show('s-settings', from === 'pause' ? { keep: ['s-hud'] } : undefined);
  };
  Game.closeSettings = () => {
    if (Game.settingsFrom === 'pause') UI().show('s-pause', { keep: ['s-hud'] });
    else Game.title();
  };
  Game.back = () => {
    const cur = UI().current;
    A.ui('back');
    if (cur === 's-confirm') return UI().closeConfirm();
    if (cur === 's-reflect' && CH.Keepsakes.view) return CH.Keepsakes.leaveLook();
    if (Game.state === 'explore') return Game.pause();
    if (cur === 's-helm') return CH.Wake.back();
    if (cur === 's-nightjar') return CH.Nightjar.finish();
    if (cur === 's-atlas') return CH.Atlas.close();
    if (cur === 's-settings') return Game.closeSettings();
    if (cur === 's-pause' || cur === 's-map') return Game.resume();
    if (Game.state === 'mirror') return Game.closeMirror();
    if (Game.state === 'journal') return Game.closeJournal();
    if (cur === 's-about' || cur === 's-versions') return Game.title();
    if (cur === 's-help') return UI().show('s-pause', { keep: ['s-hud'] });
    if (cur === 's-aura') return Game.leaveAura();
    if (cur === 's-mirror') return Game.closeMirror();
  };
  window.addEventListener('pagehide', () => {
    if (Game.state === 'explore') Game.saveNow();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && Game.state === 'explore') Game.pause();
  });
  window.addEventListener('keydown', (e) => {
    // UI.back may just have resumed play on this same Escape event. Do not pause again.
    if (e.defaultPrevented || e.repeat || UI().current === 's-confirm') return;
    if (e.code === 'KeyP' && UI().current === 's-pause') return Game.resume();
    if ((e.code === 'Escape' || e.code === 'KeyP') && Game.state === 'explore') {
      Game.pause();
      e.preventDefault();
    } else if (e.code === 'KeyM' && Game.state === 'map') {
      /* the walker's own key handler comes after this one: stop it, or the same key would open the map again */
      Game.resume();
      e.preventDefault();
      e.stopImmediatePropagation();
    } else if (e.code === 'KeyJ' && Game.state === 'journal') {
      Game.closeJournal();
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  });

  /* ---------- first steps ---------- */
  const tutText = (base) => {
    const dev = CH.Player.device;
    return CH.t(base + (dev === 'touch' ? 'Touch' : dev === 'pad' ? 'Pad' : 'Mouse'));
  };
  Game.tutorialTick = (dt) => {
    const tu = Game.tut;
    if (!tu) return;
    const P = CH.Player;
    const cue = CH.Wake.lesson(P.pos);
    const busy = !!Game.prompt?.action || !!CH.Harbours.active(P.pos) || CH.Quest.noteT > 0;
    // The boat song, a pier, a prompt or news has the floor. The general tips wait for their turn.
    if (!tu.step || !(cue || busy)) tu.t += dt;
    let text = null;
    if (tu.step === 0) {
      text = tutText('tutMove');
      if (Math.hypot(P.pos.x - tu.x, P.pos.z - tu.z) > 12 && tu.t > 2) {
        tu.step = 1;
        tu.t = 0;
      }
    } else if (tu.step === 1) {
      text = tutText('tutJump');
      if (P.airTime > 0.3 || tu.t > 9) {
        tu.step = 2;
        tu.t = 0;
      }
    } else if (tu.step === 2) {
      text = tutText('tutChime');
      if (tu.chimed || tu.t > 10) {
        tu.step = CH.Save.data.lenses.length ? 25 : 3;
        tu.t = 0;
      }
    } else if (tu.step === 25) {
      /* the first Lens: shown once, at the start */
      text = tutText('tutLens');
      if (CH.Quest.lens || tu.t > 14) {
        tu.step = 3;
        tu.t = 0;
      }
    } else if (tu.step === 3) {
      text = tutText('tutGoal');
      if (tu.t > 9) {
        Game.tut = null;
        CH.Save.data.tutorialSeen = true;
        CH.Save.save();
      }
    }
    if (cue) text = cue;
    if (tu.step===3 && CH.Save.data.roadPin) text=null;
    if (busy) text = null;
    if (text !== tu.shown) {
      tu.shown = text;
      UI().tutorial(text);
    }
    if (!Game.tut) UI().tutorial(null);
  };

  /* the test bot walks towards the nearest unfound mote, else the region's spirit */
  Game.autoGoal = () => {
    const P = CH.Player;
    if (Game.prompt && Game.prompt.action) {
      Game.prompt.action();
      return null;
    }
    const stir = CH.Spirits.list.find((s) => s.state === 'stirring');
    const near = CH.Spirits.nearestMote(P.pos, Game.botRegion);
    const goal = stir ? { x: stir.sh.x, z: stir.sh.z } : near ? { x: near.m.mesh.position.x, z: near.m.mesh.position.z } : null;
    if (!goal) return null;
    /* in the lake, use the bridges: back to the island, then out along the goal's bridge */
    const W = CH.WORLD;
    const r = Math.hypot(P.pos.x, P.pos.z);
    const gr = Math.hypot(goal.x, goal.z);
    if (r < W.lakeR + 20 && gr > W.lakeR) {
      const sect = Math.PI / 6;
      const ta = Math.round(Math.atan2(goal.x, goal.z) / sect) * sect;
      const pa = Math.atan2(P.pos.x, P.pos.z);
      const off = Math.abs(Math.atan2(Math.sin(pa - ta), Math.cos(pa - ta)));
      if (off * r > 3 && r > W.prismR - 4) return { x: Math.sin(pa) * (W.prismR - 10), z: Math.cos(pa) * (W.prismR - 10) };
      return { x: Math.sin(ta) * (W.lakeR + 34), z: Math.cos(ta) * (W.lakeR + 34) };
    }
    return goal;
  };

  /* ---------- buttons ---------- */
  Game.bind = () => {
    const on = (id, fn) => $(id).addEventListener('click', (e) => {
      e.stopPropagation();
      fn();
    });
    on('b-begin', Game.begin);
    /* people press anywhere on the first page, not only on its button */
    $('s-boot').addEventListener('click', Game.begin);
    /* Every page has the same way out, always in sight: the cross at its top corner, or a press beside the page. */
    document.querySelectorAll('#ui > .screen > .panel, #s-map .map-side').forEach((page) => {
      const screen = page.closest('.screen');
      const cross = document.createElement('button');
      cross.type = 'button';
      cross.className = 'cross';
      cross.tabIndex = -1; // keys and pads already have Escape and B, and keep their first button
      cross.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg><span class="sr-only" data-t="back"></span>';
      cross.addEventListener('click', Game.back);
      page.prepend(cross);
      let beside = false;
      screen.addEventListener('pointerdown', (e) => (beside = e.target === screen));
      screen.addEventListener('click', (e) => beside && e.target === screen && Game.back());
    });
    UI().applyText();
    on('b-continue', () => {
      A.ui('select');
      Game.start(false);
    });
    on('b-new', () => {
      A.ui('select');
      if (CH.Save.notice==='damagedJourney') UI().confirm(CH.t('replaceDamaged'), () => Game.start(true));
      else if (CH.Save.data.started) UI().confirm(CH.t('confirmNew'), () => Game.start(true));
      else Game.start(true);
    });
    on('b-aura', () => {
      A.ui('select');
      Game.wasExploring = false;
      Game.showAura(null, false);
    });
    on('b-settings', () => {
      A.ui('select');
      Game.openSettings('title');
    });
    on('b-about', () => {
      A.ui('select');
      Game.state = 'about';
      UI().show('s-about');
    });
    on('b-versions', () => {
      A.ui('select');
      Game.state = 'about';
      UI().versions();
    });
    on('b-about-back', Game.title);
    on('b-versions-back', Game.title);
    on('b-pause', Game.pause);
    on('b-map', Game.openMap);
    on('b-map-back', () => Game.resume());
    on('b-home', () => Game.travel('prism'));
    /* on the spot there is nowhere left to turn, so the road button does what the prompt offers */
    on('b-trail', () => (Game.prompt?.action && Game.arrived() ? Game.prompt.action() : Game.orient()));
    on('b-resume', () => Game.resume());
    on('b-pz-map', Game.openMap);
    on('b-pz-mirror', () => Game.openMirror('pause'));
    on('b-mirror', () => Game.openMirror('explore'));
    on('b-mirror-back', Game.closeMirror);
    on('b-journal', () => Game.openJournal('explore'));
    on('b-pz-journal', () => Game.openJournal('pause'));
    on('b-pz-help', () => {
      A.ui('select');
      const dev = CH.Player.device === 'touch' ? 2 : CH.Player.device === 'pad' ? 1 : 0;
      const rows = [
        ['ctrlMove', ['WASD', CH.t('ctrlLeftStick'), CH.t('ctrlStick')]], ['ctrlLook', [CH.t('ctrlDrag'), CH.t('ctrlRightStick'), CH.t('ctrlDragTouch')]],
        ['ctrlJump', ['Space', 'A', CH.t('ctrlArrow')]], ['ctrlAct', ['E', 'A', CH.t('ctrlSign')]], ['ctrlLens', ['Q · 1 2 3', 'LB', CH.t('ctrlEye')]],
        ['routeFace', ['R', 'RB', CH.t('ctrlRoad')]],
        ['ctrlChime', ['F', 'X', CH.t('ctrlBell')]], ['ctrlMap', ['M', 'Y', CH.t('ctrlMapBtn')]], ['ctrlJournal', ['J', 'View', CH.t('ctrlBook')]], ['atlas', ['T', 'Start → Atlas', CH.t('atlas')]],
        ['ctrlAnswer', ['1 – 9', 'A', CH.t('ctrlTap')]], ['ctrlPause', ['Esc · P', 'Start', CH.t('ctrlPauseBtn')]],
      ];
      $('help-list').innerHTML = rows.map(([k, v]) => '<dt>' + v[dev] + '</dt><dd>' + CH.t(k) + '</dd>').join('');
      UI().show('s-help', { keep: ['s-hud'] });
    });
    on('b-help-back', () => UI().show('s-pause', { keep: ['s-hud'] }));
    on('b-journal-back', Game.closeJournal);
    $('journal-body').addEventListener('click', e => {
      const button=e.target.closest('button[data-road]');
      if (button) CH.Side.pin(button.dataset.road);
    });
    on('b-declare', () => {
      CH.UI.panel({
        speaker: CH.t('lightSpeaks'),
        text: CH.t('declareQ'),
        question: CH.t('declareNote'),
        grid: true,
        choices: CH.Colours.COLOURS.map((c) => ({ text: c.name, value: c.id, dot: c.hex })).concat([{ text: CH.t('unsure'), value: null }]),
        onChoose: (v) => {
          CH.Save.data.declared = v;
          CH.Save.save();
          UI().mirror();
        },
      });
    });
    on('b-pz-settings', () => Game.openSettings('pause'));
    on('b-quit', () => {
      A.pause(false);
      Game.saveNow();
      Game.title();
    });
    on('b-set-back', Game.closeSettings);
    on('b-reset', () => UI().confirm(CH.t('confirmReset'), () => {
      CH.Garden.clear();
      CH.Wake.clear();
      CH.Save.reset();
      location.reload();
    }));
    on('b-ferry', () => {
      if (Game.state !== 'aura' || !CH.Save.data.finale) return;
      const ui = $('ui');
      ui.inert = true;
      Game.state = 'ferry';
      A.pause(true);
      Game.ferry = CH.Ferry.open($('ferry'), {
        journey: CH.Save.data,
        muted: CH.flags.mute,
        onEnding() {
          CH.Save.data.ferryHome = true;
          CH.Save.save();
        },
        onClose() {
          Game.ferry = null;
          Game.state = 'aura';
          ui.inert = false;
          A.pause(false);
          $('b-ferry').focus({ preventScroll: true });
        },
      });
    });
    on('b-au-save', UI().saveAura);
    on('b-au-copy', () => CH.Side.copyResult());
    on('b-au-again', () => {
      A.ui('select');
      UI().confirm(CH.t('confirmAgain'), () => Game.start(true));
    });
    on('b-au-done', () => {
      Game.wasExploring = CH.Save.data.started;
      Game.leaveAura();
    });
    $('h-prompt').addEventListener('click', () => {
      if (Game.state === 'explore' && Game.prompt && Game.prompt.action) Game.prompt.action();
    });
    on('b-lens', () => {
      CH.Quest.useLens('cycle');
    });
  };

  /* a small confirm panel in the game's own style */
  CH.UI.confirm = (text, onYes) => {
    let scr = $('s-confirm');
    if (!scr) {
      scr = document.createElement('section');
      scr.className = 'screen';
      scr.id = 's-confirm';
      scr.setAttribute('role', 'alertdialog');
      scr.setAttribute('aria-modal', 'true');
      scr.setAttribute('aria-labelledby', 'cf-text');
      scr.style.cssText = 'align-items:center;justify-content:center;padding:20px;background:rgba(4,4,8,.7);z-index:5';
      scr.innerHTML = '<div class="panel narrow"><p class="note" id="cf-text" style="color:var(--ink);font-size:16px"></p><div class="row"><button class="btn primary" id="cf-yes"></button><button class="btn" id="cf-no"></button></div></div>';
      $('ui').appendChild(scr);
    }
    const prev = CH.UI.current;
    const source = document.activeElement;
    scr.inert = false;
    if ($(prev)) $(prev).inert = true;
    $('cf-text').textContent = text;
    $('cf-yes').textContent = CH.lang() === 'id' ? 'Ya' : 'Yes';
    $('cf-no').textContent = CH.lang() === 'id' ? 'Batal' : 'Cancel';
    CH.UI.closeConfirm = () => {
      scr.classList.remove('on');
      scr.inert = true;
      if ($(prev)) $(prev).inert = false;
      CH.UI.current = prev;
      if (source && source.isConnected && source.offsetParent) source.focus({ preventScroll: true });
    };
    $('cf-yes').onclick = () => {
      CH.UI.closeConfirm();
      onYes();
    };
    $('cf-no').onclick = () => CH.UI.closeConfirm();
    scr.classList.add('on');
    CH.UI.current = 's-confirm';
    if (!CH.flags.touch) $('cf-no').focus({ preventScroll: true });
  };
})();
