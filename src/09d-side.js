/* Chromatica side stories (the rest of docs/GDD-MVP.md): a thing only a Lens shows in every road moment, three side
   quests, a heart-to-heart with each companion, the Murk after a lost encounter, and the Journal. */
(() => {
  'use strict';
  const CH = window.CH;
  const U = CH.U;
  const K = CH.Colours;
  const L = K.L;
  const Q = CH.Quest;
  const $ = (id) => document.getElementById(id);
  const tx = (o) => (o && o[CH.lang()] !== undefined ? o[CH.lang()] : o);
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const D = () => CH.Save.data;

  /* ---------- one thing in every road moment that only a Lens shows ---------- */
  const LENS_LINES = {
    3: ['rose', L('Through the Rose Lens: the foreman\'s hands are shaking. The worker on the ground is his son.', 'Melalui Lensa Rose: tangan sang mandor gemetar. Pekerja yang tumbang itu anaknya sendiri.')],
    4: ['rose', L('Through the Rose Lens: Cinder is not afraid of the captain. She is afraid of letting him down.', 'Melalui Lensa Rose: Cinder tidak takut pada sang kapten. Ia takut mengecewakannya.')],
    5: ['cerulean', L('Through the Cerulean Lens: the cracks follow the old lava seams. The left edge will hold; the right will not.', 'Melalui Lensa Cerulean: retakannya mengikuti alur lava lama. Tepi kiri akan bertahan; tepi kanan tidak.')],
    6: ['ember', L('Through the Ember Lens: one young worker is mouthing other words. She wrote a verse of her own and never dared to sing it.', 'Melalui Lensa Ember: seorang pekerja muda menggumamkan kata-kata lain. Ia menulis baitnya sendiri dan tak pernah berani menyanyikannya.')],
    7: ['cerulean', L('Through the Cerulean Lens: the logbook on his desk. Forty-one days without a break, and more accidents every week.', 'Melalui Lensa Cerulean: buku catatan di mejanya. Empat puluh satu hari tanpa istirahat, dan kecelakaan bertambah setiap minggu.')],
    8: ['rose', L('Through the Rose Lens: Cinder keeps looking at the cold forge, then at you. She does not know how to be off duty, and she would like company.', 'Melalui Lensa Rose: Cinder terus memandang tungku yang dingin, lalu memandangmu. Ia tak tahu cara bersantai, dan ia ingin ditemani.')],
    9: ['ember', L('Through the Ember Lens: a clerk at the back has a stamped order in her pocket. She needs one push to put it on the table.', 'Melalui Lensa Ember: seorang juru tulis di belakang menyimpan perintah yang sudah dicap di sakunya. Ia hanya butuh satu dorongan untuk meletakkannya di meja.')],
    10: ['cerulean', L('Through the Cerulean Lens: Kestrel\'s model is sound. The missing 19 percent is a gauge upriver that nobody has read in years.', 'Melalui Lensa Cerulean: model Kestrel benar. Sembilan belas persen yang kurang itu adalah alat ukur di hulu yang bertahun-tahun tak dibaca siapa pun.')],
    11: ['rose', L('Through the Rose Lens: the archivist cannot look away from the record. Someone she loved is named in it.', 'Melalui Lensa Rose: sang pengarsip tak bisa mengalihkan pandangan dari catatan itu. Seseorang yang ia cintai disebut di dalamnya.')],
    12: ['cerulean', L('Through the Cerulean Lens: the six years were never one study. They were six studies, each started again from nothing.', 'Melalui Lensa Cerulean: enam tahun itu tak pernah satu kajian. Itu enam kajian, masing-masing dimulai lagi dari nol.')],
    13: ['cerulean', L('Through the Cerulean Lens: they want the same sandbags, in a different order. The argument is smaller than it sounds.', 'Melalui Lensa Cerulean: mereka menginginkan karung pasir yang sama, hanya urutannya berbeda. Perdebatan itu lebih kecil daripada kedengarannya.')],
    14: ['rose', L('Through the Rose Lens: the Chief Measurer stands alone at the high-water line, one hand on a name scratched into the wall.', 'Melalui Lensa Rose: Kepala Pengukur berdiri sendirian di garis air tertinggi, satu tangannya menyentuh nama yang tergores di dinding.')],
    15: ['rose', L('Through the Rose Lens: threads run between the two houses under the feud: children who play together, an old woman who sets out two cups every evening.', 'Melalui Lensa Rose: benang-benang terentang di antara kedua rumah di bawah perseteruan itu: anak-anak yang bermain bersama, seorang nenek yang menyiapkan dua cangkir setiap sore.')],
    16: ['rose', L('Through the Rose Lens: when she says "they", she looks at one house only, and her voice softens. She never stopped caring for someone there.', 'Melalui Lensa Rose: saat ia berkata "mereka", ia hanya memandang satu rumah, dan suaranya melembut. Ia tak pernah berhenti menyayangi seseorang di sana.')],
    17: ['ember', L('Through the Ember Lens: a boy from each family is edging towards the middle. Both are waiting for one brave first step.', 'Melalui Lensa Ember: seorang anak dari tiap keluarga beringsut ke tengah. Keduanya menunggu satu langkah pertama yang berani.')],
    18: ['rose', L('Through the Rose Lens: the letter has been written many times. Every version starts the same way: "I am not choosing sides. I am choosing you."', 'Melalui Lensa Rose: surat itu sudah ditulis berkali-kali. Setiap versinya dimulai dengan cara yang sama: "Aku tidak memilih pihak. Aku memilihmu."')],
    19: ['cerulean', L('Through the Cerulean Lens: the deed and the boundary stone disagree by exactly one row. The stone was moved after the deed was signed.', 'Melalui Lensa Cerulean: akta dan batu batas berbeda tepat satu barisan. Batunya dipindahkan setelah akta ditandatangani.')],
    20: ['ember', L('Through the Ember Lens: Briar\'s hands are cold. She needs someone to stand close and say: go on.', 'Melalui Lensa Ember: tangan Briar dingin. Ia butuh seseorang berdiri di dekatnya dan berkata: ayo.')],
  };

  /* ---------- side quests and the people in them ---------- */
  const PEOPLE = {
    sena: { name: L('Quill, the cartographer', 'Quill, si pembuat peta'), region: 'ember', r: 206, off: -17, glow: '#ffc25e', prop: 'map' },
    arka: { name: L('Flint, a witness', 'Flint, seorang saksi'), region: 'cerulean', r: 196, off: 16, glow: '#7fd0ff', prop: 'ledger' },
    laras: { name: L('Wren, who lost her husband', 'Wren, yang kehilangan suaminya'), region: 'cerulean', r: 196, off: 23, glow: '#ff8fb0', prop: 'bowed' },
    keeper: { name: L('the bell keeper', 'penjaga lonceng'), region: 'rose', r: 204, off: -18, glow: '#a49bff', prop: 'staff' },
  };
  const SIDE = {
    map: {
      title: L('The Unfinished Map', 'Peta yang Belum Selesai'), colour: 'ray',
      intro: L('Quill unrolls a map of Emberfall with three blank places on it. "I am too old for those climbs now. Stand on each blank place for me and tell me what you see. The map has waited forty years; it can wait for you."',
        'Quill membentangkan peta Emberfall yang punya tiga tempat kosong. "Aku sudah terlalu tua untuk mendaki ke sana. Berdirilah di setiap tempat kosong itu untukku dan ceritakan apa yang kamu lihat. Peta ini sudah menunggu empat puluh tahun; ia bisa menunggumu."'),
      end: L('Quill fills in the last blank place and holds the map up to the light. "A pass nobody has walked, and a spring nobody has named. The map was never finished because nobody went."',
        'Quill mengisi tempat kosong terakhir dan mengangkat petanya ke arah cahaya. "Celah yang belum pernah dilalui, dan mata air yang belum bernama. Peta ini tak pernah selesai karena tak ada yang pergi ke sana."'),
      marks: [[300, 46], [395, -44], [468, 14]],
    },
    stories: {
      title: L('Two True Stories', 'Dua Cerita yang Sama-sama Benar'), colour: null,
      arka: L('Flint grips his ledger. "The east gate was open the night of the old flood. I saw it with my own eyes. Somebody left it open, and the water came through."',
        'Flint menggenggam buku catatannya. "Gerbang timur terbuka pada malam banjir lama itu. Aku melihatnya dengan mataku sendiri. Ada yang membiarkannya terbuka, dan air masuk lewat sana."'),
      arkaLens: ['cerulean', L('Through the Cerulean Lens: the gate\'s own log agrees with him. It stood open for one hour that night, by order of the Council.', 'Melalui Lensa Cerulean: catatan gerbang itu sendiri setuju dengannya. Gerbang itu terbuka satu jam malam itu, atas perintah Dewan.')],
      laras: L('Wren does not look up. "My husband drowned in the low town. No bell rang and nobody came to warn us. They talk about the gate. It was the silence."',
        'Wren tidak mengangkat wajahnya. "Suamiku tenggelam di kota bawah. Tak ada lonceng berbunyi dan tak ada yang datang memperingatkan kami. Mereka membicarakan gerbang. Yang membunuhnya adalah kesunyian."'),
      larasLens: ['rose', L('Through the Rose Lens: under the anger is a fear that the story will be told without his name in it.', 'Melalui Lensa Rose: di balik amarahnya ada ketakutan bahwa cerita itu akan diceritakan tanpa menyebut namanya.')],
      decide: L('Both of them are telling the truth. The archivist has room for one entry tonight, and she asks you what it should say.',
        'Keduanya mengatakan yang sebenarnya. Pengarsip hanya punya ruang untuk satu catatan malam ini, dan ia bertanya padamu apa isinya.'),
      options: [
        ['teal', L('Write both stories, side by side.', 'Tulis kedua cerita, berdampingan.')],
        ['cerulean', L('Write the facts: the gate, the hour, the order.', 'Tulis faktanya: gerbang, jamnya, perintahnya.')],
        ['rose', L('Write his name first, then the facts.', 'Tulis namanya dulu, baru faktanya.')],
      ],
      end: L('The entry is written. Flint and Wren read it together, standing closer than before.', 'Catatannya ditulis. Flint dan Wren membacanya bersama, berdiri lebih dekat daripada sebelumnya.'),
    },
    bell: {
      title: L('The Quiet Bell', 'Lonceng yang Sunyi'), colour: 'dusk',
      intro: L('The bell keeper rests a hand on the old bell. "It rings for everyone the valley loses. Once, it did not. Someone was buried without it, and nobody will say where. Find them, and I will let you ring it."',
        'Penjaga lonceng meletakkan tangannya di lonceng tua itu. "Lonceng ini berbunyi untuk setiap orang yang hilang dari lembah ini. Sekali, ia tidak berbunyi. Ada yang dimakamkan tanpanya, dan tak ada yang mau bilang di mana. Temukan mereka, dan aku akan membiarkanmu membunyikannya."'),
      end: L('The bell\'s voice rolls down the valley and back. "Everyone heard that," says the keeper. "Whoever brings the flowers will know they are not alone anymore."',
        'Suara lonceng bergulung menuruni lembah lalu kembali. "Semua orang mendengarnya," kata penjaga lonceng. "Siapa pun yang membawa bunga itu akan tahu bahwa ia tak sendirian lagi."'),
      grave: [292, -46],
    },
  };

  /* ---------- a heart-to-heart with each companion, once their road is walked and they trust you ---------- */
  const SCENE_TRUST = 55;
  const SCENES = {
    bara: {
      text: L('Cinder sits on a warm rock and turns her hammer over in her hands. "I took the day. The one I asked you about. I did nothing at all, and the forges did not fall down." She laughs, a little embarrassed. "Is that strange?"',
        'Cinder duduk di atas batu yang hangat dan memutar-mutar palunya. "Aku mengambil hari itu. Yang dulu kutanyakan padamu. Aku tidak melakukan apa-apa, dan tungku-tungku tidak runtuh." Ia tertawa, sedikit malu. "Aneh, ya?"'),
      options: [
        [4, L('"It\'s not strange. It\'s rest."', '"Tidak aneh. Itu namanya istirahat."')],
        [3, L('"Put the next one in the shift plan."', '"Masukkan hari berikutnya ke jadwal giliran."')],
        [6, L('"What did doing nothing feel like?"', '"Seperti apa rasanya tidak melakukan apa-apa?"')],
      ],
      reply: L('Cinder grins. "Next time, you take a day too. I will make sure of it."', 'Cinder menyeringai. "Lain kali, kamu juga ambil satu hari. Akan kupastikan."'),
    },
    tirta: {
      text: L('Kestrel unfolds a new chart, then folds it again. "I was right about the levee. Eighty percent was enough." A pause. "I still wish I had been sure."',
        'Kestrel membuka grafik baru, lalu melipatnya lagi. "Aku benar soal tanggul itu. Delapan puluh persen sudah cukup." Jeda sejenak. "Aku tetap berharap waktu itu aku yakin."'),
      options: [
        [6, L('"Nobody is ever sure. You acted anyway."', '"Tak ada yang pernah benar-benar yakin. Kamu tetap bertindak."')],
        [3, L('"Next time, read the gauge upriver first."', '"Lain kali, baca dulu alat ukur di hulu."')],
        [5, L('"What would being sure have changed?"', '"Apa yang akan berubah kalau kamu yakin?"')],
      ],
      reply: L('Kestrel almost smiles. "Eighty percent sure that I trust you. That is a lot, for me."', 'Kestrel hampir tersenyum. "Delapan puluh persen yakin bahwa aku percaya padamu. Itu banyak, untukku."'),
    },
    kasih: {
      text: L('Briar finds you after the wedding lanterns go out. "Both families came. My grandmother danced with his." She is quiet for a while. "I thought love meant holding on. Maybe it means opening your hand."',
        'Briar menemuimu setelah lentera pernikahan padam. "Kedua keluarga datang. Nenekku berdansa dengan neneknya." Ia diam sejenak. "Kukira cinta berarti menggenggam erat. Mungkin artinya membuka tangan."'),
      options: [
        [5, L('"Both, at different times."', '"Keduanya, di waktu yang berbeda."')],
        [4, L('"You held on to the right thing."', '"Kamu menggenggam hal yang tepat."')],
        [6, L('Say nothing, and stay.', 'Tidak berkata apa-apa, dan tetap di sana.')],
      ],
      reply: L('Briar leans on your shoulder for a moment. "Thank you for never choosing for me."', 'Briar bersandar di bahumu sejenak. "Terima kasih karena tak pernah memilihkan untukku."'),
    },
  };
  const HOME = { bara: 'ember', tirta: 'cerulean', kasih: 'rose' };

  const S = (CH.Side = { LENS_LINES, PEOPLE, SIDE, SCENES, SCENE_TRUST, people: {}, marks: [], grave: null, bell: null, murk: 0 });
  const compName = (id) => K.COMPANIONS.find((c) => c.id === id).name;
  const lensName = (l) => CH.t('lensName', { c: K.C[l].name });
  const side = (id) => D().side[id] || (D().side[id] = {});
  const small = (c) => {
    const d = D();
    d.small[c] = (d.small[c] || 0) + 1;
  };

  /* ---------- Lens lines ---------- */
  S.lensLine = (mi) => {
    const e = LENS_LINES[mi];
    if (!e || !Q.owned(e[0])) return null;
    return { lens: e[0], name: lensName(e[0]), text: tx(e[1]), hex: K.C[e[0]].hex, ui: CH.realmById(e[0]).ui };
  };
  S.sawLine = (mi) => {
    const d = D();
    if (!d.lensSeen.includes(mi)) d.lensSeen.push(mi);
    CH.Save.save();
  };
  const lensHtml = (lens, text) => '<span class="lens-line" style="--lc:' + CH.realmById(lens).ui + '">' + esc(text) + '</span>';
  S.lensHtml = lensHtml;

  /* ---------- the world: people, survey marks, a forgotten grave, the bell ---------- */
  const spot = (realm, r, off) => {
    const sa = Math.sin(realm.angle);
    const ca = Math.cos(realm.angle);
    let best = null;
    for (let k = 0; k < 45; k++) {
      const rr = r + ((k % 5) - 2) * 5;
      const oo = off + Math.sign(off || 1) * Math.floor(k / 5) * 3;
      const x = sa * rr + ca * oo;
      const z = ca * rr - sa * oo;
      const h = CH.World.height(x, z);
      const slope = Math.abs(CH.World.height(x + 3, z) - h) + Math.abs(CH.World.height(x, z + 3) - h);
      const score = (h < CH.WORLD.sea + 1.5 ? 50 : 0) + (CH.World.free(x, z, 4) ? 0 : 30) + slope;
      if (!best || score < best.score) best = { x, z, h, score };
      if (score < 1) break;
    }
    return best;
  };
  const PROPS = {
    map: (M, m, g) => {
      const roll = new THREE.Mesh(M.bary(new THREE.CylinderGeometry(0.12, 0.12, 0.95, 8)), m);
      roll.position.set(0.62, 1.45, 0.25);
      roll.rotation.z = Math.PI / 2.4;
      g.add(roll);
    },
    ledger: (M, m, g) => {
      const book = new THREE.Mesh(M.bary(new THREE.BoxGeometry(0.55, 0.1, 0.72), true), m);
      book.position.set(0.6, 1.4, 0.35);
      book.rotation.x = -0.5;
      g.add(book);
    },
    bowed: (M, m, g) => {
      g.children[1].position.z = 0.16;
      g.children[1].position.y -= 0.08;
    },
    staff: (M, m, g) => {
      const staff = new THREE.Mesh(M.bary(new THREE.CylinderGeometry(0.05, 0.05, 3.1, 5)), m);
      staff.position.set(0.75, 1.55, 0);
      g.add(staff);
    },
  };
  const figure = (group, glow, prop) => {
    const M = CH.Mat;
    const m = M.edge({ color: glow, glow: 2.1, fres: 1, fill: '#0c0a14' });
    const g = new THREE.Group();
    const body = new THREE.Mesh(M.bary(new THREE.ConeGeometry(0.75, 2.1, 6)), m);
    body.position.y = 1.05;
    const head = new THREE.Mesh(M.bary(new THREE.IcosahedronGeometry(0.34, 0)), M.edge({ color: '#ffffff', glow: 2.4, fres: 1.2, fill: glow }));
    head.position.y = 2.35;
    g.add(body, head);
    PROPS[prop](M, m, g);
    group.add(g);
    return g;
  };
  S.build = (group) => {
    const M = CH.Mat;
    Object.keys(PEOPLE).forEach((id) => {
      const p = PEOPLE[id];
      const realm = CH.realmById(p.region);
      const s = spot(realm, p.r, p.off);
      const g = figure(group, p.glow, p.prop);
      g.position.set(s.x, s.h, s.z);
      g.rotation.y = Math.atan2(-s.x, -s.z);
      CH.World.addCollider(s.x, s.z, 0.8, s.h + 2.3);
      S.people[id] = { id, g, x: s.x, z: s.z, y: s.h, base: s.h };
    });

    /* three blank places on Quill's map */
    const ember = CH.realmById('ember');
    const flagMat = M.edge({ color: '#ffc25e', glow: 2.6, fres: 1, fill: '#1a1206' });
    SIDE.map.marks.forEach(([r, off], i) => {
      const s = spot(ember, r, off);
      const g = new THREE.Group();
      const pole = new THREE.Mesh(M.bary(new THREE.CylinderGeometry(0.08, 0.08, 5, 5)), flagMat);
      pole.position.y = 2.5;
      const flag = new THREE.Mesh(M.bary(new THREE.ConeGeometry(0.55, 1.1, 3)), flagMat);
      flag.position.set(0.5, 4.5, 0);
      flag.rotation.z = -Math.PI / 2;
      g.add(pole, flag);
      g.position.set(s.x, s.h, s.z);
      g.visible = false;
      group.add(g);
      S.marks.push({ i, g, flag, x: s.x, z: s.z, y: s.h });
    });

    /* the grave the valley forgot: only the Rose Lens shows it, until it is found */
    const rose = CH.realmById('rose');
    const gs = spot(rose, SIDE.bell.grave[0], SIDE.bell.grave[1]);
    const gmat = M.edge({ color: CH.realmById('rose').glow, glow: 2.4, fres: 1.2, fill: '#140a10', transparent: true, opacity: 0, noFog: true });
    const grave = new THREE.Group();
    const stone = new THREE.Mesh(M.bary(new THREE.BoxGeometry(1.3, 0.8, 0.4), true), gmat);
    stone.position.y = 0.4;
    grave.add(stone);
    for (let f = 0; f < 3; f++) {
      const bloom = new THREE.Mesh(M.bary(new THREE.OctahedronGeometry(0.18, 0)), gmat);
      bloom.position.set(-0.4 + f * 0.4, 0.15, 0.55);
      grave.add(bloom);
    }
    grave.position.set(gs.x, gs.h, gs.z);
    grave.visible = false;
    group.add(grave);
    S.grave = { g: grave, mat: gmat, x: gs.x, z: gs.z, y: gs.h };

    /* the bell, beside its keeper */
    const k = S.people.keeper;
    const bmat = M.edge({ color: '#a49bff', glow: 2.2, fres: 1, fill: '#0d0b1a', restore: true, restoreU: CH.World.restoreU[rose.index] });
    const bell = new THREE.Group();
    [-1.6, 1.6].forEach((dx) => {
      const post = new THREE.Mesh(M.bary(new THREE.BoxGeometry(0.25, 4.6, 0.25), true), bmat);
      post.position.set(dx, 2.3, 0);
      bell.add(post);
    });
    const beam = new THREE.Mesh(M.bary(new THREE.BoxGeometry(3.6, 0.25, 0.25), true), bmat);
    beam.position.y = 4.6;
    const swing = new THREE.Group();
    swing.position.y = 4.5;
    // Normalize the authored bell to the old mouth width. Hang its top loop from
    // the original swing; the keeper quest, glow and animation stay authoritative.
    const casting = CH.bellGeometry();
    casting.computeBoundingBox();
    const bounds = casting.boundingBox;
    const fit = 1.6 / (bounds.max.x - bounds.min.x);
    const cup = new THREE.Mesh(M.bary(casting, true), bmat);
    cup.name = 'Keeper bell';
    cup.scale.setScalar(fit);
    cup.position.y = -bounds.max.y * fit;
    casting.dispose();
    swing.add(cup);
    bell.add(beam, swing);
    const ba = Math.atan2(k.x, k.z) + Math.PI / 2;
    bell.position.set(k.x + Math.sin(ba) * 3.4, CH.World.height(k.x + Math.sin(ba) * 3.4, k.z + Math.cos(ba) * 3.4), k.z + Math.cos(ba) * 3.4);
    bell.rotation.y = ba;
    group.add(bell);
    CH.World.addCollider(bell.position.x, bell.position.z, 1.0, bell.position.y + 4.7);
    S.bell = { g: bell, swing, x: bell.position.x, z: bell.position.z, y: bell.position.y, ring: 0 };

    S.buildLandmarks(group);

    /* the Rose Lens shows bonds: threads from you to everyone near you */
    const tgeo = new THREE.BufferGeometry();
    tgeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(THREADS * SEGS * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage));
    S.threads = new THREE.LineSegments(tgeo, new THREE.LineBasicMaterial({ color: CH.col(CH.realmById('rose').glow).multiplyScalar(2.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    S.threads.frustumCulled = false;
    S.threads.visible = false;
    /* beads of light along each thread, so it reads from far away */
    S.beads = new THREE.Points(tgeo, new THREE.PointsMaterial({ color: CH.col('#ffc2d4').multiplyScalar(1.8), size: 0.32, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    S.beads.frustumCulled = false;
    S.threads.add(S.beads);
    group.add(S.threads);
  };
  const THREADS = 8;
  const SEGS = 7;

  /* the threads follow whoever is near; the Ember Lens raises sparks around you */
  const bondTargets = () => {
    const P = CH.Player.pos;
    const out = [];
    const add = (x, y, z) => {
      if (out.length < THREADS && Math.hypot(x - P.x, z - P.z) < 45) out.push([x, y, z]);
    };
    Object.values(Q.figures).forEach((f) => f.g.visible && add(f.g.position.x, f.g.position.y + 1.7, f.g.position.z));
    Object.values(S.people).forEach((p) => add(p.x, p.base + 1.7, p.z));
    Object.values(Q.shadows || {}).forEach((s) => s.g.visible && add(s.x, s.y + 1.9, s.z));
    return out;
  };
  const updateLensSights = (dt, exploring) => {
    const P = CH.Player;
    const t = CH.G.uTime.value;
    const rv = Q.vis.rose;
    S.threads.visible = rv > 0.01;
    if (S.threads.visible) {
      const targets = bondTargets();
      const pos = S.threads.geometry.attributes.position;
      let v = 0;
      targets.forEach(([x, y, z], k) => {
        const sx = P.pos.x;
        const sy = P.pos.y + 1.6;
        const sz = P.pos.z;
        const len = Math.hypot(x - sx, z - sz);
        let px = sx;
        let py = sy;
        let pz = sz;
        for (let s = 1; s <= SEGS; s++) {
          const f = s / SEGS;
          const sag = Math.sin(f * Math.PI) * (len * 0.05 + 0.25 * Math.sin(t * 1.8 + k * 1.3));
          const nx = sx + (x - sx) * f;
          const ny = sy + (y - sy) * f - sag;
          const nz = sz + (z - sz) * f;
          pos.setXYZ(v++, px, py, pz);
          pos.setXYZ(v++, nx, ny, nz);
          px = nx;
          py = ny;
          pz = nz;
        }
      });
      S.threads.geometry.setDrawRange(0, v);
      pos.needsUpdate = true;
      S.threads.material.opacity = rv * 0.85;
      S.beads.material.opacity = rv * (0.7 + 0.3 * Math.sin(t * 3));
      S.bonds = targets.length;
    } else S.bonds = 0;
    if (exploring && Q.vis.ember > 0.5) {
      S.sparkT = (S.sparkT || 0) - dt;
      if (S.sparkT <= 0) {
        S.sparkT = 0.22;
        const a = Math.random() * Math.PI * 2;
        CH.FX.burst(new THREE.Vector3(P.pos.x + Math.sin(a) * 1.4, P.pos.y + 0.4, P.pos.z + Math.cos(a) * 1.4), CH.col('#ff9a4a'), 4, 2.4, 0.35, 0.9, null, true);
      }
    }
  };

  /* ---------- a landmark for each of the nine other regions, grey until its spirit wakes ---------- */
  const LANDMARKS = {
    ray: (M, m, g) => {
      const arch = new THREE.Mesh(M.bary(new THREE.TorusGeometry(20, 0.7, 6, 48, Math.PI)), m);
      g.add(arch);
      const rays = new THREE.InstancedMesh(M.bary(new THREE.BoxGeometry(0.5, 9, 0.5), true), m, 7);
      const o = new THREE.Object3D();
      for (let k = 0; k < 7; k++) {
        const a = (k / 6) * Math.PI;
        o.position.set(Math.cos(a) * 27, Math.sin(a) * 27, 0);
        o.rotation.set(0, 0, a - Math.PI / 2);
        o.updateMatrix();
        rays.setMatrixAt(k, o.matrix);
      }
      g.add(rays);
      return 0;
    },
    citrine: (M, m, g) => {
      const hex = new THREE.InstancedMesh(M.bary(new THREE.CylinderGeometry(1, 1, 1, 6), true), m, 6);
      const o = new THREE.Object3D();
      let y = 0;
      for (let k = 0; k < 6; k++) {
        const r = 9 - k * 1.3;
        const h = 6 - k * 0.5;
        o.position.set(0, y + h / 2, 0);
        o.scale.set(r, h, r);
        o.rotation.set(0, k * 0.26, 0);
        o.updateMatrix();
        hex.setMatrixAt(k, o.matrix);
        y += h;
      }
      g.add(hex);
      return 9;
    },
    bloom: (M, m, g) => {
      const stalk = new THREE.Mesh(M.bary(new THREE.CylinderGeometry(0.6, 1.1, 26, 6)), m);
      stalk.position.y = 13;
      const petals = new THREE.InstancedMesh(M.bary(new THREE.IcosahedronGeometry(1, 0)), m, 8);
      const o = new THREE.Object3D();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        o.position.set(Math.sin(a) * 7, 27, Math.cos(a) * 7);
        o.rotation.set(0.5, a, 0);
        o.scale.set(3.2, 0.6, 6);
        o.updateMatrix();
        petals.setMatrixAt(k, o.matrix);
      }
      const heart = new THREE.Mesh(M.bary(new THREE.IcosahedronGeometry(3, 0)), m);
      heart.position.y = 27;
      g.add(stalk, petals, heart);
      return 1.5;
    },
    violet: (M, m, g) => {
      const crystal = new THREE.Mesh(M.bary(new THREE.OctahedronGeometry(1, 0)), m);
      crystal.scale.set(6, 14, 6);
      crystal.position.y = 26;
      const halo = new THREE.Mesh(M.bary(new THREE.TorusGeometry(12, 0.3, 4, 48)), m);
      halo.position.y = 26;
      halo.rotation.x = Math.PI / 2.4;
      g.add(crystal, halo);
      return 0;
    },
    indigo: (M, m, g) => {
      const ring = new THREE.Mesh(M.bary(new THREE.TorusGeometry(15, 0.8, 6, 48)), m);
      ring.position.y = 22;
      const iris = new THREE.Mesh(M.bary(new THREE.CircleGeometry(7, 24)), m);
      iris.position.y = 22;
      const pupil = new THREE.Mesh(M.bary(new THREE.IcosahedronGeometry(2.6, 1)), m);
      pupil.position.set(0, 22, 0.6);
      g.add(ring, iris, pupil);
      return 0;
    },
    teal: (M, m, g) => {
      const dome = new THREE.Mesh(M.bary(new THREE.SphereGeometry(9, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2)), m);
      dome.position.y = 22;
      const tent = new THREE.InstancedMesh(M.bary(new THREE.CylinderGeometry(0.25, 0.08, 16, 5)), m, 8);
      const o = new THREE.Object3D();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        o.position.set(Math.sin(a) * 6, 14, Math.cos(a) * 6);
        o.rotation.set(Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15);
        o.updateMatrix();
        tent.setMatrixAt(k, o.matrix);
      }
      g.add(dome, tent);
      return 0;
    },
    jade: (M, m, g) => {
      const trunk = new THREE.Mesh(M.bary(new THREE.CylinderGeometry(1, 2.2, 18, 7)), m);
      trunk.position.y = 9;
      const leaves = new THREE.InstancedMesh(M.bary(new THREE.OctahedronGeometry(1, 0)), m, 10);
      const o = new THREE.Object3D();
      for (let k = 0; k < 10; k++) {
        const a = k * 2.4;
        const r = 3 + (k % 3) * 3;
        o.position.set(Math.sin(a) * r, 18 + (k % 4) * 3, Math.cos(a) * r);
        o.rotation.set(0.3 * (k % 2), a, 0.2);
        o.scale.set(1.6, 4.5, 1.6);
        o.updateMatrix();
        leaves.setMatrixAt(k, o.matrix);
      }
      g.add(trunk, leaves);
      return 2.5;
    },
    stone: (M, m, g) => {
      const blocks = new THREE.InstancedMesh(M.bary(new THREE.BoxGeometry(1, 1, 1), true), m, 3);
      const o = new THREE.Object3D();
      [[-8, 15, 4, 30, 5], [8, 15, 4, 30, 5], [0, 32, 24, 4, 6]].forEach(([x, y, sx, sy, sz], k) => {
        o.position.set(x, y, 0);
        o.scale.set(sx, sy, sz);
        o.updateMatrix();
        blocks.setMatrixAt(k, o.matrix);
      });
      g.add(blocks);
      return 0;
    },
    dusk: (M, m, g) => {
      const stones = new THREE.InstancedMesh(M.bary(new THREE.BoxGeometry(1, 1, 1), true), m, 9);
      const o = new THREE.Object3D();
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2;
        o.position.set(Math.sin(a) * 12, 4, Math.cos(a) * 12);
        o.rotation.set(0, a, 0);
        o.scale.set(2, 8 + (k % 3) * 2, 1.2);
        o.updateMatrix();
        stones.setMatrixAt(k, o.matrix);
      }
      const moon = new THREE.Mesh(M.bary(new THREE.IcosahedronGeometry(5, 1)), m);
      moon.position.y = 24;
      g.add(stones, moon);
      return 0;
    },
  };
  /* Echoes are decisions made on foot, not another dialogue quiz. The two
     coloured notes are also distinguished by their silhouettes and labels. */
  const refrain = (hue, en, id, outcome, hasil) => ({ hue, title: L(en, id), after: L(outcome, hasil) });
  const tale = (name, title, judul, en, id, diamond, circle) => ({
    name, place: L(title, judul), voice: L(en, id), notes: [diamond, circle],
  });
  const ECHOES = {
    ray: tale('Ila', 'Sunrise Gate', 'Gerbang Fajar',
      'I keep the dawn bell. The fishing boats are late, but my brother has finally fallen asleep. The bell is right above his bed.',
      'Aku penjaga lonceng fajar. Perahu nelayan belum pulang, tetapi adikku baru bisa tidur. Loncengnya tepat di atas ranjangnya.',
      refrain('ember', 'Ring out to sea', 'Bunyikan ke laut',
        'He woke up cross. Then the boats rang back, one by one, and he counted them all.',
        'Ia bangun dengan kesal. Lalu perahu membalas satu per satu, dan ia menghitung semuanya.'),
      refrain('rose', 'Hang a window light', 'Pasang lampu di jendela',
        'One light was too faint. Then every window on the hill answered ours.',
        'Satu lampu terlalu redup. Lalu semua jendela di bukit ikut menyala.')),
    citrine: tale('Beni', 'Honey Spire', 'Menara Madu',
      'The bees always fly the same loop. Today one drew a crooked line in the air. The hive is hungry. Do we follow it?',
      'Lebah selalu terbang memutar. Hari ini satu lebah menggambar garis berkelok di udara. Sarang kami lapar. Haruskah kita mengikutinya?',
      refrain('teal', 'Follow the stray', 'Ikuti si pengelana',
        'The line led to a kitchen garden. The cook trades our honey for a bed of mint.',
        'Garis itu berakhir di kebun dapur. Juru masak menukar madu kami dengan satu petak mint.'),
      refrain('stone', 'Feed the hive first', 'Dahulukan sarang',
        'We opened the winter stores. By morning six bees knew the crooked dance.',
        'Kami membuka persediaan musim dingin. Paginya, enam lebah sudah hafal tarian itu.')),
    bloom: tale('Mira', 'Great Bloom', 'Bunga Agung',
      'My mother planted this flower for a wedding that never came. It has opened at last. Everyone is asking for a petal.',
      'Ibu menanam bunga ini untuk pernikahan yang tak pernah terjadi. Akhirnya ia mekar. Semua orang meminta kelopaknya.',
      refrain('jade', 'Share the petals', 'Bagikan kelopak',
        'No two homes made the same dye. The street looks like a single quilt.',
        'Setiap rumah membuat warna berbeda. Jalan kami tampak seperti sehelai selimut perca.'),
      refrain('dusk', 'Keep it whole', 'Biarkan utuh',
        'At night its reflection fills the empty square. Mother comes to sit there now.',
        'Malam hari pantulannya memenuhi alun-alun yang kosong. Kini Ibu sering duduk di sana.')),
    violet: tale('Daru', 'Storm Crystal', 'Kristal Badai',
      'Lightning wrote a tune into the crystal. I can sing it once before it fades. The last bar terrifies me.',
      'Petir menulis lagu di kristal. Aku bisa menyanyikannya sekali sebelum menghilang. Birama terakhir membuatku takut.',
      refrain('indigo', 'Keep the silence', 'Sisakan hening',
        'A flock of swifts filled the missing bar. Daru kept a place for them in the score.',
        'Sekawanan walet mengisi birama yang kosong. Daru menyisakan tempat bagi mereka di partitur.'),
      refrain('ray', 'Sing it together', 'Bernyanyi bersama',
        'We missed the high note and laughed. The next storm began with our laugh.',
        'Nada tinggi kami meleset dan kami tertawa. Badai berikutnya dimulai dengan tawa kami.')),
    indigo: tale('Uma', 'Watching Ring', 'Cincin Penjaga',
      'A star has slipped out of the chart. My apprentice insists the chart is wrong. I drew it when I was her age.',
      'Sebuah bintang keluar dari peta. Muridku bersikeras petanya yang salah. Aku menggambarnya saat seumur dia.',
      refrain('cerulean', 'Measure the sky', 'Ukur langit',
        'The ring leans by a finger. Two generations of observers sign the correction.',
        'Cincin itu miring selebar jari. Dua generasi pengamat menandatangani koreksinya.'),
      refrain('violet', 'Draw a second sky', 'Gambar langit kedua',
        'Held up together, the charts show a bird with one wing in each year.',
        'Saat ditumpuk, kedua peta membentuk burung dengan satu sayap di tiap tahun.')),
    teal: tale('Lio', 'Lantern Jelly', 'Ubur-Ubur Lentera',
      'I take this lantern to sea. Tonight it tugged the rope west. Home is east. I think it remembers another harbour.',
      'Lentera ini selalu kubawa melaut. Malam ini ia menarik tali ke barat. Rumahku di timur. Mungkin ia ingat pelabuhan lain.',
      refrain('bloom', 'Let the rope go', 'Lepas talinya',
        'The dark crossing was long. A little light now waits on each shore.',
        'Penyeberangan dalam gelap terasa panjang. Kini setitik cahaya menunggu di setiap pantai.'),
      refrain('citrine', 'Sail west with it', 'Berlayar ke barat',
        'We missed the tide home. We found a harbour full of lanterns with our names on them.',
        'Kami melewatkan arus pulang. Kami menemukan pelabuhan penuh lentera bertuliskan nama kami.')),
    jade: tale('Ayu', 'Crystal Tree', 'Pohon Kristal',
      'Two saplings have grown into one trunk. I promised a tree to each village. The roots are already under both walls.',
      'Dua bibit telah tumbuh menjadi satu batang. Aku menjanjikan satu pohon untuk tiap desa. Akarnya sudah di bawah kedua tembok.',
      refrain('stone', 'Build a shared gate', 'Buat gerbang bersama',
        'The gate is narrow. Passing through it means someone has to say hello first.',
        'Gerbangnya sempit. Kalau mau lewat, seseorang harus menyapa dulu.'),
      refrain('rose', 'Graft two branches', 'Cangkok dua dahan',
        'Each village tends a cutting. The gardeners meet here to compare the first leaves.',
        'Tiap desa merawat satu cangkokan. Para pekebun bertemu di sini untuk membandingkan daun pertama.')),
    stone: tale('Oki', 'Long Gate', 'Gerbang Panjang',
      'The gate still bears the name of a town the river took. A new family wants to settle here. I have room for one more line.',
      'Gerbang ini masih memuat nama kota yang ditelan sungai. Keluarga baru ingin menetap di sini. Tersisa tempat untuk satu baris.',
      refrain('dusk', 'Carve the old river', 'Ukir alur sungai lama',
        'Children trace the bend with their fingers. They know where not to build.',
        'Anak-anak menyusuri belokan itu dengan jari. Mereka tahu di mana tak boleh membangun.'),
      refrain('ember', 'Carve the new name', 'Ukir nama baru',
        'The first letter is crooked. The family brings a table and eats beneath it anyway.',
        'Huruf pertamanya miring. Keluarga itu tetap membawa meja dan makan di bawahnya.')),
    dusk: tale('Nala', 'Moon Well', 'Sumur Bulan',
      'At midnight this well repeats the last thing you almost said. Tonight I heard my own voice asking somebody to stay.',
      'Tengah malam, sumur ini mengulang kalimat terakhir yang hampir kau ucapkan. Malam ini suaraku meminta seseorang untuk tinggal.',
      refrain('teal', 'Send the words on', 'Teruskan pesannya',
        'No one came back. A letter arrived instead. Nala reads it at the well every night.',
        'Tak ada yang kembali. Sebuah surat tiba sebagai gantinya. Nala membacanya di sumur setiap malam.'),
      refrain('jade', 'Sit beside Nala', 'Duduk di samping Nala',
        'For the first time the well echoes two breaths, perfectly out of time.',
        'Untuk pertama kalinya sumur memantulkan dua tarikan napas yang tak seirama.')),
  };
  S.echoes = ECHOES;

  const lateral = (r, radius, left = 0) => ({
    x: Math.sin(r.angle) * radius + Math.cos(r.angle) * left,
    z: Math.cos(r.angle) * radius - Math.sin(r.angle) * left,
  });
  // A small hollow in front of the landmark, outside the shrine's talk radius.
  // The choices are both on the protected walkable strip, before the collider.
  const buildRefrain = (realm, group) => {
    const event = ECHOES[realm.id];
    const M = CH.Mat;
    const base = lateral(realm, 354);
    const gates = event.notes.map((note, index) => {
      const pos = lateral(realm, 364, index === 0 ? 5.6 : -5.6);
      const color = CH.realmById(note.hue).glow;
      const mat = M.edge({ color, glow: 2.5, fres: 0.9, fill: '#090920' });
      const sides = index ? 32 : 4;
      const ring = new THREE.Mesh(M.bary(new THREE.TorusGeometry(1.55, 0.085, 4, sides)), mat);
      ring.position.set(pos.x, CH.World.height(pos.x, pos.z) + 1.95, pos.z);
      ring.rotation.y = realm.angle;
      ring.visible = false;
      group.add(ring);
      return { ...pos, ring, note, index };
    });
    const gem = new THREE.Mesh(M.bary(new THREE.OctahedronGeometry(0.72, 0)),
      M.edge({ color: realm.glow, glow: 2.8, fres: 1, fill: '#111126' }));
    gem.position.set(base.x, CH.World.height(base.x, base.z) + 2.3, base.z);
    gem.visible = false;
    group.add(gem);
    return { ...base, gates, gem, event, homeY: gem.position.y };
  };
  S.outcome = (id) => {
    const answer = D().echoes[id];
    return ECHOES[id] && ECHOES[id].notes[answer - 1];
  };
  S.echoCount = () => Object.keys(ECHOES).filter((id) => S.outcome(id)).length;
  S.echoTarget = (id) => {
    const land = S.landmarks.find((l) => l.id === id);
    if (!land || S.outcome(id) || !D().restored[id]) return null;
    const event = land.event;
    if (!D().listening[id]) return { x: land.x, z: land.z, label: tx(event.place) };
    const p = CH.Player.pos;
    const [left, right] = land.gates;
    const dist = (g) => Math.hypot(g.x - p.x, g.z - p.z);
    const closest = dist(left) <= dist(right) ? left : right;
    const short = dist(closest) < 6;
    return { x: short ? closest.x : (left.x + right.x) / 2,
      z: short ? closest.z : (left.z + right.z) / 2,
      label: CH.t('echoChoose') };
  };
  const noteNames = (event) => CH.t('echoPair', {
    a: tx(event.notes[0].title), b: tx(event.notes[1].title),
  });
  const listenToEcho = (land, done) => {
    const event = land.event;
    CH.UI.panel({
      speaker: event.name + ' · ' + tx(event.place), glyph: land.id,
      text: tx(event.voice), question: noteNames(event), note: CH.t('echoWalk'),
      choices: [{ text: CH.t('echoListen'), value: true }, { text: CH.t('echoLater'), value: false }],
      onChoose: (listen) => {
        if (listen) {
          D().listening[land.id] = true;
          CH.Player.yaw = CH.realmById(land.id).angle;
          CH.Player.pitch = 0.15;
          CH.Audio.chime();
        }
        done();
      },
    });
  };
  const settle = (land, gate, done) => {
    const d = D();
    const id = land.id;
    if (!d.restored[id] || !d.listening[id] || S.outcome(id)) return done();
    const note = gate.note;
    const event = land.event;
    // Commit once on deliberate interaction, never on proximity or dialogue preview.
    d.echoes[id] = gate.index + 1;
    delete d.listening[id];
    CH.Game.saveNow();
    CH.Player.refreshScarf();
    const color = CH.col(CH.realmById(note.hue).glow);
    CH.FX.burst(gate.ring.position, color, 80, 11, 0.7, 1.25, null, true);
    CH.FX.ring(gate.ring.position, color, 0.5, 8, 1, 1.2);
    CH.Audio.awaken();
    CH.UI.panel({
      speaker: event.name + ' · ' + tx(event.place), glyph: id,
      text: tx(note.after), question: CH.t('echoLink', { a: K.C[id].name, b: K.C[note.hue].name }),
      note: CH.t('echoReward'), choices: [{ text: CH.t('echoDone'), value: 'return' }],
      onChoose: done,
    });
  };
  const echoPrompt = () => {
    const d = D();
    for (const land of S.landmarks) {
      if (!d.restored[land.id] || S.outcome(land.id)) continue;
      if (d.listening[land.id]) {
        for (const gate of land.gates) {
          if (near(gate.x, gate.z, 4)) {
            return { text: tx(gate.note.title), run: (done) => settle(land, gate, done) };
          }
        }
      }
      if (near(land.x, land.z, 6)) {
        const text = d.listening[land.id] ? CH.t('echoRepeat') : CH.t('talkTo', { name: land.event.name });
        return { text, run: (done) => listenToEcho(land, done) };
      }
    }
    return null;
  };
  const animateEchoes = (pos, exploring) => {
    const d = D();
    const time = CH.Save.settings.reduceMotion ? 0 : CH.G.uTime.value;
    let labels = '';
    for (const land of S.landmarks) {
      const awake = !!d.restored[land.id];
      const distance = Math.hypot(land.x - pos.x, land.z - pos.z);
      const resolved = S.outcome(land.id);
      const active = awake && distance < 115;
      land.gem.visible = active && !resolved && !d.listening[land.id];
      if (land.gem.visible) {
        land.gem.position.y = land.homeY + Math.sin(time * 2) * 0.25;
        land.gem.rotation.y = time * 0.7;
      }
      const carrying = active && d.listening[land.id];
      if (carrying && exploring && distance < 24) labels = noteNames(land.event);
      for (const gate of land.gates) {
        const chosen = resolved === gate.note;
        gate.ring.visible = !!(carrying || (active && chosen));
        if (!gate.ring.visible) continue;
        gate.ring.scale.setScalar((chosen ? 1.7 : 1) + Math.sin(time * 2) * 0.045);
      }
    }
    const guide = $('h-refrain');
    if (guide.textContent !== labels) {
      guide.textContent = labels;
      guide.hidden = !labels;
    }
  };

  S.landmarks = [];
  S.buildLandmarks = (group) => {
    const M = CH.Mat;
    CH.REALMS.forEach((realm) => {
      const make = LANDMARKS[realm.id];
      if (!make) return;
      const m = M.edge({ color: realm.glow, glow: 2.1, fres: 0.7, fill: '#0a0910', restore: true, restoreU: CH.World.restoreU[realm.index] });
      const g = new THREE.Group();
      const solid = make(M, m, g);
      const r = CH.WORLD.shrineR + 48;
      const x = Math.sin(realm.angle) * r;
      const z = Math.cos(realm.angle) * r;
      g.position.set(x, Math.max(CH.WORLD.sea, CH.World.height(x, z)) - 0.5, z);
      g.rotation.y = realm.angle;
      g.traverse((o) => {
        if (o.isInstancedMesh) o.frustumCulled = false;
      });
      group.add(g);
      if (solid) CH.World.addCollider(x, z, solid, g.position.y + 30);
      S.landmarks.push({ id: realm.id, g, ...buildRefrain(realm, group) });
    });
  };

  /* ---------- each frame ---------- */
  S.update = (dt, exploring) => {
    const d = D();
    updateLensSights(dt, exploring);
    animateEchoes(CH.Player.pos, exploring);
    const P = CH.Player;
    const t = CH.G.uTime.value;
    Object.values(S.people).forEach((p) => {
      const dist = Math.hypot(P.pos.x - p.x, P.pos.z - p.z);
      if (dist < 14) {
        const want = Math.atan2(P.pos.x - p.x, P.pos.z - p.z);
        p.g.rotation.y += Math.atan2(Math.sin(want - p.g.rotation.y), Math.cos(want - p.g.rotation.y)) * Math.min(1, dt * 3);
      }
      p.g.position.y = p.base + Math.sin(t * 1.8 + p.x) * 0.05;
    });

    /* the map's blank places: shown once you agree to help */
    const map = side('map');
    S.marks.forEach((m) => {
      m.g.visible = map.step >= 1;
      if (!m.g.visible) return;
      const done = map.marks && map.marks[m.i];
      m.flag.rotation.y = t * (done ? 0.6 : 2);
      if (exploring && map.step === 1 && !done && Math.hypot(P.pos.x - m.x, P.pos.z - m.z) < 5) {
        map.marks = map.marks || [0, 0, 0];
        map.marks[m.i] = 1;
        const n = map.marks.filter(Boolean).length;
        CH.Save.save();
        CH.Audio.mote(n + 1);
        CH.FX.ring(m.g.position.clone().setY(m.y + 4.5), CH.col('#ffc25e'), 0.5, 7, 0.8, 0.9);
        Q.say(n >= 3 ? CH.t('mapDone') : CH.t('mapped', { n }), n >= 3 ? 4200 : 2200);
      }
    });

    /* the grave: through the Rose Lens, then for good once found */
    const bell = side('bell');
    // The tint may linger when a Lens closes; it is not permission to
    // discover a new clue. A remembered grave stays present without a Lens.
    const looking = Q.lens === 'rose';
    const gv = bell.step >= 2 ? 1 : looking ? Q.vis.rose : 0;
    S.grave.g.visible = gv > 0.01;
    S.grave.mat.uniforms.uOpacity.value = Math.min(1, gv);
    if (exploring && looking && bell.step === 1 && Q.vis.rose > 0.6 && Math.hypot(P.pos.x - S.grave.x, P.pos.z - S.grave.z) < 45) {
      bell.step = 2;
      CH.Save.save();
      CH.Audio.mote(3);
      Q.say(CH.t('graveFound'), 4800);
    }
    if (S.bell.ring > 0) {
      S.bell.ring = Math.max(0, S.bell.ring - dt * 0.35);
      S.bell.swing.rotation.z = Math.sin(t * 6) * 0.5 * S.bell.ring;
    }

    /* the Murk: a lost encounter darkens its road until the spirit wakes */
    const id = CH.Game.region;
    const want = id && d.murk[id] && !d.restored[id] ? Math.min(3, d.murk[id]) / 3 : 0;
    S.murk = U.damp(S.murk, want, 0.8, dt);
    CH.World.murk = S.murk;
  };

  /* ---------- prompts: someone to talk to, something to do ---------- */
  const near = (x, z, r) => Math.hypot(CH.Player.pos.x - x, CH.Player.pos.z - z) < r;
  S.near = () => {
    const echo = echoPrompt();
    if (echo) return echo;
    const d = D();
    const pp = S.people;
    const map = side('map');
    if (near(pp.sena.x, pp.sena.z, 5)) {
      if (!map.step) return { text: CH.t('talkTo', { name: tx(PEOPLE.sena.name) }), run: (done) => talkMap(done, false) };
      if (map.step === 1 && map.marks && map.marks.filter(Boolean).length >= 3) return { text: CH.t('giveMap'), run: (done) => talkMap(done, true) };
    }
    const st = side('stories');
    if (!st.done) {
      if (near(pp.arka.x, pp.arka.z, 4.5) || near(pp.laras.x, pp.laras.z, 4.5)) {
        if (st.arka && st.laras) return { text: CH.t('decideRecord'), run: decide };
        const who = near(pp.arka.x, pp.arka.z, 4.5) ? 'arka' : 'laras';
        if (!st[who]) return { text: CH.t('listenTo', { name: tx(PEOPLE[who].name) }), run: (done) => listen(who, done) };
      }
    }
    const bell = side('bell');
    if (near(pp.keeper.x, pp.keeper.z, 5) && !bell.step) return { text: CH.t('talkTo', { name: tx(PEOPLE.keeper.name) }), run: talkBell };
    if (bell.step === 2 && near(S.bell.x, S.bell.z, 5.5)) return { text: CH.t('ringBell'), run: ringBell };

    /* a companion who trusts you, once their own road is walked */
    if (Math.hypot(CH.Player.pos.x, CH.Player.pos.z) < CH.WORLD.prismR + 14) return null;
    const c = ['bara', 'tirta', 'kasih'].find((cp) => !d.scenes[cp] && Q.following(cp) && d.trust[cp] >= SCENE_TRUST && CH.Story.chapterDone(HOME[cp]) &&
      near(Q.figures[cp].pos.x, Q.figures[cp].pos.z, 9));
    if (c) return { text: CH.t('talkTo', { name: compName(c) }), run: (done) => scene(c, done) };
    return null;
  };

  const say = (speaker, text, choices, onChoose, status) => CH.UI.panel({ speaker, text, choices, onChoose, status, note: CH.t('sideNote') });
  const finishSide = (id, colour, done) => {
    const s = side(id);
    s.done = colour || true;
    if (colour) small(colour);
    CH.Save.save();
    CH.Audio.stir();
    Q.say(CH.t('sideDone', { name: tx(SIDE[id].title) }), 3200);
    done();
  };
  function talkMap(done, back) {
    const map = side('map');
    const who = tx(PEOPLE.sena.name);
    if (back) {
      say(who, tx(SIDE.map.end), [{ text: CH.t('spiritThanks'), value: 'ok' }], () => {
        map.step = 2;
        finishSide('map', SIDE.map.colour, done);
      });
      return;
    }
    say(who, tx(SIDE.map.intro), [{ text: CH.t('accept'), value: 'yes' }, { text: CH.t('notNow'), value: 'no' }], (v) => {
      if (v === 'yes') {
        map.step = 1;
        map.marks = [0, 0, 0];
        CH.Save.save();
        Q.say(CH.t('jMapGo'), 3600);
      }
      done();
    });
  }
  function listen(who, done) {
    const st = side('stories');
    const lens = SIDE.stories[who + 'Lens'];
    const open = (status) => CH.UI.panel({
      speaker: tx(PEOPLE[who].name),
      text: tx(SIDE.stories[who]),
      status,
      instant: !!status,
      note: CH.t('sideNote'),
      choices: [{ text: CH.t('thankThem'), value: 'ok' }].concat(!status && Q.owned(lens[0]) ? [{ text: CH.t('lookThrough', { lens: lensName(lens[0]) }), value: 'lens', dot: K.C[lens[0]].hex, cls: 'lens-choice' }] : []),
      onChoose: (v) => {
        if (v === 'lens') {
          st[who + 'Seen'] = true;
          return open(lensHtml(lens[0], tx(lens[1])));
        }
        st[who] = true;
        CH.Save.save();
        done();
      },
    });
    open(null);
  }
  function decide(done) {
    const opts = SIDE.stories.options;
    say(CH.t('archivist'), tx(SIDE.stories.decide), opts.map(([c, t]) => ({ text: tx(t), value: c, dot: K.C[c].hex })), (c) => {
      say(CH.t('archivist'), tx(SIDE.stories.end), [{ text: CH.t('spiritThanks'), value: 'ok' }], () => finishSide('stories', c, done));
    });
  }
  function talkBell(done) {
    const bell = side('bell');
    say(tx(PEOPLE.keeper.name), tx(SIDE.bell.intro), [{ text: CH.t('accept'), value: 'yes' }, { text: CH.t('notNow'), value: 'no' }], (v) => {
      if (v === 'yes') {
        bell.step = 1;
        CH.Save.save();
        Q.say(CH.t('jBellFind'), 4200);
      }
      done();
    });
  }
  function ringBell(done) {
    const bell = side('bell');
    S.bell.ring = 1;
    CH.Audio.toll();
    CH.FX.ring(new THREE.Vector3(S.bell.x, S.bell.y + 3.8, S.bell.z), CH.col('#a49bff'), 0.6, 26, 1.6, 0.8);
    say(tx(PEOPLE.keeper.name), tx(SIDE.bell.end), [{ text: CH.t('spiritThanks'), value: 'ok' }], () => {
      bell.step = 3;
      finishSide('bell', SIDE.bell.colour, done);
    });
  }
  function scene(c, done) {
    const sc = SCENES[c];
    const d = D();
    say(compName(c), tx(sc.text), sc.options.map(([n, t], i) => ({ text: tx(t), value: i })), (i) => {
      const n = sc.options[i][0];
      d.trust[c] = U.clamp((d.trust[c] || 0) + n, 0, 100);
      d.scenes[c] = i + 1;
      CH.Save.save();
      CH.Audio.stir();
      say(compName(c), tx(sc.reply), [{ text: CH.t('spiritThanks'), value: 'ok' }], () => done());
    });
  }

  /* ---------- compass marks for the side stories in this region ---------- */
  S.compass = (region, ang) => {
    const out = [];
    const map = side('map');
    const bell = side('bell');
    const st = side('stories');
    const pp = S.people;
    if (region === 'ember') {
      if (map.step === 1) S.marks.forEach((m) => {
        if (!(map.marks && map.marks[m.i])) out.push({ angle: ang(m.x, m.z), cls: '', color: '#ffc25e' });
      });
      if (map.step === 1 && map.marks && map.marks.filter(Boolean).length >= 3) out.push({ angle: ang(pp.sena.x, pp.sena.z), cls: 'goal', color: '#ffc25e' });
    }
    if (region === 'cerulean' && st.arka && st.laras && !st.done) out.push({ angle: ang(pp.arka.x, pp.arka.z), cls: 'goal', color: '#7fd0ff' });
    if (region === 'rose' && bell.step === 2) out.push({ angle: ang(S.bell.x, S.bell.z), cls: 'goal', color: '#a49bff' });
    return out;
  };

  /* ---------- the Journal ---------- */
  const status = (id) => {
    const s = side(id);
    if (id === 'map') {
      if (!s.step) return CH.t('jMapStart');
      if (s.step === 1) return (s.marks || []).filter(Boolean).length >= 3 ? CH.t('jMapReturn') : CH.t('mapped', { n: (s.marks || []).filter(Boolean).length });
      return CH.t('jDone');
    }
    if (id === 'stories') {
      if (s.done) return CH.t('jDone') + ' · ' + K.C[s.done].name;
      if (s.arka && s.laras) return CH.t('jStoriesDecide');
      return CH.t('jStoriesStart');
    }
    if (!s.step) return CH.t('jBellStart');
    if (s.step === 1) return CH.t('jBellFind');
    if (s.step === 2) return CH.t('jBellRing');
    return CH.t('jDone');
  };
  // A journal pin always points to a playable action. Unlike the optional
  // Waystars it follows a road through its six conversations, tower and spirit.
  const roadName = id => CH.realmById(id).name;
  const roadText = (en,id) => CH.lang()==='id' ? id : en;
  function milestone(ch) {
    const realm=CH.realmById(ch);
    const next=CH.Story.next(ch);
    if (next!==undefined) {
      const stone=CH.Story.stones.find(s=>s.mi===next);
      const n=stone.n+1;
      return {point:stone, title:realm.name+'  '+n+'/6',
        line:roadText(`Walk up to stone ${n} of 6 and open its story.`,`Hampiri batu ${n} dari 6 dan buka ceritanya.`)};
    }
    if (!Q.solved(ch)) {
      const tw=Q.towers[ch];
      const found=Q.found(ch);
      const lens=found ? tw.P.climb : tw.P.see;
      const name=CH.t('lensName',{c:roadName(lens)});
      const line=found ? roadText(`Climb the steps with the ${name}.`,`Naiki tangga dengan ${name}.`) :
        roadText(`Find the hidden object with the ${name}.`,`Temukan benda tersembunyi dengan ${name}.`);
      return {point:tw,title:name,line};
    }
    const title=Q.won(ch) ? realm.name : Q.who(ch);
    return {point:CH.Spirits.list[realm.index].sh,title,
      line:Q.won(ch) ? CH.t('wake',{name:title}) : roadText(`Meet ${title} at the shrine.`,`Temui ${title} di kuil.`)};
  }
  S.guide = pos => {
    const road=D().roadPin;
    const active=CH.Story.isStory(road) && !D().restored[road];
    const finale=Q.finaleReady() && !D().finale;
    if (!active && !finale) return null;
    const port=CH.Harbours.active(pos);
    if (port) return {...CH.Harbours.off(port,pos),title:roadText('Bridge','Jembatan'),tint:port.accent};
    const radius=Math.hypot(pos.x,pos.z);
    if (!active) {
      // The last question waits at the Prism itself: back along this causeway first.
      const back=radius>127 ? CH.REALMS[CH.WORLD.sector(pos.x,pos.z)].angle : null;
      const point=back===null ? {x:0,z:0} : {x:119*Math.sin(back),z:119*Math.cos(back),then:{x:0,z:0}};
      return {...point,title:CH.t('routeEnd'),tint:'#ffe29a'};
    }
    const realm=CH.realmById(road);
    const tint=realm.ui;
    const goal=milestone(road);
    const way=CH.Waystars.via(pos,realm,goal.point);
    if (way) return {...way,title:way.hub ? CH.t('starHub',{name:realm.name}) : realm.name,tint};
    if (radius<120) return {x:127*Math.sin(realm.angle),z:127*Math.cos(realm.angle),then:goal.point,title:realm.name,tint};
    return {x:goal.point.x,z:goal.point.z,title:goal.title,tint};
  };
  S.pin = ch => {
    if (CH.Game.state!=='journal' || !CH.Story.isStory(ch) || D().restored[ch]) return;
    const track=D().roadPin!==ch;
    D().roadPin=track ? ch : null;
    if (track) {
      D().guiding=null;
      D().harbourRoute=null;
    }
    CH.Game.saveNow();
    CH.Game.resume(true);
    if (track) {
      CH.Audio.ui('select');
      CH.UI.toast(roadName(ch)+'  ·  '+milestone(ch).line,3000);
    }
  };
  S.journalHtml = () => {
    const d = D();
    const row = (title, line, done) => '<div class="jrow' + (done ? ' done' : '') + '"><b>' + esc(title) + '</b><span>' + esc(line) + '</span></div>';
    let html = '<p class="kicker">'+esc(CH.t('roads'))+' · '+Q.storyAwake().length+' / 3</p>';
    if (!d.finale) {
      const tip=Q.finaleReady() ? CH.t('storyCalls') : roadText('Wake these three spirits to learn your Aura. Choose a road to follow it.',
        'Bangunkan ketiga roh ini untuk menemukan Auramu. Pilih jalan untuk mengikutinya.');
      html+='<p class="journal-tip">'+esc(tip)+'</p>';
    }
    CH.Story.STORY_REGIONS.forEach((ch) => {
      const n = K.CHAPTERS[ch].filter((mi) => CH.Story.done(mi)).length;
      const puzzle = Q.solved(ch) ? CH.t('jSolved') : Q.found(ch) ? CH.t('jFound') : CH.t('jNotFound');
      const enc = Q.won(ch) ? CH.t('jFree') : CH.t('jShadow');
      const sp = CH.Spirits.list[CH.realmById(ch).index].state;
      const line = [CH.t('jMoments', { n }), CH.t('jHidden', { s: puzzle }), Q.who(ch) + ': ' + enc, CH.t('jSpirit', { s: CH.t('jState_' + sp) })].join(' · ');
      html += row(tx(K.MOMENTS[K.CHAPTERS[ch][0]].at), line, !!d.restored[ch]);
      if (!d.restored[ch]) {
        const action=d.roadPin===ch ? roadText('Stop','Berhenti') : roadText('Follow','Ikuti');
        html+='<button type="button" class="road-guide" data-road="'+ch+'" style="--road:'+CH.realmById(ch).ui+'">'+
          '<b>'+esc(action+' '+roadName(ch))+'</b><span>'+esc(milestone(ch).line)+'</span></button>';
      }
    });
    html += CH.Keepsakes.journal(row);
    html += '<p class="kicker">' + esc(CH.t('sideStories')) + '</p>';
    Object.keys(SIDE).forEach((id) => {
      const s = side(id);
      html += row(tx(SIDE[id].title), status(id), !!s.done);
    });
    html += '<p class="kicker">' + esc(CH.t('echoesTitle', { n: S.echoCount() })) + '</p>';
    if (!Object.keys(ECHOES).some((id) => d.restored[id])) html += '<p>' + esc(CH.t('echoHint')) + '</p>';
    for (const [id, event] of Object.entries(ECHOES)) {
      if (!d.restored[id]) continue;
      const result = S.outcome(id);
      const title = K.C[id].name + ' · ' + tx(event.place) + ' · ' + event.name;
      const line = result ? tx(result.title) + ' · ' + K.C[result.hue].name + ' — ' + tx(result.after)
        : d.listening[id] ? noteNames(event) : CH.t('echoWait', { name: event.name });
      html += row(title, line, !!result);
    }
    html += '<p class="kicker">' + esc(CH.t('companions')) + '</p>';
    K.COMPANIONS.forEach((cp) => {
      const met = CH.Story.done(Q.JOIN_AFTER[cp.id]);
      const state = !met ? CH.t('jNotMet') : Q.following(cp.id) ? CH.t('jWalks') : CH.t('jDistance');
      const bits = [state, CH.t('jTrust', { n: d.trust[cp.id] || 0 })];
      if (d.scenes[cp.id]) bits.push(CH.t('jScene'));
      html += row(cp.name, bits.join(' · '), !!d.scenes[cp.id]);
    });
    if (d.camp) {
      const pair = Q.campPair();
      const who = pair ? (d.camp === 'a' ? compName(pair.a) : d.camp === 'b' ? compName(pair.b) : null) : null;
      html += '<p class="kicker">' + esc(CH.t('campTitle')) + '</p><p>' + esc(who ? CH.t('jCampSide', { name: who }) : CH.t('jCampBoth')) + '</p>';
    }
    html += '<p class="kicker">' + esc(CH.t('throughLens')) + '</p><p>' + esc(CH.t('jLensLines', { n: d.lensSeen.length, m: Object.keys(LENS_LINES).length })) + '</p>';
    return html;
  };

  /* ---------- the playtest: how well it fits, and a result to send back ---------- */
  S.fitButtons = () => {
    const box = $('au-fit-seg');
    const d = D();
    box.innerHTML = '';
    for (let n = 1; n <= 5; n++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = String(n);
      b.className = d.fit === n ? 'on' : '';
      b.setAttribute('aria-label', CH.t('fitN', { n }));
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        d.fit = n;
        CH.Save.save();
        CH.Audio.ui('select');
        S.fitButtons();
      });
      box.appendChild(b);
    }
  };
  S.resultText = () => {
    const d = D();
    const R = Q.read();
    const name = (c) => K.C[c].name;
    const mins = Math.round((d.seconds || 0) / 60);
    const lensUsed = Q.LENSES.filter((l) => d.lensUsed && d.lensUsed[l]);
    const sideDone = Object.keys(SIDE).filter((id) => d.side[id] && d.side[id].done).length;
    const pair = Q.campPair();
    const camp = !d.camp ? '-' : d.camp === 'both' ? CH.t('jCampBoth') : CH.t('jCampSide', { name: compName(d.camp === 'a' ? pair.a : pair.b) });
    return [
      'Chromatica ' + CH.VERSION + ' · ' + CH.t('resRun', { n: d.runs || 1 }),
      CH.t('resShown', { p: name(R.primary), s: name(R.secondary) }) + ' · ' + CH.t('resPicked', { d: d.declared ? name(d.declared) : '-' }),
      CH.t('resFit', { n: d.fit || '-' }),
      CH.t('resLenses', { n: lensUsed.length, k: d.lensSwitches || 0 }) + (lensUsed.length ? ' · ' + lensUsed.map((l) => name(l) + ' ' + Math.round(d.lensTime[l] || 0) + ' s').join(', ') : ''),
      CH.t('resRoads', { n: Q.storyAwake().length, s: sideDone, l: d.lensSeen.length }),
      CH.t('resTrust', { b: d.trust.bara, t: d.trust.tirta, k: d.trust.kasih }) + ' · ' + camp,
      CH.t('echoesTitle', { n: S.echoCount() }),
      ...(CH.Keepsakes.worn() ? [CH.t('ksCard',{item:tx(CH.Keepsakes.worn().memory.title)})] : []),
      CH.t('resTime', { n: mins }),
    ].join('\n');
  };
  S.copyResult = () => {
    const text = S.resultText();
    const done = () => ($('au-note').textContent = CH.t('copied'));
    const fallback = () => {
      const area = document.createElement('textarea');
      area.value = text;
      const note = $('au-note');
      area.readOnly = true;
      area.rows = 5;
      area.setAttribute('aria-label', CH.t('copyManual'));
      area.style.cssText = 'width:100%;user-select:text;-webkit-user-select:text;display:block;margin-top:8px';
      note.textContent = CH.t('copyManual');
      note.appendChild(area);
      area.select();
      try {
        if (document.execCommand('copy')) done();
      } catch (err) {
        // The selected text remains available on file: or without a clipboard.
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
    return text;
  };

  /* ---------- after a new journey ---------- */
  S.reset = () => {
    S.murk = 0;
    CH.World.murk = 0;
    if (S.bell) S.bell.ring = 0;
  };

  /* ---------- every bilingual text of the story systems has both languages ---------- */
  S.validate = () => {
    const errors = [];
    const walk = (o, path) => {
      if (!o || typeof o !== 'object') return;
      if (Object.keys(o).length === 2 && 'en' in o && 'id' in o) {
        if (!o.en || !o.id) errors.push(path);
        return;
      }
      Object.keys(o).forEach((k) => walk(o[k], path + '.' + k));
    };
    walk(LENS_LINES, 'lens');
    walk(PEOPLE, 'people');
    walk(SIDE, 'side');
    walk(SCENES, 'scenes');
    walk(ECHOES, 'echoes');
    walk(Q.ENCOUNTERS, 'encounters');
    K.CHAPTERS.ember.concat(K.CHAPTERS.cerulean, K.CHAPTERS.rose).forEach((mi) => {
      if (!LENS_LINES[mi]) errors.push('lens line for moment ' + mi);
    });
    return errors;
  };
  S.debugState = () => JSON.parse(JSON.stringify({ side: D().side, small: D().small, scenes: D().scenes, murk: D().murk, lensSeen: D().lensSeen, world: S.murk }));
})();
