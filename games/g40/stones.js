// An orthographic view of eight floating pieces of moonstone. Local axes are
// right, towards the viewer and up. One unit is the radius of the shoulder.
(() => {
  'use strict';
  const tau = 2*Math.PI;
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const profile = [
    [0,.526],[.16,.522],[.32,.511],[.49,.49],[.63,.458],[.74,.423],
    [.82,.385],[.89,.341],[.94,.291],[.975,.231],[.994,.171],
    [1,.11],[.994,.038],[.979,-.019],[.938,-.101],[.852,-.17],
    [.67,-.222],[.45,-.25],[0,-.271]
  ];

  const skew=id=>id%2 ? .068 : -.068;
  const radiusAt=(id,a)=>1+.033*Math.cos(3*a+id*2.34)+.018*Math.sin(4*a+id*.92);
  const ridgeAt=(id,a)=>.012*Math.cos(2*a+id*1.7);

  // Each stone has a different, slightly asymmetric cross section. Differentiate
  // the actual surface in the two tangent directions for continuous normals.
  function mesh(id, vertices, indices) {
    const steps=80, base=vertices.length/6;
    const point=(i,j)=>{
      const [r,h]=profile[i], a=j*tau/steps;
      const k=r*radiusAt(id,a);
      const x=k*Math.cos(a), y=k*Math.sin(a);
      return [x,y+x*skew(id),h+r*ridgeAt(id,a)];
    };
    for(let i=0;i<profile.length;i++) {
      for(let j=0;j<steps;j++) {
        const p=point(i,j), a=point(Math.max(0,i-1),j), b=point(Math.min(profile.length-1,i+1),j);
        const c=point(i,j-1),d=point(i,j+1);
        const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
        const u=d[0]-c[0],v=d[1]-c[1],w=d[2]-c[2];
        const nx=dy*w-dz*v, ny=dz*u-dx*w, nz=dx*v-dy*u;
        const len=Math.hypot(nx,ny,nz);
        if(len) vertices.push(...p,nx/len,ny/len,nz/len);
        else vertices.push(...p,0,0,i===0 ? 1 : -1);
        if(i) {
          const k=base+steps*i, next=k+(j+1)%steps;
          indices.push(k+j-steps,k+j,next, k+j-steps,next,next-steps);
        }
      }
    }
  }

  const vertexSource = `
    attribute vec3 pos, normal;
    uniform vec3 bead;
    varying vec3 delta;
    uniform vec4 rect, spin;
    uniform float sink;
    varying vec3 local, world, n;
    vec3 lean(vec3 p) {
      p.xz = mat2(spin.x,-spin.y,spin.y,spin.x) * p.xz;
      p.yz = mat2(spin.z,-spin.w,spin.w,spin.z) * p.yz;
      return p;
    }
    void main() {
      local = pos;
      world = lean(pos) - vec3(0.,0.,sink);
      n = lean(normal);
      delta = lean(pos-bead);
      // Compression below the water surface brings the foot closer to the eye.
      float z = world.z - .52*min(0.,world.z);
      vec2 uv = vec2(world.x,(world.y*.56 - z + .148)/.64);
      gl_Position = vec4(rect.xy + rect.zw*uv, -.52*(world.y+.56*world.z), 1.);
    }`;

  const fragmentSource = `
    precision highp float;
    varying vec3 local, world, n;
    uniform sampler2D sky, lakebed;
    varying vec3 delta;
    uniform vec3 tint;
    uniform vec4 hit;
    uniform float index, swell;
    float sq(float x){return x*x;}
    float beam(float x,float w){return 1./(1.+sq(x/w));}
    // The fragment behind a bead and the front of the bead lie on the same
    // view ray. Intersect that ray with a sphere seated in the actual crown.
    vec3 dew(vec3 base,vec3 delta,vec3 V,float radius) {
      vec3 d=delta/radius;
      float t=dot(d,V);
      vec3 side=d-V*t;
      float r=dot(side,side);
      float shade=beam(length(d.xy-vec2(.22,.36)),.74);
      base*=1.-.47*shade;
      if(r>=1.) return base;
      float front=sqrt(1.-r);
      if(t>=front) return base;
      vec3 m=side+front*V;
      vec3 light=reflect(-V,m);
      vec2 point=vec2(m.x,m.z*.87-m.y*.49);
      float highlight=beam(length(point-vec2(-.32,.43)),.16);
      float focus=beam(length(point-vec2(.31,-.60)),.35);
      vec3 albedo=mix(base*vec3(.64,.78,.91),vec3(.81,.97,1.),.24);
      vec3 image=texture2D(sky,clamp(vec2(.51+.43*light.x,.76-.68*light.z),.01,.99)).rgb;
      vec3 bead=mix(albedo,image,.29+.29*max(0.,point.y));
      bead+=vec3(.69,.90,.98)*(.47*pow(1.-front,1.3)+.77*focus);
      bead+=vec3(1.,1.,.93)*(.98*highlight+.34*beam(point.y-.62,.07));
      return mix(base,bead,1.-smoothstep(.77,1.,r));
    }
    void main(){
      vec3 N=normalize(n), V=normalize(vec3(0.,1.,.56));
      float facing=clamp(dot(N,V),0.,1.);
      vec3 R=reflect(-V,N);
      vec3 ray=refract(-V,N,.68);
      float radius=length(local.xy);
      float depth=clamp((local.z+.19)/max(.16,-ray.z),0.,1.12);
      vec2 through=local.xy + ray.xy*depth;
      // The submerged floor is seen through the dome. A second, displaced
      // layer of colour follows the inside wall instead of the lake floor.
      vec3 floorLight=texture2D(lakebed,through*.32+.45+vec2(index*.37,index*.13)).rgb;
      vec3 grain=texture2D(lakebed,local.xy*.47+vec2(index*.13,index*.31)).rgb;
      float veil=smoothstep(.2,.97,radius);
      float crown=smoothstep(.13,.45,local.z);
      vec3 pigment=mix(tint*tint,tint,.22);
      vec3 col=pigment*(.43+.47*crown+.05*N.z);
      col*=.78+.34*floorLight.r+.19*grain.r;
      col+=vec3(.95,1.,1.)*(.165*crown+.18*floorLight.g+.23*grain.g)*(.57+.43*veil);
      col+=vec3(1.,.79,.46)*floorLight.b*.8*veil;
      // A focused crescent of transmitted moonlight inside the front wall.
      float arc=local.z-.18+.075*R.x-.035*sin(local.x*7.+index);
      float rim=smoothstep(.80,1.,radius);
      float focus=beam(arc,.044)*(.41+.7*max(R.x,0.));
      col+=rim*(.45*focus+.17*grain.g)*mix(tint,vec3(1.),.37);
      col*=1.-.41*beam(local.z-.056,.066);
      col+=tint*(.09*beam(local.z-.32,.023)+.34*beam(arc,.009))*veil;
      // The environment comes directly from the painted horizon. Map the
      // reflected view ray to the distant peaks, moon and soft sky.
      vec2 env=vec2(.51+1.28*N.x+.22*R.x+(index-3.5)*.033,.84+1.73*N.y);
      vec3 skyLight=texture2D(sky,clamp(env,.001,.999)).rgb;
      float visible=(1.-smoothstep(.02,.53,N.y))*smoothstep(.15,.39,local.z);
      float fresnel=pow(1.-facing,3.);
      float mountain=(1.-smoothstep(.78,1.02,env.y))*smoothstep(-.22,.24,env.y);
      float sun=beam(length((env-vec2(.61,.60))*vec2(1.,.63)),.099);
      vec3 haze=mix(col,skyLight*1.24+.07*col,.62+.16*sun);
      col=mix(col,haze,mountain*visible);
      col+=vec3(.43,.64,.84)*fresnel*.3;
      col+=vec3(.94,1.,1.)*(.49*beam(facing-.086,.041));
      col+=vec3(1.,.81,.43)*sun*visible*.26;
      // A narrow highlight from the sky opening and softer fill on the far lip.
      float windowLight=beam(R.z-.735,.029)*beam(R.x+.48,.115);
      float strip=beam(R.x-.64,.033)*beam(R.z-.59,.16);
      col+=vec3(.87,.98,1.)*(.84*windowLight+.61*strip);
      col+=vec3(.79,.97,1.)*beam(local.z-.36,.01)*veil*.20;
      // The two slits of open sky follow the shoulder normals as the key rocks.
      float gleam=beam(N.x+.415,.126)*beam(N.y+.16-N.x*.18,.024);
      float sharp=beam(N.x+.313,.108)*beam(N.y+.124-N.x*.16,.012);
      float pin=beam(length(N.xy-vec2(.42,.365)),.023);
      col+=vec3(.89,.97,1.)*(1.15*gleam+.72*sharp+.75*pin);
      float ridge=beam(facing-.175,.039)*beam(N.x+.43,.24);
      col+=vec3(.91,1.,1.)*.78*ridge;
      col+=vec3(.93,1.,1.)*.57*beam(N.z-.62,.025)*smoothstep(-.16,.52,N.x)*veil;
      // Contact light travels through the body and into the caustic.
      vec3 light=mix(vec3(.26,1.,.94),vec3(1.,.71,.22),hit.w);
      col+=light*hit.z*(.14+.42*rim+.25*beam(length(local.xy-hit.xy),.49));
      // Intersect the tilted body with a water surface independent of its angle.
      float water=world.z-.065-.009*sin(world.x*11.+index)-swell*(.5+.5*cos(8.*world.x));
      float wet=1.-smoothstep(-.032,.012,water);
      col=mix(col,col*vec3(.37,.67,.78)+vec3(.03,.08,.14),wet);
      col+=vec3(.75,.98,1.)*(beam(water-.003,.012)*(.91+.31*R.x)+.22*beam(water+.047,.009));
      float alpha=.42+.58*smoothstep(-.16,-.034,water);
      vec3 hot=max(vec3(0.),col-.834);
      col=min(col,vec3(.834))+hot/(1.+hot*3.62);
      if(abs(delta.x)<.31 && abs(delta.y)<.32) {
        col=dew(col,delta,V,.089);
        if(mod(index,2.)>.5 || mod(index,3.)<.5) {
          col=dew(col,delta-vec3(.116,.068,-.028),V,.04);
        }
      }
      gl_FragColor=vec4(col,alpha);
    }`;

  // Red is layered mineral grain, green is a fine chalk vein, blue is mica.
  function mineral() {
    const canvas=document.createElement('canvas');
    const size=canvas.width=canvas.height=256;
    const c=canvas.getContext('2d');
    let seed=731;
    function random() {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    }
    c.fillStyle='#600000'; c.fillRect(0,0,size,size);
    for(let i=0;i<270;i++){
      const r=random()*30+1;
      c.fillStyle=i%2?'#ff000023':'#09000030';
      c.beginPath();c.ellipse(random()*size,random()*size,r*1.64,r*.56,-.45,0,tau);c.fill();
    }
    c.globalCompositeOperation='lighter';
    for(let i=0;i<26;i++) {
      const start=random()*343, phase=random()*tau;
      c.beginPath();
      for(let x=-4;x<=260;x+=2) {
        const y=start-x*.36+13*Math.cos(x*.042+phase)+4*Math.sin(x*.106+phase)+random()*1.35;
        c.lineTo(x,y);
      }
      c.lineWidth=4+random()*6; c.strokeStyle='#15190055'; c.stroke();
      c.lineWidth=1+random(); c.strokeStyle='#11760075'; c.stroke();
    }
    for(let i=0;i<315;i++){
      c.beginPath(); c.arc(random()*size,random()*size,.34+random()**4*1.6,0,tau);
      c.fillStyle=i%4 ? '#00560892' : '#158cf5dc'; c.fill();
    }
    return canvas;
  }

  class StoneRenderer {
    constructor(canvas) {
      this.canvas=canvas;
      const gl=this.gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
      if(!gl) throw new Error('No WebGL');
      const program=this.program=gl.createProgram();
      for(const [type,source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]) {
        const shader=gl.createShader(type);
        gl.shaderSource(shader,source);
        gl.compileShader(shader);
        gl.attachShader(program,shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      const vertices=[],indices=[];
      this.keys=RainPiano.notes.map(({color},id)=>{
        const at=indices.length;
        mesh(id,vertices,indices);
        const tint=color.match(/\w\w/g).map(s=>parseInt(s,16)/255);
        return {at:at*2,count:indices.length-at,tint};
      });
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
      for(const [name,offset] of [['pos',0],['normal',12]]) {
        const a=gl.getAttribLocation(program,name);
        gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,offset);
      }
      gl.enable(gl.DEPTH_TEST);
      this.u={};
      for(const name of ['rect','spin','sink','tint','hit','index','swell','sky','lakebed','bead']) {
        this.u[name]=gl.getUniformLocation(program,name);
      }
      gl.uniform1i(this.u.sky,0);gl.uniform1i(this.u.lakebed,1);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mineral());
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    }
    resize(lake,waterline,shapes) {
      const {canvas,gl}=this;
      const r=canvas.getBoundingClientRect(), dpr=Math.min(2,devicePixelRatio||1);
      canvas.width=Math.max(1,Math.ceil(r.width*dpr));
      canvas.height=Math.max(1,Math.ceil(r.height*dpr));
      gl.viewport(0,0,canvas.width,canvas.height);
      const sky=document.createElement('canvas');
      sky.width=512; sky.height=256;
      sky.getContext('2d').drawImage(lake,0,0,lake.width,lake.height*waterline,0,0,512,256);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sky);
      shapes.forEach(({x,y,rx,ry},i)=>{
        this.keys[i].rect=[2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height,2*rx/r.width,-2*ry/r.height];
      });
    }
    draw(bodies) {
      const {gl,u}=this;
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      this.keys.forEach(({rect,tint,count,at},i)=>{
        const b=bodies[i];
        gl.uniform4fv(u.rect,rect);
        gl.uniform4f(u.spin,Math.cos(b.roll),Math.sin(b.roll),Math.cos(b.pitch),Math.sin(b.pitch));
        gl.uniform1f(u.sink,b.sink);
        gl.uniform1f(u.swell,b.swell);
        gl.uniform1f(u.index,i);
        const [x,y,z]=crown(i,.68+.055*Math.cos(i*4)+b.dropX,-.585+.052*Math.sin(i*3)+b.dropY);
        gl.uniform3f(u.bead,x,y,z);
        gl.uniform3fv(u.tint,tint);
        gl.uniform4f(u.hit,b.x,b.y,b.flash,b.gold);
        gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,at);
      });
    }
  }

  // Map a finger coordinate to a point on the sloping crown. The limit keeps
  // even a skim of the touch margin on the upper, visible surface.
  function crown(id,x,y) {
    const v=.35+.61*y,u=.77*x;
    // Invert the same shear and radial profile used to generate the mesh.
    const dy=v-u*skew(id), angle=Math.atan2(dy,u);
    const r=Math.hypot(u,dy)/radiusAt(id,angle), d=Math.min(.822,r);
    let i=1;
    while(profile[i][0]<d) i++;
    const [a,top]=profile[i-1],[b,bottom]=profile[i];
    const k=r>0 ? d/r : 1;
    return [u*k,v*k,top+(bottom-top)*(d-a)/(b-a)+d*ridgeAt(id,angle)];
  }
  function project(b,[x,y,z]) {
    const right=x*Math.cos(b.roll)+z*Math.sin(b.roll);
    const h=z*Math.cos(b.roll)-x*Math.sin(b.roll);
    const front=y*Math.cos(b.pitch)+h*Math.sin(b.pitch);
    const up=h*Math.cos(b.pitch)-y*Math.sin(b.pitch)-b.sink;
    return [right,(front*.56-up+.148)/.64];
  }
  function body(button) {
    return {
      pins:new Map(),button,label:button.querySelector('.stone-number'),
      sink:0,roll:0,pitch:0,stroke:0,spin:0,nod:0,
      dropX:0,dropY:0,vx:0,vy:0,
      x:0,y:0,swell:0,flash:0,gold:0,held:false
    };
  }
  class KeyBed {
    constructor(stage,motion) {
      this.stage=stage; this.motion=motion;
      this.bodies=stage.buttons.map(body);
      this.instrument=stage.stage.parentElement;
      this.canvas=document.createElement('canvas');
      this.canvas.className='stone-bed';
      this.canvas.setAttribute('aria-hidden','true');
      this.instrument.prepend(this.canvas);
      this.start();
      this.canvas.addEventListener('webglcontextlost',e=>{
        e.preventDefault();this.renderer=null;
        this.instrument.classList.remove('modeled');
        this.onFallback?.();
        this.resize(this.lake,this.waterline);
      });
      this.canvas.addEventListener('webglcontextrestored',()=>{
        this.start();
        this.resize(this.lake,this.waterline);
      });
    }
    start() {
      try { this.renderer=new StoneRenderer(this.canvas); }
      catch { this.renderer=null; }
      this.instrument.classList.toggle('modeled',!!this.renderer);
    }
    resize(lake,waterline) {
      this.lake=lake; this.waterline=waterline;
      this.stage.measure();
      // Keep the visual projection independent of the more generous touch
      // margin. A landscape keyboard should not turn the stones upright.
      this.shapes=this.stage.geometry.map((g,i)=>{
        const ry=this.renderer ? clamp(g.ry,g.rx*.51,g.rx*.755) : g.ry;
        this.stage.buttons[i].style.setProperty('--gap',(g.ry-ry)+'px');
        return {...g,ry,fraction:ry/g.ry};
      });
      this.renderer?.resize(lake,waterline,this.shapes);
      this.reset();
    }
    reset() {
      this.bodies=this.stage.buttons.map(body);
      this.bodies.forEach((b,i)=>this.pose(b,i));
      this.renderer?.draw(this.bodies);
      this.active=false;
    }
    press(id,held) {
      if(this.motion.matches) return;
      const b=this.bodies[id];
      if(!b.held && held) b.down=performance.now();
      if(b.held && !held) {
        if(!document.hidden && performance.now()-b.down>220) this.onLift?.(id,b);
        b.stroke-=Math.max(0,b.sink)*4;
        b.spin-=b.roll*3; b.nod-=b.pitch*3;
      }
      b.held=held; this.active=true;
    }
    contact(id,{x=0,y=0}) {
      const b=this.bodies[id];
      b.x=x; b.y=y;
      if(b.held) this.active=true;
    }
    hit(id,g) {
      if(this.motion.matches) return;
      const b=this.bodies[id];
      const strength=g.kind==='glide' ? .65 : g.kind==='rain' ? .51 : g.echo ? .68 : 1;
      b.stroke=clamp(b.stroke+strength*2.5,-2.9,2.9);
      b.spin=clamp(b.spin+strength*(g.x||0)*4.5,-5,5);
      b.nod=clamp(b.nod+strength*(g.y||0)*3,-3,3);
      b.flash=strength; b.gold=g.echo?1:0;
      this.active=true;
    }
    // Intercept the moving crest with a neighbour's near rim, once per wave.
    transmit(v,radius) {
      const g=this.shapes[v.id];
      this.shapes.forEach((key,i)=>{
        if(v.reached & 1<<i) return;
        const dx=(key.x-v.x)/g.rx,dy=(key.y-v.y)/g.ry;
        const d=Math.hypot(dx,dy);
        if(d>radius+.91) return;
        v.reached|=1<<i;
        const b=this.bodies[i];
        const a=v.power*clamp((4.8-d)*.14,0,.35)*(b.held ? .19 : 1)*(v.lift ? -1 : 1);
        b.stroke-=a*2.35; b.spin+=dx*a*1.52; b.nod+=dy*a*1.16;
        this.active=true;
      });
    }
    anchor(id,el,x,y) {
      const b=this.bodies[id], point=crown(id,x,y);
      b.pins.set(el,point);
      this.pin(id,b,el,point);
    }
    unpin(id,el) { this.bodies[id].pins.delete(el); }
    pin(id,b,el,point) {
      const [x,y]=project(b,point);
      el.style.left=(50+x*48)+'%';
      el.style.top=(50+y*46*this.shapes[id].fraction)+'%';
      if(el.classList.contains('splash')) {
        el.style.transform='rotate('+(b.roll*.83+point[0]*.18)+'rad)';
      }
    }
    pose(b,id) {
      const g=this.shapes[id];
      for(const [el,point] of b.pins) this.pin(id,b,el,point);
      if(!this.renderer) {
        b.button.style.setProperty('--lean',b.roll+'rad');
        b.button.style.setProperty('--sink',g.ry*b.sink+'px');
        b.label.style.transform='';
        return;
      }
      const [x,y]=project(b,[0,.464,.495]);
      b.label.style.transform='translate('+(g.rx*x)+'px,'+(g.ry*y)+'px) rotate('+b.roll*.81+'rad)';
    }
    step(now) {
      const dt=clamp((now-(this.prev||now-16))*.001,0,.04);
      this.prev=now;
      if(!this.active || this.motion.matches) return;
      // Substeps keep the same buoyant return on both 30 and 120 Hz devices.
      const steps=Math.max(1,Math.ceil(dt*150)),h=dt/steps;
      this.active=false;
      this.bodies.forEach((b,i)=>{
        const load=b.held ? 1 : 0;
        const z=.087*load,rx=b.x*.174*load,ry=b.y*.115*load;
        if(!b.flash && b.sink===z && b.roll===rx && b.pitch===ry && !b.spin && !b.nod && !b.stroke) return;
        for(let k=0;k<steps;k++) {
          b.stroke+=h*(460*(z-b.sink)-19*b.stroke);
          b.spin+=h*(360*(rx-b.roll)-17*b.spin);
          b.nod+=h*(392*(ry-b.pitch)-18*b.nod);
          b.sink=clamp(b.sink+h*b.stroke,-.048,.156);
          b.roll=clamp(b.roll+h*b.spin,-.225,.225);
          b.pitch=clamp(b.pitch+h*b.nod,-.14,.14);
          // A small bead creeps downhill after the surface has begun to
          // tip. Surface tension pulls it back to the same wet spot.
          b.vx+=h*(235*(b.roll*.42-b.dropX)-17*b.vx);
          b.vy+=h*(235*(b.pitch*.54-b.dropY)-17*b.vy);
          b.dropX+=h*b.vx; b.dropY+=h*b.vy;
        }
        b.swell=clamp(b.stroke*.029,-.028,.048);
        b.flash=Math.max(0,b.flash*(1-dt*5.8)-dt*.08);
        if(Math.abs(b.sink-z)+Math.abs(b.roll-rx)+Math.abs(b.pitch-ry)<.0016 &&
           Math.abs(b.spin)+Math.abs(b.nod)+Math.abs(b.stroke)<.035 && b.flash===0) {
          b.sink=z; b.roll=rx; b.pitch=ry; b.swell=b.stroke=b.spin=b.nod=0;
          b.dropX=rx*.42; b.dropY=ry*.54; b.vx=b.vy=0;
        } else this.active=true;
        this.pose(b,i);
      });
      this.renderer?.draw(this.bodies);
    }
  }
  RainPiano.KeyBed=KeyBed;
})();
