/* Chromatica interface: screens, text in two languages, the exploring HUD (compass, motes, prompts),
   the map of the Wheel, dialogue, settings, the Aura card, version history, and menu navigation. */
(() => {
  'use strict';
  const CH = window.CH;
  const U = CH.U;
  const $ = (id) => document.getElementById(id);
  const UI = (CH.UI = { current: null, timers: [] });

  UI.applyText = () => {
    document.documentElement.lang = CH.lang();
    CH.Save.notify(CH.Save.notice);
    document.querySelectorAll('[data-t]').forEach((el) => {
      el.textContent = CH.t(el.getAttribute('data-t'));
    });
    $('version-label').textContent = CH.t('version', { v: CH.VERSION });
    document.body.classList.toggle('no-glyphs', !CH.Save.settings.glyphs);
  };

  UI.setAccent = (hex) => document.documentElement.style.setProperty('--rc', hex);

  UI.show = (id, opts) => {
    opts = opts || {};
    if (UI.current === 's-hud' && id !== 's-hud') CH.Player.release();
    if (UI.current === 's-reflect' && UI.cancelSpeech) UI.cancelSpeech();
    document.querySelectorAll('#ui .screen').forEach((s) => {
      s.inert = s.id !== id;
      const keep = !!(opts.keep && opts.keep.includes(s.id));
      s.classList.toggle('on', s.id === id || keep);
    });
    if (UI.current === 's-title' && id !== 's-title') CH.Nightjar.closeTitle();
    UI.current = id;
    if (!opts.noFocus) {
      const scr = $(id);
      const first = scr && scr.querySelector('.btn:not([hidden]):not([disabled]), .seg button, input');
      if (first && !CH.flags.touch) setTimeout(() => {
        if (UI.current === id && first.isConnected) first.focus({ preventScroll: true });
      }, 30);
    }
  };

  UI.fade = (on) => $('fade').classList.toggle('on', on);

  let toastTimer = 0;
  UI.toast = (text, ms) => {
    if ($('s-intro').classList.contains('on')) {
      CH.Quest.say(text, ms);
      return;
    }
    const el = $('h-toast');
    el.textContent = text;
    el.classList.toggle('long', text.length > 34);
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), ms || (text.length > 34 ? 3200 : 1400));
  };
  UI.tutorial = (text) => {
    const el = $('h-tut');
    if (!text) {
      el.hidden = true;
      return;
    }
    el.textContent = text;
    el.hidden = false;
  };

  /* ---------- title ---------- */
  UI.refreshTitle = () => {
    const d = CH.Save.data;
    $('b-continue').hidden = !d.started;
    $('continue-meta').textContent = d.started ? CH.t('awakeCount', { n: CH.Save.restoredCount() }) : '';
    $('b-aura').hidden = !d.aura;
    $('atlas-count').textContent = CH.Atlas.earned() + ' / 12';
    CH.Wake.title();
  };

  /* ---------- exploring HUD ---------- */
  let lastHud = {};
  UI.resetHud = () => (lastHud = {});
  UI.hud = (s) => {
    const set = (k, v, fn) => {
      if (lastHud[k] !== v) {
        lastHud[k] = v;
        fn(v);
      }
    };
    set('region', s.region + ':' + (s.harbour || ''), () => {
      const r = CH.realmById(s.region);
      // The four harbour piers stand in the Prism's lake, but people know where they are by the town's name.
      const town = r ? null : s.harbour && CH.Harbours.port(s.harbour);
      $('h-glyph').innerHTML = r ? CH.glyph(r.id) : town ? CH.glyph(town.id) : '';
      $('h-region').textContent = r ? r.numeral + ' · ' + r.name : town ? town.name : CH.t('prismName');
      UI.setAccent(r ? r.ui : '#e9e6ff');
    });
    set('motes', s.region + ':' + s.motes, () => {
      $('h-motes').innerHTML = s.region && !CH.Story.isStory(s.region) ? Array.from({ length: 5 }, (_, i) => '<i class="' + (i < s.motes ? 'on' : '') + '"></i>').join('') : '';
    });
    set('awake', s.awake, (v) => ($('h-restored').textContent = CH.t('awakeCount', { n: v })));
    const promptText = s.prompt ? s.prompt.text : '';
    set('prompt', promptText + ':' + CH.Player.device + ':' + !!s.prompt?.action, () => {
      const v = promptText;
      const el = $('h-prompt');
      el.hidden = !v;
      if (v) {
        const k = CH.t({ pad: 'padInteract', touch: 'tapInteract' }[CH.Player.device] || 'keyInteract');
        el.innerHTML = (s.prompt.action ? '<kbd>' + k + '</kbd>' : '') + '<span></span>';
        el.querySelector('span').textContent = v;
        // On a phone this is the button itself, so it looks like one.
        el.classList.toggle('tap', CH.Player.device === 'touch' && !!s.prompt.action);
      }
    });
    set('touch', CH.Player.device === 'touch', (v) => ($('h-touch').hidden = !v));
    UI.compass(s.yaw, s.marks);
  };
  /* compass: the 12 regions as letters of the Wheel, plus markers */
  // Percentage positions resize with the strip. Reuse the few visible markers;
  // turning the camera should not force layout or reparse a line of HTML each frame.
  const compassPool = [];
  UI.compass = (yaw, marks) => {
    const strip = $('h-strip');
    const span = Math.PI * .9;
    let index = 0;
    for (const mark of marks || []) {
      const difference = Math.atan2(Math.sin(mark.angle-yaw),Math.cos(mark.angle-yaw));
      if (Math.abs(difference) > span*.5) continue;
      const tag = mark.cls === 'mark' ? 'SPAN' : 'B';
      let slot = compassPool[index];
      if (!slot || slot.node.tagName !== tag) {
        const node = document.createElement(tag);
        if (slot) strip.replaceChild(node,slot.node);
        else strip.appendChild(node);
        slot = compassPool[index] = {node};
      }
      const el = slot.node;
      if (el.hidden) el.hidden=false;
      const position = (50-100*difference/span).toFixed(2)+'%';
      if (slot.position !== position) el.style.left = slot.position = position;
      if (slot.colour !== mark.color) {
        el.style.color = slot.colour = mark.color;
        if (tag==='B') el.style.backgroundColor=mark.color;
      }
      const cls = tag === 'B' ? mark.cls || '' : '';
      if (slot.cls !== cls) el.className = slot.cls = cls;
      const label = mark.label === '&#9671;' ? '\u25c7' : mark.label || '';
      if (tag === 'SPAN' && slot.label !== label) el.textContent = slot.label = label;
      index++;
    }
    for (let i=index; i<compassPool.length; i++) {
      if (!compassPool[i].node.hidden) compassPool[i].node.hidden=true;
    }
  };

  UI.trail = (g, player) => {
    const el = $('b-trail');
    const shortcut = player.device === 'touch' ? '' : player.device === 'pad' ? 'RB' : 'R';
    const id = g.text + shortcut + !!g.wheel;
    if (lastHud.trail !== id) {
      lastHud.trail = id;
      el.hidden = false;
      el.classList.toggle('wheel', !!g.wheel);
      el.style.setProperty('--dest', g.color);
      el.title = (g.wheel ? CH.t('routeMapKey') : CH.t('routeFace')) + (shortcut ? ' · ' + shortcut : '');
      el.setAttribute('aria-label', el.title + ': ' + g.text);
      $('h-dest').textContent = g.text;
      $('h-orient').textContent = shortcut;
    }
    const dx = g.x - player.pos.x;
    const dz = g.z - player.pos.z;
    const rest = g.then ? Math.hypot(g.then.x - g.x, g.then.z - g.z) : 0;
    const dist = g.wheel ? '' : Math.round(Math.hypot(dx, dz) + rest) + ' m';
    if (lastHud.dist !== dist) {
      lastHud.dist = dist;
      $('h-distance').textContent = dist;
    }
    const angle = g.wheel ? 0 : Math.round((player.yaw - Math.atan2(dx, dz)) * 180 / Math.PI);
    if (lastHud.bearing !== angle) {
      lastHud.bearing = angle;
      el.querySelector('svg').style.transform = 'rotate(' + angle + 'deg)';
    }
    // The key only turns you towards the goal, so it is offered while there is something to turn to.
    const off = Math.abs(((angle % 360) + 540) % 360 - 180);
    const turn = !shortcut ? '' : g.wheel ? 'map' : off > (lastHud.turn ? 15 : 35) ? 'turn' : '';
    if (lastHud.turn !== turn) {
      lastHud.turn = turn;
      $('h-orient').hidden = !turn;
      $('h-turn').hidden = turn !== 'turn';
    }
  };

  /* ---------- map of the Wheel ---------- */
  UI.map = (pos) => {
    const cv = $('map');
    const ctx = cv.getContext('2d');
    const S = cv.width;
    const c = S / 2;
    const k = (S * 0.46) / CH.WORLD.coastR;
    ctx.clearRect(0, 0, S, S);
    const W = CH.WORLD;
    CH.REALMS.forEach((r, i) => {
      const a0 = r.angle - Math.PI / 12;
      const a1 = r.angle + Math.PI / 12;
      const awake = !!CH.Save.data.restored[r.id];
      ctx.beginPath();
      for (let t = 0; t <= 16; t++) {
        const a = a0 + ((a1 - a0) * t) / 16;
        const x = c + Math.sin(a) * W.coastR * k;
        const y = c - Math.cos(a) * W.coastR * k;
        if (t === 0) ctx.moveTo(c + Math.sin(a0) * W.lakeR * k, c - Math.cos(a0) * W.lakeR * k);
        ctx.lineTo(x, y);
      }
      ctx.arc(c, c, W.lakeR * k, a1 - Math.PI / 2, a0 - Math.PI / 2, true);
      ctx.closePath();
      ctx.fillStyle = awake ? r.main : 'rgba(255,255,255,0.06)';
      ctx.globalAlpha = awake ? 0.85 : 1;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = awake ? r.ui : 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 2;
      ctx.stroke();
      /* bridge */
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.moveTo(c + Math.sin(r.angle) * W.prismR * k, c - Math.cos(r.angle) * W.prismR * k);
      ctx.lineTo(c + Math.sin(r.angle) * W.lakeR * k, c - Math.cos(r.angle) * W.lakeR * k);
      ctx.stroke();
      /* shrine */
      const sx = c + Math.sin(r.angle) * W.shrineR * k;
      const sy = c - Math.cos(r.angle) * W.shrineR * k;
      ctx.fillStyle = awake ? '#ffffff' : r.ui;
      ctx.beginPath();
      ctx.arc(sx, sy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = awake ? '#0b0b10' : '#ffffff';
      ctx.font = '600 22px Unbounded, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(r.numeral, c + Math.sin(r.angle) * (W.coastR - 30) * k, c - Math.cos(r.angle) * (W.coastR - 30) * k + 8);
      const { n, total, story } = CH.Game.roadProgress(r);
      if (story) {
        ctx.strokeStyle = r.ui;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sx, sy, 15, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let m = 0; m < total; m++) {
        ctx.fillStyle = m < n ? r.ui : 'rgba(255,255,255,0.25)';
        ctx.beginPath();
        ctx.arc(sx + (m - (total - 1) / 2) * 11, sy + 26, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(c, c, W.prismR * k, 0, Math.PI * 2);
    ctx.fill();
    /* you */
    const px = c + pos.x * k;
    const py = c - pos.z * k;
    const yaw = CH.Player.facing;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(yaw);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#07070c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(9, 10);
    ctx.lineTo(0, 5);
    ctx.lineTo(-9, 10);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
    const awakeN = CH.Save.restoredCount();
    $('mp-title').textContent = CH.t('awakeCount', { n: awakeN });
    $('mp-line').textContent = CH.t(CH.Side.echoCount() ? 'echoMapHint' : 'mapRoads');
    const list = $('mp-list');
    list.replaceChildren();
    for (const r of CH.REALMS) {
      const { story, n, total, awake } = CH.Game.roadProgress(r);
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.road = r.id;
      b.className = 'road' + (story ? ' story' : '') + (awake ? ' awake' : '');
      b.style.setProperty('--hue', r.ui);
      const echo = CH.Save.data.echoes[r.id];
      const count = echo ? CH.t('echoLinked') : awake ? CH.t('routeAwake') : n + '/' + total;
      b.innerHTML = '<i></i><b>' + r.name + '</b><span>' + count + '</span>';
      const status = echo ? CH.t('echoHome', { place: CH.Side.echoes[r.id].place[CH.lang()] })
        : awake ? CH.t('routeAwake') : CH.t(story ? 'routeStone' : 'routeMote', { n, m: total });
      b.setAttribute('aria-label', r.name + ' · ' + status);
      b.title = r.numeral + ' · ' + r.name + ' · ' + status;
      b.addEventListener('click', () => CH.Game.travel(r.id));
      li.appendChild(b);
      list.appendChild(li);
    }
    UI.show('s-map', { noFocus: true });
    $('s-map').scrollTop = 0;
    if (!CH.flags.touch) $('b-map-back').focus({ preventScroll: true });
  };

  /* ---------- intro card ---------- */
  UI.intro = (realm) => {
    $('ic-glyph').innerHTML = CH.glyph(realm.id);
    $('ic-num').textContent = CH.t('realmOf', { n: realm.index + 1 }) + ' · ' + realm.keyName;
    $('ic-name').textContent = realm.name;
    $('ic-epithet').textContent = CH.lore(realm.id, 'epithet');
    $('ic-line').textContent = CH.lore(realm.id, 'intro');
    const card = $('s-intro').querySelector('.intro-card');
    card.style.animation = 'none';
    void card.offsetWidth;
    card.style.animation = '';
    // Do not print an outgoing hint across the new region's name.
    $('h-toast').classList.remove('on');
    $('s-intro').classList.add('on');
    clearTimeout(UI.introTimer);
    UI.introTimer = setTimeout(() => $('s-intro').classList.remove('on'), 3300);
  };

  /* ---------- reflection ---------- */
  UI.reflect = (realm, onAnswer) => UI.panel({
    glyph: realm.id,
    speaker: realm.name + ' · ' + CH.lore(realm.id, 'epithet'),
    text: CH.lore(realm.id, 'speech'),
    question: CH.lore(realm.id, 'question'),
    choices: CH.LORE[realm.id].answers.map((a, value) => ({ text: a[0][CH.lang()], value })),
    onChoose: onAnswer,
  });

  /* ---------- settings ---------- */
  const SEGS = {
    lang: [['en', () => 'English'], ['id', () => 'Bahasa Indonesia']],
    quality: [['auto', () => CH.t('qAuto')], ['high', () => CH.t('qHigh')], ['balanced', () => CH.t('qBalanced')], ['battery', () => CH.t('qBattery')]],
    look: [[0.6, () => '1'], [1, () => '2'], [1.5, () => '3']],
    bool: [[true, () => CH.t('on')], [false, () => CH.t('off')]],
    lensStrength: [[0.5, () => CH.t('soft')], [1, () => CH.t('normal')], [1.35, () => CH.t('strong')]],
    textSpeed: [[1, () => CH.t('normal')], [2.5, () => CH.t('fast')], [0, () => CH.t('instant')]],
  };
  const ROWS = [
    { key: 'music', label: 'music', type: 'range' },
    { key: 'sfx', label: 'sfx', type: 'range' },
    { key: 'lang', label: 'language', type: 'lang' },
    { key: 'quality', label: 'quality', type: 'quality', sub: 'qualitySub' },
    { key: 'lookSpeed', label: 'lookSpeed', type: 'look' },
    { key: 'invertY', label: 'invertY', type: 'bool' },
    { key: 'reduceMotion', label: 'reduceMotion', type: 'bool', sub: 'reduceMotionSub' },
    { key: 'reduceFlash', label: 'reduceFlash', type: 'bool', sub: 'reduceFlashSub' },
    { key: 'glyphs', label: 'glyphs', type: 'bool', sub: 'glyphsSub' },
    { key: 'lensStrength', label: 'lensStrength', type: 'lensStrength', sub: 'lensStrengthSub' },
    { key: 'textSpeed', label: 'textSpeed', type: 'textSpeed' },
  ];
  UI.buildSettings = () => {
    const grid = $('set-grid');
    grid.innerHTML = '';
    const s = CH.Save.settings;
    ROWS.forEach((row) => {
      const div = document.createElement('div');
      div.className = 'set-row';
      const id = 'set-' + row.key;
      const lbl = '<span class="lbl"><label for="' + id + '">' + CH.t(row.label) + '</label>' + (row.sub ? '<span class="sub">' + CH.t(row.sub) + '</span>' : '') + '</span>';
      if (row.type === 'range') {
        div.innerHTML = lbl + '<input type="range" id="' + id + '" min="0" max="100" step="5" value="' + Math.round(s[row.key] * 100) + '">';
        div.querySelector('input').addEventListener('input', (e) => {
          s[row.key] = e.target.value / 100;
          CH.Audio.applyVolumes();
          CH.Save.save();
        });
      } else {
        const opts = SEGS[row.type];
        div.innerHTML = lbl + '<div class="seg" role="group" id="' + id + '">' + opts.map(([v, f], k) => '<button type="button" data-k="' + k + '" class="' + (s[row.key] === v ? 'on' : '') + '">' + f() + '</button>').join('') + '</div>';
        div.querySelectorAll('button').forEach((b) => {
          b.addEventListener('click', () => {
            const v = opts[+b.dataset.k][0];
            s[row.key] = v;
            CH.Save.save();
            CH.Audio.ui('move');
            if (row.key === 'lang' || row.key === 'glyphs') {
              UI.applyText();
              UI.buildSettings();
              UI.refreshTitle();
              const again = $('set-' + row.key);
              if (again) again.querySelector('.on').focus();
              return;
            }
            if (row.key === 'quality') CH.R.setLevel(v === 'auto' ? CH.R.autoLevel : v);
            div.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
          });
        });
      }
      grid.appendChild(div);
    });
  };

  /* ---------- Aura card ---------- */
  UI.drawAura = (res) => {
    const cv = $('aura-card');
    const ctx = cv.getContext('2d');
    const W = cv.width;
    const H = cv.height;
    const top = CH.realmById(res.top);
    const sec = CH.realmById(res.second);
    const L = CH.lang();
    ctx.fillStyle = '#07070c';
    ctx.fillRect(0, 0, W, H);
    const glow = (x, y, r, col, a) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col + Math.round(a * 255).toString(16).padStart(2, '0'));
      g.addColorStop(1, col + '00');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    };
    glow(W * 0.5, H * 0.34, W * 0.75, top.main, 0.55);
    glow(W * 0.85, H * 0.75, W * 0.6, sec.main, 0.4);
    glow(W * 0.15, H * 0.9, W * 0.5, top.acc, 0.25);
    /* the wheel, with this aura's colour lifted out */
    const cx = W / 2;
    const cy = 330;
    CH.REALMS.forEach((r, i) => {
      const a0 = -Math.PI / 2 + (i / 12) * Math.PI * 2 + 0.03;
      const a1 = a0 + (Math.PI * 2) / 12 - 0.06;
      const me = r.id === res.top;
      const two = r.id === res.second;
      ctx.strokeStyle = r.main;
      ctx.globalAlpha = me ? 1 : two ? 0.8 : 0.35;
      ctx.lineWidth = me ? 46 : two ? 30 : 18;
      ctx.beginPath();
      ctx.arc(cx, cy, me ? 196 : 180, a0, a1);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    const kept = CH.Keepsakes.worn();
    if (kept) {
      CH.Keepsakes.drawSeal(ctx,kept,cx,cy,105);
      ctx.font = '500 28px Figtree, sans-serif';
      ctx.fillStyle = '#fff1c7';
      ctx.fillText(kept.memory.title[L],cx,570,W-100);
    }
    ctx.font = '600 30px Unbounded, sans-serif';
    ctx.fillText(CH.t('cardTitle').toUpperCase().split('').join(String.fromCharCode(8202)), cx, 640);
    ctx.fillStyle = '#ffffff';
    ctx.font = '300 112px Unbounded, sans-serif';
    ctx.fillText(top.name.toUpperCase(), cx, 790);
    ctx.fillStyle = top.ui;
    ctx.font = '500 34px Unbounded, sans-serif';
    ctx.fillText(CH.lore(top.id, 'epithet').toUpperCase(), cx, 860);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '400 38px Figtree, sans-serif';
    ctx.fillText(CH.t('auraWith', { name: sec.name }), cx, 930);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 30px Unbounded, sans-serif';
    ctx.fillText(CH.LORE[top.id].traits[L].join('  ·  ').toUpperCase(), cx, 1040);
    /* what made it yours: the colour you named, and who walked with you */
    const d = CH.Save.data;
    const K = CH.Colours;
    const said = d.declared && K.C[d.declared] ? K.C[d.declared].name : null;
    const friends = K.COMPANIONS.filter((c) => d.joined && d.joined[c.id] && (d.trust[c.id] || 0) >= 40).map((c) => c.name);
    const and = L === 'id' ? ' dan ' : ' and ';
    ctx.fillStyle = 'rgba(255,255,255,0.74)';
    ctx.font = '400 32px Figtree, sans-serif';
    if (said) ctx.fillText(said === top.name ? CH.t('cardSame', { d: said }) : CH.t('cardSaid', { d: said, p: top.name }), cx, 1118);
    if (friends.length) ctx.fillText(CH.t('cardWith', { names: friends.length > 1 ? friends.slice(0, -1).join(', ') + and + friends[friends.length - 1] : friends[0] }), cx, 1168);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '500 26px Unbounded, sans-serif';
    ctx.fillText('CHROMATICA', cx, H - 80);
  };
  UI.aura = (res) => {
    const top = CH.realmById(res.top);
    const sec = CH.realmById(res.second);
    UI.setAccent(top.ui);
    $('au-name').textContent = top.name;
    $('au-second').textContent = CH.lore(top.id, 'epithet') + ', ' + CH.t('auraWith', { name: sec.name });
    $('au-desc').textContent = CH.lore(top.id, 'aura');
    const kept = CH.Keepsakes.worn();
    const caption = $('au-kept');
    caption.textContent = kept ? CH.t('ksCard',{item:kept.memory.title[CH.lang()]}) : '';
    caption.hidden = !kept;
    $('au-traits').textContent = CH.LORE[top.id].traits[CH.lang()].join(' · ');
    // Quote an actual choice, then one unchosen answer to that same moment.
    // Prefer an alternative tied to the secondary colour, not a 'better' answer.
    const K = CH.Colours;
    const thread = $('au-thread');
    thread.open = false;
    thread.hidden = true;
    const evidence = CH.Story.acts().map((act) => {
      const m = K.MOMENTS[act.i];
      const option = m && m.o[act.k];
      const weight = option && option.tags[res.top];
      if (!weight) return null;
      const alternatives = m.o.filter((o) => o !== option);
      alternatives.sort((a, b) => (b.tags[res.second] || 0) - (a.tags[res.second] || 0));
      const other = alternatives[0];
      if (!other) return null;
      const priority = weight + (other.tags[res.second] || 0) + (act.i >= 3 ? 1 : 0);
      return { m, option, other, priority };
    }).filter(Boolean).sort((a, b) => b.priority - a.priority)[0];
    if (evidence) {
      const lang = CH.lang();
      const { m, option, other } = evidence;
      $('au-why').textContent = m.at[lang] + ' · ' + m.q[lang] + '  “' + option.t[lang] + '”';
      $('au-try').textContent = other.t[lang];
      thread.hidden = false;
    }
    const draw = () => UI.drawAura(res);
    if (document.fonts && document.fonts.load) {
      Promise.all([document.fonts.load('300 112px Unbounded'), document.fonts.load('400 38px Figtree')]).then(draw, draw);
    } else draw();
    $('au-note').textContent = '';
    $('b-ferry').hidden = !CH.Save.data.finale;
    if (CH.Side) CH.Side.fitButtons();
    UI.show('s-aura');
    $('s-aura').scrollTop = 0;
  };
  UI.saveAura = () => {
    const cv = $('aura-card');
    const done = (url) => {
      const a = document.createElement('a');
      a.href = url;
      a.download = 'chromatica-aura.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
    };
    if (cv.toBlob) cv.toBlob((b) => done(URL.createObjectURL(b)), 'image/png');
    else done(cv.toDataURL('image/png'));
  };

  /* ---------- version history (one source: versions.json) ---------- */
  UI.versions = () => {
    const list = $('versions-list');
    const render = (data) => {
      const rel = (data && data.releases) || [];
      if (!rel.length) {
        list.textContent = CH.t('version', { v: CH.VERSION });
        return;
      }
      list.innerHTML = rel.map((r, i) => {
        const items = (r.changes || []).map((c) => '<li>' + c.replace(/</g, '&lt;') + '</li>').join('');
        const run = r.version === CH.VERSION ? ' · ' + CH.t('running') : '';
        return '<details' + (i === 0 ? ' open' : '') + '><summary><b>' + r.version + '</b><span>' + r.date + ' · ' + r.title.replace(/</g, '&lt;') + run + ' · ' + CH.t('changes', { n: (r.changes || []).length }) + '</span></summary><ul>' + items + '</ul></details>';
      }).join('');
    };
    if (window.CH_VERSIONS) render(window.CH_VERSIONS);
    else fetch('versions.json').then((r) => r.json()).then(render).catch(() => render(null));
    UI.show('s-versions');
  };

  /* ---------- keyboard and gamepad menu navigation ---------- */
  const focusables = () => {
    // The previous panel stays visible below a confirmation. Only the top panel owns focus.
    const scr = $(UI.current);
    if (!scr || !scr.classList.contains('on')) return [];
    return Array.from(scr.querySelectorAll('button, input, summary')).filter((el) => !el.hidden && !el.disabled && el.tabIndex >= 0 && el.offsetParent !== null);
  };
  UI.nav = (dir, sideways = false) => {
    // The Atlas tabs are one stop for up and down. Left and right along them turn the page at once.
    const turning = sideways && document.activeElement?.dataset.atlas;
    const els = focusables().filter((el) => turning ? el.dataset.atlas : !el.dataset.atlas || el.getAttribute('aria-pressed') === 'true');
    if (!els.length) return;
    let i = els.indexOf(document.activeElement);
    if (i < 0) i = 0;
    else i = (i + dir + els.length) % els.length;
    if (turning) els[i].click();
    els[i].focus({ preventScroll: false });
    CH.Audio.ui('move');
  };
  UI.activate = () => {
    const el = document.activeElement;
    if (el && ['BUTTON', 'SUMMARY'].includes(el.tagName) && $(UI.current)?.contains(el) && !el.disabled && el.offsetParent !== null) el.click();
  };
  UI.padMenu = (p) => {
    if (UI.current === 's-hud' || CH.Game.state === 'explore') return;
    if (p.up) UI.nav(-1);
    if (p.down) UI.nav(1);
    if (p.left || p.right) {
      {
        const el = document.activeElement;
        if (el && el.type === 'range') {
          el.value = U.clamp(+el.value + (p.left ? -10 : 10), 0, 100);
          el.dispatchEvent(new Event('input'));
        } else UI.nav(p.left ? -1 : 1, true);
      }
    }
    if (p.a && UI.current === 's-reflect' && !$('rf-answers').childElementCount) $('s-reflect').click();
    else if (p.a) UI.activate();
    if (p.b) CH.Game.back();
  };
  document.addEventListener('keydown', (e) => {
    if (CH.Game.state === 'explore' || e.defaultPrevented) return;
    if (e.repeat && (e.code === 'Escape' || e.code === 'Backspace')) return;
    if (e.target.closest?.('input.duet-entry') && e.code !== 'Escape') return;
    if (e.code === 'ArrowDown') {
      if (document.activeElement && document.activeElement.type === 'range') return;
      UI.nav(1);
      e.preventDefault();
    } else if (e.code === 'ArrowUp') {
      if (document.activeElement && document.activeElement.type === 'range') return;
      UI.nav(-1);
      e.preventDefault();
    } else if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && document.activeElement?.dataset.atlas) {
      UI.nav(e.code === 'ArrowLeft' ? -1 : 1, true);
      e.preventDefault();
    } else if (e.code === 'Escape' || e.code === 'Backspace') {
      if (e.target && e.target.tagName === 'INPUT' && e.code === 'Backspace') return;
      if (!e.repeat) CH.Game.back();
      e.preventDefault();
      e.stopPropagation();
    }
  });
})();
