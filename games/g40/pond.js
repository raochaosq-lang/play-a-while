// The still landscape is drawn once per resize. Only the transparent surface
// needs to be refreshed while playing. All coordinates are in CSS pixels.
(() => {
  'use strict';
  const tau = Math.PI * 2;
  const clamp = x => Math.max(0, Math.min(1,x));
  function seed(n) {
    return () => { n = (Math.imul(n,1664525) + 1013904223) >>> 0; return n / 4294967296; };
  }
  function fit(canvas, scale) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(scale,0,0,scale,0,0);
    return ctx;
  }
  function oval(c,x,y,w,h,color,angle=0) {
    c.fillStyle = color;
    c.beginPath(); c.ellipse(x,y,w,h,angle,0,tau); c.fill();
  }
  function glow(c,x,y,r,color,flatten=1) {
    c.save(); c.translate(x,y); c.scale(1,flatten);
    const g = c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=g; c.fillRect(-r,-r,r*2,r*2); c.restore();
  }
  function gradient(c,y0,y1,colors) {
    const g = c.createLinearGradient(0,y0,0,y1);
    colors.forEach(([at,color])=>g.addColorStop(at,color));
    return g;
  }
  function path(c,d,color) {
    c.fillStyle=color; c.fill(new Path2D(d));
  }
  function line(c,x1,y1,x2,y2,color,width=1) {
    c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.strokeStyle=color; c.lineWidth=width; c.stroke();
  }
  // Turn the petals around a shallow cup. The side facing the moon is
  // translucent at the tip, the folded base stays in shadow.
  function lotus(c,open,id,tint) {
    c.save();
    c.translate(84,78); c.scale(2.08,2.08);
    const width=.62+.38*open;
    glow(c,0,2,39,'#000913dd',.31);
    const pad=gradient(c,-5,7,[[0,'#657b6b'],[.19,'#325751'],[.68,'#13383a'],[1,'#071d24']]);
    c.beginPath();c.ellipse(-1.7,2,26*width,6.1,-.05,.83,6.77);c.lineTo(0,1);c.fillStyle=pad;c.fill();
    glow(c,0,0,19,'#000c18de',.38);
    for(let j=0;j<4;j++) {
      const side=Math.cos(id+j*5);
      oval(c,side*4,8+j*1.66,(14-j*2.7+side*3)*width,.68,tint+'47',.021*side);
    }
    const petals=[];
    for(let ring=0;ring<3;ring++) {
      const count=12-ring*2;
      for(let i=0;i<count;i++) {
        const a=tau*(i+.41*ring)/count+.257*id;
        const dx=Math.cos(a),dy=Math.sin(a);
        const unfold=clamp((open-ring*.073+dx*.056)/(1-ring*.073));
        const angle=.21+unfold*(.98-ring*.245+.093*Math.sin(a*3+ring));
        const len=(26-ring*3.6)*(1+.091*Math.cos(5*a));
        const reach=len*Math.sin(angle), up=len*Math.cos(angle);
        petals.push({dx,dy,reach,up,depth:dy*reach,wide:6.8-ring*.85,ring});
      }
    }
    petals.sort((a,b)=>a.depth-b.depth);
    let heart=false;
    for(const {dx,dy,reach,up,wide,ring} of petals) {
      if(!heart && dy>0) {
        heart=true;
        oval(c,0,-8,6,4.6,'#ac5f27');
        for(let i=0;i<16;i++) {
          const tx=6.7*Math.sin(i*2.4),ty=-11.8-3.9*Math.cos(i*2.4);
          line(c,0,-5,tx,ty,'#ca772d',.91);
          oval(c,tx,ty,.77,1.18,'#ffe8a2');
        }
        glow(c,0,-11,10,'#ffd47194',.84);
      }
      const tx=dx*reach,ty=dy*reach*.34-up-2;
      const midX=tx*.57,midY=ty*.51+.5;
      const vx=dy*wide*1.45,vy=-dx*wide*.8;
      const g=c.createLinearGradient(.5*dx,2,tx*.97,ty);
      const behind=dy<0;
      g.addColorStop(0,'#331e32');
      g.addColorStop(.39,behind?'#b2635e':'#773c51');
      g.addColorStop(.75,tint);
      g.addColorStop(1,behind?'#fff5d4':'#ffdac3');
      c.beginPath(); c.moveTo(0,.5);
      c.bezierCurveTo(vx*.5+dx*3,vy*.59+1,midX+vx,midY+vy,tx,ty);
      c.bezierCurveTo(midX-vx,midY-vy,-vx*.46+dx*3,-vy*.46+1,0,.5);
      c.fillStyle=g;c.fill();
      // A crease and a narrow highlight roll across the folded petal.
      c.beginPath();c.moveTo(0,.5);
      c.quadraticCurveTo(midX+.14*vx,midY+1,tx,ty);
      c.bezierCurveTo(midX-vx,midY-vy,-vx*.46+dx*3,-vy*.46+1,0,.5);
      c.fillStyle=dx<.2?'#331a3b52':'#f7e7ae37'; c.fill();
      c.beginPath(); c.moveTo(dx*2,0);
      c.quadraticCurveTo(midX+.24*vx,midY+.31*vy,tx,ty);
      c.strokeStyle=ring===2?'#ffefaa52':'#edd4c239';c.lineWidth=.42;c.stroke();
    }
    glow(c,0,-11,8,'#ffc7788c',.71);
    c.restore();
  }
  RainPiano.blossom=(canvas,id,open)=>{
    const colors=['#ff9eaa','#ffb380','#ffabb5','#ffa3c3','#99d8ff','#c8a2fd','#ff9eaa','#faba7b'];
    const c=canvas.getContext('2d');
    c.clearRect(0,0,canvas.width,canvas.height);
    lotus(c,open,id,colors[id]);
  };

  // A small spherical lens used both in free flight and when the liquid
  // bridge breaks. Inversion comes from the far face of the drop.
  function rainLens(scene,gold) {
    const canvas=document.createElement('canvas');
    const n=canvas.width=canvas.height=48;
    const c=canvas.getContext('2d'), tex=c.createImageData(n,n);
    const {data,width,height}=scene;
    for(let i=0;i<n*n;i++) {
      const x=((i%n)+.5)/24-1,y=((i/n|0)+.5)/24-1;
      const t=x*x+y*y;
      if(t>=1) continue;
      const z=Math.sqrt(1-t);
      const u=clamp(.61-.65*x*(1.5-z));
      const v=clamp(.72-.93*y*(1.45-z));
      const p=4*(Math.floor(u*(width-1))+width*Math.floor(v*(height-1)));
      const edge=1/(1+160*(t-.91)**2);
      const sun=1/(1+110*((x+.36)**2+(y+.44)**2));
      const arc=1/(1+170*(y-.58+.71*x*x)**2);
      const flare=302*sun+110*edge+112*arc;
      const a=clamp((data[p+1]*.84+data[p]*.16)/242);
      tex.data[i*4]=gold ? 118+143*a+flare : 7+204*a+flare;
      tex.data[i*4+1]=gold ? 60+164*a+flare : 46+195*a+flare;
      tex.data[i*4+2]=gold ? 9+128*a+flare : 72+166*a+flare;
      tex.data[i*4+3]=255*clamp((1-t)*15);
    }
    c.putImageData(tex,0,0);
    return canvas;
  }

  // Embedded environment art feeds both Canvas and WebGL, also in file://
  // exports. The sky and the lakebed have different vanishing
  // scales. Crop the sky at the top on wide screens, preserving the horizon.
  const plate=document.getElementById('lagoon');
  function landscape(c,w,h,y) {
    const ready=plate.complete && plate.naturalWidth>0;
    const mx=w*.624;
    const skyHeight=w*.5;
    const shortSky=w<=h && y-skyHeight*.56<y*.47;
    const my=shortSky ? y*.5 : y-skyHeight*.56;
    const r=skyHeight*.056;
    if(ready) {
      const width=plate.naturalWidth, height=plate.naturalHeight;
      const far=height*.2565, shallow=height*.512;
      const depth=h-y, band=Math.round(depth*.177);
      // On tall phones use the dark upper canopy to fill the extra
      // height. Preserve the aspect ratio of the moon and boat.
      if(shortSky) {
        // Keep the moon below the audio controls without squashing the disc.
        const top=Math.round(my-.15*skyHeight), bottom=Math.round(my+.15*skyHeight);
        c.drawImage(plate,0,0,width,far*.29,0,0,w,top);
        c.drawImage(plate,0,far*.29,width,far*.30,0,top,w,bottom-top);
        c.drawImage(plate,0,far*.59,width,far*.41,0,bottom,w,y-bottom);
      } else {
        const canopy=y>skyHeight ? Math.round(y-.75*skyHeight) : 0;
        if(canopy) c.drawImage(plate,0,0,width,far*.25,0,0,w,canopy);
        const crop=canopy ? .25 : 1-y/skyHeight;
        c.drawImage(plate,0,far*crop,width,far*(1-crop),0,canopy,w,y-canopy);
      }
      c.drawImage(plate,0,far,width,shallow-far,0,y,w,band);
      // In very wide views crop the foreground along with the sky. Keep a
      // little incident moonlight in the shadows on the submerged stones.
      const bottom=(height-shallow)*Math.min(1,1.12*h/w);
      c.drawImage(plate,0,shallow,width,bottom,0,y+band,w,depth-band);
      const exposure=document.createElement('canvas');
      exposure.width=Math.min(768,c.canvas.width);
      exposure.height=Math.min(1024,c.canvas.height);
      const light=exposure.getContext('2d');
      light.drawImage(c.canvas,0,0,exposure.width,exposure.height);
      light.globalCompositeOperation='destination-in';
      const ramp=gradient(light,0,exposure.height,[[0,'#0000'],[(y+.52*band)/h,'#0000'],[(y+1.19*band)/h,'#0006'],[.86,'#0009'],[1,'#0000']]);
      light.fillStyle=ramp;light.fillRect(0,0,exposure.width,exposure.height);
      c.globalCompositeOperation='screen';
      c.drawImage(exposure,0,0,w,h);
      c.globalCompositeOperation='source-over';
    } else {
      c.fillStyle=gradient(c,0,h,[[0,'#071829'],[y/h,'#385160'],[y/h+.06,'#102d39'],[1,'#06141a']]);
      c.fillRect(0,0,w,h);
      glow(c,mx,my,r*4,'#fff8d943');
      oval(c,mx,my,r,r,'#f3e8d2');
      glow(c,mx,y,r*5,'#ffeac154',.18);
    }
    const shade=gradient(c,h*.75,h,[[0,'#030f1800'],[1,'#010e19c9']]);
    c.fillStyle=shade;c.fillRect(0,h*.75,w,h*.25);

    const sample=document.createElement('canvas');
    sample.width=384;sample.height=384;
    const ctx=sample.getContext('2d',{willReadFrequently:true});
    const split=c.canvas.height*y/h;
    ctx.drawImage(c.canvas,0,0,c.canvas.width,split,0,0,384,192);
    const scene=ctx.getImageData(0,0,384,192);
    ctx.drawImage(c.canvas,0,split,c.canvas.width,c.canvas.height-split,0,0,384,384);
    const refraction=ctx.getImageData(0,0,384,384);

    // Register twinkling speculars on actual bright points of the reflected
    // moon instead of drifting dots in front of the camera.
    const glints=[];
    for(let j=1;j<65;j++) {
      let best=54, at=-1;
      for(let i=175;i<305;i++) {
        const v=refraction.data[(i+j*384)*4+1];
        if(v>best) { best=v; at=i; }
      }
      if(at!==-1) glints.push({x:w*(at+.5)/384,y:y+(h-y)*(j+.5)/384,w:best/57});
    }
    return {mx,my,radius:r,glints,scene,refraction,lenses:[rainLens(scene,false),rainLens(scene,true)]};
  }

  // A curved spine tapers into two translucent tail lobes. Flanks, markings
  // and dorsal highlight follow the same bend as the tail changes direction.
  function koi(c,x,y,s,angle,t,gold) {
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(s,s);
    const tail=Math.sin(t)*7.8, fin=6.4+Math.sin(t+.6)*1.4;
    const wave=Math.sin(t-.83)*1.8;
    const milk=gold?'#fce9ba':'#e2f5f0', red=gold?'#f57926':'#dd5934';
    c.fillStyle=gold?'#ffcd76a2':'#c5f8ff9a';
    c.beginPath(); c.moveTo(-16,tail*.52);
    c.quadraticCurveTo(-19,tail,-32,tail-7);
    c.quadraticCurveTo(-30,tail,-24,tail+.4);
    c.quadraticCurveTo(-27,tail+3,-32,tail+7);
    c.quadraticCurveTo(-22,tail+6,-16,tail*.52); c.fill();
    for(let k=-1;k<=1;k+=2) {
      for(let j=1;j<4;j++) line(c,-18,tail*.55,-25-j,tail+j*k*1.8,'#fff1c154',.39);
      c.beginPath(); c.moveTo(6,2*k);c.bezierCurveTo(2,fin*k,-3,(fin+5)*k,-6,(fin+2)*k);
      c.quadraticCurveTo(-6,fin*k,-1,k); c.fill();
      line(c,4,k*3,-4,k*(fin+1),'#f6f7df8d',.7);
    }
    c.beginPath(); c.moveTo(13,0);
    c.bezierCurveTo(12,-10,-4,wave-5,-20,tail*.5-.99);
    c.lineTo(-20,tail*.5+.99);
    c.bezierCurveTo(-7,wave+3.2,11,11,13,0);
    const side=gold?'#863e13':'#285970';
    c.fillStyle=gradient(c,-5.8,5.8,[[0,side],[.31,milk],[.62,milk],[1,side]]);
    c.fill(); c.save(); c.clip();
    oval(c,6,-.6,3.9,3.1,red,.22);
    oval(c,3.1,-2.6,2.1,1.81,red,.38);
    oval(c,-3,wave*.31-.88,2.7,3.6,red,.66);
    oval(c,-6,wave*.49+1.2,2.6,1.8,red,.14);
    oval(c,-11,tail*.18-.5,2,1.54,red,.14);
    for(let j=0;j<15;j++) {
      const u=j/15;
      const h=wave*u+tail*u*u*.17;
      oval(c,4-j,h+(j%3-1)*1.8,.51,.24,'#ffffdc8e',-.22);
    }
    c.beginPath(); c.moveTo(4,0);c.quadraticCurveTo(-7,wave,-16,tail*.41);
    c.strokeStyle='#fffbd796'; c.lineWidth=.64;c.stroke();
    c.restore();
    for(let k=-1;k<=1;k+=2) {
      oval(c,10,2.9*k,1.08,.91,'#d29b4d');
      oval(c,10,2.9*k,.77,.74,'#07151b');
      oval(c,10.23,2.9*k-.26,.2,.2,'#fcffff');
    }
    c.restore();
  }

  // The lantern body has two folded sides and a bright, open base. Its
  // profile and illumination are constant, so bake them once for the duet.
  const paper=(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=160;
    const c=canvas.getContext('2d');
    c.translate(80,80); c.scale(3,3);
    glow(c,0,1,26,'#ff972967');glow(c,0,1,12,'#ffa72f72');
    c.beginPath(); c.moveTo(-5.8,-8.2);
    c.bezierCurveTo(-5,-11.2,4,-11.7,6,-8.2);
    c.quadraticCurveTo(7,-4,3.94,6.38);
    c.quadraticCurveTo(0,8.2,-4.3,6.52);
    c.quadraticCurveTo(-6.55,1.2,-5.8,-8.2);
    c.fillStyle=gradient(c,-10,7,[[0,'#e56732'],[.44,'#ffae41'],[.8,'#ffdf75'],[1,'#ffb443']]);
    c.fill();
    path(c,'M-5.7 -8 L-3.5 -9 L-2.2 6.8 L-4.3 6.4 Q-6.1 0 -5.7 -8','#9b241e6b');
    path(c,'M3.4 -9 L6 -8 Q7 -4 3.94 6.38 L2.2 6.8Z','#b42e197c');
    line(c,-3.6,-9,-2.2,6.65,'#ffe69194',.35);
    line(c,3.3,-9,2.2,6.4,'#fff3ad84',.34);
    oval(c,0,6.1,4.17,1.18,'#a05525');
    oval(c,0,5.99,3.71,.84,'#ffe998');glow(c,0,4,6,'#fffaddf9');
    path(c,'M0 6 Q-2.4 4 .56 -.26 Q2.4 5 0 6','#ffffea');
    return canvas;
  })();
  function lantern(c,x,y,s,tilt=0) {
    c.save(); c.translate(x,y);c.rotate(tilt);
    c.drawImage(paper,-26*s,-26*s,52*s,52*s);
    c.restore();
  }

  // Software fallback for unavailable or lost WebGL. Bake the view through
  // a curved body once per layout, sampling the same sky and underwater bed.
  function polish(canvas,scene,bed,id,shape,w,h,y) {
    const width=canvas.width=256,height=canvas.height=168;
    const c=canvas.getContext('2d'), image=c.createImageData(width,height);
    const rgb=RainPiano.notes[id].color.match(/\w\w/g).map(v=>parseInt(v,16)/255);
    const rand=seed(520+id*17);
    const cx=shape.x/w, cy=(shape.y-y)/(h-y), sx=shape.rx/w, sy=shape.ry/(h-y);
    const beam=(d,k)=>1/(1+k*d*d);
    for(let j=0;j<height;j++) {
      const v=(j+.5)/84-1;
      for(let i=0;i<width;i++) {
        const u=(i+.5)/128-1+.08*v*Math.sin(id+1);
        const r=u*u+v*v, z=Math.sqrt(Math.max(0,1-r));
        const rim=beam(r-.79,93);
        const light=beam(u-.49+.06*id,113)*beam(v+.48-u*u*.08,331);
        const side=beam(v-.62+.31*u*u,840);
        const q=1.8*z-.56;
        const b=4*((clamp(cx+u*q*sx)*(bed.width-1)|0)+(clamp(cy+v*q*sy)*(bed.height-1)|0)*bed.width);
        const a=4*((clamp(.47+u*.64)*(scene.width-1)|0)+(clamp(.85+v*1.47+u*u*.28)*(scene.height-1)|0)*scene.width);
        const dst=4*(j*width+i);
        for(let k=0;k<3;k++) {
          const body=(bed.data[b+k]*2.36+53*z+29*side)*rgb[k]**2;
          const sky=scene.data[a+k]*(.37+.51*clamp(-v*3));
          image.data[dst+k]=(body+sky)*(.46+.5*z+.26*rim)+light*224+side*38+rim*18;
        }
        image.data[dst+3]=255;
      }
    }
    c.putImageData(image,0,0);
    for(let n=0;n<33;n++) {
      const a=rand()*tau,r=.61+rand()*.31;
      const x=128+116*r*Math.cos(a),z=83+73*r*Math.sin(a);
      const s=.36+rand()**4*1.6;
      oval(c,x,z,s,s,'#eaffff77');
    }
  }

  class Pond {
    constructor(stage, motion) {
      this.lake=document.querySelector('#lake');
      this.overlay=document.querySelector('#weather');
      this.motion=motion;
      this.stage=stage;
      this.bed=new RainPiano.KeyBed(stage,motion);
      this.bed.onFallback=()=>this.polish();
      this.bed.onLift=(id,b)=>this.ring(id,{kind:'lift',x:b.x,y:b.y});
      this.waves=[]; this.floats=[]; this.lastShow=-10000;
      this.refresh=()=>this.resize();
      this.observer=new ResizeObserver(this.refresh);
      this.observer.observe(this.lake);
      this.motion.addEventListener('change',this.refresh);
      this.loaded=()=>{
        if(!this.w || !this.h) return;
        this.scene();
        const {water,renderer,bodies,shapes}=this.bed;
        water.sample();
        renderer?.upload(this.lake,this.y/this.h);
        renderer?.draw(bodies,shapes,water);
        if(!renderer) this.polish();
        this.paint(performance.now());
      };
      if(!plate.complete) plate.addEventListener('load',this.loaded,{once:true});
      // The observer also delivers an initial size notification.
      this.resize();
    }
    resize() {
      const w=this.lake.clientWidth,h=this.lake.clientHeight;
      if(!w || !h) return;
      if(w===this.w && h===this.h && this.still===this.motion.matches) return;
      this.still=this.motion.matches;
      this.w=w; this.h=h;
      const dpr=Math.min(2,window.devicePixelRatio||1);
      const y=this.y=Math.round(h*parseFloat(getComputedStyle(this.lake).getPropertyValue('--horizon'))/100);
      this.scene();
      this.bed.resize(this.lake,y/h);
      if(!this.bed.renderer) this.polish();
      this.ctx=fit(this.overlay,Math.min(dpr,1.55));
      this.waves.length=0; this.last=[];
      const rand=seed(55);
      this.rain=Array.from({length:Math.min(130,Math.round(w*.067+18))},()=>({
        x:rand()*w,y:y+(h-y)*rand()*.95,at:rand(),speed:1.3+rand()*1.7,size:rand()
      }));
      this.paint(performance.now());
    }
    scene() {
      const {w,h,y}=this;
      const {refraction,lenses,mx,my,radius,glints,scene}=landscape(fit(this.lake,Math.min(2,devicePixelRatio||1)),w,h,y);
      Object.assign(this,{mx,my,radius,glints,sky:scene});
      this.bed.water.reflection=refraction;
      this.bed.water.lenses=lenses;
      for(const button of this.stage.buttons) {
        for(const drop of button.querySelectorAll('.rain-drop,.return-drop')) {
          const lens=drop.firstElementChild || drop.appendChild(document.createElement('canvas'));
          lens.width=lens.height=48;
          lens.getContext('2d').drawImage(lenses[+drop.classList.contains('return-drop')],0,0);
        }
      }
    }
    polish() {
      this.lenses=this.stage.buttons.map((button,id)=>{
        const surface=button.querySelector('.lens');
        polish(surface,this.sky,this.bed.water.reflection,id,this.bed.shapes[id],this.w,this.h,this.y);
        return surface;
      });
    }
    ring(id,gesture,playing=false) {
      if(this.motion.matches) return;
      const g=this.bed.shapes[id], at=performance.now();
      if(this.bed.renderer) this.bed.water.pulse(id,gesture);
      const rain=!!gesture.echo, lift=gesture.kind==='lift';
      const color=lift ? '#9bd9de' : rain ? '#ffda8c' : '#82f3f2';
      // Show the path under the fingers, then trace the same path in gold.
      // A tap in the duet joins the most recent rain note to the blossom.
      let previous;
      for(let i=this.waves.length-1;i>=0;i--) {
        if(!this.waves[i].lift && this.waves[i].echo===(playing || rain)) { previous=this.waves[i]; break; }
      }
      const from=!lift && previous && previous.id!==id && at-previous.at<920
        ? {x:previous.x,y:previous.y,color:previous.color} : null;
      const crowded=previous && at-previous.at<160;
      const power=lift ? .43 : (gesture.kind==='glide' ? .71 : gesture.kind==='rain' ? .78 : 1)
        * (crowded ? .77 : 1);
      const x=g.x+(gesture.x || 0)*g.rx*.19, y=g.y+(gesture.y || 0)*g.ry*.23;
      const v={id,x,y,lift,r:g.rx,ry:g.ry,at,color,echo:rain,from,power,reached:1<<id};
      if(this.waves.length>=16) this.waves.shift();
      this.last[id]=v;
      this.waves.push(v);
    }
    thread(c,v,age) {
      const a=v.from, dx=v.x-a.x, dy=v.y-a.y;
      const d=Math.hypot(dx,dy);
      if (d<1 || age>820) return;
      const curve=Math.min(v.r*1.1,d*.36);
      const cx=a.x+dx*.5+curve*dy/d,cy=a.y+dy*.5-curve*dx/d;
      const fade=(1-age/820)**1.4*v.power;
      const blend=c.createLinearGradient(a.x,a.y,v.x,v.y);
      blend.addColorStop(0,a.color);
      blend.addColorStop(.52,'#fffee8');
      blend.addColorStop(1,v.color);
      c.strokeStyle=blend;
      c.beginPath(); c.moveTo(a.x,a.y); c.quadraticCurveTo(cx,cy,v.x,v.y);
      c.lineWidth=3; c.globalAlpha=fade*.09; c.stroke();
      c.lineWidth=.72; c.globalAlpha=fade*.57; c.stroke();
      for(let n=0;n<3;n++) {
        const t=(n+age/440)%3/3, u=1-t;
        const x=a.x*u*u+2*cx*u*t+v.x*t*t;
        const y=a.y*u*u+2*cy*u*t+v.y*t*t;
        oval(c,x,y,1.4,.75,'#fafff8');
      }
    }
    // The submerged part of the stone appears in broken slivers. The nearest
    // impact stirs the mirror, which settles sooner than the spreading wave.
    reflections(c,t,now) {
      this.stage.geometry.forEach(({x,y,rx,ry},id)=>{
        const lens=this.lenses[id];
        const v=this.last[id];
        const kick=v ? clamp(1-(now-v.at)/840) * v.power : 0;
        const phase=v ? (now-v.at)*.015 : 0;
        const drift=Math.sin(t*1.41+id)*1.1;
        const bottom=y+ry*1.01;
        for(let i=0;i<7;i++) {
          const z=i/7;
          const wiggle=Math.sin(i*2.7+t*1.65+id)*(.6+z);
          const spread=Math.sin(phase-i*1.65)*kick;
          const half=rx*(.4+z*.4+wiggle*.08);
          const dx=drift+wiggle+spread*6;
          const dy=ry*(.015+z*.41)+spread*1.35;
          c.globalAlpha=(1-z)**1.4*(.22+.22*kick);
          c.drawImage(lens,50,150-i*16,156,12,x-half+dx,bottom+dy,2*half,ry*.043);
          if(i===1 || i===4) {
            c.globalAlpha*=1.35;
            const a=x-half*.77+dx;
            line(c,a,bottom+dy,a+half*(.78+.12*wiggle),bottom+dy,'#f3ffff',.74);
          }
        }
      });
      c.globalAlpha=1;
    }
    // Contact shadows track the rolling shoulder, below the water mesh.
    rims(c) {
      const shine=this.bed.bodies;
      this.bed.shapes.forEach(({x,y,rx,ry},id)=>{
        const b=shine[id];
        const lift=b.sink*ry;
        const cy=y+ry*.154+lift*.42;
        const cx=x+b.roll*rx*.072;
        c.globalAlpha=1;
        glow(c,cx,cy+ry*.38,rx*1.46,'#010911c9',ry/rx*.82);
        c.save();
        c.translate(cx,cy);
        c.scale(rx,ry);
        const shade=c.createRadialGradient(.025,.18,.77,.025,.18,1.2);
        shade.addColorStop(0,'#000407f9');
        shade.addColorStop(.40,'#00090ebf');
        shade.addColorStop(1,'#00080e00');
        c.fillStyle=shade;c.fillRect(-1.28,-1.2,2.56,2.65);
        c.restore();
      });
      c.globalAlpha=1;
    }
    wave(c,v,age) {
      const p=clamp(age/1220);
      const energy=(1-p)**2.35*v.power;
      // The back lip and foreground lip have distinct arcs of reflected light.
      const crest=.91+2.7*(1-Math.exp(-p*2.14));
      if(this.bed.renderer) return;
      this.bed.transmit(v,crest);
      const width=v.r*crest;
      const height=v.ry*crest*.91;
      const b=v.y+.18*v.ry;
      const lip=(scale,lo,hi,color,alpha,weight)=>{
        c.beginPath();
        c.ellipse(v.x,b,width*scale,height*scale,0,lo,hi);
        c.globalAlpha=energy*alpha;
        c.strokeStyle=color; c.lineWidth=weight; c.stroke();
      };
      if(p<.52 && !v.lift) {
        c.globalAlpha=energy*(1-p/.52);
        glow(c,v.x,b,width*1.45,v.color+'83',height/width);
      }
      if(v.lift) {
        lip(.94,.2,2.9,'#092035',.84,1.9);
        lip(.966,-.28,3.39,'#d6ffff',.94,1.16);
        lip(1.02,1.48,3.85,'#a6ffff',.53,.8);
        return;
      }
      lip(1,0,tau,v.color,.42,1.05);
      lip(1,.31+p,2.35-.36*p,'#f6ffff',.62,1.38);
      lip(.985,3.21+p,4.6+p,v.color,.66,1.15);
      lip(.945,.5,2.79,'#0f5264',.45,1.45);
      if(v.echo) {
        lip(.88,.89,3.75,'#fff9d2',.5,1.1);
        lip(.89,4.62,6.42,'#fff1b4',.52,1.1);
      }
    }
    light(now) {
      if (now-this.lastShow<7000) return;
      this.lastShow=now;
      this.floats=Array.from({length:this.w<650?12:21},(_,i)=>({
        at:now+i*122,x:.04+(i*.374)% .9,s:.41+(i*.511)% .83
      }));
      if (this.motion.matches) this.paint(now);
    }
    paint(now) {
      const {w,h,ctx:c,y,mx,radius:r}=this;
      const still=this.motion.matches;
      const t=still ? 1.52 : now/1000;
      const show=now-this.lastShow;
      const warmth=still ? 0 : clamp(show/650)*clamp((7200-show)/1800);
      c.clearRect(0,0,w,h);
      if(warmth>0) {
        c.globalAlpha=warmth*.31;
        glow(c,mx,this.my,Math.min(r*5,h*.25),'#ffc25268');
        glow(c,mx,y,Math.min(r*6,h*.25),'#ffcd5b5f',.37);
        c.globalAlpha=1;
      }
      for (const drop of this.rain) {
        const p=(t/drop.speed+drop.at)%1;
        const k=drop.size;
        if(p<.45) {
          const a=drop.y*(p/.45);
          const x=drop.x+(drop.y-a)*.115;
          line(c,x,a,x+1.1+k,a-7-k*11,'#c8ebf732',.36+k*.44);
        } else {
          const life=(p-.45)/.55, radius=(4+k*20)*(life**.64);
          c.strokeStyle='#d0e6f4'; c.lineWidth=.61; c.globalAlpha=(1-life)*.34;
          c.beginPath(); c.ellipse(drop.x,drop.y,radius,radius*.31,0,0,tau); c.stroke();
          if(life<.26) oval(c,drop.x,drop.y-life*10,1.1,1.5,'#c1f4ff');
          c.globalAlpha=1;
        }
      }
      for(const spot of this.glints) {
        const f=Math.cos(t*3.2+spot.x+spot.y);
        c.globalAlpha=.22*(1+f);
        oval(c,spot.x,spot.y,spot.w*(1+f*.4),.32,'#ffecd4');
      }
      // Swimming paths extend behind the keys, changing depth as the fish turn.
      const s=Math.min(1.65,w/335,h/460);
      for(let i=0;i<2;i++) {
        const q=t*(i===0?.27:-.25)+i*2.8+.86;
        const a=w>h?w*.23:w*.34, b=(h-y)*.208;
        const x=w*.5+Math.cos(q)*a, z=y+(h-y)*.43+Math.sin(q*2)*b;
        const angle=Math.atan2(2*b*Math.cos(q*2),-a*Math.sin(q)) + i*Math.PI;
        c.globalAlpha=.143+.068*Math.sin(q*3)+warmth*.112;
        koi(c,x,z,s*(1-i*.12),angle,t*4+i,i===0);
      }
      c.globalAlpha=1;
      // Re-use two prominent lantern positions as moving light sources.
      const glass=this.bed.renderer;
      if(glass) {
        const lights=glass.lamps;
        const fading=lights[2]>0 || lights[5]>0;
        lights.fill(0);
        if(!still && this.floats.length) {
          for(let k=0;k<2;k++) {
            const l=this.floats[1+2*k];
            const p=(now-l.at)/5700;
            if(p<=0 || p>=1) continue;
            lights[k*3]=l.x+Math.sin(7*l.x+p*4)*.04;
            lights[k*3+1]=.84*p-.02;
            lights[k*3+2]=l.s*clamp(p*7)*clamp((1-p)*5);
          }
        }
        // The glass is normally cached when the pond settles. The last
        // reflections fade at just 10 Hz if the keys are already at rest.
        if(fading && !this.bed.active && !this.bed.water.until && !this.bed.water.spray.length &&
          (now-(this.lastLamp||0)>100 || !(lights[2] || lights[5]))) {
          glass.draw(this.bed.bodies,this.bed.shapes,this.bed.water);
          this.lastLamp=now;
        }
      }
      this.bed.step(now);
      if(this.bed.renderer) { this.rims(c); this.bed.water.paint(c,now,this.last); }
      else this.reflections(c,t,now);
      if(still) {
        // Hold a quiet tableau after the response, without ascending lights.
        for (const l of this.floats) lantern(c,l.x*w,y*(.44+.42*l.s),l.s*.78);
        return;
      }
      this.waves=this.waves.filter(v=>now-v.at<1220);
      for(const v of this.waves) {
        const age=Math.max(0,now-v.at);
        if(v.from) this.thread(c,v,age);
        this.wave(c,v,age);
      }
      for(const l of this.floats) {
        const p=(now-l.at)/5700;
        if(p<0 || p>1) continue;
        c.globalAlpha=clamp(p*7)*clamp((1-p)*5);
        const x=w*l.x+Math.sin(7*l.x+p*4)*w*.04;
        const z=y*(1.02-p*.84);
        lantern(c,x,z,l.s*Math.min(.81,y/194),.096*Math.sin(t*1.94+11*l.x));
        const brightness=c.globalAlpha*(1-p*.69);
        const surface=y+3+(y-z)*.24;
        c.globalAlpha=brightness*.32;
        glow(c,x,surface,11,'#ffd574cc',1.36);
        for(let i=0;i<8;i++) {
          const sway=Math.sin(t*1.81+i*5.76+l.x*14);
          const tilt=Math.sin(i*4.2+x*.144);
          const b=surface+i*1.86+sway;
          c.globalAlpha=brightness*(1-i/8)*(.39+tilt*.3);
          oval(c,x+3.6*sway+3.3*tilt,b,(2.66+1.57*tilt)*l.s,.36+.16*sway,'#ffe4a1',sway*.084);
        }
      }
      c.globalAlpha=1;
      if(show>7600 && this.floats.length) this.floats.length=0;
    }
    destroy() {
      plate.removeEventListener('load',this.loaded);
      this.observer.disconnect();
      this.motion.removeEventListener('change',this.refresh);
    }
  }
  window.RainPiano.Pond=Pond;
})();
