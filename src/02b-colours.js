/* Chromatica colour engine: the twelve colours, their meanings, the opposite pairs, the companions, the 21 story
   moments, and the maths that turns choices into a reading. Shared by the game and the colour test (lab/m0.html).
   Names and hex colours are Chromatica's own; meanings, moments and maths are the proposals in docs/GDD-MVP.md. */
(() => {
'use strict';
const CH = (window.CH = window.CH || {});
const L = (en, id) => ({ en, id });
const COLOURS = [
  { id: 'ember', name: 'Ember', hex: '#EA580C', gift: L('courage, initiative, determination', 'keberanian, inisiatif, tekad'), shadow: L('rushing in, burning out', 'terburu-buru, kelelahan'), line: L('You move first. When something needs doing, you are already doing it.', 'Kamu bergerak lebih dulu. Saat sesuatu perlu dikerjakan, kamu sudah mengerjakannya.') },
  { id: 'ray', name: 'Ray', hex: '#F59E0B', gift: L('curiosity, exploration, adventure', 'rasa ingin tahu, penjelajahan, petualangan'), shadow: L('restless, leaving things unfinished', 'gelisah, meninggalkan hal yang belum selesai'), line: L('You go where no one has looked yet.', 'Kamu pergi ke tempat yang belum dilihat siapa pun.') },
  { id: 'citrine', name: 'Citrine', hex: '#EAB308', gift: L('optimism, enthusiasm, warm words', 'optimisme, antusiasme, kata-kata yang hangat'), shadow: L('glossing over what is hard', 'menutupi hal yang sulit'), line: L('You lift the room. People breathe easier when you are there.', 'Kamu mencerahkan suasana. Orang lebih lega saat kamu ada.') },
  { id: 'jade', name: 'Jade', hex: '#16A34A', gift: L('harmony, care, cooperation', 'keharmonisan, kepedulian, kerja sama'), shadow: L('avoiding conflict, forgetting yourself', 'menghindari konflik, melupakan diri sendiri'), line: L('You notice what people need and quietly take care of it.', 'Kamu memperhatikan apa yang dibutuhkan orang dan diam-diam mengurusnya.') },
  { id: 'teal', name: 'Teal', hex: '#0D9488', gift: L('adaptability, bridging, reading the room', 'mudah beradaptasi, menjembatani, membaca suasana'), shadow: L('bending until you lose your own shape', 'terlalu lentur sampai kehilangan bentuk sendiri'), line: L('You find the current between people and help them move together.', 'Kamu menemukan arus di antara orang-orang dan membantu mereka bergerak bersama.') },
  { id: 'cerulean', name: 'Cerulean', hex: '#0284C7', gift: L('logic, precision, clear thinking', 'logika, ketelitian, pikiran yang jernih'), shadow: L('cold, stuck in analysis', 'dingin, terjebak menganalisis'), line: L('You want to know how things really work before you trust them.', 'Kamu ingin tahu cara kerja sesuatu sebelum memercayainya.') },
  { id: 'stone', name: 'Stone', hex: '#64748B', gift: L('steadiness, discipline, keeping promises', 'keteguhan, disiplin, menepati janji'), shadow: L('rigid, slow to change', 'kaku, lambat berubah'), line: L('You build things that last, and people build on you.', 'Kamu membangun hal yang bertahan lama, dan orang membangun di atasmu.') },
  { id: 'indigo', name: 'Indigo', hex: '#4F46E5', gift: L('focus, insight, depth', 'fokus, wawasan, kedalaman'), shadow: L('withdrawing into your own head', 'menarik diri ke dalam pikiran sendiri'), line: L('You look for the reason under the reason.', 'Kamu mencari alasan di balik alasan.') },
  { id: 'dusk', name: 'Dusk', hex: '#3730A3', gift: L('reflection, acceptance, letting go', 'perenungan, penerimaan, melepaskan'), shadow: L('withdrawal, heaviness', 'menarik diri, terasa berat'), line: L('You know when something has ended, and you let it.', 'Kamu tahu kapan sesuatu sudah berakhir, dan kamu merelakannya.') },
  { id: 'violet', name: 'Violet', hex: '#7C3AED', gift: L('imagination, vision, intuition', 'imajinasi, visi, intuisi'), shadow: L('living in what could be', 'hidup dalam angan-angan'), line: L('You see the version of things that does not exist yet.', 'Kamu melihat versi dari sesuatu yang belum ada.') },
  { id: 'bloom', name: 'Bloom', hex: '#DB2777', gift: L('creativity, play, self-expression', 'kreativitas, keceriaan, ekspresi diri'), shadow: L('needing to be seen, scattered', 'butuh diperhatikan, tidak fokus'), line: L('You make things nobody expected, and you make them yours.', 'Kamu membuat hal yang tak terduga, dan membuatnya jadi milikmu.') },
  { id: 'rose', name: 'Rose', hex: '#E11D48', gift: L('affection, loyalty, deep connection', 'kasih sayang, kesetiaan, ikatan yang dalam'), shadow: L('holding on too tight', 'menggenggam terlalu erat'), line: L('You love people specifically: by name, by detail.', 'Kamu menyayangi orang secara khusus: tahu nama, tahu detail.') },
];
const IDS = COLOURS.map((c) => c.id);
const C = Object.fromEntries(COLOURS.map((c) => [c.id, c]));
/* opposite pairs on the hue wheel */
const PAIRS = [
  ['ember', 'stone', L('acting now', 'bertindak sekarang'), L('doing it right', 'melakukannya dengan benar')],
  ['ray', 'indigo', L('going wide', 'menjelajah luas'), L('going deep', 'menyelam dalam')],
  ['citrine', 'dusk', L('lifting things up', 'mengangkat suasana'), L('letting things be', 'membiarkan apa adanya')],
  ['jade', 'violet', L('tending what is', 'merawat yang ada'), L('imagining what could be', 'membayangkan yang mungkin')],
  ['teal', 'bloom', L('fitting with others', 'menyatu dengan orang lain'), L('standing out', 'tampil beda')],
  ['cerulean', 'rose', L('the head', 'kepala'), L('the heart', 'hati')],
];
const COMPANIONS = [
  { id: 'bara', name: 'Cinder', from: L('Emberfall', 'Emberfall'), about: L('the forge captain\'s apprentice: brave, dutiful, tired', 'murid kapten tempa: berani, patuh, lelah'), palette: { ember: 5, stone: 2, citrine: 1, rose: 1 } },
  { id: 'tirta', name: 'Kestrel', from: L('Cerulean Spires', 'Menara Cerulean'), about: L('a young flood modeller: careful, quietly certain', 'pemodel banjir muda: teliti, diam-diam yakin'), palette: { cerulean: 5, indigo: 2, stone: 1, jade: 1 } },
  { id: 'kasih', name: 'Briar', from: L('Rose Hearth', 'Rose Hearth'), about: L('a daughter of the orchard feud: warm, fierce, torn', 'putri dari perseteruan kebun: hangat, gigih, bimbang'), palette: { rose: 5, jade: 2, bloom: 1, teal: 1 } },
];
const O = (en, id, tags) => ({ t: L(en, id), tags });
const MOMENTS = [
  { at: L('The Prism', 'Sang Prisma'), q: L('You wake inside the Prism. It is dark. In a crack, a small light flickers.', 'Kamu terbangun di dalam Sang Prisma. Gelap. Di sebuah retakan, cahaya kecil berkedip.'), o: [
    O('Reach in and take it, whatever happens.', 'Raih dan ambil, apa pun yang terjadi.', { ray: 2, ember: 1 }),
    O('Study the crack first: how deep, how fragile.', 'Pelajari retakannya dulu: seberapa dalam, seberapa rapuh.', { cerulean: 2, stone: 1 }),
    O('Speak to it softly, as if it can hear you.', 'Bicara padanya pelan-pelan, seolah ia bisa mendengar.', { rose: 2, violet: 1 }),
    O('Sit beside it and wait for it to show you what it wants.', 'Duduk di sampingnya dan tunggu ia menunjukkan apa maunya.', { dusk: 2, indigo: 1 })] },
  { at: L('The Prism', 'Sang Prisma'), q: L('The light asks: "Who are you?"', 'Cahaya itu bertanya: "Siapa kamu?"'), o: [
    O('"I don\'t know yet. That\'s why I\'m here."', '"Aku belum tahu. Karena itulah aku di sini."', { ray: 2, dusk: 1 }),
    O('"Someone who finishes what they start."', '"Seseorang yang menyelesaikan apa yang dimulainya."', { stone: 2, ember: 1 }),
    O('"Someone people can lean on."', '"Seseorang yang bisa jadi sandaran."', { jade: 2, rose: 1 }),
    O('"Someone who imagines what could be."', '"Seseorang yang membayangkan apa yang mungkin."', { violet: 2, bloom: 1 })] },
  { at: L('The Prism', 'Sang Prisma'), q: L('Three bridges glow: one warm and loud, one cool and quiet, one soft and full of voices.', 'Tiga jembatan bercahaya: satu hangat dan riuh, satu sejuk dan sunyi, satu lembut dan penuh suara.'), o: [
    O('The warm one. Something is happening there.', 'Yang hangat. Ada sesuatu yang terjadi di sana.', { ember: 2, citrine: 1 }),
    O('The cool one. I want to understand this world first.', 'Yang sejuk. Aku ingin memahami dunia ini dulu.', { cerulean: 2, indigo: 1 }),
    O('The soft one. I want to meet people.', 'Yang lembut. Aku ingin bertemu orang-orang.', { rose: 2, teal: 1 })] },
  { at: L('Emberfall', 'Emberfall'), q: L('At the gate of Emberfall a worker collapses from exhaustion. The foreman shouts to keep the line moving.', 'Di gerbang Emberfall seorang pekerja tumbang karena kelelahan. Mandornya berteriak agar barisan terus jalan.'), o: [
    O('Take the worker\'s place so the line keeps going.', 'Gantikan posisi pekerja itu supaya barisan tetap jalan.', { ember: 2, stone: 1 }),
    O('Bring the worker water and shade, line or no line.', 'Bawakan air dan tempat teduh untuknya, barisan bisa menunggu.', { jade: 2, rose: 1 }),
    O('Ask the foreman why the line can never stop.', 'Tanya mandornya kenapa barisan tak boleh berhenti.', { indigo: 2, cerulean: 1 }),
    O('Crack a joke loud enough to make the whole line laugh and breathe.', 'Lontarkan lelucon cukup keras sampai seluruh barisan tertawa dan bisa bernapas.', { citrine: 2, bloom: 1 })] },
  { at: L('Emberfall', 'Emberfall'), q: L('Cinder, the captain\'s apprentice, tells you quietly: "I want to stop for one day. The captain would never forgive me."', 'Cinder, murid sang kapten, berbisik padamu: "Aku ingin berhenti sehari saja. Kapten tak akan pernah memaafkanku."'), o: [
    O('"Take the day. I\'ll stand with you when you tell him."', '"Ambil harinya. Aku akan menemanimu saat bilang padanya."', { ember: 2, rose: 1 }),
    O('"Let\'s work out what one day would actually cost."', '"Ayo hitung berapa sebenarnya harga satu hari itu."', { cerulean: 2, stone: 1 }),
    O('"Tell me what you\'d do with that day."', '"Ceritakan apa yang akan kamu lakukan di hari itu."', { violet: 2, rose: 1 }),
    O('"Maybe he\'s waiting for someone to say it first."', '"Mungkin dia sedang menunggu ada yang bilang duluan."', { teal: 2, indigo: 1 })] },
  { at: L('Emberfall', 'Emberfall'), q: L('A shortcut up the volcano is half collapsed. It would save an hour.', 'Jalan pintas mendaki gunung api itu setengah runtuh. Bisa menghemat satu jam.'), o: [
    O('Run it.', 'Lari lewat sana.', { ember: 2, ray: 1 }),
    O('Mark a safe line across first.', 'Tandai jalur aman dulu.', { stone: 2, cerulean: 1 }),
    O('Look for a path nobody has tried.', 'Cari jalan yang belum pernah dicoba siapa pun.', { ray: 2, violet: 1 }),
    O('Take the long road and watch the sunset on the way.', 'Ambil jalan panjang dan nikmati matahari terbenam di jalan.', { dusk: 2, citrine: 1 })] },
  { at: L('Emberfall', 'Emberfall'), q: L('Every forge song here is about never stopping. The workers ask you for a new verse.', 'Semua lagu tempa di sini bercerita tentang tak pernah berhenti. Para pekerja memintamu menambah satu bait.'), o: [
    O('A verse about the fire that rests so it can burn again.', 'Bait tentang api yang beristirahat agar bisa menyala lagi.', { dusk: 2, violet: 1 }),
    O('A verse that makes everyone laugh.', 'Bait yang membuat semua orang tertawa.', { citrine: 2, bloom: 1 }),
    O('A verse with every worker\'s name in it.', 'Bait yang menyebut nama setiap pekerja.', { rose: 2, jade: 1 }),
    O('Something new, in a rhythm no one here has heard.', 'Sesuatu yang baru, dengan irama yang belum pernah didengar di sini.', { bloom: 2, ray: 1 })] },
  { at: L('Emberfall', 'Emberfall'), q: L('Captain Varr refuses to rest: "If the fire goes out, we are nothing."', 'Kapten Varr menolak beristirahat: "Kalau apinya padam, kita bukan apa-apa."'), o: [
    O('"Then let me keep it lit tonight while you sleep."', '"Kalau begitu biar aku yang menjaganya malam ini selagi kamu tidur."', { jade: 2, ember: 1 }),
    O('"Show me the numbers. How long can people keep this up?"', '"Tunjukkan angkanya. Berapa lama orang sanggup begini?"', { cerulean: 2, stone: 1 }),
    O('"You were someone before the fire. Who?"', '"Kamu sudah jadi seseorang sebelum ada api ini. Siapa?"', { indigo: 2, dusk: 1 }),
    O('"Then let\'s keep it burning in shifts, so it never has to go out."', '"Kalau begitu kita jaga apinya bergiliran, supaya tak pernah padam."', { stone: 2, teal: 1 })] },
  { at: L('Emberfall', 'Emberfall'), q: L('The forges cool for the first time in years. Nobody knows what to do with a free evening.', 'Tungku-tungku mendingin untuk pertama kalinya dalam bertahun-tahun. Tak ada yang tahu harus berbuat apa di malam yang bebas.'), o: [
    O('Throw a festival.', 'Adakan pesta.', { citrine: 2, bloom: 1 }),
    O('Teach them a game from somewhere far away.', 'Ajarkan permainan dari tempat yang jauh.', { ray: 2, teal: 1 }),
    O('Leave them be. They\'ll find their own way.', 'Biarkan saja. Mereka akan menemukan caranya sendiri.', { dusk: 2, teal: 1 }),
    O('Sit by the cooling forge with Cinder and talk about nothing.', 'Duduk di dekat tungku yang mendingin bersama Cinder dan mengobrol santai.', { rose: 2, jade: 1 })] },
  { at: L('Cerulean Spires', 'Menara Cerulean'), q: L('The Council of Measures has modelled the coming flood for six years. Still no decision. The river rises.', 'Dewan Ukuran sudah memodelkan banjir selama enam tahun. Belum juga ada keputusan. Sungai terus naik.'), o: [
    O('"Six years is enough. What can we do today?"', '"Enam tahun sudah cukup. Apa yang bisa kita lakukan hari ini?"', { ember: 2, stone: 1 }),
    O('"Show me the model. Maybe there\'s a mistake nobody has seen."', '"Tunjukkan modelnya. Mungkin ada kesalahan yang belum terlihat."', { cerulean: 2, indigo: 1 }),
    O('"Has anyone asked the people in the low town?"', '"Sudah ada yang bertanya pada warga kota bawah?"', { rose: 2, jade: 1 }),
    O('"Picture the town in ten years if we wait. Now picture it if we act."', '"Bayangkan kota ini sepuluh tahun lagi kalau kita menunggu. Sekarang bayangkan kalau kita bertindak."', { violet: 2, citrine: 1 })] },
  { at: L('Cerulean Spires', 'Menara Cerulean'), q: L('Kestrel, a young modeller, whispers: "The levee will fail. I\'m 80 percent sure. The Council wants 99."', 'Kestrel, seorang pemodel muda, berbisik: "Tanggulnya akan jebol. Aku 80 persen yakin. Dewan minta 99."'), o: [
    O('"80 is enough to warn people. Let\'s go."', '"80 sudah cukup untuk memperingatkan warga. Ayo."', { ember: 2, rose: 1 }),
    O('"Let\'s find the missing 19 percent, fast."', '"Ayo cari 19 persen yang kurang itu, cepat."', { cerulean: 2, stone: 1 }),
    O('"What does your gut say, under the numbers?"', '"Apa kata nalurimu, di balik angka-angka itu?"', { violet: 2, indigo: 1 }),
    O('"We\'ll take it to the Council together. You won\'t stand there alone."', '"Kita bawa ke Dewan bersama. Kamu tak akan berdiri sendirian."', { teal: 2, rose: 1 })] },
  { at: L('Cerulean Spires', 'Menara Cerulean'), q: L('In the archive you find a sealed record from the last great flood.', 'Di arsip kamu menemukan catatan tersegel dari banjir besar terakhir.'), o: [
    O('Open it at once.', 'Buka sekarang juga.', { ray: 2, ember: 1 }),
    O('Read it slowly, twice.', 'Baca pelan-pelan, dua kali.', { indigo: 2, cerulean: 1 }),
    O('Ask the archivist what that flood meant to her.', 'Tanya pengarsipnya apa arti banjir itu baginya.', { rose: 2, dusk: 1 }),
    O('Leave it sealed. Some things were closed for a reason.', 'Biarkan tersegel. Ada hal yang ditutup karena suatu alasan.', { stone: 2, dusk: 1 })] },
  { at: L('Cerulean Spires', 'Menara Cerulean'), q: L('The Council will hear one argument from you. You bring...', 'Dewan akan mendengar satu argumen darimu. Kamu membawa...'), o: [
    O('...the data, laid out clearly.', '...data, disusun dengan jelas.', { cerulean: 2, stone: 1 }),
    O('...a story: one family\'s night in the last flood.', '...sebuah cerita: satu malam sebuah keluarga di banjir terakhir.', { rose: 2, bloom: 1 }),
    O('...a vision: the city they could build on higher ground.', '...sebuah visi: kota yang bisa mereka bangun di tanah yang lebih tinggi.', { violet: 2, citrine: 1 }),
    O('...a plan: three steps, starting tonight.', '...sebuah rencana: tiga langkah, mulai malam ini.', { stone: 2, ember: 1 })] },
  { at: L('Cerulean Spires', 'Menara Cerulean'), q: L('Kestrel and Cinder argue: build the wall now, or test the ground first.', 'Kestrel dan Cinder berdebat: bangun tembok sekarang, atau uji tanahnya dulu.'), o: [
    O('"Stop arguing. Let\'s all go and look at the ground, right now."', '"Berhenti berdebat. Ayo kita semua lihat tanahnya, sekarang juga."', { ray: 2, ember: 1 }),
    O('Side with Kestrel: test first.', 'Berpihak pada Kestrel: uji dulu.', { cerulean: 2, indigo: 1 }),
    O('Find the part each of them is right about.', 'Cari bagian di mana masing-masing benar.', { teal: 2, jade: 1 }),
    O('Let them argue it out. It\'s theirs to settle.', 'Biarkan mereka berdebat sampai tuntas. Itu urusan mereka.', { indigo: 2, dusk: 1 })] },
  { at: L('Cerulean Spires', 'Menara Cerulean'), q: L('The rain stops. The levee held, just. The city wants to celebrate.', 'Hujan reda. Tanggulnya bertahan, nyaris. Kota ingin merayakan.'), o: [
    O('Celebrate. They earned it.', 'Rayakan. Mereka pantas mendapatkannya.', { citrine: 2, rose: 1 }),
    O('Start planning the next levee.', 'Mulai merencanakan tanggul berikutnya.', { stone: 2, cerulean: 1 }),
    O('Walk the wet fields alone for a while.', 'Berjalan sendirian di ladang yang basah untuk sementara.', { dusk: 2, indigo: 1 }),
    O('Paint the high-water line on the tower so no one forgets.', 'Lukis garis air tertinggi di menara supaya tak ada yang lupa.', { bloom: 2, dusk: 1 })] },
  { at: L('Rose Hearth', 'Rose Hearth'), q: L('Two families share an orchard and haven\'t spoken in twenty years. Briar belongs to one, and loves someone from the other.', 'Dua keluarga berbagi kebun dan tak saling bicara selama dua puluh tahun. Briar berasal dari salah satunya, dan mencintai seseorang dari keluarga yang lain.'), o: [
    O('"Then tell them. Today."', '"Kalau begitu bilang pada mereka. Hari ini."', { ember: 2, bloom: 1 }),
    O('"Let\'s find out what really started it."', '"Ayo cari tahu apa yang sebenarnya memulai semua ini."', { cerulean: 2, indigo: 1 }),
    O('"What do you want, Briar? Not them. You."', '"Apa yang kamu inginkan, Briar? Bukan mereka. Kamu."', { rose: 2, violet: 1 }),
    O('"Start small: one meal, both families, on neutral ground."', '"Mulai dari yang kecil: satu kali makan, dua keluarga, di tempat netral."', { teal: 2, jade: 1 })] },
  { at: L('Rose Hearth', 'Rose Hearth'), q: L('Old Grandmother Elowen says: "They stole the north row in the year of the drought."', 'Nenek Elowen berkata: "Mereka mencuri barisan utara di tahun kemarau."'), o: [
    O('Hear her whole story without interrupting.', 'Dengarkan seluruh ceritanya tanpa menyela.', { jade: 2, rose: 1 }),
    O('Check the old boundary stones yourself.', 'Periksa sendiri batu-batu batas yang lama.', { stone: 2, cerulean: 1 }),
    O('Ask what she misses most about those days.', 'Tanyakan apa yang paling ia rindukan dari masa itu.', { dusk: 2, rose: 1 }),
    O('Tell her about another feud that ended well.', 'Ceritakan padanya tentang perseteruan lain yang berakhir baik.', { citrine: 2, violet: 1 })] },
  { at: L('Rose Hearth', 'Rose Hearth'), q: L('At the harvest feast both families come, sit far apart, and wait for someone else to move.', 'Di pesta panen kedua keluarga datang, duduk berjauhan, dan menunggu orang lain bergerak lebih dulu.'), o: [
    O('Stand up and toast both families.', 'Berdiri dan bersulang untuk kedua keluarga.', { citrine: 2, ember: 1 }),
    O('Sit exactly in the middle.', 'Duduk persis di tengah.', { teal: 2, bloom: 1 }),
    O('Start cooking something that takes two pairs of hands.', 'Mulai memasak sesuatu yang butuh dua pasang tangan.', { bloom: 2, teal: 1 }),
    O('Quietly carry food to the oldest person at each table.', 'Diam-diam antarkan makanan ke orang tertua di tiap meja.', { jade: 2, rose: 1 })] },
  { at: L('Rose Hearth', 'Rose Hearth'), q: L('Briar asks you to carry a letter to the one she loves. It isn\'t sealed.', 'Briar memintamu mengantar surat untuk orang yang dicintainya. Suratnya tidak disegel.'), o: [
    O('Carry it without reading a word.', 'Antar tanpa membaca sepatah kata pun.', { stone: 2, rose: 1 }),
    O('Carry it, and tell her she should say it in person.', 'Antar, dan bilang padanya sebaiknya ia mengatakannya langsung.', { ember: 2, cerulean: 1 }),
    O('Offer to help her make it more beautiful.', 'Tawarkan bantuan untuk membuatnya lebih indah.', { bloom: 2, citrine: 1 }),
    O('Ask her what she is afraid of.', 'Tanyakan apa yang ia takutkan.', { indigo: 2, rose: 1 })] },
  { at: L('Rose Hearth', 'Rose Hearth'), q: L('You find out the "stolen" row was given away, by a grandmother who never told anyone why.', 'Kamu mengetahui barisan yang "dicuri" itu ternyata diberikan, oleh seorang nenek yang tak pernah memberi tahu alasannya.'), o: [
    O('Tell both families now. The truth belongs to everyone.', 'Beri tahu kedua keluarga sekarang. Kebenaran milik semua orang.', { ember: 2, cerulean: 1 }),
    O('Find out why she did it before saying anything.', 'Cari tahu kenapa ia melakukannya sebelum mengatakan apa pun.', { indigo: 2, dusk: 1 }),
    O('Let the families discover it gently, one clue at a time.', 'Biarkan kedua keluarga menemukannya perlahan, satu petunjuk demi satu petunjuk.', { teal: 2, jade: 1 }),
    O('Plant a new row together where the old one stood.', 'Tanam barisan baru bersama-sama di tempat yang lama.', { jade: 2, bloom: 1 })] },
  { at: L('Rose Hearth', 'Rose Hearth'), q: L('The feud is over. Briar and her love ask you to stand with them at the wedding.', 'Perseteruan berakhir. Briar dan kekasihnya memintamu mendampingi mereka di pernikahan.'), o: [
    O('Of course. Front row.', 'Tentu. Barisan paling depan.', { rose: 2, citrine: 1 }),
    O('Yes, and you\'ll organise the whole day.', 'Ya, dan kamu yang mengatur seluruh acaranya.', { stone: 2, jade: 1 }),
    O('You\'ll come, and watch quietly from the back.', 'Kamu datang, dan menyaksikan diam-diam dari belakang.', { dusk: 2, indigo: 1 }),
    O('You\'ll come with a surprise nobody expects.', 'Kamu datang membawa kejutan yang tak disangka siapa pun.', { bloom: 2, ray: 1 })] },
];

/* ---------- the engine ---------- */
const BASE = 0.25; /* chance of picking any one of four options */
const PRIOR = 2; /* virtual opportunities at the base rate: steadies colours with few chances */
const LENS_ACTS = 3; /* behaviour acts: every 10 seconds you choose to look through a Lens, up to 30 seconds per Lens */
const asActs = (x) => (x.length && typeof x[0] === 'number' ? x.map((k, i) => ({ i, k })) : x);
function affinity(acts, extra) {
  /* acts: [{ i: moment, k: option }]. For each colour: what you gave it / what you could have given it */
  acts = asActs(acts);
  const got = Object.fromEntries(IDS.map((c) => [c, 0]));
  const could = Object.fromEntries(IDS.map((c) => [c, 0]));
  acts.forEach(({ i, k }) => {
    const m = MOMENTS[i];
    IDS.forEach((c) => (could[c] += Math.max(0, ...m.o.map((o) => o.tags[c] || 0)) / 2));
    const tags = m.o[k].tags;
    Object.keys(tags).forEach((c) => (got[c] += tags[c] / 2));
  });
  /* a small act tags its colour 1 (half a point), and counts as a chance for that colour only:
     Lens time (every 10 seconds, up to 3) and side stories you help with (up to 2 per colour) */
  const lens = (extra && extra.lens) || {};
  const small = (extra && extra.small) || {};
  IDS.forEach((c) => {
    const n = Math.min(LENS_ACTS, Math.floor((lens[c] || 0) / 10)) + Math.min(2, small[c] || 0);
    got[c] += n / 2;
    could[c] += n / 2;
  });
  return Object.fromEntries(IDS.map((c) => [c, (got[c] + PRIOR * BASE) / (could[c] + PRIOR)]));
}
function reading(acts, declared, extra) {
  acts = asActs(acts);
  const aff = affinity(acts, extra);
  const total = IDS.reduce((s, c) => s + aff[c], 0);
  const comp = Object.fromEntries(IDS.map((c) => [c, aff[c] / total]));
  const order = IDS.slice().sort((a, b) => aff[b] - aff[a]);
  const primary = order[0];
  const secondary = order[1];
  const opp = PAIRS.map((p) => (p[0] === primary ? p[1] : p[1] === primary ? p[0] : null)).find(Boolean);
  const blind = order.slice(-2).reverse();
  if (opp && !blind.includes(opp) && order.indexOf(opp) >= 8) blind.push(opp);
  /* evidence: chosen options that fed the primary, strongest first */
  const evidence = acts.map(({ i, k }) => ({ i, k, w: MOMENTS[i].o[k].tags[primary] || 0 })).filter((e) => e.w > 0).sort((a, b) => b.w - a.w).slice(0, 3);
  const leans = PAIRS.map(([a, b, la, lb]) => ({ a, b, la, lb, d: aff[a] - aff[b] })).sort((x, y) => Math.abs(y.d) - Math.abs(x.d)).slice(0, 3);
  const comps = COMPANIONS.map((cp) => {
    const sum = Object.values(cp.palette).reduce((s, v) => s + v, 0);
    const q = Object.fromEntries(IDS.map((c) => [c, (cp.palette[c] || 0) / sum]));
    const dot = IDS.reduce((s, c) => s + comp[c] * q[c], 0);
    const na = Math.sqrt(IDS.reduce((s, c) => s + comp[c] * comp[c], 0));
    const nb = Math.sqrt(IDS.reduce((s, c) => s + q[c] * q[c], 0));
    const ease = Math.round((dot / (na * nb)) * 100);
    const gap = (c) => Math.max(0, 1 / 12 - comp[c]) * 12;
    const widest = Math.max(1e-6, ...IDS.map(gap));
    const growth = Math.round((IDS.reduce((s, c) => s + q[c] * gap(c), 0) / widest) * 100);
    const top = Object.keys(cp.palette).sort((x, y) => cp.palette[y] - cp.palette[x])[0];
    return { ...cp, ease, growth, top };
  });
  return { aff, comp, order, primary, secondary, blind, evidence, leans, comps, declared };
}
/* checks for the test suite: every colour can come out on top, and random answers spread out */
function reachable() {
  return IDS.map((c) => {
    const choices = MOMENTS.map((m) => {
      let best = 0;
      m.o.forEach((o, k) => {
        const s = (o.tags[c] || 0) * 10 - Object.values(o.tags).reduce((x, y) => x + y, 0);
        const b = (m.o[best].tags[c] || 0) * 10 - Object.values(m.o[best].tags).reduce((x, y) => x + y, 0);
        if (s > b) best = k;
      });
      return best;
    });
    return { c, primary: reading(choices).primary };
  });
}
function simulate(n, seed) {
  let s = seed || 7;
  const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  const count = Object.fromEntries(IDS.map((c) => [c, 0]));
  for (let r = 0; r < n; r++) count[reading(MOMENTS.map((m) => Math.floor(rnd() * m.o.length))).primary]++;
  return Object.fromEntries(IDS.map((c) => [c, count[c] / n]));
}
function validate() {
  const errors = [];
  MOMENTS.forEach((m, i) => {
    if (!m.q.en || !m.q.id) errors.push('moment ' + i + ' text');
    if (m.o.length < 3 || m.o.length > 4) errors.push('moment ' + i + ' options');
    m.o.forEach((o, k) => {
      if (!o.t.en || !o.t.id) errors.push('moment ' + i + '.' + k + ' text');
      Object.keys(o.tags).forEach((c) => { if (!C[c]) errors.push('moment ' + i + '.' + k + ' tag ' + c); });
    });
  });
  COLOURS.forEach((c) => ['gift', 'shadow', 'line'].forEach((f) => { if (!c[f].en || !c[f].id) errors.push(c.id + '.' + f); }));
  return errors;
}
/* trust a companion gains or loses for an option: { moment index: { option index: { companion: delta } } } */
const TRUST = {
  4: { 0: { bara: 10 }, 1: { bara: -3 }, 2: { bara: 6 }, 3: { bara: 4 } },
  8: { 3: { bara: 10 }, 0: { bara: 4 } },
  10: { 0: { tirta: 8 }, 1: { tirta: 4 }, 2: { tirta: -3 }, 3: { tirta: 10 } },
  13: { 0: { bara: 6, tirta: -4 }, 1: { tirta: 10, bara: -6 }, 2: { bara: 4, tirta: 4 }, 3: { bara: -2, tirta: -2 } },
  15: { 0: { kasih: -2 }, 1: { kasih: 2 }, 2: { kasih: 10 }, 3: { kasih: 6 } },
  18: { 0: { kasih: 8 }, 1: { kasih: -2 }, 2: { kasih: 6 }, 3: { kasih: 10 } },
  20: { 0: { kasih: 10 }, 1: { kasih: 6 }, 2: { kasih: 2 }, 3: { kasih: 6 } },
};
/* which moments belong to which part of the story */
const CHAPTERS = { prism: [0, 1, 2], ember: [3, 4, 5, 6, 7, 8], cerulean: [9, 10, 11, 12, 13, 14], rose: [15, 16, 17, 18, 19, 20] };
CH.Colours = { L, COLOURS, IDS, C, PAIRS, COMPANIONS, MOMENTS, TRUST, CHAPTERS, affinity, reading, reachable, simulate, validate };
})();
