/* The Atlas keeps discovery, personality evidence and rewards separate.
   A preview of a different choice must never write back into a journey. */
(() => {
  'use strict';
  const W = CH.Waystars;
  const K = CH.Colours;
  const $ = id => document.getElementById(id);
  const D = () => CH.Save.data;
  const tr = (en, id) => CH.lang() === 'id' ? id : en;
  const tx = pair => pair[CH.lang()];
  const t = CH.t;
  const strings = {
    atlas: ['My Atlas', 'Atlasku'],
    atlasHavens: ['Harbours', 'Pelabuhan'],
    atlasFriends: ['Friends', 'Teman'],
    atlasGarden: ['Growth', 'Tumbuh'],
    gardenHome: ['Take it home','Bawa pulang'],
    ferryOnly: ['Play The Last Ferry in 2D', 'Mainkan Feri Terakhir dalam 2D'],
    atlasSupport: ['Twelve Shores: 24 wallpapers & a journal · Paid extra on itch.io', 'Twelve Shores: 24 gambar latar & jurnal · Ekstra berbayar di itch.io'],
    bootStory: ['Explore the island. Meet the people who live there. Discover your colours through the choices you make.', 'Jelajahi pulau dan temui penghuninya. Temukan warnamu melalui pilihan yang kamu buat.'],
    atlasIntro: ['Action by action, a picture of you.', 'Selangkah demi selangkah, gambaran dirimu.'],
    atlasTrack: ['Track', 'Lacak'],
    atlasStop: ['Stop tracking', 'Berhenti melacak'],
    atlasShore: ['Waystars', 'Bintang Jalan'],
    atlasMe: ['My colours', 'Warnaku'],
    atlasMerit: ['Achievements', 'Pencapaian'],
    atlasFerry: ['Sail the last ferry', 'Naik feri terakhir'],
    atlasNew: ['Achievement: {name}', 'Pencapaian: {name}'],
    starPrompt: ['No right answer. The star remembers what you do.', 'Tak ada jawaban benar. Bintang mengingat tindakanmu.'],
    starLater: ['Come back later', 'Kembali nanti'],
    starKept: ['Waystars · {n} / 12. Your Atlas remembers.', 'Bintang Jalan · {n} / 12. Tersimpan di atlas.'],
    starRead: ['Recall · {name}', 'Ingat · {name}'],
    starVisit: ['Waystar · {name}', 'Bintang Jalan · {name}'],
    starHub: ['Prism first', 'Lewat Prisma'],
  };
  for (const [key, [en, id]] of Object.entries(strings)) {
    CH.UI_TEXT.en[key] = en;
    CH.UI_TEXT.id[key] = id;
  }
  const count = (items, rule) => items.filter(rule).length;
  const badges = [
    ['begin', 'First answer', 'Jawaban awal', 'Make the three opening choices.', 'Selesaikan tiga pilihan awal.', 3,
      d => count(K.CHAPTERS.prism, i => d.acts.some(a => i === a.i))],
    ['star', 'An open sky', 'Langit terbuka', 'Answer a Waystar.', 'Jawab satu Bintang Jalan.', 1, W.count],
    ['eye', 'Another point of view', 'Sudut pandang lain', 'Use two different Lenses.', 'Gunakan dua Lensa berbeda.', 2,
      d => count(CH.Quest.LENSES, c => d.lensUsed[c])],
    ['walk', 'Far from home', 'Jauh dari rumah', 'Step into six regions.', 'Masuki enam wilayah.', 6,
      d => count(K.IDS, c => d.seen[c])],
    ['light', 'A voice returns', 'Suara kembali', 'Wake your first spirit.', 'Bangunkan satu roh.', 1,
      d => count(K.IDS, c => d.restored[c])],
    ['trust', 'In confidence', 'Dari hati ke hati', 'Share a private moment with a companion.', 'Berbagi cerita pribadi dengan teman.', 1,
      d => count(K.COMPANIONS, c => d.scenes[c.id])],
    ['tower', 'Above the clouds', 'Penjelajah langit', 'Solve the three tower puzzles.', 'Pecahkan tiga teka-teki menara.', 3,
      d => count(CH.Story.STORY_REGIONS, c => d.puzzles[c]?.solved)],
    ['help', 'The long way round', 'Jalan memutar', 'Complete all three side stories.', 'Tuntaskan ketiga cerita sampingan.', 3,
      d => count(Object.keys(CH.Side.SIDE), c => d.side[c]?.done)],
    ['aura', 'A light of your own', 'Cahayamu sendiri', 'Reach the Prism and receive an Aura.', 'Capai Prisma dan terima Aura.', 1,
      d => d.finale && d.aura ? 1 : 0],
    ['boat', 'Safe passage', 'Pelayaran aman', 'Take someone home on the last ferry.', 'Antar teman pulang dengan feri terakhir.', 1,
      d => d.ferryHome ? 1 : 0],
    ['circle', 'Stargazer', 'Pembaca bintang', 'Answer all twelve Waystars on one journey.', 'Jawab dua belas bintang dalam satu perjalanan.', 12, W.count],
    ['world', 'A world awake', 'Dunia terbangun', 'Wake every spirit on the Wheel.', 'Bangunkan semua roh di Roda.', 12,
      d => count(K.IDS, c => d.restored[c])],
  ];
  function earned() {
    return count(badges, b => D().merits[b[0]] === true);
  }
  function check(announce = true) {
    const d = D();
    if (!d.started || !d.merits || !CH.Side) return;
    const fresh = [];
    for (const b of badges) {
      if (d.merits[b[0]] || b[6](d) < b[5]) continue;
      d.merits[b[0]] = true;
      fresh.push(b);
    }
    if (!fresh.length) return;
    if (announce && ['explore', 'story', 'wake'].includes(CH.Game?.state)) {
      const name = tr(fresh[0][1], fresh[0][2]);
      CH.Quest.say(t('atlasNew', { name }), 3200);
    }
  }

  // One, two, three and four lights at the shoulders. Just a souvenir, never a stat bonus.
  let crown;
  function buildCrown() {
    crown = new THREE.Group();
    const gem = new THREE.OctahedronGeometry(0.085, 0);
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(gem, new THREE.MeshBasicMaterial({ color: ['#ffe2a5', '#7bdbff', '#ff90b7', '#dcbfff'][i] }));
      m.scale.y = 1.7;
      crown.add(m);
    }
    CH.Player.av.g.add(crown);
  }
  function moveCrown() {
    if (!crown) return;
    const n = Math.floor(earned() / 3);
    crown.visible = n > 0 && D().showCrown;
    if (!crown.visible) return;
    const time = CH.Save.settings.reduceMotion ? 0 : CH.G.uTime.value;
    crown.children.forEach((gem, i) => {
      gem.visible = i < n;
      if (!gem.visible) return;
      const a = i * 2 * Math.PI / n + time * 0.56;
      gem.position.set(0.93 * Math.sin(a), 2.35 + 0.12 * Math.cos(a + time), 0.93 * Math.cos(a));
    });
  }
  function direction(pos, marks, angle) {
    const el = $('star-direction');
    const dest = CH.Harbours.target(pos) || CH.Side.guide(pos) || CH.Wake.bearing(pos);
    el.hidden = !dest;
    if (!dest) return;
    const pt = dest;
    const a = angle(pt.x, pt.z);
    const d = a - CH.Player.yaw;
    const m = Math.round(Math.hypot(pt.x - pos.x, pt.z - pos.z));
    marks.push({ angle: a, cls: 'mark', label: '&#10022;', color: dest.tint });
    const caption = dest.title + ' · ' + m + ' m';
    if (el.lastElementChild.textContent !== caption) el.lastElementChild.textContent = caption;
    el.firstElementChild.style.transform = 'rotate(' + (-d).toFixed(3) + 'rad)';
  }

  const axisNames = [
    [['Act', 'Bertindak'], ['Observe', 'Amati']],
    [['Structure', 'Susunan'], ['Imagination', 'Imajinasi']],
    [['Alone', 'Sendiri'], ['Together', 'Bersama']],
  ];
  function bearings() {
    const out = [[0, 0], [0, 0], [0, 0]];
    for (const [id, q] of Object.entries(W.stories)) {
      const pick = W.answer(id);
      if (pick !== null) out[q.axis][pick]++;
    }
    return out;
  }
  const lines = [
    [['You made the first move.', 'Kamu memulai lebih dulu.'], ['You let the scene speak first.', 'Kamu mengamati sebelum bertindak.']],
    [['You gave things a pattern.', 'Kamu menata segala sesuatu.'], ['You tried a new shape.', 'Kamu mencoba bentuk baru.']],
    [['You chose a little space.', 'Kamu memilih ruang sendiri.'], ['You invited someone in.', 'Kamu mengajak orang lain.']],
  ];
  function alternative(index, k) {
    const d = D();
    const opts = d.acts.map((act, i) => i === index ? { ...act, k } : act);
    return K.reading(opts, d.declared, { lens: d.lensTime, small: CH.Quest.smallActs() });
  }
  const label = pair => tr(...pair);
  function make(parent, tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    parent.appendChild(el);
    return el;
  }
  function button(parent, caption, action, cls = '') {
    const b = make(parent, 'button', 'btn ' + cls, caption);
    b.onclick = action;
    return b;
  }
  const group = (parent, title) => {
    const block = make(parent, 'section', 'atlas-group');
    make(block, 'h3', '', title);
    return block;
  };
  function wheel(host, page, reading) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 260 260');
    svg.setAttribute('aria-hidden', 'true');
    const point = (i, radius) => {
      const a = i * Math.PI / 6;
      return [130 - Math.sin(a) * radius, 130 - Math.cos(a) * radius];
    };
    const add = (tag, props) => {
      const el = document.createElementNS(ns, tag);
      Object.entries(props).forEach(([key, value]) => el.setAttribute(key, value));
      svg.appendChild(el);
      return el;
    };
    for (const radius of [42, 66, 94, 104]) add('circle', { cx: 130, cy: 130, r: radius, fill: 'none', stroke: '#ffffff28' });
    const tips = [];
    CH.REALMS.forEach((r, i) => {
      const k = page === 'colours' ? (reading?.aff[r.id] || 0) :
        page === 'merits' ? Number(!!D().merits[badges[i][0]]) : Number(W.answer(r.id) !== null);
      const [x, y] = point(i, 111);
      const [u, v] = point(i, 46);
      const [px, py] = point(i, 49 + Math.min(1, k) * 44);
      const [tx, ty] = point(i, 124);
      tips.push([px, py]);
      add('line', { x1: u, y1: v, x2: x, y2: y, stroke: '#ffffff25' });
      add('circle', { cx: x, cy: y, r: k ? 4 : 2, fill: k ? r.ui : '#626980' });
      const [a, b] = point(i - 0.28, 51);
      const [f, g] = point(i + 0.28, 51);
      add('polygon', { points: `${a},${b} ${px},${py} ${f},${g}`, fill: k ? r.main : '#292c40', stroke: k ? r.ui : '#51546b' });
      add('text', { x: tx, y: ty + 3.5, 'text-anchor': 'middle', fill: '#c4cbdf', 'font-size': 10 }).textContent = r.numeral;
    });
    add('polygon', { points: tips.map(p => p.join(',')).join(' '), stroke: '#fff3c189', fill: 'none', 'stroke-width': 0.9 });
    const title = page === 'merits' ? earned() + '/12' : page === 'stars' ? W.count() + '/12' : (reading ? K.C[reading.primary].name : '...');
    add('text', { x: 130, y: 135, fill: '#fff6dc', 'text-anchor': 'middle', 'font-size': title.length > 6 ? 12 : 15, 'font-family': 'Unbounded' }).textContent = title;
    host.replaceChildren(svg);
  }
  function renderStars(body) {
    make(body, 'h2', '', tr('Twelve shores', 'Dua belas tepian'));
    make(body, 'p', 'atlas-lead', tr('A ring of light waits just beyond each bridge. Each remembers one choice. Track a ring to get a compass arrow.', 'Di ujung setiap jembatan ada lingkaran cahaya yang mengingat satu pilihanmu. Lacak lingkaran untuk melihat penunjuk arah.'));
    const counts = bearings();
    const b = group(body, tr('How you travelled', 'Caramu menjelajah'));
    counts.forEach(([left, right], i) => {
      const row = make(b, 'div', 'bearing');
      make(row, 'span', '', label(axisNames[i][0]) + '  ' + left);
      const bar = make(row, 'i');
      bar.style.setProperty('--left', left + '');
      bar.style.setProperty('--right', right + '');
      make(row, 'span', '', right + '  ' + label(axisNames[i][1]));
      if (left + right >= 2) {
        make(b, 'p', 'atlas-hint', left === right ? tr('You chose both equally.', 'Kamu memilih keduanya sama banyak.') : label(lines[i][left > right ? 0 : 1]));
      }
    });
    if (!W.count()) make(b, 'p', 'atlas-hint', tr('The first star will start this reading. No answer is worth more than another.', 'Jawab satu bintang untuk memulai. Semua pilihan sama berharganya.'));
    const list = group(body, tr('Your route', 'Rute perjalanan'));
    CH.REALMS.forEach(r => {
      const q = W.stories[r.id];
      const value = W.answer(r.id);
      const row = make(list, 'div', 'atlas-row');
      const icon = make(row, 'span', 'atlas-sigil');
      icon.style.color = r.ui;
      icon.innerHTML = CH.glyph(r.id);
      const words = make(row, 'div', 'atlas-words');
      make(words, 'b', '', r.name + '  ·  ' + tx(q.title));
      if (value !== null) {
        make(words, 'p', '', tx(q.paths[value].text));
        make(words, 'p', 'atlas-hint', tx(q.paths[value].result));
      } else if (D().started && origin !== 'title') {
        const on = D().guiding === r.id;
        const b = button(row, on ? t('atlasStop') : t('atlasTrack'), () => {
          D().roadPin = null;
          D().harbourRoute = null;
          D().guiding = on ? null : r.id;
          CH.Save.save();
          CH.Game.resume(true);
        }, 'atlas-mini');
        b.setAttribute('aria-label', b.textContent + ' · ' + r.name);
        b.dataset.region = r.id;
      }
    });
  }
  function renderBadges(body) {
    make(body, 'h2', '', t('atlasMerit'));
    make(body, 'p', 'atlas-lead', tr('Every three achievements light another star around your traveller. Earned stars stay with you on a new journey.', 'Tiap tiga pencapaian menyalakan satu bintang di sekitar pengelana. Bintang yang diperoleh ikut dalam perjalanan baru.'));
    const n = earned();
    const bar = make(body, 'div', 'atlas-tools');
    make(bar, 'strong', '', tr('Orbit', 'Orbit') + '  ·  ' + Math.floor(n / 3) + ' / 4');
    if (n >= 3) {
      const toggle = button(bar, '', () => {
        D().showCrown = !D().showCrown;
        CH.Save.save();
        set();
      }, 'atlas-mini');
      const set = () => {
        toggle.textContent = D().showCrown ? tr('Hide stars', 'Sembunyikan') : tr('Wear stars', 'Pakai bintang');
        toggle.setAttribute('aria-pressed', String(!!D().showCrown));
      };
      set();
    }
    badges.forEach(([id, en, ind, hint, petunjuk, max, progress], i) => {
      const won = D().merits[id];
      const row = make(body, 'div', 'atlas-row merit' + (won ? ' earned' : ''));
      const stamp = make(row, 'span', 'atlas-sigil');
      stamp.innerHTML = CH.glyph(CH.REALMS[i].id);
      if (won) stamp.style.color = CH.REALMS[i].ui;
      const words = make(row, 'div', 'atlas-words');
      make(words, 'b', '', tr(en, ind));
      make(words, 'p', '', tr(hint, petunjuk));
      make(row, 'span', 'atlas-value', won ? tr('Earned', 'Diraih') : Math.min(progress(D()), max) + ' / ' + max);
    });
  }
  function renderReading(body, reading) {
    if (!reading) {
      make(body, 'h2', '', tr('No label yet', 'Belum ada warna'));
      make(body, 'p', 'atlas-lead', tr('Choose a bridge and answer the three opening moments. The colour you predicted does not determine your result.', 'Pilih jembatan dan jawab tiga momen pembuka. Warna tebakanmu tidak menentukan hasil.'));
      return;
    }
    const r = reading;
    const d = D();
    const first = K.C[r.primary];
    const next = K.C[r.secondary];
    make(body, 'h2', '', first.name + ' + ' + next.name);
    make(body, 'p', 'atlas-lead', tx(first.line) + ' ' + tx(next.line));
    make(body, 'p', 'atlas-hint', tr('From this journey, not a diagnosis. Your opening prediction never scores points.', 'Berdasarkan perjalanan ini, bukan diagnosis. Tebakan awalmu tak menghasilkan poin.'));
    const evidence = group(body, tr('Why this colour?', 'Mengapa warna ini?'));
    make(evidence, 'p', '', tr('The reading weighs what you chose against what was possible. Lens use and small acts count a little too.', 'Bacaan membandingkan pilihanmu dengan peluang yang tersedia. Pemakaian Lensa dan tindakan kecil juga ikut dihitung.'));
    for (const a of r.evidence) {
      const m = K.MOMENTS[a.i];
      make(evidence, 'blockquote', '', tx(m.at) + '  ·  ' + tx(m.o[a.k].t));
    }
    make(evidence, 'p', 'atlas-hint', tr('A strength: ', 'Kekuatan: ') + tx(first.gift) + '. ' + tr('Watch for ', 'Waspadai ') + tx(first.shadow) + '.');
    const box = group(body, tr('What if?', 'Bagaimana jika?'));
    make(box, 'p', '', tr('Try another answer. This thought experiment never changes your save.', 'Coba jawaban lain. Percobaan ini tidak mengubah simpananmu.'));
    const move = make(box, 'div', 'atlas-tools');
    const trial = make(box, 'div', 'atlas-trial');
    let index = d.acts.length - 1;
    const older = button(move, tr('Earlier', 'Sebelumnya'), () => change(-1), 'atlas-mini');
    const number = make(move, 'span');
    const newer = button(move, tr('Later', 'Sesudahnya'), () => change(1), 'atlas-mini');
    function change(delta) {
      index = Math.max(0, Math.min(d.acts.length - 1, index + delta));
      const a = d.acts[index];
      const m = K.MOMENTS[a.i];
      number.textContent = (index + 1) + ' / ' + d.acts.length;
      older.disabled = index === 0;
      newer.disabled = index === d.acts.length - 1;
      trial.replaceChildren();
      make(trial, 'p', '', tx(m.q));
      const response = make(trial, 'p', 'atlas-result');
      response.setAttribute('aria-live', 'polite');
      make(trial, 'p', 'atlas-hint', tr('You chose: ', 'Pilihanmu: ') + tx(m.o[a.k].t));
      m.o.forEach((opt, k) => {
        if (k === a.k) return;
        button(trial, tx(opt.t), e => {
          const alt = alternative(index, k);
          const unchanged = alt.primary === r.primary && alt.secondary === r.secondary;
          response.textContent = tr('With this choice: ', 'Dengan pilihan ini: ') + K.C[alt.primary].name + ' + ' + K.C[alt.secondary].name +
            (unchanged ? tr(' · same two colours', ' · dua warna tetap sama') : '');
          trial.querySelectorAll('button').forEach(el => el.setAttribute('aria-pressed', String(el === e.currentTarget)));
          response.scrollIntoView({ block: 'nearest' });
        });
      });
    }
    change(0);
  }
  let origin;
  let priorFocus;
  function tab(page) {
    const reading = D().acts.length >= 3 ? CH.Story.reading() : null;
    const body = $('atlas-body');
    body.replaceChildren();
    document.querySelectorAll('[data-atlas]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.atlas === page)));
    const special = page === 'havens' || page === 'friends';
    const intro = document.querySelector('.atlas-columns aside p');
    intro.textContent = t('atlasIntro');
    $('s-atlas').dataset.page = page;
    $('atlas-wheel').replaceChildren();
    if (page === 'garden') {
      CH.Garden.render(body, {make,button,intro,origin});
      return;
    }
    if (special) {
      CH.Duets.render(body, page, { make, button, origin, intro, tab });
      body.scrollTop = 0;
      return;
    }
    wheel($('atlas-wheel'), page, reading);
    $('atlas-caption').textContent = page === 'stars' ? t('atlasShore') + ' · ' + W.count() + '/12' :
      page === 'merits' ? t('atlasMerit') + ' · ' + earned() + '/12' : t('atlasMe') + ' · ' + D().acts.length + '/21';
    if (page === 'colours') renderReading(body, reading);
    else if (page === 'merits') renderBadges(body);
    else renderStars(body);
    body.scrollTop = 0;
  }
  function open(page = 'stars') {
    if (!['title', 'paused', 'explore', 'aura', 'journal', 'mirror'].includes(CH.Game.state)) return;
    origin = CH.Game.state;
    priorFocus = document.activeElement;
    if (origin === 'explore') CH.Game.saveNow();
    if (origin === 'journal') origin = CH.Game.journalFrom === 'pause' ? 'paused' : 'explore';
    if (origin === 'mirror') origin = CH.Game.mirrorFrom === 'pause' ? 'paused' : 'explore';
    CH.Player.enabled = false;
    CH.Game.state = 'atlas';
    document.body.classList.remove('playing');
    CH.UI.show('s-atlas', { noFocus: true });
    tab(page);
    $('atlas-' + page).focus({ preventScroll: true });
  }
  function close() {
    if (origin === 'explore') return CH.Game.resume(true);
    CH.Game.state = origin;
    const id = origin === 'paused' ? 's-pause' : 's-' + origin;
    CH.UI.show(id, { noFocus: true, keep: origin === 'paused' ? ['s-hud'] : [] });
    if (priorFocus?.offsetParent) priorFocus.focus({ preventScroll: true });
    else $(id).querySelector('button:not([hidden])')?.focus();
  }
  function bind() {
    document.querySelectorAll('[data-atlas]').forEach(b => b.onclick = () => tab(b.dataset.atlas));
    document.querySelectorAll('[data-open-atlas]').forEach(b => b.onclick = () => open(b.dataset.openAtlas));
    $('atlas-back').onclick = close;
    window.addEventListener('keydown', e => {
      if (e.target.closest?.('input,textarea,select')) return;
      if (e.code !== 'KeyT' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (CH.Game.state === 'atlas') close();
      else if (CH.Game.state === 'explore') open();
    });
  }
  CH.Atlas = { open, close, bind, check, badges, earned, bearings, alternative, buildCrown, moveCrown, direction };
})();
