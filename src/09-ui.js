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
    document.querySelectorAll('#ui .screen').forEach((s) => {
      const keep = !!(opts.keep && opts.keep.includes(s.id));
      s.classList.toggle('on', s.id === id || keep);
    });
    if (UI.current === 's-title' && id !== 's-title') CH.Nightjar.closeTitle();
    UI.current = id;
    if (!opts.noFocus) {
      const scr = $(id);
      const first = scr && scr.querySelector('.btn:not([hidden]):not([disabled]), .seg button, input');
      if (first && !CH.flags.touch) setTimeout(() => first.focus({ preventScroll: true }), 30);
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
    set('region', s.region, (v) => {
      const r = CH.realmById(v);
      $('h-glyph').innerHTML = r ? CH.glyph(r.id) : '';
      $('h-region').textContent = r ? r.numeral + ' · ' + r.name : CH.t('prismName');
      UI.setAccent(r ? r.ui : '#e9e6ff');
    });
    set('motes', s.region + ':' + s.motes, () => {
      $('h-motes').innerHTML = s.region ? Array.from({ length: 5 }, (_, i) => '<i class="' + (i < s.motes ? 'on' : '') + '"></i>').join('') : '';
    });
    set('awake', s.awake, (v) => ($('h-restored').textContent = CH.t('awakeCount', { n: v })));
    set('prompt', s.prompt ? s.prompt.text : '', (v) => {
      const el = $('h-prompt');
      el.hidden = !v;
      if (v) {
        const k = CH.Player.device === 'pad' ? CH.t('padInteract') : CH.Player.device === 'touch' ? '' : CH.t('keyInteract');
        el.innerHTML = (s.prompt.action && k ? '<kbd>' + k + '</kbd>' : '') + '<span></span>';
        el.querySelector('span').textContent = v;
      }
    });
    set('touch', CH.Player.device === 'touch', (v) => ($('h-touch').hidden = !v));
    UI.compass(s.yaw, s.marks);
  };
  /* compass: the 12 regions as letters of the Wheel, plus markers */
  UI.compass = (yaw, marks) => {
    const strip = $('h-strip');
    const w = strip.clientWidth || 300;
    const span = Math.PI * 0.9;
    let html = '';
    const put = (ang, inner, cls, color) => {
      let d = Math.atan2(Math.sin(ang - yaw), Math.cos(ang - yaw));
      if (Math.abs(d) > span / 2) return;
      const x = w / 2 - (d / span) * w;
      html += cls === 'mark' ? '<span style="left:' + x.toFixed(1) + 'px;color:' + color + '">' + inner + '</span>' : '<b class="' + cls + '" style="left:' + x.toFixed(1) + 'px;background:' + color + ';color:' + color + '"></b>';
    };
    (marks || []).forEach((m) => put(m.angle, m.label || '', m.cls, m.color));
    if (strip.dataset.marks !== html) {
      strip.dataset.marks = html;
      strip.innerHTML = html;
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
      /* found motes as small dots by the shrine */
      const n = CH.Save.moteCount(r.id);
      for (let m = 0; m < 5; m++) {
        ctx.fillStyle = m < n ? r.ui : 'rgba(255,255,255,0.25)';
        ctx.beginPath();
        ctx.arc(sx + (m - 2) * 11, sy + 18, 3.2, 0, Math.PI * 2);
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
    $('mp-line').textContent = CH.t('mapLine');
    $('mp-list').innerHTML = CH.REALMS.map((r) => '<li><i style="background:' + (CH.Save.data.restored[r.id] ? r.main : 'transparent') + ';border:1.5px solid ' + r.ui + '"></i><b>' + r.name + '</b> ' + CH.Save.moteCount(r.id) + '/5</li>').join('');
    UI.show('s-map');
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
  UI.reflect = (realm, onAnswer) => {
    UI.show('s-reflect', { noFocus: true });
    $('rf-note').textContent = CH.t('reflectNote');
    $('rf-question').classList.remove('status');
    $('rf-glyph').innerHTML = CH.glyph(realm.id);
    $('rf-name').textContent = realm.name + ' · ' + CH.lore(realm.id, 'epithet');
    const speech = CH.lore(realm.id, 'speech');
    const el = $('rf-speech');
    const q = $('rf-question');
    const ans = $('rf-answers');
    el.textContent = '';
    q.classList.remove('on');
    q.textContent = CH.lore(realm.id, 'question');
    ans.innerHTML = '';
    const words = speech.split(' ');
    let i = 0;
    const showAnswers = () => {
      clearInterval(UI.typeTimer);
      el.textContent = speech;
      q.classList.add('on');
      if (ans.childElementCount) return;
      CH.LORE[realm.id].answers.forEach((a, k) => {
        const b = document.createElement('button');
        b.className = 'btn';
        b.innerHTML = '<b>' + String.fromCharCode(65 + k) + '</b><span></span>';
        b.querySelector('span').textContent = a[0][CH.lang()];
        b.addEventListener('click', () => {
          CH.Audio.ui('select');
          onAnswer(k);
        });
        ans.appendChild(b);
      });
      if (!CH.flags.touch) setTimeout(() => ans.firstChild && ans.firstChild.focus(), 30);
    };
    clearInterval(UI.typeTimer);
    UI.typeTimer = setInterval(() => {
      if (i >= words.length) {
        clearInterval(UI.typeTimer);
        setTimeout(showAnswers, 500);
        return;
      }
      el.textContent += (i ? ' ' : '') + words[i++];
      CH.Audio.word();
    }, CH.flags.speed > 1 ? 10 : 90);
    $('s-reflect').onclick = (e) => {
      if (!e.target.closest('button')) showAnswers();
    };
  };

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
    $('au-traits').textContent = CH.LORE[top.id].traits[CH.lang()].join(' · ');
    const draw = () => UI.drawAura(res);
    if (document.fonts && document.fonts.load) {
      Promise.all([document.fonts.load('300 112px Unbounded'), document.fonts.load('400 38px Figtree')]).then(draw, draw);
    } else draw();
    $('au-note').textContent = '';
    $('b-ferry').hidden = !CH.Save.data.finale;
    if (CH.Side) CH.Side.fitButtons();
    UI.show('s-aura');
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
    return Array.from(scr.querySelectorAll('button, input')).filter((el) => !el.hidden && !el.disabled && el.offsetParent !== null);
  };
  UI.nav = (dir) => {
    const els = focusables();
    if (!els.length) return;
    let i = els.indexOf(document.activeElement);
    if (i < 0) i = 0;
    else i = (i + dir + els.length) % els.length;
    els[i].focus({ preventScroll: false });
    CH.Audio.ui('move');
  };
  UI.activate = () => {
    const el = document.activeElement;
    if (el && el.tagName === 'BUTTON' && $(UI.current)?.contains(el) && !el.disabled && el.offsetParent !== null) el.click();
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
        } else UI.nav(p.left ? -1 : 1);
      }
    }
    if (p.a) UI.activate();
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
    } else if (e.code === 'Escape' || e.code === 'Backspace') {
      if (e.target && e.target.tagName === 'INPUT' && e.code === 'Backspace') return;
      CH.Game.back();
      e.preventDefault();
    }
  });
})();
