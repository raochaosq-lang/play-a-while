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
  function glint(c,x,y,r,color) {
    c.beginPath();
    c.moveTo(x,y-r); c.quadraticCurveTo(x,y,x+r*.71,y);
    c.quadraticCurveTo(x,y,x,y+r); c.quadraticCurveTo(x,y,x-r*.71,y);
    c.quadraticCurveTo(x,y,x,y-r); c.fillStyle=color; c.fill();
  }

  // A covered skiff with a bamboo spar, lamp and its broken reflection.
  function skiff(c,x,y,s,random) {
    c.save(); c.translate(x,y); c.scale(s,s);
    for (let i=0;i<46;i++) {
      const d=random()*random()*63;
      line(c, -45+random()*24-d*.13, d, -24+random()*9+d*.13, d, '#ffca7744',random()*1.5);
    }
    glow(c,-31,7,36,'#fc9f3b89',.55);
    oval(c,1,2,68,4,'#0a30449e');
    line(c,-71,2,71,2,'#ffdf9455');
    path(c,'M-57 -10 Q-22 -4 33 -8 L55 -12 Q47 0 36 1 L-42 1 Q-53 -3 -57 -10Z','#0c1e30');
    path(c,'M-56 -10 Q0 -5 55 -12 Q10 -3 -43 -7Z','#dba162');
    path(c,'M-15 -7 Q-14 -36 7 -34 L23 -33 Q37 -30 38 -8Z','#102032');
    path(c,'M-15 -7 Q-15 -36 10 -33 Q-5 -34 -4 -7Z','#bc7746');
    path(c,'M-14 -7 Q-11 -29 -4 -27 Q-7 -20 -7 -7Z','#ffcd75');
    path(c,'M-20 -14 Q-12 -39 10 -35 L25 -34 Q34 -33 40 -13 Q31 -33 18 -32 L1 -32 Q-14 -31 -17 -13Z','#1a3448');
    for(let i=1;i<=5;i++) {
      c.beginPath(); c.moveTo(-6+i*6,-32); c.quadraticCurveTo(-12+i*6,-25,-9+i*6,-9);
      c.strokeStyle='#65757a89'; c.stroke();
    }
    line(c,-24,-6,-28,-42,'#102236',2); line(c,-32,-37,-24,-38,'#102236',1.5);
    line(c,-32,-37,-32,-30,'#122034');
    glow(c,-32,-24,33,'#ff8e2ad1'); glow(c,-9,-14,25,'#ffad3f73');
    oval(c,-32,-24,5,7,'#ffaf43'); oval(c,-32,-24,3,6,'#fff3b5');
    line(c,39,-14,68,6,'#142738',2);
    c.restore();
  }

  // A petal is a curved blade in a tilted corolla. Rotate each blade out of
  // the bud around its base, then project it and draw the near petals last.
  function lotus(c,x,y,scale,open,tint) {
    c.save();
    c.translate(x,y); c.scale(scale,scale);
    const width=.65+.35*open;
    oval(c,0,4,32*width,6.6,'#061f2e81');
    glow(c,-1,-4,36,'#ffcc7d68',.57);
    c.beginPath(); c.ellipse(0,3,35*width,7,.01,.18,3.65);
    c.strokeStyle='#ffedbecc'; c.lineWidth=.84; c.stroke();
    c.fillStyle=gradient(c,1,8,[[0,'#5eae87'],[1,'#195455']]);
    c.beginPath();c.ellipse(-1.7,2,27*width,6.6,-.05,.83,6.77);c.lineTo(0,1);c.fill();
    c.lineWidth=.7; c.strokeStyle='#9ce4ad';c.stroke();
    line(c,-12,10,12,10,tint+'9a',1.7);line(c,-4,12,18,12,tint+'58',1.1);
    const petals=[];
    for(let ring=0;ring<3;ring++) {
      const count=11-ring*2;
      for(let i=0;i<count;i++) {
        const a=tau*(i+.32*ring)/count+.12;
        const dx=Math.cos(a),dy=Math.sin(a);
        const unfold=clamp((open-ring*.094+dx*.036)/(1-ring*.094));
        const angle=.21+unfold*(1.03-ring*.31+.09*Math.sin(a*3));
        const len=(28-ring*4)*(1+.07*Math.cos(5*a));
        const reach=len*Math.sin(angle), up=len*Math.cos(angle);
        petals.push({dx,dy,reach,up,depth:dy*reach,wide:5.5-ring*.73});
      }
    }
    petals.sort((a,b)=>a.depth-b.depth);
    let heart=false;
    for(const {dx,dy,reach,up,wide} of petals) {
      if(!heart && dy>0) {
        heart=true;
        oval(c,0,-7,7.5,4.6,'#ffa548');
        for(let i=0;i<13;i++) {
          const tx=8*Math.sin(i*2.4),ty=-11.4-3.2*Math.cos(i*2.4);
          line(c,0,-3,tx,ty,'#ffcc65',.91);
          oval(c,tx,ty,1.08,1.38,'#fff1aa');
        }
        glow(c,0,-10,13,'#fffabcb7',.84);
      }
      const tx=dx*reach,ty=dy*reach*.41-up;
      const midX=tx*.59,midY=ty*.61+2.9;
      const vx=dy*wide*1.48,vy=-(dx*.67+.38)*wide;
      const petal=gradient(c,3,Math.min(-5,ty),[[0,'#a13364'],[.47,tint],[.84,'#ffe3c8'],[1,'#fffce7']]);
      c.beginPath(); c.moveTo(0,0);
      c.quadraticCurveTo(midX+vx,midY+vy,tx,ty);
      c.quadraticCurveTo(midX-vx,midY-vy,0,0);
      c.fillStyle=petal;c.fill();
      c.strokeStyle='#fffada9c'; c.lineWidth=.5; c.stroke();
      c.beginPath();c.moveTo(0,0);
      c.quadraticCurveTo(midX,midY+1.6,tx,ty);
      c.quadraticCurveTo(midX-vx,midY-vy,0,0);
      c.fillStyle=dy>.15?'#89245640':'#fff4d945'; c.fill();
    }
    glow(c,0,-9,10,'#ffec92cf',.74);
    c.restore();
  }
  RainPiano.blossom=(canvas,id,open)=>{
    const colors=['#ff9eaa','#ffb380','#ffabb5','#ffa3c3','#99d8ff','#c8a2fd','#ff9eaa','#faba7b'];
    const c=canvas.getContext('2d');
    c.clearRect(0,0,canvas.width,canvas.height);
    lotus(c,84,82,2.12,open,colors[id]);
  };

  function lily(c,x,y,r,angle,flower) {
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(r,r*.5);
    oval(c,0,.14,1.15,1,'#021c2c9c');
    c.beginPath(); c.moveTo(.08,0); c.arc(0,0,1,.3,tau-.05); c.closePath();
    c.fillStyle=gradient(c,-1,1,[[0,'#428285'],[.33,'#206163'],[1,'#0b444c']]); c.fill();
    c.strokeStyle='#71bdb575'; c.lineWidth=.7/r; c.stroke();
    for(let i=.36;i<tau;i+=.42) {
      line(c,.04,0,.94*Math.cos(i),.94*Math.sin(i),'#a6dcb227',.55/r);
    }
    oval(c,-.33,-.37,.075,.09,'#b2e9dfaa'); oval(c,-.2,-.28,.03,.045,'#eefef7');
    c.restore();
    if(flower) lotus(c,x,y-2,r*.031,1,'#ffa9be');
  }

  function willow(c,x,y,size,side,random) {
    c.save(); c.translate(x,y); c.scale(side*size,size);
    path(c,'M-7 6 Q50 5 111 -33 L94 -33 Q45 -5 -7 -7Z','#081e32');
    for(let j=0;j<17;j++) {
      const u=j*6+random()*4;
      const length=(118-u*.87)*(.51+.55*random());
      c.beginPath(); c.moveTo(u,-u*.37); c.quadraticCurveTo(u+18,10,u+6,length);
      c.strokeStyle='#0d2939'; c.lineWidth=.8; c.stroke();
      for(let i=0;i<length;i+=4.5+random()*3) {
        const k=i/length, a=u+21*k-15*k*k;
        c.save(); c.translate(a,i); c.rotate((random()-.45)*1.3);
        path(c,'M0 0 Q5 5 -1 16 Q0 9 0 0',random()>.45?'#0a2a39':'#123b45');
        c.restore();
      }
    }
    c.restore();
  }

  function landscape(c,w,h,y,mx,my,r) {
    const random=seed(817);
    c.fillStyle=gradient(c,0,h,[[0,'#0b1934'],[y/h*.51,'#27466b'],[y/h*.95,'#77a4ad'],
      [y/h,'#397b8a'],[y/h+.12,'#155164'],[.67,'#0d3d50'],[.84,'#0c3043'],[1,'#061a2c']]);
    c.fillRect(0,0,w,h);
    glow(c,mx,my,r*6,'#ffefb646');
    glow(c,mx,my,r*2.4,'#ffe6aa61');
    for(let i=0;i<w*.28;i++) {
      const a=random()*w, b=random()*y*.84;
      oval(c,a,b,.4+random()*.7,.4+random()*.5,random()<.25?'#ffefcda1':'#d7f2ff64');
      if(random()<.045) glint(c,a,b,2+random()*1.5,'#fff0c2c4');
    }
    glow(c,mx,my,r*1.35,'#ffe4a8cb');
    oval(c,mx,my,r,r,gradient(c,my-r,my+r,[[0,'#fffde7'],[.62,'#ffedbb'],[1,'#ffd493']]));
    for(let i=0;i<98;i++) {
      const a=random()*tau,d=random()*r*.88,q=r*(.01+random()*.12);
      oval(c,mx+Math.cos(a)*d,my+Math.sin(a)*d,q,q,random()<.5?'#fab78424':'#fffadd59');
    }
    for(let i=0;i<24;i++) {
      const a=random()*w,b=y*(.34+.6*random());
      glow(c,a,b,(.4+random())*y,'#c1dbea23',.025+random()*.07);
    }
    // Ridgelines fade as they approach the opening below the moon.
    const layers=[['#455d7a','#6c95a3'],['#2b4e68','#547e8b'],['#173854','#335a6b'],['#0a243d','#13394c']];
    layers.forEach(([top,bottom],j)=>{
      const shore=y*(.92+j*.027);
      const ridge=(x)=>{
        const k=x/w, a=x/y*4.1+j*19;
        const peaks=.15+.11*Math.sin(a*1.83)+.14*Math.sin(a*3.1+j)+.044*Math.cos(a*8.3)+.022*Math.sin(a*23);
        const ridgeHeight=Math.max(0,(.33+peaks+Math.abs(k-.57)*.45)*clamp(Math.abs(k-.56)*2.3+.45-j*.25)-.035-j*.029);
        const valley=clamp((Math.abs(x-mx)-r*.6)/(r*1.85));
        return shore-y*Math.min(ridgeHeight,.105+.73*valley+.045*Math.sin(a*2.7)+.025*Math.cos(a*6));
      };
      c.beginPath(); c.moveTo(0,shore);
      for(let x=0;x<=w+2;x+=2) c.lineTo(x,Math.min(shore,ridge(x)+random()*2));
      c.lineTo(w,shore); c.closePath(); c.fillStyle=gradient(c,shore-y*.39,shore,[[0,top],[1,bottom]]); c.fill();
      if(j>=2) {
        for(let x=0;x<w;x+=2) {
          const b=ridge(x),height=random()*Math.min(y*.108,(shore-b)*.41);
          if(height<1) continue;
          c.fillStyle=top; c.fillRect(x,b-height,1,height);
          for(let t=0;t<5;t++) {
            const spread=height*(.055+t*.034),base=b-height*(.75-t*.17);
            c.beginPath(); c.moveTo(x-spread,base); c.lineTo(x,b-height*(1-t*.17)); c.lineTo(x+spread,base); c.fill();
          }
        }
      }
      if(j<3) for(let i=0;i<9;i++) glow(c,random()*w,shore-random()*8,y*(.4+random()),'#cceaf736',.05);
    });
    // A handful of distant house lights along the shore.
    for(let i=0;i<22;i++) {
      const x=(i<7?.08:.76)*w+random()*.16*w;
      const z=y-random()*y*.041-3;
      glow(c,x,z,6,'#ffac516e'); oval(c,x,z,1.5,.9,'#ffdd8c');
      line(c,x,y+2,x+1,y+random()*18,'#f8be6f6e',1.5);
    }
    const sx=w>h?.57:.61;
    for(let i=0;i<4;i++) {
      c.save(); c.translate(mx-r*(1.3+i*.65),my+r*(.1+Math.sin(i*1.5)*.25)); c.scale(r/38*(1-i*.16),r/38*(1-i*.16));
      path(c,'M-9 -3 Q-4 -4 0 .5 Q2 -4 8 -5 Q2 -3 0 3 Q-4 -2 -9 -3Z','#182d45'); c.restore();
    }
    glow(c,mx,y+2,Math.max(r*3,w*.21),'#ffdf9c86',1.25);
    glow(c,w*.35,y+(h-y)*.42,w*.6,'#21929443',.63);
    // Wind-textured water, then a long broken column of moonlight.
    for(let i=0;i<w*h/168;i++) {
      const a=random()*w, z=random(), b=y+z*(h-y), len=(2+random()**3*60)*(.33+z);
      line(c,a,b,a+len,b+Math.cos(a/31)*len*.035,random()<.47?'#94d8dd15':'#01182b1e',random()*1.1+.3);
    }
    for(let i=0;i<500;i++) {
      const f=random()**2, b=y+f*h*.52;
      const a=sx*w+(random()+random()+random()-1.5)*r*(.94+2.2*f)+Math.cos(b*.23)*3;
      c.globalAlpha=(.16+random()*.66)*(1-f)**2;
      line(c,a,b,a+(1+random()**2*23),b,'#fff1c1',.6+random()*1.44);
    }
    c.globalAlpha=1;
    // Leave the short instruction legible across the reflection.
    glow(c,w*.5,y+h*(w>h?.078:.061),Math.min(w*.6,370),'#041c2ede',w<560?.26:.17);
    skiff(c,w*(w>h?.275:.23),y+5,Math.min(w/486,y/165,1.52),random);
    const edge=Math.min(w*.22,h*.17,155);
    for(const side of [-1,1]) {
      const x0=side===1?0:w;
      willow(c,x0,y*.33,Math.min(w/680,y/180)*(side===1?1.04:1.4),side,random);
      for (const [x,z,scale,flower] of [[.08,.19,.27,0],[.4,.23,.24,1],[.04,.26,.24,0],[.2,.65,.19,0],[.02,.7,.25,0],[.47,.72,.31,1],[.22,.76,.34,0],[.83,.775,.14,0]]) {
        const v=side===1 ? z : z + (z>.5?-.09:.12);
        lily(c,x0+side*x*edge,y+(h-y)*v,scale*edge*(.74+random()*.34),side*(random()-.5)*.5,flower);
      }
    }
    // Fine paper grain, without external textures.
    const tile=document.createElement('canvas');
    tile.width=tile.height=128;
    const t=tile.getContext('2d'), grain=t.createImageData(128,128);
    for(let i=0;i<grain.data.length;i+=4) {
      grain.data[i]=grain.data[i+1]=grain.data[i+2]=random()<.5?0:255;
      grain.data[i+3]=random()*11;
    }
    t.putImageData(grain,0,0);
    c.fillStyle=c.createPattern(tile,'repeat'); c.fillRect(0,0,w,h);
  }

  // A koi bends progressively from its head to its two trailing tail lobes.
  function koi(c,x,y,s,angle,t,gold) {
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(s,s);
    const tail=Math.sin(t)*8, fin=7+Math.sin(t+.6)*2;
    const milk=gold?'#ffe6ad':'#c9eced', red=gold?'#fa913e':'#fa784a';
    c.fillStyle=gold?'#ffce80a3':'#c5f8ffa3';
    c.beginPath(); c.moveTo(-11,0); c.quadraticCurveTo(-19,tail,-32,tail-6);
    c.quadraticCurveTo(-30,tail,-24,tail+1); c.quadraticCurveTo(-27,tail+3,-32,tail+7);
    c.quadraticCurveTo(-23,tail+9,-11,0); c.fill();
    for (const k of [-1,1]) {
      c.beginPath(); c.moveTo(5,2*k); c.quadraticCurveTo(2,fin*k,-6,(fin+2)*k);
      c.quadraticCurveTo(-7,fin*k,-1,k); c.fill();
    }
    c.beginPath(); c.moveTo(13,0); c.bezierCurveTo(12,-11,-7,-5,-20,tail*.45);
    c.bezierCurveTo(-7,5,12,11,13,0); c.fillStyle=milk; c.fill();
    oval(c,6,0,4,3.7,red,.12); oval(c,-3,-.9,3,2.7,red,.45); oval(c,-10,.4,2.4,1.6,red,.14);
    for(const k of [-1,1]) oval(c,10,2.9*k,.9,.86,'#143243');
    c.restore();
  }
  function lantern(c,x,y,s) {
    c.save(); c.translate(x,y); c.scale(s,s);
    glow(c,0,1,26,'#ff972978');
    path(c,'M-6 -9 Q0 -12 6 -9 L4 6 Q0 8 -4 6Z',gradient(c,-10,7,[[0,'#ff9b4d'],[.62,'#ffd36c'],[1,'#fff6bf']]));
    line(c,-4,6,4,6,'#964333',1.2); oval(c,0,3,2,3,'#fffac4');
    c.restore();
  }

  // Bend the actual skyline over each pebble. The tiny texture is generated
  // once per layout. Its lower edge also supplies the reflection in the pond.
  function polish(canvas,lake,waterline,id) {
    canvas.width=256; canvas.height=168;
    const c=canvas.getContext('2d');
    const tint=RainPiano.notes[id].color;
    const rand=seed(520+id*17);
    const dome=c.createRadialGradient(106,59,5,128,84,128);
    dome.addColorStop(0,'#ffffff55');
    dome.addColorStop(.48,'#ffffff10');
    dome.addColorStop(.68,'#17406826');
    dome.addColorStop(.86,'#16395154');
    dome.addColorStop(.97,'#eaffff4d');
    dome.addColorStop(1,'#c4f9ff89');
    c.fillStyle=tint;
    c.fillRect(0,0,256,168);
    c.save();c.translate(0,30);c.scale(1,.65);c.fillStyle=dome;c.fillRect(0,-48,256,263);c.restore();
    // A lens in the upper hemisphere reflects the moon and the line of pines.
    const skyHeight=lake.height*waterline;
    for(let x=5;x<252;x+=2) {
      const k=(x-128)/123, z=Math.sqrt(Math.max(0,1-k*k));
      const left=lake.width*(.5+.39*k+(id-3.5)*.028);
      const width=Math.max(1,lake.width*.78/123);
      c.globalAlpha=.48*z;
      c.drawImage(lake,left,0,width,skyHeight,x,73-z*72,2,z*53);
    }
    c.globalAlpha=1;
    const crown=gradient(c,0,92,[[0,'#ffffffec'],[.20,'#ffffff87'],[.57,'#f1ffff47'],[1,'#ffffff00']]);
    oval(c,126,67,115,64,crown,-.035);
    glow(c,98,77,92,'#fffefa65',.65);
    glow(c,153,142,102,tint+'cf',.24);
    // The lower caustic is deliberately broken up: thicker near the light
    // source, with a second, much finer band behind it.
    path(c,'M14 80C21 126 75 149 136 145Q205 142 232 103C205 161 65 179 22 111Z',
      gradient(c,92,153,[[0,'#ddffff00'],[.63,'#deffff34'],[1,'#fbfffeef']]));
    path(c,'M51 138Q128 178 216 121Q150 179 51 138Z','#ebffffbf');
    path(c,'M8 85Q8 17 124 7Q20 22 8 85Z','#fcffffed');
    path(c,'M24 67Q52 14 141 18Q61 20 36 62Z','#fffffff4');
    path(c,'M182 15Q247 28 247 84Q237 32 182 15Z','#ffffffaa');
    path(c,'M206 125Q245 104 222 57Q250 94 206 125Z','#fcfff7a8');
    for(let n=0;n<33;n++) {
      const a=rand()*tau, r=.61+rand()*.31;
      const x=128+116*r*Math.cos(a), b=83+73*r*Math.sin(a);
      const s=.36+rand()**4*2.6;
      oval(c,x,b,s,s,'#eaffff99');
      if(s>1.3) oval(c,x-.25*s,b-.32*s,s*.4,s*.39,'#ffffffdc');
    }
    const lightX=54+id*2.2;
    glow(c,lightX,32,23,'#ffffffdd',.53);
    glint(c,lightX,32,8,'#ffffffff');
    glow(c,181,135,16,'#fffde1c7',.37);
    glint(c,181,135,5,'#fffde9ec');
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
      const r=this.radius=Math.min(y*.17,w*.098);
      this.mx=w*(w>h?.57:.61); this.my=y*.6;
      landscape(fit(this.lake,dpr),w,h,y,this.mx,this.my,r);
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
    polish() {
      this.lenses=this.stage.buttons.map((button,id)=>{
        const surface=button.querySelector('.lens');
        polish(surface,this.lake,this.y/this.h,id);
        return surface;
      });
    }
    ring(id,gesture,playing=false) {
      if(this.motion.matches) return;
      const g=this.bed.shapes[id], at=performance.now();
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
      c.lineWidth=5; c.globalAlpha=fade*.23; c.stroke();
      c.lineWidth=1.55; c.globalAlpha=fade; c.stroke();
      for(let n=0;n<3;n++) {
        const t=(n+age/440)%3/3, u=1-t;
        const x=a.x*u*u+2*cx*u*t+v.x*t*t;
        const y=a.y*u*u+2*cy*u*t+v.y*t*t;
        glint(c,x,y,n===2?6:3,'#fafff8');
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
    // Contact shadow, refracted light on the bed, and short open arcs around
    // the meniscus. Their centre is the water plane, not the top of the key.
    rims(c,t,now) {
      const shine=this.bed.bodies;
      this.bed.shapes.forEach(({x,y,rx,ry},id)=>{
        const b=shine[id],v=this.last[id];
        const color=RainPiano.notes[id].color;
        const lift=b.sink*ry;
        const kick=v ? clamp(1-(now-v.at)/850)*v.power : 0;
        const warp=kick*Math.sin((now-(v?.at||0))*.014);
        const cy=y+ry*.154+lift*.42;
        const cx=x+b.roll*rx*.072;
        const turn=id%2 ? .048 : -.048;
        c.globalAlpha=1;
        glow(c,cx,cy+ry*.38,rx*1.46,'#011622d9',ry/rx*.82);
        c.save();
        c.translate(cx,cy);
        c.scale(rx,ry);
        const shade=c.createRadialGradient(.025,.18,.77,.025,.18,1.2);
        shade.addColorStop(0,'#000a1bea');
        shade.addColorStop(.40,'#001224c1');
        shade.addColorStop(1,'#00193300');
        c.fillStyle=shade;c.fillRect(-1.28,-1.2,2.56,2.65);
        c.restore();
        const dx=rx*(.12+.25*b.roll), depth=ry*(.96+.045*warp);
        glow(c,cx+dx,cy+depth,rx*.9,color+'7d',.15);
        const arc=(r,start,end,ink,weight)=>{
          c.beginPath();
          c.ellipse(cx,cy,rx*r,ry*r*.91,turn,start,end);
          c.lineWidth=weight;c.strokeStyle=ink;c.stroke();
        };
        const k=Math.sin(t*1.2+id);
        arc(1.015,.18,2.97,'#07182294',2.6);
        arc(1.037+.017*warp,.09,3.2,'#95f6ff7d',1.06);
        arc(1.05+.016*warp,.82+k*.13,1.61+k*.26,'#e6ffffa1',.83);
        arc(1.078+.014*k,.24,.61,'#d4ffffbc',.88);
        arc(1.11+.025*warp,1.91,3.82,'#bff9ff6f',.78);
        arc(1.17+.044*warp,5.48,7.45,'#91eaf047',.91);
        arc(1.21+.022*k,1.17,2.58,'#96e0ef36',.65);
        for(let i=0;i<6;i++) {
          const z=i/6;
          const drift=Math.sin(4.7*i+t*1.67+id);
          const half=rx*(.24+.13*drift+.04*warp);
          const a=cx+dx+rx*.13*drift+warp*6;
          const top=cy+depth+ry*.41*z;
          c.globalAlpha=(1-z)**1.6*(.32+kick*.3);
          line(c,a-half,top,a+half,top,i%2 ? '#fcfffe' : color,1.36-z*.73);
        }
      });
      c.globalAlpha=1;
    }
    wave(c,v,age) {
      const p=clamp(age/1220);
      const energy=(1-p)**2.35*v.power;
      // The back lip and foreground lip have distinct arcs of reflected light.
      const crest=.91+2.7*(1-Math.exp(-p*2.14));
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
        c.globalAlpha=warmth*.77;
        glow(c,mx,this.my,r*3.4,'#ffc25268');
        glow(c,mx,y,r*4,'#ffcd5b5f',.37);
        c.globalAlpha=1;
      }
      for (const drop of this.rain) {
        const p=(t/drop.speed+drop.at)%1;
        const k=drop.size;
        if(p<.45) {
          const a=drop.y*(p/.45);
          const x=drop.x+(drop.y-a)*.115;
          line(c,x,a,x+1.1+k,a-7-k*11,'#c8ebf747',.55+k*.5);
        } else {
          const life=(p-.45)/.55, radius=(4+k*20)*(life**.64);
          c.strokeStyle='#b7efff'; c.lineWidth=.9; c.globalAlpha=(1-life)*.36;
          c.beginPath(); c.ellipse(drop.x,drop.y,radius,radius*.31,0,0,tau); c.stroke();
          if(life<.26) oval(c,drop.x,drop.y-life*10,1.1,1.5,'#c1f4ff');
          c.globalAlpha=1;
        }
      }
      for(let i=0;i<28;i++) {
        const z=(i*3.23)%1, x=mx+Math.sin(i*4.76+t*.54)*r*(.75+z*.85);
        const b=y+z*h*.47;
        c.globalAlpha=(1-z)*(.42+.37*Math.cos(t*2+i));
        line(c,x-4,b,x+4+i%6,b,'#ffefbd',1.4);
        if(i%4===0) glint(c,x,b,3+i%3,'#fffbe3');
      }
      for(let i=0;i<36;i++) {
        const x=((i*.313)%1)*w+Math.sin(i*7+t*.46)*17;
        const b=y*.81+(i*.341%1)*(h*.62)+Math.cos(i+t*.78)*11;
        c.globalAlpha=(.48+.48*Math.sin(t*1.4+i*3.38));
        glow(c,x,b,6,'#ffda775e'); oval(c,x,b,.65+i%3*.4,.65+i%3*.4,'#ffeda5');
      }
      // Swimming paths extend behind the keys, changing depth as the fish turn.
      const s=Math.min(1.65,w/335,h/460);
      for(let i=0;i<2;i++) {
        const q=t*(i===0?.27:-.25)+i*2.8+.86;
        const a=w>h?w*.23:w*.34, b=(h-y)*.208;
        const x=w*.5+Math.cos(q)*a, z=y+(h-y)*.43+Math.sin(q*2)*b;
        const angle=Math.atan2(2*b*Math.cos(q*2),-a*Math.sin(q)) + i*Math.PI;
        c.globalAlpha=.57+.13*Math.sin(q*3)+warmth*.27;
        koi(c,x,z,s*(1-i*.12),angle,t*4+i,i===0);
      }
      c.globalAlpha=1;
      this.bed.step(now);
      if(this.bed.renderer) this.rims(c,t,now);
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
        lantern(c,x,z,l.s*Math.min(1,y/160));
        const brightness=c.globalAlpha*(1-p*.75);
        const surface=y+3+(y-z)*.24;
        c.globalAlpha=brightness*.32;
        glow(c,x,surface,15,'#ffd574cc',1.16);
        for(let i=0;i<6;i++) {
          const sway=Math.sin(t*2.4+i*8+l.x*11);
          const b=surface+i*2.8;
          c.globalAlpha=brightness*(1-i/6)*.67;
          line(c,x-4+sway*1.6,b,x+3+sway*4,b,'#ffdd88',1.25);
        }
      }
      c.globalAlpha=1;
      if(show>7600 && this.floats.length) this.floats.length=0;
    }
    destroy() {
      this.observer.disconnect();
      this.motion.removeEventListener('change',this.refresh);
    }
  }
  window.RainPiano.Pond=Pond;
})();
