/* Chromatica story (M1 in docs/GDD-MVP.md): the prologue at the Prism, the 18 story moments on the roads of
   Emberfall, Cerulean Spires and Rose Hearth, trust with Cinder, Kestrel and Briar, and the Mirror (your reading). */
(() => {
  'use strict';
  const CH = window.CH;
  const U = CH.U;
  const K = CH.Colours;
  const $ = (id) => document.getElementById(id);
  const tx = (o) => (o && o[CH.lang()] !== undefined ? o[CH.lang()] : o);
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const STORY_REGIONS = ['ember', 'cerulean', 'rose'];

  const Story = (CH.Story = { stones: [], STORY_REGIONS });
  Story.isStory = (id) => STORY_REGIONS.includes(id);
  Story.acts = () => CH.Save.data.acts || [];
  Story.done = (i) => Story.acts().some((a) => a.i === i);
  Story.next = (ch) => K.CHAPTERS[ch].find((i) => !Story.done(i));
  Story.chapterDone = (ch) => Story.next(ch) === undefined;
  /* a story spirit stirs when its road is walked and the road's hidden thing is found and solved */
  Story.ready = (ch) => Story.chapterDone(ch) && (!CH.Quest || CH.Quest.solved(ch));
  Story.reading = () => K.reading(Story.acts(), CH.Save.data.declared, { lens: CH.Save.data.lensTime, small: CH.Quest ? CH.Quest.smallActs() : CH.Save.data.small });

  /* ---------- standing stones along each story road ---------- */
  Story.build = (group) => {
    const M = CH.Mat;
    STORY_REGIONS.forEach((ch) => {
      const realm = CH.realmById(ch);
      K.CHAPTERS[ch].forEach((mi, n) => {
        const r = 150 + n * 30;
        const side = n % 2 ? 1 : -1;
        const a = realm.angle + side * Math.atan(4 / r);
        const x = Math.sin(a) * r;
        const z = Math.cos(a) * r;
        const y = CH.World.height(x, z);
        const mesh = new THREE.Mesh(M.bary(new THREE.OctahedronGeometry(1, 0)), M.edge({ color: realm.glow, glow: 2.2, fres: 1, fill: '#0a0a12' }));
        mesh.scale.set(0.9, 2.6, 0.9);
        mesh.position.set(x, y + 2.8, z);
        const ring = new THREE.Mesh(M.bary(new THREE.TorusGeometry(2.2, 0.05, 4, 40)), M.edge({ color: realm.glow, glow: 2 }));
        ring.rotation.x = Math.PI / 2;
        ring.position.set(x, y + 0.2, z);
        group.add(mesh, ring);
        Story.stones.push({ mi, ch, n, x, y, z, mesh, ring, realm });
      });
    });
  };
  Story.update = (dt, pos) => {
    const t = CH.G.uTime.value;
    let near = null;
    const next = STORY_REGIONS.map(Story.next);
    Story.stones.forEach((s) => {
      const done = Story.done(s.mi);
      const active = !done && next[STORY_REGIONS.indexOf(s.ch)] === s.mi;
      const u = s.mesh.material.uniforms;
      u.uGlow.value = done ? 0.9 : active ? 2.4 + Math.sin(t * 3) * 0.6 : 0.5;
      u.uFres.value = active ? 1.4 : 0.5;
      s.mesh.rotation.y += dt * (active ? 1.2 : 0.2);
      s.ring.visible = active;
      s.ring.scale.setScalar(1 + (active ? Math.sin(t * 2) * 0.08 : 0));
      if (active && Math.hypot(s.x - pos.x, s.z - pos.z) < 6) near = s;
    });
    return near;
  };

  /* ---------- dialogue panel for story moments ---------- */
  function shuffled(n, seed) {
    const a = Array.from({ length: n }, (_, i) => i);
    let s = seed * 9301 + 49297;
    for (let i = n - 1; i > 0; i--) {
      s = (s * 9301 + 49297) % 233280;
      const j = Math.floor((s / 233280) * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  /* one panel for every voice: speaker, words typed in, then choices */
  CH.UI.panel = (o) => {
    // Each panel owns its reveal. A reveal still pending from the panel before (typing ends
    // 350 ms before its choices appear) must not stop this one typing or bring back old choices.
    const token = (CH.UI.panelToken || 0) + 1;
    CH.UI.panelToken = token;
    clearTimeout(CH.UI.choiceTimer);
    CH.UI.show('s-reflect', { noFocus: true });
    $('rf-glyph').innerHTML = o.glyph ? CH.glyph(o.glyph) : '';
    $('rf-name').textContent = o.speaker;
    const el = $('rf-speech');
    const q = $('rf-question');
    const ans = $('rf-answers');
    el.textContent = '';
    const screen = $('s-reflect');
    screen.classList.toggle('field-view', !!o.fieldTitle);
    const title=$('rf-object');
    title.hidden=!o.fieldTitle;
    title.textContent=o.fieldTitle || '';
    const box = screen.querySelector('.dialog');
    box.scrollTop = 0;
    $('rf-reader').textContent = o.text;
    screen.focus({ preventScroll: true });
    let active = true;
    let ready = false;
    let readyAt = 0;
    let hold;
    CH.UI.cancelSpeech = () => {
      active = false;
      clearInterval(CH.UI.typeTimer);
      clearTimeout(hold);
      screen.onclick = null;
    };
    $('rf-note').textContent = o.note || CH.t('reflectNote');
    if (o.status) q.innerHTML = o.status;
    else q.textContent = o.question || '';
    q.classList.toggle('status', !!o.status);
    q.classList.remove('on');
    ans.innerHTML = '';
    ans.className = 'answers' + (o.grid ? ' grid' : '');
    const words = o.text.split(' ');
    let i = 0;
    const showChoices = () => {
      if (CH.UI.panelToken !== token || !active || ready) return;
      ready = true;
      readyAt = performance.now();
      clearTimeout(hold);
      clearInterval(CH.UI.typeTimer);
      el.textContent = o.text;
      q.classList.add('on');
      if (ans.childElementCount) return;
      const numbered = !o.grid && !CH.flags.touch && o.choices.length <= 9;
      o.choices.forEach((c, n) => {
        const b = document.createElement('button');
        b.className = 'btn' + (c.cls ? ' ' + c.cls : '');
        b.innerHTML = (numbered ? '<b class="key">' + (n + 1) + '</b>' : '') + (c.dot ? '<i class="dot" style="background:' + c.dot + '"></i>' : '') + '<span></span>';
        b.querySelector('span').textContent = c.text;
        const key = c.value && typeof c.value === 'object' ? c.value.key : c.value;
        if (key !== undefined && key !== null) b.dataset.v = String(key);
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          if (!active) return;
          CH.UI.cancelSpeech();
          CH.Audio.ui('select');
          o.onChoose(c.value);
        });
        ans.appendChild(b);
      });
      if (!CH.flags.touch && ans.firstChild) ans.firstChild.focus({ preventScroll: true });
    };
    clearInterval(CH.UI.typeTimer);
    // With one way on, a press beside the words or a walk key takes it too: people read "look across
    // the square" and set off. Not in the first moment, so a second tap can't skip what is written.
    CH.UI.onward = () => {
      if (active && ready && o.choices.length === 1 && performance.now() - readyAt > 900) ans.firstChild.click();
    };
    screen.onclick = (e) => {
      if (e.target.closest('button')) return;
      if (!ready) showChoices();
      else if (!box.contains(e.target)) CH.UI.onward();
    };
    const speed = CH.Save.settings.textSpeed === undefined ? 1 : CH.Save.settings.textSpeed;
    if (o.instant || speed === 0) {
      showChoices();
      return;
    }
    CH.UI.typeTimer = setInterval(() => {
      if (i >= words.length) {
        clearInterval(CH.UI.typeTimer);
        hold = CH.UI.choiceTimer = setTimeout(showChoices, 350);
        return;
      }
      el.textContent += (i ? ' ' : '') + words[i++];
      CH.Audio.word();
    }, CH.flags.speed > 1 ? 10 : 70 / speed);
  };

  /* number keys choose an answer in any dialogue: 1 is the first */
  window.addEventListener('keydown', (e) => {
    if (CH.UI.current !== 's-reflect' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^Key[WASD]$/.test(e.code)) return CH.UI.onward();
    const n = Number(e.key);
    const ans = $('rf-answers');
    const digit = n >= 1 && n <= 9;
    const skip = e.key === 'Enter' || e.code === 'Space';
    if (!digit && !(skip && !ans.childElementCount)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!ans.childElementCount) $('s-reflect').click();
    else if (digit && ans.children[n - 1]) ans.children[n - 1].click();
  });

  /* play one moment: record the act and any trust, then continue */
  Story.play = (mi, onDone) => {
    const m = K.MOMENTS[mi];
    const ch = Object.keys(K.CHAPTERS).find((k) => K.CHAPTERS[k].includes(mi));
    const list = K.CHAPTERS[ch];
    const realm = CH.realmById(ch);
    const place = tx(m.at);
    const order = shuffled(m.o.length, mi + 3);
    const seen = CH.Side ? CH.Side.lensLine(mi) : null;
    const open = (status) => CH.UI.panel({
      glyph: realm ? realm.id : null,
      speaker: CH.t('momentOf', { place, n: list.indexOf(mi) + 1, m: list.length }),
      text: tx(m.q),
      status,
      instant: !!status,
      choices: order.map((k) => ({ text: tx(m.o[k].t), value: k }))
        .concat(seen && !status ? [{ text: CH.t('lookThrough', { lens: seen.name }), value: 'lens', dot: seen.hex, cls: 'lens-choice' }] : []),
      onChoose: (k) => {
        if (k === 'lens') {
          CH.Side.sawLine(mi);
          open(CH.Side.lensHtml(seen.lens, seen.text));
          return;
        }
        const d = CH.Save.data;
        d.acts = d.acts.filter((a) => a.i !== mi).concat([{ i: mi, k, at: Math.round(d.seconds) }]);
        const tr = K.TRUST[mi] && K.TRUST[mi][k];
        if (tr) Object.keys(tr).forEach((c) => (d.trust[c] = U.clamp((d.trust[c] || 0) + tr[c], 0, 100)));
        CH.Save.save();
        onDone(k);
      },
    });
    open(null);
  };

  /* the prologue: the Light asks who you think you are, then three moments */
  Story.prologue = (onDone) => {
    const last = CH.Save.data.lastAura;
    const declare = () =>
      CH.UI.panel({
        speaker: CH.t('lightSpeaks'),
        text: CH.t('declareQ'),
        question: CH.t('declareNote') + (last && K.C[last.top] ? ' ' + CH.t('lastTime', { c: K.C[last.top].name }) : ''),
        grid: true,
        choices: K.COLOURS.map((c) => ({ text: c.name, value: c.id, dot: c.hex })).concat([{ text: CH.t('unsure'), value: null }]),
        onChoose: (v) => {
          CH.Save.data.declared = v;
          CH.Save.data.declaredOnce = true;
          CH.Save.save();
          step(0);
        },
      });
    const step = (n) => {
      const list = K.CHAPTERS.prism;
      // A power loss can leave the final answer saved before the completion flag.
      if (n < 0 || n >= list.length) {
        CH.Save.data.prologue = true;
        CH.Save.save();
        onDone();
        return;
      }
      Story.play(list[n], () => step(n + 1));
    };
    if (!CH.Save.data.declaredOnce && CH.Save.data.declared === null && !Story.acts().length) declare();
    else step(K.CHAPTERS.prism.findIndex((i) => !Story.done(i)));
  };

  /* a spirit of a story region speaks once, then wakes */
  Story.spiritSpeaks = (realm, onDone) => {
    CH.UI.panel({
      glyph: realm.id,
      speaker: realm.name + ' · ' + CH.lore(realm.id, 'epithet'),
      text: CH.lore(realm.id, 'speech'),
      choices: [{ text: CH.t('spiritThanks'), value: 0 }],
      onChoose: () => onDone(),
    });
  };

  /* ---------- the Mirror ---------- */
  function wheel(canvas, comp) {
    const ctx = canvas.getContext('2d');
    const W = (canvas.width = 720);
    canvas.height = 720;
    const c = W / 2;
    const max = Math.max(...K.IDS.map((k) => comp[k]));
    const ring = ['ember', 'ray', 'citrine', 'jade', 'teal', 'cerulean', 'stone', 'indigo', 'dusk', 'violet', 'bloom', 'rose'];
    ctx.clearRect(0, 0, W, W);
    ring.forEach((id, i) => {
      const a0 = -Math.PI / 2 + (i / 12) * Math.PI * 2 + 0.02;
      const a1 = a0 + (Math.PI * 2) / 12 - 0.04;
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.arc(c, c, 70 + (comp[id] / max) * 250, a0, a1);
      ctx.closePath();
      ctx.fillStyle = K.C[id].hex;
      ctx.fill();
      const am = (a0 + a1) / 2;
      ctx.fillStyle = '#f3f0ea';
      ctx.font = '600 22px Figtree, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(K.C[id].name, c + Math.cos(am) * 316, c + Math.sin(am) * 316 + 8);
    });
    ctx.beginPath();
    ctx.arc(c, c, 60, 0, Math.PI * 2);
    ctx.fillStyle = '#07070c';
    ctx.fill();
  }
  /* how your strongest colour moved: after the prologue, then after each road, in the order you walked them */
  function journeyHtml(acts) {
    const sorted = acts.slice().sort((a, b) => (a.at || 0) - (b.at || 0));
    const marks = [];
    const prologueDone = K.CHAPTERS.prism.every((mi) => sorted.some((a) => a.i === mi));
    if (prologueDone) marks.push({ name: CH.t('prologueName'), upto: Math.max(...K.CHAPTERS.prism.map((mi) => sorted.findIndex((a) => a.i === mi))) });
    STORY_REGIONS.forEach((ch) => {
      const idx = K.CHAPTERS[ch].map((mi) => sorted.findIndex((a) => a.i === mi));
      if (idx.every((x) => x >= 0)) marks.push({ name: tx(K.MOMENTS[K.CHAPTERS[ch][0]].at), upto: Math.max(...idx) });
    });
    if (marks.length < 2) return '';
    marks.sort((a, b) => a.upto - b.upto);
    const steps = marks.map((m) => {
      const c = K.reading(sorted.slice(0, m.upto + 1)).primary;
      return '<span class="step"><i class="dot" style="background:' + K.C[c].hex + '"></i><b>' + esc(m.name) + '</b> ' + K.C[c].name + '</span>';
    });
    return '<p class="kicker">' + CH.t('journeyKicker') + '</p><p class="journey">' + steps.join('<span class="arrow"> → </span>') + '</p>';
  }
  CH.UI.mirror = () => {
    const box = $('mirror-body');
    const acts = Story.acts().filter((a) => K.CHAPTERS.prism.includes(a.i) || STORY_REGIONS.some((r) => K.CHAPTERS[r].includes(a.i)));
    const d = CH.Save.data;
    const bonds = K.COMPANIONS.map((cp) => '<div class="bond"><b>' + cp.name + '</b><span class="dim"> · ' + esc(tx(cp.from)) + '</span><div class="meter"><span>' + CH.t('trust') + '</span><i><b style="width:' + (d.trust[cp.id] || 0) + '%"></b></i><em>' + (d.trust[cp.id] || 0) + '</em></div></div>').join('');
    if (acts.length < 3) {
      box.innerHTML = '<p class="note">' + esc(CH.t('forming')) + '</p><p class="kicker">' + CH.t('bonds') + '</p>' + bonds;
      CH.UI.setAccent('#e9e6ff');
    } else {
      const R = K.reading(acts, d.declared, { lens: d.lensTime, small: CH.Quest ? CH.Quest.smallActs() : d.small });
      const P = K.C[R.primary];
      const S2 = K.C[R.secondary];
      CH.UI.setAccent(CH.realmById(R.primary).ui);
      const dec = d.declared ? K.C[d.declared].name : null;
      const self = !dec ? CH.t('none') : dec === P.name ? CH.t('same', { d: dec }) : CH.t('diff', { d: dec, p: P.name });
      const ev = R.evidence.map((e) => '<li>' + esc(tx(K.MOMENTS[e.i].o[e.k].t)) + '</li>').join('');
      const leans = R.leans.map((l) => (Math.abs(l.d) < 0.06 ? CH.t('balanced', { a: tx(l.la), b: tx(l.lb) }) : CH.t('leanLine', { a: tx(l.la), b: tx(l.lb), side: tx(l.d > 0 ? l.la : l.lb) }))).map((s) => '<li>' + esc(s) + '</li>').join('');
      const comps = R.comps.map((cp) => '<div class="bond"><b>' + cp.name + '</b><span class="dim"> · ' + esc(tx(cp.about)) + '</span>' +
        '<div class="meter"><span>' + CH.t('trust') + '</span><i><b style="width:' + (d.trust[cp.id] || 0) + '%"></b></i><em>' + (d.trust[cp.id] || 0) + '</em></div>' +
        '<div class="meter"><span>' + CH.t('ease') + '</span><i><b style="width:' + cp.ease + '%"></b></i><em>' + cp.ease + '</em></div>' +
        '<div class="meter"><span>' + CH.t('growth') + '</span><i><b style="width:' + cp.growth + '%"></b></i><em>' + cp.growth + '</em></div></div>').join('');
      box.innerHTML = '<p class="kicker">' + CH.t('shown') + '</p><p class="mirror-name" style="color:' + CH.realmById(R.primary).ui + '">' + P.name + '</p><p>' + esc(CH.t('thread', { name: S2.name })) + '</p>' +
        '<p class="mirror-line">' + esc(tx(P.line)) + '</p>' +
        '<canvas id="mirror-wheel" aria-label="' + CH.t('composition') + '"></canvas>' +
        '<p class="dim center">' + R.order.slice(0, 4).map((c) => K.C[c].name + ' ' + Math.round(R.aff[c] * 100)).join(' · ') + '<br>' + esc(CH.t('scoreNote')) + '</p>' +
        '<p class="kicker">' + CH.t('because') + '</p><ul>' + ev + '</ul>' +
        '<p class="kicker">' + CH.t('gifts') + '</p><p>' + P.name + ': ' + esc(tx(P.gift)) + '<br>' + S2.name + ': ' + esc(tx(S2.gift)) + '</p>' +
        '<p class="kicker">' + CH.t('shadows') + '</p><p>' + esc(tx(P.shadow)) + '</p>' +
        '<p class="kicker">' + CH.t('blind') + '</p><p>' + R.blind.map((c) => K.C[c].name).join(', ') + '</p>' +
        '<p class="kicker">' + CH.t('lean') + '</p><ul>' + leans + '</ul>' +
        '<p class="kicker">' + CH.t('mirrorSelf') + '</p><p>' + esc(self) + '</p>' + journeyHtml(acts) + (CH.Quest ? CH.Quest.mirrorHtml() + CH.Quest.helpedHtml() : '') +
        '<p class="kicker">' + CH.t('bonds') + '</p><p class="dim">' + esc(CH.t('compNote')) + '</p>' + comps;
      wheel($('mirror-wheel'), R.comp);
      box.dataset.primary = R.primary;
    }
    box.insertAdjacentHTML('beforeend', '<p class="dim">' + esc(CH.t('disclaimer')) + '</p>');
    CH.UI.show('s-mirror');
    box.scrollTop = 0;
  };
})();
