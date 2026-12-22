/* A question on every shore. Each axis has four observations, never a best answer. */
(() => {
  'use strict';
  const { L } = CH.Colours;
  const t = pair => pair[CH.lang()];
  const either = (en, id, result, hasil) => ({ text: L(en, id), result: L(result, hasil) });
  const stories = {
    ray: {
      axis: 0, title: L('The first five minutes', 'Lima menit pertama'),
      text: L('Sunlight only reaches this hollow for five minutes. A cracked mirror hangs over a sleeping camp.', 'Sinar matahari hanya mencapai cekungan ini selama lima menit. Sebuah cermin retak tergantung di atas kemah yang masih terlelap.'),
      paths: [
        either('Turn it towards the tents now.', 'Arahkan ke tenda sekarang.', 'A little hand waves back through the canvas.', 'Tangan kecil melambai dari balik kain tenda.'),
        either('Wait to see where the light falls.', 'Tunggu dan lihat ke mana sinarnya jatuh.', 'A tiny garden appears in the shadow of the tents.', 'Kebun mungil terlihat di balik bayang-bayang tenda.'),
      ],
    },
    citrine: {
      axis: 1, title: L('An extra hour', 'Satu jam tambahan'),
      text: L('The village clock strikes thirteen. A brass tooth is missing. Nobody wants to give the extra hour back.', 'Jam desa berdentang tiga belas kali. Satu gerigi kuningannya hilang. Tak ada yang mau mengembalikan jam tambahan itu.'),
      paths: [
        either('Cut a new tooth. Mark a holiday on the dial.', 'Buat gerigi baru. Tandai hari libur di jam.', 'The town now keeps one hour free every month.', 'Desa itu kini menyisihkan satu jam bebas setiap bulan.'),
        either('Let a different child name that hour each day.', 'Biarkan anak yang berbeda menamai jam itu tiap hari.', 'Today is the hour for saying things backwards.', 'Hari ini waktunya bicara terbalik.'),
      ],
    },
    ember: {
      axis: 2, title: L('A blade without an edge', 'Bilah tak bermata'),
      text: L('The forge is yours until dawn. The last piece of copper is just enough for one sign.', 'Bengkel ini milikmu sampai fajar. Tembaga terakhir hanya cukup untuk satu papan tanda.'),
      paths: [
        either('Hammer a sign for a place only you know.', 'Buat penanda untuk tempat yang hanya kamu tahu.', 'Your secret path has a name now. You keep it in your pocket.', 'Jalan rahasiamu kini punya nama. Kamu menyimpannya di saku.'),
        either('Invite the night shift to leave their marks.', 'Ajak para penjaga malam meninggalkan tanda.', 'Seven handprints fit. Yours makes eight.', 'Tujuh cap tangan muat. Ditambah milikmu jadi delapan.'),
      ],
    },
    rose: {
      axis: 0, title: L('A gate left open', 'Gerbang yang terbuka'),
      text: L('Two neighbours leave baskets on opposite sides of a garden gate. Neither has crossed in years.', 'Dua tetangga menaruh keranjang di kedua sisi gerbang kebun. Sudah lama tak ada yang menyeberang.'),
      paths: [
        either('Set a picnic in the gap.', 'Gelar piknik di tengah gerbang.', 'They start by disagreeing over how to slice a pear.', 'Mereka mulai dengan berdebat cara memotong pir.'),
        either('Sit nearby until someone opens the latch.', 'Duduk di dekatnya sampai ada yang membuka kait.', 'At sunset a small dog noses it open. Both start laughing.', 'Saat senja seekor anjing kecil mendorongnya. Keduanya tertawa.'),
      ],
    },
    bloom: {
      axis: 1, title: L('A garden in the wind', 'Kebun di dalam angin'),
      text: L('A wildflower blooms once, then drops seeds that sound like bells. You have an empty field.', 'Bunga liar mekar sekali, lalu menjatuhkan biji yang berdenting seperti lonceng. Ada lahan kosong untukmu.'),
      paths: [
        either('Plant rows by pitch, like strings on a harp.', 'Tanam berderet menurut nada, seperti senar harpa.', 'A breeze plays the whole scale in order.', 'Angin memainkan semua nada secara berurutan.'),
        either('Throw them high. Let the wind compose.', 'Lempar tinggi. Biarkan angin menggubah lagunya.', 'Next spring, the hills sing in three different keys.', 'Musim berikutnya, bukit bernyanyi dalam tiga nada dasar.'),
      ],
    },
    violet: {
      axis: 2, title: L('The dream tent', 'Tenda mimpi'),
      text: L('There is one empty square in a huge quilt of dreams. Its maker leaves a needle for you.', 'Satu petak selimut mimpi masih kosong. Pembuatnya meninggalkan jarum untukmu.'),
      paths: [
        either('Sew in a dream you have never told anyone.', 'Jahit mimpi yang tak pernah kamu ceritakan.', 'Only you know why the moon has a little door.', 'Hanya kamu yang tahu kenapa bulan punya pintu kecil.'),
        either('Ask a stranger to invent a dream with you.', 'Ajak orang asing mengarang mimpi bersama.', 'The stranger adds a ladder. You add a second moon.', 'Ia menambahkan tangga. Kamu menambahkan bulan kedua.'),
      ],
    },
    indigo: {
      axis: 0, title: L('A knock below', 'Ketukan dari bawah'),
      text: L('Three slow taps come up from the bottom of a dry well. Your foot finds an iron rung.', 'Tiga ketukan pelan terdengar dari dasar sumur kering. Kakimu menyentuh anak tangga besi.'),
      paths: [
        either('Lower your lantern into the dark.', 'Turunkan lenteramu ke dalam gelap.', 'A second lantern comes up to meet yours.', 'Lentera kedua naik menyambut milikmu.'),
        either('Tap back and listen for the rhythm.', 'Balas ketukannya dan dengarkan iramanya.', 'The taps turn into the first bar of a song you know.', 'Ketukan itu berubah menjadi awal lagu yang kamu kenal.'),
      ],
    },
    cerulean: {
      axis: 1, title: L('The impossible tide', 'Pasang yang mustahil'),
      text: L('The water climbs the pier even as the moon sets. Children ask how to remember this night.', 'Air naik di dermaga saat bulan terbenam. Anak-anak bertanya bagaimana mengingat malam ini.'),
      paths: [
        either('Carve a line and the hour into each post.', 'Ukir garis dan jam pada setiap tiang.', 'The next tide writes a second line in salt.', 'Pasang berikutnya menulis garis kedua dengan garam.'),
        either('Draw a giant taking a breath beneath the sea.', 'Gambar raksasa yang menarik napas di bawah laut.', 'The children name the giant and teach it to whistle.', 'Anak-anak memberi nama raksasa itu dan mengajarinya bersiul.'),
      ],
    },
    teal: {
      axis: 2, title: L('The returning current', 'Arus balik'),
      text: L('A narrow current flows back to the island. A dozen driftboats tug at their ropes.', 'Arus sempit mengalir kembali ke pulau. Selusin perahu menarik tali tambatnya.'),
      paths: [
        either('Take a small boat and draw your own route.', 'Ambil perahu kecil dan buat jalurmu sendiri.', 'You find an inlet the big boats pass by.', 'Kamu menemukan teluk kecil yang dilewati perahu besar.'),
        either('Tie the boats together for a floating supper.', 'Ikat perahunya jadi satu untuk makan malam terapung.', 'A bowl of soup travels the length of the fleet.', 'Semangkuk sup berpindah dari perahu pertama hingga terakhir.'),
      ],
    },
    jade: {
      axis: 0, title: L('Two leaves', 'Dua daun'),
      text: L('A seedling has lifted the corner of a stone path. Dusty boots pass within a finger of its two leaves.', 'Tunas kecil mengangkat sudut jalan batu. Sepatu berdebu lewat sedekat satu jari dari kedua daunnya.'),
      paths: [
        either('Move the stone and make a place for it.', 'Geser batu dan beri tunas itu ruang.', 'The first rain fills the little basin you made.', 'Hujan pertama mengisi cekungan kecil buatanmu.'),
        either('Watch how the walkers step around it.', 'Amati bagaimana orang melangkah di sekitarnya.', 'By evening a new bend in the path has formed.', 'Menjelang malam jalan itu sudah berbelok sendiri.'),
      ],
    },
    stone: {
      axis: 1, title: L('The unfinished span', 'Bentang yang belum jadi'),
      text: L('The last arch of a miniature bridge is lost. A child hands you a box of mismatched blocks.', 'Lengkungan terakhir jembatan mini hilang. Seorang anak menyodorkan sekotak balok aneka bentuk.'),
      paths: [
        either('Match the other arches, piece by piece.', 'Tiru lengkungan lain, keping demi keping.', 'A marble rolls across without a bump.', 'Kelereng menggelinding mulus sampai seberang.'),
        either('Build a drawbridge that opens for the moon.', 'Buat jembatan angkat untuk dilalui bulan.', 'At dusk the child lifts it for the first time.', 'Saat senja anak itu mengangkatnya untuk pertama kali.'),
      ],
    },
    dusk: {
      axis: 2, title: L('The last seat', 'Bangku terakhir'),
      text: L('The people of the plain climb a hill to watch the last star of winter. There is a quiet hollow just below them.', 'Orang-orang mendaki bukit untuk melihat bintang terakhir musim dingin. Ada cekungan sunyi tepat di bawah mereka.'),
      paths: [
        either('Keep a silent watch in the hollow.', 'Berjaga dalam diam di cekungan itu.', 'The star lands in a pool no bigger than your palm.', 'Bintang itu jatuh ke genangan sebesar telapak tanganmu.'),
        either('Find a place in the circle at the top.', 'Cari tempat dalam lingkaran di puncak.', 'Someone passes you the end of a very long blanket.', 'Seseorang memberimu ujung selimut yang sangat panjang.'),
      ],
    },
  };

  const D = () => CH.Save.data;
  const valid = value => value === 0 || value === 1;
  const answer = id => valid(D().waystars?.[id]) ? D().waystars[id] : null;
  const count = () => CH.REALMS.filter(r => answer(r.id) !== null).length;
  const sites = [];
  const target = () => sites.find(s => answer(s.r.id) === null && s.r.id === D().guiding);
  const basic = color => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const build = group => {
    const hoop = new THREE.TorusGeometry(1.52, 0.065, 5, 36);
    const gem = new THREE.OctahedronGeometry(0.76, 0);
    const ticks = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 12 }, (_, i) => {
      const a = i * Math.PI / 6;
      return new THREE.Vector3(Math.cos(a) * 1.86, Math.sin(a) * 1.86, 0);
    }));
    CH.REALMS.forEach(r => {
      const a = r.angle;
      const x = Math.sin(a) * 124 + Math.cos(a) * 2.8;
      const z = Math.cos(a) * 124 - Math.sin(a) * 2.8;
      const y = CH.World.height(x, z);
      const g = new THREE.Group();
      g.position.set(x, y + 3.3, z);
      g.rotation.y = a;
      const tint = basic(r.ui);
      const soul = new THREE.Mesh(gem, basic('#fff4d2'));
      soul.scale.set(0.72, 1.42, 0.72);
      const rim = new THREE.Mesh(hoop, tint);
      const corona = new THREE.Points(ticks, new THREE.PointsMaterial({ color: r.ui, size: 0.21 }));
      const base = new THREE.Mesh(hoop, tint);
      base.rotation.x = Math.PI / 2;
      base.position.y = -3.1;
      const petal = new THREE.Mesh(hoop, basic('#fff0b8'));
      g.add(rim, soul, corona, base, petal);
      group.add(g);
      sites.push({ r, x, y, z, g, soul, rim, corona, petal });
    });
  };
  function update(pos) {
    const now = CH.Save.settings.reduceMotion ? 0 : CH.G.uTime.value;
    let nearby;
    for (const s of sites) {
      const d = Math.hypot(pos.x - s.x, pos.z - s.z);
      if (d > 9) s.told = false;
      s.g.visible = d < 158;
      if (!s.g.visible) continue;
      const chosen = answer(s.r.id);
      const answered = chosen !== null;
      s.soul.rotation.y = now * 0.74;
      s.soul.position.y = Math.sin(now * 1.7) * 0.22;
      s.corona.rotation.z = now * 0.09;
      s.petal.visible = answered;
      s.petal.scale.set(chosen ? 0.45 : 1.36, chosen ? 1.58 : 0.58, 1);
      s.petal.rotation.z = chosen ? 0.68 : -0.68;
      s.soul.material.color.set(answered ? s.r.ui : '#fff4d2');
      // Keep the approach clear for a companion waiting on the bridge.
      // Once read, the star stays quiet until the walker has been away.
      if (d < 5.6 && !s.told && Math.abs(pos.y - s.y) < 6) nearby = s;
    }
    return nearby;
  }
  function visit(s, done) {
    const id = s.r.id;
    const q = stories[id];
    const panel = { glyph: id, speaker: s.r.name + '  ·  ' + t(q.title) };
    const aftermath = (first=false) => {
      const p = q.paths[answer(id)];
      CH.UI.panel({ ...panel, text: t(p.result), question: CH.t('starChose', { choice: t(p.text) }),
        note: CH.t('starKept', { n: count() }),
        choices: [{ text: CH.t('keepWalking'), value: 'return' }].concat(first ? [{text:CH.t('gardenHome'),value:'garden'}] : []),
        onChoose(value) {
          s.told = true;
          done();
          if (value==='garden') CH.Garden.suggest(id);
        } });
    };
    if (answer(id) !== null) return aftermath();
    const order = s.r.index % 2 ? [1, 0] : [0, 1];
    CH.UI.panel({ ...panel, text: t(q.text), note: CH.t('starPrompt'),
      choices: order.map(i => ({ text: t(q.paths[i].text), value: i })).concat([{ text: CH.t('starLater'), value: 'later' }]),
      onChoose(value) {
        if (value === 'later') return done();
        if (!valid(value) || answer(id) !== null) return;
        D().waystars[id] = value;
        if (D().guiding === id) D().guiding = null;
        CH.Save.save();
        CH.Audio.resolve();
        if (!CH.Save.settings.reduceMotion) CH.FX.burst(s.g.position, CH.col(s.r.glow), 28, 5, 0.55, 1.1, null, true);
        aftermath(true);
      },
    });
  }
  /* The way to another region: straight there while that line stays on dry land, along the shore when
     that is clearly shorter, else over the Prism island, back along this causeway and then to the foot
     of the right bridge. The Prism is solid, so the way goes round it, never into it.
     `then` is the real goal, for the distance. Null once the goal itself is the way. */
  const SHORE = 150; // from here outwards the land closes all the way round the lake
  let ashore = false;
  function via(pos, r, goal) {
    const rad = Math.hypot(pos.x, pos.z);
    const far = Math.hypot(goal.x, goal.z);
    const here = CH.REALMS[CH.WORLD.sector(pos.x, pos.z)];
    const at = (a, reach) => ({ x: Math.sin(a) * reach, z: Math.cos(a) * reach, then: goal });
    const a = Math.atan2(pos.x, pos.z);
    const turn = Math.atan2(Math.sin(r.angle - a), Math.cos(r.angle - a));
    const land = rad > 118;
    ashore = rad < (ashore ? 40 : 28);
    if (here === r) {
      // From the land to a pier the causeway comes first: beside it is the lake.
      return land && far < 118 && Math.abs(Math.sin(turn)) * rad > 8 ? at(r.angle, Math.max(122, Math.min(rad, 146))) : null;
    }
    if (land) {
      const gx = goal.x - pos.x, gz = goal.z - pos.z;
      const k = Math.max(0, Math.min(1, -(pos.x * gx + pos.z * gz) / (gx * gx + gz * gz)));
      if (Math.hypot(pos.x + gx * k, pos.z + gz * k) > SHORE - 4) return null;
      const round = Math.abs(rad - SHORE) + SHORE * Math.abs(turn) + Math.abs(far - SHORE);
      if (round < 0.8 * (rad + far - 36)) {
        // Off the causeway first, then a little ahead along the shore, again and again.
        const ahead = rad < SHORE - 8 ? 0 : Math.acos(Math.min(1, SHORE / rad)) + 0.24;
        return at(a + Math.sign(turn) * Math.min(Math.abs(turn), ahead), SHORE + 2);
      }
    }
    if (!ashore) return { ...at(here.angle, rad > 127 ? 119 : 22), hub: true };
    const foot = at(r.angle, 30);
    const dx = foot.x - pos.x, dz = foot.z - pos.z;
    const reach = Math.hypot(dx, dz);
    // How far the straight line passes from the middle, and on which side.
    const miss = (pos.x * dz - pos.z * dx) / reach;
    if (Math.abs(miss) < 7 && pos.x * dx + pos.z * dz < 0) {
      const side = miss < 0 ? -11 : 11;
      return { x: dz / reach * side, z: -dx / reach * side, then: goal };
    }
    return foot;
  }
  CH.Waystars = { stories, answer, count, sites, target, build, update, visit, via };
})();
