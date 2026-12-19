/* Chromatica interface: screens, text in two languages, the Wheel card, HUD numbers, dialogue,
   results, settings, the Aura card, version history, and menu navigation by keys and gamepad. */
(() => {
  'use strict';
  const CH = window.CH;
  const U = CH.U;
  const $ = (id) => document.getElementById(id);
  const UI = (CH.UI = { current: null, timers: [] });

  UI.applyText = () => {
    document.documentElement.lang = CH.lang();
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
    UI.current = id;
    if (!opts.noFocus) {
      const scr = $(id);
      const first = scr && scr.querySelector('.btn:not([hidden]):not([disabled]), .seg button, input');
      if (first && !CH.flags.touch) setTimeout(() => first.focus({ preventScroll: true }), 30);
    }
  };

  UI.fade = (on) => $('fade').classList.toggle('on', on);

  let toastTimer = 0;
  UI.toast = (text) => {
    const el = $('h-toast');
    el.textContent = text;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), 1400);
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
    const cleared = CH.REALMS.filter((r) => CH.Save.realm(r.id).cleared).length;
    const next = CH.REALMS[Math.min(11, d.lastRealm || 0)];
    const hasProgress = cleared > 0 || d.tutorialSeen;
    $('b-continue').hidden = !hasProgress;
    $('continue-meta').textContent = hasProgress ? next.numeral + ' · ' + next.name : '';
    $('wheel-meta').textContent = CH.t('restoredCount', { n: cleared });
    $('b-aura').hidden = !d.aura;
  };

  /* ---------- the Wheel ---------- */
  UI.buildDots = () => {
    const wrap = $('wheel-dots');
    wrap.innerHTML = '';
    CH.REALMS.forEach((r, i) => {
      const b = document.createElement('button');
      b.setAttribute('aria-label', r.numeral + ' ' + r.name);
      b.innerHTML = '<i></i>';
      b.addEventListener('click', () => CH.Game.selectRealm(i));
      wrap.appendChild(b);
    });
  };
  UI.wheel = (i) => {
    const r = CH.REALMS[i];
    const unlocked = i < CH.Save.data.unlocked;
    const rec = CH.Save.realm(r.id);
    UI.setAccent(r.main);
    $('rc-glyph').innerHTML = CH.glyph(r.id);
    $('rc-num').textContent = CH.t('realmOf', { n: i + 1 });
    $('rc-name').textContent = r.name;
    $('rc-epithet').textContent = CH.lore(r.id, 'epithet');
    $('rc-intro').textContent = unlocked ? CH.lore(r.id, 'intro') : '';
    $('rc-key').textContent = r.keyName;
    $('rc-bpm').textContent = r.bpm + ' BPM';
    $('rc-best').textContent = rec.best ? U.score(rec.best) : '-';
    $('rc-rank').textContent = rec.rank || '-';
    $('b-play').hidden = !unlocked;
    $('rc-locked').textContent = unlocked ? '' : CH.t('lockedNote', { prev: CH.REALMS[Math.max(0, CH.Save.data.unlocked - 1)].name });
    const cleared = CH.REALMS.filter((x) => CH.Save.realm(x.id).cleared).length;
    $('wheel-count').textContent = CH.t('restoredCount', { n: cleared });
    $('wheel-dots').querySelectorAll('button').forEach((b, k) => {
      b.classList.toggle('sel', k === i);
      const dot = b.firstChild;
      const rr = CH.REALMS[k];
      const lit = CH.Save.realm(rr.id).cleared;
      dot.classList.toggle('lit', lit);
      dot.style.background = lit ? rr.main : k < CH.Save.data.unlocked ? 'transparent' : 'transparent';
      dot.style.borderColor = lit ? rr.main : k < CH.Save.data.unlocked ? rr.main : '';
    });
  };

  /* ---------- HUD ---------- */
  let lastHud = {};
  UI.hudRealm = (realm) => {
    $('h-glyph').innerHTML = CH.glyph(realm.id);
    $('h-realm').textContent = realm.numeral + ' · ' + realm.name;
    $('h-boss').hidden = true;
    lastHud = {};
  };
  UI.hud = (s) => {
    const set = (k, v, fn) => {
      if (lastHud[k] !== v) {
        lastHud[k] = v;
        fn(v);
      }
    };
    set('score', U.score(s.score), (v) => ($('h-score').textContent = v));
    set('chain', s.chain > 1 ? CH.t('chain', { n: s.chain }) : '', (v) => ($('h-chain').textContent = v));
    set('progress', Math.round(s.progress * 200), (v) => ($('h-progress').style.width = v / 2 + '%'));
    set('layers', s.layers, (v) => {
      $('h-layers').innerHTML = Array.from({ length: 5 }, (_, i) => '<i class="' + (i < v ? 'on' : '') + '"></i>').join('');
    });
    set('octs', s.octs, (v) => {
      $('h-shards').innerHTML = Array.from({ length: 4 }, (_, i) => '<i class="' + (i < v ? 'on' : '') + '"></i>').join('');
    });
    set('od', s.od, (v) => {
      $('h-od').innerHTML = Array.from({ length: 3 }, (_, i) => '<i class="' + (i < v ? 'on' : '') + '"></i>').join('');
    });
    const hintKey = { mouse: 'odMouse', touch: 'odTouch', pad: 'odPad', keys: 'odKeys' }[CH.Player.device] || 'odMouse';
    set('odhint', s.od > 0 ? CH.t(hintKey) : '', (v) => ($('h-od-hint').textContent = v));
    set('boss', s.boss ? 1 : 0, (v) => ($('h-boss').hidden = !v));
    if (s.boss) {
      set('bossName', s.bossName, (v) => ($('h-boss-name').textContent = v));
      set('bossHp', Math.round(s.bossHp * 100), (v) => ($('h-boss-hp').style.width = v + '%'));
    }
  };

  /* ---------- intro card ---------- */
  UI.intro = (realm) => {
    $('ic-glyph').innerHTML = CH.glyph(realm.id);
    $('ic-num').textContent = CH.t('realmOf', { n: realm.index + 1 });
    $('ic-name').textContent = realm.name;
    $('ic-epithet').textContent = CH.lore(realm.id, 'epithet');
    $('ic-line').textContent = CH.lore(realm.id, 'intro');
    const card = $('s-intro').querySelector('.intro-card');
    card.style.animation = 'none';
    void card.offsetWidth;
    card.style.animation = '';
    $('s-intro').classList.add('on');
    clearTimeout(UI.introTimer);
    UI.introTimer = setTimeout(() => $('s-intro').classList.remove('on'), 3300);
  };

  /* ---------- reflection ---------- */
  UI.reflect = (realm, onAnswer) => {
    UI.show('s-reflect', { noFocus: true });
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

  /* ---------- results ---------- */
  UI.results = (st, isBest, onNext, onRetry) => {
    UI.show('s-results');
    $('rs-kicker').textContent = CH.t('realmRestored');
    $('rs-title').textContent = st.realm.numeral + ' · ' + st.realm.name;
    $('rs-rank').textContent = st.rank;
    const mm = Math.floor(st.time / 60);
    const ss = String(Math.floor(st.time % 60)).padStart(2, '0');
    const rows = [
      ['score', U.score(st.score)],
      ['shotDown', Math.round(st.ratio * 100) + '%'],
      ['octaves', String(st.octaves)],
      ['maxChain', 'x' + st.maxChain],
      ['hitsTaken', String(st.hits)],
      ['time', mm + ':' + ss],
    ];
    $('rs-stats').innerHTML = rows.map(([k, v]) => '<dt>' + CH.t(k) + '</dt><dd>' + v + '</dd>').join('');
    $('rs-best').hidden = !isBest;
    $('b-rs-next').onclick = () => {
      CH.Audio.ui('select');
      onNext();
    };
    $('b-rs-retry').onclick = () => {
      CH.Audio.ui('select');
      onRetry();
    };
  };

  /* ---------- settings ---------- */
  const SEGS = {
    lang: [['en', () => 'English'], ['id', () => 'Bahasa Indonesia']],
    quality: [['auto', () => CH.t('qAuto')], ['high', () => CH.t('qHigh')], ['balanced', () => CH.t('qBalanced')], ['battery', () => CH.t('qBattery')]],
    difficulty: [['calm', () => CH.t('dCalm')], ['vivid', () => CH.t('dVivid')], ['prismatic', () => CH.t('dPrismatic')]],
    bool: [[true, () => CH.t('on')], [false, () => CH.t('off')]],
  };
  const ROWS = [
    { key: 'music', label: 'music', type: 'range' },
    { key: 'sfx', label: 'sfx', type: 'range' },
    { key: 'lang', label: 'language', type: 'lang' },
    { key: 'difficulty', label: 'difficulty', type: 'difficulty', sub: 'difficultySub' },
    { key: 'quality', label: 'quality', type: 'quality', sub: 'qualitySub' },
    { key: 'assist', label: 'assist', type: 'bool', sub: 'assistSub' },
    { key: 'autoFire', label: 'autoFire', type: 'bool', sub: 'autoFireSub' },
    { key: 'reduceMotion', label: 'reduceMotion', type: 'bool', sub: 'reduceMotionSub' },
    { key: 'reduceFlash', label: 'reduceFlash', type: 'bool', sub: 'reduceFlashSub' },
    { key: 'glyphs', label: 'glyphs', type: 'bool', sub: 'glyphsSub' },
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
    ctx.fillStyle = top.main;
    ctx.font = '500 34px Unbounded, sans-serif';
    ctx.fillText(CH.lore(top.id, 'epithet').toUpperCase(), cx, 860);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '400 38px Figtree, sans-serif';
    ctx.fillText(CH.t('auraWith', { name: sec.name }), cx, 930);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 30px Unbounded, sans-serif';
    ctx.fillText(CH.LORE[top.id].traits[L].join('  ·  ').toUpperCase(), cx, 1040);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '500 26px Unbounded, sans-serif';
    ctx.fillText('CHROMATICA', cx, H - 80);
  };
  UI.aura = (res) => {
    const top = CH.realmById(res.top);
    const sec = CH.realmById(res.second);
    UI.setAccent(top.main);
    $('au-name').textContent = top.name;
    $('au-second').textContent = CH.lore(top.id, 'epithet') + ', ' + CH.t('auraWith', { name: sec.name });
    $('au-desc').textContent = CH.lore(top.id, 'aura');
    $('au-traits').textContent = CH.LORE[top.id].traits[CH.lang()].join(' · ');
    const draw = () => UI.drawAura(res);
    if (document.fonts && document.fonts.load) {
      Promise.all([document.fonts.load('300 112px Unbounded'), document.fonts.load('400 38px Figtree')]).then(draw, draw);
    } else draw();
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
    const scr = document.querySelector('#ui .screen.on:not(.hud):not(.card-screen)');
    if (!scr) return [];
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
    if (el && el.tagName === 'BUTTON') el.click();
  };
  UI.padMenu = (p) => {
    if (UI.current === 's-hud' || CH.Game.state === 'play') return;
    if (p.up) UI.nav(-1);
    if (p.down) UI.nav(1);
    if (p.left || p.right) {
      if (UI.current === 's-wheel') CH.Game.selectRealm(CH.Game.sel + (p.left ? -1 : 1));
      else {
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
    if (CH.Game.state === 'play') return;
    if (e.code === 'ArrowDown') {
      if (document.activeElement && document.activeElement.type === 'range') return;
      UI.nav(1);
      e.preventDefault();
    } else if (e.code === 'ArrowUp') {
      if (document.activeElement && document.activeElement.type === 'range') return;
      UI.nav(-1);
      e.preventDefault();
    } else if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && UI.current === 's-wheel') {
      CH.Game.selectRealm(CH.Game.sel + (e.code === 'ArrowLeft' ? -1 : 1));
      e.preventDefault();
    } else if (e.code === 'Escape' || e.code === 'Backspace') {
      if (e.target && e.target.tagName === 'INPUT' && e.code === 'Backspace') return;
      CH.Game.back();
      e.preventDefault();
    }
  });
})();
