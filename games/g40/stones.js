// An orthographic view of eight floating pieces of moonstone. Local axes are
// right, towards the viewer and up. One unit is the radius of the shoulder.
(() => {
  'use strict';
  const tau = 2*Math.PI;
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const profile = [
    [0,.526],[.08,.525],[.16,.522],[.24,.5175],[.32,.511],[.4,.502],
    [.49,.49],[.56,.476],[.63,.458],[.685,.442],[.74,.423],[.78,.406],
    [.82,.385],[.855,.364],[.89,.341],[.94,.291],[.975,.231],[.994,.171],
    [1,.11],[.994,.038],[.979,-.019],[.938,-.101],[.852,-.17],
    [.67,-.222],[.45,-.25],[0,-.271]
  ];

  const skew=id=>id%2 ? .068 : -.068;
  const radiusAt=(id,a)=>1+.033*Math.cos(3*a+id*2.34)+.018*Math.sin(4*a+id*.92);
  const ridgeAt=(id,a)=>.012*Math.cos(2*a+id*1.7);

  // Each stone has a different, slightly asymmetric cross section. Differentiate
  // the actual surface in the two tangent directions for continuous normals.
  function mesh(id, vertices, indices) {
    const steps=sections, base=vertices.length/6;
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

  const sections=80;
  const lips=[-.009,0,.019,.05,.09,.14,.208,.266,.33,.428];
  // The water mesh uses the very same meridians as the stone. Negative
  // tag values below -1 distinguish its rings from the solid's normals.
  function lipMesh(id,vertices,indices) {
    const begin=vertices.length/6, spokes=[];
    for(let i=0;i<lips.length;i++) {
      for(let j=0;j<sections;j++) {
        const a=tau*j/sections, x=Math.cos(a), y=Math.sin(a);
        const r=radiusAt(id,a), xx=r*x, yy=r*y+skew(id)*xx;
        if(i===0) spokes.push({xx,yy,ridge:ridgeAt(id,a),x,y});
        vertices.push(x,y,lips[i],0,0,-2);
        if(i) {
          const k=begin+i*sections, next=k+(j+1)%sections;
          indices.push(k+j-sections,k+j,next,k+j-sections,next,next-sections);
        }
      }
    }
    return spokes;
  }

  // Solve P.z = surface height on each rotated profile segment. The inner
  // vertices of the capillary skirt sit on that intersection, even on the
  // high and low sides of a tipped shoulder.
  function contactLine(key,b,g,surface,store) {
    const ca=Math.cos(b.roll),sa=Math.sin(b.roll),cb=Math.cos(b.pitch),sb=Math.sin(b.pitch);
    const zScale=ca*cb;
    for(let j=0;j<sections;j++) {
      const {xx,yy,ridge,x,y}=key.spokes[j];
      const grad=zScale*ridge-sa*cb*xx-sb*yy;
      const wave=surface.height(g.x+xx*g.rx,g.y+(.16+yy*.89)*g.ry);
      const displaced=clamp(wave*.018,-.054,.068)+b.swell*(.8+.34*(x*b.x+y*b.y));
      const h=.079+.16*ridge+.028*(b.roll*x+b.pitch*y)+displaced;
      let i=1;
      while(i<profile.length-1 && profile[i][1]*zScale+profile[i][0]*grad-b.sink>h) i++;
      const [r0,z0]=profile[i-1], [r1,z1]=profile[i];
      const f=clamp((h+b.sink-z0*zScale-r0*grad)/((z1-z0)*zScale+(r1-r0)*grad),0,1);
      const radius=r0+f*(r1-r0), z=z0+f*(z1-z0)+radius*ridge;
      const k=key.start+j*4;
      store[k]=xx*radius*ca+z*sa;
      store[k+1]=yy*radius*cb+(z*ca-xx*radius*sa)*sb;
      store[k+2]=h;
      store[k+3]=displaced;
    }
    const row=store.subarray(key.start,key.start+sections*4);
    for(let k=1;k<profile.length+lips.length;k++) store.set(row,key.start+k*row.length);
  }

  const vertexSource = `
    attribute vec3 pos, normal;
    attribute vec4 shore;
    varying vec2 wetEdge;

    uniform vec4 rect, spin;
    uniform float sink;
    uniform vec3 contact;
    varying vec3 local, world, n;
    vec3 lean(vec3 p) {
      p.xz = mat2(spin.x,-spin.y,spin.y,spin.x) * p.xz;
      p.yz = mat2(spin.z,-spin.w,spin.w,spin.z) * p.yz;
      return p;
    }
    void main() {
      wetEdge=shore.zw;
      if(normal.z < -1.5) {
        float s=pos.z;
        local=vec3(pos.xy,s-3.);
        float base=shore.w*(1.-smoothstep(.0,.32,s));
        world=vec3(shore.xy+pos.xy*s,mix(base,shore.z,exp(-max(0.,s)*18.)));
        n=vec3(0.,0.,1.);
      } else {
        local=pos;
        vec3 slope=normal;
        // A compact indentation drives material into a raised shoulder.
        // Differentiate the displacement for the reflected and refracted rays.
        if(pos.z>.29 && abs(contact.z)>.00001) {
          vec2 d=pos.xy-contact.xy;
          float q=min(1.,dot(d,d)*4.2);
          float v=1.-q, press=contact.z*smoothstep(.29,.46,pos.z);
          local.z-=press*v*v*v*(1.-3.*q);
          vec2 gradient=8.4*press*d*(6.-12.*q)*v*v;
          slope=normalize(normal-vec3(gradient*normal.z,0.));
        }
        world=lean(local)-vec3(0.,0.,sink);
        n=lean(slope);
      }
      // Compression below the water surface brings the foot closer to the eye.
      float z = world.z - .52*min(0.,world.z);
      vec2 uv = vec2(world.x,(world.y*.56 - z + .148)/.64);
      gl_Position = vec4(rect.xy + rect.zw*uv, -.52*(world.y+.56*world.z), 1.);
    }`;

  const fragmentSource = `
    precision highp float;
    varying vec3 local, world, n;
    uniform sampler2D sky, lakebed;
    varying vec2 wetEdge;
    uniform vec4 drops[3];
    uniform vec2 flow[3];
    uniform vec3 tint;
    uniform vec4 hit;
    uniform float index;
    float sq(float x){return x*x;}
    float beam(float x,float w){return 1./(1.+sq(x/w));}
    // The fragment behind a bead and the front of the bead lie on the same
    // view ray. Intersect that ray with a sphere seated in the actual crown.
    vec3 dew(vec3 base,vec3 delta,vec3 V,float radius,vec2 speed) {
      vec3 d=delta/radius;
      float t=dot(d,V);
      vec3 side=d-V*t;
      // Stretch downstream, keeping the apparent area constant. The crescent
      // against the glass darkens where the edge bends back to meet the stone.
      float stretch=1.+min(.32,length(speed));
      vec3 tangent=vec3(speed.x,.49*speed.y,-.87*speed.y)/max(.001,length(speed));
      side=side*stretch+tangent*dot(side,tangent)*(1./stretch-stretch);
      float r=dot(side,side);
      float shade=beam(length(d.xy-vec2(.14,.32)),.77)*max(0.,1.-smoothstep(1.,2.4,r));
      base*=1.-.32*shade-.21*beam(r-1.,.115);
      if(r>=1.) return base;
      float front=sqrt(1.-r);
      if(t>=front) return base;
      vec3 m=side+front*V;
      vec3 light=reflect(-V,m);
      vec2 point=vec2(m.x,m.z*.87-m.y*.49);
      float highlight=beam(length(point-vec2(-.32,.43)),.16);
      float focus=beam(length(point-vec2(.31,-.60)),.26);
      vec3 albedo=mix(base*vec3(.64,.78,.91),vec3(.81,.97,1.),.12);
      vec3 image=texture2D(sky,clamp(vec2(.51+.43*light.x,.76-.68*light.z),.01,.99)).rgb;
      vec2 inverted=vec2(.61-.71*point.x,.72+1.05*point.y);
      vec3 back=texture2D(sky,clamp(inverted,.01,.99)).rgb;
      float rim=pow(1.-front,1.6);
      vec3 bead=mix(albedo*.73,back,.69-.36*rim);
      bead=mix(bead,image,.09+.49*rim+.21*max(0.,point.y));
      bead*=.86+.31*smoothstep(-.4,.45,point.y);
      bead*=1.-.26*beam(point.y-.15+.42*sq(point.x),.11);
      bead+=vec3(.27,.55,.58)*beam(point.y+.55-.56*sq(point.x),.093);
      bead+=vec3(.69,.90,.98)*(.61*rim+.65*focus);
      bead+=vec3(1.,1.,.93)*(1.12*highlight+.33*beam(point.y-.62,.044)+.57*beam(length(point-vec2(-.11,.58)),.078));
      return mix(base,bead,1.-smoothstep(.77,1.,r));
    }
    // The steep inner lip reflects the stone; the flatter toe sees the sky.
    vec4 meniscus(vec3 V) {
      float s=max(0.,local.z+3.);
      float fall=exp(-s*18.);
      float lean=wetEdge.y*6.;
      vec3 m=normalize(vec3(local.xy*(1.48+lean)*fall,1.));
      vec3 ray=reflect(-V,m);
      vec3 skyLight=texture2D(sky,clamp(vec2(.54+.57*ray.x,.84-.74*ray.z),.0,1.)).rgb;
      float ripple=sin(6.1*local.x+1.5*local.y+index+lean*2.);
      float focus=beam(s-.036-.008*ray.x-.011*ripple-.021*lean,.0095);
      float streak=beam(ray.z+.07,.12)+.78*beam(ray.x+.43,.078);
      float front=smoothstep(-.55,.32,local.y);
      vec3 water=mix(vec3(.012,.093,.142),tint*.71,fall*.67+.16);
      water=mix(water,skyLight*.68,.1+.18*front);
      water+=vec3(.57,.83,.95)*focus*(.42+.37*ripple+.81*streak);
      water+=vec3(.54,.84,.95)*beam(s-.008,.004)*(.42+.20*local.x);
      vec3 glint=mix(tint,vec3(1.,.64,.25),hit.w);
      water+=tint*beam(s-.107-.012*ripple,.019)*.24;
      water+=glint*hit.z*(.56*focus+.39*beam(s-.107-.012*ripple,.027));
      water+=vec3(.37,.71,.78)*beam(s-.173-.014*ripple,.006)*(.52-.45*ripple);
      float alpha=(1.-smoothstep(.068,.254,s))*(.55+.36*fall+.19*streak+.17*focus);
      // The outer, nearly horizontal surface catches the projected bundle
      // leaving the front wall. A passing wave changes both width and focus.
      float pool=smoothstep(.065,.192,s)*(1.-smoothstep(.206,.42,s))*front;
      vec2 lake=vec2(world.x,world.y*1.82-lean*.36);
      float rays=texture2D(lakebed,lake*.57+vec2(index*.75,index*.31)).g;
      float reach=.17-.032*ripple+.032*sin(15.*local.x+index)+.083*lean;
      float image=beam(s-reach,.056)*(rays+.18);
      float line=beam(s-reach-.075*ray.x,.014)*(rays+.09)*(.52+.39*ripple);
      water+=glint*pool*(.42+image+line+hit.z*.46);
      alpha+=pool*(.057+image*.38+line*.44);
      return vec4(water,min(1.,alpha));
    }
    void main(){
      vec3 N=normalize(n), V=normalize(vec3(0.,1.,.56));
      if(local.z < -2.) {
        gl_FragColor=meniscus(V);
        return;
      }
      // Trace the beam through a flattened inner lens. The ray leaves the
      // ellipsoid at its far positive root. Long chords absorb more blue/red
      // according to each stone's pigment, the shallow edges reflect the sky.
      float facing=clamp(dot(N,V),0.,1.);
      vec3 R=reflect(-V,N);
      vec3 ray=refract(-V,N,.682);
      float radius=length(local.xy);
      vec3 start=(local-vec3(0.,0.,.128))*vec3(.935,.935,2.28);
      vec3 dir=ray*vec3(.935,.935,2.28);
      float b=dot(start,dir),a=dot(dir,dir);
      float chord=clamp((sqrt(max(0.,b*b-a*(dot(start,start)-1.)))-b)/a,0.,1.68);
      vec3 exitP=local+chord*ray;
      vec3 exitN=normalize(exitP*vec3(1.,1.,5.8)-vec3(0.,0.,.742));
      vec2 foot=exitP.xy+.178*exitN.xy;
      vec2 offset=vec2(index*.376,index*.619);
      // Refract through the moving water below the exit face. The
      // meridian height is the same pressure sample that drives the rim.
      vec2 warp=wetEdge.y*(vec2(.7,1.41)+exitN.xy*.42);
      vec2 bed=foot*.54+vec2(.19*R.x,.27*ray.z)+offset+warp;
      vec3 floorLight=texture2D(lakebed,bed).rgb;
      vec3 grain=texture2D(lakebed,.61*local.xy+offset.yx).rgb;
      float shoulder=smoothstep(.48,1.01,radius);
      float top=smoothstep(.22,.475,local.z);
      float veil=1.-.66*top;
      vec3 absorption=exp(-chord*2.8*(vec3(1.06)-tint));
      vec3 transmitted=absorption*(.44+floorLight.r*.31+.42*top);
      vec3 col=transmitted+(.08+.26*top)*tint*tint;
      col+=vec3(.083,.099,.105)*top;
      // Total internal reflection in the rounded edge. Caustic light is
      // focused along the turning rays and broken up by tiny inclusions.
      float rim=smoothstep(.77,1.,radius);
      float tir=abs(dot(ray,exitN));
      float arc=local.z-.174-.83*wetEdge.y+.069*R.x-.025*sin(7.5*local.x+index);
      float caustic=floorLight.g*floorLight.g;
      caustic*=smoothstep(.25,.63,grain.r)*(.41+.74*beam(arc-.124,.118));
      float f=beam(tir-.574,.054)+.54*beam(tir-.717,.023);
      col*=1.-.53*rim*(1.-top)-.22*beam(tir-.35,.19);
      col+=mix(tint,vec3(1.,.96,.89),.39)*((.14+.45*shoulder)*caustic+f*(.077+.28*caustic));
      col+=vec3(1.,.89,.71)*(.47*grain.b+.43*floorLight.b);
      col+=rim*(tint*(.28+caustic)*beam(arc,.056)+vec3(.81,.96,1.)*.36*beam(arc,.008));
      col+=tint*veil*grain.g*.091;
      col*=1.-.54*beam(local.z-.072,.064);
      // Two focal depths: a real view of the distant shore reflected in
      // the top, then a refracted, inverted image returned from underneath.
      vec2 env=vec2(.53+.95*N.x+.27*R.x+(index-3.5)*.036,.89+1.74*N.y+.009*(index-3.5));
      vec3 skyLight=texture2D(sky,clamp(env,.002,.998)).rgb;
      vec3 farSide=texture2D(sky,clamp(vec2(.57+.62*foot.x,.19-.87*foot.y),.001,.999)).rgb;
      float reflectance=.044+.956*pow(1.-facing,4.);
      float visible=(1.-smoothstep(.0,.36,N.y))*smoothstep(.2,.43,local.z);
      float horizon=(1.-smoothstep(.85,1.14,env.y))*smoothstep(-.23,.15,env.y);
      float lunar=beam(length((env-vec2(.61,.60))*vec2(1.,.62)),.078);
      col*=1.-.19*visible;
      col=mix(col,col*.31+farSide*absorption*1.12,.24*top);
      col=mix(col,skyLight*(1.06+.25*reflectance)+.048*col,visible*horizon*.80);
      col+=vec3(1.,.83,.56)*visible*lunar*.39;
      col+=vec3(.71,.91,1.)*reflectance*(.28+shoulder*.09);
      // Grazing specular ribbons are interrupted by reflected trees.
      float slit=beam(R.z-.716,.031)*beam(R.x+.48,.162);
      float strip=beam(R.x-.64,.029)*beam(R.z-.59,.18);
      float broad=beam(facing-.15,.064)*(.44+.56*max(0.,R.x));
      float back=beam(N.x+.33,.12)*beam(N.y+.123-N.x*.18,.014);
      float spec=1.14*slit+.87*strip+.65*broad+.81*back;
      spec+=beam(N.z-.647,.014)*(.37+.26*R.x)*veil;
      spec+=beam(facing-.086,.02)*(.22+.49*skyLight.b);
      col+=vec3(.85,.97,1.)*spec;
      // An impact lights the bent shoulder without bleaching the whole dome.
      vec3 light=mix(vec3(.36,.99,.91),vec3(1.,.73,.27),hit.w);
      col+=light*hit.z*(.052+.26*rim+.36*beam(length(local.xy-hit.xy)-.27,.076));
      // Intersect the tilted body with a water surface independent of its angle.
      float water=world.z-wetEdge.x;
      float bend=beam(water-.034,.045);
      col*=1.-.42*bend;
      col+=vec3(.75,.91,.98)*beam(water-.059-.22*wetEdge.y,.014)*(.32+.26*R.x);
      float wet=1.-smoothstep(-.032,.012,water);
      col=mix(col,col*vec3(.37,.67,.78)+vec3(.03,.08,.14),wet);
      col+=vec3(.75,.98,1.)*(beam(water-.006,.012)*(.52+.31*R.x)+.22*beam(water+.047,.009));
      float alpha=.37+.63*smoothstep(-.16,-.034,water);
      vec3 hot=max(vec3(0.),col-.834);
      col=min(col,vec3(.834))+hot/(1.+hot*3.62);
      for(int j=0;j<3;j++) {
        if(drops[j].w>0. && abs(world.x-drops[j].x)<drops[j].w*1.7)
          col=dew(col,world-drops[j].xyz,V,drops[j].w,flow[j]);
      }
      gl_FragColor=vec4(col,alpha);
    }`;

  // Cache a radiance map on the submerged floor. Project a regular sheet
  // of rays through several crossing wave trains and accumulate the energy
  // of each ray into its four nearest texels. Dense folds form bright cusps.
  function mineral() {
    const canvas=document.createElement('canvas');
    const size=canvas.width=canvas.height=256;
    const c=canvas.getContext('2d');
    const density=new Float32Array(65536), wave=new Float32Array(512);
    const image=c.createImageData(size,size), ink=image.data;
    let seed=731;
    function random() {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    }
    for(let i=0;i<512;i++) wave[i]=Math.sin(tau*i/512);
    for(let j=0;j<512;j++) {
      for(let i=0;i<512;i++) {
        const u=wave[(3*i+2*j)&511],v=wave[(4*j-i)&511];
        const p=wave[(7*i-5*j)&511],q=wave[(2*i+8*j)&511];
        const x=i*.5+7.1*u-2.6*v+2.88*p+.89*q;
        const y=j*.5+5.2*u+6.6*v-1.92*p+2.78*q;
        const ix=Math.floor(x),iy=Math.floor(y),dx=x-ix,dy=y-iy;
        const a=(iy&255)<<8,b=((iy+1)&255)<<8,l=ix&255,r=(ix+1)&255;
        density[a+l]+=(1-dx)*(1-dy); density[a+r]+=dx*(1-dy);
        density[b+l]+=(1-dx)*dy; density[b+r]+=dx*dy;
      }
    }
    for(let k=0;k<density.length;k++) {
      const x=k&255,y=k>>8,i=k*4;
      ink[i]=112+28*wave[(3*x+6*y)&511]+15*wave[(13*y-7*x)&511]+random()*25;
      const a=(k+256)&65535,b=(k-256)&65535;
      const l=(k-1)&65535,r=(k+1)&65535;
      const near=density[l]+density[r]+density[a]+density[b];
      const spread=density[(a+1)&65535]+density[(a-1)&65535]+density[(b+1)&65535]+density[(b-1)&65535];
      const soft=density[(k+512)&65535]+density[(k-512)&65535]+density[(k+2)&65535]+density[(k-2)&65535];
      const energy=.25*density[k]+.1*near+.05*spread+.0375*soft;
      ink[i+1]=238*energy/(energy+9.7);
      ink[i+2]=random()<.008?random()*145:0;
      ink[i+3]=255;
    }
    c.putImageData(image,0,0);
    for(let i=0;i<63;i++) {
      const r=.52+random()**3*2,x=random()*256,y=random()*256;
      c.beginPath(); c.arc(x,y,r,0,tau);
      c.fillStyle='#050600ac'; c.fill();
      c.beginPath();c.arc(x,y,r,-.48,1.75);c.lineWidth=.82;
      c.strokeStyle='#9484ffeb';c.stroke();
    }
    return canvas;
  }

  class StoneRenderer {
    constructor(canvas) {
      this.canvas=canvas;
      const gl=this.gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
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
        const at=indices.length, start=4*(vertices.length/6);
        mesh(id,vertices,indices);
        const spokes=lipMesh(id,vertices,indices);
        const tint=color.match(/\w\w/g).map(s=>parseInt(s,16)/255);
        return {at:at*2,count:indices.length-at,tint,start,spokes};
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
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      this.contact=new Float32Array(vertices.length/6*4);
      const a=gl.getAttribLocation(program,'shore');
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,this.contact.byteLength,gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a,4,gl.FLOAT,false,0,0);
      this.u={};
      for(const name of ['rect','spin','sink','contact','tint','hit','index','sky','lakebed','drops[0]','flow[0]']) {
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
    resolution(dpr) {
      const {canvas,gl,bounds}=this;
      this.ratio=dpr;
      canvas.width=Math.max(1,Math.ceil(bounds.width*dpr));
      canvas.height=Math.max(1,Math.ceil(bounds.height*dpr));
      gl.viewport(0,0,canvas.width,canvas.height);
    }
    // Only count busy frames. A quiet pond deliberately renders at 30 Hz.
    // Reduce fill rate once for this layout, leaving hit tests, sound,
    // simulation and text at the original precision.
    budget(dt) {
      if(this.ratio<=1.48) return;
      this.slow=dt>.026 ? this.slow+1 : Math.max(0,this.slow-1);
      if(this.slow>=10) this.resolution(1.44);
    }
    resize(lake,waterline,shapes) {
      const {canvas,gl}=this;
      const r=this.bounds=canvas.getBoundingClientRect();
      this.slow=0;
      this.resolution(Math.min(2,devicePixelRatio||1));
      const sky=document.createElement('canvas');
      sky.width=512; sky.height=256;
      sky.getContext('2d').drawImage(lake,0,0,lake.width,lake.height*waterline,0,0,512,256);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sky);
      shapes.forEach(({x,y,rx,ry},i)=>{
        this.keys[i].rect=[2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height,2*rx/r.width,-2*ry/r.height];
      });
    }
    draw(bodies,shapes,surface) {
      const {gl,u}=this;
      this.keys.forEach((key,id)=>contactLine(key,bodies[id],shapes[id],surface,this.contact));
      gl.bufferSubData(gl.ARRAY_BUFFER,0,this.contact);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      this.keys.forEach(({rect,tint,count,at},i)=>{
        const b=bodies[i];
        gl.uniform4fv(u.rect,rect);
        gl.uniform4f(u.spin,Math.cos(b.roll),Math.sin(b.roll),Math.cos(b.pitch),Math.sin(b.pitch));
        gl.uniform1f(u.sink,b.sink);
        gl.uniform3f(u.contact,b.padX,b.padY,b.dent);
        gl.uniform1f(u.index,i);
        gl.uniform4fv(u['drops[0]'],b.optics);
        gl.uniform2fv(u['flow[0]'],b.flow);
        gl.uniform3fv(u.tint,tint);
        gl.uniform4f(u.hit,b.padX,b.padY,b.flash,b.gold);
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
  // The note, falling rain and rolling drops use the same deformed surface
  // as the vertex shader, so their contact point stays on the glass.
  function flex(b,x,y,z) {
    const q=((x-b.padX)**2+(y-b.padY)**2)*4.2;
    if(q>=1 || !b.dent) return z;
    const t=clamp((z-.29)/.17,0,1);
    return z-b.dent*t*t*(3-2*t)*(1-q)**3*(1-3*q);
  }
  function project(b,[x,y,z]) {
    z=flex(b,x,y,z);
    const right=x*Math.cos(b.roll)+z*Math.sin(b.roll);
    const h=z*Math.cos(b.roll)-x*Math.sin(b.roll);
    const front=y*Math.cos(b.pitch)+h*Math.sin(b.pitch);
    const up=h*Math.cos(b.pitch)-y*Math.sin(b.pitch)-b.sink;
    return [right,(front*.56-up+.148)/.64];
  }
  // A capillary drop moves in radial arc length, not in screen coordinates.
  // Static pinning is stronger for smaller beads; once slipping, the downhill
  // component of gravity competes with viscous drag and contact-angle hysteresis.
  function bead(x,y,r,pinned=false) {
    return {x,y,r,pinned,moving:false,vx:0,vy:0,stretch:0,point:[0,0,0]};
  }
  function seeds(id) {
    // Each shoulder collects a slightly different pair of droplets.
    const sites=[
      [.415,.15,.127,.627,.303,.069],[-.524,.225,.113,-.723,.252,.06],
      [.516,.077,.102,.642,.266,.078],[-.332,.018,.125,-.566,.159,.064],
      [-.456,.19,.134,-.707,.226,.052],[.475,.129,.113,.65,.35,.065],
      [.314,.029,.103,.512,.123,.063],[-.477,.139,.124,-.589,.339,.077]
    ];
    const [x,y,r,u,v,s]=sites[id];
    return [bead(x,y,r),bead(u,v,s,true)];
  }
  const meridian=[0];
  for(let i=1;i<profile.length;i++){
    meridian.push(meridian[i-1]+Math.hypot(profile[i][0]-profile[i-1][0],profile[i][1]-profile[i-1][1]));
  }
  function locate(id,d) {
    const dist=Math.max(.001,Math.hypot(d.x,d.y));
    const a=Math.atan2(d.y,d.x);
    let i=1;
    while(i<meridian.length-1 && meridian[i]<dist)i++;
    const t=clamp((dist-meridian[i-1])/(meridian[i]-meridian[i-1]),0,1);
    const [u,h]=profile[i-1], [v,k]=profile[i], r=u+(v-u)*t;
    const q=r*radiusAt(id,a)/dist;
    d.point[0]=d.x*q;
    d.point[1]=d.y*q+d.point[0]*skew(id);
    d.point[2]=h+(k-h)*t+ridgeAt(id,a)*r;
  }
  // Convert the new drop's landing point back to the same arc-length
  // coordinates as a moving bead (undo the stone's skew and local radius).
  function land(id,x,y,r) {
    const [u,v]=crown(id,x,y);
    const a=Math.atan2(v-u*skew(id),u);
    const d=Math.hypot(u,v-u*skew(id))/radiusAt(id,a);
    let i=1;
    while(profile[i][0]<d) i++;
    const t=(d-profile[i-1][0])/(profile[i][0]-profile[i-1][0]);
    const length=meridian[i-1]+(meridian[i]-meridian[i-1])*t;
    return bead(length*Math.cos(a),length*Math.sin(a),r);
  }
  function disturb(b,id,g,force) {
    const x=g.x||0,y=g.y||0;
    const drops=b.beads;
    if(g.kind==='rain' || g.echo) {
      // An incoming drop wets the actual strike point.
      if(drops.length<3) {
        const arrival=land(id,x,y,g.echo?.092:.102);
        arrival.vx=.44*x; arrival.vy=.37*y+.31;
        arrival.moving=true;
        drops.push(arrival);
      }
    } else if(!drops.length) {
      // A fingertip leaves a smaller film than a raindrop.
      const d=bead(x*.59,.27+y*.44,.087);
      drops.push(d);
    }
    for(const d of drops) {
      if(d.pinned && drops.length>1) continue;
      d.pinned=false;
      d.vx+=(.34*x+d.x*.64)*force;
      d.vy+=(.31*y+.235)*force;
      d.moving=true; d.stretch=.65;
    }
  }
  function runOff(b,h) {
    const drops=b.beads;
    for(const d of drops) {
      d.stretch=Math.max(0,d.stretch-h*3.7);
      if(!d.moving) { d.vx=0; d.vy=0; continue; }
      const r=Math.max(.012,Math.hypot(d.x,d.y));
      const grade=Math.min(1,r*.38+Math.max(0,r-.57)*1.28);
      // The rim of the moving depression diverts nearby rolling beads.
      const dx=d.x-b.padX,dy=d.y-b.padY,q=Math.min(1,4.2*(dx*dx+dy*dy));
      const bend=1.65*b.dent*(6-12*q)*(1-q)**2;
      const x=grade*d.x/r+b.roll-dx*bend, y=grade*d.y/r+b.pitch+.045-dy*bend;
      const slope=Math.max(.001,Math.hypot(x,y));
      const hold=.013/d.r;
      // Large merged beads lose their pinned contact line.
      if(d.r>.14) d.vy+=h*(d.r-.14)*104;
      const slip=22*Math.max(0,1-hold/slope);
      d.vx+=(x*slip-5.3*d.vx)*h;
      d.vy+=(y*slip-5.3*d.vy)*h;
      d.x+=h*d.vx; d.y+=h*d.vy;
      if(d.r<=.14 && Math.abs(d.vx)+Math.abs(d.vy)<.035 && slope<hold+.01) d.moving=false;
    }
    for(let i=0;i<drops.length;i++) {
      const a=drops[i];
      for(let j=drops.length-1;j>i;j--) {
        const other=drops[j];
        if(Math.hypot(a.x-other.x,a.y-other.y)>(a.r+other.r)*1.04) continue;
        // Coalescence conserves volume and tangential momentum.
        const mass=a.r**3+other.r**3, share=other.r**3/mass;
        a.x+=(other.x-a.x)*share; a.y+=(other.y-a.y)*share;
        a.vx+=(other.vx-a.vx)*share; a.vy+=(other.vy-a.vy)*share;
        a.r=Math.cbrt(mass);
        a.pinned=false; a.moving=true; a.stretch=1;
        drops.splice(j,1);
      }
    }
  }

  function body(button,id) {
    return {
      pins:new Map(),button,label:button.querySelector('.stone-number'),
      sink:0,roll:0,pitch:0,stroke:0,spin:0,nod:0,
      padX:0,padY:0,dent:0,indentSpeed:0,
      beads:seeds(id),optics:new Float32Array(12),flow:new Float32Array(6),
      x:0,y:0,swell:0,flash:0,gold:0,held:false,lastX:0,lastY:0,driven:0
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
      this.water=new RainPiano.Surface(this);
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
      this.water.resize();
      this.renderer?.resize(lake,waterline,this.shapes);
      this.reset();
    }
    reset() {
      this.water.clear();
      this.bodies=this.stage.buttons.map(body);
      this.bodies.forEach((b,i)=>{
        this.updateDrops(b,i,0);
        this.pose(b,i);
      });
      this.renderer?.draw(this.bodies,this.shapes,this.water);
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
      const point=crown(id,x,y);
      b.padX=.87*point[0]; b.padY=.87*point[1];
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
      if(this.renderer) {
        b.indentSpeed=Math.min(5,b.indentSpeed+strength*4.9);
        b.driven=performance.now();
        b.lastX=b.x; b.lastY=b.y;
        disturb(b,id,g,strength);
        this.water.strike(id,g,crown(id,g.x||0,g.y||0),strength);
      }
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
    updateDrops(b,id,now) {
      const cr=Math.cos(b.roll),sr=Math.sin(b.roll),cp=Math.cos(b.pitch),sp=Math.sin(b.pitch);
      let moving=false;
      b.optics.fill(0);
      for(let j=b.beads.length-1;j>=0;j--) {
        const d=b.beads[j];
        locate(id,d);
        const [u,v,top]=d.point;
        const h=flex(b,u,v,top);
        const x=u*cr+h*sr, up=h*cr-u*sr, y=v*cp+up*sp;
        const z=up*cp-v*sp-b.sink;
        if(d.moving && (z<.087+d.r*.64 || Math.hypot(d.x,d.y)>1.038)) {
          this.water.fall(id,x,y,z,d,b.gold,now);
          b.beads.splice(j,1);
          continue;
        }
        const k=j*4;
        b.optics[k]=x; b.optics[k+1]=y; b.optics[k+2]=z;
        b.optics[k+3]=d.r;
        b.flow[j*2]=d.vx*.135+d.x*d.stretch*.22;
        b.flow[j*2+1]=d.vy*.135+d.y*d.stretch*.22;
        moving ||= d.moving || d.stretch>0;
      }
      return moving;
    }
    step(now) {
      const dt=clamp((now-(this.prev||now-16))*.001,0,.04);
      this.prev=now;
      if((!this.active && !this.water.until && !this.water.spray.length) || this.motion.matches) return;
      if(this.active) this.renderer?.budget(dt);
      this.water.advance(dt,now);
      // Substeps keep the same buoyant return on both 30 and 120 Hz devices.
      const steps=Math.max(1,Math.ceil(dt*150)),h=dt/steps;
      this.active=false;
      this.bodies.forEach((b,i)=>{
        if(this.renderer && this.water.until && !b.held && now-b.driven>230) {
          this.water.load(b,i,dt);
        }
        const load=b.held ? 1 : 0;
        const z=.087*load,rx=b.x*.174*load,ry=b.y*.115*load;
        const indent=load && this.renderer ? .118 : 0;
        if(!b.flash && b.dent===indent && b.sink===z && b.roll===rx && b.pitch===ry && !b.spin && !b.nod && !b.stroke &&
           !b.beads.some(d=>d.moving || d.stretch>0)) return;
        for(let k=0;k<steps;k++) {
          b.stroke+=h*(460*(z-b.sink)-19*b.stroke);
          b.spin+=h*(360*(rx-b.roll)-17*b.spin);
          b.nod+=h*(392*(ry-b.pitch)-18*b.nod);
          b.sink=clamp(b.sink+h*b.stroke,-.048,.156);
          b.roll=clamp(b.roll+h*b.spin,-.225,.225);
          b.pitch=clamp(b.pitch+h*b.nod,-.14,.14);
          if(this.renderer) {
            b.indentSpeed+=h*(1090*(indent-b.dent)-25*b.indentSpeed);
            b.dent=clamp(b.dent+h*b.indentSpeed,-.043,.16);
            runOff(b,h);
          }
        }
        if(this.renderer && b.held) {
          const dx=(b.x-b.lastX)*.174,dy=(b.y-b.lastY)*.115;
          if(dx*dx+dy*dy>.0031) {
            b.lastX=b.x; b.lastY=b.y;
            this.water.rock(i,dx,dy);
            for(const d of b.beads) if(!d.pinned) d.moving=true;
          }
        }
        b.swell=clamp(b.stroke*.029,-.028,.048);
        b.flash=Math.max(0,b.flash*(1-dt*5.8)-dt*.08);
        if(Math.abs(b.dent-indent)+Math.abs(b.sink-z)+Math.abs(b.roll-rx)+Math.abs(b.pitch-ry)<.0016 &&
           Math.abs(b.spin)+Math.abs(b.nod)+Math.abs(b.stroke)<.035 && b.flash===0) {
          b.dent=indent; b.indentSpeed=0;
          b.sink=z; b.roll=rx; b.pitch=ry; b.swell=b.stroke=b.spin=b.nod=0;
        } else this.active=true;
        if(this.renderer && this.updateDrops(b,i,now)) this.active=true;
        this.pose(b,i);
      });
      if(this.renderer) {
        this.water.draw(now,project);
        this.renderer.draw(this.bodies,this.shapes,this.water);
      }
    }
  }
  RainPiano.KeyBed=KeyBed;
})();
