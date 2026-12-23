/* Lantern architecture. Local +z runs along the jetty from the old bridge towards the water.
   Bake all the still timber, lights, flags and roofs into one vertex-coloured draw per harbour, and its houses into another. */
(() => {
  'use strict';
  const T = THREE;
  const H = CH.Harbours;
  const pi = Math.PI, tau = pi*2;
  const V = T.Vector3;
  const up = new V(0,1,0);
  const dark = '#122439', beam = '#493447', brass = '#c08348', light = '#ffd890';
  const shapes = new Map();
  const material = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  // A house between the camera and the walker opens a round window on the walker.
  // three.js fills in cameraPosition for lit and custom materials only, so this one brings its own eye.
  const see = {value:new T.Vector4()};
  const eye = {value:new T.Vector3()};
  const walls = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  walls.onBeforeCompile = shader => {
    shader.uniforms.uSee = see;
    shader.uniforms.uEye = eye;
    shader.vertexShader = shader.vertexShader.replace('void main() {', `varying vec3 vAt;
void main() {
  vAt = (modelMatrix * vec4(position, 1.)).xyz;`);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform vec4 uSee;
uniform vec3 uEye;
varying vec3 vAt;
void main() {
  vec3 look = uSee.xyz - uEye, part = vAt - uEye;
  float k = dot(part, look) / dot(look, look);
  if (k > 0. && k < .97 && length(part - look * k) < uSee.w * k) discard;`);
  };
  // Two rows of houses along the rim of every pier: place, height and paint.
  const homes = [-1,1].flatMap(s => [0,1,2,3].map(j => ({
    x:(6.95+j*1.75)*s, z:11-j*5.3, h:3.25+((j*5+(s+1))%4)*1.16, n:j+(s===1?1:0),
  })));
  // Cargo closes the gap between two houses: a slit there let a walker in and not out again.
  const cargo = [-1,1].flatMap(s => [0,1,2].map(j => ({x:(7.54+j*1.69)*s, z:8.26-j*5.34, turn:(j*2+s)*0.9})));
  // Inside a house the picture is nothing but wall. The camera asks before it moves there.
  function indoors(x,y,z) {
    const t = H.towns.find(t => (t.x-x)**2+(t.z-z)**2 < 19*19);
    if (!t) return false;
    const dx = x-t.x, dz = z-t.z;
    const u = dx*t.cos-dz*t.sin, v = dx*t.sin+dz*t.cos, up = y-H.level;
    const roof = t.id==='rose' ? 4.8 : 3.3;
    return homes.some(p => up < p.h+roof && Math.hypot(u-p.x,v-p.z) < 2.6) ||
      cargo.some(p => up < 2.4 && Math.hypot(u-p.x,v-p.z) < 1.7);
  }
  function unit(key, create) {
    if (!shapes.has(key)) {
      const prim = create();
      shapes.set(key, prim.index ? prim.toNonIndexed() : prim);
    }
    return shapes.get(key);
  }
  function batch() {
    const points = [], colours = [];
    const vec = new V(), normal = new V();
    const axis = new T.Quaternion();
    function add(geo,x,y,z,sx,sy,sz,c,k=1,rotation=null) {
      const v = geo.getAttribute('position');
      const n = geo.getAttribute('normal');
      const base = CH.col(c);
      for (let i=0;i<v.count;i++) {
        vec.set(v.getX(i)*sx,v.getY(i)*sy,v.getZ(i)*sz);
        normal.fromBufferAttribute(n,i);
        if (rotation) {
          vec.applyQuaternion(rotation);
          normal.applyQuaternion(rotation);
        }
        const f = k * (0.78 + normal.y*0.22 - normal.x*0.13 - normal.z*0.08);
        points.push(x+vec.x,y+vec.y,z+vec.z);
        colours.push(base.r*f,base.g*f,base.b*f);
      }
    }
    function box(x,y,z,w,h,d,c,k=1,angle=0) {
      add(unit('b',()=>new T.BoxGeometry()),x,y,z,w,h,d,c,k,angle ? axis.setFromAxisAngle(up,angle) : null);
    }
    function drum(x,y,z,rt,rb,h,c,k=1,n=8) {
      const ratio = rt/rb;
      const g = unit('d'+n+'_'+ratio,()=>new T.CylinderGeometry(ratio,1,1,n));
      add(g,x,y,z,rb,h,rb,c,k);
    }
    function gem(x,y,z,r,h,c,k=1) {
      add(unit('g',()=>new T.OctahedronGeometry(1)),x,y,z,r,h,r,c,k);
    }
    function spar(a,b,r,c,k=1) {
      const dir = new V(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
      const n = dir.length();
      if (n < 0.00001) return;
      axis.setFromUnitVectors(up,dir.normalize());
      add(unit('p',()=>new T.CylinderGeometry(1,1,1,5,1,true)),(b[0]+a[0])/2,(b[1]+a[1])/2,(b[2]+a[2])/2,r,n,r,c,k,axis);
    }
    function rim(x,y,z,r,w,c,k=1,flat=false) {
      const shape = unit('t'+w/r,()=>new T.TorusGeometry(1,w/r,4,48));
      add(shape,x,y,z,r,r,r,c,k,flat ? axis.setFromAxisAngle(new V(1,0,0),pi/2) : null);
    }
    function face(a,b,d,c,k=1) {
      const col = CH.col(c).multiplyScalar(k);
      for (const p of [a,b,d]) {
        points.push(...p);
        colours.push(col.r,col.g,col.b);
      }
    }
    function mesh(name,paint=material) {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(points,3));
      geometry.setAttribute('color', new T.Float32BufferAttribute(colours,3));
      const m = new T.Mesh(geometry,paint);
      m.name = name;
      return m;
    }
    return {box, drum, gem, spar, rim, face, mesh};
  }
  function lantern(b,x,y,z,s,c) {
    b.drum(x,y,z,0.195*s,0.195*s,0.51*s,c,2.4,6);
    b.drum(x,y+0.32*s,z,0.08*s,0.31*s,0.18*s,brass);
    b.drum(x,y-0.29*s,z,0.24*s,0.13*s,0.12*s,brass);
    b.gem(x,y-0.57*s,z,0.044*s,0.24*s,c,1.8);
  }
  function orchard(b,x,y,z,s,seed) {
    b.spar([x,y,z],[x,y+3.1*s,z],0.16*s,beam);
    for (let j=0;j<7;j++) {
      const a = 2.4*j+seed;
      const xx = x+Math.sin(a)*s*(1.5-j*0.11);
      const zz = z+Math.cos(a)*s*1.3;
      const yy = y+(2.2+j*0.28)*s;
      b.spar([x,y+s*1.25,z],[xx,yy,zz],0.075*s,beam);
      b.gem(xx,yy,zz,1.15*s,0.78*s,['#b64976','#fd86aa','#ffbdba'][j%3]);
      b.gem(xx,yy-0.65*s,zz,0.12*s,0.2*s,'#ffcc86',2.5);
    }
  }
  function kite(b,x,y,z,s,c,anchor) {
    const u = [x-s*0.14,y+1.3*s,z];
    const l = [x-s*0.83,y,z];
    const r = [x+s*0.83,y+s*0.22,z];
    const d = [x+s*0.14,y-s*1.6,z];
    b.face(u,l,d,c,1.65);
    b.face(u,d,r,'#ffefd3',1.3);
    b.spar(anchor,d,0.017,light);
    b.spar(d,[x+s*0.9,y-s*2.4,z],0.04,c,1.9);
    b.spar([x+s*0.9,y-s*2.4,z],[x+s*0.7,y-s*2.9,z],0.027,c);
  }
  function citizen(b,t,p) {
    const x=p.x0,z=p.z0;
    const c=p.i===1 ? t.accent : '#fcedc5';
    const coat=p.i===1 ? t.mist : '#4c5678';
    b.rim(x,0.06,z,1.33,0.038,t.accent,1.85,true);
    b.drum(x,0.68,z,0.24,0.59,1.33,coat,1.2);
    b.drum(x,1.22,z,0.18,0.52,0.4,c,1.3);
    b.drum(x,1.53,z,0.25,0.25,0.31,dark);
    b.drum(x,1.86,z,0.026,0.65,0.49,coat,1.25);
    b.drum(x,1.64,z,0.66,0.66,0.064,t.accent,1.6);
    for (const k of [-1,1]) b.gem(x+k*0.09,1.5,z-0.235,0.032,0.056,light,3.7);
    b.spar([x-0.61,0,z],[x-0.61,2.5,z],0.038,brass);
    b.spar([x-0.61,2.43,z],[x-1.12,2.43,z],0.038,brass);
    lantern(b,x-1.07,1.97,z,0.95,t.accent);
  }
  function house(b,t,x,z,h,w,n) {
    const roof = t.id === 'ember' ? '#702e37' : t.id === 'rose' ? '#792f50' : '#17486b';
    const wall = n%2 ? '#243451' : '#302b49';
    for (const i of [-1,1]) {
      b.box(x+i*w*0.66,-1.67,z,0.35,4.4,0.34,beam);
      b.spar([x+i*w*0.7,-2.8,z],[x-i*w*0.7,0,z],0.11,brass);
    }
    b.drum(x,0,z,w*1.15,w*1.15,0.5,beam);
    b.drum(x,h/2,z,w*0.88,w,h,wall);
    for (const y of [0.5,h*0.55,h]) b.drum(x,y,z,w*1.02,w*1.02,0.13,brass);
    for (let a=0;a<8;a++) {
      const u = tau*(a+0.5)/8;
      const dx = Math.sin(u)*w*0.92, dz = Math.cos(u)*w*0.92;
      b.box(x+dx,h*0.73,z+dz,w*0.26,h*0.21,0.08,(a+n)%4===2?t.mist:light,1.96,u);
      b.box(x+dx,h*0.28,z+dz,w*0.36,h*0.24,0.11,(a+n)%2?t.accent:'#6e5560',1.38,u);
    }
    if (t.id==='ember') {
      b.drum(x,h+0.9,z,w*0.34,w*1.25,2,roof);
      b.drum(x,h+2.6,z,0.46,0.59,2.25,beam);
      b.drum(x,h+3.8,z,0.64,0.66,0.36,t.accent,1.6);
      for (let j=0;j<5;j++) b.gem(x+Math.sin(n+j)*0.4,h+4.3+j*0.46,z,0.054,0.135,t.accent,3);
    } else if (t.id==='cerulean') {
      b.drum(x,h+1.7,z,0,w*1.23,3.8,roof);
      b.spar([x,h,z],[x,h+5.2,z],0.048,brass);
      b.face([x,h+5.2,z],[x,h+4.15,z],[x-2.3,h+4.4,z],t.accent,1.65);
      b.drum(x,h+0.1,z,w*1.25,w*1.24,0.079,t.accent,1.7);
    } else if (t.id==='rose') {
      b.drum(x,h+0.47,z,w*0.85,w*1.19,1.08,roof);
      orchard(b,x,h+0.85,z,0.78,n);
    } else {
      b.drum(x,h+1.4,z,0,w*1.15,3.07,roof);
      b.gem(x,h+3.33,z,0.14,0.53,t.accent,3);
    }
  }
  function crates(b,x,z,turn,c) {
    const u = Math.sin(turn), v = Math.cos(turn);
    const pack = (a,d,y,s,spin,k) => {
      const px = x+a*v+d*u, pz = z-a*u+d*v;
      b.box(px,y+s/2,pz,s,s,s,'#7b5a52',k,turn+spin);
      b.box(px,y+s/2,pz,s*1.04,0.1,s*1.04,c,1.25,turn+spin);
    };
    pack(-0.47,0.06,0,1.16,0.16,1);
    pack(0.62,0.2,0,0.94,-0.3,0.84);
    pack(-0.34,0.1,1.16,0.82,0.62,1.12);
    const bx = x+0.18*v-0.74*u, bz = z-0.18*u-0.74*v;
    b.drum(bx,0.48,bz,0.36,0.42,0.96,beam,1.35,7);
    b.drum(bx,0.62,bz,0.41,0.41,0.09,brass,1.2,7);
  }
  function rail(b,from,to,c) {
    const n = Math.max(1,Math.round((to-from)/0.14));
    let last;
    for (let i=0;i<=n;i++) {
      const a = from+(to-from)*i/n;
      const x = 11.38*Math.sin(a), z = 11.38*Math.cos(a);
      b.drum(x,0.48,z,0.07,0.1,0.96,beam,1.5,5);
      if (i%2===0) b.gem(x,1.1,z,0.1,0.17,c,2.3);
      if (last) for (const y of [0.42,0.86]) b.spar([last[0],y,last[1]],[x,y,z],0.045,brass,1.15);
      last = [x,z];
    }
  }
  function shore(t) {
    const b = batch();
    const rad = H.radius + 0.08;
    b.drum(0,-0.51,0,rad,rad-0.68,1.02,dark,1,48);
    for (let j=0;j<48;j++) {
      const a=j*tau/48, d=(j+1)*tau/48;
      b.face([0,0.012,0],[rad*Math.sin(a),0.012,rad*Math.cos(a)],[rad*Math.sin(d),0.012,rad*Math.cos(d)],j%2?'#303c53':'#35445c');
      if (j%3===0) b.drum(Math.sin(a)*11,-2,Math.cos(a)*11,0.29,0.29,4,beam);
    }
    for (const r of [4.1,4.35,10.36,10.7,11.56]) b.rim(0,0.04,0,r,0.028,t.accent,1.22,true);
    // A flush boardwalk; its width and height are shared with the walker's collision surface.
    for (let n=0;n<18;n++) b.box(0,-0.14,-18.03+n*0.42,4.63,0.3,0.405,n%2?'#483843':'#63474a');
    for (const s of [-1,1]) {
      b.box(2.21*s,-0.06,-14.65,0.085,0.21,7.38,t.accent,1.8);
      for (const v of [-14.8,-11]) {
        b.box(s*2.58,-0.54,v,0.19,5.8,0.19,beam);
        lantern(b,s*2.58,2.6,v,1.12,t.accent);
      }
      b.spar([s*4.6,-3,10.35],[s*4.6,9.7,10.35],0.13,brass);
      b.gem(s*4.6,10.2,10.35,0.27,0.71,t.accent,2.3);
    }
    for (const side of [-1,1]) {
      let prev;
      for (let i=0;i<=10;i++) {
        const f=i/10;
        const p=[side*(12-7.4*f),6.2+3.5*f-1.5*Math.sin(f*pi),-5.1+15.45*f];
        if (prev) b.spar(prev,p,0.024,light,1.4);
        if (i%2===1) lantern(b,p[0],p[1]-0.45,p[2],0.9,t.accent);
        prev=p;
      }
    }
    if (t.id==='rose') {
      for (const s of [-1,1]) orchard(b,s*7.4,0,6.5,1.2,s);
    } else if (t.id==='cerulean') {
      for (const s of [-1,1]) kite(b,s*6,11.1,7,0.98,t.accent,[s*6,0,7]);
    } else if (t.id==='ember') {
      for (const s of [-1,1]) {
        b.drum(s*6.8,0.62,6.5,1.01,1.56,1.3,beam);
        b.gem(s*6.8,1.52,6.5,0.57,1.1,t.accent,3.2);
      }
    }
    b.rim(0,0.05,-2.8,1.48,0.048,t.accent,1.8,true);
    b.drum(0,0.58,-2.8,0.31,0.58,1.17,brass);
    b.drum(0,1.2,-2.8,0.71,0.38,0.22,dark);
    lantern(b,0,1.95,-2.8,1.8,t.accent);
    for (const site of t.places.slice(1)) citizen(b,t,site);
    if (t.friend) {
      for (const [x,y,z] of [[0,0.045,-2.8],[6.9,0.045,1],[-6.9,0.045,1]]) {
        for (let k=1;k<=6;k++) b.gem(x*k/8,y,z*k/8,0.058,0.03,t.accent,1.67);
      }
    }
    return b.mesh(t.name+' / town');
  }
  function village(t) {
    const b = batch();
    const solid = (x,z,r,top) => {
      const p = H.point(t,x,z);
      CH.World.addCollider(p.x,p.z,r,H.level+top,true);
    };
    for (const {x,z,h,n} of homes) {
      house(b,t,x,z,h,1.73,n);
      solid(x,z,1.9,h+1);
    }
    for (const {x,z,turn} of cargo) {
      crates(b,x,z,turn,t.accent);
      solid(x,z,1.25,9);
    }
    // The deck ends in a rail. It opens at the jetty and beside the boat.
    for (const [from,to] of [[-0.47,0.47],[2.03,2.91],[-2.36,-2.03],[-2.91,-2.65]]) rail(b,from,to,t.accent);
    if (t.id==='ember') for (const s of [-1,1]) solid(s*6.8,6.5,1.4,2.4);
    return b.mesh(t.name+' / houses',walls);
  }
  function skyline(t,option) {
    const b = batch();
    const z = 9.6;
    if (t.id==='ember') {
      if (!option) {
        b.box(0,9,z,9.7,0.45,0.52,brass);
        b.box(0,8.45,z,0.18,1.43,0.21,brass);
        b.drum(0,6.45,z,1.28,1.8,2.86,'#f39935',1.32,14);
        b.drum(0,5.02,z,1.82,2.5,0.66,light,1.43,14);
        b.gem(0,4.3,z,0.36,0.91,t.accent,3.2);
        b.rim(0,6.1,z+1.4,3.78,0.055,light,2.5);
      } else {
        for (let n=-1;n<=1;n++) {
          const x=n*2.88;
          b.drum(x,1.28,z,1,1.53,2.65,beam);
          b.drum(x,2.93,z,0.47,1.62,1.11,t.mist);
          b.drum(x,4.04,z,0.4,0.5,1.8,brass);
          b.box(x,1.25,z-1.29,1.54,1.48,0.24,'#ff8321',2.85);
          for (let j=0;j<4;j++) b.gem(x+Math.cos(j)*0.28,5.4+j*0.54,z,0.08,0.14,light,3.4);
        }
      }
    } else if (t.id==='cerulean') {
      for (let k=-5;k<=5;k++) {
        const x=k*0.86;
        const y=8.4-0.15*k*k;
        if (!option) kite(b,x*1.35,y+(k%2===0?3:0),z,0.72,k%2===0?t.accent:'#ff9966',[x,0.35,z]);
        else {
          b.drum(x,y/2,z,0.22,0.22,y,t.mist,1.5,6);
          b.drum(x,y,z,0.38,0.24,0.9,t.accent,2.8,6);
          b.rim(x,y+1.4,z,0.36,0.032,light,3);
        }
      }
    } else {
      if (!option) {
        for (let k=-1;k<=1;k++) {
          b.drum(k*3.45,0.42,z+0.85,1.42,0.81,0.88,brass);
          orchard(b,k*3.45,0.7,z+0.85,k?1:1.48,k);
        }
      } else {
        for (let k=0;k<=16;k++) {
          const a = pi*k/16;
          const x = 3.5*Math.cos(a), y = 2.3+4.5*Math.sin(a);
          b.gem(x,y,z,0.78,0.91,k%2?t.accent:t.mist,1.43);
          if (k%2) b.gem(x*0.83,y-0.67,z,0.16,0.21,light,2.78);
        }
        for (const s of [-1,1]) b.drum(s*3.5,1.3,z,0.27,0.74,2.74,beam);
      }
    }
    return b.mesh(t.name+' / '+option);
  }

  // A different emblem for every primary. The second colour is its orbit.
  function emblem(profile) {
    const b = batch();
    const id = profile.top;
    const a = CH.realmById(id).ui;
    const c = CH.realmById(profile.second).ui;
    b.rim(0,0,0.26,3.9,0.04,c,2.45);
    b.rim(0,0,0.26,4.12,0.014,light,1.75);
    for (let k=0;k<12;k++) {
      const angle = k*tau/12;
      b.gem(3.91*Math.sin(angle),3.91*Math.cos(angle),0.26,0.10,0.15,c,3.1);
    }
    const dot = (x,y,s,r=1) => b.gem(x,y,0,s,s*r,a,2.05);
    const line = (x,y,u,v,w=0.10) => b.spar([x,y,0],[u,v,0],w,a,2.3);
    const curve = (n,fn) => {
      let p = fn(0);
      for (let k=1;k<=n;k++) {
        const q=fn(k/n);
        line(...p,...q);
        p=q;
      }
    };
    switch (id) {
      case 'ray':
        b.rim(0,0,0,1.24,0.3,a,2.35);
        for (let k=0;k<12;k++) {
          const x=Math.sin(k*tau/12), y=Math.cos(k*tau/12);
          line(1.9*x,1.9*y,3.23*x,3.23*y,0.16);
        }
        break;
      case 'citrine':
        curve(6,f=>[2.8*Math.sin(f*tau),2.8*Math.cos(f*tau)]);
        line(0,2.1,0,0,0.16);
        line(0,0,1.9,-0.5,0.16);
        dot(0,0,0.38);
        break;
      case 'ember':
        for (const i of [-1,0,1]) dot(i*1.42,i?-0.9:0.23,i?0.68:1.26,2.36);
        break;
      case 'rose':
        curve(52,f=>[2.9*Math.sin(f*tau)**3,0.18*(13*Math.cos(f*tau)-5*Math.cos(2*f*tau)-2*Math.cos(3*f*tau)-Math.cos(4*f*tau))+0.24]);
        break;
      case 'bloom':
        for (let i=0;i<8;i++) dot(1.93*Math.sin(i*pi/4),1.93*Math.cos(i*pi/4),0.91,1.04);
        b.gem(0,0,0,0.86,0.98,c,3);
        break;
      case 'violet':
        for (let i=-2;i<=2;i++) dot(i*1.22,0.25*i,0.57,4.5-1.22*Math.abs(i));
        break;
      case 'indigo':
        for (let i=0;i<3;i++) curve(36,f=>{
          const angle=i*pi/3, x=3.25*Math.sin(f*tau), y=1.21*Math.cos(f*tau);
          return [x*Math.cos(angle)-y*Math.sin(angle),y*Math.cos(angle)+x*Math.sin(angle)];
        });
        dot(0,0,0.52);
        break;
      case 'cerulean':
        curve(4,f=>[1.97*Math.sin(f*tau),1.58*Math.cos(f*tau)+1]);
        curve(20,f=>[0.45*Math.sin(f*tau),-0.58-2.62*f]);
        line(0,2.58,0,-0.58);
        break;
      case 'teal':
        for (let i=-1;i<=1;i++) curve(28,f=>[f*5.45-2.72,i*1.38+0.43*Math.sin(f*tau+0.36*i)]);
        break;
      case 'jade':
        line(0,-3,0,2,0.17);
        for (const i of [-1,1]) {
          line(0,-1.3,i*2,0.5,0.14);
          line(0,-0.25,i,1.45,0.12);
          dot(i*1.99,0.66,0.86);
          dot(i,1.68,0.86);
        }
        dot(0,2.62,0.63);
        break;
      case 'stone':
        for (const i of [-1,1]) line(2.13*i,-2.3,2.13*i,1.93,0.28);
        line(-2.63,1.93,2.63,1.93,0.29);
        line(-2.83,-2.3,2.83,-2.3,0.12);
        break;
      case 'dusk':
        curve(40,f=>[2.91*Math.cos(f*pi*1.5+pi*0.25),2.91*Math.sin(f*pi*1.5+pi*0.25)]);
        curve(28,f=>[2.04-2.6*Math.sin(f*pi),2.05*Math.cos(f*pi)]);
        dot(1.35,0.21,0.36,2.16);
        break;
    }
    return b.mesh('Starwell / '+id+' + '+profile.second);
  }
  let well;
  function build(group) {
    for (const t of H.towns) {
      const root = new T.Group();
      root.name = t.name;
      root.rotation.y = t.yaw;
      root.position.set(t.x,H.level,t.z);
      root.add(shore(t),village(t));
      t.root = root;
      group.add(root);
      if (t.friend) {
        t.skylines = [skyline(t,0),skyline(t,1)];
        root.add(...t.skylines);
      } else {
        well = t;
        t.beacons = H.towns.slice(1).map((dest,i) => {
          const b = batch();
          lantern(b,(i-1)*2,2.16,6.7,2.22,dest.accent);
          const m = b.mesh(dest.name+' / light returned');
          root.add(m);
          return m;
        });
      }
      t.flags = t.places.map(p => {
        const b = batch();
        b.gem(0,0,0,0.28,0.61,t.accent,3.8);
        b.rim(0,0,0,0.77,0.038,light,2.5);
        const m = b.mesh(t.name+' / signal');
        m.position.set(p.x0,3.65,p.z0);
        root.add(m);
        return m;
      });
    }
    CH.Nightjar.build(group);
    CH.Wake.build(group, batch, lantern);
    sync();
    garden();
  }
  // A single static mesh changes when a new colour is reflected on, never on a personality score.
  function garden() {
    if (!well || !CH.Garden) return;
    if (well.flowers) {
      well.root.remove(well.flowers);
      well.flowers.geometry.dispose();
      well.flowers=null;
    }
    const ids=CH.Garden.colours();
    if (!ids.length) return;
    const b=batch();
    for (const [i,id] of ids.entries()) {
      const n=Math.floor(i/2);
      const side=i%2 ? -1 : 1;
      const x=side*(4.75+n*1.2);
      const z=-10.45+n*2.1;
      const y=1.95+(n%3)*0.58;
      const realm=CH.realmById(id);
      b.drum(x,0.27,z,0.65,0.43,0.58,'#452e44');
      b.drum(x,0.56,z,0.72,0.71,0.105,brass);
      b.spar([x,0.54,z],[x,y,z],0.052,'#61bcb1',1.24);
      for (const s of [-1,1]) {
        const a=[x,y-0.72,z];
        const tip=[x+0.65*s,y-0.34,z];
        b.face(a,[x+0.36*s,y-0.33,z+0.12],tip,'#72e7bd');
        b.face(a,[x+0.36*s,y-0.58,z+0.12],tip,'#339983');
      }
      const count=5+realm.index%5;
      for (let k=0;k<count;k++) {
        const a=k*tau/count, u=Math.sin(a), v=Math.cos(a);
        const tip=[x+u*0.94,y+v*0.94,z];
        const base=[x,y,z-0.08];
        b.face(base,[x+u*0.49+v*0.21,y+v*0.49-u*0.21,z-0.13],tip,realm.main,1.6);
        b.face(base,[x+u*0.49-v*0.21,y+v*0.49+u*0.21,z-0.13],tip,realm.ui,2.1);
      }
      b.gem(x,y,z-0.12,0.2,0.23,light,3.05);
    }
    well.flowers=b.mesh('Pocket Garden');
    well.root.add(well.flowers);
  }
  function sync() {
    if (!well) return;
    H.towns.slice(1).forEach((t,i) => {
      const m=H.state(t);
      for (const [n,s] of t.skylines.entries()) s.visible = m.promise === n;
      well.beacons[i].visible = !!H.complete(t);
      t.flags[0].visible = !H.complete(t) && (!m.open || m.clues===3);
      for (let n=1;n<=2;n++) t.flags[n].visible = !(m.clues & (1<<(n-1)));
    });
    const mine = H.profile();
    CH.Nightjar.sync(mine);
    const other = CH.Save.data.guestLight;
    const id = JSON.stringify([mine, other]);
    if (well.signature === id) return;
    well.signature = id;
    for (const m of well.badges || []) {
      well.root.remove(m);
      m.geometry.dispose();
    }
    const pair = [mine,other].filter(p => p && CH.realmById(p.top) && CH.realmById(p.second));
    well.badges = pair.map((p,i) => {
      const obj=emblem(p);
      const side = i===0 ? 1 : -1;
      obj.scale.setScalar(pair.length===1 ? 1 : 0.72);
      obj.position.set(pair.length===1 ? 0 : side*3.2,7.15,8.3);
      well.root.add(obj);
      return obj;
    });
  }
  const mist = CH.col('#1a2851');
  const spot = new V();
  function update(pos) {
    const time = CH.Save.settings.reduceMotion ? 0 : CH.G.uTime.value;
    const walker = CH.Player;
    see.value.set(walker.pos.x,walker.pos.y+1.4,walker.pos.z,walker.av.g.visible ? 2.7 : 0);
    eye.value.copy(CH.R.camera.position);
    CH.Nightjar.dock(pos,time);
    CH.Wake.bridge(pos,time);
    for (const t of H.towns) {
      const d2 = (t.x-pos.x)**2+(t.z-pos.z)**2;
      t.root.visible = d2 < 142*142;
      if (!t.root.visible) continue;
      if (d2 < 38*38) {
        // A short bank of mist cuts the far skyline without obscuring the pier.
        const edge = CH.U.smooth(CH.U.clamp((38-Math.sqrt(d2))/19,0,1));
        CH.G.uFogDensity.value += 0.019 * edge;
        CH.G.uFogColor.value.lerp(mist,0.91*edge);
      }
      const near = d2<54*54;
      for (const [n,m] of t.flags.entries()) {
        if (!near) continue;
        m.position.y=3.54+0.16*Math.sin(1.78*time+n*0.76);
        // The camera flies at this height. A sign it passes through must not fill the picture.
        m.scale.setScalar(CH.U.clamp((m.getWorldPosition(spot).distanceTo(CH.R.camera.position)-3)/4,0.001,1));
        m.quaternion.setFromAxisAngle(up,-t.yaw).multiply(CH.R.camera.quaternion);
      }
      if (t===well) well.badges.forEach((m,i)=>{
        m.position.y=7.15+0.19*Math.sin(time*0.8+i*pi);
        m.rotation.y=0.21*Math.sin(time*0.42+i);
      });
    }
  }
  CH.Lanterns={build,sync,update,garden,indoors};
})();
