/* Chromatica quests (M2 to M4 in docs/GDD-MVP.md): the three Lenses and Strain, a two-Lens puzzle on each story
   road, Cinder, Kestrel and Briar walking with you, Resonance encounters at the three story shrines, the Camp, and the
   finale at the Prism. */
(() => {
  'use strict';
  const CH = window.CH;
  const U = CH.U;
  const K = CH.Colours;
  const L = K.L;
  const $ = (id) => document.getElementById(id);
  const tx = (o) => (o && o[CH.lang()] !== undefined ? o[CH.lang()] : o);
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const D = () => CH.Save.data;

  const LENSES = ['ember', 'cerulean', 'rose'];
  const STORY = ['ember', 'cerulean', 'rose'];
  const FRIENDS = ['bara', 'tirta', 'kasih'];
  const COMP_OF = { ember: 'bara', cerulean: 'tirta', rose: 'kasih' };
  const COLOUR_OF = { bara: 'ember', tirta: 'cerulean', kasih: 'rose' };
  /* a companion joins after the moment where you meet them */
  const JOIN_AFTER = { bara: 4, tirta: 10, kasih: 15 };
  /* trust a companion needs: to walk with you, to share their Lens, to blend with you (docs/GDD-MVP.md, D11) */
  const TRUST = { follow: 20, free: 40, blend: 55 };
  /* Strain per second through a Lens that is not free, recovery per second, the cost of reaching for a colour
     that is not yours, and the level a tired eye must fall to before a Lens works again */
  const STRAIN = { cost: 5, recover: 12, stretch: 20, unlock: 50 };
  const E_PATIENCE_START = 6;
  const LENS_TIME_CAP = 60;

  /* each story road hides one thing: one Lens shows it, another shows the way up to it */
  const PUZZLES = {
    ember: { see: 'cerulean', climb: 'ember', side: 1, item: 'valve', key: 'Ember' },
    cerulean: { see: 'rose', climb: 'cerulean', side: -1, item: 'record', key: 'Cerulean' },
    rose: { see: 'cerulean', climb: 'rose', side: 1, item: 'stone', key: 'Rose' },
  };

  /* Resonance encounters: someone caught in their colour's shadow, and the knots that hold them */
  const knot = (c, hidden, need, line) => ({ c, hidden, need, line });
  const ENCOUNTERS = {
    ember: {
      who: L('Captain Varr', 'Kapten Varr'), shadow: 'ember', patience: 5,
      intro: L('Captain Varr stands in front of the sleeping spirit with his hammer. "One cold evening and everyone forgets who we are. Tomorrow every fire burns again, all night. Stand aside."',
        'Kapten Varr berdiri di depan roh yang tertidur, memegang palunya. "Satu malam dingin dan semua orang lupa siapa kita. Besok semua api menyala lagi, sepanjang malam. Minggir."'),
      shadowLine: L('"More fire? Yes. That is what I have been saying." He grips the hammer tighter.', '"Lebih banyak api? Ya. Itu yang dari tadi kukatakan." Ia menggenggam palunya makin erat.'),
      win: L('Varr sets the hammer down on the anvil and leaves it there. "Tomorrow, then. In shifts." Behind him, the spirit of Emberfall opens its eyes.',
        'Varr meletakkan palunya di landasan dan membiarkannya di sana. "Besok, kalau begitu. Bergiliran." Di belakangnya, roh Emberfall membuka matanya.'),
      knots: [
        knot('dusk', false, L('permission to rest', 'izin untuk beristirahat'),
          L('The hammer lowers. "Rest... My father never rested. I thought that was what made him strong."', 'Palunya turun. "Istirahat... Ayahku tak pernah beristirahat. Kukira itulah yang membuatnya kuat."')),
        knot('stone', true, L('a plan that keeps the fire alive', 'rencana yang menjaga apinya tetap hidup'),
          L('"Shifts, written down, so nobody has to be a hero every night." He almost smiles.', '"Giliran jaga, tertulis, supaya tak ada yang harus jadi pahlawan setiap malam." Ia hampir tersenyum.')),
        knot('jade', true, L('someone to look after his people', 'seseorang yang menjaga orang-orangnya'),
          L('"You would watch over them? Then I could sleep without counting them in my head."', '"Kamu mau menjaga mereka? Kalau begitu aku bisa tidur tanpa menghitung mereka di kepalaku."')),
      ],
    },
    cerulean: {
      who: L('The Chief Measurer', 'Kepala Pengukur'), shadow: 'cerulean', patience: 5,
      intro: L('The Chief Measurer has spread six years of charts over the shrine steps. "The levee held by luck, and luck is not data. We measure again, for as long as it takes."',
        'Kepala Pengukur membentangkan grafik enam tahun di tangga kuil. "Tanggul itu bertahan karena untung, dan untung bukan data. Kita mengukur lagi, selama apa pun yang dibutuhkan."'),
      shadowLine: L('"Yes. More data. Another year of it, at least." He reaches for a fresh sheet.', '"Ya. Lebih banyak data. Setahun lagi, paling tidak." Ia meraih lembar baru.'),
      win: L('The Chief Measurer folds the charts one by one and stamps the order to build. The spirit of Cerulean Spires stirs above the water.',
        'Kepala Pengukur melipat grafiknya satu per satu dan mencap perintah untuk membangun. Roh Menara Cerulean bergerak di atas air.'),
      knots: [
        knot('ember', false, L('permission to act before he is sure', 'izin untuk bertindak sebelum ia yakin'),
          L('"Act at eighty percent..." He looks at Kestrel\'s numbers again. "It held because someone did."', '"Bertindak di delapan puluh persen..." Ia melihat angka Kestrel sekali lagi. "Tanggul itu bertahan karena ada yang bertindak."')),
        knot('violet', true, L('a picture of what comes after', 'gambaran tentang apa yang datang sesudahnya'),
          L('"A city on the high ground." He sketches it in the margin of a chart. "I had stopped imagining anything."', '"Kota di tanah yang tinggi." Ia membuat sketsanya di pinggir grafik. "Aku sudah berhenti membayangkan apa pun."')),
        knot('rose', true, L('to grieve the last flood', 'berduka atas banjir yang lalu'),
          L('His voice breaks. "My sister lived in the low town. I measure so I can never be wrong again."', 'Suaranya pecah. "Adikku tinggal di kota bawah. Aku mengukur supaya aku tak pernah salah lagi."')),
      ],
    },
    rose: {
      who: L('Grandmother Elowen', 'Nenek Elowen'), shadow: 'rose', patience: 5,
      intro: L('Grandmother Elowen sits on the boundary with her arms crossed. "Twenty years I have guarded this row. If I let go now, what was it all for?"',
        'Nenek Elowen duduk di batas kebun dengan tangan terlipat. "Dua puluh tahun aku menjaga barisan ini. Kalau aku melepaskannya sekarang, untuk apa semua itu?"'),
      shadowLine: L('"Love? I love this family. That is why I will never forgive them." She holds on tighter.', '"Cinta? Aku mencintai keluarga ini. Karena itulah aku tak akan pernah memaafkan mereka." Ia menggenggam makin erat.'),
      win: L('Elowen walks to the other family\'s side of the orchard and sits down beside their elder. The spirit of Rose Hearth wakes in the blossom.',
        'Elowen berjalan ke sisi kebun keluarga yang lain dan duduk di samping tetua mereka. Roh Rose Hearth terjaga di antara bunga-bunga.'),
      knots: [
        knot('cerulean', false, L('the truth about the boundary stone', 'kebenaran tentang batu batas'),
          L('"Moved by hand. Given, not taken." She reads the carving again. "That is my mother\'s hand."', '"Dipindahkan dengan tangan. Diberikan, bukan diambil." Ia membaca ukirannya sekali lagi. "Itu tulisan tangan ibuku."')),
        knot('teal', false, L('a way back that saves face', 'jalan pulang yang menjaga muka'),
          L('"A shared harvest, not a surrender." She nods slowly. "That I could say out loud."', '"Panen bersama, bukan menyerah." Ia mengangguk pelan. "Itu bisa kuucapkan keras-keras."')),
        knot('dusk', true, L('to let the old grudge end', 'membiarkan dendam lama berakhir'),
          L('She opens her hands. "It ended long ago. I was the last one still holding it."', 'Ia membuka genggamannya. "Semuanya sudah lama berakhir. Akulah orang terakhir yang masih menggenggamnya."')),
      ],
    },
  };

  /* blends: your light and a companion's, once per encounter */
  const BLENDS = [
    { id: 'resolve', a: 'ember', b: 'cerulean', with: ['bara', 'tirta'], loosen: 1 },
    { id: 'candour', a: 'cerulean', b: 'rose', with: ['tirta', 'kasih'], loosen: 2 },
  ];

  /* the Camp: the first two companions whose roads you finished disagree */
  const CAMPS = {
    'cerulean+ember': { a: 'bara', b: 'tirta', text: 'campBT' },
    'cerulean+rose': { a: 'tirta', b: 'kasih', text: 'campTK' },
    'ember+rose': { a: 'bara', b: 'kasih', text: 'campKB' },
  };

  const Q = (CH.Quest = {
    lens: null, locked: false, vis: { ember: 0, cerulean: 0, rose: 0 }, towers: {}, figures: {}, enc: null, notes: [], noteT: 0, hinted: {},
    LENSES, PUZZLES, ENCOUNTERS, BLENDS, TRUST, STRAIN, JOIN_AFTER,
  });

  /* ---------- small helpers ---------- */
  const compName = (id) => K.COMPANIONS.find((c) => c.id === id).name;
  const colName = (c) => K.C[c].name;
  const lensName = (l) => CH.t('lensName', { c: colName(l) });
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const place = (ch) => tx(K.MOMENTS[K.CHAPTERS[ch][0]].at);
  const bump = (c, n) => {
    const d = D();
    d.trust[c] = U.clamp((d.trust[c] || 0) + n, 0, 100);
  };
  Q.owned = (l) => D().lenses.includes(l);
  Q.found = (ch) => !!(D().puzzles[ch] && D().puzzles[ch].found);
  Q.solved = (ch) => !!(D().puzzles[ch] && D().puzzles[ch].solved);
  Q.won = (ch) => D().enc[ch] === 'won';
  Q.who = (ch) => tx(ENCOUNTERS[ch].who);
  Q.following = (c) => !!D().joined[c] && (D().trust[c] || 0) >= TRUST.follow;
  Q.storyAwake = () => STORY.filter((ch) => D().restored[ch]);
  Q.finaleReady = () => Q.storyAwake().length === STORY.length;

  /* messages wait their turn, so two news at once are both read; a hint that is no longer true is dropped */
  Q.say = (text, ms, stale) => Q.notes.push({ text, ms: ms || 3800, stale });
  const notesTick = (dt) => {
    if (Q.noteT > 0) {
      Q.noteT -= dt;
      return;
    }
    /* the region's title card has the stage first */
    if ($('s-intro').classList.contains('on')) return;
    /* on the first bridge the boat song leads: news waits until it is over */
    if (CH.Wake.leads(CH.Player.pos)) return;
    let n = Q.notes.shift();
    while (n && n.stale && n.stale()) n = Q.notes.shift();
    if (!n) return;
    CH.UI.toast(n.text, n.ms);
    Q.noteT = n.ms / 1000 + 0.25;
  };

  /* small acts: side stories you helped with, and the answers you gave the nine other spirits (their strongest tag) */
  Q.smallActs = () => {
    const d = D();
    const out = Object.assign({}, d.small);
    for (const id of Object.keys(d.echoes)) {
      const note = CH.Side.outcome(id);
      if (note) out[note.hue] = (out[note.hue] || 0) + 1;
    }
    Object.keys(d.answers || {}).forEach((id) => {
      const lore = CH.LORE[id];
      const a = lore && lore.answers[d.answers[id]];
      if (!a || CH.Story.isStory(id)) return;
      const tags = a[1];
      const top = Object.keys(tags).sort((x, y) => tags[y] - tags[x])[0];
      if (top) out[top] = (out[top] || 0) + 1;
    });
    return out;
  };

  /* your reading, recomputed only when something it depends on changes */
  let cache = { key: null, R: null };
  Q.read = () => {
    const d = D();
    const small = Q.smallActs();
    const key = d.acts.map((a) => a.i + '.' + a.k).join(',') + ':' + d.declared + ':' + LENSES.map((l) => Math.floor((d.lensTime[l] || 0) / 10)).join(',') + ':' + JSON.stringify(small);
    if (key !== cache.key) cache = { key, R: K.reading(d.acts, d.declared, { lens: d.lensTime, small }) };
    return cache.R;
  };
  Q.top = (n) => Q.read().order.slice(0, n);

  /* ---------- Lenses and Strain ---------- */
  /* a Lens is free when it is one of your three strongest colours, or a trusted friend of that colour walks with you */
  Q.free = (l) => {
    if (Q.debugCost) return null;
    if (Q.top(3).includes(l)) return 'mine';
    const c = COMP_OF[l];
    return Q.following(c) && D().trust[c] >= TRUST.free ? 'friend' : null;
  };
  Q.grant = (l, quiet) => {
    const d = D();
    if (!l || d.lenses.includes(l)) return false;
    d.lenses.push(l);
    CH.Save.save();
    /* the first steps teach the same key a little later */
    const taught = CH.Game.tut && CH.Game.tut.step !== 3;
    if (!quiet && !taught) {
      const dev = CH.Player.device;
      const key = CH.t(dev === 'touch' ? 'lensKeyTouch' : dev === 'pad' ? 'lensKeyPad' : 'lensKeyMouse');
      Q.say(CH.t('lensNew', { name: lensName(l), key }), 4600);
      CH.Audio.stir();
    }
    return true;
  };
  Q.setLens = (l) => {
    if (l && !Q.owned(l)) return;
    if (l && Q.locked) {
      CH.UI.toast(CH.t('strained'), 2400);
      return;
    }
    if (l === Q.lens) return;
    Q.lens = l;
    if (l) {
      const d = D();
      CH.Audio.lensOpen(l);
      d.lensSwitches = (d.lensSwitches || 0) + 1;
      d.lensUsed = d.lensUsed || {};
      d.lensUsed[l] = 1;
    }
    CH.Audio.ui(l ? 'select' : 'back');
  };
  Q.toggle = (l) => Q.setLens(Q.lens === l ? null : l);
  Q.cycle = () => {
    const own = LENSES.filter(Q.owned);
    if (!own.length) return;
    const i = own.indexOf(Q.lens);
    Q.setLens(i < 0 ? own[0] : own[i + 1] || null);
  };

  // Discrete input belongs to the event which produced it. Do not coalesce
  // two taps while a slow frame is still drawing. Visuals blend on update.
  Q.useLens = (action) => {
    if (CH.Game.state !== 'explore' || !CH.Player.enabled) return;
    if (action === 'cycle') Q.cycle();
    else Q.toggle(action);
  };

  Q.firstRoad = () => {
    const decision = D().acts.find((a) => a.i === 2);
    const choice = decision && K.MOMENTS[2].o[decision.k];
    return (choice && LENSES.find((l) => (choice.tags[l] || 0) >= 2)) || 'cerulean';
  };

  /* Lenses arrive with the story: the bridge you chose in the prologue, then every Lens a road's puzzle needs at its first stone */
  let grantSig = null;
  const grants = () => {
    const d = D();
    const sig = d.acts.length + '|' + d.prologue + '|' + FRIENDS.map((c) => d.trust[c]).join(',');
    if (sig === grantSig) return;
    grantSig = sig;
    if (d.prologue) Q.grant(Q.firstRoad());
    STORY.forEach((ch) => {
      if (!K.CHAPTERS[ch].some((mi) => CH.Story.done(mi))) return;
      Q.grant(PUZZLES[ch].climb);
      Q.grant(PUZZLES[ch].see);
    });
    FRIENDS.forEach((c) => {
      if (d.joined[c] || !CH.Story.done(JOIN_AFTER[c])) return;
      if ((d.trust[c] || 0) >= TRUST.follow) {
        d.joined[c] = true;
        CH.Save.save();
        CH.Audio.joinMotif();
        Q.say(CH.t('joined', { name: compName(c) }), 3200);
      } else if (!Q.hinted['far:' + c]) {
        Q.hinted['far:' + c] = true;
        Q.say(CH.t('keepsDistance', { name: compName(c) }), 3600, () => !!d.joined[c]);
      }
    });
  };

  const lensCol = new THREE.Color();
  const COL = {};
  let audioLens = null;
  let audioSong = '';
  const updateLens = (dt, exploring) => {
    const d = D();
    const st = CH.Game.state;
    const P = CH.Player;
    // A menu or conversation is not a Lens swap. Freeze the traveller's strain.
    if (exploring && Q.lens) {
      /* only moving through a Lens that is not yours tires the eyes: stand still and they hold */
      const moving = !P.grounded || Math.hypot(P.vel.x, P.vel.z) > 1;
      if (!Q.free(Q.lens) && moving) d.strain = Math.min(100, d.strain + STRAIN.cost * dt);
      if (d.strain > 45 && !Q.hinted.strain) {
        Q.hinted.strain = true;
        Q.notes.unshift({ text: CH.t('strainHint'), ms: 5600 });
      }
      if (d.strain >= 100) {
        Q.lens = null;
        Q.locked = true;
        CH.UI.toast(CH.t('strained'), 2600);
        CH.Audio.ui('back');
      }
    } else if (exploring) d.strain = Math.max(0, d.strain - STRAIN.recover * dt);
    if (Q.locked && d.strain <= STRAIN.unlock) Q.locked = false;

    /* the grade: the world takes the colour of the Lens */
    let tot = 0;
    lensCol.setRGB(0, 0, 0);
    LENSES.forEach((l) => {
      const on = Q.lens === l;
      Q.vis[l] = on ? Math.min(1, Q.vis[l] + dt * 4) : Math.max(0, Q.vis[l] - dt * 1.25);
      if (Q.vis[l] > 0) {
        const c = COL[l] || (COL[l] = CH.col(CH.realmById(l).glow));
        lensCol.r += c.r * Q.vis[l];
        lensCol.g += c.g * Q.vis[l];
        lensCol.b += c.b * Q.vis[l];
        tot += Q.vis[l];
      }
    });
    if (tot > 0) lensCol.multiplyScalar(1 / tot);
    const u = CH.R.post.comp.uniforms;
    u.uLensAmt.value = Math.min(1, tot) * (CH.Save.settings.lensStrength || 1);
    u.uLensCol.value.copy(lensCol);
    let strongest = 0;
    LENSES.forEach((l, i) => {
      if (Q.vis[l] > 0.01 && (!strongest || Q.vis[l] > Q.vis[LENSES[strongest - 1]])) strongest = i + 1;
    });
    /* the heat shimmer moves the picture: not with Reduce motion */
    u.uLensKind.value = strongest === 1 && CH.Save.settings.reduceMotion ? 0 : strongest;
    if (Q.lens && d.strain > 60) CH.FX.caAmt = Math.max(CH.FX.caAmt, ((d.strain - 60) / 40) * 0.006);
    /* the music: each Lens adds its own layer, in the key of the region you are in */
    const song = CH.Audio.song ? CH.Audio.song.realm.id : '';
    if (Q.lens !== audioLens || (Q.lens && song !== audioSong)) {
      audioLens = Q.lens;
      audioSong = song;
      CH.Audio.lensLayer(Q.lens);
    }

    /* time you choose to spend in a Lens counts a little, away from the puzzles that need it */
    if (exploring && Q.lens) {
      const pos = CH.Player.pos;
      const busy = Object.values(Q.towers).some((tw) => !Q.solved(tw.ch) && Math.hypot(pos.x - tw.x, pos.z - tw.z) < 45);
      if (!busy) d.lensTime[Q.lens] = Math.min(LENS_TIME_CAP, (d.lensTime[Q.lens] || 0) + dt);
    }
  };

  /* ---------- the two-Lens puzzles ---------- */
  const findSpot = (realm, side) => {
    const W = CH.WORLD;
    const sa = Math.sin(realm.angle);
    const ca = Math.cos(realm.angle);
    let best = null;
    for (let k = 0; k < 72; k++) {
      const r = 236 + (k % 6) * 6;
      const off = side * (18 + Math.floor(k / 6) * 3);
      const x = sa * r + ca * off;
      const z = ca * r - sa * off;
      const h = CH.World.height(x, z);
      let lo = h;
      let hi = h;
      for (let s = 0; s < 8; s++) {
        const a = (s * Math.PI) / 4;
        const hh = CH.World.height(x + Math.sin(a) * 7.5, z + Math.cos(a) * 7.5);
        lo = Math.min(lo, hh);
        hi = Math.max(hi, hh);
      }
      const score = hi - lo + (CH.World.free(x, z, 9) ? 0 : 50) + (lo < W.sea + 1.5 ? 50 : 0);
      if (!best || score < best.score) best = { x, z, h, score, off };
      if (score < 1.5) break;
    }
    return best;
  };
  const ITEMS = {
    valve: () => new THREE.TorusGeometry(1.05, 0.22, 6, 18),
    record: () => new THREE.BoxGeometry(1.6, 0.4, 2.1),
    stone: () => new THREE.DodecahedronGeometry(1.0, 0).scale(1, 1.45, 0.7),
  };
  const LEDGES = 7;
  Q.build = (group) => {
    const M = CH.Mat;
    const m4 = new THREE.Matrix4();
    Object.keys(PUZZLES).forEach((ch) => {
      const P = PUZZLES[ch];
      const realm = CH.realmById(ch);
      const s = findSpot(realm, P.side);
      const base = s.h;
      const H = 16;
      const top = base + H;
      const tower = new THREE.Mesh(M.bary(new THREE.CylinderGeometry(2.8, 3.4, H + 4, 8, 1), true),
        M.edge({ color: realm.glow, glow: 1.5, fres: 0.6, fill: '#0b0a12', restore: true, restoreU: CH.World.restoreU[realm.index] }));
      tower.position.set(s.x, base + H / 2 - 2, s.z);
      group.add(tower);
      CH.World.addCollider(s.x, s.z, 3, top);
      CH.World.platforms.push({ x: s.x, z: s.z, r: 3, top, on: true });

      /* ledges spiral up the side that faces the road */
      const a0 = Math.atan2(-Math.cos(realm.angle) * P.side, Math.sin(realm.angle) * P.side);
      // A tower is level, but its approach follows the terrain. Set the
      // first landing from the ground the traveller is actually standing on,
      // then share the remaining rise between the following seven jumps.
      let entry = base;
      for (const angle of [-0.4, 0, 0.4]) {
        for (const radius of [5.6, 8.2, 10]) {
          const x = s.x + Math.sin(a0 + angle) * radius;
          const z = s.z + Math.cos(a0 + angle) * radius;
          entry = Math.min(entry, CH.World.height(x, z));
        }
      }
      const firstTop = entry + 1.85;
      const stepRise = (top - firstTop) / LEDGES;
      const lmat = M.edge({ color: CH.realmById(P.climb).glow, glow: 2.6, fres: 1.2, fill: '#120a0c', transparent: true, opacity: 0, noFog: true });
      const lmesh = new THREE.InstancedMesh(M.bary(new THREE.CylinderGeometry(2.0, 1.4, 0.5, 6), true), lmat, LEDGES);
      const ledges = [];
      for (let k = 0; k < LEDGES; k++) {
        const a = a0 + k * 0.95;
        const x = s.x + Math.sin(a) * 5.6;
        const z = s.z + Math.cos(a) * 5.6;
        const t = firstTop + k * stepRise;
        lmesh.setMatrixAt(k, m4.makeTranslation(x, t - 0.25, z));
        const p = { x, z, r: 1.9, top: t, on: false };
        CH.World.platforms.push(p);
        ledges.push(p);
      }
      lmesh.frustumCulled = false;
      lmesh.visible = false;
      group.add(lmesh);

      /* the hidden thing on top, and a column of light once you have seen it */
      const imat = M.edge({ color: CH.realmById(P.see).glow, glow: 3, fres: 1.4, fill: '#101018', transparent: true, opacity: 0, noFog: true });
      const item = new THREE.Mesh(M.bary(ITEMS[P.item]()), imat);
      item.position.set(s.x, top + 1.7, s.z);
      item.visible = false;
      group.add(item);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 160, 8, 1, true),
        new THREE.MeshBasicMaterial({ color: CH.col(CH.realmById(P.see).glow).multiplyScalar(0.5), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
      beam.position.set(s.x, top + 80, s.z);
      beam.frustumCulled = false;
      beam.visible = false;
      group.add(beam);
      Q.towers[ch] = { ch, P, realm, x: s.x, z: s.z, base, top, tower, ledges, lmesh, lmat, item, imat, beam };
    });
    FRIENDS.forEach((c) => buildFigure(group, c));
    STORY.forEach((ch) => buildShadow(group, ch));
  };

  /* ---------- the people in the shadows, at their shrines ---------- */
  const SHADOW_FIG = {
    ember: { cloak: [1.15, 2.3, 7], head: 2.6, prop: (M, m, g) => {
      const handle = new THREE.Mesh(M.bary(new THREE.BoxGeometry(0.14, 2.1, 0.14), true), m);
      handle.position.set(1.05, 1.3, 0.15);
      handle.rotation.z = -0.25;
      const head = new THREE.Mesh(M.bary(new THREE.BoxGeometry(0.95, 0.5, 0.5), true), m);
      head.position.set(1.32, 2.3, 0.15);
      head.rotation.z = -0.25;
      g.add(handle, head);
    } },
    cerulean: { cloak: [0.7, 2.7, 6], head: 2.95, prop: (M, m, g) => {
      [0, 1, 2].forEach((k) => {
        const sheet = new THREE.Mesh(M.bary(new THREE.BoxGeometry(0.75, 0.03, 0.55), true), m);
        sheet.position.set(0.7, 1.5 + k * 0.06, 0.4);
        sheet.rotation.set(-0.9, 0.2 * k, 0);
        g.add(sheet);
      });
    } },
    rose: { cloak: [0.9, 1.7, 7], head: 1.95, prop: (M, m, g) => {
      const shawl = new THREE.Mesh(M.bary(new THREE.ConeGeometry(0.62, 0.7, 7)), m);
      shawl.position.y = 1.72;
      g.add(shawl);
    } },
  };
  Q.shadows = {};
  function buildShadow(group, ch) {
    const M = CH.Mat;
    const realm = CH.realmById(ch);
    const sh = CH.World.SHRINES[realm.index];
    const glow = CH.mixHex(realm.glow, '#8a8796', 0.45);
    const m = M.edge({ color: glow, glow: 2, fres: 1, fill: '#09080e' });
    const g = new THREE.Group();
    const f = SHADOW_FIG[ch];
    g.userData = { mat: m, grey: CH.col(glow), full: CH.col(realm.glow) };
    const cloak = new THREE.Mesh(M.bary(new THREE.ConeGeometry(f.cloak[0], f.cloak[1], f.cloak[2])), m);
    cloak.position.y = f.cloak[1] / 2;
    const head = new THREE.Mesh(M.bary(new THREE.IcosahedronGeometry(0.38, 0)), M.edge({ color: '#d9d6e6', glow: 2.2, fres: 1.2, fill: glow }));
    head.position.y = f.head;
    g.add(cloak, head);
    f.prop(M, m, g);
    const x = sh.x - Math.sin(realm.angle) * 8;
    const z = sh.z - Math.cos(realm.angle) * 8;
    g.position.set(x, CH.World.height(x, z), z);
    g.rotation.y = realm.angle + Math.PI;
    g.visible = false;
    group.add(g);
    Q.shadows[ch] = { g, x, z, y: g.position.y, mat: m, grey: CH.col(glow), full: CH.col(realm.glow), warm: 0 };
  }
  /* how much of their colour has come back: the share of knots loosened in the encounter now running */
  const tintShadow = (ch, frac) => {
    const s = Q.shadows[ch];
    if (s) s.warm = frac;
  };
  const updateShadows = (dt) => {
    const P = CH.Player;
    const t = CH.G.uTime.value;
    STORY.forEach((ch) => {
      const s = Q.shadows[ch];
      const sp = CH.Spirits.list[CH.realmById(ch).index];
      s.g.visible = sp.state !== 'awake' && !Q.won(ch) && CH.Story.chapterDone(ch);
      if (!s.g.visible) return;
      const want = Math.atan2(P.pos.x - s.x, P.pos.z - s.z);
      if (Math.hypot(P.pos.x - s.x, P.pos.z - s.z) < 30) s.g.rotation.y += Math.atan2(Math.sin(want - s.g.rotation.y), Math.cos(want - s.g.rotation.y)) * Math.min(1, dt * 2);
      s.g.position.y = s.y + Math.sin(t * 1.3 + s.x) * 0.04;
      s.shown = U.damp(s.shown || 0, s.warm, 3, dt);
      s.mat.uniforms.uColor.value.copy(s.grey).lerp(s.full, s.shown);
      s.mat.uniforms.uGlow.value = 2 + s.shown * 1.4;
    });
  };

  const updatePuzzles = (dt, exploring) => {
    const d = D();
    const pos = CH.Player.pos;
    const t = CH.G.uTime.value;
    Object.values(Q.towers).forEach((tw) => {
      const st = d.puzzles[tw.ch] || {};
      const solved = !!st.solved;
      /* the way up: shown, and solid, only through the climbing Lens */
      const show = solved ? 0 : Q.vis[tw.P.climb];
      tw.lmesh.visible = show > 0.01;
      tw.lmat.uniforms.uOpacity.value = show;
      const solid = Q.lens === tw.P.climb && show > 0.35;
      tw.ledges.forEach((p) => (p.on = solid));
      /* the hidden thing: seen through the other Lens, and remembered once found */
      const dist = Math.hypot(pos.x - tw.x, pos.z - tw.z);
      const vs = Q.vis[tw.P.see];
      if (exploring && !st.found && Q.lens === tw.P.see && vs > 0.6 && dist < 80) {
        d.puzzles[tw.ch] = { found: true, solved: false };
        CH.Save.save();
        CH.Audio.mote(3);
        Q.say(CH.t('found' + tw.P.key), 4800);
        Q.say(CH.t('climbHint', { lens: lensName(tw.P.climb) }), 3600, () => Q.solved(tw.ch) || Q.lens === tw.P.climb);
      }
      const found = Q.found(tw.ch);
      const iv = solved ? 1 : found ? Math.max(0.65, vs) : vs;
      tw.item.visible = iv > 0.01;
      tw.imat.uniforms.uOpacity.value = Math.min(1, iv);
      tw.item.rotation.y += dt * (solved ? 0.3 : 0.9);
      tw.item.position.y = tw.top + 1.7 + Math.sin(t * 1.6) * 0.15;
      tw.beam.visible = found && !solved;
      if (exploring && !found && dist < 60 && Q.owned(tw.P.see) && Q.owned(tw.P.climb) && !Q.hinted[tw.ch]) {
        Q.hinted[tw.ch] = true;
        Q.say(CH.t('puzzleHint'), 4200, () => Q.found(tw.ch));
      }
    });
  };
  // Identify a single adjacent step. A small aim assist can catch a jump,
  // but never reveals the tower, selects a Lens or solves the item for you.
  Q.foothold = (p) => {
    if (!Q.lens) return null;
    for (const tw of Object.values(Q.towers)) {
      const id = tw.ch;
      if (tw.P.climb !== Q.lens || !Q.found(id) || Q.solved(id) || !tw.ledges[0].on) continue;
      if (Math.hypot(p.x - tw.x, p.z - tw.z) > 13) continue;
      const index = tw.ledges.findIndex((l) => Math.abs(p.y - l.top) < 0.26 && Math.hypot(p.x - l.x, p.z - l.z) <= l.r + 0.06);
      const goal = tw.ledges[index + 1] || tw;
      const rise = goal.top - p.y;
      if (rise < 0.1 || rise > 2.36 || Math.hypot(p.x - goal.x, p.z - goal.z) > 7.4) continue;
      // Never aim a jump through the body of a tower.
      if (index === -1 && (p.x - tw.x) * (goal.x - tw.x) + (p.z - tw.z) * (goal.z - tw.z) < 11) continue;
      return { id, goal, n: index + 2, total: tw.ledges.length + 1, lens: Q.lens };
    }
    return null;
  };

  /* the found thing within reach, ready to be solved */
  Q.near = (pos) => Object.values(Q.towers).find((tw) => Q.found(tw.ch) && !Q.solved(tw.ch) && tw.item.position.distanceTo(pos) < 4.8);
  Q.solve = (ch) => {
    const tw = Q.towers[ch];
    if (!tw || Q.solved(ch)) return;
    D().puzzles[ch] = { found: true, solved: true };
    bump(COMP_OF[ch], 10);
    CH.Save.save();
    CH.FX.burst(tw.item.position, CH.col(tw.realm.glow), 90, 12, 0.8, 1.4, null, true);
    CH.FX.ring(tw.item.position, CH.col(tw.realm.glow), 0.5, 9, 0.9, 0.9);
    CH.Audio.stir();
    Q.say(CH.t('solved' + tw.P.key), 5600);
  };
  Q.solveText = (ch) => CH.t('solve' + PUZZLES[ch].key);

  /* ---------- companions: luminous figures who walk behind you ---------- */
  const FIGS = {
    bara: (M, m, g) => {
      const handle = new THREE.Mesh(M.bary(new THREE.BoxGeometry(0.12, 1.7, 0.12), true), m);
      handle.position.set(0.95, 1.25, 0.1);
      handle.rotation.z = -0.35;
      const head = new THREE.Mesh(M.bary(new THREE.BoxGeometry(0.78, 0.42, 0.42), true), m);
      head.position.set(1.25, 1.98, 0.1);
      head.rotation.z = -0.35;
      g.add(handle, head);
      return { cloak: [1.1, 2.0, 7], head: 2.3 };
    },
    tirta: (M, m, g) => {
      const staff = new THREE.Mesh(M.bary(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 5)), m);
      staff.position.set(0.8, 1.7, 0);
      const scroll = new THREE.Mesh(M.bary(new THREE.CylinderGeometry(0.15, 0.15, 0.8, 8)), m);
      scroll.position.set(0.8, 3.3, 0);
      scroll.rotation.z = Math.PI / 2;
      g.add(staff, scroll);
      return { cloak: [0.62, 2.6, 6], head: 2.85 };
    },
    kasih: (M, m, g) => {
      const arm = new THREE.Mesh(M.bary(new THREE.BoxGeometry(0.08, 0.08, 0.9), true), m);
      arm.position.set(0.72, 1.62, 0.32);
      const lantern = new THREE.Mesh(M.bary(new THREE.OctahedronGeometry(0.3, 0)), M.edge({ color: '#ffe3ec', glow: 4, fres: 1.6, fill: '#ff8fb0' }));
      lantern.position.set(0.72, 1.42, 0.8);
      g.add(arm, lantern);
      return { cloak: [0.82, 2.0, 6], head: 2.3 };
    },
  };
  function buildFigure(group, c) {
    const M = CH.Mat;
    const glow = CH.realmById(COLOUR_OF[c]).glow;
    const m = M.edge({ color: glow, glow: 2.3, fres: 1, fill: '#0c0a14' });
    const g = new THREE.Group();
    const shape = FIGS[c](M, m, g);
    const cloak = new THREE.Mesh(M.bary(new THREE.ConeGeometry(shape.cloak[0], shape.cloak[1], shape.cloak[2])), m);
    cloak.position.y = shape.cloak[1] / 2;
    const head = new THREE.Mesh(M.bary(new THREE.IcosahedronGeometry(0.36, 0)), M.edge({ color: '#ffffff', glow: 2.6, fres: 1.3, fill: glow }));
    head.position.y = shape.head;
    g.add(cloak, head);
    g.visible = false;
    group.add(g);
    Q.figures[c] = { g, cloak, pos: new THREE.Vector3(), yaw: 0, placed: false };
  }
  const updateCompanions = (dt, exploring) => {
    const P = CH.Player;
    const d = D();
    const t = CH.G.uTime.value;
    const list = FRIENDS.filter(Q.following);
    FRIENDS.forEach((c) => {
      const f = Q.figures[c];
      const on = list.includes(c) && P.av.g.visible;
      f.g.visible = on;
      if (!on) {
        f.placed = false;
        return;
      }
      /* beside and a little behind you, so the camera still sees you */
      const idx = list.indexOf(c);
      const back = 2.4 + idx * 1.3;
      const lat = (idx % 2 ? 1 : -1) * (2.8 + (idx >> 1) * 1.6);
      const fx = Math.sin(P.facing);
      const fz = Math.cos(P.facing);
      const gx = P.pos.x - fx * back - fz * lat;
      const gz = P.pos.z - fz * back + fx * lat;
      if (!f.placed || Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z) > 60) {
        f.pos.set(gx, 0, gz);
        f.placed = true;
      }
      const ox = f.pos.x;
      const oz = f.pos.z;
      const k = 1 - Math.exp(-dt * 2.2);
      f.pos.x += (gx - f.pos.x) * k;
      f.pos.z += (gz - f.pos.z) * k;
      f.pos.y = Math.max(CH.World.height(f.pos.x, f.pos.z), CH.WORLD.sea + 0.25);
      CH.World.collide(f.pos, 0.7);
      const vx = (f.pos.x - ox) / Math.max(dt, 1e-3);
      const vz = (f.pos.z - oz) / Math.max(dt, 1e-3);
      const sp = Math.hypot(vx, vz);
      const want = sp > 0.6 ? Math.atan2(vx, vz) : Math.atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z);
      f.yaw += Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw)) * Math.min(1, dt * 5);
      f.g.position.set(f.pos.x, f.pos.y + 0.12 + Math.sin(t * 2.2 + idx * 1.7) * 0.08, f.pos.z);
      f.g.rotation.y = f.yaw;
      f.cloak.rotation.x = U.damp(f.cloak.rotation.x, Math.min(0.3, sp * 0.025), 6, dt);
      /* time together builds trust, a little: +1 a minute, up to +8 */
      if (exploring) {
        const before = Math.floor((d.together[c] || 0) / 60);
        d.together[c] = (d.together[c] || 0) + dt;
        const after = Math.floor(d.together[c] / 60);
        if (after > before && after <= 8) bump(c, 1);
      }
    });
  };

  /* ---------- the HUD: which Lens, and how tired your eyes are ---------- */
  let hudSig = '';
  let lastStrain = -1;
  const hud = () => {
    const d = D();
    const own = LENSES.filter(Q.owned);
    const btn = $('b-lens');
    const eye = $('b-t-lens');
    const show = own.length > 0;
    if (btn.hidden === show) btn.hidden = !show;
    if (eye.hidden === show) eye.hidden = !show;
    if (!show) return;
    const l = Q.lens;
    const free = l ? Q.free(l) : null;
    const calm = !l && d.strain <= 0; // nothing on and nothing to rest: only the name
    const sig = [l, free, CH.lang(), own.join(), Q.locked, calm].join('|');
    if (sig !== hudSig) {
      hudSig = sig;
      $('h-lens-name').textContent = l ? CH.t('lensOn', { name: lensName(l) }) : CH.t('lensOff');
      btn.title = l ? CH.t('lens' + cap(l)) : '';
      btn.classList.toggle('calm', calm);
      $('h-lens-sub').textContent = free ? CH.t(free === 'mine' ? 'lensFreeMine' : 'lensFreeFriend', { name: compName(COMP_OF[l]) }) : CH.t(Q.locked ? 'strainedShort' : 'strain');
      btn.classList.toggle('free', !!free);
      btn.classList.toggle('locked', Q.locked);
      btn.classList.toggle('on', !!l);
      const colour = l ? CH.realmById(l).ui : 'rgba(255,255,255,.45)';
      btn.style.setProperty('--lc', colour);
      eye.style.setProperty('--lc', colour);
      eye.classList.toggle('on', !!l);
    }
    const s = Math.round(d.strain);
    if (s !== lastStrain) {
      lastStrain = s;
      $('h-strain').style.width = s + '%';
    }
  };

  /* ---------- each frame ---------- */
  Q.update = (dt, exploring) => {
    if (exploring) grants();
    updateLens(dt, exploring);
    updatePuzzles(dt, exploring);
    updateCompanions(dt, exploring);
    updateShadows(dt);
    updateCine(dt);
    if (exploring) notesTick(dt);
    hud();
  };
  /* back to the title, or a new journey: nothing of the last walk stays on screen */
  Q.reset = () => {
    Q.lens = null;
    audioLens = null;
    CH.Audio.lensLayer(null);
    Q.locked = false;
    LENSES.forEach((l) => (Q.vis[l] = 0));
    Q.notes = [];
    Q.noteT = 0;
    Q.hinted = {};
    Q.enc = null;
    grantSig = null;
    hudSig = '';
    lastStrain = -1;
    Object.values(Q.figures).forEach((f) => {
      f.g.visible = false;
      f.placed = false;
    });
    Object.values(Q.towers).forEach((tw) => {
      tw.lmesh.visible = false;
      tw.ledges.forEach((p) => (p.on = false));
    });
    if (CH.R.post) CH.R.post.comp.uniforms.uLensAmt.value = 0;
  };

  /* ---------- Resonance encounters ---------- */
  const knotsHtml = (st) => {
    const pips = Array.from({ length: st.max }, (_, i) => '<i class="pip' + (i < st.patience ? ' on' : '') + '"></i>').join('');
    const knots = st.knots.map((k) => (k.hidden
      ? '<span class="knot hid">' + esc(CH.t('hiddenKnot')) + '</span>'
      : '<span class="knot' + (k.loose ? ' done' : '') + '"><i class="dot" style="background:' + K.C[k.c].hex + '"></i>' + esc(tx(k.need)) + ' (' + colName(k.c) + ')</span>')).join('');
    return '<span class="enc-row"><b>' + esc(CH.t('patience')) + '</b>' + pips + '</span><span class="enc-row"><b>' + esc(CH.t('knots')) + '</b>' + knots + '</span>';
  };
  /* what you can answer with: your four strongest colours, a trusted friend's colour, any need you have seen
     (a stretch that costs Strain), and a blend with a close friend */
  const options = (st) => {
    const d = D();
    const out = [];
    if (!st.looked && st.knots.some((k) => k.hidden)) out.push({ text: CH.t('lookCloser'), value: { key: 'look' } });
    const seen = new Set();
    const add = (c, kind, friend) => {
      if (seen.has(c)) return;
      seen.add(c);
      const C = K.C[c];
      const text = kind === 'stretch' ? CH.t('stretch', { c: C.name, n: STRAIN.stretch })
        : (kind === 'friend' ? CH.t('withFriend', { c: C.name, name: compName(friend) }) : CH.t('answerWith', { c: C.name })) + ' · ' + tx(C.gift);
      out.push({ text, dot: C.hex, value: { key: 'c:' + c, c, kind } });
    };
    Q.top(4).forEach((c) => add(c, 'mine'));
    FRIENDS.forEach((cp) => {
      if (Q.following(cp) && d.trust[cp] >= TRUST.free) add(COLOUR_OF[cp], 'friend', cp);
    });
    st.knots.forEach((k) => {
      if (!k.hidden && !k.loose && d.strain + STRAIN.stretch <= 100) add(k.c, 'stretch');
    });
    BLENDS.forEach((b) => {
      if (st.used[b.id] || !Q.owned(b.a) || !Q.owned(b.b)) return;
      if (!b.with.some((cp) => Q.following(cp) && d.trust[cp] >= TRUST.blend)) return;
      out.push({
        text: CH.t('blendWith', { a: colName(b.a), b: colName(b.b), name: CH.t(b.id) }) + ': ' + CH.t(b.id + 'Fx'),
        dot: 'linear-gradient(90deg,' + K.C[b.a].hex + ',' + K.C[b.b].hex + ')',
        value: { key: 'b:' + b.id, blend: b },
      });
    });
    return out;
  };
  Q.options = options;
  const remember = (st, k) => {
    const d = D();
    const list = d.encSeen[st.ch] || (d.encSeen[st.ch] = []);
    if (!list.includes(k.i)) list.push(k.i);
  };
  const loosen = (st, k) => {
    k.loose = true;
    k.hidden = false;
    remember(st, k);
  };
  /* one answer: a match loosens a knot, their own shadow colour makes them dig in, anything else misses */
  Q.act = (st, v) => {
    const d = D();
    if (v.key === 'look') {
      const k = st.knots.find((x) => x.hidden);
      // A stale "Look closer" (every need already shown) only re-reads the panel; it must not throw.
      if (!k) return { line: '', sound: 'look' };
      k.hidden = false;
      remember(st, k);
      st.looked = true;
      return { line: CH.t('revealed', { c: tx(k.need) + ' (' + colName(k.c) + ')' }), sound: 'look' };
    }
    st.looked = false;
    st.turns++;
    st.patience -= 1;
    if (v.blend) {
      st.used[v.blend.id] = true;
      const lines = [];
      for (let n = 0; n < v.blend.loosen; n++) {
        const k = st.knots.find((x) => !x.loose && x.hidden) || st.knots.find((x) => !x.loose);
        if (!k) break;
        loosen(st, k);
        lines.push(tx(k.line));
      }
      return { line: lines.join(' '), sound: 'loose' };
    }
    if (v.kind === 'stretch') d.strain = Math.min(100, d.strain + STRAIN.stretch);
    if (v.c === st.E.shadow) {
      st.patience -= 1;
      return { line: tx(st.E.shadowLine) + ' ' + CH.t('tightened'), sound: 'tight' };
    }
    const k = st.knots.find((x) => !x.loose && x.c === v.c);
    if (!k) return { line: CH.t('missed'), sound: 'miss' };
    loosen(st, k);
    return { line: tx(k.line), sound: 'loose' };
  };
  /* the first encounter you meet is the most patient: 6, then 5, then 4 (each one is winnable by looking closer) */
  Q.patienceFor = (ch) => Math.max(4, E_PATIENCE_START - STORY.filter((c) => c !== ch && Q.won(c)).length);
  Q.start = (ch) => {
    const E = ENCOUNTERS[ch];
    const seen = D().encSeen[ch] || [];
    const patience = Q.patienceFor(ch);
    return {
      ch, E, patience, max: patience, looked: false, used: {}, turns: 0,
      knots: E.knots.map((k, i) => ({ c: k.c, need: k.need, line: k.line, i, hidden: k.hidden && !seen.includes(i), loose: false })),
    };
  };
  const speakerOf = (st) => tx(st.E.who) + ' · ' + place(st.ch);
  const sound = (kind, st) => {
    const A = CH.Audio;
    if (kind === 'loose') A.resolve();
    else if (kind === 'look') A.chime();
    else if (kind === 'tight') A.tighten();
    else A.ui('back');
    if (kind === 'tight') CH.FX.flash(0.12);
  };
  const encNote = (st) => CH.t('encNote', { c: colName(st.E.shadow) });
  const turn = (st, line) => {
    CH.Audio.setIntensity(st.patience <= 2 ? 3 : 2);
    CH.UI.panel({
      glyph: st.ch,
      speaker: speakerOf(st),
      text: line,
      note: encNote(st),
      status: knotsHtml(st),
      choices: options(st),
      onChoose: (v) => {
        const r = Q.act(st, v);
        sound(r.sound, st);
        tintShadow(st.ch, st.knots.filter((k) => k.loose).length / st.knots.length);
        CH.Save.save();
        if (st.knots.every((k) => k.loose)) win(st, r.line);
        else if (st.patience <= 0) lose(st, r.line);
        else turn(st, r.line);
      },
    });
  };
  const win = (st, line) => {
    D().enc[st.ch] = 'won';
    D().murk[st.ch] = 0;
    const sh = Q.shadows[st.ch];
    if (sh) {
      tintShadow(st.ch, 1);
      CH.FX.burst(new THREE.Vector3(sh.x, sh.y + 1.6, sh.z), sh.full, 90, 9, 0.7, 1.4, null, true);
      CH.FX.ring(new THREE.Vector3(sh.x, sh.y + 0.3, sh.z), sh.full, 0.5, 10, 1, 0.9);
    }
    CH.Save.save();
    Q.enc = null;
    CH.Audio.stir();
    CH.UI.panel({
      glyph: st.ch,
      speaker: speakerOf(st),
      text: ((line ? line + ' ' : '') + tx(st.E.win)).trim(),
      status: knotsHtml(st),
      choices: [{ text: CH.t('spiritThanks'), value: 'go' }],
      onChoose: () => st.onWin(),
    });
  };
  const lose = (st, line) => {
    Q.enc = null;
    /* the Murk spreads a little on this road: a visual cost only, gone when the spirit wakes */
    const d = D();
    d.murk[st.ch] = Math.min(3, (d.murk[st.ch] || 0) + 1);
    CH.Save.save();
    const hidden = st.knots.some((k) => k.hidden);
    CH.UI.panel({
      glyph: st.ch,
      speaker: speakerOf(st),
      text: line + ' ' + CH.t('lost') + (hidden ? ' ' + CH.t('lostHidden') : ''),
      status: knotsHtml(st),
      choices: [{ text: CH.t('tryAgain'), value: 'again' }, { text: CH.t('leave'), value: 'leave' }],
      onChoose: (v) => (v === 'again' ? Q.encounter(st.ch, st.onWin, st.onLeave) : st.onLeave()),
    });
  };
  Q.encounter = (ch, onWin, onLeave) => {
    const st = Q.start(ch);
    tintShadow(ch, 0);
    st.onWin = onWin;
    st.onLeave = onLeave;
    Q.enc = st;
    CH.Audio.setIntensity(2);
    turn(st, tx(st.E.intro));
  };

  /* ---------- the Camp ---------- */
  Q.campPair = () => {
    const d = D();
    const order = d.storyOrder.filter((ch) => d.restored[ch]);
    STORY.forEach((ch) => {
      if (d.restored[ch] && !order.includes(ch)) order.push(ch);
    });
    return order.length < 2 ? null : CAMPS[order.slice(0, 2).sort().join('+')];
  };
  Q.campDue = () => !D().camp && !!Q.campPair();
  Q.camp = (onDone) => {
    const pair = Q.campPair();
    const d = D();
    const a = compName(pair.a);
    const b = compName(pair.b);
    CH.UI.panel({
      speaker: CH.t('campTitle'),
      text: CH.t(pair.text),
      choices: [
        { text: CH.t('campA', { a }), value: 'a', dot: K.C[COLOUR_OF[pair.a]].hex },
        { text: CH.t('campB', { b }), value: 'b', dot: K.C[COLOUR_OF[pair.b]].hex },
        { text: CH.t('campBoth'), value: 'both' },
      ],
      onChoose: (v) => {
        if (v === 'a') {
          bump(pair.a, 15);
          bump(pair.b, -5);
        } else if (v === 'b') {
          bump(pair.b, 15);
          bump(pair.a, -5);
        } else {
          bump(pair.a, 8);
          bump(pair.b, 8);
        }
        d.camp = v;
        CH.Save.save();
        onDone();
      },
    });
  };

  /* ---------- the finale: three beams of colour, one from each road you walked, meet in the Prism ---------- */
  Q.cine = null;
  const UP = new THREE.Vector3(0, 1, 0);
  const LIGHT = new THREE.Color(0.85, 0.82, 1);
  const startCine = (then) => {
    const beams = STORY.map((ch) => {
      const realm = CH.realmById(ch);
      const sh = CH.World.SHRINES[realm.index];
      const mat = new THREE.MeshBasicMaterial({ color: CH.col(realm.glow).multiplyScalar(2.4), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1, 10, 1, true), mat);
      mesh.frustumCulled = false;
      CH.World.group.add(mesh);
      return { mesh, from: new THREE.Vector3(sh.x * 0.45, 70, sh.z * 0.45), to: new THREE.Vector3(0, 19, 0) };
    });
    CH.Player.camHold = true;
    CH.UI.show('s-none', { noFocus: true });
    /* a wide shot of the island, cut to at once, then a slow push in */
    CH.R.camera.position.set(Math.sin(0.6) * 78, 30, Math.cos(0.6) * 78);
    const crystal = CH.Spirits.prism.crystal.material.uniforms;
    Q.cine = { t: 0, dur: CH.flags.test ? 2.2 : 3.4, beams, then, flared: false, fill: crystal.uFill.value.clone() };
    CH.Audio.awaken();
  };
  const updateCine = (dt) => {
    const c = Q.cine;
    if (!c) return;
    c.t += dt;
    const k = U.easeInOut(Math.min(1, c.t / (c.dur * 0.55)));
    c.beams.forEach((b) => {
      const head = b.from.clone().lerp(b.to, k);
      b.mesh.position.copy(b.from).add(head).multiplyScalar(0.5);
      b.mesh.scale.set(1, Math.max(0.01, b.from.distanceTo(head)), 1);
      b.mesh.quaternion.setFromUnitVectors(UP, head.clone().sub(b.from).normalize());
      b.mesh.material.opacity = 0.85 * (c.flared ? Math.max(0, 1 - (c.t - c.dur * 0.55) / (c.dur * 0.4)) : 1);
    });
    const cam = CH.R.camera;
    const a = 0.6 + c.t * 0.12;
    const r = 78 - 18 * U.easeInOut(Math.min(1, c.t / c.dur));
    cam.position.lerp(new THREE.Vector3(Math.sin(a) * r, 30 - c.t * 2, Math.cos(a) * r), 1 - Math.exp(-dt * 4));
    cam.lookAt(0, 20, 0);
    const pr = CH.Spirits.prism;
    if (!c.flared && c.t > c.dur * 0.55) {
      c.flared = true;
      CH.FX.flash(0.55);
      CH.FX.ring(new THREE.Vector3(0, 18, 0), new THREE.Color(1, 1, 1), 1, 60, 1.6, 0.4);
      CH.FX.burst(new THREE.Vector3(0, 18, 0), new THREE.Color(1, 0.95, 0.9), 220, 26, 1.1, 2, null, true);
      CH.Audio.resolve();
      pr.rings.forEach((r) => (r.material.uniforms.uColor.value.copy(r.userData.color), (r.material.uniforms.uGlow.value = 2.6)));
    }
    const lit = c.flared ? Math.max(0, 1 - (c.t - c.dur * 0.55) / c.dur) : k;
    pr.crystal.material.uniforms.uGlow.value = 2.6 + lit * 4;
    pr.crystal.material.uniforms.uFill.value.copy(c.fill).lerp(LIGHT, lit * 0.75);
    if (c.t >= c.dur) {
      c.beams.forEach((b) => {
        CH.World.group.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.mesh.material.dispose();
      });
      Q.cine = null;
      pr.crystal.material.uniforms.uFill.value.copy(c.fill);
      CH.Player.camHold = false;
      CH.Player.camInit = false;
      c.then();
    }
  };

  /* ---------- the finale: the Light names who you listened to, then your Aura ---------- */
  Q.finale = () => startCine(() => {
    const d = D();
    const names = FRIENDS.filter((c) => d.joined[c] && (d.trust[c] || 0) >= TRUST.free).map(compName);
    const and = CH.lang() === 'id' ? ' dan ' : ' and ';
    const list = names.length > 1 ? names.slice(0, -1).join(', ') + and + names[names.length - 1] : names[0];
    const R = Q.read();
    const shown = colName(R.primary);
    const said = d.declared ? colName(d.declared) : null;
    const self = !said ? CH.t('finaleNone') : said === shown ? CH.t('finaleSame', { d: said }) : CH.t('finaleDiff', { d: said, p: shown });
    CH.UI.panel({
      speaker: CH.t('lightSpeaks'),
      text: (names.length ? CH.t('finaleText', { names: list }) : CH.t('finaleAlone')) + ' ' + self,
      choices: [{ text: CH.t('seeAura'), value: 'aura' }],
      onChoose: () => CH.Game.finale(),
    });
  });

  /* ---------- the Mirror: Lens time ---------- */
  Q.mirrorHtml = () => {
    const d = D();
    const used = LENSES.filter((l) => (d.lensTime[l] || 0) >= 1);
    if (!used.length) return '';
    const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    return '<p class="kicker">' + esc(CH.t('lensTime')) + '</p><p>' + used.map((l) => esc(lensName(l)) + ' ' + mmss(d.lensTime[l])).join(' · ') + '</p><p class="dim">' + esc(CH.t('lensTimeNote')) + '</p>';
  };
  Q.helpedHtml = () => {
    const d = D();
    const done = CH.Side ? Object.keys(CH.Side.SIDE).filter((id) => d.side[id] && d.side[id].done) : [];
    if (!done.length) return '';
    const colourOf = (id) => (typeof d.side[id].done === 'string' ? d.side[id].done : CH.Side.SIDE[id].colour);
    return '<p class="kicker">' + esc(CH.t('helped')) + '</p><p>' + done.map((id) => esc(tx(CH.Side.SIDE[id].title)) + ' (' + colName(colourOf(id)) + ')').join(' · ') + '</p><p class="dim">' + esc(CH.t('helpedNote')) + '</p>';
  };

  /* ---------- test hooks ---------- */
  Q.debugState = () => {
    const d = D();
    return {
      lens: Q.lens, lenses: d.lenses.slice(), strain: Math.round(d.strain), locked: Q.locked, amt: Math.round(CH.R.post.comp.uniforms.uLensAmt.value * 100) / 100,
      puzzles: JSON.parse(JSON.stringify(d.puzzles)), joined: Object.assign({}, d.joined), trust: Object.assign({}, d.trust), enc: Object.assign({}, d.enc), camp: d.camp,
      following: FRIENDS.filter(Q.following), figures: Object.fromEntries(FRIENDS.map((c) => [c, { visible: Q.figures[c].g.visible, x: Q.figures[c].pos.x, z: Q.figures[c].pos.z }])),
      lensTime: Object.assign({}, d.lensTime), encounter: Q.enc ? { patience: Q.enc.patience, knots: Q.enc.knots.map((k) => ({ c: k.c, hidden: k.hidden, loose: k.loose })) } : null,
    };
  };
  Q.debugTower = (ch) => {
    const tw = Q.towers[ch];
    return {
      x: tw.x, z: tw.z, base: tw.base, top: tw.top, ledges: tw.ledges.map((p) => ({ x: p.x, z: p.z, top: p.top, on: p.on })),
      item: tw.item.position.toArray(), itemVisible: tw.item.visible, ledgesVisible: tw.lmesh.visible,
    };
  };
  Q.debugWin = () => {
    const st = Q.enc;
    if (!st) return false;
    st.knots.forEach((k) => loosen(st, k));
    win(st, '');
    return true;
  };
})();
