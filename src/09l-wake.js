/* Lanternwake. Follow, steer, chime. Scores belong to the skiff, not to the Aura.
   Only the three notes on the Ray bridge live inside a particular story. */
(() => {
  'use strict';
  const W = CH.Wake = {};
  const H = CH.Harbours;
  const A = CH.Audio;
  const U = CH.U;
  const $ = id => document.getElementById(id);
  const tr = (en,id) => CH.lang()==='id' ? id : en;
  const word = (id,text) => {
    if ($(id).textContent!==text) $(id).textContent=text;
  };
  const slot = 'chromatica.wake.v1';
  const routes = {
    ray: {
      lanes:[0,-2.9,-3.8,2.3,3.6,-.4,-3.1,2.4], need:6, half:1.94, gap:2.64, speed:7.8, currents:[],
      line:()=>tr('The first ferry is due. The keeper needs six lights to guide it home.',
        'Perahu pertama hampir tiba. Penjaga butuh enam cahaya untuk menuntunnya pulang.'),
      event:()=>tr('The keepers release the sky lanterns.','Para penjaga melepas lentera langit.'),
      thanks:()=>tr('A small hand waves from the first ferry. You wave back.',
        'Tangan kecil melambai dari perahu pertama. Kamu membalas lambaian itu.')
    },
    ember: {
      lanes:[-1.7,3.3,3.9,-2.4,-3.6,0,3.9,-1.7,-3,2.7], need:7, half:1.65, gap:2.03, speed:9.2, currents:[[3,5,-2.2]],
      line:()=>tr('Cinder fires the kilns in pairs. Listen for the quick second beat.',
        'Cinder menyalakan dua tungku sekaligus. Dengarkan ketukan kedua yang cepat.'),
      event:()=>tr('Cinder: the kilns are firing! Follow the glow.','Cinder: tungku menyala! Ikuti cahayanya.'),
      thanks:()=>tr('A cup, still warm. Cinder stamped the shape of your wake in its clay.',
        'Cangkir yang masih hangat. Cinder menorehkan jejak perahumu di tanah liatnya.')
    },
    cerulean: {
      lanes:[0,2.6,-1,-3.6,1.4,3.3,-2.7,.8,-3.3,2.6,-1.6,0], need:9, half:1.66, gap:2.24, speed:8.8, currents:[[2,4,1.4],[7,9,-1.5]],
      line:()=>tr('Kestrel tied the gates to kites. Follow them as they drift with the wind.',
        'Kestrel mengikat gerbang ke layang-layang. Ikuti gerbang yang tertiup angin.'),
      event:()=>tr('Kestrel: here comes the great kite!','Kestrel: itu layang-layang raksasa!'),
      thanks:()=>tr('One last kite dips its tail to the water. A sailor’s bow, says Kestrel.',
        'Layang-layang terakhir menyentuh air dengan ekornya. Salam pelaut, kata Kestrel.')
    },
    rose: {
      lanes:[-1.3,3.7,-3.7,-.5,2.8,-2.9,-3.8,3.1,0,-3.5,3.5,1.7,-2.9,0], need:11, half:1.46, gap:1.9, speed:10.2,
      currents:[[3,4,1.4],[8,9,-1.4],[11,12,-1.4]],
      line:()=>tr('Briar’s garden is in bloom. The arches sway, and the tide runs with you. Ease off before you overshoot.',
        'Kebun Briar berbunga. Gerbang bergoyang dan arus ikut mendorongmu. Kurangi kemudi sebelum kebablasan.'),
      event:()=>tr('Briar: the floating orchard is drifting by.','Briar: kebun terapung sedang lewat.'),
      thanks:()=>tr('Briar slips a petal into your logbook. Years later it still smells of salt.',
        'Briar menyelipkan kelopak di buku perjalananmu. Bertahun-tahun kemudian, aromanya masih asin.')
    }
  };
  const ports = H.towns;
  const course = port => routes[port.id];
  const count = port => course(port).lanes.length;
  const records = new Map();
  const best = port => records.get(port.id) || {hits:0,echo:0};
  const better = (a,b) => a.hits>b.hits || (a.hits===b.hits && a.echo>b.echo);
  function load() {
    try {
      const book = JSON.parse(localStorage.getItem(slot));
      for (const port of ports) {
        const saved = book?.[port.id];
        if (!Number.isInteger(saved?.hits) || !Number.isInteger(saved.echo)) continue;
        if (saved.hits>count(port) || saved.echo<0 || saved.echo>saved.hits) continue;
        if (better(saved,best(port))) records.set(port.id,{hits:saved.hits,echo:saved.echo});
      }
    } catch { /* optional, isolated log; unsaved play is always available */ }
  }
  W.clear = () => {
    records.clear();
    try { localStorage.removeItem(slot); } catch { CH.Save.notify('storageOff'); }
  };
  W.award = port => {
    const entry = best(port);
    if (entry.hits===count(port) && entry.echo>=Math.ceil(count(port)/2)) return 2;
    return entry.hits>=course(port).need ? 1 : 0;
  };
  // True once every crossing is built and uploaded, before any run can stall on it.
  W.warm = () => !!channel && ports.every(p=>channel.ready(p));
  W.title = () => {
    const total = ports.filter(p=>W.award(p)).length;
    word('wake-earned', total ? tr(`${total} / 4 bells`,`${total} / 4 lonceng`) : tr('Quick play','Main cepat'));
  };

  // These three chimes lead to a *real* first choice at the fork. No invisible
  // checkpoint, forced camera move or change to an active Atlas route.
  let notes, makeChannel, channel, lane;
  // The shallows on both sides can be waded, so the song leads there too.
  const beside = pos => Math.abs(pos.x)<11;
  const onBridge = pos => pos.z>28 && pos.z<81.5 && beside(pos);
  const unclaimed = n => !(CH.Save.data.bridgeNotes & (1<<n));
  const towards = (pos,n) => Math.hypot(pos.x-n.x,pos.z-n.z);
  const close = pos => notes.find(n=>unclaimed(n.i) && towards(pos,n)<8);
  // A bridge picked on the map is the walker's own plan: the song stays quiet on the island until the next journey.
  let roaming = false;
  W.roam = id => { roaming = id!=='ray'; };
  const waiting = () => !CH.flags.autoplay && !CH.Save.data.guiding && !CH.Save.data.roadPin &&
    !CH.Save.data.harbourRoute && !CH.Waystars.target() && !H.met(ports[0]) && CH.Save.restoredCount()===0;
  // It is easy to run past the turn, or to set off backwards. Until Ray begins, the song keeps pointing back at the boat.
  const passed = pos => pos.z>=81.5 && pos.z<CH.WORLD.lakeR-10 && beside(pos);
  const island = pos => !roaming && pos.z<=28 && Math.hypot(pos.x,pos.z)<CH.WORLD.prismR+4;
  W.leads = pos => (onBridge(pos) || passed(pos) || island(pos)) && waiting();
  function collect(n) {
    if (!unclaimed(n.i)) return;
    CH.Save.data.bridgeNotes |= 1<<n.i;
    const got = notes.filter(v=>!unclaimed(v.i)).length;
    if (!CH.Save.settings.reduceMotion) {
      const col = CH.col(n.colour);
      CH.FX.burst(n.mesh.position,col,32,6,.5,.76,null,true);
      CH.FX.ring(n.mesh.position,col,.35,4.4,.67,.85);
    }
    n.mesh.visible=false;
    if (got===3) {
      A.joinMotif();
      CH.UI.toast(tr('Three notes. A boat answers at Starwell.','Tiga nada. Perahu di Starwell menjawab.'),2400);
    } else {
      A.mote(got-1);
    }
    CH.Game.saveNow();
  }
  W.bridge = (pos,time) => {
    lane.visible=Math.abs(pos.x)<96 && pos.z>-25 && pos.z<180;
    const playing = CH.Game.state==='explore' && onBridge(pos);
    for (const n of notes) {
      const m=n.mesh;
      m.visible=playing && unclaimed(n.i);
      if (!m.visible) continue;
      m.position.y=n.y+.18*Math.sin(time*1.9+n.i);
      m.rotation.y=.24*Math.sin(time+n.i);
      if (towards(pos,n)<2.26) collect(n);
    }
  };
  W.call = pos => {
    const n = onBridge(pos) && close(pos);
    if (n) collect(n);
  };
  const ahead = pos => notes.find(n=>unclaimed(n.i) && n.z>pos.z-1.6);
  W.bearing = pos => {
    if (!W.leads(pos)) return null;
    const port=ports[0];
    const next=ahead(pos);
    if (next) {
      const got=notes.filter(n=>!unclaimed(n.i)).length;
      return {x:0,z:next.z,tint:next.colour,title:tr('Boat song','Lagu perahu')+'  '+got+'/3'};
    }
    // At the turn the arrow swings onto the pier. It must not end on the bridge, short of the boat.
    return {...(towards(pos,port.turn)<4.5 ? port.places[0] : port.turn),tint:port.accent,title:port.name};
  };
  // One line at a time, long enough to read: how to walk, how to look, where to turn.
  W.lesson = pos => {
    if (!W.leads(pos)) return '';
    const {device,vel}=CH.Player;
    const say=(touch,pad,keys)=>tr(...(device==='touch' ? touch : device==='pad' ? pad : keys));
    if (passed(pos)) return tr('The boat is behind you now, at the lantern turn.','Perahunya kini di belakangmu, di belokan lentera.');
    if (!ahead(pos)) return tr('Take the turn at the lanterns to board Nightjar.','Belok di lentera untuk naik Nightjar.');
    if (close(pos) && Math.hypot(vel.x,vel.z)<1) {
      const press=say(['Tap the bell','Ketuk lonceng'],['Press X','Tekan X'],['Press F','Tekan F']);
      return tr(`Walk into the note. ${press} to call it from here.`,`Jalan ke arah nadanya. ${press} untuk memanggilnya dari sini.`);
    }
    if (CH.Save.data.bridgeNotes) {
      return say(['Drag on the right to look around.','Seret di sisi kanan untuk melihat sekeliling.'],
        ['Look around with the right stick.','Lihat sekeliling dengan stik kanan.'],
        ['Drag with the mouse to look around.','Seret dengan mouse untuk melihat sekeliling.']);
    }
    const move=say(['Push the circle at the lower left','Dorong lingkaran di kiri bawah'],['Push the left stick','Dorong stik kiri'],['Hold W or ↑','Tahan W atau ↑']);
    return tr(`${move} to follow the three notes to Starwell.`,`${move} untuk mengikuti tiga nada ke Starwell.`);
  };
  // The first causeway is narrow in the island's terrain LOD. Give the walkable
  // surface a matching timber skin; leave the break to Starwell open at z=77.
  function promenade(group,batch,lantern) {
    const b=batch();
    const bronze='#eab469', light='#ffdf90';
    for (let n=0;n<73;n++) {
      const z=35.5+n;
      b.box(0,1.347,z,10.22,.144,.99,n%2 ? '#29365a' : '#243151');
      if (n%6===1) b.gem(0,1.43,z,.119,.019,light,1.6);
    }
    for (const s of [-1,1]) {
      b.box(s*3.44,1.426,71.5,.049,.025,73,bronze,1.45);
      b.box(s*3.59,1.426,71.5,.024,.025,73,bronze);
      for (const [z,n] of [[35,39],[80,28]]) {
        b.box(s*5.07,1.39,z+n*.5,.16,.13,n,bronze,1.15);
      }
      for (const z of [41,52,64,73,81,92,104]) {
        const x=4.72*s;
        const y=(z===73 || z===81) ? 3.21 : 2.12;
        b.drum(x,1.6,z,.16,.18,.38,'#5c4241');
        b.drum(x,(1.62+y)*.5,z,.073,.09,y-1.56,'#594047');
        b.drum(x,y,z,.17,.17,.07,bronze);
        lantern(b,x,y+.41,z,1.27,light);
      }
    }
    const lane=b.mesh('Ray / boardwalk');
    group.add(lane);
    return lane;
  }
  W.build = (group,batch,lantern) => {
    lane=promenade(group,batch,lantern);
    load();
    CH.Nightjar.bells(port=>{
      // A plain bell takes the harbour colour; gold adds a gilded rim, a halo and a star.
      const bell=batch();
      lantern(bell,0,-.2,0,.64,port.accent);
      bell.spar([0,0,0],[0,-.12,0],.02,'#ffce85',2.4);
      const gold=batch();
      gold.rim(0,-.24,0,.27,.034,'#ffc34f',3.6);
      gold.rim(0,-.24,0,.37,.012,'#fff0b8',3.2);
      gold.gem(0,.17,0,.09,.22,'#ffd76a',4.4);
      return [bell.mesh('Ship bell / '+port.name),gold.mesh('Gold rim / '+port.name)];
    });
    notes=[46,58.5,70].map((z,i)=>{
      const colour=['#ffce87','#8aefff','#ffb4ce'][i];
      const b=batch();
      b.rim(0,0,0,.86,.027,colour,2.8);
      b.rim(0,0,0,.73,.013,colour,1.7);
      b.gem(0,0,0,.23,.62,colour,3.7);
      b.gem(0,0,0,.54,.07,0xffffff,3.4);
      for (const side of [-1,1]) {
        b.gem(.98*side,0,0,.058,.14,colour,2.7);
        b.gem(0,1.02*side,0,.073,.16,colour,2.4);
      }
      const mesh=b.mesh('Boat song / '+(i+1));
      const y=CH.World.height(0,z)+1.77;
      mesh.position.set(0,y,z);
      mesh.visible=false;
      group.add(mesh);
      return {x:0,z,y,i,colour,mesh};
    });
    makeChannel = () => CH.Channel(batch,lantern);
    bind();
  };

  // A single trip owns either a return to a menu OR the existing story arrival.
  // Replaying a song never calls land, and finishing it never starts a story save.
  let run = null;
  let activePort=ports[0];
  let device='keys';
  let sessionOnly=false;
  let pointer=null;
  const mode = state => run?.state===state;
  const keyset = new Set();
  const presses = new Map();
  const clearHands = () => {
    pointer=null;
    keyset.clear();
    presses.clear();
    if (run) run.aim=null;
    for (const id of ['wake-left','wake-right']) $(id).classList.remove('held');
  };
  const setMode = state => {
    clearHands();
    run.state=state;
    $('s-helm').dataset.state=state;
    $('wake-cockpit').hidden=state!=='playing';
    $('wake-chart').hidden=state==='playing';
    $('s-helm').scrollTop=0;
  };
  const echoWord = n => tr(n===1 ? 'echo' : 'echoes','gema');
  const notation = (n,total) => `${n.hits}/${total}  ·  ${n.echo} ${echoWord(n.echo)}`;
  const pilot = () => device==='pad' ? tr('Left stick','Stik kiri') :
    device==='touch' ? tr('Drag or hold ‹\u00a0›','Geser atau tahan ‹\u00a0›') : tr('←\u00a0→ to steer','←\u00a0→ untuk berbelok');
  // On the water a bell is only ever the prize. The press is an echo, an extra: called a bell too,
  // it read as the way to win one.
  const chime = () => device==='pad' ? 'A' : device==='touch' ? tr('Echo','Gema') : tr('Space','Spasi');
  const how = () => pilot() + '. ' + (device==='touch' ? tr('Tap the button when it glows for an extra echo.','Ketuk tombol saat menyala untuk gema tambahan.') :
    tr(`Press ${chime()} when the button glows for an extra echo.`,`Tekan ${chime()} saat tombol menyala untuk gema tambahan.`));
  const price = need => tr(`${need} arches earn a ship bell`,`${need} gerbang untuk lonceng kapal`);
  // A missed bell says how close it was and which habit cost the lights.
  function lesson(short) {
    const {left,right,current}=run.misses || {left:0,right:0,current:0};
    let text=tr(`${short} arch${short===1?'':'es'} short of the ship bell.`,`Kurang ${short} gerbang untuk lonceng kapal.`);
    const missed=run.missed || [];
    if (missed.length) {
      const list=missed.length>1 ? missed.slice(0,-1).join(', ')+tr(' and ',' dan ')+missed[missed.length-1] : String(missed[0]);
      text+=tr(` Missed arch${missed.length>1?'es':''} ${list}.`,` Gerbang terlewat: ${list}.`);
    }
    if (left>right) text+=tr(' Most misses drifted left.',' Kebanyakan meleset ke kiri.');
    else if (right>left) text+=tr(' Most misses drifted right.',' Kebanyakan meleset ke kanan.');
    if (current) text+=tr(` ${current} came inside a current: watch the chevrons and correct early.`,
      ` ${current} terjadi di dalam arus: perhatikan chevron dan koreksi lebih awal.`);
    else text+=tr(' Line up the small boat inside the band before each arch.',' Sejajarkan perahu kecil di dalam pita sebelum tiap gerbang.');
    return text;
  }
  function chart(state,focus=true) {
    if (state==='chart') run.drill=null;
    const {port,hits,echo} = run;
    const drill=run.drill!=null;
    const total=count(port);
    const target=course(port).need;
    const won = hits>=target;
    const previous=best(port);
    const earned = W.award(port);
    const pause=state==='paused', end=state==='result';
    setMode(state);
    $('s-helm').style.setProperty('--signal',port.accent);
    $('wake-routes').hidden=pause || end || run.story;
    $('wake-routes').setAttribute('aria-label',tr('Choose a crossing','Pilih lintasan'));
    for (const target of ports) {
      const chip=$('wake-'+target.id);
      chip.setAttribute('aria-pressed',target===port);
      const level=W.award(target);
      chip.dataset.award=level;
      chip.setAttribute('aria-label',target.name+(level===2 ? tr(' · Gold bell',' · Lonceng emas') : level ? tr(' · Bell',' · Lonceng') : ''));
    }
    const rank = ['I','II','III','IV'][ports.indexOf(port)];
    let caption=tr('Lanternwake  /  Crossing ','Lanternwake  /  Lintasan ')+rank;
    if (pause) caption=tr('At anchor','Berlabuh');
    if (end) caption=won ? tr('Passage lit','Lintasan terang') : tr('Lights to find','Cahaya yang tersisa');
    word('wake-name',port.name);
    let message=course(port).line();
    let task=tr(`Steer through ${target} of ${total} arches to earn a ship bell.`,
      `Lewati ${target} dari ${total} gerbang untuk meraih lonceng kapal.`);
    let record=previous.hits ? tr('Best  ','Rekor  ')+notation(previous,total) : '';
    if (pause) {
      message=tr(`${hits} lit · ${target} needed`,`${hits} menyala · perlu ${target}`);
      task=(run.away ? tr('Nightjar waited while Chromatica was in the background. ','Nightjar menunggu selama Chromatica di latar belakang. ')
        : tr('You dropped anchor. ','Kamu melepas jangkar. '))+how();
    } else if (end) {
      message=won ? course(port).thanks() : lesson(target-hits);
      const prize = hits===total && echo>=Math.ceil(total/2) ? tr('Golden bell','Lonceng emas') : tr('Ship bell','Lonceng kapal');
      // One name for one number: the chart, the cockpit and the result all say arches and ship bell.
      task=notation({hits,echo},total)+'  ·  '+(won ? prize : price(target));
      // Say what earned it while the player is looking at the prize.
      if (run.upgraded) record=tr(`${hits} arches lit: the ${prize.toLowerCase()} now hangs on Nightjar.`,
        `${hits} gerbang menyala: ${prize.toLowerCase()} kini terpasang di Nightjar.`);
      else if (run.record) record=tr('Personal best','Rekor baru');
      if (won && earned===1) record+=' '+tr(`Gold: all ${total} arches and ${Math.ceil(total/2)} echoes.`,
        `Emas: ${total} gerbang dan ${Math.ceil(total/2)} gema.`);
      if (sessionOnly) record=tr('Not saved · session only','Hanya untuk sesi ini');
      if (drill) {
        const length=run.marks.length, clean=hits===length;
        caption=tr('Practice','Latihan');
        message=tr(`${hits} of ${length} arches lit from arch ${run.drill+1}.`,`${hits} dari ${length} gerbang menyala mulai gerbang ${run.drill+1}.`)+
          (clean ? tr(' Clean. Try the full crossing.',' Bersih. Coba lintasan penuh.') : ' '+lesson(0).replace(/^[^.]*\.\s*/,''));
        task=tr('Practice never changes your best or your bell.','Latihan tidak mengubah rekor atau loncengmu.');
        record=previous.hits ? tr('Best  ','Rekor  ')+notation(previous,total) : '';
      }
    } else {
      if (earned===1) task=tr(`Gold: all ${total} arches and ${Math.ceil(total/2)} echoes.`,
        `Emas: ${total} gerbang dan ${Math.ceil(total/2)} gema.`);
      if (earned===2) task=tr('Gold bell aboard. How many echoes can you catch?',
        'Lonceng emas terpasang. Berapa gema yang bisa kamu raih?');
      task+=' '+how();
    }
    word('wake-caption',caption);
    word('wake-line',message);
    word('wake-task',task);
    word('wake-record',record);
    for (const target of ports) {
      const mine=best(target);
      word('wake-best-'+target.id, mine.hits ? `${mine.hits}/${count(target)} · ${mine.echo} ${echoWord(mine.echo)}` : tr('Not sailed','Belum'));
    }
    word('wake-start',pause ? tr('Resume','Lanjutkan') : end ? (drill ? tr('Practise again','Latih lagi') : tr('Sail again','Ulangi')) : tr('Set sail','Berlayar'));
    const practice=$('wake-drill');
    practice.hidden=!end || run.story || (!drill && run.firstMiss===null);
    if (!practice.hidden) word('wake-drill',drill ? tr('Full crossing','Lintasan penuh') :
      tr(`Practise from arch ${run.firstMiss+1}`,`Latihan dari gerbang ${run.firstMiss+1}`));
    $('wake-next').hidden=!pause && (!end || run.story);
    word('wake-next',pause ? tr('Restart','Mulai lagi') : tr('Routes','Rute'));
    word('wake-leave',run.story ? tr('Go ashore','Ke darat') : tr('Back','Kembali'));
    // With the bell won on the way to a harbour, the harbour is the next step. Otherwise it is the water.
    const lead=end && run.story && earned>0 ? 'wake-leave' : 'wake-start';
    for (const id of ['wake-start','wake-leave']) $(id).classList.toggle('lead',id===lead);
    // After a clean practice the next press is the full crossing, not the same practice again.
    if (focus) $(end && drill && hits===run.marks.length ? 'wake-drill' : lead).focus({preventScroll:true});
  }
  W.open = (town,done) => {
    if (run || !['title','sailing','story'].includes(CH.Game.state)) return;
    load();
    CH.Player.enabled=false;
    CH.Game.state='helm';
    CH.UI.show('s-helm',{noFocus:true});
    if (!channel) channel=makeChannel();
    channel.borrow(CH.Nightjar.helm());
    device=(CH.Player.device==='pad' || CH.Player.padPrev?.[0]) ? 'pad' : CH.flags.touch ? 'touch' : 'keys';
    run={port:town || activePort, story:!!town, done, clock:0, hits:0, echo:0,
      quiet:CH.Save.settings.reduceMotion, track:A.song, priorPause:!!A.paused};
    if (run.priorPause) A.pause(false);
    chart('chart');
    channel.portrait(0,run.port);
    channel.prepare(run.port,course(run.port));
  };
  function leave() {
    if (!run) return;
    const {done,track,priorPause}=run;
    clearHands();
    run=null;
    channel.release();
    A.glide(0);
    A.pause(priorPause);
    if (done) {
      if (track && track!==A.song) A.playSong(track.realm,{intensity:track.intensity});
      if (!track) A.stopSong();
      W.title();
      done();
    } else {
      CH.Game.title();
    }
  }
  // When the window loses focus the crossing waits, and the anchor card says why: the player did not stop it.
  function away() {
    if (!mode('playing')) return;
    run.away=true;
    pause();
  }
  function pause() {
    if (!mode('playing')) return;
    chart('paused');
    A.glide(0);
    A.pause(true);
  }
  W.back=()=>{
    if (mode('playing')) pause();
    else if (mode('paused')) start();
    else leave();
  };
  function finish() {
    const {port,hits,echo}=run;
    if (run.drill!=null) {
      A.glide(0);
      A.setIntensity(0);
      if (hits===run.marks.length) A.resolve();
      else A.ui('back');
      channel.portrait(run.clock,port);
      return chart('result');
    }
    const old = W.award(port);
    load();
    run.record=better({hits,echo},best(port));
    if (run.record) {
      records.set(port.id,{hits,echo});
      run.upgraded=W.award(port)>old;
      try {
        localStorage.setItem(slot,JSON.stringify(Object.fromEntries(records)));
        sessionOnly=false;
      } catch { sessionOnly=true; }
    }
    CH.Nightjar.sync(H.profile());
    A.glide(0);
    A.setIntensity(0);
    if (hits>=course(port).need) A.resolve();
    else A.ui('back');
    channel.portrait(run.clock,port);
    chart('result');
  }
  function start() {
    if (!run || mode('playing')) return;
    run.away=false;
    A.pause(false);
    if (!mode('paused')) {
      const spec=course(run.port);
      let arrival=3.2;
      // Passages are deterministic so each run can be learned. Windmere drifts;
      // the kilns pulse in pairs, and Thornwake shortens its last phrase.
      const full=spec.lanes.map((lane,i)=>{
        let gap=spec.gap;
        if (run.port.id==='ember') gap=i%2===0 ? 1.49 : 2.46;
        if (run.port.id==='rose' && i>6) gap=1.7;
        if (i) arrival+=gap;
        return {i,seed:i,at:arrival,lane,x:lane,z:-arrival*spec.speed,half:spec.half};
      });
      // Practice starts at the first missed arch, on the same timing and currents,
      // and never touches records, bells or the halfway moment.
      const from=Math.min(run.drill ?? 0,full.length-1);
      const shift=from ? full[from].at-3.2 : 0;
      const marks=full.slice(from).map((m,k)=>({...m,i:k,at:m.at-shift,z:-(m.at-shift)*spec.speed}));
      Object.assign(run,{
        marks,next:0,t:0,x:0,v:0,hits:0,echo:0,chain:0,delay:0,
        spec,record:false,upgraded:false,pad:device==='pad' && CH.Player.padConnected,flare:0,flow:0,eventAt:0,missFlash:0,noticeFor:0,
        misses:{left:0,right:0,current:0},missed:[],firstMiss:null,shift,owned:W.award(run.port)>0
      });
      run.currents=spec.currents.map(([a,b,push])=>({warn:full[a].at-1.8-shift,from:full[a].at-1.1-shift,
        to:full[b].at-shift,push,told:false})).filter(c=>c.to>0);
      A.playSong(run.port.r,{intensity:1});
      A.ui('select');
      channel.launch(run);
      const notes=$('wake-song');
      notes.replaceChildren(...marks.map(()=>document.createElement('i')));
      word('wake-tag',run.port.name);
      $('wake-pause').setAttribute('aria-label',tr('Pause','Jeda'));
      $('wake-left').setAttribute('aria-label',tr('Steer left','Belok kiri'));
      $('wake-right').setAttribute('aria-label',tr('Steer right','Belok kanan'));
      $('wake-bell').setAttribute('aria-label',tr('Sound an echo','Bunyikan gema'));
      feedback('',0);
      notice('',0);
      delete $('wake-radar').dataset.miss;
    }
    setMode('playing');
    $('wake-bell').focus({preventScroll:true});
    step(0,{});
  }
  const awake = mark => mark && !mark.pulse && mark.at-run.t<=.78 && mark.at>=run.t;
  function ring() {
    if (!mode('playing')) return;
    const mark = run.marks[run.next];
    if (!mark || mark.pulse) return;
    if (!awake(mark)) {
      if (run.delay<=0) {
        feedback(tr('Wait for the glow','Tunggu cahayanya'),.53);
        run.delay=.54;
        A.ui('move');
      }
      return;
    }
    mark.pulse=true;
    run.flare=1;
    A.chime();
    feedback(tr('Chime','Denting'),.46);
  }
  function feedback(text,seconds) {
    run.toast=seconds;
    word('wake-echo',text);
    $('wake-echo').classList.toggle('show',!!text);
  }
  function notice(text,seconds) {
    run.noticeFor=seconds;
    word('wake-event',text);
    $('wake-event').classList.toggle('show',!!text);
  }
  function cross(mark,x) {
    const hit=Math.abs(mark.x-x)<=mark.half;
    mark.lit=hit;
    if (hit) {
      run.hits++;
      run.chain++;
      if (mark.pulse) run.echo++;
      const chain = run.chain>1 ? `  ·  ${run.chain} `+tr('in a row','beruntun') : '';
      const winning = run.drill==null && !run.owned, short=run.spec.need-run.hits;
      // Until the bell is won, each lit arch says how many are left, right where the player is looking.
      if (winning && short>0) feedback((mark.pulse ? tr('Lit + echo','Terang + gema') : tr('Lit','Terang'))+
        tr(`  ·  ${short} arch${short===1?'':'es'} to the bell`,`  ·  ${short} gerbang ke lonceng`),1.25);
      else if (winning && !short) feedback(tr('Ship bell earned','Lonceng kapal diraih'),1.45);
      else feedback((mark.pulse ? tr('Echo','Gema') : tr('Lit','Terang'))+chain,.92);
      A.mote((run.chain-1)%6);
      if (run.chain===3) A.setIntensity(2);
      if (run.hits===run.spec.need) A.joinMotif();
    } else {
      run.chain=0;
      A.ui('back');
      // Say which side and by how much, so a miss teaches the next correction.
      const off=x-mark.x, by=Math.max(.1,Math.abs(off)-mark.half), left=off<0;
      feedback(tr(`Missed · ${by.toFixed(1)} m too far ${left?'left':'right'}`,
        `Terlewat · ${by.toFixed(1)} m terlalu ke ${left?'kiri':'kanan'}`),1.1);
      run.misses[left ? 'left' : 'right']++;
      run.missed.push(mark.seed+1);
      if (run.firstMiss===null) run.firstMiss=mark.i;
      if (Math.abs(run.flow)>.3) run.misses.current++;
      $('wake-radar').dataset.miss=left?'left':'right';
      run.missFlash=.75;
    }
    $('wake-song').children[mark.i].className=hit ? (mark.pulse ? 'gold' : 'lit') : 'miss';
    run.next++;
    channel.burst(mark,run);
  }
  function rudder(pad) {
    if (run.aim!==null) return U.clamp((run.aim-run.x)*1.08-run.v*.092,-1,1);
    const held=[...presses.values()];
    const l=keyset.has('ArrowLeft') || keyset.has('KeyA') || held.includes(-1);
    const r=keyset.has('ArrowRight') || keyset.has('KeyD') || held.includes(1);
    return l || r ? Number(r)-Number(l) : pad.rudder || 0;
  }
  // Exact for any frame length. Steering speed and a current each ease towards a target, and the
  // hull moves by the integral of that ease over the frame, not by the end-of-frame speed times
  // the frame. The same input traces the same line at 30 Hz and at 144 Hz; the old step drifted
  // by up to 0.12 m at 30 Hz, enough to lose a gate. Returns [value at the end, distance covered].
  const ease=(from,to,rate,time)=>{
    const keep=Math.exp(-rate*time);
    return [to+(from-to)*keep,to*time+(from-to)*(1-keep)/rate];
  };
  function step(dt,pad) {
    const {port,marks,spec,quiet}=run;
    const before=run.x;
    const advance=dt*(quiet ? .82 : 1);
    // A current is a second thing to read: it pushes the hull sideways while it runs.
    const flowing=run.currents.find(c=>run.t>=c.from && run.t<c.to);
    const [flow,drifted]=ease(run.flow,flowing ? flowing.push : 0,2.6,dt);
    run.flow=flow;
    // Announce each current 0.7 s before it starts to push.
    const coming=run.currents.find(c=>!c.told && run.t>=c.warn);
    if (coming) {
      coming.told=true;
      const left=coming.push<0;
      notice(left ? tr('A current pulls left  ←','Arus menarik ke kiri  ←') : tr('A current pulls right  →','Arus menarik ke kanan  →'),2.4);
    }
    const [speed,steered]=ease(run.v,rudder(pad)*7.65,12.2,dt);
    run.v=speed;
    run.x=U.clamp(run.x+steered+(dt>0 ? drifted*advance/dt : 0),-5.2,5.2);
    if (Math.abs(run.x)>=5.2) run.v=0;
    run.t+=advance;
    run.flare=Math.max(0,run.flare-dt*1.48);
    run.delay-=dt;
    if (run.toast>0 && (run.toast-=dt)<=0) feedback('',0);
    if (run.noticeFor>0 && (run.noticeFor-=dt)<=0) notice('',0);
    if (run.missFlash>0 && (run.missFlash-=dt)<=0) delete $('wake-radar').dataset.miss;
    const drift=port.id==='cerulean' ? 1.12 : port.id==='rose' ? .77 : 0;
    for (const mark of marks) {
      mark.z=(run.t-mark.at)*spec.speed;
      if (mark.i<run.next) continue;
      const clock=Math.min(run.t,mark.at);
      mark.x=mark.lane+drift*Math.sin(mark.seed*1.7+(clock+run.shift)*1.25);
    }
    const current=marks[run.next];
    if (current && run.t>=current.at) {
      const crossing=advance>0 ? U.clamp(1-(run.t-current.at)/advance,0,1) : 1;
      cross(current,U.lerp(before,run.x,crossing));
    }
    // Each harbour stages its own moment at the halfway arch.
    if (!run.eventAt && run.drill==null && run.next>=Math.floor(marks.length/2)) {
      run.eventAt=run.t;
      notice(spec.event(),2.6);
      A.stir();
    }
    if (run.t>marks[marks.length-1].at+1.48) return finish();
    const next=marks[run.next];
    hud(next);
    if (dt && Math.floor(run.t*6)!==Math.floor((run.t-advance)*6)) A.glide(.16+.024*Math.abs(run.v));
    channel.draw(run,next,dt);
  }
  // Write to the page only when a value changes; per-frame style churn costs frames.
  const painted={};
  const paint=(key,value,apply)=>{
    if (painted[key]!==value) {
      painted[key]=value;
      apply(value);
    }
  };
  function hud(next) {
    const {x,hits,spec,echo}=run;
    // The rule stays in sight for the whole crossing. A tick (drawn in the style sheet) says it is met.
    const goal=run.drill!=null ? tr('Practice · no score','Latihan · tanpa skor') : price(spec.need);
    paint('met',run.drill==null && (run.owned || hits>=spec.need),v=>$('wake-target').classList.toggle('met',v));
    word('wake-count',`${hits} / ${run.marks.length}` + tr(' arches lit',' gerbang menyala'));
    word('wake-target',goal+(echo ? `  ·  ${echo} `+echoWord(echo) : ''));
    const lit=!!awake(next);
    const bell=$('wake-bell');
    paint('ready',lit,v=>bell.classList.toggle('ready',v));
    const label=lit ? tr('Echo!','Gema!') : chime();
    paint('ring',label,v=>{ bell.lastElementChild.textContent=v; });
    paint('radar',!next,v=>{ $('wake-radar').hidden=v; });
    if (!next) {
      word('wake-hint',tr('Going ashore','Menuju darat'));
      return;
    }
    const percent=v=>((v+6.8)/13.6*100).toFixed(2)+'%';
    const band=$('wake-range');
    paint('left',percent(next.x-next.half),v=>{ band.style.left=v; });
    paint('width',(next.half/6.8*100).toFixed(1)+'%',v=>{ band.style.width=v; });
    paint('needle',percent(x),v=>{ $('wake-needle').style.left=v; });
    const aligned=Math.abs(next.x-x)<=next.half;
    paint('aimed',aligned,v=>$('wake-radar').classList.toggle('aimed',v));
    const slot=$('wake-song').children[run.next];
    const state=lit ? 'now' : 'next';
    if (slot.className!==state) slot.className=state;
    let cue=aligned ? pilot() : (next.x>x ? tr('Steer right  →','Belok kanan  →') : tr('←  Steer left','←  Belok kiri'));
    if (aligned && lit) cue=device==='touch' ? tr('Tap for an echo','Ketuk untuk gema') : tr(`${chime()} for an echo`,`${chime()} untuk gema`);
    else if (aligned && next.pulse) cue=tr('Hold course','Tetap lurus');
    else if (aligned && run.next>0) cue=tr('On course','Tepat arah');
    word('wake-hint',cue);
  }
  W.tick = (dt,pad) => {
    if (!run) return;
    if (!run.quiet && !mode('paused')) run.clock+=dt;
    if (pad.any && device!=='pad') {
      device='pad';
      if (mode('chart') || mode('paused')) chart(run.state,false);
    }
    if (mode('playing')) {
      if (pad.start || pad.b || (run.pad && !CH.Player.padConnected)) return pause();
      if (pad.any) run.pad=true;
      if (pad.a) ring();
      step(dt,pad);
      return;
    }
    if (!mode('paused')) channel.portrait(run.clock,run.port);
    else if (CH.Nightjar.view.camera.aspect!==CH.R.camera.aspect) {
      channel.draw(run,run.marks[run.next],0);
    }
    // Build and upload one channel per idle frame, so no run begins with a stall.
    const waiting=ports.find(p=>!channel.ready(p));
    if (waiting) channel.prepare(waiting,course(waiting));
    if (pad.start) start();
    else CH.UI.padMenu(pad);
  };
  function bind() {
    $('b-sail').onclick=()=>W.open();
    $('wake-pause').onclick=pause;
    $('wake-start').onclick=start;
    $('wake-next').onclick=()=>{
      if (mode('paused')) {
        run.state='chart';
        start();
      } else {
        const i=ports.indexOf(run.port);
        activePort=run.port=ports[(i+1)%ports.length];
        chart('chart');
      }
    };
    const practice=document.createElement('button');
    practice.type='button';
    practice.className='btn';
    practice.id='wake-drill';
    practice.hidden=true;
    $('wake-next').before(practice);
    practice.onclick=()=>{
      if (!mode('result') || run.story) return;
      if (run.drill!=null) return chart('chart');
      if (run.firstMiss===null) return;
      A.ui('select');
      run.drill=run.firstMiss;
      start();
    };
    const banner=document.createElement('div');
    banner.id='wake-event';
    banner.setAttribute('aria-live','polite');
    $('wake-cockpit').append(banner);
    $('wake-leave').onclick=leave;
    for (const port of ports) {
      const chip=document.createElement('button');
      chip.type='button';
      const label=document.createElement('span');
      label.textContent=port.name;
      const record=document.createElement('small');
      record.id='wake-best-'+port.id;
      chip.append(label,record);
      chip.id='wake-'+port.id;
      chip.style.setProperty('--town',port.accent);
      chip.onclick=()=>{
        if (!mode('chart') || run.story) return;
        A.ui('move');
        activePort=run.port=port;
        chart('chart',false);
      };
      $('wake-routes').appendChild(chip);
    }
    document.addEventListener('keydown',e=>{
      if (!run || e.ctrlKey || e.metaKey || e.altKey) return;
      if (['Escape','KeyP','Backspace'].includes(e.code)) {
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) W.back();
        return;
      }
      if (!mode('playing')) return;
      device='keys';
      if (['ArrowLeft','ArrowRight','KeyA','KeyD','ArrowDown','ArrowUp'].includes(e.code)) {
        e.preventDefault();
        if (!e.repeat) keyset.add(e.code);
      } else if (e.code==='Space' || e.code==='KeyF') {
        e.preventDefault();
        if (!e.repeat) ring();
      }
    },true);
    window.addEventListener('keyup',e=>keyset.delete(e.code));
    window.addEventListener('blur',away);
    document.addEventListener('visibilitychange',()=>{ if (document.hidden) away(); });
    const deck=$('wake-cockpit');
    const aim=e=>{
      const span=Math.min(innerWidth,innerHeight*1.85);
      run.aim=U.clamp((e.clientX-innerWidth*.5)/span*15,-5.2,5.2);
    };
    deck.onpointerdown=e=>{
      if (!mode('playing') || e.button!==0) return;
      device=e.pointerType==='touch' ? 'touch' : 'keys';
      const button=e.target.closest('button');
      if (button===$('wake-pause') || button===$('wake-bell')) return;
      e.preventDefault();
      deck.setPointerCapture(e.pointerId);
      if (button) {
        presses.set(e.pointerId,button.id==='wake-left' ? -1 : 1);
        button.classList.add('held');
      } else {
        pointer=e.pointerId;
        aim(e);
      }
    };
    deck.onpointermove=e=>{
      if (mode('playing') && pointer===e.pointerId) aim(e);
    };
    deck.onpointercancel=deck.onlostpointercapture=deck.onpointerup=e=>{
      const dir=presses.get(e.pointerId);
      if (dir) $(dir<0 ? 'wake-left' : 'wake-right').classList.remove('held');
      presses.delete(e.pointerId);
      if (pointer===e.pointerId) {
        pointer=null;
        if (run) run.aim=null;
      }
    };
    $('wake-bell').onclick=ring;
  }
})();
