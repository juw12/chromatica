/* Chromatica: The Last Ferry. Play on its own or pass the original journey as a read-only source of memories. */
(() => {
  'use strict';
  const routes = CH.FerryStories;
  const art = CH.FerryArt;
  const icons = {
    bara: '<path d="M12 2c3 6-1 7 4 10l2-4c5 8 1 14-6 14S1 14 9 8l-1 6c4-3 2-7 4-12Z"/><path d="M9 19l3-5 3 5"/>',
    tirta: '<path d="M2 9l10-6 10 6M2 13q3-3 6 0t6 0 8 0M2 18q3-3 6 0t6 0 8 0"/>',
    kasih: '<path d="M12 21C8 17 1 13 2 7c1-6 9-4 10 0 2-4 9-6 10 0 1 6-6 10-10 14Z"/><path d="M12 21V10M8 12l4 4 4-4"/>',
    sound: '<path d="M2 9h5l5-5v16l-5-5H2ZM16 8q4 4 0 8M19 5q7 7 0 14"/>',
    mute: '<path d="M2 9h5l5-5v16l-5-5H2ZM16 9l6 6m0-6-6 6"/>',
    close: '<path d="M5 5l14 14M5 19 19 5"/>',
    back: '<path d="M11 5l-7 7 7 7M4 12h16"/>',
    next: '<path d="M13 5l7 7-7 7M20 12H4"/>',
    tick: '<path d="M4 12l5 5L20 6"/>',
    wheel: '<circle cx="12" cy="12" r="8"/><path d="M12 1v22M1 12h22M4 4l16 16M4 20 20 4"/><circle cx="12" cy="12" r="3" fill="#081126"/>',
  };
  function symbol(id, className = '') {
    const holder = document.createElement('span');
    holder.innerHTML = `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">${icons[id]}</svg>`;
    return holder.firstChild;
  }
  function element(parent, tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text) el.textContent = text;
    parent.appendChild(el);
    return el;
  }
  function chimes(level) {
    let ctx;
    return {
      ring(notes) {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtor || !level) return;
        try {
          if (!ctx || ctx.state === 'closed') ctx = new AudioCtor();
          if (ctx.state === 'suspended') ctx.resume().catch(() => {});
          notes.forEach((freq, i) => {
            const start = ctx.currentTime + 0.18 * i;
            const env = ctx.createGain();
            const o = ctx.createOscillator();
            o.type = 'sine';
            o.frequency.value = freq;
            env.gain.setValueAtTime(0, start);
            env.gain.linearRampToValueAtTime(level * 0.115, start + 0.02);
            env.gain.exponentialRampToValueAtTime(0.0001, start + 1.6);
            o.connect(env).connect(ctx.destination);
            o.start(start);
            o.stop(start + 1.7);
          });
        } catch {
          // The gestures and light never depend on audio permission.
        }
      },
      stop() {
        if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {});
        ctx = null;
      },
    };
  }

  function card(canvas, state, lang) {
    const { route, ending } = state;
    const end = route.endings[ending];
    const c = canvas.getContext('2d');
    canvas.width = 1080;
    canvas.height = 1350;
    c.fillStyle = '#071126';
    c.fillRect(0, 0, 1080, 1350);
    art.lake(c, 1080, 846, state);
    c.save();
    c.translate(398, 441);
    art.skiff(c, 358, 316, state);
    c.restore();
    c.textAlign = 'center';
    c.fillStyle = '#fdf4da';
    c.font = '500 27px Unbounded, sans-serif';
    c.fillText('C H R O M A T I C A', 540, 83);
    c.fillStyle = route.colour;
    c.fillText(route.place[lang].toUpperCase(), 540, 939);
    c.fillStyle = '#fff5dc';
    c.font = '500 57px Unbounded, sans-serif';
    c.fillText(end.title[lang], 540, 1048, 946);
    c.font = '500 38px Figtree, sans-serif';
    c.fillText('“' + end.line[lang] + '”', 540, 1141, 966);
    c.fillStyle = route.colour;
    c.font = '600 34px Figtree, sans-serif';
    c.fillText(route.name, 540, 1215);
    c.strokeStyle = '#ffc8846b';
    c.lineWidth = 2;
    c.strokeRect(34, 34, 1012, 1282);
    canvas.setAttribute('aria-label', end.title[lang] + '. ' + route.name + ': ' + end.line[lang]);
  }

  // A saved chapter never touches the main game's slot or its colour reading.
  const empty = () => ({ step: 'pier', route: null, memory: null, seen: [], ending: null });
  const locations = [[29, 62], [55, 68], [83, 60]];
  const moorings = [[30, 86], [68, 90], [83, 85]];
  const inRange = (n, max) => Number.isInteger(n) && n >= 0 && n < max;
  function recall(saved) {
    const state = empty();
    const route = routes.find(item => item.id === saved?.route);
    if (!route || !inRange(saved.memory, 4)) return state;
    const seen = Array.isArray(saved.seen) ? [...new Set(saved.seen.filter(i => inRange(i, 3)))] : [];
    const ending = seen.length >= 2 && inRange(saved.ending, 2) ? saved.ending : null;
    const step = ending !== null ? 'end' : seen.length >= 2 && saved.step === 'shore' ? 'shore' : 'sail';
    return { step, route, memory: saved.memory, seen, ending };
  }

  function open(root, options = {}) {
    const journey = options.journey;
    const storage = journey ? 'chromatica.ferry.coda.v1' : 'chromatica.ferry.v1';
    let cache;
    try {
      cache = JSON.parse(localStorage.getItem(storage));
    } catch {
      // Private windows and some local files have no persistent storage.
    }
    const validKeys = routes.flatMap(r => [r.id + '0', r.id + '1']);
    const completed = new Set(Array.isArray(cache?.completed) ? cache.completed.filter(k => validKeys.includes(k)) : []);
    const settings = journey?.settings || {};
    let lang = settings.lang || cache?.lang || (navigator.language.startsWith('id') ? 'id' : 'en');
    if (lang !== 'id') lang = 'en';
    let audible = settings.sfx !== 0 && !options.muted && cache?.audible !== false;
    const sound = chimes(settings.sfx ?? 0.8);
    const say = (en, id) => lang === 'id' ? id : en;
    const goBack = () => journey ? say('Return to the Aura', 'Kembali ke Aura') : say('Back to start', 'Kembali ke awal');
    const text = obj => obj[lang];
    const ring = tones => {
      if (audible) sound.ring(tones);
    };
    let state = journey ? empty() : recall(cache?.current);
    let lastLight = state.seen.at(-1);
    let stored = true;
    function save() {
      try {
        const current = journey ? null : { ...state, route: state.route?.id };
        localStorage.setItem(storage, JSON.stringify({ lang, audible, current, completed: [...completed] }));
      } catch {
        stored = false;
      }
    }
    root.replaceChildren();
    root.hidden = false;
    root.classList.toggle('fy-still', !!settings.reduceMotion);
    const top = element(root, 'header', 'fy-top');
    const brand = element(top, 'div', 'fy-brand', 'CHROMATICA');
    brand.prepend(symbol('wheel'));
    const tools = element(top, 'div', 'fy-tools');
    const nav = element(tools, 'button', 'fy-back');
    const audio = element(tools, 'button', 'fy-sound');
    const language = element(tools, 'button', 'fy-lang');
    const land = element(root, 'div', 'fy-land');
    const scene = element(land, 'canvas', 'fy-scene');
    scene.setAttribute('aria-hidden', 'true');
    const boat = element(land, 'div', 'fy-boat');
    const sail = element(boat, 'canvas', '');
    sail.width = 680;
    sail.height = 600;
    sail.setAttribute('aria-hidden', 'true');
    const lights = element(land, 'div', 'fy-navlights');
    const quay = element(root, 'div', 'fy-quay');
    const chapter = element(quay, 'div', 'fy-chapter');
    const story = element(chapter, 'div', 'fy-story');
    story.setAttribute('aria-live', 'polite');
    story.setAttribute('aria-atomic', 'true');
    const label = element(story, 'p', 'fy-kicker');
    const heading = element(story, 'h1', '');
    heading.tabIndex = -1;
    const copy = element(story, 'p', 'fy-copy');
    const extra = element(story, 'p', 'fy-extra');
    const postcard = element(chapter, 'img', 'fy-card');
    postcard.alt = '';
    const actions = element(chapter, 'div', 'fy-actions');
    const foot = element(chapter, 'p', 'fy-note');
    foot.setAttribute('role', 'status');

    let painted = '';
    function paint() {
      if (!land.clientWidth || !land.clientHeight) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1, 2250 / Math.max(land.clientWidth, land.clientHeight));
      const w = Math.round(land.clientWidth * ratio);
      const h = Math.round(land.clientHeight * ratio);
      const key = [w, h, state.route?.id, state.memory, state.ending, state.seen.length === 3].join(':');
      if (key !== painted) {
        scene.width = w;
        scene.height = h;
        art.lake(scene.getContext('2d'), w, h, state);
        painted = key;
      }
      const c = sail.getContext('2d');
      c.clearRect(0, 0, sail.width, sail.height);
      art.skiff(c, sail.width, sail.height, state);
    }
    const resize = new ResizeObserver(paint);
    resize.observe(land);
    function choice(name, run, main = false, friend = null, subtitle = '') {
      const b = element(actions, 'button', main ? 'fy-choice fy-go' : 'fy-choice');
      if (friend) {
        b.style.setProperty('--tint', friend.colour);
        b.appendChild(symbol(friend.id, 'fy-sigil'));
      }
      const title = element(b, 'span', friend ? 'fy-named' : '', name);
      if (subtitle) element(title, 'small', '', subtitle);
      b.appendChild(symbol('next', 'fy-chevron'));
      b.onclick = run;
    }
    function describe(kicker, title, body, detail = '') {
      label.textContent = kicker;
      heading.textContent = title;
      copy.textContent = body;
      extra.hidden = !detail;
      extra.textContent = detail;
    }
    function go(step) {
      state.step = step;
      save();
      render();
    }
    function home() {
      lastLight = undefined;
      state = empty();
      go('pier');
    }
    function leave() {
      sound.stop();
      resize.disconnect();
      document.removeEventListener('keydown', keys, true);
      root.hidden = true;
      root.replaceChildren();
      options.onClose?.();
    }
    function back() {
      switch (state.step) {
        case 'pier':
          if (options.onClose) leave();
          break;
        case 'card':
          go('end');
          break;
        case 'shore':
          go('sail');
          break;
        default:
          home();
      }
    }
    function setRoute(route) {
      state = { ...empty(), route };
      lastLight = undefined;
      const past = journey?.acts?.find(a => a.i === route.moment);
      const answered = inRange(past?.k, 4);
      if (answered) state.memory = past.k;
      ring(route.notes.slice(0, 2));
      go(answered ? 'sail' : 'memory');
    }
    function cross(i) {
      if (state.step !== 'sail') return;
      lastLight = i;
      if (!state.seen.includes(i)) state.seen.push(i);
      const chord = state.route.notes;
      ring(state.seen.length === 3 ? [...chord, chord[0] * 2] : [chord[i]]);
      save();
      render(false);
      const next = [0, 1, 2].find(k => !state.seen.includes(k));
      const target = next === undefined ? actions.firstElementChild : lights.children[next];
      target?.focus({ preventScroll: true });
    }
    function setEnding(index) {
      const { route } = state;
      state.ending = index;
      completed.add(route.id + index);
      options.onEnding?.();
      ring(index ? [...route.notes].reverse() : route.notes);
      go('end');
    }
    function paintRoute() {
      const { route, memory, seen } = state;
      const n = seen.length;
      const hint = n === 2 ? say('Land now, or find the last light for a secret.', 'Berlabuh sekarang, atau cari cahaya terakhir untuk membuka rahasia.') :
        say('Sail to any two numbered lights. Find all three for a secret.', 'Datangi dua cahaya bernomor. Temukan ketiganya untuk membuka rahasia.');
      const secret = say('All three lights are aboard. A secret waits on shore.', 'Tiga cahaya sudah di kapal. Ada rahasia di darat.');
      const line = lastLight === undefined ? text(route.memory[memory]) : text(route.finds[lastLight]);
      describe(`${route.name}  ·  ${n} / 3`, text(route.invitation), line, n === 3 ? secret : hint);
      const selected = lastLight === undefined ? [41, 87] : moorings[lastLight];
      boat.style.left = selected[0] + '%';
      boat.style.top = selected[1] + '%';
      locations.forEach(([x, y], i) => {
        const b = element(lights, 'button', 'fy-buoy');
        b.style.left = x + '%';
        b.style.top = y + '%';
        const visited = seen.includes(i);
        b.dataset.visited = String(visited);
        const place = say('Light ', 'Cahaya ') + (i + 1);
        b.setAttribute('aria-label', place + (visited ? say(', revisit', ', kunjungi lagi') : ''));
        if (visited) b.appendChild(symbol('tick'));
        else b.textContent = i + 1;
        b.onclick = () => cross(i);
      });
      if (n >= 2) choice(say('Make for shore', 'Menuju daratan'), () => go('shore'), true);
      if (n) {
        choice(say('Recall the conversation', 'Ingat percakapan tadi'), () => {
          const old = CH.Colours.MOMENTS[route.moment];
          describe(route.name, text(route.invitation), text(old.o[memory].t), text(route.memory[memory]));
          quay.scrollTop = 0;
        });
      }
      foot.textContent = say('Tap a light or press 1, 2 or 3.', 'Ketuk cahaya atau tekan 1, 2, atau 3.');
    }
    function render(focus = true) {
      const { step, route, ending, seen } = state;
      root.lang = lang;
      if (!journey) {
        document.documentElement.lang = lang;
        document.title = 'Chromatica · ' + say('The Last Ferry', 'Feri Terakhir');
      }
      root.dataset.step = step;
      root.style.setProperty('--f-light', route?.colour || '#ffce87');
      nav.hidden = step === 'pier' && !options.onClose;
      let returnLabel = say('Return to the pier', 'Kembali ke dermaga');
      if (step === 'pier') returnLabel = goBack();
      if (step === 'card' || step === 'shore') returnLabel = say('Back', 'Kembali');
      nav.setAttribute('aria-label', returnLabel);
      nav.title = returnLabel;
      nav.replaceChildren(symbol(step === 'pier' ? 'close' : 'back'));
      audio.hidden = settings.sfx === 0 || !!options.muted;
      audio.setAttribute('aria-label', audible ? say('Mute sound', 'Matikan suara') : say('Enable sound', 'Nyalakan suara'));
      audio.setAttribute('aria-pressed', String(audible));
      audio.replaceChildren(symbol(audible ? 'sound' : 'mute'));
      language.textContent = say('ID', 'EN');
      language.setAttribute('aria-label', say('Bahasa Indonesia', 'English'));
      actions.replaceChildren();
      foot.replaceChildren();
      lights.replaceChildren();
      boat.style.removeProperty('left');
      boat.style.removeProperty('top');
      postcard.hidden = step !== 'card';
      if (step === 'pier') {
        describe(journey ? say('After the Aura', 'Sesudah Aura') : say('A playable epilogue', 'Epilog interaktif'),
          say('The Last Ferry', 'Feri Terakhir'),
          say('The Prism has gone quiet. There’s room for one more on the way home. Who will you take?', 'Sang Prisma telah sunyi. Masih ada satu tempat di perahu pulang. Siapa yang kamu ajak?'));
        for (const friend of routes) {
          const found = Number(completed.has(friend.id + '0')) + Number(completed.has(friend.id + '1'));
          const progress = found ? `  ·  ${found}/2` : '';
          choice(friend.name, () => setRoute(friend), false, friend, text(friend.place) + progress);
        }
        foot.textContent = completed.size ? say(`${completed.size} of 6 endings found.`, `${completed.size} dari 6 akhir ditemukan.`) :
          say('Three crossings. Six endings. No wrong choice.', 'Tiga pelayaran. Enam akhir. Tak ada pilihan salah.');
      } else if (step === 'memory') {
        const moment = CH.Colours.MOMENTS[route.moment];
        describe(text(route.place), say('Earlier that day', 'Sebelumnya'), text(moment.q));
        moment.o.forEach((o, i) => choice(text(o.t), () => {
          state.memory = i;
          ring([route.notes[0], route.notes[i % 3] * 2]);
          go('sail');
        }));
      } else if (step === 'sail') {
        paintRoute();
      } else if (step === 'shore') {
        describe(route.name, text(route.place), text(route.question));
        route.endings.forEach((item, i) => choice(text(item.action), () => setEnding(i)));
      } else if (step === 'end') {
        const end = route.endings[ending];
        const reply = journey && CH.Harbours ? CH.Harbours.callback(route.id,lang) : '';
        const detail = [reply, seen.length === 3 ? text(route.secret) : ''].filter(Boolean).join(' ');
        describe(route.name + '  ·  ' + text(route.place), text(end.title), text(end.text), detail);
        choice(say('Make a postcard', 'Buat kartu pos'), () => go('card'), true);
        choice(say('Another crossing', 'Berlayar lagi'), home);
        if (options.onClose) choice(goBack(), leave);
        foot.textContent = say(`${completed.size} of 6 endings found.`, `${completed.size} dari 6 akhir ditemukan.`);
      } else if (step === 'card') {
        describe(text(route.place), say('A note from ', 'Pesan dari ') + route.name, '');
        const makeImage = () => {
          if (state.step !== 'card') return;
          const canvas = document.createElement('canvas');
          card(canvas, state, lang);
          postcard.alt = canvas.getAttribute('aria-label');
          postcard.src = canvas.toDataURL('image/png');
        };
        makeImage();
        if (document.fonts?.status === 'loading') document.fonts.ready.then(makeImage);
        choice(say('Save postcard', 'Simpan kartu pos'), () => {
          const link = document.createElement('a');
          link.download = `Chromatica-${route.name}-${ending + 1}-${lang}.png`;
          link.href = postcard.src;
          link.click();
          foot.textContent = say('On touch screens you can also hold the postcard to save it.', 'Di layar sentuh, kamu juga bisa menahan kartu untuk menyimpannya.');
        }, true);
        choice(say('Back to the ending', 'Kembali ke akhir cerita'), back);
      }
      if (!stored) foot.append(' ' + say('Progress is kept only until you close this page.', 'Progres hanya disimpan sampai halaman ditutup.'));
      paint();
      if (focus) {
        quay.scrollTop = root.scrollTop = 0;
        const next = lights.querySelector('[data-visited="false"]') || actions.firstElementChild;
        next?.focus({ preventScroll: true });
      }
    }
    function keys(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || root.hidden) return;
      let handled = true;
      const nums = Number(e.key) - 1;
      const choices = [...lights.children, ...actions.children];
      if (e.key === 'Escape') back();
      else if (inRange(nums, 4)) {
        const buttons = state.step === 'sail' ? lights : actions;
        buttons.children[nums]?.click();
      } else if (['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].includes(e.key)) {
        const dir = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1;
        const i = choices.indexOf(document.activeElement);
        choices[(i + dir + choices.length) % choices.length]?.focus();
      } else handled = false;
      if (handled) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
    audio.onclick = () => {
      audible = !audible;
      if (!audible) sound.stop();
      else ring([330, 440]);
      save();
      render(false);
    };
    language.onclick = () => {
      lang = say('id', 'en');
      save();
      render(false);
    };
    nav.onclick = back;
    document.addEventListener('keydown', keys, true);
    render();
    function pad(input) {
      const buttons = [...root.querySelectorAll('button')].filter(b => !b.hidden && b.offsetParent !== null);
      const i = buttons.indexOf(document.activeElement);
      if (input.b) back();
      else if (input.a) buttons[i]?.click();
      else if (input.up || input.left || input.down || input.right) {
        buttons[(i + (input.up || input.left ? -1 : 1) + buttons.length) % buttons.length]?.focus();
      }
    }
    return { leave, back, pad };
  }
  CH.Ferry = { open };
})();
