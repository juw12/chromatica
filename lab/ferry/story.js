/* Three journeys home. The remembered lines answer MOMENTS 4, 10 and 15 in 02b-colours.js. */
(() => {
  'use strict';
  const { L } = CH.Colours;
  CH.FerryStories = [
    {
      id: 'bara', name: 'Cinder', moment: 4, colour: '#ffae65', notes: [220, 330, 440],
      place: L('Emberfall', 'Emberfall'),
      invitation: L('A hammer on the seat', 'Palu di bangku'),
      memory: [
        L('“You stood beside me in the forge. I had practised a whole speech. When we got there all I said was, ‘Tomorrow.’”', '“Kamu menemaniku ke bengkel. Aku sudah latihan pidato panjang. Begitu sampai, aku cuma bilang, ‘Besok.’”'),
        L('“We counted the cost of a day off. Turns out we forgot to count the handles I break when I work tired.”', '“Kita hitung biaya libur sehari. Rupanya kita lupa menghitung gagang palu yang kupatahkan saat lelah.”'),
        L('“You asked what I would do with a day off. I kept a list in my boot. Then I slept through the whole list.”', '“Kamu tanya aku mau apa kalau libur. Daftarnya kusimpan di sepatu. Ternyata aku tidur seharian.”'),
        L('“You thought the captain might be waiting for someone to ask. He was. He wanted Thursday.”', '“Katamu mungkin Kapten menunggu seseorang bertanya dulu. Benar. Ia mau libur hari Kamis.”'),
      ],
      finds: [
        L('A scrap of the shift board. Somebody has rubbed out every name under Sunday.', 'Sepotong papan jadwal. Seseorang menghapus semua nama di bawah hari Minggu.'),
        L('A tin cup, still warm. A second, smaller cup fits inside it.', 'Cangkir kaleng yang masih hangat. Ada cangkir lebih kecil terselip di dalamnya.'),
        L('A child has drawn a bed in the soot on the back of the bell.', 'Ada gambar tempat tidur buatan anak kecil pada jelaga di balik lonceng.'),
      ],
      question: L('“The new apprentice asked me what the morning bell sounds like from bed.” Cinder puts the rope in your hands.', '“Anak magang baru menanyaiku seperti apa bunyi lonceng pagi dari tempat tidur.” Cinder menyerahkan talinya padamu.'),
      endings: [
        {
          action: L('Wrap the clapper in your scarf.', 'Balut pemukulnya dengan syalmu.'),
          title: L('Sunday, at last', 'Akhirnya, Minggu'),
          text: L('The bell swings without a sound. One by one the forge windows go dark. Cinder takes the long way home, her hammer asleep on your seat.', 'Lonceng berayun tanpa suara. Jendela bengkel padam satu per satu. Cinder memilih jalan pulang yang panjang. Palunya tertidur di bangkumu.'),
          line: L('For once, the morning waits for us.', 'Kali ini, pagilah yang menunggu kita.'),
        },
        {
          action: L('Ring it twice. Offer to take the shift.', 'Bunyikan dua kali. Tawarkan diri untuk berjaga.'),
          title: L('The borrowed hour', 'Satu jam pinjaman'),
          text: L('A dozen lamps answer. Everyone takes an hour. Your shift ends before the tea gets cold. The apprentice sleeps until noon.', 'Selusin lampu menjawab. Semua kebagian satu jam. Giliranmu berakhir sebelum tehmu dingin. Anak magang itu tidur sampai siang.'),
          line: L('An hour from each of us. A morning for her.', 'Kita berbagi giliran, ia punya waktu sepagi penuh.'),
        },
      ],
      secret: L('The little cup is yours. Cinder has scratched your next day off into the rim.', 'Cangkir kecil itu milikmu. Cinder mengukir tanggal liburmu di bibirnya.'),
    },
    {
      id: 'tirta', name: 'Kestrel', moment: 10, colour: '#79ddff', notes: [246.94, 369.99, 554.37],
      place: L('Cerulean Spires', 'Menara Cerulean'),
      invitation: L('The last blank square', 'Kotak kosong terakhir'),
      memory: [
        L('“We gave the warning at eighty percent. I thought about the other twenty the whole way down the stairs.”', '“Kita beri peringatan saat baru delapan puluh persen yakin. Sepanjang menuruni tangga aku memikirkan dua puluh sisanya.”'),
        L('“We went looking for the missing nineteen percent. We found a woman who could read the river by smell.”', '“Kita mencari sembilan belas persen yang kurang. Kita malah bertemu ibu yang bisa membaca sungai dari baunya.”'),
        L('“You asked what my gut said. I spent ten minutes trying to draw it for you.”', '“Kamu menanyakan firasatku. Sepuluh menit aku mencoba menggambarnya untukmu.”'),
        L('“I had to face the Council. You pulled up a chair. I still remember the scrape of it.”', '“Aku harus menghadap Dewan. Kamu menarik kursi untuk duduk di sampingku. Aku masih ingat bunyi gesekannya.”'),
      ],
      finds: [
        L('A measuring stick. Its bottom mark is higher than the roof of the old ferry house.', 'Tongkat ukur. Tanda terendahnya lebih tinggi daripada atap rumah feri lama.'),
        L('A length of blue cord, one knot for every family on the low bank.', 'Seutas tali biru, satu simpul untuk tiap keluarga di bantaran rendah.'),
        L('A thumbprint on a tile. The clay is still soft enough to take yours.', 'Cap jempol di sebuah ubin. Tanah liatnya masih cukup lunak untuk menerima cap jarimu.'),
      ],
      question: L('The map has room for one more mark. “When the water rises again, what do you wish you could see from here?”', 'Masih ada tempat untuk satu tanda di peta. “Saat air naik lagi, apa yang ingin kamu lihat dari sini?”'),
      endings: [
        {
          action: L('The way up the hill.', 'Jalan naik ke bukit.'),
          title: L('A path above water', 'Jalan di atas air'),
          text: L('Kestrel sets lights into the hillside. From the lake they look uneven. From a child’s height on the low bank, they form a single line.', 'Kestrel memasang lampu di lereng bukit. Dari danau, letaknya tampak tak beraturan. Setinggi mata anak di bantaran, semuanya segaris.'),
          line: L('We drew the map from the wrong height.', 'Kita menggambar peta dari ketinggian yang salah.'),
        },
        {
          action: L('A sign that everyone is home.', 'Tanda bahwa semua sudah pulang.'),
          title: L('Every window', 'Setiap jendela'),
          text: L('Each family gets a blue lamp to hang when they reach high ground. Kestrel folds the chart before the last lamp comes on. You count together.', 'Tiap keluarga mendapat lampu biru untuk digantung begitu sampai di tempat tinggi. Kestrel melipat peta sebelum lampu terakhir menyala. Kalian menghitung bersama.'),
          line: L('There. That last light is my mother’s.', 'Itu. Lampu terakhir itu milik ibuku.'),
        },
      ],
      secret: L('On the tile, beside your two thumbprints, Kestrel leaves a blank space for the river.', 'Di sebelah kedua cap jempol kalian, Kestrel menyisakan ruang kosong untuk sungai.'),
    },
    {
      id: 'kasih', name: 'Briar', moment: 15, colour: '#ff9ab9', notes: [196, 293.66, 493.88],
      place: L('Rose Hearth', 'Perapian Rose'),
      invitation: L('A basket for two', 'Keranjang untuk berdua'),
      memory: [
        L('“You said to tell them that day. By supper I’d told both families. The orchard was very quiet for a while.”', '“Katamu, bilang hari itu juga. Sebelum makan malam kedua keluarga sudah tahu. Kebun sempat sunyi sekali.”'),
        L('“We asked how the quarrel started. Six uncles, seven different answers. Two of them involved a goat.”', '“Kita tanya awal pertengkarannya. Enam paman, tujuh jawaban. Dua di antaranya melibatkan seekor kambing.”'),
        L('“You asked what I wanted. I’d spent so long rehearsing their answers I didn’t have one of my own.”', '“Kamu bertanya apa mauku. Aku terlalu lama melatih jawaban mereka sampai tak punya jawabanku sendiri.”'),
        L('“One meal on neutral ground, you said. We ate on the bridge. Nobody could agree whose plates to use.”', '“Makan bersama di tempat netral, katamu. Kita makan di jembatan. Mereka masih berdebat soal piring siapa yang dipakai.”'),
      ],
      finds: [
        L('A ribbon from the wedding. Someone has tied it around the handle of a pruning knife.', 'Pita dari pesta pernikahan. Seseorang mengikatnya di gagang pisau pangkas.'),
        L('A piece of the old dividing fence, worn smooth where children climbed over.', 'Sepotong pagar pemisah yang lama, licin karena sering dipanjat anak-anak.'),
        L('An apple cut into two unequal halves. Each grandmother insists the bigger one is for the other.', 'Apel dibelah tak sama besar. Kedua nenek bersikeras memberi bagian yang lebih besar kepada yang lain.'),
      ],
      question: L('Briar has the last two lengths of fence in her basket. “We could make something for the orchard. What would you make?”', 'Di keranjang Briar ada dua bilah pagar terakhir. “Kita bisa membuat sesuatu untuk kebun. Kamu mau bikin apa?”'),
      endings: [
        {
          action: L('A bench beneath the old trees.', 'Bangku di bawah pohon tua.'),
          title: L('Room for two', 'Cukup untuk berdua'),
          text: L('The grandmothers sit with their backs to the trees. By dusk they have traded three recipes and started a small, entirely new argument.', 'Kedua nenek duduk membelakangi pohon. Menjelang senja mereka sudah bertukar tiga resep dan memulai pertengkaran kecil yang sama sekali baru.'),
          line: L('This time they are arguing about cinnamon.', 'Kali ini mereka berdebat soal kayu manis.'),
        },
        {
          action: L('A little boat for the seeds.', 'Perahu kecil untuk biji-bijinya.'),
          title: L('The third orchard', 'Kebun ketiga'),
          text: L('Briar lets go. The little boat settles in the mud on an island without a name. Years later, both families row there for the first harvest.', 'Briar melepaskannya. Perahu kecil itu menepi di lumpur sebuah pulau tanpa nama. Bertahun-tahun kemudian, kedua keluarga mendayung ke sana untuk panen perdana.'),
          line: L('Nobody thought to build a fence.', 'Tak seorang pun terpikir membuat pagar.'),
        },
      ],
      secret: L('A slice of apple waits in your pocket. Briar winks.', 'Ada sepotong apel lagi di sakumu. Briar mengedipkan mata.'),
    },
  ];
})();
