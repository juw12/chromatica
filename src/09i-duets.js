/* A duet is a conversation prompt. The two public colour names are sufficient.
   The free text input and the other person's responses are never stored. */
(() => {
  'use strict';
  const K = CH.Colours;
  const H = CH.Harbours;
  const D = () => CH.Save.data;
  const $ = id => document.getElementById(id);
  const tx = v => v[CH.lang()];
  const tr = (en,id) => CH.lang() === 'id' ? id : en;
  const name = id => K.C[id].name;
  const label = p => name(p.top) + ' + ' + name(p.second);
  const parse = value => {
    const parts = value.trim().toLowerCase().split(/[\s+,/·]+/);
    if (parts.length!==2 || parts[0]===parts[1] || !parts.every(id=>K.IDS.includes(id))) return null;
    return {top:parts[0], second:parts[1]};
  };
  const tasks = {
    ray: ['Find a route neither of you has walked.', 'Cari jalan yang belum pernah kalian lalui.'],
    citrine: ['Give a name to one small victory.', 'Beri nama pada satu kemenangan kecil.'],
    ember: ['Make the first move on a plan you keep postponing.', 'Mulai satu rencana yang selalu kalian tunda.'],
    rose: ['Recall a detail your friend thought nobody noticed.', 'Ingat satu hal kecil yang dikira temanmu luput dari perhatian.'],
    bloom: ['Make up a new ending to a story you both know.', 'Ciptakan akhir baru untuk cerita yang kalian kenal.'],
    violet: ['Describe the place you wish existed on this street.', 'Ceritakan tempat impianmu di jalan ini.'],
    indigo: ['Ask the question you almost skipped.', 'Ajukan pertanyaan yang nyaris kamu lewatkan.'],
    cerulean: ['Draw a map of what you know and what you are guessing.', 'Petakan apa yang kalian tahu dan apa yang masih dugaan.'],
    teal: ['Look for a third option you would both enjoy.', 'Cari pilihan ketiga yang kalian sukai.'],
    jade: ['Notice who needs a moment to catch up.', 'Perhatikan siapa yang butuh waktu untuk menyusul.'],
    stone: ['Give a promise a place and a date.', 'Tentukan tempat dan tanggal untuk sebuah janji.'],
    dusk: ['Choose one thing that can be left behind.', 'Pilih satu hal yang boleh ditinggalkan.'],
  };
  function crossing(a,b) {
    const overlap = [a.top,a.second].filter(id=>[b.top,b.second].includes(id));
    const contrast = K.PAIRS.find(([x,y])=>[x,y].includes(a.top)&&[x,y].includes(b.top)&&a.top!==b.top);
    let title, prompt;
    if (a.top===b.top && a.second===b.second) {
      title=tr('Twin lanterns','Lentera kembar');
      prompt=tr('You brought the same two lights. Which different choices led you here?', 'Kalian membawa dua cahaya yang sama. Pilihan berbeda apa yang membawa kalian ke sini?');
    } else if (a.top===b.top) {
      title=tr('One starting point','Satu titik awal');
      prompt=tr(`You both begin with ${name(a.top)}. When would ${name(a.second)} take a different path from ${name(b.second)}?`,
        `Kalian sama-sama berawal dari ${name(a.top)}. Kapan jalan ${name(a.second)} berbeda dari ${name(b.second)}?`);
    } else if (overlap.length===2) {
      title=tr('A mirror at sea','Cermin di laut');
      prompt=tr('Your colours trade places. When does each of you prefer to take the lead?', 'Posisi warna kalian terbalik. Kapan masing-masing ingin memimpin?');
    } else if (contrast) {
      title=tr('Opposite banks','Dua tepi');
      const [x,y] = a.top===contrast[0] ? contrast.slice(2) : [contrast[3],contrast[2]];
      prompt=tr(`Where could ${tx(x)} help? Where might ${tx(y)} help more?`, `Kapan ${tx(x)} membantu? Kapan ${tx(y)} lebih berguna?`);
    } else if (overlap.length) {
      title=tr('A shared thread','Benang merah');
      prompt=tr(`${name(overlap[0])} runs through both journeys. Which moment brought it out in each of you?`,
        `${name(overlap[0])} muncul di kedua perjalanan. Kapan warna itu terlihat pada diri masing-masing?`);
    } else {
      title=tr('Four winds','Empat angin');
      prompt=tr(`You have four different colours. What could ${name(a.second)} notice that ${name(b.second)} might miss? Then swap.`,
        `Kalian memiliki empat warna berbeda. Apa yang bisa dilihat ${name(a.second)} namun terlewat oleh ${name(b.second)}? Lalu bergantian.`);
    }
    return {title,prompt,first:tr(...tasks[a.top]),next:tr(...tasks[b.top===a.top?b.second:b.top])};
  }

  function draw(canvas,a,b) {
    canvas.width=1080;
    canvas.height=1350;
    const c=canvas.getContext('2d');
    const rand=CH.U.rng(CH.U.hash(label(a)+'|'+(b?label(b):'')));
    const tau=Math.PI*2;
    const ink='#fff0cd';
    const blue='#091327';
    const col=id=>CH.realmById(id).ui;
    const circle=(x,y,r,fill,stroke,w=1)=>{
      c.beginPath();
      c.arc(x,y,r,0,tau);
      if (fill) { c.fillStyle=fill; c.fill(); }
      if (stroke) { c.strokeStyle=stroke; c.lineWidth=w; c.stroke(); }
    };
    const line=(x,y,u,v,colour,width=1)=>{
      c.beginPath();
      c.moveTo(x,y);
      c.lineTo(u,v);
      c.strokeStyle=colour;
      c.lineWidth=width;
      c.stroke();
    };
    const halo=(x,y,r,hue)=>{
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,hue+'d9');
      g.addColorStop(1,hue+'00');
      c.fillStyle=g;
      c.fillRect(x-r,y-r,2*r,2*r);
    };
    const text=(value,x,y,size,max=950,face='Unbounded',color=ink)=>{
      c.font=`500 ${size}px ${face}, sans-serif`;
      c.textAlign='center';
      c.fillStyle=color;
      c.fillText(value,x,y,max);
    };
    const sky=c.createLinearGradient(0,0,0,1110);
    sky.addColorStop(0,'#050a1d');
    sky.addColorStop(0.46,'#14285a');
    sky.addColorStop(0.63,'#865779');
    sky.addColorStop(0.79,blue);
    sky.addColorStop(1,'#050e21');
    c.fillStyle=sky;
    c.fillRect(0,0,1080,1350);
    const lights=b?[[328,a],[752,b]]:[[540,a]];
    for (const [x,p] of lights) {
      halo(x,570,610,col(p.top));
      halo(x,423,328,col(p.second));
    }
    for (let i=0;i<1140;i++) {
      const x=rand()*1080, y=rand()*715;
      circle(x,y,0.42+1.65*rand(),rand()>.06?'#fff5cf94':ink);
      if (i%63===0) {
        line(x-6,y,x+6,y,ink,1.5);
        line(x,y-9,x,y+9,ink,1.5);
      }
    }
    for (const [x,p] of lights) {
      const y=404;
      for (const r of [197,224,239]) circle(x,y,r,null,'#fff8e083',1.8);
      for (let i=0;i<12;i++) {
        const angle=CH.realmById(CH.REALMS[i].id).angle;
        const dx=Math.sin(angle),dy=-Math.cos(angle);
        line(x+dx*215,y+dy*215,x+dx*248,y+dy*248,ink,1.6);
        if ([p.top,p.second].includes(CH.REALMS[i].id)) circle(x+dx*224,y+dy*224,11,CH.REALMS[i].ui,ink,3);
      }
      const sun=c.createLinearGradient(x-85,270,x+89,563);
      sun.addColorStop(0,ink);
      sun.addColorStop(0.44,col(p.top));
      sun.addColorStop(1,col(p.second));
      circle(x,y,160,sun,ink,4);
      circle(x+19,y-19,133,'#061329');
      halo(x,y,100,col(p.top));
      c.beginPath();
      for(let i=0;i<16;i++) {
        const radius=i%2?13:i%4?32:66;
        c.lineTo(x+Math.sin(tau*i/16)*radius,y+Math.cos(tau*i/16)*radius);
      }
      c.fillStyle=ink;
      c.fill();
      line(x,y+164,x,742,ink,1.7);
    }
    for (const layer of [0,1,2]) {
      c.beginPath();
      c.moveTo(0,760);
      for (let i=0;i<=24;i++) {
        const edge=Math.abs(i-12)/12;
        c.lineTo(i*45,693+layer*23-edge*(55+115*rand()));
      }
      c.lineTo(1080,760);
      c.fillStyle=['#30284566','#182544be',blue][layer];
      c.fill();
    }
    for(let i=0;i<30;i++) {
      const x=rand()*1080;
      const h=12+94*rand()*Math.abs(x-540)/540;
      c.fillStyle=blue;
      c.fillRect(x,757-h,36,h+8);
      c.beginPath();
      c.moveTo(x-4,757-h);
      c.lineTo(x+18,724-h);
      c.lineTo(x+40,757-h);
      c.fill();
      c.fillStyle=ink;
      c.fillRect(x+11,765-h,5,8);
    }
    for(let i=0;i<690;i++) {
      const t=rand(),y=764+t*188;
      const [x,p]=lights[i%lights.length];
      const u=x+(rand()-0.5)*(134+390*t);
      c.globalAlpha=(1-t)*rand();
      line(u,y,u+rand()*60,y,i%3===0?ink:col(p.top),2.5);
    }
    c.globalAlpha=1;
    text('C H R O M A T I C A',540,89,29);
    text(b ? crossing(a,b).title : tr('My first light','Cahaya pertamaku'),540,1035,69);
    for (const [i,[x,p]] of lights.entries()) {
      text(label(p),b?(i?780:300):540,1145,41,b?424:800,'Figtree','#f2f6ff');
    }
    if (b) line(540,1100,540,1152,'#ffe8c797',2);
    text('S T A R W E L L     /     ' + (b ? tr('TWO TRAVELLERS','DUA PENGEMBARA') : tr('ONE TRAVELLER','SATU PENGEMBARA')),540,1264,24,945,'Figtree');
  }

  function harbours(body,{make,button,origin,intro,tab}) {
    const n=H.towns.filter(H.known).length;
    $('atlas-caption').textContent=CH.t('atlasHavens')+'  ·  '+n+' / 4';
    intro.textContent=tr('Letters answered','Surat terbalas')+'  ·  '+H.total()+' / 3';
    const chart=make($('atlas-wheel'),'div','pass-chart');
    for (const t of H.towns) {
      const sigil=make(chart,'div','pass-sigil');
      sigil.innerHTML=CH.glyph(t.id);
      sigil.style.color=H.known(t)?t.accent:'#8196b4';
      sigil.classList.toggle('kept',!!H.complete(t) || (!t.friend && H.known(t)));
    }
    make(body,'h2','',tr('Hidden harbours','Pelabuhan rahasia'));
    const playable=D().started && origin!=='title';
    const text=playable ? tr('Take a side pier off a bridge. In each town, hear both keepers and answer a letter. Your reply changes the skyline.',
       'Belok ke dermaga samping. Dengarkan dua penjaga di tiap kota, lalu balas surat. Jawabanmu mengubah pemandangan.') :
       tr('Start or continue a journey. Take the turn on the Ray bridge, or open this page while walking to follow a lantern.',
       'Mulai atau lanjutkan perjalanan. Belok di jembatan Ray atau buka halaman ini saat berjalan untuk mengikuti lentera.');
    make(body,'p','atlas-lead',text);
    const preview=button(body,tr('View Nightjar','Lihat Nightjar'),CH.Nightjar.preview,'duet-nav');
    preview.id='nj-preview';
    const list=make(body,'div','port-list');
    for (const t of H.towns) {
      const row=make(list,'div','atlas-row port');
      row.style.setProperty('--pier',t.accent);
      const info=make(row,'div','atlas-words');
      const state=H.state(t);
      const choice=H.memory(t);
      make(info,'b','',t.name+'  ·  '+(t.who||tr('Your light','Cahayamu')));
      if (choice) {
        make(info,'p','port-kept',tx(choice.title));
        make(info,'p','atlas-hint',tx(choice.after));
      } else if (H.known(t)) {
        make(info,'p','',tx(t.culture));
        if (t.friend) {
          make(info,'p','atlas-hint',state.clues===3 ? tr('Answer at the central lamp.','Balas di lampu tengah.') :
             t.voices.map(([person],i) => person+((state.clues & (1<<i)) ? tr(' · heard',' · selesai') : '')).join('   /   '));
        } else {
          make(info,'p','atlas-hint',D().guestLight ? label(D().guestLight) : tr('Your colours take shape here.', 'Warnamu terlihat di sini.'));
        }
      } else make(info,'p','',tx(t.hint));
      if (playable) {
        const tracked=D().harbourRoute===t.id;
        const sail=H.known(t) || H.known(H.towns[0]);
        const key=sail?tr('Sail','Berlayar'):tracked?tr('Stop','Berhenti'):CH.t('atlasTrack');
        const go=button(row,key,()=>{
          if (sail) CH.Nightjar.sail(t,()=>{
            CH.Game.resume(true);
            CH.Game.saveNow();
          });
          else H.route(t);
        },'atlas-mini');
        go.dataset.haven=t.id;
        go.setAttribute('aria-label',key+' · '+t.name);
      }
    }
    if (H.total()===3) make(body,'blockquote','',tr('A seat at the table is waiting at Starwell.','Satu kursi di Starwell menunggumu.'));
    button(body,tr('Light Starwell with a friend','Terangi Starwell bersama teman'),()=>tab('friends'),'duet-nav');
  }
  function friends(body,{make,button,intro,tab}) {
    const mine=H.profile();
    const heading=tr('Two travellers','Dua pengembara');
    const slot=$('atlas-wheel');
    $('atlas-caption').textContent='Starwell';
    intro.textContent=tr('Two colours are enough. No names or accounts.', 'Cukup dua warna. Tanpa nama atau akun.');
    make(body,'h2','',heading);
    if (!mine) {
      const seal=make(slot,'div','pass-sigil');
      seal.innerHTML=CH.glyph('violet');
      make(body,'p','atlas-lead',tr('Answer the first three story choices to find your two colours. Come back to compare them with a friend.',
        'Jawab tiga pilihan awal untuk menemukan dua warnamu. Kembali ke sini untuk membandingkannya dengan milik teman.'));
      return;
    }
    const paper=make(slot,'canvas','duet-canvas');
    paper.setAttribute('role','img');
    let other=null;
    const show=guest=>{
      other=guest;
      draw(paper,mine,other);
      paper.setAttribute('aria-label',label(mine)+(other?' / '+label(other):''));
    };
    show(D().guestLight);
    make(body,'p','atlas-lead',tr('Send your two colours to a friend. Ask for theirs. Nothing is sent by the game.',
      'Kirim dua warnamu kepada teman. Tanyakan dua warnanya. Gim ini tidak mengirim apa pun.'));
    const mineRow=make(body,'div','duet-row');
    const own=make(mineRow,'b','duet-own', label(mine));
    const copy=button(mineRow,tr('Copy colours','Salin warna'), async()=>{
      try {
        await navigator.clipboard.writeText(label(mine));
        copy.textContent=tr('Copied','Tersalin');
      } catch {
        const text=document.createRange();
        text.selectNodeContents(own);
        const select=getSelection();
        select.removeAllRanges();
        select.addRange(text);
        copy.textContent=tr('Select and copy','Pilih dan salin');
      }
    });
    const entryLabel=make(body,'label','duet-label',tr('Their two colours','Dua warna teman'));
    entryLabel.htmlFor='duet-entry';
    const fields=make(body,'div','duet-row');
    const input=make(fields,'input','duet-entry');
    input.id='duet-entry';
    input.placeholder='Jade + Ember';
    input.autocomplete='off';
    input.spellcheck=false;
    input.maxLength=40;
    const compare=button(fields,tr('Compare','Bandingkan'),()=>submit(),'duet-go');
    compare.id='duet-compare';
    const error=make(body,'p','duet-error');
    error.setAttribute('role','alert');
    const pane=make(body,'div','duet-pane');
    const pick=make(body,'div','duet-pick');
    const status=make(body,'p','atlas-hint');
    status.setAttribute('aria-live','polite');
    function feedback() {
      const guest=D().guestLight;
      status.replaceChildren();
      if (guest) {
        make(status,'span','',tr('At Starwell: ','Di Starwell: ')+label(guest)+'. ');
        button(status,tr('Remove light','Hapus cahaya'),()=>{
          D().guestLight=null;
          CH.Save.save();
          tab('friends');
          $('duet-entry').focus();
        },'duet-remove').id='duet-remove';
      } else status.textContent=tr('Only the two colours you choose to light are kept on this device.',
        'Hanya dua warna yang kamu pilih untuk dinyalakan yang tersimpan di perangkat ini.');
    }
    function result(p) {
      show(p);
      pane.replaceChildren();
      pick.hidden=true;
      const meeting=crossing(mine,p);
      const head=make(pane,'h3','',meeting.title);
      make(pane,'p','duet-roles',label(mine)+'  /  '+label(p));
      make(pane,'p','',meeting.prompt);
      const tools=make(pane,'div','duet-tools');
      button(tools,tr('Save duet card','Simpan kartu'),()=>{
        const a=document.createElement('a');
        a.download='Chromatica-'+name(mine.top)+'-'+name(p.top)+'.png';
        a.href=paper.toDataURL('image/png');
        document.body.appendChild(a);
        a.click();
        a.remove();
      }).id='duet-save';
      const pin=button(tools,tr('Light Starwell','Terangi Starwell'),()=>{
        D().guestLight={...p};
        CH.Save.save();
        CH.Audio.chime();
        feedback();
        pin.disabled=true;
        pin.textContent=tr('Lit at Starwell','Starwell menyala');
      });
      pin.id='duet-pin';
      if (D().guestLight && label(D().guestLight)===label(p)) {
        pin.disabled=true;
        pin.textContent=tr('Lit at Starwell','Starwell menyala');
      }
      make(pane,'b','duet-label',tr('Try this together','Coba bersama'));
      make(pane,'p','',name(mine.top)+' · '+meeting.first);
      make(pane,'p','',name(p.top===mine.top?p.second:p.top)+' · '+meeting.next);
      head.tabIndex=-1;
      return head;
    }
    function edit() {
      if (other) show(null);
      error.textContent='';
      pane.replaceChildren();
      pick.hidden=false;
    }
    function submit() {
      const p=parse(input.value);
      if (!p) {
        edit();
        error.textContent=tr('Choose two different colours, for example Jade + Ember.', 'Pilih dua warna berbeda, misalnya Jade + Ember.');
        return;
      }
      input.value=label(p);
      error.textContent='';
      const head=result(p);
      head.focus({preventScroll:true});
      head.scrollIntoView({block:'nearest'});
    }
    input.oninput=edit;
    input.onkeydown=e=>{
      if (e.key==='Enter') {
        e.preventDefault();
        submit();
      }
    };
    const open=button(body,tr('Visit the harbours','Lihat pelabuhan'),()=>tab('havens'),'duet-nav');
    open.id='duet-visit';
    for (const r of CH.REALMS) {
      const swatch=button(pick,r.name,()=>{
        edit();
        const first=input.value.trim().toLowerCase();
        if (K.IDS.includes(first) && first!==r.id) {
          input.value=name(first)+' + '+r.name;
          submit();
        } else input.value=r.name;
      });
      swatch.dataset.pigment=r.id;
      swatch.style.setProperty('--pigment',r.ui);
    }
    if (D().guestLight) {
      input.value=label(D().guestLight);
      result(D().guestLight);
    }
    feedback();
  }
  function render(body,page,ui) {
    if (page==='friends') friends(body,ui);
    else harbours(body,ui);
  }
  CH.Duets={render,parse,crossing,draw};
})();
