/* What Remains: the first choice on each story road leaves one physical keepsake.
   The saved story act is authoritative. Wearing its mark is freely reversible and
   never contributes to affinity, trust, completion or the camp decision. */
(() => {
  'use strict';
  const CH = window.CH;
  const L = (en, id) => ({ en, id });
  const local = (text) => text[CH.lang()];
  const roadIds = ['ember', 'cerulean', 'rose'];
  const voices = {
    ember: L('A voice from the line', 'Suara dari barisan'),
    cerulean: L('From the low town', 'Dari kota bawah'),
    rose: L('At the orchard fence', 'Di pagar kebun'),
  };
  function token(title, titleId, voice, voiceId, notes, strokes) {
    return { title: L(title, titleId), voice: L(voice, voiceId), notes, strokes };
  }
  // The four entries on a road are indexed by the original option, not its shuffled display position.
  const book = {
    ember: [
      token('The spare apron', 'Celemek cadangan',
        '“You took my place. When the next pair of knees buckled, I knew whose apron to reach for.”',
        '“Kamu menggantikanku. Waktu lutut temanku mulai goyah, aku tahu celemek mana yang harus kuambil.”',
        [0, 2, 1, 4], [[[-.65,-.72],[-.42,.18],[-.35,.65],[.35,.65],[.42,.18],[.65,-.72],[-.65,-.72]], [[-.35,.65],[0,.19],[.35,.65]]]),
      token('A cup in the shade', 'Secangkir air di tempat teduh',
        '“The shift whistle blew. Nobody took the cup away. By noon there was a second cup beside mine.”',
        '“Peluit giliran berbunyi. Tak ada yang mengambil cangkirnya. Menjelang siang ada cangkir kedua di sebelah cangkirku.”',
        [3, 1, 2, 0], [[[-.72,.27],[.42,.27],[.31,-.49],[-.48,-.49],[-.72,.27]], [[.42,.20],[.78,.20],[.72,-.13],[.38,-.17]], [[-.3,.49],[-.18,.77]]]),
      token('The unstruck hour', 'Jam yang tak berdentang',
        '“When you asked why, he opened the shift clock. The hand he kept pointing to had come loose years ago.”',
        '“Saat kamu bertanya kenapa, ia membuka jam giliran kerja. Jarum yang selalu ia tunjuk ternyata sudah lepas bertahun-tahun lalu.”',
        [0, 4, 2, 1], [[[0,.8],[.69,.39],[.69,-.39],[0,-.8],[-.69,-.39],[-.69,.39],[0,.8]], [[0,.52],[0,0],[.39,-.2]]]),
      token('The cup chimes', 'Genta cangkir',
        '“I forget the joke. I remember which of us laughed first. We hung the dented cups where the wind can reach them.”',
        '“Aku lupa leluconnya. Tapi aku ingat siapa yang tertawa duluan. Cangkir-cangkir penyok itu kami gantung di tempat yang kena angin.”',
        [1, 4, 0, 3], [[[-.78,.64],[.78,.64]], [[-.52,.64],[-.52,-.43],[-.73,-.63],[-.3,-.63],[-.52,-.43]], [[.36,.64],[.36,-.06],[.12,-.29],[.6,-.29],[.36,-.06]]]),
    ],
    cerulean: [
      token('The first plank', 'Papan pertama',
        '“Before the Council finished the minutes, we laid one plank from the wet doorstep to the dry one. My gran crossed first.”',
        '“Sebelum notulen Dewan selesai, kami memasang satu papan dari ambang yang basah ke yang kering. Nenekku menyeberang duluan.”',
        [0, 1, 3, 4], [[[-.78,-.61],[-.78,.54]],[[-.48,-.64],[-.48,.2]], [[-.78,-.15],[.77,.28]], [[.48,-.36],[.48,.53]], [[.77,-.38],[.77,.78]]]),
      token('The second gauge', 'Patok ukur kedua',
        '“Two marks, same tide. One was cut from the quay, one from a kitchen floor. Measuring from both changed the map.”',
        '“Dua tanda, air pasang yang sama. Satu diukur dari dermaga, satu dari lantai dapur. Peta kami berubah setelah keduanya diukur.”',
        [0, 3, 1, 5], [[[-.50,-.67],[-.50,.75],[-.16,.75]],[[-.50,.32],[-.22,.32]],[[-.50,-.07],[-.25,-.07]], [[.28,-.67],[.28,.48],[.66,.48]], [[.28,.08],[.55,.08]]]),
      token('The marked door', 'Pintu bertanda',
        '“I held my daughter against this door to mark her height. The flood mark is there too. At last someone copied both.”',
        '“Di pintu ini aku menandai tinggi putriku. Bekas banjir juga ada di situ. Akhirnya ada yang mencatat keduanya.”',
        [2, 0, 3, 1], [[[-.6,-.72],[-.6,.62],[.52,.62],[.52,-.72]], [[-.6,.18],[-.18,.18]], [[-.6,-.2],[-.07,-.2]]]),
      token('Two paper towns', 'Dua kota kertas',
        '“My boy folded a town for each of your tomorrows. He left a little room on the dry street for our house.”',
        '“Anakku melipat kota kertas untuk masing-masing masa depan yang kamu bayangkan. Di jalan yang kering ia menyisakan tempat untuk rumah kami.”',
        [1, 2, 5, 3], [[[-.8,-.39],[-.8,.04],[-.43,.39],[-.06,.04],[-.06,-.39],[-.8,-.39]], [[.02,.03],[.02,.44],[.38,.78],[.76,.44],[.76,.03],[.02,.03]]]),
    ],
    rose: [
      token('The unlatched gate', 'Gerbang tanpa palang',
        '“She said it before supper. No one answered. In the morning the latch was lifted on both sides.”',
        '“Ia bicara sebelum makan malam. Tak ada yang menjawab. Paginya, palang di kedua sisi sudah terangkat.”',
        [0, 4, 3, 5], [[[-.73,-.66],[-.73,.68],[-.17,.37],[-.17,-.45],[-.73,-.15]], [[.73,-.66],[.73,.68],[.17,.37],[.17,-.45],[.73,-.15]]]),
      token('The boundary rubbing', 'Jiplakan batu batas',
        '“Two hands on one sheet of paper. It took both of us to hold it still enough to copy the date.”',
        '“Dua tangan di atas selembar kertas. Kami harus memeganginya bersama supaya tanggal pada batu itu bisa dijiplak.”',
        [3, 1, 0, 2], [[[-.72,-.55],[-.57,.43],[-.16,.61],[.14,.29],[.13,-.55],[-.72,-.55]], [[.21,-.41],[.28,.36],[.63,.43],[.76,-.41],[.21,-.41]], [[-.43,.01],[-.12,.09]]]),
      token('The listening chair', 'Kursi untuk mendengarkan',
        '“Nobody had ever left the whole chair to me before. I sat there a long time before I had an answer.” — Briar',
        '“Belum pernah ada yang membiarkan kursi itu untukku sendiri. Aku duduk lama sekali sebelum bisa menjawab.” — Briar',
        [4, 2, 3, 0], [[[-.53,-.68],[-.53,.71],[.35,.71],[.35,.03],[-.53,.03]], [[-.53,-.14],[.66,-.14],[.66,-.68]], [[-.53,.03],[.35,.03],[.66,-.14]]]),
      token('Two bowls', 'Dua mangkuk',
        '“One family brought salt. The other brought the soup. Neither had to be the first to say sorry over an empty table.”',
        '“Satu keluarga membawa garam. Yang lain membawa sup. Tak ada yang harus meminta maaf lebih dulu di depan meja kosong.”',
        [0, 2, 4, 1], [[[-.86,.38],[-.02,.38],[-.22,-.06],[-.63,-.06],[-.86,.38]], [[.02,.09],[.86,.09],[.62,-.36],[.22,-.36],[.02,.09]], [[-.78,-.57],[.76,-.57]]]),
    ],
  };
  const K = (CH.Keepsakes = { book, sites: [], lights: [], life: 0, duration: 4.5 });
  const roadIndex = (id) => CH.Colours.CHAPTERS[id][0];
  const act = (id) => CH.Story.acts().find((a) => a.i === roadIndex(id));
  K.memory = (id) => {
    if (!roadIds.includes(id)) return null;
    const choice = act(id);
    return choice && Number.isInteger(choice.k) ? book[id][choice.k] || null : null;
  };
  K.worn = () => {
    const d = CH.Save.data.keepsake;
    if (!d || !roadIds.includes(d.road) || !Number.isInteger(d.k) || act(d.road)?.k !== d.k) return null;
    const memory = book[d.road][d.k];
    return memory ? { road: d.road, k: d.k, memory } : null;
  };
  K.hue = (id, k) => {
    const tags = CH.Colours.MOMENTS[roadIndex(id)].o[k].tags;
    return Object.keys(tags).reduce((best, c) => tags[c] > tags[best] ? c : best);
  };

  // Three batched materials per miniature. Beams, cloth and crockery have a deliberately
  // different silhouette even if the viewer cannot distinguish any of the colours.
  function miniature(id, index, materials) {
    const batches = [[], [], []];
    const matrix = new THREE.Matrix4();
    const v = (x, y, z) => new THREE.Vector3(x, y, z);
    const q = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
    const add = (geo, p, quaternion, bucket) => {
      const flat = geo.index ? geo.toNonIndexed() : geo;
      flat.applyMatrix4(matrix.compose(p, quaternion, v(1, 1, 1)));
      batches[bucket].push(flat);
    };
    const box = (x, y, z, w, h, d, mat = 0, tilt = 0, yaw = 0) =>
      add(new THREE.BoxGeometry(w, h, d), v(x, y, z), q(0, yaw, tilt), mat);
    const vessel = (x, y, z, topR, baseR, height, mat = 1, sides = 8) =>
      add(new THREE.CylinderGeometry(topR, baseR, height, sides), v(x, y, z), q(), mat);
    const rod = (a, b, r = .065, mat = 0) => {
      const dir = v(...b).sub(v(...a));
      const length = dir.length();
      const orientation = new THREE.Quaternion().setFromUnitVectors(v(0,1,0), dir.normalize());
      add(new THREE.CylinderGeometry(r,r,length,6), v(...a).lerp(v(...b), .5), orientation, mat);
    };
    const hoop = (x, y, z, radius, mat = 2, tube = .05) =>
      add(new THREE.TorusGeometry(radius, tube, 4, 18), v(x,y,z), q(), mat);
    const table = (width, level, depth = 1.12) => {
      box(0, level, 0, width, .17, depth);
      for (const x of [-width * .4, width * .4]) {
        for (const z of [-depth * .36, depth * .36]) box(x, level / 2, z, .13, level, .13);
      }
    };
    const shelter = () => {
      rod([-1.7,0,.55],[-1.7,2.65,.55]);
      rod([1.7,0,.55],[1.7,2.55,.55]);
      rod([-1.7,2.65,.55],[1.7,2.55,.55], .055, 2);
      // Pitched sail: alternate panels, not a flat billboard.
      for (const side of [-1, 1]) {
        const geom = new THREE.BoxGeometry(3.85, .085, 1.05);
        add(geom, v(0,2.53,.49+side*.47), q(side*.32,0,-.03), 1);
      }
    };
    const bowl = (x,y,z,topR,baseR,h,mat,sides=8) => {
      add(new THREE.CylinderGeometry(topR,baseR,h,sides,1,true),v(x,y+h/2,z),q(),mat);
      add(new THREE.CylinderGeometry(topR*.96,baseR*.94,h*.74,sides,1,true).scale(-1,1,1),v(x,y+h*.63,z),q(),0);
      add(new THREE.TorusGeometry(topR,.033,4,sides),v(x,y+h,z),q(Math.PI/2),mat);
      vessel(x,y+h*.57,z,baseR*.96+(topR-baseR)*.43,baseR*.96,h*.08,0,sides);
    };
    const cup = (x, y, z, s = 1) => {
      bowl(x,y,z,.34*s,.23*s,.44*s,2);
      hoop(x+.30*s,y+.23*s,z,.15*s,2,.043*s);
    };
    const house = (x,y,z,s,mat) => {
      box(x,y+s*.46,z,s,s*.9,s*.73,mat);
      const roof = new THREE.ConeGeometry(s*.89,s*.75,4);
      add(roof,v(x,y+s*1.23,z),q(0,Math.PI/4,0),2);
      box(x,y+s*.31,z-s*.38,s*.28,s*.59,.04,0);
    };
    if (id === 'ember') {
      if (index === 0) {
        for (const x of [-1.64,1.64]) rod([x,0,.5],[x,2.62,.5],.09);
        rod([-1.83,2.49,.48],[1.83,2.49,.48],.09,2);
        for (const x of [-.82,.57]) {
          hoop(x,2.28,.41,.24,2);
          box(x,1.74,.41,.58,.88,.12,1);
          vessel(x,.97,.4,.42,.62,.86,1,4);
          rod([x-.31,1.62,.32],[x+.31,1.64,.32],.04,2);
        }
      } else if (index === 1) {
        shelter();
        table(2.62,.66,.87);
        cup(.55,.75,-.04,1.13);
        cup(-.54,.75,.04,.81);
      } else if (index === 2) {
        box(0,1.12,.42,1.12,2.24,.63);
        vessel(0,.15,.41,.83,.98,.3);
        hoop(0,2.15,-.02,1.02,1,.13);
        for (let n=0; n<12; n++) {
          const a=n*Math.PI/6;
          rod([.79*Math.sin(a),2.15+.79*Math.cos(a),-.05],[.92*Math.sin(a),2.15+.92*Math.cos(a),-.05],.038,2);
        }
        rod([0,2.15,-.12],[.03,2.78,-.12],.07,2);
        rod([.24,.32,-.53],[.84,.18,-.8],.075,1);
      } else {
        for (const x of [-1.65,1.65]) rod([x,0,.48],[x,2.93,.48],.10);
        rod([-1.9,2.87,.48],[1.9,2.87,.48],.095,2);
        for (const [i,x] of [-.98,0,1].entries()) {
          const y=1.21+i*.38;
          rod([x,2.8,.47],[x,y+.28,.47],.029,2);
          vessel(x,y,.47,.21,.43,.55,1);
          vessel(x,y-.32,.47,.087,.10,.15,2);
        }
      }
    } else if (id === 'cerulean') {
      if (index === 0) {
        for (let i=0; i<7; i++) box(-1.53+i*.51,.54+i*.08,0,.48,.13,1.17,1);
        for (const z of [-.42,.42]) rod([-1.68,.44,z],[1.68,.96,z],.07);
        for (const side of [-1,1]) {
          for (const x of [-1.68,1.68]) rod([x,0,side*.65],[x,1.72+(x>0?.45:0),side*.65],.085);
          rod([-1.68,1.6,side*.65],[0,1.55,side*.65],.045,2);
          rod([0,1.55,side*.65],[1.68,2.05,side*.65],.045,2);
        }
      } else if (index === 1) {
        for (const [i,x] of [-.88,.88].entries()) {
          const h=3.22-i*.56;
          box(x,h/2,.32,.43,h,.4);
          for (let j=0; j<6; j++) box(x+.17,.46+j*.4+i*.17,.09,j%2?.43:.59,.067,.1,2);
        }
        box(0,.93,-.1,2.9,.10,.7,1);
        vessel(.86,.15,0,.64,.7,.30,1);
      } else if (index === 2) {
        for (const x of [-.9,.9]) box(x,1.48,.36,.23,2.96,.42);
        box(0,2.88,.36,2.12,.22,.43);
        box(-.08,1.37,.42,1.36,2.68,.19,1,0,-.20);
        for (const [j,y] of [.73,1.56,1.98].entries()) box(-.89,y,.095,.5+j*.1,.065,.14,2);
        for (const x of [-.66,.64]) box(x,.08,-.43,.64,.16,.84,0);
      } else {
        table(3.45,.78,1.62);
        house(-.82,.85,-.1,.90,1);
        house(.83,1.20,-.02,.82,1);
        vessel(.80,1.04,0,.78,.91,.35,0,6);
        rod([-.06,.9,-.7],[-.06,.9,.7],.055,2);
      }
    } else if (index === 0) {
      for (const side of [-1,1]) {
        const x=side*1.62;
        rod([x,0,.42],[x,2.54,.42],.125);
        for (const y of [.5,1.65]) rod([x,y,.42],[x-side*.92,y,-.49],.09,1);
        rod([x,.50,.42],[x-side*.92,1.65,-.49],.06,2);
        rod([x-side*.92,.26,-.49],[x-side*.92,2.0,-.49],.09,1);
        vessel(x,2.57,.42,.04,.21,.35,2);
      }
    } else if (index === 1) {
      for (const [i,x] of [-.82,.72].entries()) {
        const h=1.05+i*.32;
        const stone=new THREE.DodecahedronGeometry(1,0).scale(.77,h,.65);
        add(stone,v(x,h*.72,.3),q(.10,.2+i,0),0);
        box(x,h*.84,-.37,.7,.71,.055,1,i?.08:-.13);
        for (let j=0; j<3; j++) box(x,h*.84-.17+j*.16,-.41,.43-j*.06,.032,.037,2);
      }
    } else if (index === 2) {
      table(1.7,1.00,1.5);
      for (const x of [-.68,.68]) rod([x,1,.57],[x,2.62,.78],.10);
      box(0,2.16,.71,1.44,.71,.17,1);
      box(0,1.15,-.1,1.34,.15,1.20,1);
      rod([-.68,.36,-.54],[.68,.36,-.54],.065,2);
    } else {
      table(3.12,1.03,1.70);
      bowl(-.68,1.13,.04,.55,.25,.51,1);
      bowl(.70,1.13,-.1,.44,.2,.36,2);
      for (const side of [-1,1]) {
        box(0,.52,side*1.22,2.78,.14,.48,1);
        for (const x of [-1.06,1.06]) box(x,.25,side*1.22,.17,.5,.21);
      }
    }
    const g = new THREE.Group();
    for (const [i,parts] of batches.entries()) {
      if (!parts.length) continue;
      const geo = CH.Mat.bary(CH.Mat.merge(parts), true);
      geo.computeBoundingSphere();
      g.add(new THREE.Mesh(geo, materials[i]));
    }
    return g;
  }

  K.build = (group) => {
    for (const id of roadIds) {
      const realm = CH.realmById(id);
      const sin = Math.sin(realm.angle), cos = Math.cos(realm.angle);
      let x, z;
      for (const [r, side] of [[159,7.5], [161,6.5], [159,-7], [162,2.5], [157,0]]) {
        x = r*sin + side*cos;
        z = r*cos - side*sin;
        if (CH.World.height(x,z) > CH.WORLD.sea + 1 && CH.World.free(x,z,2.4)) break;
      }
      // The road slopes. Level the stone footing, not the living landscape:
      // both the near and far feet of the furniture must stand above ground.
      const perimeter = Array.from({length:12},(_,n) => {
        const a=n*Math.PI/6;
        return CH.World.height(x+2.75*Math.sin(a),z+2.75*Math.cos(a));
      });
      const y = Math.max(CH.World.height(x,z),...perimeter)+.035;
      const depth = Math.max(.30,y-Math.min(...perimeter)+.25);
      const g = new THREE.Group();
      g.position.set(x,y,z);
      g.rotation.y = realm.angle;
      g.visible = false;
      const dark = CH.Mat.edge({ color: realm.glow, glow: .84, fill: '#26232e', fres:.5 });
      const colour = CH.Mat.edge({ color: realm.glow, glow: 1.55, fill:'#7c5540', fres:.65 });
      const light = CH.Mat.edge({ color:'#ffe6af', glow: 1.6, fill:'#695b49', fres:.60 });
      const base = new THREE.Mesh(CH.Mat.bary(new THREE.CylinderGeometry(2.56,2.7,depth,10),true),dark);
      base.scale.z = .80;
      base.position.y = .16-depth/2;
      g.add(base);
      group.add(g);
      K.sites.push({id,x,y,z,g,base,materials:[dark,colour,light],index:null,body:null,rise:1});
    }
    const shape = CH.Mat.bary(new THREE.OctahedronGeometry(.25,0));
    const material = CH.Mat.edge({color:'#ffe8aa', glow:2, fres:.5, fill:'#514a41'});
    for (let i=0; i<6; i++) {
      const light = new THREE.Mesh(shape,material);
      light.visible = false;
      light.scale.set(1,.6,1.45);
      group.add(light);
      K.lights.push(light);
    }
  };
  const refreshSite = (site, index) => {
    if (site.index === index) return;
    if (site.body) {
      site.g.remove(site.body);
      site.body.children.forEach((mesh) => mesh.geometry.dispose());
      site.body = null;
    }
    site.index = index;
    if (index === null) return;
    const hue = CH.realmById(K.hue(site.id,index));
    const u = site.materials[1].uniforms;
    u.uColor.value.copy(CH.col(hue.ui));
    u.uFill.value.copy(CH.col(hue.ui)).multiplyScalar(.34);
    site.body = miniature(site.id,index,site.materials);
    site.body.position.y = .16;
    site.g.add(site.body);
  };
  K.update = (dt, exploring) => {
    const pos = CH.Player.pos;
    for (const site of K.sites) {
      const near = (site.x-pos.x)**2+(site.z-pos.z)**2 < 78*78;
      const seen = near && K.memory(site.id);
      site.g.visible = !!seen;
      if (!seen) continue;
      refreshSite(site,act(site.id).k);
      site.rise = CH.Save.settings.reduceMotion ? 1 : Math.min(1,site.rise + dt*1.4);
      site.body.scale.setScalar(1.16*(.42 + .58*CH.U.easeOut(site.rise)));
    }
    if (K.life > 0 && exploring) {
      K.life = Math.max(0,K.life-dt);
      for (const [i,light] of K.lights.entries()) {
        if (!K.life) light.visible = false;
        if (!light.visible) continue;
        const ease = CH.Save.settings.reduceMotion ? 1 : Math.min(1,K.life*2);
        const pulse = CH.Save.settings.reduceMotion ? 1 : 1 + .12*Math.sin((K.duration-K.life)*4-i*.72);
        light.scale.set(ease*pulse,ease*.64,ease*1.5);
      }
    }
  };
  K.reveal = (mi) => {
    const site = K.sites.find((s) => roadIndex(s.id) === mi);
    if (!site) return;
    const memory = K.memory(site.id);
    if (!memory) return;
    site.rise = CH.Save.settings.reduceMotion ? 1 : 0;
    refreshSite(site,act(site.id).k);
    CH.Quest.say(CH.t('ksAhead',{item:local(memory.title)}),3600,
      () => Math.hypot(CH.Player.pos.x-site.x,CH.Player.pos.z-site.z)>32 || !!K.worn());
  };
  // This close-up is voluntary. Keep the walker's exact pose and put the camera
  // back where it was when the page closes, including after an orientation change.
  const frameObject = () => {
    if (!K.view) return;
    const {site} = K.view;
    const cam = CH.R.camera;
    const w = innerWidth, h = innerHeight;
    const wide = w >= 550 && w/h >= 1.2;
    const halfAngle = Math.tan(cam.fov*Math.PI/360);
    const distance = Math.max(wide ? 6.4 : 7, 3.07/(halfAngle*cam.aspect));
    const a = CH.realmById(site.id).angle + .45;
    const x = site.x-Math.sin(a)*distance;
    const z = site.z-Math.cos(a)*distance;
    cam.position.set(x,Math.max(site.y+3.3,CH.World.height(x,z)+1.1),z);
    cam.up.set(0,1,0);
    cam.lookAt(site.x,site.y+1.66,site.z);
    cam.setViewOffset(w,h,wide ? -.205*w : 0,wide ? .045*h : .253*h,w,h);
    cam.updateMatrixWorld();
  };
  CH.on('resize',frameObject);
  K.endLook = () => {
    const view=K.view;
    if (!view) return;
    K.view=null;
    const cam=CH.R.camera;
    cam.clearViewOffset();
    cam.position.copy(view.eye);
    cam.quaternion.copy(view.rotation);
    cam.updateMatrixWorld();
    CH.Player.camHold=view.hold;
    CH.Player.show(view.walker);
  };
  K.inspect = (site, done) => {
    const memory = K.memory(site.id);
    if (!memory) { done(); return; }
    const k = act(site.id).k;
    const worn = K.worn();
    const here = worn?.road === site.id;
    const cam=CH.R.camera;
    K.view={site,eye:cam.position.clone(),rotation:cam.quaternion.clone(),hold:CH.Player.camHold,walker:CH.Player.av.g.visible,done};
    CH.Player.camHold=true;
    CH.Player.show(false);
    site.rise=1;
    refreshSite(site,k);
    frameObject();
    CH.Audio.memoryPhrase(site.id,memory.notes);
    CH.UI.panel({
      speaker: CH.realmById(site.id).name + ' · ' + local(voices[site.id]), glyph:site.id,
      fieldTitle:local(memory.title), instant:true,
      text:local(memory.voice), note:CH.t('ksHelp'),
      question:worn && !here ? CH.t('ksSwap',{name:local(worn.memory.title)}) : '',
      choices:[
        {text:CH.t(here?'ksPutBack':'ksCarry'),value:here?'put-back':'carry'},
        {text:CH.t('echoDone'),value:'leave'},
      ],
      onChoose:(choice) => {
        K.endLook();
        if (choice !== 'leave') {
          CH.Save.data.keepsake = choice === 'carry' ? {road:site.id,k} : null;
          CH.Save.save();
          CH.Player.refreshScarf();
        }
        done();
        if (choice === 'carry') CH.UI.toast(CH.t('ksPinned',{item:local(memory.title)}),3600);
      },
    });
  };
  K.near = () => {
    const pos = CH.Player.pos;
    for (const site of K.sites) {
      if ((site.x-pos.x)**2+(site.z-pos.z)**2 > 4.7**2) continue;
      const m = K.memory(site.id);
      if (m) return {text:CH.t('ksListen',{item:local(m.title)}),run:(done)=>K.inspect(site,done)};
    }
    return null;
  };
  K.leaveLook = () => {
    if (!K.view) return;
    const done=K.view.done;
    CH.UI.cancelSpeech();
    K.endLook();
    done();
  };
  K.reset = () => {
    K.endLook();
    K.life = 0;
    for (const light of K.lights) light.visible = false;
    for (const site of K.sites) {
      site.rise = 1;
      site.g.visible = false;
    }
  };
  // Sample the terrain *between* lights, not just under them. A short hint is
  // preferable to inviting a jump through a pillar or across open water.
  K.footlights = (pos, goal) => {
    K.life = 0;
    for (const light of K.lights) light.visible = false;
    if (!goal || goal.wheel || !Number.isFinite(goal.x) || !Number.isFinite(goal.z)) return 0;
    const dx=goal.x-pos.x, dz=goal.z-pos.z, length=Math.hypot(dx,dz);
    if (length<1 || !K.lights.length) return 0;
    const ground = (x,z) => CH.World.height(x,z);
    if (Math.abs(pos.y-ground(pos.x,pos.z))>1.2) return 0;
    const hue=K.worn();
    const colour=hue ? CH.realmById(K.hue(hue.road,hue.k)).ui : goal.color;
    K.lights[0].material.uniforms.uColor.value.copy(CH.col(colour || '#ffe8aa'));
    const max=Math.min(18,length);
    let lastH=ground(pos.x,pos.z), n=0;
    for (let step=1; step<=Math.ceil(max*2) && n<K.lights.length; step++) {
      const distance=Math.min(max,step*.5);
      const x=pos.x+dx*distance/length, z=pos.z+dz*distance/length;
      const h=ground(x,z);
      if (h < CH.WORLD.sea-.19 || CH.World.blocked(x,z,h+.65) || Math.abs(h-lastH)>1.1) break;
      lastH=h;
      if (step%6 !== 0 && distance !== max) continue;
      const lamp=K.lights[n++];
      lamp.position.set(x,h+.38,z);
      lamp.rotation.y=Math.atan2(dx,dz);
      lamp.scale.set(1,.64,1.5);
      lamp.visible=true;
    }
    if (n) K.life=K.duration;
    return n;
  };
  K.refreshPin = (worn) => {
    const av = CH.Player.av;
    if (!av) return;
    const key = worn ? worn.road + ':' + worn.k : '';
    if (key === av.pinKey) return;
    av.pinKey = key;
    if (av.pin) {
      av.g.remove(av.pin);
      av.pin.geometry.dispose();
      av.pin.material.dispose();
      av.pin=null;
    }
    if (!worn) return;
    const points=[];
    for (const stroke of worn.memory.strokes) {
      for (let i=1; i<stroke.length; i++) {
        for (const [x,y] of [stroke[i-1],stroke[i]]) points.push(-x*.36,y*.36,0);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    const pin = new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0xffe7aa}));
    pin.position.set(0,1.26,-.68);
    av.g.add(pin);
    av.pin=pin;
  };
  K.drawSeal = (ctx, worn, x, y, size) => {
    if (!worn) return;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(size,size);
    const hue=CH.realmById(K.hue(worn.road,worn.k)).ui;
    ctx.strokeStyle=hue;
    ctx.lineWidth=.026;
    ctx.globalAlpha=.52;
    ctx.beginPath();
    for (let i=0;i<=6;i++) {
      const a=Math.PI/6+i*Math.PI/3;
      const px=1.19*Math.cos(a), py=1.19*Math.sin(a);
      if (i===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
    }
    ctx.stroke();
    ctx.lineJoin=ctx.lineCap='round';
    ctx.globalAlpha=1;
    ctx.strokeStyle='#fff1c7';
    ctx.lineWidth=.047;
    for (const stroke of worn.memory.strokes) {
      ctx.beginPath();
      stroke.forEach(([sx,sy],i) => i ? ctx.lineTo(sx,-sy) : ctx.moveTo(sx,-sy));
      ctx.stroke();
    }
    ctx.restore();
  };
  K.journal = (row) => {
    let html='<p class="kicker">'+CH.t('ksTitle')+'</p>';
    const worn=K.worn();
    let count=0;
    for (const id of roadIds) {
      const m=K.memory(id);
      if (!m) continue;
      count++;
      html+=row(local(m.title),CH.realmById(id).name+' · '+local(m.voice)+(worn?.road===id?' · '+CH.t('ksWearing'):''),worn?.road===id);
    }
    return html+(count?'':'<p>'+CH.t('ksJournalHint')+'</p>');
  };
})();
