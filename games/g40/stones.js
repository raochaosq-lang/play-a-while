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

  const shear=[-.076,.043,.108,-.07,-.057,.114,.025,-.098];
  const skew=id=>shear[id];
  const radiusAt=(id,a)=>.981+.031*Math.cos(2*a+.81*id)
    +.061*Math.cos(3*a+id*2.33)+.031*Math.sin(4*a+id*.92)+.012*Math.sin(5*a-.77*id);
  const ridgeAt=(id,a)=>.023*Math.cos(2*a+id*1.7)+.011*Math.cos(3*a+.66*id);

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
    uniform float sink, mirror;
    uniform vec3 contact;
    uniform vec2 shear;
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
        if(mirror>.5) {
          local=vec3(pos.xy,s-6.);
          world=shore.xyz;
          n=vec3(0.,0.,1.);
          vec2 origin=vec2(world.x,(world.y*.56-world.z+.148)/.64);
          vec2 uv=origin+vec2(.24*pos.x,1.22)*s;
          gl_Position=vec4(rect.xy+rect.zw*uv,0.,1.);
          return;
        }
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
          // A moving thumb drags a longer, shallower contact patch.
          vec2 radius=d-shear*dot(shear,d);
          float q=min(1.,dot(d,radius)*4.2);
          float v=1.-q, press=contact.z*smoothstep(.29,.46,pos.z);
          local.z-=press*v*v*v*(1.-3.*q);
          vec2 gradient=8.4*press*radius*(6.-12.*q)*v*v;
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
    uniform sampler2D sky, lakebed, field, mirrorMap;
    uniform vec4 site, rect, spin;
    varying vec2 wetEdge;
    uniform vec4 drops[3];
    uniform vec2 flow[3];
    uniform vec3 tint, lamps[2];
    vec3 lampLight(vec3 ray) {
      if(lamps[0].z+lamps[1].z<.001) return vec3(0.);
      float glow=0.;
      for(int i=0;i<2;i++) {
        vec3 p=lamps[i];
        vec2 d=ray.xz-vec2((p.x-.5)*1.48+.25*(.5-site.x),.05+p.y*.83);
        float a=dot(d,d);
        glow+=p.z*(.00078/(a+.00049)+.00127/(a+.018));
      }
      return vec3(1.,.61,.26)*glow*max(.0,-ray.y);
    }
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
      float highlight=beam(length(point-vec2(.19,.48)),.112);
      float focus=beam(length(point-vec2(-.19,-.60)),.19);
      vec3 albedo=mix(base*vec3(.64,.78,.91),vec3(.81,.97,1.),.12);
      vec3 image=texture2D(sky,clamp(vec2(.51+.43*light.x,.76-.68*light.z),.01,.99)).rgb;
      vec2 inverted=vec2(.61-.71*point.x,.72+1.05*point.y);
      vec3 back=texture2D(sky,clamp(inverted,.01,.99)).rgb;
      float rim=pow(1.-front,1.6);
      vec3 bead=mix(albedo*.73,back,.69-.36*rim);
      bead=mix(bead,image,.09+.58*rim+.21*max(0.,point.y));
      bead*=.68+.31*smoothstep(-.4,.45,point.y);
      bead*=1.-.26*beam(point.y-.15+.42*sq(point.x),.11);
      bead+=vec3(.27,.55,.58)*beam(point.y+.55-.56*sq(point.x),.093);
      bead+=vec3(.69,.90,.98)*(.37*rim+.77*focus);
      bead+=vec3(1.,1.,.93)*(1.37*highlight+.12*beam(point.y-.62,.051)+.74*beam(length(point-vec2(-.35,.32)),.075));
      bead+=lampLight(light);
      return mix(base,bead,1.-smoothstep(.77,1.,r));
    }
    // A single set of light sources serves the lens, the water and its beads.
    vec3 environment(vec3 ray) {
      // The far bank ends where the camera-side reeds take over. The two
      // probes meet in shadow, so the horizon does not wrap into a bright rim.
      vec2 uv=vec2(.5+.67*ray.x+.045*(site.x-.5),.99-1.11*ray.z);
      vec3 distant=texture2D(sky,clamp(uv,.002,.998)).rgb;
      float skyward=smoothstep(-.05,.16,ray.z)*(1.-smoothstep(-.57,-.03,ray.y));
      vec3 reeds=texture2D(field,vec2(.50+.39*ray.x,.80+.18*ray.y-.21*ray.z)).rgb;
      // The dark mountain silhouette occludes skylight. Restrict the
      // extremely bright disc in the indirect path through the stone.
      vec3 above=distant*(.18+8.54*distant.g);
      above=above/(1.+above*.57);
      return mix(reeds*1.54,above,skyward);
    }
    vec4 meniscus(vec3 V) {
      float s=max(0.,local.z+3.);
      float fall=exp(-s*18.);
      float tip=wetEdge.y*7.;
      vec3 m=normalize(vec3(local.xy*(1.43+tip)*fall,1.));
      vec3 ray=reflect(-V,m);
      float ripple=sin(8.7*local.x+2.7*local.y+index+tip*4.);
      float front=smoothstep(-.07,.73,local.y);
      float rim=beam(s-.03-.008*ripple-.013*tip,.009);
      float crossing=beam(ray.z-.51+.1*ripple,.12);
      vec2 uv=site.xy+site.zw*(world.xy+.32*m.xy);
      vec3 water=texture2D(field,uv).rgb*.61;
      water=mix(water,environment(ray),.13+.61*fall);
      float scatter=beam(ray.x-.16-.21*ripple,.124);
      water+=vec3(.77,.88,.94)*rim*(.023+.54*crossing+1.21*scatter);
      water+=vec3(.72,.82,.89)*crossing*(.08+.07*ripple+.53*scatter);
      float alpha=1.-smoothstep(.04,.163,s);
      vec2 uv2=vec2(world.x,world.y*2.67-tip*.35);
      float flecks=texture2D(lakebed,uv2*.79+vec2(index*.75,index*.31)).g;
      float focus=beam(s-.153+.049*ripple-.054*tip,.026+.01*ripple);
      vec3 light=mix(tint,vec3(1.,.66,.24),hit.w);
      float pool=front*focus*(flecks+.17);
      water+=light*pool*(.84+hit.z*.86);
      water+=light*hit.z*crossing*.35;
      return vec4(water,min(1.,alpha+.61*pool));
    }

    // Sample the rendered object on the opposite side of the tangent plane.
    // The mirror is broken up by the local contact wave and small capillary
    // folds, with a shorter reflection where the body has gone under water.
    vec4 reflection() {
      float s=max(0.,local.z+6.);
      float front=smoothstep(.06,.68,local.y);
      float opacity=front*(1.-smoothstep(.0,.42,s));
      vec2 anchor=vec2(world.x,(world.y*.56-world.z+.148)/.64);
      vec2 noise=texture2D(lakebed,world.xy*vec2(.12,.36)+vec2(index,s*1.31)).rg;
      float fold=sin(s*54.+world.x*3.6+wetEdge.y*19.+index);
      vec2 bend=vec2(noise.x-.51,noise.y*.48+.12*fold-.17);
      vec2 pos=anchor-vec2(.22*world.x,4.64)*s+bend*(.38+abs(wetEdge.y)*11.+s);
      vec3 image=texture2D(mirrorMap,.5+.5*(rect.xy+rect.zw*pos)).rgb;
      float a=.71*opacity*(.46+noise.y*.79+.18*fold);
      return vec4(image*vec3(.83,.90,.96)*a,a);
    }

    // Intersect the refracted bundle with the tilted inner ellipsoid in
    // *local* coordinates. Rotate the exit normal back into lake space.
    vec3 localDir(vec3 v) {
      v.yz=mat2(spin.z,spin.w,-spin.w,spin.z)*v.yz;
      v.xz=mat2(spin.x,spin.y,-spin.y,spin.x)*v.xz;
      return v;
    }
    vec3 worldDir(vec3 v) {
      v.xz=mat2(spin.x,-spin.y,spin.y,spin.x)*v.xz;
      v.yz=mat2(spin.z,-spin.w,spin.w,spin.z)*v.yz;
      return v;
    }
    void main(){
      vec3 V=normalize(vec3(0.,1.,.56));
      if(local.z < -5.) {gl_FragColor=reflection();return;}
      if(local.z < -2.) {gl_FragColor=meniscus(V);return;}
      vec3 N=normalize(n);
      float facing=clamp(dot(N,V),0.,1.);
      vec3 R=reflect(-V,N);
      vec3 ray=refract(-V,N,.665);
      vec3 stretch=vec3(.999,.999,2.42);
      vec3 start=(local-vec3(0.,0.,.128))*stretch;
      vec3 dir=localDir(ray)*stretch;
      float b=dot(start,dir),a=dot(dir,dir);
      float chord=clamp((sqrt(max(0.,b*b-a*(dot(start,start)-1.)))-b)/a,0.,1.7);
      vec3 exitN=worldDir(normalize((start+chord*dir)*stretch));
      vec3 exitP=world+ray*chord;
      vec3 through=refract(ray,-exitN,1.129);
      vec3 inside=reflect(ray,exitN);
      float angle=dot(ray,exitN);
      float tir=1.-smoothstep(.412,.533,angle);

      // The far face magnifies different pieces of submerged vegetation.
      // Tangential rays turn back into the glass at the critical angle.
      float travel=clamp((exitP.z+.69)/max(.28,-through.z),.0,2.);
      vec2 bottom=exitP.xy+through.xy*travel;
      bottom+=wetEdge.y*vec2(1.75,-1.47);
      vec2 uv=site.xy+site.zw*(bottom*vec2(1.36,1.63)+vec2(.0,.52));
      vec3 bed=texture2D(field,uv).rgb;
      vec2 offset=vec2(index*.376,index*.619);
      vec3 mineral=texture2D(lakebed,offset+.34*bottom).rgb;
      vec3 bubbles=texture2D(lakebed,offset+.42*local.xy+.09*exitP.xy).rgb;
      vec3 wall=environment(inside);
      vec3 absorb=exp(-chord*(vec3(.102)+(1.-tint)*1.66));
      // Reflected light from the bed becomes visible where the glass
      // displaces surface glare. Colour comes from the inclusions, clear
      // water between them still shows the gravel and dark patches of weed.
      vec3 foundation=bed*vec3(3.17,2.83,2.65);
      foundation*=.62+4.53*bed.g;
      vec3 light=mix(vec3(.47,.92,1.),vec3(1.,.71,.29),hit.w);
      float footprint=beam(length(local.xy-hit.xy),.39)*hit.z;
      float scatter=.037+min(.5,mineral.g*mineral.g)*.26+footprint*.18;
      vec3 transmit=foundation*absorb*(.37+mineral.r*.91);
      transmit+=tint*absorb*chord*scatter;
      transmit+=vec3(.66,.84,.91)*bubbles.b*chord*.65;
      float cusp=beam(angle-.498,.022);
      float blur=beam(inside.z-.50,.075);
      transmit=mix(transmit,wall*absorb*(.46+.82*mineral.g)+tint*.052,tir);
      transmit+=tint*blur*mineral.g*tir*.34;
      transmit+=tint*absorb*(.04+1.07*mineral.g)*cusp;

      vec3 skyLight=environment(R);
      float grazing=1.-facing;
      float fresnel=.054+.946*pow(grazing,3.4);
      float skyward=smoothstep(-.08,.24,R.z);
      vec3 col=mix(transmit,skyLight,fresnel);
      col+=skyLight*(.24*skyward+.085);
      // Foreshortened skyline across the crown, most visible close to the
      // grazing angle. The nearer rim reflects the reeds on the camera bank.
      float horizon=smoothstep(-.79,-.35,-R.z);
      col*=1.-.43*skyward*horizon*(1.-smoothstep(-.66,-.08,R.y));
      vec3 bank=texture2D(field,vec2(.5+.42*R.x,.67+.30*R.z)).rgb;
      float streak=beam(R.z-.417-.11*R.x,.097);
      col+=bank*bank*(2.+10.*streak)*smoothstep(.13,.64,R.y);
      float strip=beam(R.z-.324+.27*R.x,.028);
      col+=vec3(.57,.76,.79)*strip*smoothstep(.25,.74,R.y)*(.12+.62*bubbles.g);
      // Broken pools of focused light run below the air/glass boundary.
      float pool=texture2D(lakebed,offset+.4*local.xy+exitN.xy*.18+wetEdge.y*.37).g;
      float beamAngle=dot(N,vec3(.185,-.849,.496));
      float flank=beam(beamAngle+.33,.113);
      float glint=smoothstep(.46,.68,pool)*flank;
      col+=tint*(.07+.74*glint)*flank*absorb;
      float moon=length(R-vec3(.185,-.849,.496));
      float window=beam(length(R-vec3(-.605,-.796,.063)),.029);
      float edge=beam(facing-.11,.069);
      float backlight=smoothstep(-.34,.75,-R.y);
      vec3 white=vec3(1.,.97,.88);
      col+=vec3(.77,.91,.99)*edge*(.015+backlight*bubbles.g*1.86);
      col+=white*(.055+.24*bubbles.g)*beam(moon-.24,.053)*backlight;
      col+=white*(2.44*beam(moon,.033)+.081*beam(moon,.19));
      col+=vec3(1.,.68,.29)*window*1.36;
      col+=lampLight(R);
      col+=light*hit.z*(.056+.24*skyward+.56*cusp+.47*mineral.g);
      col+=vec3(1.,.53,.14)*hit.w*hit.z*(.23+.42*flank);
      col+=light*footprint*(.17+.48*grazing);
      // Oblique light scattered into the submerged wall changes sharply
      // where it leaves the lens. Follow the wall, not the projected outline.
      float band=beam(R.z+.16,.051)*smoothstep(.17,.77,R.y);
      col+=white*band*(.14+.5*mineral.g)*absorb;
      float water=world.z-wetEdge.x;
      float wet=1.-smoothstep(-.043,.028,water);
      col*=1.-.46*beam(water-.031,.043);
      col=mix(col,col*vec3(.38,.57,.61)+vec3(.006,.03,.04),wet);
      col+=skyLight*beam(water-.02-.12*wetEdge.y,.009)*.69;
      float alpha=.54+.46*smoothstep(-.18,-.03,water);
      vec3 hot=max(vec3(0.),col-.77);
      col=min(col,vec3(.77))+hot/(1.+hot*3.99);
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
        const lip=indices.length;
        const spokes=lipMesh(id,vertices,indices);
        const tint=color.match(/\w\w/g).map(s=>parseInt(s,16)/255);
        return {at:at*2,count:indices.length-at,lip:lip*2,band:indices.length-lip,tint,start,spokes};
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
      this.lamps=new Float32Array(6);
      this.u={};
      for(const name of ['rect','site','spin','sink','field','mirrorMap','mirror','lamps[0]','contact','shear','tint','hit','index','sky','lakebed','drops[0]','flow[0]']) {
        this.u[name]=gl.getUniformLocation(program,name);
      }
      gl.uniform1i(this.u.sky,0);gl.uniform1i(this.u.lakebed,1);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mineral());
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(this.u.field,2);
      gl.uniform1i(this.u.mirrorMap,3);
      for(const unit of [gl.TEXTURE3,gl.TEXTURE2,gl.TEXTURE0]) {
        gl.activeTexture(unit);
        gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      }
    }
    resolution(dpr) {
      const {canvas,gl,bounds}=this;
      this.ratio=dpr;
      canvas.width=Math.max(1,Math.ceil(bounds.width*dpr));
      canvas.height=Math.max(1,Math.ceil(bounds.height*dpr));
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.activeTexture(gl.TEXTURE3);
      // WebGL requires a complete texture even when the mirror pass is
      // skipped. Release its full-size allocation on a slow device.
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,this.mirror?canvas.width:1,
        this.mirror?canvas.height:1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.activeTexture(gl.TEXTURE0);
    }
    // Only count busy frames. A quiet pond deliberately renders at 30 Hz.
    // Reduce fill rate once for this layout, leaving hit tests, sound,
    // simulation and text at the original precision.
    budget(dt) {
      if(this.ratio<=1.48 && !this.mirror) return;
      this.slow=dt>.026 ? this.slow+1 : Math.max(0,this.slow-1);
      if(this.slow>=10) {
        this.mirror=false;
        this.resolution(Math.min(1.44,this.ratio));
      }
    }
    resize(lake,waterline,shapes) {
      const {canvas,gl}=this;
      const r=this.bounds=canvas.getBoundingClientRect();
      this.slow=0;
      this.mirror=!(navigator.deviceMemory<=2);
      this.resolution(Math.min(2,devicePixelRatio||1));
      this.upload(lake,waterline);
      const w=lake.clientWidth, h=lake.clientHeight;
      shapes.forEach(({x,y,rx,ry},i)=>{
        this.keys[i].site=[x/w,y/h,rx/w,ry/h];
        this.keys[i].rect=[2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height,2*rx/r.width,-2*ry/r.height];
      });
    }
    upload(lake,waterline) {
      const {gl}=this;
      const buffer=document.createElement('canvas');
      const ctx=buffer.getContext('2d');
      buffer.width=512; buffer.height=256;
      ctx.drawImage(lake,0,0,lake.width,lake.height*waterline,0,0,512,256);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,buffer);
      const k=Math.min(1,1024/Math.max(lake.width,lake.height));
      buffer.width=Math.ceil(k*lake.width);buffer.height=Math.ceil(k*lake.height);
      ctx.drawImage(lake,0,0,buffer.width,buffer.height);
      gl.activeTexture(gl.TEXTURE2);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,buffer);
      gl.activeTexture(gl.TEXTURE0);
    }
    draw(bodies,shapes,surface) {
      const {gl,u}=this;
      this.keys.forEach((key,id)=>contactLine(key,bodies[id],shapes[id],surface,this.contact));
      gl.bufferSubData(gl.ARRAY_BUFFER,0,this.contact);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform3fv(u['lamps[0]'],this.lamps);
      this.keys.forEach(({rect,site,tint,count,at},i)=>{
        const b=bodies[i];
        gl.uniform4fv(u.rect,rect);
        gl.uniform4fv(u.site,site);
        gl.uniform4f(u.spin,Math.cos(b.roll),Math.sin(b.roll),Math.cos(b.pitch),Math.sin(b.pitch));
        gl.uniform1f(u.sink,b.sink);
        gl.uniform3f(u.contact,b.padX,b.padY,b.dent);
        gl.uniform2f(u.shear,b.dragX,b.dragY);
        gl.uniform1f(u.index,i);
        gl.uniform4fv(u['drops[0]'],b.optics);
        gl.uniform2fv(u['flow[0]'],b.flow);
        gl.uniform3fv(u.tint,tint);
        gl.uniform4f(u.hit,b.padX,b.padY,b.flash,b.gold);
        gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,at);
      });

      if(!this.mirror) return;
      // Resolve on the GPU, then draw only the narrow ring meshes, under
      // the existing image. All eight reflections share this one copy.
      gl.activeTexture(gl.TEXTURE3);
      gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,this.canvas.width,this.canvas.height);
      gl.activeTexture(gl.TEXTURE0);
      gl.disable(gl.DEPTH_TEST);
      gl.blendFunc(gl.ONE_MINUS_DST_ALPHA,gl.ONE);
      gl.uniform1f(u.mirror,1);
      this.keys.forEach(({rect,lip,band},i)=>{
        gl.uniform4fv(u.rect,rect);
        gl.uniform1f(u.index,i);
        gl.drawElements(gl.TRIANGLES,band,gl.UNSIGNED_SHORT,lip);
      });
      gl.uniform1f(u.mirror,0);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.DEPTH_TEST);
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
    const u=x-b.padX,v=y-b.padY;
    const q=(u*u+v*v-(b.dragX*u+b.dragY*v)**2)*4.2;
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
      d.vx+=(.34*x+d.x*.64+.74*b.dragX)*force;
      d.vy+=(.31*y+.235+.64*b.dragY)*force;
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
      dragX:0,dragY:0,deltaX:0,deltaY:0,
      padX:0,padY:0,padZ:.5,targetX:0,targetY:0,targetZ:.5,weight:1,dent:0,indentSpeed:0,
      beads:seeds(id),optics:new Float32Array(12),flow:new Float32Array(6),
      x:0,y:0,swell:0,flash:0,gold:0,held:false,driven:0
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
      if(!b.held && held) { b.down=performance.now(); b.weight=1; }
      if(b.held && !held) {
        // The displaced volume governs suction, even on short taps.
        const rise=clamp(b.sink*6.4+Math.max(0,b.dent)*2.4,0,1);
        if(!document.hidden && rise>.09) this.onLift?.(id,b,rise);
        b.stroke-=Math.max(0,b.sink)*4;
        b.spin+=b.dragX*.64-b.roll*2.55; b.nod+=b.dragY*.64-b.pitch*2.55;
      }
      b.held=held; this.active=true;
    }
    skim(x,y,p) {
      if(this.motion.matches || !this.renderer || !this.shapes) return;
      this.water.skim(x,y,p);
    }
    contact(id,{x=0,y=0,weight,vx=0,vy=0}) {
      const b=this.bodies[id];
      if(vx || vy) {
        const compliance=.81/(.76+Math.hypot(vx,vy));
        b.dragX=vx*compliance; b.dragY=vy*compliance;
      }
      b.x=x; b.y=y;
      if(weight) b.weight=weight;
      const point=crown(id,x,y);
      b.targetX=.87*point[0]; b.targetY=.87*point[1];
      b.targetZ=point[2]+.034*(point[0]**2+point[1]**2);
      if(!b.held || Math.abs(b.dent)<.002) {
        b.padX=b.targetX; b.padY=b.targetY;b.padZ=b.targetZ;
      }
      if(b.held) this.active=true;
    }
    hit(id,g) {
      if(this.motion.matches) return;
      const b=this.bodies[id];
      const strength=RainPiano.load(g);
      const slide=g.kind==='glide' && !g.echo;
      b.stroke=clamp(b.stroke+strength*2.5,-2.9,2.9);
      b.spin=clamp(b.spin+strength*((g.x||0)*4.5+(slide?b.dragX*3.7:0)),-5,5);
      b.nod=clamp(b.nod+strength*((g.y||0)*3+(slide?b.dragY*2.9:0)),-3,3);
      b.flash=strength; b.gold=g.echo?1:0;
      if(this.renderer) {
        b.indentSpeed=Math.min(5,b.indentSpeed+strength*4.9);
        b.driven=performance.now();
        b.deltaX=b.deltaY=0;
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
    // One lens crosses the gap above the stones. Project both contacts
    // through the same deforming crown used for the rain drops and numbers.
    pointOn(id,x,y) {
      const key=this.shapes[id];
      const [u,v]=project(this.bodies[id],crown(id,x,y));
      return [key.x+u*key.rx,key.y+v*key.ry];
    }
    beginArc(id,track,to,reply) {
      const hitX=reply ? reply.x : (id<to ? -.31 : .31),hitY=reply ? reply.y : -.14;
      const shape=this.shapes[to];
      const [x,y]=this.pointOn(id,track.x,track.y);
      const [tx,ty]=this.pointOn(to,hitX,hitY);
      // Even a vertical interval curves out to the shoulder of the keys.
      const height=Math.min(99,Math.max(38,shape.ry*1.65+Math.abs(ty-y)*.16));
      const bend=Math.abs(tx-x)<shape.rx ? (x<innerWidth*.5 ? 1 : -1)*Math.min(72,shape.rx*1.23) : 0;
      return {id,to,x,y,bend,height,hitX,hitY,gold:!!reply,pan:this.stage.gesture(to,'rain').pan};
    }
    fly(a,t) {
      if(!this.ribbon) {
        const c=this.ribbon=document.createElement('canvas');
        c.style.cssText='position:absolute;pointer-events:none;z-index:4;opacity:0';
        c.setAttribute('aria-hidden','true');
        this.instrument.append(c);
        this.brush=c.getContext('2d');
      }
      const screen=this.ribbon,c=this.brush;
      if(!c) return;
      const [x,y]=this.pointOn(a.to,a.hitX,a.hitY);
      const dx=x-a.x,dy=y-a.y;
      if(a!==this.arc) {
        this.fade?.cancel();
        this.arc=a;
        screen.className=a.gold?'reply-arc':'chord-arc';
        const box=this.instrument.getBoundingClientRect();
        const l=Math.floor(Math.min(a.x,x)+Math.min(0,a.bend)-25);
        const r=Math.ceil(Math.max(a.x,x)+Math.max(0,a.bend)+25);
        const top=Math.floor(Math.min(a.y,y)-a.height-24);
        const bottom=Math.ceil(Math.max(a.y,y)+26);
        const scale=Math.min(devicePixelRatio||1,2);
        screen.width=Math.ceil((r-l)*scale); screen.height=Math.ceil((bottom-top)*scale);
        screen.style.width=(r-l)+'px'; screen.style.height=(bottom-top)+'px';
        screen.style.left=(l-box.x)+'px'; screen.style.top=(top-box.y)+'px';
        screen.style.opacity=1;
        c.setTransform(scale,0,0,scale,(a.x-l)*scale,(a.y-top)*scale);
      }
      c.save(); c.resetTransform(); c.clearRect(0,0,screen.width,screen.height); c.restore();
      const q=4*t*(1-t);
      const px=dx*t+a.bend*q,py=dy*t-a.height*q;
      const vx=dx+4*a.bend*(1-2*t), vy=dy-4*a.height*(1-2*t);
      const v=Math.hypot(vx,vy);
      const r=clamp(this.shapes[a.id].rx*.165,7,10.2)*(1+q*.18)*Math.min(1,.15+t*9);
      const lens=this.water.lenses[a.gold?1:0];
      // The thinnest part of the neck breaks up as the drop stretches.
      c.lineCap='round';
      const trail=Math.min(.54,136/Math.max(1,v));
      // A thin caustic follows the trajectory and fades behind the jet.
      const start=Math.max(0,t-.74);
      const u0=4*start*(1-start);
      const x0=dx*start+a.bend*u0,y0=dy*start-a.height*u0;
      const shine=c.createLinearGradient(x0,y0,px,py);
      shine.addColorStop(0,'rgba(103,208,234,0)');
      shine.addColorStop(.67,a.gold?'rgba(255,203,110,.26)':'rgba(164,246,249,.19)');
      shine.addColorStop(1,'rgba(253,255,235,.72)');
      c.beginPath();c.moveTo(x0,y0);
      c.quadraticCurveTo(px-vx*(t-start)*.5,py-vy*(t-start)*.5,px,py);
      c.strokeStyle=shine;c.lineWidth=1.12;c.stroke();
      c.globalAlpha=.19;c.lineWidth=4.7;c.stroke();c.globalAlpha=1;
      c.beginPath();
      for(let j=0;j<=18;j++) {
        const u=Math.max(0,t-trail*j/18),w=u*4*(1-u);
        const bx=dx*u+a.bend*w,by=dy*u-a.height*w;
        if(j) {
          c.strokeStyle=(a.gold?'rgba(255,227,157,':'rgba(172,237,255,')+(.53*(1-j/18))+')';
          c.lineWidth=.55+2.4*(1-j/18)**3;
          c.lineTo(bx,by); c.stroke();c.beginPath();
        }
        c.moveTo(bx,by);
        if((j===6 || j===12) && u>0) {
          const s=r*(j===6 ? .37 : .21);
          c.drawImage(lens,bx-s,by-s,s*2,s*2);
        }
      }
      c.save(); c.translate(px,py);
      c.rotate(Math.atan2(vy,vx));
      const stretch=1+Math.min(.32,v*.00039);
      c.scale(stretch,1/Math.sqrt(stretch));
      c.shadowColor=a.gold?'#ffc659':'#84d9f4'; c.shadowBlur=10;
      c.drawImage(lens,-r,-r,r*2,r*2);
      c.restore();
    }
    endArc(a,abort=false) {
      if(!this.arc || this.arc!==a) return;
      this.arc=null;
      if(abort && !this.motion.matches && !document.hidden)
        this.fade=this.ribbon.animate([{opacity:1},{opacity:0}],{duration:105});
      this.ribbon.style.opacity=0;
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
        // The deformation follows a moving pad; it cannot teleport through
        // the glass when the leading finger lifts during a chord.
        const follow=1-Math.exp(-dt*31);
        b.padX+=(b.targetX-b.padX)*follow;
        b.padY+=(b.targetY-b.padY)*follow;
        b.padZ+=(b.targetZ-b.padZ)*follow;
        const slip=Math.hypot(b.dragX,b.dragY);
        const settle=b.held ? 1-Math.exp(-(now-b.down)/136) : 0;
        const load=b.held ? b.weight*(.79+.26*settle-.32*slip) : 0;
        const z=.087*load,rx=(b.x*.174+b.dragX*.122)*load,ry=(b.y*.115+b.dragY*.085)*load;
        const indent=this.renderer ? load*.113 : 0;
        if(!b.flash && b.dent===indent && b.sink===z && b.roll===rx && b.pitch===ry && !b.spin && !b.nod && !b.stroke &&
           !slip && !b.beads.some(d=>d.moving || d.stretch>0)) return;
        const initialRoll=b.roll,initialPitch=b.pitch;
        const loss=Math.exp(-dt*11.8);
        b.dragX=slip>.003 ? b.dragX*loss : 0;
        b.dragY=slip>.003 ? b.dragY*loss : 0;
        for(let k=0;k<steps;k++) {
          b.stroke+=h*(437*(z-b.sink)-20*b.stroke);
          b.spin+=h*(360*(rx-b.roll)-17*b.spin);
          b.nod+=h*(392*(ry-b.pitch)-18*b.nod);
          b.sink=clamp(b.sink+h*b.stroke,-.048,.156);
          b.roll=clamp(b.roll+h*b.spin,-.225,.225);
          b.pitch=clamp(b.pitch+h*b.nod,-.14,.14);
          if(this.renderer) {
            b.indentSpeed+=h*(958*(indent-b.dent)-27*b.indentSpeed);
            b.dent=clamp(b.dent+h*b.indentSpeed,-.043,.16);
            runOff(b,h);
          }
        }
        if(this.renderer && b.held) {
          // Integrate actual rim travel, not distance between input events.
          b.deltaX+=b.roll-initialRoll; b.deltaY+=b.pitch-initialPitch;
          if(b.deltaX*b.deltaX+b.deltaY*b.deltaY>.00094) {
            this.water.rock(i,b.deltaX,b.deltaY);
            b.deltaX=b.deltaY=0;
            for(const d of b.beads) if(!d.pinned) d.moving=true;
          }
        }
        b.swell=clamp(b.stroke*.029,-.028,.048);
        b.flash=Math.max(0,b.flash*(1-dt*5.8)-dt*.08);
        if(!slip && (!b.held || settle>.993) &&
           Math.abs(b.dent-indent)+Math.abs(b.sink-z)+Math.abs(b.roll-rx)+Math.abs(b.pitch-ry)<.0016 &&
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
