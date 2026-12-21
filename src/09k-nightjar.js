/* Nightjar. One set of Blender meshes for the pier, the crossing and My Atlas.
   A voyage is visual only: Harbours.land remains the sole owner of arrival and saving. */
(() => {
  'use strict';
  const T = THREE;
  const H = CH.Harbours;
  const data = CH.NightjarAsset;
  const $ = id => document.getElementById(id);
  const tr = (en,id) => CH.lang() === 'id' ? id : en;
  const N = CH.Nightjar = {};
  const duration = 5;
  let ship, vane, mooring, colours, coat, tags, lastSignature;
  let view, reflection, lakeUniforms, trip, drag;

  function words(text, Type) {
    const raw = atob(text);
    const bytes = new Uint8Array(raw.length);
    for (let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
    return new Type(bytes.buffer);
  }

  // The model is static apart from two Blender pivots and three lantern groups.
  // Each triangle has three position indices and one material / lighting word.
  N.build = group => {
    const coords = words(data.xyz, Int16Array);
    const faces = words(data.faces, Uint16Array);
    delete data.xyz;
    delete data.faces;
    const count = faces.length / 4;
    const xyz = new Float32Array(count*9);
    tags = new Uint16Array(count);
    colours = new Float32Array(xyz.length);
    for (let i=0;i<count;i++) {
      tags[i] = faces[i*4+3];
      for (let v=0;v<3;v++) {
        const p = faces[i*4+v]*3;
        for (let c=0;c<3;c++) xyz[i*9+v*3+c] = coords[p+c]/data.scale;
      }
    }
    const material = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
    function part(name,from,to) {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position',new T.BufferAttribute(xyz.subarray(from*9,to*9),3));
      geometry.setAttribute('color',new T.BufferAttribute(colours.subarray(from*9,to*9),3));
      const mesh = new T.Mesh(geometry,material);
      mesh.name = name;
      return mesh;
    }
    ship = new T.Group();
    ship.name = 'Nightjar / float';
    coat = part('Nightjar / hull & sails',0,count-data.counts.vane);
    vane = part('Nightjar / pennant',count-data.counts.vane,count);
    vane.position.fromArray(data.pivot);
    ship.add(coat,vane);
    mooring = new T.Group();
    mooring.name = 'Nightjar / mooring';
    mooring.scale.setScalar(.77);
    mooring.visible = false;
    mooring.add(ship);
    group.add(mooring);
    N.sync(H.profile());
    bind();
  };

  function tint(start, length, hue=null, asleep=false) {
    for (let i=start;i<start+length;i++) {
      const material = data.colors[tags[i]&255];
      const shade = (tags[i]>>8)/128;
      for (let c=0;c<3;c++) {
        let component = material[c]*(shade+material[3]);
        if (hue) component = hue[c]*(shade+.61);
        if (asleep && material[3]>1) component = [.023,.044,.087][c]*shade;
        colours[i*9+c] = colours[i*9+c+3] = colours[i*9+c+6] = component;
      }
    }
  }
  N.sync = profile => {
    if (!ship) return;
    const lit = H.towns.slice(1).map(t=>!!H.complete(t));
    const signature = [profile?.top,profile?.second,...lit].join(':');
    if (signature === lastSignature) return;
    const swatch = id => id ? CH.col(CH.realmById(id).ui).toArray() : null;
    const sizes = data.counts;
    if (lastSignature===undefined) tint(0,sizes.shell);
    tint(sizes.shell,sizes.aura,swatch(profile?.top));
    let cursor = sizes.shell+sizes.aura;
    for (let i=0;i<3;i++) {
      const size = sizes['light'+i];
      tint(cursor,size,null,!lit[i]);
      cursor += size;
    }
    tint(cursor,sizes.vane,swatch(profile?.second));
    coat.geometry.attributes.color.needsUpdate = true;
    vane.geometry.attributes.color.needsUpdate = true;
    lastSignature = signature;
  };
  function pose(t) {
    const frame = (t%duration)*24;
    const a = Math.floor(frame);
    const value = i => CH.U.lerp(data.frames[a][i],data.frames[a+1][i],frame-a);
    ship.position.y = value(0);
    ship.rotation.set(value(1),0,value(2),'XZY');
    vane.rotation.set(0,value(3),value(4),'XZY');
  }
  N.dock = (pos,t) => {
    let town;
    let best = 38*38;
    for (const port of H.towns) {
      const d = (pos.x-port.x)**2+(pos.z-port.z)**2;
      if (d<best) {
        best = d;
        town = port;
      }
    }
    mooring.visible = !!town;
    if (!town) return;
    // Parallel to the quay, outside the walking mesh and the bridge's sloped bank.
    const point = H.point(town,-7.68,-12.02);
    mooring.position.set(point.x,CH.WORLD.sea,point.z);
    mooring.rotation.y = town.yaw;
    pose(t);
  };

  // The same WebGL context and post-processing as the world. Only this short
  // water passage is drawn during a crossing, never the hidden island as well.
  function makeView() {
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(32,1,.1,310);
    lakeUniforms = {uTime:{value:0},uAspect:{value:1},uLight:{value:new T.Color()}};
    const sky = new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      depthTest:false,depthWrite:false,uniforms:lakeUniforms,
      vertexShader:`varying vec2 st;
        void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader:`varying vec2 st; uniform float uTime,uAspect; uniform vec3 uLight;
        float rand(vec2 a){return fract(sin(dot(a,vec2(12.781,78.23)))*32349.55);}
        float wave(float v){return abs(fract(v)-.5);}
        void main(){
          float y=st.y; float x=(st.x-.5)*uAspect;
          vec3 navy=vec3(.005,.012,.045);
          vec3 horizon=mix(vec3(.21,.08,.143),uLight,.135);
          vec3 col=mix(horizon,vec3(.02,.04,.118),smoothstep(.54,.79,y));
          col=mix(col,navy,smoothstep(.72,1.,y));
          vec2 stars=vec2(x+.002*uTime,y)*23.;
          float seed=rand(floor(stars));
          vec2 d=fract(stars)-vec2(.2+.6*seed,.5+.28*sin(76.*seed));
          float spark=(1.-smoothstep(.002,.042,length(d)))*step(.73,seed);
          col+=spark*vec3(.85,.93,1.)*(.7+.29*sin(uTime+53.*seed));
          for(int i=0;i<3;i++){
            float k=float(i); float u=x+.023*(1.+k)*uTime+k*.88;
            float h=.641-.045*k+.038*sin(7.3*u)+.061*wave(5.2*u)+.048*wave(10.4*u);
            vec3 shade=mix(vec3(.072,.046,.122),vec3(.008,.022,.072),k*.5);
            col=mix(col,shade,1.-smoothstep(h,h+.0017,y));
          }
          gl_FragColor=vec4(col,1.);
        }`
    }));
    sky.frustumCulled=false;
    sky.renderOrder=-10;
    scene.add(sky);
    reflection = new T.Group();
    const reflected = coat.clone();
    reflected.name = 'Nightjar / reflection';
    reflected.material = new T.ShaderMaterial({
      side:T.DoubleSide,vertexColors:true,uniforms:lakeUniforms,
      vertexShader:`varying vec3 dye; uniform float uTime;
        void main(){
          vec3 p=position;
          p.x+=.074*sin(27.*p.y+3.*uTime);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          dye=color;
        }`,
      fragmentShader:`varying vec3 dye;
        void main(){gl_FragColor=vec4(dye*.38,1.);}`
    });
    reflection.scale.y=-1;
    reflection.add(reflected);
    scene.add(reflection);
    const water = new T.Mesh(new T.PlaneGeometry(420,420),new T.ShaderMaterial({
      uniforms:lakeUniforms,transparent:true,depthWrite:false,
      vertexShader:`varying vec3 w;
        void main(){w=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader:`varying vec3 w; uniform float uTime; uniform vec3 uLight;
        void main(){
          vec2 p=w.xz;
          float u=p.x+2.18*uTime;
          float z=p.y+.18*sin(.73*u);
          float f=sin(17.*z+1.32*u)+sin(4.17*u-32.1*z)+.7*cos(7.*z+uTime);
          float glint=smoothstep(2.07,2.68,f)*(1.-smoothstep(7.,32.,length(p)));
          float deep=smoothstep(5.,78.,length(p));
          vec3 base=mix(vec3(.008,.04,.083),vec3(.046,.049,.119),deep);
          base+=.004*f+glint*mix(vec3(.048,.152,.197),uLight,.24);
          float stripe=exp(-1.5*abs(p.x-2.91-.18*f));
          base+=.26*stripe*(.13+glint)*uLight;
          float wake=abs(abs(p.y)-1.162+.226*p.x+.044*f);
          float edge=(1.-smoothstep(.0,.16,wake))*(1.-smoothstep(2.9,9.,abs(p.x)));
          base+=vec3(.12,.449,.447)*edge*(.45+.19*f);
          gl_FragColor=vec4(base,.798+.162*deep+.032*f);
        }`
    }));
    water.rotation.x=-Math.PI/2;
    scene.add(water);
    // Tiny lanterns throw two matching lines of light across the passing water.
    const random = CH.U.rng(1729);
    const lights = new T.InstancedMesh(new T.OctahedronGeometry(1),
      new T.MeshBasicMaterial({color:new T.Color(2.66,1.03,.235)}),120);
    const matrix = new T.Matrix4();
    for (let i=0;i<60;i++) {
      const x = random()*62-22;
      const z = -5-random()*18;
      const h = .095+.12*random();
      lights.setMatrixAt(2*i,matrix.makeScale(.082,h,.082).setPosition(x,.26,z));
      lights.setMatrixAt(2*i+1,matrix.makeScale(.047,.49,.049).setPosition(x,-.53,z));
    }
    lights.frustumCulled=false;
    scene.add(lights);
    view={scene,camera,lights};
  }

  function depart(town,done) {
    if (trip) return;
    if (!view) makeView();
    N.sync(H.profile());
    const reduced = !!CH.Save.settings.reduceMotion;
    const preview = !town;
    trip = {done,reduced,preview,angle:.31,elapsed:0};
    CH.Game.state = 'sailing';
    CH.Player.enabled = false;
    const panel = $('s-nightjar');
    panel.dataset.mode=preview?'preview':'sail';
    const tint = town?.accent || '#ffda90';
    panel.style.setProperty('--port',tint);
    lakeUniforms.uLight.value.set(tint);
    $('nj-route').textContent=preview?tr('The lantern skiff','Perahu lentera'):tr('Sailing to','Berlayar ke');
    $('nj-name').textContent=preview?'Nightjar':town.name;
    $('nj-end').textContent=preview?tr('Back','Kembali'):tr('Skip','Lewati');
    $('nj-instruction').textContent=tr('Drag to turn','Geser untuk memutar');
    $('nj-lights').textContent=tr('Lights aboard','Lentera menyala')+'   '+H.total()+' / 3';
    CH.UI.show('s-nightjar');
    view.scene.add(ship);
    N.view=view;
    N.update(0);
  }
  N.preview = () => {
    if (CH.Game.state!=='atlas') return;
    depart(null,()=>{
      CH.Game.state='atlas';
      CH.R.render();
      CH.UI.show('s-atlas',{noFocus:true});
      $('nj-preview')?.focus({preventScroll:true});
    });
  };
  N.sail = (town,done) => {
    const arrive = () => H.land(town,done);
    if (CH.Save.settings.reduceMotion) return arrive();
    depart(town,arrive);
  };
  N.finish = () => {
    if (!trip) return;
    const complete = trip.done;
    trip=drag=null;
    N.view=undefined;
    mooring.add(ship);
    complete();
  };
  N.update = dt => {
    if (!trip) return false;
    const camera = view.camera;
    if (!trip.reduced) trip.elapsed+=dt;
    const t=trip.elapsed;
    if (!trip.preview && t>=duration) {
      N.finish();
      return false;
    }
    const aspect = CH.R.camera.aspect;
    if (camera.aspect!==aspect) {
      camera.aspect=aspect;
      camera.updateProjectionMatrix();
    }
    const span=Math.max(11.82,13.24/aspect);
    const distance=span/(2*Math.tan(camera.fov*Math.PI/360));
    const angle=trip.preview?trip.angle:.58-.42*CH.U.smooth(t/duration);
    camera.position.set(.28+distance*Math.sin(angle),3.47+.073*distance,distance*Math.cos(angle));
    camera.lookAt(.28,3.47,0);
    lakeUniforms.uTime.value=t;
    lakeUniforms.uAspect.value=aspect;
    view.lights.position.x=trip.preview?0:-2.2*t;
    pose(t);
    const mirror=reflection.children[0];
    mirror.position.copy(ship.position);
    mirror.quaternion.copy(ship.quaternion);
    if (!trip.preview) $('nj-progress').style.transform='scaleX('+t/duration+')';
    return true;
  };
  function bind() {
    const panel=$('s-nightjar');
    $('nj-end').onclick=N.finish;
    panel.onpointerdown=e=>{
      if (!trip?.preview || e.target.closest('button')) return;
      drag={x:e.clientX,id:e.pointerId,angle:trip.angle};
      panel.setPointerCapture(e.pointerId);
    };
    panel.onpointermove=e=>{
      if (drag?.id===e.pointerId) trip.angle=drag.angle+(e.clientX-drag.x)*.012;
    };
    panel.onlostpointercapture=()=>{drag=null;};
    document.addEventListener('keydown',e=>{
      if (!trip?.preview || (e.code!=='ArrowLeft' && e.code!=='ArrowRight')) return;
      trip.angle+=e.code==='ArrowLeft'?-.21:.21;
      e.preventDefault();
    },true);
    // Losing focus cannot leave the player moving on arrival.
    window.addEventListener('blur',()=>{
      if (!trip || trip.preview) return;
      N.finish();
      if (CH.Game.state==='explore') CH.Game.pause();
    });
  }
})();
