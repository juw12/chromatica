/* Hidden Harbours: four inlets in the lake. An inlet is reached on foot, not just in a menu.
   The two witnesses may be heard in either order. Only the promise is final. */
(() => {
  'use strict';
  const { L } = CH.Colours;
  const tx = phrase => phrase[CH.lang()];
  const say = (en, id) => CH.lang() === 'id' ? id : en;
  const D = () => CH.Save.data;
  const towns = [
    {
      id: 'ray', name: 'Starwell', side: 1, accent: '#ffdf8a', mist: '#559dbf',
      culture: L('The lantern makers', 'Pembuat lentera'),
      hint: L('Look for the first fork on the Ray bridge.', 'Cari persimpangan pertama di jembatan Ray.'),
    },
    {
      id: 'ember', name: 'Kilnwick', side: -1, accent: '#ffac52', mist: '#b43f20',
      friend: 'bara', who: 'Cinder',
      culture: L('The night bakers', 'Pembuat roti malam'),
      hint: L('Follow the chimneys above the Ember bridge.', 'Cari cerobong di jembatan Ember.'),
      ask: L('I borrowed the furnace for one night. I meant to cast a bell to call everyone off work. Then I saw who was already using it.', 'Kupinjam tungku semalam untuk membuat lonceng tanda pulang kerja. Lalu kulihat siapa yang sudah memakainya.'),
      voices: [
        ['Pip', L('Put your hand on this stone. Still warm. My little brother brings his dough here after the ovens close. He thinks the bricks make it rise.', 'Sentuh batu ini. Masih hangat. Adikku membawa adonan kemari setelah oven tutup. Katanya batu bata yang membuat roti mengembang.')],
        ['Oswin', L('A bell would wake the babies upstairs. Unless you cast it with no tongue. I could put a little light inside instead.', 'Lonceng akan membangunkan bayi di lantai atas. Kecuali dibuat tanpa pemukul. Aku bisa menaruh lampu di dalamnya.')],
      ],
      question: L('Two hours of heat left. What should I make?', 'Panasnya tinggal dua jam. Apa yang harus kubuat?'),
      choices: [
        {
          title: L('A silent bell', 'Lonceng bisu'),
          action: L('Cast the bell. Put a light inside.', 'Cetak lonceng. Pasang lampu di dalamnya.'),
          after: L('I kept waiting for somebody to tell me I could put the hammer down. Then I saw that light. I was the first to leave.', 'Aku terus menunggu izin untuk meletakkan palu. Lalu kulihat cahaya itu. Akulah yang pertama pulang.'),
          letter: L('Pip brought bread to the casting yard. We ate in silence. For once I didn’t feel the need to fill it.', 'Pip membawa roti ke bengkel. Kami makan dalam diam. Kali ini aku tak merasa perlu memecahnya.'),
          ferry: L('On the far bank a bell lights up without a sound. Cinder puts down the oar.', 'Di seberang, lonceng menyala tanpa suara. Cinder meletakkan dayung.'),
        },
        {
          title: L('The night ovens', 'Oven malam'),
          action: L('Give the children the furnace tonight.', 'Serahkan tungkunya pada anak-anak malam ini.'),
          after: L('I thought I’d teach them how to tend a fire. They taught me how to plait a loaf with one hand so the other can hold a cup.', 'Kupikir aku akan mengajari mereka menjaga api. Justru mereka mengajariku mengepang roti dengan satu tangan agar tangan lain bisa memegang cangkir.'),
          letter: L('We left one place bare on the bread rack. My apron fits there. In the morning someone hangs a fresh loaf on it.', 'Kami menyisakan satu tempat di rak roti untuk celemekku. Paginya, ada roti segar tergantung di situ.'),
          ferry: L('Cinder breaks a warm loaf in half. There’s a tiny flour handprint on the crust.', 'Cinder membelah roti hangat. Ada cap tangan kecil dari tepung di kulitnya.'),
        },
      ],
    },
    {
      id: 'cerulean', name: 'Windmere', side: 1, accent: '#8eefff', mist: '#406fea',
      friend: 'tirta', who: 'Kestrel',
      culture: L('The kite pilots', 'Pemandu layang-layang'),
      hint: L('Find the sails moored to the Cerulean bridge.', 'Temukan layar yang tertambat di jembatan Cerulean.'),
      ask: L('There’s a boat missing from my register. It comes every week. I know the sound of its rope better than I know my own name.', 'Ada perahu yang tak tercatat di daftarku. Ia datang setiap minggu. Aku lebih mengenal bunyi talinya daripada namaku sendiri.'),
      voices: [
        ['Finch', L('We steer by kites. On a clear day a pilot can read a message three islands away. This one says “come in”.', 'Kami mengemudi dengan layang-layang. Saat cerah, pesan bisa dibaca dari tiga pulau jauhnya. Yang ini berarti “silakan masuk”.')],
        ['Vesper', L('The woman on the boat can’t see our kites any more. Run a wet finger round this glass. She can hear that from the channel.', 'Perempuan di perahu itu tak lagi bisa melihat layang-layang kami. Gosok tepi gelas ini dengan jari basah. Dari selat pun ia bisa mendengarnya.')],
      ],
      question: L('It’s my mother’s boat. How do I ask her home?', 'Itu perahu ibuku. Bagaimana caraku mengajaknya pulang?'),
      choices: [
        {
          title: L('An aerial escort', 'Iringan di langit'),
          action: L('Fly the whole fleet out to meet her.', 'Terbangkan semua layang-layang untuk menjemputnya.'),
          after: L('She couldn’t see the colours. But she felt eleven strings tied to the bow. She tugged twice on mine. I’d forgotten our signal.', 'Ia tak bisa melihat warnanya. Tapi ia merasakan sebelas tali di haluan. Taliku ditarik dua kali. Aku sempat lupa isyarat kami.'),
          letter: L('I wrote “Mother” in the register. In the column for cargo I put “wind”. Nobody crossed it out.', 'Kutulis “Ibu” di daftar. Di kolom muatan kutulis “angin”. Tak ada yang mencoretnya.'),
          ferry: L('A kite string brushes your wrist. Kestrel answers with two small tugs.', 'Tali layang-layang menyentuh pergelanganmu. Kestrel membalas dengan dua tarikan kecil.'),
        },
        {
          title: L('The glass choir', 'Paduan suara kaca'),
          action: L('Tune the harbour glasses to her song.', 'Laras gelas-gelas pelabuhan sesuai lagunya.'),
          after: L('I could only remember the first three notes. From somewhere past the last buoy, she sang the fourth.', 'Aku hanya ingat tiga nada pertama. Dari balik pelampung terakhir, ia menyanyikan nada keempat.'),
          letter: L('The pilots now write down the songs of arriving boats. The register is the first book I’ve ever wanted to read twice.', 'Para pemandu kini mencatat lagu perahu yang tiba. Daftar ini jadi buku pertama yang ingin kubaca dua kali.'),
          ferry: L('Kestrel hums three notes. Far out on the lake, a fourth comes back.', 'Kestrel menyenandungkan tiga nada. Dari tengah danau terdengar nada keempat.'),
        },
      ],
    },
    {
      id: 'rose', name: 'Thornwake', side: 1, accent: '#ffacbd', mist: '#bd4282',
      friend: 'kasih', who: 'Briar',
      culture: L('The floating gardens', 'Kebun terapung'),
      hint: L('Follow the petals beside the Rose bridge.', 'Ikuti kelopak bunga di samping jembatan Rose.'),
      ask: L('Gran left me a cutting and a receipt. Someone paid for the tree thirty years ago. It was meant to go to a house that no longer stands.', 'Nenek mewariskan sepotong ranting dan tanda terima. Pohonnya sudah dibayar tiga puluh tahun lalu. Rumah tujuannya kini sudah tidak ada.'),
      voices: [
        ['Fern', L('An orchard can float. See those baskets? A root will grow through the wicker and drink straight from the lake.', 'Kebun bisa mengapung. Lihat keranjang itu? Akar bisa menembus anyamannya dan langsung minum dari danau.')],
        ['Lark', L('I kept the arch over their door. Every year on the longest day, their son comes back and measures his height against it.', 'Kusimpan lengkungan di atas pintunya. Pada hari terpanjang tiap tahun, putra mereka kembali untuk mengukur tinggi badannya di sana.')],
      ],
      question: L('Where does a tree go when its address is gone?', 'Ke mana pohon dikirim kalau alamatnya sudah hilang?'),
      choices: [
        {
          title: L('The drifting orchard', 'Kebun hanyut'),
          action: L('Give it a basket. Let the lake deliver it.', 'Taruh di keranjang. Biarkan danau mengantarnya.'),
          after: L('We let it go at noon. By supper a little fleet had followed it, carrying everyone who’d ever lived on that street.', 'Kami melepasnya siang hari. Menjelang makan malam, iringan perahu mengikutinya, membawa semua orang yang pernah tinggal di jalan itu.'),
          letter: L('The boy found us at the fifth bend. He wrote his new address on a leaf. This time I made a copy.', 'Anak itu menemukan kami di tikungan kelima. Ia menulis alamat barunya pada daun. Kali ini aku membuat salinannya.'),
          ferry: L('A wicker basket bumps the hull. Briar slips an address into your palm, written on a leaf.', 'Keranjang membentur lambung. Briar menyelipkan alamat yang tertulis di daun ke tanganmu.'),
        },
        {
          title: L('The living doorway', 'Pintu yang hidup'),
          action: L('Train it over the old doorway.', 'Rambatkan pada lengkungan pintu lama.'),
          after: L('We planted it where the front step used to be. For the first time in years I knocked before walking through.', 'Kami menanamnya di bekas undakan depan. Untuk pertama kalinya setelah bertahun-tahun aku mengetuk sebelum masuk.'),
          letter: L('He came to measure himself. He’s taller than the door now. He made a second mark, down low, for his daughter.', 'Ia datang untuk mengukur tinggi. Kini ia lebih tinggi dari pintu. Ia membuat tanda kedua di bawah, untuk putrinya.'),
          ferry: L('Briar draws two lines on the mast. One high up, one at the height of your knee.', 'Briar menggambar dua garis di tiang. Satu tinggi di atas, satu setinggi lututmu.'),
        },
      ],
    },
  ];

  const port = id => towns.find(t => t.id === id);
  const level = 1.52;
  const reach = 77;
  const offset = 20;
  const radius = 11.6;
  const point = (t, x, z) => ({x: t.x + x * t.cos + z * t.sin, z: t.z - x * t.sin + z * t.cos});
  for (const t of towns) {
    const r = CH.realmById(t.id);
    t.r = r;
    t.yaw = r.angle + t.side * Math.PI / 2;
    t.cos = Math.cos(t.yaw);
    t.sin = Math.sin(t.yaw);
    t.x = Math.sin(r.angle) * reach + t.sin * offset;
    t.z = Math.cos(r.angle) * reach + t.cos * offset;
    t.turn = point(t, 0, -offset);
    t.places = [[0, -2.8], [6.9, 1], [-6.9, 1]].map(([x,z], i) => ({...point(t,x,z), x0:x, z0:z, i}));
    if (!t.friend) t.places.length = 1;
  }
  function floor(x, z) {
    const rr = x*x + z*z;
    if (rr < 4000 || rr > 8700) return null;
    for (const t of towns) {
      const dx = x - t.x;
      const dz = z - t.z;
      if (dx*dx + dz*dz < radius*radius) return level;
      const along = dx*t.sin + dz*t.cos;
      if (along > -16.5 && along < 0 && Math.abs(dx*t.cos - dz*t.sin) < 2.25) return level;
    }
    return null;
  }
  const dist = (a,b) => Math.hypot(a.x-b.x, a.z-b.z);
  const known = t => D().havens[t.id]?.seen === true;
  const state = t => D().havens[t.id] || {};
  const complete = t => t.friend && [0,1].includes(state(t).promise);
  const memory = t => complete(t) ? t.choices[state(t).promise] : null;
  const total = () => towns.filter(complete).length;
  const nearby = pos => towns.find(t => dist(t,pos) <= radius + 0.4);
  const atTurn = pos => towns.find(t => dist(t.turn, pos) < 4.4);
  const active = pos => nearby(pos) || towns.find(t => {
    const dx = pos.x - t.x;
    const dz = pos.z - t.z;
    const z = dx*t.sin + dz*t.cos;
    return z >= -17 && z <= 0 && Math.abs(dx*t.cos - dz*t.sin) < 2.6;
  });
  function discover(t) {
    if (known(t)) return;
    D().havens[t.id] = {seen: true, clues: 0, open: false};
    CH.Audio.chime();
    CH.UI.toast(t.name + '  ·  ' + tx(t.culture));
    CH.Game.saveNow();
  }
  function profile() {
    const d = D();
    if (d.finale && d.aura && CH.realmById(d.aura.top) && CH.realmById(d.aura.second)) return d.aura;
    if (d.acts.length < 3) return null;
    const read = CH.Story.reading();
    return {top: read.primary, second: read.secondary};
  }
  const markerAt = t => {
    if (!t.friend || complete(t) || !state(t).open) return 0;
    const n = state(t).clues;
    return n === 3 ? 0 : (n & 1) ? 2 : 1;
  };
  function target(pos) {
    const t = port(D().harbourRoute);
    const home = active(pos);
    const star = CH.Waystars.target();
    if (!t && !star) return null;
    const dock = t || star;
    const goal = (p, title, tint) => ({...p, title, tint});
    if (home && t !== home) return goal(home.turn, say('Bridge','Jembatan'), home.accent);
    if (home && t === home) {
      const next = markerAt(t);
      const dest = t.places[next];
      const title = next ? t.voices[next-1][0] : t.name;
      return goal(dest, title, t.accent);
    }
    if (t && CH.WORLD.sector(pos.x,pos.z)!==t.r.index && Math.hypot(pos.x,pos.z)>3) {
      return goal({x:0,z:0},CH.t('starHub'),t.accent);
    }
    const hub = CH.Waystars.waypoint(pos,dock);
    if (hub.hub) return goal(hub, CH.t('starHub'), dock.r.ui);
    if (star && !t) return goal(star, star.r.name, star.r.ui);
    if (dist(pos,t.turn)<4.5) return goal(t.places[0],t.name,t.accent);
    return goal(t.turn,t.name,t.accent);
  }
  function route(t) {
    D().roadPin = null;
    D().guiding = null;
    D().harbourRoute = D().harbourRoute === t.id ? null : t.id;
    CH.Save.save();
    const p = CH.Player;
    const goal = target(p.pos);
    if (goal && dist(p.pos,goal)>1.5) p.yaw = Math.atan2(goal.x-p.pos.x,goal.z-p.pos.z);
    CH.Game.resume(true);
  }
  function land(t, done) {
    // Arrive on the pier, not in the dialogue. The walk is always available in both directions.
    const pier = point(t,0,-15);
    CH.Player.place(pier.x,pier.z,t.yaw);
    CH.Player.pitch = 0.19;
    CH.Player.camInit = false;
    D().harbourRoute = t.id;
    D().roadPin = null;
    D().guiding = null;
    CH.Audio.joinMotif();
    done();
  }
  function readAt(t, i, done) {
    discover(t);
    const m = state(t);
    const stop = say('Back to the pier','Kembali ke dermaga');
    const note = t.name + '  ·  ' + tx(t.culture);
    const panel = (speaker, text, choices, onChoose, question) => CH.UI.panel({
      speaker, text, glyph:t.id, note, question, choices, onChoose, instant:true,
    });
    const option = (text,value) => ({text,value});
    const back = option(stop,'return');
    if (!i && D().harbourRoute === t.id) D().harbourRoute = null;
    if (!t.friend) {
      const a = profile();
      const letter = total() === 3 ? say('Three lights have come home. The keepers have set a fourth place at their table. It is yours.', 'Tiga cahaya sudah pulang. Para penjaga menyiapkan tempat keempat di meja. Itu tempatmu.') :
        say('Each harbour sends one light home. Step ashore, open a letter and listen to both neighbours. Then answer the letter.', 'Setiap pelabuhan mengirim satu cahaya pulang. Buka surat, dengarkan dua warga, lalu balas surat itu.');
      const light = a ? CH.realmById(a.top).name + ' + ' + CH.realmById(a.second).name : t.name;
      return panel('Starwell · ' + light, letter, towns.slice(1).map(p => option(p.name + ' · ' + p.who,p.id)).concat(option(say('Pocket Garden','Kebun Saku'),'garden'),back), value => {
        if (value==='garden') {
          done();
          CH.Garden.suggest();
          return;
        }
        const dest = port(value);
        if (dest) CH.Nightjar.sail(dest,done);
        else done();
      }, say('Take a skiff to another pier?','Naik perahu ke dermaga lain?'));
    }
    const sender = CH.Quest.following(t.friend) ? t.who : say('A letter from ', 'Surat dari ') + t.who;
    if (i) {
      const [name, words] = t.voices[i-1];
      const flag = 1 << (i-1);
      if (!(m.clues & flag)) {
        m.clues |= flag;
        m.open = true;
        CH.Audio.toll();
        CH.Game.saveNow();
      }
      const hint = m.clues === 3 ? say('Meet at the lantern in the middle.', 'Temui lentera di tengah.') : say('Look for the other light across the square.', 'Cari cahaya satunya di seberang alun-alun.');
      return panel(name, tx(words), [back], () => {
        if (!complete(t)) {
          D().harbourRoute = t.id;
          D().guiding = null;
        }
        done();
      }, complete(t) ? tx(memory(t).title) : hint);
    }
    if (complete(t)) {
      const choice = memory(t);
      return panel(sender,tx(choice.letter),[option(say('Sail to Starwell','Berlayar ke Starwell'),'home'),back], value => {
        if (value === 'home') CH.Nightjar.sail(towns[0],done);
        else done();
      },tx(choice.title));
    }
    if (m.clues !== 3) {
      const guide = say('Listen to the lantern keepers','Dengarkan penjaga lentera');
      return panel(sender,tx(t.ask),[option(guide,'start'),back], value => {
        if (value === 'start') {
          m.open = true;
          D().guiding = null;
          D().harbourRoute = t.id;
        }
        done();
      },t.voices.map(([name],n) => name + ((m.clues & (1<<n)) ? say(' (heard)', ' (selesai)') : '')).join('  ·  '));
    }
    const question = tx(t.question);
    panel(sender,question,t.choices.map((c,n) => option(tx(c.action),n)).concat(back), choice => {
      if (![0,1].includes(choice) || complete(t)) return done();
      m.promise = choice;
      const c = t.choices[choice];
      const friend = t.friend;
      D().trust[friend] = Math.min(100,(D().trust[friend] || 0) + 4);
      D().harbourRoute = null;
      CH.Audio.resolve();
      CH.Game.saveNow();
      CH.Lanterns.sync();
      panel(t.who + '  ·  ' + tx(c.title),tx(c.after),[option(say('See what changed','Lihat perubahannya'),'return')],done,
        say('Light sent to Starwell','Cahaya dikirim ke Starwell') + '  ·  ' + total() + ' / 3');
    },say('Your reply changes this harbour for this journey.', 'Jawabanmu mengubah pelabuhan ini sepanjang perjalanan.'));
  }
  function prompt(pos) {
    const t = nearby(pos);
    if (t) {
      discover(t);
      const site = t.places.find(p => dist(p,pos) < 3.45);
      if (!site) return;
      const caption = site.i ? t.voices[site.i-1][0] : t.friend ? (complete(t) ? say('A new letter','Surat baru') : t.who) : say('Take a skiff','Naik perahu');
      return {text:t.name + ' · ' + caption, action:() => CH.Game.scene(done => readAt(t,site.i,done))};
    }
    const turn = atTurn(pos);
    if (!turn || CH.flags.autoplay) return;
    // After the pivot the target is straight ahead. Don't put the same action
    // back under the player or yank them to the very start of the jetty again.
    if (D().harbourRoute===turn.id && Math.cos(CH.Player.yaw-turn.yaw)>.83) return;
    return {text: say('Turn to ', 'Belok ke ') + turn.name, action:() => {
      // Align with the narrow jetty even if the player tapped on the near side of the turn.
      CH.Player.place(turn.turn.x,turn.turn.z,turn.yaw);
      CH.Player.pitch = 0.19;
      D().guiding = null;
      D().roadPin = null;
      D().harbourRoute = turn.id;
      CH.Game.saveNow();
    }};
  }
  function callback(friend,lang) {
    const t = towns.find(t => t.friend === friend);
    return t && memory(t) ? memory(t).ferry[lang] : '';
  }
  function restore() {
    const d = D();
    const clean = {};
    for (const t of towns) {
      const old = d.havens[t.id];
      if (!old || old.seen !== true) continue;
      const clues = [0,1,2,3].includes(old.clues) ? old.clues : 0;
      const m = clean[t.id] = {seen:true, clues, open:!!old.open};
      if (t.friend && clues === 3 && [0,1].includes(old.promise)) m.promise = old.promise;
    }
    d.havens = clean;
    if (!port(d.harbourRoute)) d.harbourRoute = null;
    const other = d.guestLight;
    d.guestLight = other && other.top !== other.second && CH.realmById(other.top) && CH.realmById(other.second) ?
      {top:other.top, second:other.second} : null;
  }
  CH.Harbours = {restore, towns, port, point, floor, nearby, active, level, offset, radius, prompt, target, route, known, total,
    state, profile, complete, memory, callback, markerAt, land, readAt};
})();
