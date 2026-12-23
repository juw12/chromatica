/* The Pocket Garden: private, voluntary experiments that have no effect on scoring.
   Choose a real action; report the experience, not a win. No time gate or automatic tracking. */
(() => {
  'use strict';
  const { L } = CH.Colours;
  const tr = (en,id) => CH.lang()==='id' ? id : en;
  const tx = v => v[CH.lang()];
  const $ = id => document.getElementById(id);
  const key = 'chromatica.garden.v1';
  const seeds = {
    ray: [
      L('The first five minutes','Lima menit pertama'),
      L('Look at a familiar place for one minute. Find three details you normally miss.', 'Amati tempat yang akrab selama satu menit. Temukan tiga detail yang biasa terlewat.'),
      L('Choose one question you already have. Find one answer before opening another tab.', 'Pilih satu pertanyaan yang sudah ada. Cari satu jawaban sebelum membuka tab lain.'),
      L('What did you notice only after you slowed down?', 'Apa yang baru terlihat saat kamu melambat?'),
      L('Notice just one detail.', 'Perhatikan satu detail saja.'),
      L('Share one interesting thing you noticed with someone who enjoys that topic. Ask what they noticed.', 'Bagikan hal menarik kepada orang yang menyukai topik itu. Tanyakan apa yang ia perhatikan.'),
    ],
    citrine: [
      L('A little more daylight','Sedikit lebih terang'),
      L('Thank someone for one specific thing they did. Name the difference it made.', 'Ucapkan terima kasih atas satu hal yang dilakukan seseorang. Sebutkan dampaknya.'),
      L('Name one thing that was difficult today. Let it be true without adding a bright side.', 'Sebutkan satu hal yang sulit hari ini. Akui tanpa perlu mencari sisi baiknya.'),
      L('When did encouragement feel welcome, and when was listening enough?', 'Kapan dukungan terasa tepat, dan kapan cukup mendengarkan?'),
      L('Finish the sentence: “I noticed …”', 'Lengkapi kalimat: “Aku memperhatikan …”'),
      L('Give someone credit for a small contribution that might otherwise go unnoticed.', 'Hargai satu bantuan kecil seseorang yang mungkin tidak terlihat.'),
    ],
    ember: [
      L('A quieter forge','Bengkel yang lebih tenang'),
      L('Pick something you keep putting off. Give it two minutes, then decide whether to stop.', 'Pilih hal yang terus kamu tunda. Coba dua menit, lalu putuskan ingin berhenti atau tidak.'),
      L('Choose a stopping point before you begin. When you reach it, put your tools down for a minute.', 'Tentukan batas sebelum mulai. Saat mencapainya, letakkan alatmu selama satu menit.'),
      L('What made starting or stopping easier this time?', 'Apa yang memudahkanmu memulai atau berhenti kali ini?'),
      L('Set out one tool. That is enough for now.', 'Siapkan satu alat. Itu cukup untuk sekarang.'),
      L('Offer to do one small, specific part of a shared task. Let the other person choose.', 'Tawarkan bantuan untuk satu bagian kecil dari tugas bersama. Biarkan dia memilih.'),
    ],
    rose: [
      L('An open gate','Gerbang terbuka'),
      L('Ask someone if they want a listener or ideas. Follow their answer, including “not now”.', 'Tanyakan apakah seseorang ingin didengarkan atau diberi ide. Hormati jawabannya, termasuk “nanti saja”.'),
      L('Write an invitation that makes it easy to decline. No need to send it.', 'Tulis undangan yang mudah ditolak. Tidak perlu mengirimnya.'),
      L('How did it feel to leave the choice open?', 'Bagaimana rasanya membiarkan orang lain memilih?'),
      L('Practise saying “no pressure” and mean it.', 'Coba katakan “tidak perlu kalau tidak mau” dengan tulus.'),
      L('Ask a friend what kind of company they would enjoy. Leave room for a quiet day apart.', 'Tanyakan bagaimana temanmu ingin ditemani. Beri ruang jika ia ingin sendiri.'),
    ],
    bloom: [
      L('The wind plays first','Angin bermain dulu'),
      L('Make a tiny sketch, a tune or three lines about something you saw today. Keep it for yourself.', 'Buat sketsa, nada, atau tiga baris tentang hal yang kamu lihat hari ini. Simpan untuk dirimu.'),
      L('Return to one unfinished idea. Give it a last line instead of starting another.', 'Kembali ke satu ide yang belum selesai. Beri satu baris penutup, bukan memulai yang baru.'),
      L('Which part did you enjoy even without an audience?', 'Bagian mana yang kamu nikmati meski tidak ada yang melihat?'),
      L('Make one mark on a blank page.', 'Buat satu tanda di halaman kosong.'),
      L('Make a tiny thank-you drawing or note for someone. Give it privately, with no need for a reply.', 'Buat gambar kecil atau kartu terima kasih untuk seseorang. Berikan secara pribadi tanpa meminta balasan.'),
    ],
    violet: [
      L('A square of sky','Sepetak langit'),
      L('Imagine a more welcoming corner of your home. Sketch it using only what you already own.', 'Bayangkan sudut rumah yang lebih nyaman. Gambar dengan memakai barang yang sudah ada.'),
      L('Take one imagined change and try a version you can undo in a minute. Put it back if it does not work.', 'Coba satu perubahan yang bisa dibatalkan dalam semenit. Kembalikan jika tidak cocok.'),
      L('What surprised you between imagining and trying?', 'Apa yang mengejutkanmu antara membayangkan dan mencoba?'),
      L('Move one small object and notice the difference.', 'Pindahkan satu benda kecil dan perhatikan bedanya.'),
      L('Ask someone about an idea they care about. Reflect back one detail before suggesting anything.', 'Tanya tentang ide yang berarti bagi seseorang. Ulangi satu detail sebelum memberi saran.'),
    ],
    indigo: [
      L('Three knocks','Tiga ketukan'),
      L('Write one question under a question you keep asking. What do you really want to find out?', 'Tulis satu pertanyaan di balik hal yang terus kamu tanyakan. Apa yang sebenarnya ingin kamu ketahui?'),
      L('Explain one thought aloud in a single sentence. Stop there, even if it is unfinished.', 'Ucapkan satu pikiran dalam satu kalimat. Berhenti di situ meski belum sempurna.'),
      L('What became clearer when you put it into words?', 'Apa yang lebih jelas setelah kamu mengungkapkannya?'),
      L('Say the first three words.', 'Ucapkan tiga kata pertama.'),
      L('Invite a quieter person to add a thought in their own time. It is fine if they pass.', 'Beri ruang untuk orang yang lebih pendiam agar bisa berbicara saat siap. Boleh juga jika ia menolak.'),
    ],
    cerulean: [
      L('The high-water line','Garis pasang'),
      L('Choose a small decision. Separate one fact you know from one assumption you are making.', 'Pilih satu keputusan kecil. Pisahkan satu fakta dari satu dugaanmu.'),
      L('Make one harmless, reversible choice without researching another option. Notice what happens.', 'Ambil satu pilihan aman yang bisa diubah tanpa mencari pilihan lain. Amati hasilnya.'),
      L('Which piece of information actually changed the decision?', 'Informasi apa yang benar-benar mengubah keputusan?'),
      L('Name one thing you know for sure.', 'Sebutkan satu hal yang kamu tahu pasti.'),
      L('Rewrite one confusing instruction in plain words. Ask the next person if the new version helps.', 'Tulis ulang satu petunjuk yang membingungkan dengan kata sederhana. Tanyakan apakah lebih jelas.'),
    ],
    teal: [
      L('A current of your own','Arusmu sendiri'),
      L('Think of two different preferences. Suggest a third option that respects both.', 'Pikirkan dua keinginan berbeda. Usulkan pilihan ketiga yang menghargai keduanya.'),
      L('Before agreeing to a small plan, name your own preference, even just to yourself.', 'Sebelum menyetujui rencana kecil, sebutkan dulu keinginanmu, meski hanya dalam hati.'),
      L('Did your own preference have room in the plan?', 'Apakah ada ruang untuk keinginanmu sendiri?'),
      L('Finish “I would prefer …” in your head.', 'Lengkapi “Aku lebih suka …” dalam hati.'),
      L('At the next shared decision, ask what would make it easier for everyone to join in.', 'Saat membuat keputusan bersama, tanyakan apa yang memudahkan semua orang untuk ikut.'),
    ],
    jade: [
      L('Space for two leaves','Ruang untuk dua daun'),
      L('Ask before helping with one small task. If the answer is no, let that be the end of it.', 'Tanya dulu sebelum membantu satu tugas kecil. Jika jawabannya tidak, hormati itu.'),
      L('Before your next yes, pause and decide how much time you can actually give.', 'Sebelum mengiyakan, berhenti sejenak dan tentukan waktu yang benar-benar bisa kamu berikan.'),
      L('What helped you care without taking over?', 'Apa yang membantumu peduli tanpa mengambil alih?'),
      L('Practise “Let me check first.”', 'Coba katakan “Aku cek dulu, ya.”'),
      L('Offer a small favour with a clear limit: “I have five minutes. Would that help?”', 'Tawarkan bantuan dengan batas jelas: “Aku punya lima menit. Apakah itu membantu?”'),
    ],
    stone: [
      L('The unfinished bridge','Jembatan yang belum selesai'),
      L('Take one promise you intend to keep. Put its next step somewhere you will see it.', 'Ambil satu janji yang akan kamu tepati. Letakkan langkah berikutnya di tempat yang mudah terlihat.'),
      L('Remove one unnecessary step from a routine for a day. See what still works.', 'Hilangkan satu langkah yang tak perlu dari rutinitas sehari. Lihat apa yang tetap berjalan.'),
      L('What made the next step easier to repeat?', 'Apa yang membuat langkah berikutnya mudah diulang?'),
      L('Put one reminder where you need it.', 'Taruh satu pengingat di tempat yang kamu butuhkan.'),
      L('Put one shared tool back where the next person will look for it.', 'Kembalikan satu alat bersama ke tempat yang mudah ditemukan orang berikutnya.'),
    ],
    dusk: [
      L('The last seat','Bangku terakhir'),
      L('Choose one thing that can safely wait. Write down when you will return to it, then put it away.', 'Pilih satu hal yang aman ditunda. Catat kapan akan kembali, lalu simpan dulu.'),
      L('Leave yourself one sentence about what went well enough today. It does not have to be a big thing.', 'Tulis satu kalimat tentang hal yang cukup baik hari ini. Tak perlu hal besar.'),
      L('What could you leave for another day?', 'Apa yang bisa kamu tinggalkan untuk hari lain?'),
      L('Close one unneeded tab and pause.', 'Tutup satu tab yang tidak dibutuhkan dan berhenti sejenak.'),
      L('If a reply can wait, tell the person there is no rush. Give them that time.', 'Jika jawabannya bisa menunggu, katakan tidak perlu buru-buru. Berikan waktu itu.'),
    ],
  };
  const cues = {
    break: L('At my next break','Saat istirahat nanti'),
    meal: L('After a meal','Sehabis makan'),
    later: L('When I feel ready','Saat aku siap'),
  };
  const outcomes = {
    helped: L('It helped','Membantu'),
    same: L('No difference','Sama saja'),
    harder: L('It felt harder','Terasa lebih sulit'),
    rest: L('I chose to rest','Aku memilih istirahat'),
  };
  const barriers = {
    none:L('Nothing','Tidak ada'), time:L('Time','Waktu'), energy:L('Energy','Tenaga'),
    unclear:L('Unclear next step','Langkah kurang jelas'), skipped:L('Skip','Lewati'),
  };
  const energy = {
    low:L('Low','Rendah'), steady:L('Steady','Stabil'), high:L('Plenty','Banyak'), skipped:L('Skip','Lewati'),
  };
  const blank = () => ({version:1,plan:null,log:[]});
  const has = (o,k) => typeof k==='string' && Object.prototype.hasOwnProperty.call(o,k);
  const stamp = n => Number.isSafeInteger(n) && n>0 && n<8640000000000000;
  function cleanPlan(p) {
    if (!p || !has(seeds,p.id) || ![1,2,4,5].includes(p.path) || !has(cues,p.cue) || !stamp(p.started)) return null;
    return {id:p.id,path:p.path,cue:p.cue,started:p.started};
  }
  function cleanLog(v) {
    const plan = cleanPlan(v);
    if (!plan || !stamp(v.at) || !has(outcomes,v.outcome) || !has(energy,v.energy) || !has(barriers,v.barrier)) return null;
    return {...plan,at:v.at,outcome:v.outcome,energy:v.energy,barrier:v.barrier};
  }
  let volatile=false;
  function load() {
    try {
      const data=JSON.parse(localStorage.getItem(key));
      if (data?.version===1 && Array.isArray(data.log)) {
        return {version:1,plan:cleanPlan(data.plan),log:data.log.map(cleanLog).filter(Boolean)};
      }
    } catch { volatile=true; }
    return blank();
  }
  let journal=load();
  let offered=null;
  const colours = () => [...new Set(journal.log.map(x=>x.id))];
  function store() {
    try {
      if (!journal.plan && !journal.log.length) localStorage.removeItem(key);
      else localStorage.setItem(key,JSON.stringify(journal));
      volatile=false;
    } catch { volatile=true; }
    CH.Lanterns?.garden?.();
  }
  function clear() {
    journal=blank();
    offered=null;
    store();
    return !volatile;
  }
  function suggest(id) {
    offered=has(seeds,id)?id:null;
    CH.Atlas.open('garden');
  }
  function saveFile(url,filename) {
    const link=document.createElement('a');
    link.href=url;
    link.download=filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
  // This intentionally reads only the chosen action and cue. Not a single check-in goes onto the card.
  function paint(cv,plan) {
    cv.width=1080;
    cv.height=1350;
    const c=cv.getContext('2d');
    const r=CH.realmById(plan.id);
    const rnd=CH.U.rng(7623+r.index*57);
    const gold='#ffe0ae', ink='#fff6df';
    const sky=c.createLinearGradient(0,0,0,925);
    sky.addColorStop(0,'#060d21');
    sky.addColorStop(0.47,'#1a2a54');
    sky.addColorStop(0.72,r.ui);
    sky.addColorStop(0.89,'#091328');
    sky.addColorStop(1,'#060f22');
    c.fillStyle=sky;
    c.fillRect(0,0,1080,1350);
    const arc=(x,y,a,col)=>{
      c.fillStyle=col;
      c.beginPath();
      c.arc(x,y,a,0,Math.PI*2);
      c.fill();
    };
    for (let i=0;i<795;i++) arc(1080*rnd(),670*rnd(),rnd()*1.9+0.45,'#ffefd49c');
    for (const radius of [231,250]) {
      c.strokeStyle='#fee7c37d';
      c.lineWidth=2;
      c.beginPath();
      c.arc(540,369,radius,0,Math.PI*2);
      c.stroke();
    }
    for (let i=0;i<12;i++) arc(540+250*Math.sin(i*Math.PI/6),369-250*Math.cos(i*Math.PI/6),i===r.index?11:4,i===r.index?r.ui:gold);
    for (let layer=0;layer<3;layer++) {
      c.fillStyle=['#1c285e7d','#142447c7','#060f22'][layer];
      c.beginPath();
      c.moveTo(0,924);
      for (let i=0;i<=30;i++) c.lineTo(i*36,713+layer*52-rnd()*99-Math.abs(i-15)*11);
      c.lineTo(1080,924);
      c.fill();
    }
    c.strokeStyle=gold;
    c.lineWidth=7;
    c.beginPath();
    c.moveTo(540,362);
    c.bezierCurveTo(476,573,620,660,530,801);
    c.stroke();
    function petal(x,y,length,width,dir,a,b) {
      c.save();
      c.translate(x,y);
      c.rotate(dir);
      for (const side of [-1,1]) {
        c.beginPath();
        c.moveTo(0,0);
        c.lineTo(side*width,-length*0.54);
        c.lineTo(0,-length);
        c.fillStyle=side===1?a:b;
        c.fill();
      }
      c.restore();
    }
    petal(537,592,170,34,1.13,'#71edd4','#198285');
    petal(553,680,192,44,-1.13,'#79f9c5','#237885');
    const petals=5+r.index%5;
    for (let i=0;i<petals;i++) petal(540,369,194,49,i*Math.PI*2/petals,r.main,r.acc);
    for (let i=0;i<petals;i++) petal(540,369,105,32,(i+.5)*Math.PI*2/petals,r.ui,ink);
    const glow=c.createRadialGradient(540,369,4,540,369,175);
    glow.addColorStop(0,'#fffabd');
    glow.addColorStop(1,gold+'00');
    arc(540,369,175,glow);
    arc(540,369,31,ink);
    c.textAlign='center';
    function print(text,y,size,family='Figtree',fill=ink) {
      c.fillStyle=fill;
      c.font=`540 ${size}px ${family}, sans-serif`;
      c.fillText(text,540,y,946);
    }
    print('C H R O M A T I C A    /    '+r.name.toUpperCase(),70,26,'Unbounded');
    print(tx(seeds[plan.id][0]),879,58,'Unbounded');
    print(tx(cues[plan.cue]).toUpperCase(),962,33,'Figtree',gold);
    c.font='540 42px Figtree, sans-serif';
    const lines=[''];
    for (const w of tx(seeds[plan.id][plan.path]).split(' ')) {
      const n=lines.length-1;
      const s=(lines[n]+' '+w).trim();
      if (c.measureText(s).width>900) lines.push(w);
      else lines[n]=s;
    }
    lines.forEach((text,i)=>print(text,1030+i*56,42));
    print(tr('No deadline. Come back when you want to.','Tanpa tenggat. Kembalilah saat kamu mau.'),1293,28,'Figtree','#adc1de');
  }

  function render(body,{make,button,tab,intro,origin}) {
    const branch=CH.Harbours.profile();
    const id=offered || branch?.top || CH.Game.region || 'ray';
    offered=null;
    let selected=cleanPlan(journal.plan) || {id,path:1,cue:'later'};
    let pending=null;
    let filterWeek=true;
    const header=(label,title,lead)=>{
      body.replaceChildren();
      body.scrollTop=0;
      const r=CH.realmById(selected.id);
      body.style.setProperty('--seed',r.ui);
      make(body,'div','seed-eyebrow',label);
      const h=make(body,'h2','',title);
      h.tabIndex=-1;
      h.focus({preventScroll:true});
      if (lead) make(body,'p','atlas-lead',lead);
      if (volatile) make(body,'p','garden-warning',tr('Device storage unavailable. Changes may not last after this tab closes.',
        'Penyimpanan tidak tersedia. Perubahan mungkin hilang saat tab ditutup.'));
      intro.textContent=tr('One colour to practise. No deadlines or streaks.', 'Latih satu warna. Tanpa tenggat atau target harian.');
      const slot=$('atlas-wheel');
      slot.replaceChildren();
      const art=make(slot,'canvas','duet-canvas');
      art.setAttribute('aria-label',r.name+' · '+tx(seeds[r.id][0]));
      paint(art,selected);
      $('atlas-caption').textContent=r.name+' · '+tr('Pocket Garden','Kebun Saku');
    };
    function act(p,key,text,fn,primary=false) {
      const b=button(p,text,fn,'garden-action'+(primary?' grow-main':''));
      b.id='grow-'+key;
      return b;
    }
    const group=()=>make(body,'div','grow-actions');
    const hint=text=>make(body,'p','atlas-hint',text);
    const line=text=>make(body,'h3','grow-label',text);
    const back=()=>act(group(),'previous',tr('Back','Kembali'),home);
    const end=()=>act(group(),'finish',tr('Back to the game','Kembali ke gim'),CH.Atlas.close);
    function actions() {
      const bar=group();
      act(bar,'review',tr('My week','Pekan ini'),review);
      act(bar,'privacy',tr('Privacy & data','Privasi & data'),privacy);
    }
    function options(name,values,get,set) {
      const list=make(body,'div','grow-options');
      const items=[];
      function mark() {
        for (const el of items) el.setAttribute('aria-pressed',String(el.dataset.choice===get()));
      }
      for (const [value,title] of Object.entries(values)) {
        const b=act(list,name+'-'+value,tx(title),()=>{
          set(value);
          mark();
        });
        b.dataset.choice=value;
        items.push(b);
      }
      mark();
    }
    function saveCard() {
      saveFile($('atlas-wheel').querySelector('canvas').toDataURL('image/png'),'Chromatica-'+CH.realmById(selected.id).name+'-pocket.png');
    }
    function home() {
      if (journal.plan) {
        selected={...journal.plan};
        return current();
      }
      choose();
    }
    function choose() {
      const r=CH.realmById(selected.id);
      const seed=seeds[r.id];
      const answer=CH.Waystars.answer(r.id);
      header(tr('Take it home  /  ','Bawa pulang  /  ')+r.name,tx(seed[0]),
        tr('Choose a small thing to try away from the game. Any colour is yours to practise.',
           'Pilih satu hal kecil untuk dicoba di luar gim. Warna apa pun boleh kamu latih.'));
      if (answer!==null) hint(tr('At the Waystar: ','Di Bintang Jalan: ')+tx(CH.Waystars.stories[r.id].paths[answer].text));
      const list=make(body,'div','seed-routes');
      for (const path of [1,2,5]) {
        const b=act(list,'path-'+path,'',()=>{
          selected.path=path;
          when();
        });
        make(b,'b','',path===1 ? tr('Use the gift','Gunakan kekuatanmu') : path===2 ? tr('Try the other side','Coba sisi lain') : tr('Pay it forward','Bantu sesama'));
        make(b,'span','',tx(seed[path]));
      }
      act(group(),'palette',tr('Choose another colour','Pilih warna lain'),palette);
      hint(tr('Optional. Nothing here changes your Aura, achievements or friendships.',
              'Pilihan bebas. Tidak mengubah Aura, pencapaian, atau pertemanan.'));
      actions();
    }
    function palette() {
      header(tr('Pocket Garden','Kebun Saku'),tr('What do you need today?', 'Apa yang kamu butuhkan hari ini?'));
      const list=make(body,'div','grow-palette');
      for (const r of CH.REALMS) {
        const b=act(list,'colour-'+r.id,'',()=>{
          selected={id:r.id,path:1,cue:'later'};
          choose();
        });
        b.style.setProperty('--pigment',r.ui);
        const words=make(b,'span');
        make(words,'b','',r.name);
        make(words,'span','',tx(seeds[r.id][0]));
      }
      back();
    }
    function when() {
      const seed=seeds[selected.id];
      header(tr('Plan a small step','Rencana langkah kecil'),tx(seed[0]),tx(seed[selected.path]));
      line(tr('What could remind you?', 'Apa yang bisa mengingatkanmu?'));
      options('cue',cues,()=>selected.cue,v=>{
        selected.cue=v;
        paint($('atlas-wheel').querySelector('canvas'),selected);
      });
      const row=group();
      act(row,'keep',tr('Take this seed','Bawa benih ini'),()=>{
        journal.plan=cleanPlan({...selected,started:Date.now()});
        store();
        current();
      },true);
      act(row,'cancel',tr('Not now','Nanti saja'),home);
      hint(tr('Kept only in this browser, separate from your story. No reminders are sent.',
        'Hanya di peramban ini, terpisah dari cerita. Tidak ada pengingat yang dikirim.'));
    }
    function current() {
      selected={...journal.plan};
      const seed=seeds[selected.id];
      header(tx(cues[selected.cue]),tx(seed[0]),tx(seed[selected.path]));
      make(body,'blockquote','',tx(seed[3]));
      hint(tr('Close the game or keep exploring. When you return, open My Atlas → Growth.',
        'Tutup gim atau terus jelajahi. Saat kembali, buka Atlasku → Tumbuh.'));
      const row=group();
      act(row,'card',tr('Save pocket card','Simpan kartu saku'),saveCard,true);
      act(row,'return',tr('Check in','Catat hasil'),checkin);
      const more=group();
      act(more,'smaller',tr('Make it smaller','Perkecil langkah'),()=>{
        selected.path=4;
        when();
      }).hidden=selected.path===4;
      act(more,'shelve',tr('Let this one go','Lepaskan benih ini'),()=>{
        journal.plan=null;
        store();
        choose();
      });
      actions();
      end();
    }
    function checkin() {
      pending={outcome:null,barrier:'skipped',energy:'skipped'};
      header(tr('A private moment','Waktu untuk diri sendiri'),tr('How did it go?', 'Bagaimana hasilnya?'),tx(seeds[selected.id][3]));
      hint(tr('Every answer grows the same flower. If you have not tried it yet, come back later.',
        'Semua jawaban menumbuhkan bunga yang sama. Kalau belum mencoba, kembali saja nanti.'));
      line(tr('Your experience','Pengalamanmu'));
      options('outcome',outcomes,()=>pending.outcome,k=>{
        pending.outcome=k;
        record.disabled=false;
      });
      line(tr('What got in the way?  ·  Optional','Apa kendalanya?  ·  Opsional'));
      options('barrier',barriers,()=>pending.barrier,k=>pending.barrier=k);
      line(tr('Energy now  ·  Optional','Tenaga sekarang  ·  Opsional'));
      options('energy',energy,()=>pending.energy,k=>pending.energy=k);
      const bar=group();
      const record=act(bar,'plant',tr('Plant at Starwell','Tanam di Starwell'),()=>{
        if (!journal.plan || !pending?.outcome) return;
        const event=cleanLog({...journal.plan,...pending,at:Date.now()});
        if (!event) return;
        journal.log.push(event);
        journal.plan=null;
        pending=null;
        store();
        CH.Audio.chime();
        opened(event);
      },true);
      record.disabled=true;
      act(bar,'later',tr('Not yet','Belum'),current);
      hint(tr('Only you see the answer. A flower shows its colour, never how it went.',
        'Jawaban hanya untukmu. Bunganya hanya menunjukkan warna, bukan hasilnya.'));
    }
    function opened(event) {
      const r=CH.realmById(event.id);
      selected={...event};
      const message={
        helped:tr('What made it work? Keep that part, not the whole routine.', 'Apa yang membantu? Pertahankan bagian itu, bukan seluruh rutinitas.'),
        same:tr('No difference is useful to know. Change one detail or leave it here.', 'Tidak ada perubahan pun berarti. Ubah satu detail atau cukupkan di sini.'),
        harder:tr('That is a reason to change the step, not a judgement about you. It is fine to stop.', 'Itu alasan untuk mengubah langkahnya, bukan menilai dirimu. Tidak apa-apa berhenti.'),
        rest:tr('Rest has a place in the garden. There is nothing to catch up on.', 'Istirahat juga punya tempat di kebun. Tidak ada yang harus dikejar.'),
      };
      header(r.name+'  /  Starwell',tr('A flower by the pier','Bunga di dermaga'),message[event.outcome]);
      make(body,'blockquote','',tx(seeds[event.id][3]));
      if (CH.Save.data.started && origin!=='title' && CH.Player.av.g.visible) {
        act(group(),'visit',tr('Visit my garden','Kunjungi kebunku'),()=>{
          CH.Harbours.land(CH.Harbours.towns[0],()=>{
            CH.Game.resume(true);
            CH.Game.saveNow();
          });
        },true);
      } else hint(tr('On your next walk, take the turn to Starwell on the Ray bridge.', 'Saat berjalan lagi, belok ke Starwell di jembatan Ray.'));
      const more=group();
      act(more,'try-small',tr('Try a smaller step','Coba langkah kecil'),()=>{
        selected.path=4;
        when();
      });
      act(more,'repeat',tr('Try again','Coba lagi'),when);
      act(more,'another',tr('Another colour','Warna lain'),palette);
      if (event.outcome==='helped' && event.path!==5) {
        act(more,'give',tr('Pay it forward','Bantu sesama'),()=>{
          selected.path=5;
          when();
        });
      }
      if (event.outcome==='helped') hint(tr('If someone asks, share the idea and let them change it. The card never includes your check-in.',
        'Jika ada yang bertanya, bagikan idenya dan biarkan mereka mengubahnya. Kartu tidak memuat catatanmu.'));
      const bar=group();
      act(bar,'idea',tr('Save just the idea','Simpan idenya saja'),saveCard);
      act(bar,'review',tr('My week','Pekan ini'),review);
      end();
    }
    function review() {
      const date=new Date();
      date.setHours(0,0,0,0);
      date.setDate(date.getDate()-6);
      const recent=journal.log.filter(v=>!filterWeek||v.at>=date.getTime());
      header(tr('Your field notes','Catatan perjalanan'),filterWeek?tr('The last seven days','Tujuh hari terakhir'):tr('All check-ins','Semua catatan'),
        tr('What helped? What took more energy than it gave back? What could you stop doing?', 'Apa yang membantu? Apa yang menguras tenaga? Apa yang bisa kamu hentikan?'));
      if (!recent.length) hint(tr('No entries in this view. Nothing to make up.', 'Belum ada catatan di sini. Tak ada yang harus dikejar.'));
      else {
        const total=make(body,'div','grow-summary');
        for (const [category,label] of Object.entries(outcomes)) {
          const item=make(total,'div');
          make(item,'b','',String(recent.filter(r=>r.outcome===category).length));
          make(item,'span','',tx(label));
        }
      }
      const bar=group();
      act(bar,'dates',filterWeek?tr('All entries','Semua catatan'):tr('Last seven days','Tujuh hari terakhir'),()=>{
        filterWeek=!filterWeek;
        review();
      });
      act(bar,'privacy',tr('Privacy & data','Privasi & data'),privacy);
      act(bar,'previous',tr('Back','Kembali'),home);
      for (const e of recent.slice().reverse()) {
        const row=make(body,'div','grow-entry');
        const dateLabel=new Date(e.at).toLocaleDateString(CH.lang()==='id'?'id-ID':'en-GB',{day:'numeric',month:'short',year:'numeric'});
        make(row,'b','',dateLabel+'  ·  '+CH.realmById(e.id).name+'  ·  '+tx(outcomes[e.outcome]));
        make(row,'p','',tx(seeds[e.id][e.path]));
        const bits=[tx(cues[e.cue])];
        if (e.energy!=='skipped') bits.push(tr('Energy: ','Tenaga: ')+tx(energy[e.energy]));
        if (e.barrier!=='skipped') bits.push(tr('Obstacle: ','Kendala: ')+tx(barriers[e.barrier]));
        make(row,'p','atlas-hint',bits.join('  ·  '));
      }
    }
    function privacy() {
      header(tr('Garden settings','Pengaturan kebun'),tr('Yours to keep or erase','Milikmu untuk disimpan atau dihapus'),
        tr('Plans and check-ins live in this browser, separately from the story. Others using this browser profile could read them. They are not uploaded or used to score you.',
           'Rencana dan catatan tersimpan di peramban ini, terpisah dari cerita. Orang yang memakai profil peramban ini bisa membacanya. Data tidak diunggah atau dipakai untuk menilaimu.'));
      hint(tr('A new journey keeps the garden. Resetting the entire game erases it. A pocket card includes only the exercise and cue. The private export includes all your check-ins.',
        'Kebun tetap ada saat memulai perjalanan baru. Mengatur ulang seluruh gim akan menghapusnya. Kartu hanya berisi latihan dan pengingat. Ekspor pribadi meliputi semua catatan.'));
      const bar=group();
      act(bar,'export',tr('Export private data','Ekspor data pribadi'),()=>{
        const url=URL.createObjectURL(new Blob([JSON.stringify(journal,null,2)],{type:'application/json'}));
        saveFile(url,'Chromatica-private-garden.json');
        setTimeout(()=>URL.revokeObjectURL(url),30000);
      });
      act(bar,'erase',tr('Erase garden','Hapus kebun'),()=>{
        header(tr('Garden settings','Pengaturan kebun'),tr('Erase the garden?', 'Hapus kebun?'),
          tr('The flowers, check-ins and current plan will be removed. Your story and Aura will stay. This cannot be undone.',
            'Bunga, catatan, dan rencana saat ini akan dihapus. Cerita dan Auramu tetap ada. Ini tidak dapat dibatalkan.'));
        const confirm=group();
        act(confirm,'cancel',tr('Keep it','Simpan'),privacy);
        act(confirm,'confirm',tr('Erase my garden','Hapus kebunku'),()=>{
          clear();
          home();
        });
      });
      back();
    }
    home();
  }
  CH.Garden={render,suggest,clear,colours,seeds,paint};
})();
