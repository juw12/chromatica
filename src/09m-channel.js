/* A perspective watercourse inside Nightjar's existing scene. World units here
   are nautical: local x is across the channel, z=0 is the mast's timing line. */
(() => {
  'use strict';
  const T=THREE;
  const {clamp,lerp}=CH.U;
  const pi=Math.PI;
  const ivory='#fff0c5', amber='#eba656', indigo='#101836';
  CH.Channel = (batch,lantern) => {
    let rig, view, water, group;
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

    function shore(port) {
      // A 64-unit tile, shared and recycled behind the boat. Objects stay on the
      // banks, leaving a clear, collision-free sightline through the channel.
      const b=batch();
      const random=CH.U.rng(1729+port.r.index*53);
      const c=port.accent;
      const wind=port.id==='cerulean';
      const petals=port.id==='rose';
      const forge=port.id==='ember';
      for (const s of [-1,1]) {
        for (let i=0;i<11;i++) {
          const x=s*(10.9+random()*5.2), z=-5.81*i;
          const h=2.3+random()*5.4;
          b.drum(x,.07,z,1.67,2.24,1.24,'#18213d');
          b.drum(x,.72,z,1.8,1.8,.15,port.mist,.73);
          if (i%3===0 && (wind || petals)) {
            if (wind) {
              b.spar([x,0,z],[x,h+2,z],.066,amber);
              for (const k of [-1,1]) {
                b.face([x,1,z],[x,h+1,z],[x+k*(1.32+k*.38),h*.33,z],k===1?c:'#3974b2',1.1);
              }
              b.gem(x,h+2,z,.15,.5,c,2);
            } else {
              b.drum(x,2.25,z,.14,.37,4.33,'#57294d');
              for (let k=0;k<7;k++) {
                const u=k*pi*2/7;
                b.gem(x+Math.sin(u),3.78+random()*2,z+Math.cos(u),1.91,1.52,k%2?c:'#bf4778',.66);
              }
            }
          } else {
            const layers=1+Math.floor((h-1)/1.86);
            const top=layers*1.5+.78;
            for (let j=0;j<layers;j++) {
              const y=.75+1.5*j;
              b.drum(x,y+.77,z,1.37,1.37,1.54,forge?'#3c2031':'#1c2849');
              b.drum(x,y+.09,z,1.47,1.47,.087,amber,.94);
              for (let k=0;k<6;k++) {
                const a=pi*k/6;
                const light= k%3===0 ? c : ivory;
                b.box(x-s*1.316*Math.sin(a),y+.84,z+1.316*Math.cos(a),.29,.69,.18,light,random()>.26?1.43:.14,-s*a);
              }
            }
            if (forge) {
              b.drum(x,top+.61,z,.6,1.76,1.36,'#4a2135');
              b.drum(x,top+2.11,z,.38,.53,2.01,'#27213c');
              b.drum(x,top+3.1,z,.48,.48,.24,c,2.6);
              b.gem(x,top+3.77,z,.27,.72,'#ffc566',2.9);
            } else {
              b.drum(x,top+1.26,z,.01,1.79,2.58,port.mist,.75);
              b.drum(x,top,z,1.84,1.84,.076,c,1.12);
              b.gem(x,top+2.65,z,.097,.35,c,1.91);
            }
          }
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
      root.name='Channel / '+port.name;
      root.add(...banks,town,...arches);
      return {root,banks,town,arches};
    }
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
        if (!pool.has(port.id)) pool.set(port.id,course(port,spec));
        group=pool.get(port.id);
        view.scene.add(group.root);
        pilot.add(rig.ship);
        group.root.visible=pilot.visible=true;
        rig.resetLens();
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
        const offset=1.16*(1-narrow);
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
        spray(run,dt);
      },
      release() {
        vanish();
        rig.release();
      }
    };
  };
})();
