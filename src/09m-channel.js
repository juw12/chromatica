/* A perspective watercourse inside Nightjar's existing scene. World units here
   are nautical: local x is across the channel, z=0 is the mast's timing line. */
(() => {
  'use strict';
  const T=THREE;
  const {clamp,lerp}=CH.U;
  const pi=Math.PI;
  const ivory='#fff0c5', amber='#eba656', indigo='#101836';
  CH.Channel = (batch,lantern) => {
    let rig, view, water, group, warm;
    let aim=0;
    const pilot=new T.Group();
    const pool=new Map();
    pilot.name='Nightjar / rudder';
    pilot.scale.setScalar(.416);
    const burst=new T.InstancedMesh(new T.OctahedronGeometry(1),
      new T.MeshBasicMaterial({color:CH.col(0xffe3ad).multiplyScalar(3.2)}),38);
    const matrix=new T.Matrix4();
    burst.frustumCulled=false;
    const pulse=batch();
    pulse.rim(0,0,0,1,.024,ivory,3.5,true);
    const wave=pulse.mesh('Chime / ripple');
    const star=batch();
    star.gem(0,0,0,.115,.62,ivory,4.7);
    star.gem(0,0,0,.46,.097,ivory,3.3);
    star.rim(0,0,0,.43,.016,ivory,2.3);
    const beacon=star.mesh('Leading light');
    let sparkTime=-1;

    function arch(port,w,lit) {
      const b=batch();
      const c=lit ? port.accent : '#7d87ae';
      const g=lit ? 2.4 : .73;
      // All routes accept the same centreline test as their two illuminated posts.
      const y=3.12;
      for (const s of [-1,1]) {
        const x=s*w;
        b.drum(x,.16,0,.216,.34,.45,indigo);
        b.drum(x,.407,0,.24,.24,.076,c,g);
        b.drum(x,1.94,0,.062,.102,3.23,indigo);
        b.spar([x,.46,.09],[x,y+.43,.09],.029,c,g);
        lantern(b,x,1.03,.05,1.04,c);
        b.gem(x,3.63,0,.11,.34,c,g);
        for (let j=0;j<2;j++) {
          const path=[];
          for (let k=0;k<=10;k++) {
            const a=k*pi/20;
            path.push([x*Math.cos(a)*(1+j*.074),y+(1.16+j*.21)*Math.sin(a),0]);
            if (k) b.spar(path[k-1],path[k],j===0 ? .052 : .016,c,j===0 ? g : g*.85);
            if (lit && j && k%3===1 && k<10) b.gem(...path[k],.048,.106,ivory,2.85);
          }
        }
        if (lit) {
          b.gem(x,2.09,0,.125,.36,c,2.65);
          b.spar([x,.055,.1],[x,.055,1.6],.025,c,1.78);
        }
      }
      b.gem(0,4.57,0,.095,.305,c,g);
      b.spar([-w,.077,0],[w,.077,0],lit?.038:.013,c,g);
      return b.mesh(port.name+(lit?' / open gate':' / distant gate'));
    }

    // Every harbour keeps its own skyline, so a crossing reads at a glance:
    // Starwell's lighthouses, Kilnwick's bottle kilns, Windmere's stilts and
    // sails, Thornwake's floating gardens. Posts and edge lights stay shared.
    function roof(b,x,z,y,w,d,colour,height=1.2) {
      const e=w*.56, f=d*.56;
      const ridgeA=[x,y+height,z-f], ridgeB=[x,y+height,z+f];
      for (const k of [-1,1]) {
        const eaveA=[x+k*e,y,z-f], eaveB=[x+k*e,y,z+f];
        b.face(eaveA,eaveB,ridgeB,colour,k<0 ? 1.05 : .8);
        b.face(eaveA,ridgeB,ridgeA,colour,k<0 ? 1.05 : .8);
        b.face([x-e,y,z+k*f],[x+e,y,z+k*f],[x,y+height,z+k*f],colour,.7);
      }
    }
    // A sail or kite plane turned half towards the channel, so it never reads edge-on.
    const facing = (s,u,v) => [u*Math.SQRT1_2,v,u*s*Math.SQRT1_2];
    const skyline = {
      ray(b,x,z,s,i,c,random) {
        if (i%4===0) {
          for (let j=0;j<5;j++) {
            const r0=1-j*.1, r1=r0-.1;
            b.drum(x,1.52+j*1.25,z,r1,r0,1.25,j%2 ? '#d8d6e6' : '#1c2849',j%2 ? .62 : 1);
            b.box(x-s*(r0-.04),1.5+j*1.25,z,.08,.42,.26,ivory,1.7);
          }
          const top=7.15;
          b.drum(x,top+.06,z,.92,.92,.12,c,1.5);
          b.drum(x,top+.56,z,.42,.42,.9,ivory,2.6,6);
          b.drum(x,top+1.3,z,.02,.6,.6,'#1c2849');
          b.gem(x,top+1.92,z,.16,.5,c,3);
          b.rim(x,top+.56,z,1.05,.022,c,2.1);
        } else if (i%4===2) {
          b.drum(x,3.2,z,.07,.12,6.4,indigo);
          b.gem(x,6.6,z,.5,.5,c,2.6);
          for (let k=0;k<4;k++) {
            const a=k*pi/2;
            b.gem(x+Math.cos(a)*.75,6.6+Math.sin(a)*.75,z,.09,.24,ivory,3);
          }
          let from=[x,6.2,z];
          for (let j=1;j<=6;j++) {
            const pt=[x-s*j*.42,6.2-j*.92,z];
            b.spar(from,pt,.016,amber,1.2);
            b.gem(...pt,.07,.13,j%2 ? c : ivory,2.4);
            from=pt;
          }
        } else {
          const h=1.6+random()*1.1, w=2.1;
          b.box(x,.75+h/2,z,w,h,w,'#1c2849');
          roof(b,x,z,.75+h,w,w,'#2c3d6b',1.25);
          for (const dz of [-.45,.45]) b.box(x-s*(w/2+.02),.75+h*.55,z+dz,.06,.5,.36,random()>.3 ? ivory : c,1.6);
        }
      },
      ember(b,x,z,s,i,c,random) {
        if (i%3===0) {
          b.drum(x,1.95,z,1.35,1.95,2.5,'#5a2a33',1.05,10);
          b.drum(x,1,z,1.99,1.99,.1,amber,.9,10);
          b.drum(x,4.3,z,.5,1.35,2.2,'#4a2135',1,10);
          b.drum(x,5.5,z,.6,.6,.22,c,2.5);
          b.gem(x,5.85,z,.32,.6,'#ffc566',3.2);
          b.box(x-s*1.72,1.25,z,.16,1.15,.95,'#ff8a3c',3.1);
          b.spar([x-s*1.8,1.85,z-.55],[x-s*1.8,1.85,z+.55],.05,c,2.2);
          for (let k=0;k<5;k++) {
            b.gem(x+(random()-.5)*.9,6.5+k*.75,z+(random()-.5)*.9,.07-.01*k,.16,k%2 ? '#ffc566' : c,2.8);
          }
        } else if (i%3===1) {
          for (let t=0;t<3;t++) {
            const y=.9+t*1.05;
            b.box(x,y,z,.5,.08,3.2,'#4a2f2c');
            for (let k=0;k<4;k++) {
              const zz=z-1.2+k*.8, h=.45+random()*.35;
              b.drum(x,y+.04+h/2,zz,.12,.26,h,k%2 ? '#a5583e' : '#6e3438',1,6);
              if (random()>.6) b.gem(x,y+h+.1,zz,.06,.1,'#ffc566',2.6);
            }
          }
          for (const dz of [-1.6,1.6]) b.spar([x,.5,z+dz],[x,3.6,z+dz],.06,'#4a2f2c');
        } else {
          const h=2.2+random()*.8;
          b.box(x,.75+h/2,z,2.3,h,2.6,'#3c2031');
          roof(b,x,z,.75+h,2.3,2.6,'#702e37',1.1);
          b.box(x-s*1.17,1.5,z,.06,1.4,.8,'#ffb060',2.6);
          b.drum(x+s*.5,.75+h+1.3,z+.6,.22,.28,2.2,'#27213c');
          b.gem(x+s*.5,.75+h+2.6,z+.6,.14,.32,c,2.6);
        }
      },
      cerulean(b,x,z,s,i,c,random) {
        if (i%3===0) {
          b.drum(x,2.75,z,.85,1.35,4.6,'#1c3a5c');
          b.drum(x,5.6,z,.02,1,1.1,'#17486b');
          const hub=[x-s*1.05,4.9,z];
          b.gem(...hub,.2,.2,c,2.4);
          const turn=random()*pi;
          for (let k=0;k<4;k++) {
            const a=turn+k*pi/2;
            const along=(r,w)=>{
              const [dx,dy,dz]=facing(s,Math.cos(a)*r-Math.sin(a)*w,Math.sin(a)*r+Math.cos(a)*w);
              return [hub[0]+dx,hub[1]+dy,hub[2]+dz];
            };
            const tone=k%2 ? c : '#ffefd3';
            b.spar(hub,along(3.1,0),.04,'#f4e8cf',1.1);
            b.face(along(.7,0),along(3.1,0),along(3.1,.6),tone,1.25);
            b.face(along(.7,0),along(3.1,.6),along(.7,.6),tone,1.1);
          }
          b.box(x-s*.9,1.4,z,.08,.7,.45,ivory,1.8);
        } else if (i%3===1) {
          const y=2.4, h=1.6+random()*.6;
          for (const dx of [-.8,.8]) {
            for (const dz of [-.8,.8]) b.spar([x+dx,-1.2,z+dz],[x+dx,y,z+dz],.07,'#493447');
          }
          b.box(x,y,z,2.2,.16,2.2,'#2b3954');
          b.box(x,y+.08+h/2,z,1.8,h,1.8,'#243451');
          roof(b,x,z,y+.08+h,1.9,2,'#17486b',1.1);
          b.box(x-s*.92,y+.9,z,.06,.55,.5,ivory,1.7);
          const top=y+h+2.4, pole=x+s*.6;
          b.spar([pole,y+h,z],[pole,top,z],.03,amber);
          b.face([pole,top,z],[pole,top-.55,z],[pole-s*.25,top-.28,z-1.2],c,1.6);
        } else {
          b.spar([x,0,z],[x,4.4,z],.05,amber);
          for (let k=0;k<2;k++) {
            const centre=[x-s*(1.2+k*1.4),5.6+k*1.3+random()*.6,z-1+k*1.6];
            const at=(u,v)=>{
              const [dx,dy,dz]=facing(s,u,v);
              return [centre[0]+dx,centre[1]+dy,centre[2]+dz];
            };
            b.face(at(0,.9),at(-.62,0),at(0,-1.1),k ? c : '#3974b2',1.6);
            b.face(at(0,.9),at(0,-1.1),at(.62,0),'#ffefd3',1.3);
            let from=at(0,-1.1);
            b.spar([x,4.4,z],from,.012,'#ffd890');
            for (let j=1;j<=4;j++) {
              const pt=at(.25*Math.sin(j*1.4),-1.1-j*.45);
              b.spar(from,pt,.02,c,1.5);
              b.gem(...pt,.05,.09,ivory,2.2);
              from=pt;
            }
          }
        }
      },
      rose(b,x,z,s,i,c,random) {
        if (i%3===0) {
          for (const dz of [-1.1,1.1]) b.spar([x,0,z+dz],[x,2.6,z+dz],.07,'#57294d');
          let from=[x,2.6,z-1.1];
          for (let k=1;k<=8;k++) {
            const a=k*pi/8;
            const pt=[x,2.6+Math.sin(a)*1.1,z-1.1*Math.cos(a)];
            b.spar(from,pt,.06,'#57294d');
            b.gem(pt[0]+(random()-.5)*.3,pt[1]+.1,pt[2],.28,.22,k%2 ? c : '#ff86aa',1.4);
            from=pt;
          }
          for (let k=0;k<6;k++) {
            b.gem(x+(random()-.5)*.4,.6+random()*1.8,z+(k%2 ? 1.1 : -1.1),.24,.2,k%3 ? '#bf4778' : '#ffbdba',1.2);
          }
          lantern(b,x,2.9,z,.8,c);
        } else if (i%3===1) {
          b.drum(x,.35,z,1.9,1.6,.5,'#3b2a3f',1,10);
          b.drum(x,.62,z,1.95,1.95,.06,c,1.4,10);
          for (let k=0;k<7;k++) {
            const a=k*pi*2/7, px=x+Math.cos(a)*1.2, pz=z+Math.sin(a)*1.2;
            b.gem(px,.95+random()*.3,pz,.45,.38,'#2f5a46',.9);
            b.gem(px,1.25+random()*.3,pz,.16,.14,k%2 ? '#ff86aa' : c,1.8);
          }
          b.spar([x,.6,z],[x,3.2,z],.1,'#57294d');
          for (let k=0;k<6;k++) {
            const a=2.4*k;
            b.gem(x+Math.sin(a)*.9,3.2+(k%3)*.4,z+Math.cos(a)*.9,.85,.62,['#b64976','#fd86aa','#ffbdba'][k%3],1.05);
          }
        } else {
          b.box(x,.6,z,2.2,.3,2.8,'#3b2a3f');
          b.box(x,1.6,z,2,1.8,2.6,'#d98fb4',.95);
          roof(b,x,z,2.5,2,2.6,'#b8648f',.85);
          for (const dz of [-1.3,0,1.3]) {
            for (const k of [-1,1]) {
              b.spar([x+k,.7,z+dz],[x+k,2.5,z+dz],.035,'#3b2a3f');
              b.spar([x+k,2.5,z+dz],[x,3.4,z+dz],.035,'#3b2a3f');
            }
          }
          for (let k=0;k<4;k++) b.gem(x-s*.6,1+random()*1.2,z-1+k*.65,.2,.18,k%2 ? c : '#ff86aa',1.7);
        }
      }
    };
    function shore(port) {
      // A 64-unit tile, shared and recycled behind the boat. Objects stay on the
      // banks, leaving a clear, collision-free sightline through the channel.
      const b=batch();
      const random=CH.U.rng(1729+port.r.index*53);
      const c=port.accent;
      const build=skyline[port.id] || skyline.ray;
      for (const s of [-1,1]) {
        for (let i=0;i<11;i++) {
          const x=s*(10.9+random()*5.2), z=-5.81*i;
          if (port.id!=='rose') {
            b.drum(x,.07,z,1.67,2.24,1.24,'#18213d');
            b.drum(x,.72,z,1.8,1.8,.15,port.mist,.73);
          }
          build(b,x,z,s,i+(s>0 ? 1 : 0),c,random);
          // Streaks below water are seen through the lake shader.
          b.gem(x-s*1.56,-1.98,z,.34,1.92,c,1.44);
        }
        for (let i=0;i<8;i++) {
          const x=8.57*s,z=-8*i;
          b.drum(x,1.1,z,.062,.103,2.82,indigo);
          lantern(b,x,2.56,z,.94,c);
          b.gem(x,-1.14,z,.073,1.13,c,1.51);
          let from=[x,2.25,z];
          for (let j=1;j<=10;j++) {
            const d=j/10;
            const pt=[x,2.25-.78*Math.sin(pi*d),z-d*8];
            b.spar(from,pt,.021,amber,1.18);
            if (j%2===1) b.gem(pt[0],pt[1]-.12,pt[2],.044,.15,c,1.84);
            from=pt;
          }
        }
        for (let i=0;i<50;i++) {
          const x=(7.14+random()*1.3)*s, z=-random()*64;
          b.gem(x,.16+random()*.33,z,.033,.115,c,1.56);
          b.gem(x,-.42,z,.039,.416,c,1.46);
        }
      }
      return b.mesh('Ferry lights / '+port.name);
    }
    // One staged moment per harbour, released at the halfway arch. Each is large
    // enough to read from the helm and stays outside the channel's sightline.
    function landmark(port) {
      const b=batch();
      const c=port.accent;
      const random=CH.U.rng(4099+port.r.index*31);
      if (port.id==='ember') {
        for (const s of [-1,1]) {
          const x=s*11.5;
          b.drum(x,1.4,0,1.2,1.9,2.8,'#5a2a33');
          for (let j=0;j<6;j++) {
            const r=.32+.07*(5-j);
            b.drum(x,3.5+j*1.45,0,r,r+.16,1.45,j%2 ? '#ffb347' : '#ff7a2f',3.5-j*.25,6);
          }
          b.rim(x,1.1,0,2.5,.07,c,2.6,true);
          b.rim(x,11.4,0,1.3,.05,'#ffc566',3,false);
          for (let k=0;k<30;k++) {
            b.gem(x+(random()-.5)*3.6,4+random()*9,(random()-.5)*3.6,.12,.28,k%3 ? '#ffc566' : c,3.3);
          }
        }
        for (let k=0;k<=18;k++) {
          const a=k/18;
          b.gem(lerp(-11.5,11.5,a),6.2+2.8*Math.sin(pi*a),0,.2,.42,k%2 ? '#ffc566' : c,3.4);
        }
      } else if (port.id==='cerulean') {
        const w=5.6, h=7.6;
        b.face([0,h*.45,0],[-w*.5,0,0],[0,-h*.55,0],c,1.9);
        b.face([0,h*.45,0],[0,-h*.55,0],[w*.5,.4,0],'#ffefd3',1.5);
        b.spar([0,h*.45,0],[0,-h*.55,0],.08,'#f4e8cf',1.5);
        b.spar([-w*.5,0,0],[w*.5,.4,0],.08,'#f4e8cf',1.5);
        b.gem(0,0,0,.3,.3,ivory,3);
        let from=[0,-h*.55,0];
        for (let j=1;j<=18;j++) {
          const pt=[Math.sin(j*.6)*.9,-h*.55-j*.62,j*.12];
          b.spar(from,pt,.05,c,1.9);
          if (j%2) b.face([pt[0]-.55,pt[1]+.22,pt[2]],[pt[0]+.55,pt[1]-.22,pt[2]],[pt[0],pt[1],pt[2]+.3],j%4===1 ? c : '#ffefd3',1.8);
          from=pt;
        }
        b.spar([0,-h*.55,0],[-12,-9,0],.02,'#ffd890',1.3);
      } else if (port.id==='rose') {
        b.drum(0,.2,0,3.1,2.8,.5,'#3b2a3f',1,12);
        b.drum(0,.48,0,3.15,3.15,.08,c,1.7,12);
        b.rim(0,.12,0,3.9,.09,c,3,true);
        b.rim(0,.1,0,4.6,.04,'#ffd7e6',2.6,true);
        for (const [tx,tz,size] of [[-1.1,-.8,1.45],[1.2,.5,1.25],[-.3,1.5,1.05]]) {
          b.spar([tx,.4,tz],[tx,.4+2.6*size,tz],.1*size,'#57294d');
          for (let k=0;k<7;k++) {
            const a=2.4*k, px=tx+Math.sin(a)*1.1*size, pz=tz+Math.cos(a)*1.1*size;
            b.gem(px,(2.5+(k%3)*.45)*size+.4,pz,.95*size,.7*size,['#d45a8c','#ff9cc0','#ffc9c6'][k%3],1.65);
            b.gem(px,(2+(k%3)*.45)*size+.4,pz,.12,.24,'#ffcc86',3.2);
          }
        }
        for (let k=0;k<6;k++) {
          const a=k*pi*2/6;
          lantern(b,Math.cos(a)*2.8,1.1,Math.sin(a)*2.8,.9,c);
        }
      } else {
        for (let k=0;k<22;k++) {
          const x=(random()-.5)*22, y=random()*6, z=(random()-.5)*16;
          b.drum(x,y,z,.62,.45,1,k%3 ? c : ivory,2.8,6);
          b.drum(x,y+.56,z,.2,.62,.14,'#ffe0a0',2.2,6);
          b.gem(x,y-.68,z,.12,.22,'#ffd890',3.2);
        }
      }
      const mesh=b.mesh('Landmark / '+port.name);
      mesh.visible=false;
      return mesh;
    }
    function course(port,spec) {
      const root=new T.Group();
      const entry=shore(port);
      const banks=[entry,entry.clone(),entry.clone()];
      const town=port.root.children[0].clone();
      town.rotation.y=pi;
      town.position.y=.87;
      const lead=arch(port,spec.half,true);
      const ghost=arch(port,spec.half,false);
      const arches=[lead,ghost,ghost.clone(),ghost.clone()];
      const event=landmark(port);
      root.name='Channel / '+port.name;
      root.add(...banks,town,...arches,event);
      return {root,banks,town,arches,event,warm:false};
    }
    // Build a route on one idle frame and upload it to the GPU on the next, so the
    // first run of each crossing is as smooth as the tenth. Returns the pool entry.
    function prepare(port,spec) {
      let entry=pool.get(port.id);
      if (!entry) {
        entry=course(port,spec);
        entry.root.visible=false;
        pool.set(port.id,entry);
        view.scene.add(entry.root);
        return entry;
      }
      if (entry.warm) return entry;
      const renderer=CH.R.renderer;
      if (!warm) warm=new T.WebGLRenderTarget(4,4,{depthBuffer:true});
      const prior=renderer.getRenderTarget();
      const culled=[];
      entry.root.visible=entry.event.visible=true;
      for (const arch of entry.arches) arch.visible=true;
      entry.root.traverse(o=>{
        if (o.isMesh && o.frustumCulled) {
          o.frustumCulled=false;
          culled.push(o);
        }
      });
      renderer.setRenderTarget(warm);
      renderer.render(entry.root,view.camera);
      renderer.setRenderTarget(prior);
      for (const o of culled) o.frustumCulled=true;
      entry.root.visible=entry.event.visible=false;
      entry.warm=true;
      return entry;
    }
    const ready = port => !!pool.get(port.id)?.warm;
    function vanish() {
      if (group) group.root.visible=false;
      wave.visible=burst.visible=pilot.visible=beacon.visible=false;
    }
    function spray(run,dt) {
      if (sparkTime<0) return;
      sparkTime+=dt;
      if (sparkTime>=1.1) {
        sparkTime=-1;
        burst.visible=false;
        return;
      }
      const t=sparkTime;
      const size=.10*(1-t/1.1);
      for (let i=0;i<burst.count;i++) {
        const a=i*2.4;
        const r=.27+(2.7+1.33*Math.sin(i*11))*t;
        const y=.36+(i%9)*.21+5.6*t-5.1*t*t;
        matrix.makeScale(size,size*2.29,size).setPosition(r*Math.cos(a),y,r*Math.sin(a));
        burst.setMatrixAt(i,matrix);
      }
      burst.instanceMatrix.needsUpdate=true;
    }
    return {
      ready,
      prepare,
      borrow(skiff) {
        rig=skiff;
        view=rig.view;
        water=view.uniforms;
        view.scene.add(pilot,beacon,wave,burst);
        vanish();
      },
      portrait(t,port) {
        if (rig.ship.parent!==view.scene) {
          vanish();
          view.scene.add(rig.ship);
          rig.resetLens();
        }
        rig.portrait(t,port.accent);
      },
      launch(run) {
        vanish();
        sparkTime=-1;
        const {port,spec}=run;
        group=prepare(port,spec);
        if (!group.warm) group=prepare(port,spec);
        pilot.add(rig.ship);
        group.root.visible=pilot.visible=true;
        group.event.visible=false;
        rig.resetLens();
        aim=0;
        water.uAim.value=water.uCurrent.value=0;
        water.uLight.value.set(port.accent).convertSRGBToLinear();
        water.uSun.value=.64;
        water.uSky.value=.706;
        view.reflection.visible=view.lights.visible=false;
        water.uHelm.value=1;
      },
      burst(mark,run) {
        if (!mark.lit || run.quiet) return;
        sparkTime=0;
        burst.visible=true;
        burst.position.set(run.x,0,0);
        burst.material.color.copy(CH.col(mark.pulse ? ivory : run.port.accent)).multiplyScalar(3.4);
      },
      draw(run,next,dt) {
        const {x,v,t,quiet,marks,spec}=run;
        const aspect=CH.R.camera.aspect;
        const camera=view.camera;
        const travel=t*spec.speed;
        const narrow=clamp((1.27-aspect)/.88,0,1);
        const span=9.76+narrow*3.94;
        const sway=quiet ? 0 : .05*Math.sin(t*1.77);
        const track=lerp(.32,.75,narrow);
        // Nearly behind the mast: from further out an arch on the left could stand on the right of the picture.
        const offset=.4*(1-narrow);
        if (camera.aspect!==aspect || camera.fov!==51) {
          camera.fov=51;
          camera.aspect=aspect;
          camera.updateProjectionMatrix();
        }
        camera.position.set(offset+x*track,span*.497+sway,span);
        camera.lookAt(x*track,span*(.276-.039*narrow),0);
        water.uTime.value=run.clock;
        water.uAspect.value=aspect;
        water.uFlow.value=quiet ? 0 : travel*.38;
        water.uVessel.value.set(x,quiet ? 0 : v*.078);
        // Keep the sail legible when coasting, but point the bow into each turn.
        const leeway=quiet ? .26 : .345*(1-Math.abs(v)/7.65) + v*.097;
        pilot.position.set(x,0,0);
        pilot.rotation.set(.007,pi/2-leeway,quiet ? 0 : -v*.016,'ZXY');
        rig.pose(run.clock);
        for (let i=0;i<group.banks.length;i++) {
          group.banks[i].position.z=travel%64-64*i;
        }
        group.town.position.z=marks[marks.length-1].z-32;
        for (let i=0;i<group.arches.length;i++) {
          const mark=marks[run.next+i];
          const arch=group.arches[i];
          arch.visible=!!mark && mark.z>-72;
          if (arch.visible) arch.position.set(mark.x,0,mark.z);
        }
        beacon.visible=!!next;
        if (next) {
          water.uGate.value.set(next.x,next.z,next.half);
          const live=next.at-t<=.78;
          const scale=live ? 1.36 : 1;
          beacon.position.set(next.x,3.04+.14*Math.sin(2.5*run.clock),next.z);
          beacon.scale.setScalar(scale);
        } else water.uGate.value.set(0,-160,0);
        wave.visible=!quiet && run.flare>0;
        if (wave.visible) {
          wave.position.set(x,.092,0);
          wave.scale.setScalar(.87+3.56*(1-run.flare));
        }
        // The gate band in the water lights up while the hull is inside it, and the
        // current draws drifting chevrons, so both cues are in the world, not only the HUD.
        const inside=!!next && Math.abs(next.x-x)<=next.half;
        aim=quiet ? Number(inside) : aim+(Number(inside)-aim)*(1-Math.exp(-dt*10));
        water.uAim.value=aim;
        water.uCurrent.value=run.flow;
        const event=group.event;
        const id=run.port.id;
        const since=run.eventAt ? run.t-run.eventAt : -1;
        event.visible=since>=0 && since<(id==='ray' ? 10 : 7.5);
        if (event.visible) {
          const live=quiet ? 0 : 1;
          // A portrait screen sees a narrower channel; draw each moment closer in.
          const squeeze=clamp(aspect,.62,1);
          event.scale.set(1,1,1);
          event.rotation.set(0,0,0);
          if (id==='cerulean') {
            event.position.set(live*lerp(-24,16,since/7.5)*squeeze,8.4+.5*Math.sin(since*1.7)*live,-20+since*1.6);
            event.rotation.y=.18*Math.sin(since*1.3)*live;
          } else if (id==='rose') {
            event.position.set(-7.4+(1-squeeze)*2.1,.05*Math.sin(since*2.1)*live,-36+since*spec.speed*.7);
          } else if (id==='ember') {
            event.position.set(0,0,-36+since*spec.speed*.85);
            event.scale.set(squeeze,1+.08*Math.sin(since*5)*live,1);
          } else {
            event.position.set(0,2.4+since*since*.16*live,-30+since*spec.speed*.5);
            event.scale.x=squeeze;
          }
        }
        spray(run,dt);
      },
      release() {
        vanish();
        rig.release();
      }
    };
  };
})();
