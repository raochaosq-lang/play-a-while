// Moonlit lotus. The ribs, translucent skin and refractive water lens are
// prepared once. The wet front, load, dew and wakes move in leaf space.
(() => {
  'use strict';
  const {PI,sin,cos,sqrt,exp}=Math,tau=PI*2;
  const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const $=id=>document.getElementById(id);
  function create(w,h){
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    return c.getContext('2d');
  }
  function rng(seed){
    return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  }
  function wash(c,x,y,u,v,...tones){
    const g=c.createLinearGradient(x,y,u,v);
    tones.forEach((s,j)=>g.addColorStop(j/(tones.length-1),s));
    return g;
  }
  function dot(c,x,y,rx,ry,col,angle=0) {
    c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);c.fillStyle=col;c.fill();
  }
  function stroke(c,col,w=1) {c.lineWidth=w;c.strokeStyle=col;c.stroke();}
  function ray(c,x,y,u,v,col,w=1){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);stroke(c,col,w);
  }
  function glow(c,x,y,r,tint,s=1){
    if(r<.01)return;
    c.save();c.translate(x,y);c.scale(1,s);
    const g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,tint);g.addColorStop(1,tint.slice(0,7)+'00');
    c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore();
  }
  function rim(c,a=0,b=tau){
    c.beginPath();
    for(let j=0;j<=236;j++){
      const t=a+(b-a)*j/236,k=1+.027*cos(7*t+.4)+.039*sin(4*t)+.014*sin(19*t-3);
      const dip=1-.32*Math.exp(-((t-1.09)**2)/.004);
      c.lineTo(204*k*cos(t)*dip,127*k*sin(t)*dip-23-4*sin(t*7)-6*cos(t*3.24));
    }
    c.closePath();
  }
  function leaf(small=false){
    const c=create(small?142:462,small?110:340);
    const rand=rng(622);
    c.translate(c.canvas.width*.5,c.canvas.height*.55);
    if(small)c.scale(.306,.306);
    c.save();c.translate(0,4);rim(c);
    c.fillStyle='#082927';c.fill();stroke(c,'#9dd0a580',3);c.restore();
    rim(c);c.fillStyle=wash(c,22,-156,-6,95,'#a8d9ad','#297e73','#0a4a4a','#093236','#4e8870');c.fill();
    c.save();c.clip();
    glow(c,-96,-95,166,'#cfef9d8f');
    glow(c,40,0,146,'#06222cba',.72);
    const sectors=19;
    for(let j=0;j<sectors;j++){
      const a=tau*j/sectors+.06*sin(j*.866),b=tau*(j+1)/sectors+.06*sin((j+1)*.866);
      const dx=cos(a),dy=sin(a);
      const px=(r,angle)=>r*cos(angle)+sin(angle*3+1)*.074*r;
      const py=(r,angle)=>.637*r*sin(angle)-.00072*r*r;
      const x1=px(266,a),y1=py(266,a);
      c.beginPath();c.moveTo(0,0);
      c.quadraticCurveTo(x1*.5,y1*.5+27,x1,y1);
      c.lineTo(px(266,b),py(266,b));c.quadraticCurveTo(px(133,b),py(133,b)+13,0,0);
      c.fillStyle=wash(c,x1*.33,y1*.33,px(88,b),py(88,b),'#02142377','#69bd9360','#4bcebd20','#02292d64');c.fill();
      if(!small)for(let k=0;k<31;k++){
        const r=28+rand()*201;
        const x=px(r,a),y=py(r,a);
        const turn=rand()>.5?1:-1;
        const v=a+turn*(.107+rand()*.122);
        const u=px(r+39,v),z=py(r+39,v);
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+dx*31,y+dy*14,u,z);
        stroke(c,k%3?'#a8d89536':'#0d403d42',rand()*.91+.37);
        const start=rand()*.48+.26;
        ray(c,lerp(x,u,start),lerp(y,z,start),u+dy*13,z+dx*5,'#a6dfb329',.54);
      }
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(x1*.5,y1*.5+27,x1,y1);
      stroke(c,'#082d36ad',5.2);
      stroke(c,wash(c,0,0,x1,y1,'#a7deb3aa','#8cc490ba','#a9e0a424'),2.64);
      stroke(c,'#c7efbb5c',.77);
    }
    dot(c,0,0,21,12,'#1d6158');dot(c,1,2,11,7,'#72b187');
    if(!small)for(let j=0;j<3500;j++){
      c.fillStyle=j%3?'#cdffd318':'#001c2418';
      c.fillRect(rand()*436-218,rand()*279-170,rand()*2+.4,rand()*1.3+.5);
    }
    c.restore();rim(c);
    stroke(c,wash(c,5,-167,0,110,'#ebffd9','#88c8a4','#347069','#ddfcc8'),1.81);
    return c.canvas;
  }
  function lens(pond){
    const n=132,c=create(n,n),data=c.createImageData(n,n);
    const sky=pond.sky,lake=pond.bed.water.reflection;
    // The lake and sky have different aspect ratios in Pond. Project
    // the little inverted moon into the lower half of a spherical cap.
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const u=(2*i+1)/n-1,v=(2*j+1)/n-1,d=sqrt(u*u+v*v);
      if(d>1)continue;
      const z=sqrt(1-d*d),rim=(1-z)**1.38;
      const tx=Math.floor(sky.width*clamp(.558-u*(.373+.076*d),0,.999));
      const ty=Math.floor(sky.height*clamp(.716-v*(.62+.137*d)-.17*u*u,0,.999));
      const x=Math.floor(lake.width*clamp(.532-.46*u,0,.999));
      const y=Math.floor(lake.height*clamp(.46+.44*v-.18*z,0,.999));
      const a=(ty*sky.width+tx)*4,b=(y*lake.width+x)*4,k=(j*n+i)*4;
      const moon=exp(-38*((u+.36)**2+(v+.565)**2))*.95;
      const shine=exp(-((d-.81)**2)*107)*clamp(v*.92+u*.32+.146);
      const arc=exp(-((d-.911)**2)*180)*clamp(-v-u*.2-.016);
      const cap=clamp(-v-.09)*.59+.043;
      const bottom=clamp(v*.93+.05);
      const bright=moon+rim*.96+shine*.67+arc*.49;
      const glass=.84+.57*z,green=.24+.47*clamp(-v+.4);
      data.data[k]=sky.data[a]*glass+lake.data[b]*green+cap*54+bottom*12+bright*219;
      data.data[k+1]=sky.data[a+1]*glass+lake.data[b+1]*green+cap*91+bottom*60+bright*237;
      data.data[k+2]=sky.data[a+2]*glass+lake.data[b+2]*green+cap*108+bottom*69+bright*241;
      data.data[k+3]=clamp((1-d)*32)*243;
    }
    c.putImageData(data,0,0);
    dot(c,41,29,13,5.2,'#fffffc',-.59);dot(c,59,21,3.7,2,'#fff');
    dot(c,90,111,10,2.37,'#ffffffe5',-.43);
    dot(c,106,98,1.83,2.76,'#f6fff5',.57);
    return c.canvas;
  }
  function drawIcon(){
    const c=$('leaf').querySelector('canvas').getContext('2d');
    c.scale(2,2);
    glow(c,40,37,37,'#77dccaad',.33);
    c.drawImage(leaf(true),7,14,66,37);
    glow(c,45,24,23,'#c0fdf6a8');
    const g=c.createRadialGradient(40,22,1,44,26,10.4);
    g.addColorStop(0,'#fffdf0');g.addColorStop(.33,'#b6fbeb');
    g.addColorStop(.57,'#124757');g.addColorStop(.81,'#278886');g.addColorStop(1,'#c7ffff');
    dot(c,44,26,10,9.4,g);stroke(c,'#defff9',.9);
    dot(c,40,21,3.2,1.21,'#fff',-.56);
    dot(c,27,32,3.8,3.4,'#347277');stroke(c,'#caf5f0',.8);dot(c,26,30.5,1.34,.78,'#fff',-.51);
    for(let j=0;j<3;j++)ray(c,17+6*j,46+2*j,53+j*6,46+2*j,'#d2fff287',.74);
  }
  // Build each pose of the blossom only when it is first needed. A slow
  // release opens a deep cup, with the front petals covering the stamens.
  function bloom(pose,cool){
    const c=create(308,225),p=pose/15;
    c.translate(154,174);
    const petals=[];
    for(let layer=0;layer<3;layer++){
      const n=12-layer*2;
      for(let j=0;j<n;j++){
        const a=tau*(j+.34*layer+.09)/n;
        const tilt=.205+clamp((p-.075*layer)*1.18)*(1.15-layer*.31+.055*cos(a*3));
        const reach=(122-11*layer)*(1+.078*sin(5*a)+.036*cos(9*a));
        const x=cos(a)*reach*sin(tilt);
        const z=sin(a)*reach*sin(tilt);
        const y=.323*z-reach*cos(tilt)-5;
        petals.push({a,x,y,z,layer});
      }
    }
    petals.sort((a,b)=>a.z-b.z);
    let heart=false;
    for(const {a,x,y,z,layer} of petals){
      if(z>0&&!heart){
        glow(c,0,-47,66,'#ffe498cb');
        for(let i=0;i<19;i++){
          const tx=sin(i*2.18)*27,ty=-61-9*cos(i*2.2);
          ray(c,0,-18,tx,ty,'#ffe78a',2.37);dot(c,tx,ty,3.8,5,'#fff8cb');
        }
        heart=true;
      }
      const w=42-3*layer+3*sin(7*a),sinA=sin(a);
      const ux=sinA*w,uy=-cos(a)*w*.63;
      const mx=x*.54,my=y*.43-10;
      c.beginPath();c.moveTo(0,-3);
      c.bezierCurveTo(x*.27+ux*1.24,uy*.98-13,x*.93+.49*ux,y+.54*uy-4,x,y);
      c.bezierCurveTo(x*.89-.5*ux,y-.51*uy-4,x*.28-ux*1.2,-uy-14,0,-3);
      c.fillStyle=wash(c,0,1,x,y,cool?'#11314d':'#491b33',cool?'#4b8ca8':'#d07089',
        cool?'#b9e1ff':'#ffd6cb',z<0?'#fffedc':cool?'#e3f8ff':'#ffebdf');
      c.fill();stroke(c,'#fff0e987',1.1);
      c.beginPath();c.moveTo(0,-4);c.quadraticCurveTo(mx+ux*.33,my+uy*.4,x,y);
      c.bezierCurveTo(x*.89-.5*ux,y-.51*uy-4,x*.28-ux*1.2,-uy-14,0,-4);c.fillStyle='#18244321';c.fill();
      for(let k=-2;k<=2;k++){
        c.beginPath();c.moveTo(x*.06,-6);
        c.quadraticCurveTo(mx+ux*k*.43,my+uy*k*.43,x*.979,y*.98);
        stroke(c,k?'#ffece745':'#fff4afe5',k?.73:1.08);
      }
    }
    return c.canvas;
  }
  function ripple(c,x,y,r,alpha,squash,color,t){
    if(alpha<.015||r<.23)return;
    c.save();c.translate(x,y);
    for(let k=0;k<3;k++){
      const f=r*(1-k*.148);
      c.globalAlpha=alpha*(1-.21*k);
      c.beginPath();c.ellipse(0,0,f,f*squash,0,t*.22+k*2.64,t*.22+4.79+k*2.64);
      stroke(c,k===0?color:k===1?'#7daab4':'#aee6e1',k?1.12:.88);
      c.beginPath();c.ellipse(0,1.6,f,f*squash,0,2.24+k,4.5+k);
      stroke(c,'#041f27',1.23);
    }
    c.restore();
  }
  class Leaf {
    constructor(pond){
      this.pond=pond;this.canvas=$('rainwater');this.c=this.canvas.getContext('2d');
      this.weather=[];this.cache=[];this.shot=0;
      drawIcon();
    }
    fit(l){
      const scale=Math.min(devicePixelRatio||1,1.88,1680/Math.max(l.w,l.h));
      this.canvas.width=Math.round(l.w*scale);this.canvas.height=Math.round(l.h*scale);
      this.c.setTransform(scale,0,0,scale,0,0);
      if(!this.skin){
        this.skin=leaf();
        const c=create(462,340);
        c.translate(231,187);rim(c);
        c.fillStyle='#001520bf';c.fill();
        stroke(c,wash(c,-174,121,155,99,'#e8fcd939','#51979525','#77ddd769','#113d4987'),1.86);
        this.shade=c.canvas;
      }
      if(this.sky!==this.pond.sky){this.sky=this.pond.sky;this.drop=lens(this.pond);}
      const rand=rng(87);
      this.edges=Array.from({length:8},(_,j)=>({
        x:l.w*(j%2?.966:.034)+l.size*.51*sin(j*2.7),y:l.y+l.depth*(.2+j*.103),
        r:l.size*(.12+.28*rand()),a:rand()*.68-.34
      }));
      this.reset();
    }
    reset(){
      this.weather.length=0;this.shot=0;this.nextDew=0;
    }
    rain(c,l,t,dt){
      const {w,depth,y,wind,rain,cup:b,reduced}=l;
      if(!reduced){
        this.shot+=dt*rain*(106+Math.min(100,w*.124));
        while(this.shot>=1){
          this.shot--;
          if(this.weather.length>108)this.weather.shift();
          const width=b.size*3.56;
          const z=lerp(Math.max(y+depth*.018,b.y-.5*depth),Math.min(l.bottom,b.y+.59*depth),Math.random());
          const x=lerp(Math.max(0,b.x-width),Math.min(w,b.x+width),Math.random());
          const span=(z-y)/depth;
          this.weather.push({x,y:z,span,t,s:.45+Math.random()*.72,life:270+170*span});
        }
      }
      for(let j=this.weather.length-1;j>=0;j--){
        const a=this.weather[j],p=(t-a.t)/a.life;
        if(p>2.86||reduced){this.weather.splice(j,1);continue;}
        const r=a.s*(.54+a.span*.95);
        if(p<=1){
          const z=a.y*(1-p*p);
          const x=a.x+z*(.092-wind*.23);
          c.globalAlpha=clamp((.21+.32*p)*r);
          ray(c,x,a.y-z,x+(2.4-6*wind)*r,a.y-z-r*(11+p*15),'#d5f4ff',r*.82);
        }else{
          const v=(p-1)/1.86;
          c.globalAlpha=(1-v)*.57;
          const f=r*sqrt(v)*31;
          c.beginPath();c.ellipse(a.x,a.y,f,f*(.13+a.span*.19),0,0,tau);
          stroke(c,'#b9dddd',.79);
          if(v<.31)dot(c,a.x,a.y-26*v,1.14*r,1.83*r,'#ccfffe');
        }
      }
      c.globalAlpha=1;
    }
    dew(c,x,y,r,aspect=1){
      if(r<.6)return;
      const height=r*aspect;
      dot(c,x+.08*r,y+height*.69,r*1.3,height*.53,'#011c23a3');
      dot(c,x+.04*r,y+height*.83,r*.85,height*.27,'#87fbecac');
      c.drawImage(this.drop,x-r,y-height,r*2,height*2);
    }
    cover(c,b,t,l){
      const s=b.size;
      const still=l.reduced,load=b.mass;
      const x=b.x,y=b.y+(still?0:b.bob+sin(t*.002)*1.64)+s*load*.061;
      const wobble=still?0:b.tilt;
      glow(c,x,y+5,s*1.55,'#00131edf',.55);
      c.save();c.translate(x,y+s*.036);c.rotate(wobble);
      // One dark contact line follows the loaded rim. Keep the veins
      // above the waterline rather than duplicating them in the shadow.
      c.scale(s/204,s/204*(.965+load*.11));
      c.drawImage(this.shade,-231,-187);c.restore();
      c.save();c.translate(x,y);
      c.rotate(wobble);c.scale(s/204,s/204*(.965+load*.11));
      c.drawImage(this.skin,-231,-187,462,340);
      c.save();c.globalCompositeOperation='screen';
      glow(c,b.roll*172,-78,147,'#c4ffdd36',.42);
      glow(c,8+b.roll*115,8,79,'#b9fff848',.45);c.restore();
      for(let j=0;j<58;j++){
        const a=j*2.39996,z=.32+((j*37)%59)*.0106;
        const dx=195*cos(a)*z,dy=117*sin(a)*z-z*z*26;
        const r=1.81+.94*sin(j*11.2);
        if(!(j%7))this.dew(c,dx,dy,4.5+r,.84);
        else dot(c,dx,dy,r,.69*r,'#cef9e9a8');
      }
      if(!still && l.hand && l.rain>.06 && l.drops.length<34 && t>this.nextDew){
        const a=Math.random()*tau,z=.38+.56*Math.random();
        l.drops.push({x:cos(a)*z,y:sin(a)*z,size:4+Math.random()*8.3,at:t});
        this.nextDew=t+(35+Math.random()*28)/l.rain;
      }
      const cx=b.roll*185,cy=b.drift*112,split=b.split*52;
      for(let j=l.drops.length-1;j>=0;j--){
        const d=l.drops[j],p=clamp((t-d.at)/840);
        if(p>=1){l.drops.splice(j,1);continue;}
        const toward=d.x>0?1:-1;
        const a=p*p;
        const ux=lerp(d.x*196,cx+toward*split,a),uy=lerp(d.y*114-18,cy,a);
        if(p<.27){
          dot(c,ux,uy,p*104,p*47,'#144b4550');stroke(c,'#c8fff359',1);
          if(p<.18)ray(c,ux,uy,ux-p*55,uy+(p-.19)*174,'#eaffffce',1.4);
        }
        this.dew(c,ux,uy,d.size*(1-.15*a),.92);
      }
      const r=(14+sqrt(load)*42)*(1-b.split*.21);
      if(load>.19){
        glow(c,cx,cy,r*1.84,'#d0ffec81',.72);
        glow(c,cx+r*.29,cy+r*.75,r*1.73,'#e6ffcd8c',.27);
      }
      if(b.split>.02)this.dew(c,cx+split,cy,r*sqrt(b.split),.884);
      this.dew(c,cx-split,cy,r,.88+(still?0:clamp(b.bob*.026,-.084,.092)));
      c.restore();
    }
    blossom(c,l,f,t){
      const age=t-f.t;
      const u=l.reduced?1:clamp(age/1440);
      const pose=Math.round(15*(1-(1-u)**2)),idx=pose+(f.twin?16:0);
      const flower=this.cache[idx]??(this.cache[idx]=bloom(pose,f.twin));
      const alpha=clamp((24300-age)/2950);
      const r=l.size*f.size*(.72+.28*u);
      // A landing first loads the pad, then the stem returns it to rest.
      const settle=l.reduced?0:Math.exp(-age*.0038)*sin(age*.016)*f.load;
      const x=f.x,y=f.y+(l.reduced?0:sin(t*.002+x)*1.5+r*.18*settle);
      c.save();c.translate(x,y);c.globalAlpha=alpha;
      c.rotate((f.side?1:-1)*settle*.13);
      glow(c,0,-r*.135,r*1.88,f.twin?'#c7f6ff7a':'#ffb19a73',.56);
      glow(c,0,r*.12,r*1.54,'#001423e5',.33);
      c.drawImage(this.skin,-r*1.06,-r*.26,r*2.12,r*.72);
      for(let j=0;j<11;j++){
        c.globalAlpha=alpha*(.38-.026*j);
        const x=sin(j*11.64+(l.reduced?1:t*.004))*r*.059;
        c.drawImage(flower,0,164-j*12,308,10,x-1.2*r,(.16+.043*j)*r,2.4*r,r*.032);
      }
      c.globalAlpha=alpha;
      c.drawImage(flower,-r*1.2,-r*1.345,r*2.4,r*1.75);
      c.restore();
    }
    paint(l,t,dt){
      const c=this.c,b=l.cup,still=l.reduced;
      c.clearRect(0,0,l.w,l.h);
      c.save();c.globalAlpha=.65;
      for(const f of this.edges){
        c.save();c.translate(f.x,f.y);c.rotate(f.a);
        c.drawImage(this.skin,-1.15*f.r,-.71*f.r,f.r*2.3,1.39*f.r);
        c.restore();
      }
      c.restore();
      if(l.rain>.03){
        c.save();c.globalAlpha=l.rain;
        glow(c,b.x,b.y,b.size*2.23,'#509aa93e',.86);
        if(!still){
          const mx=this.pond.mx;
          for(let j=0;j<22;j++){
            const u=(j*.087)%1;
            const x=mx+sin(j)*u*41+cos(t*.006+j)*6;
            const y=l.y+u*l.depth*.5;
            ray(c,x,y,x+3+u*12,y,'#fff9cf52',.6);
          }
        }
        c.restore();
      }
      this.rain(c,l,t,dt);
      for(const f of l.rings){
        const u=clamp((t-f.t)/2330),r=l.size*(still?.83:1.6*sqrt(u))*(.59+f.volume*.5);
        const drift=still?0:f.drift*Math.min(r*.31,26)*(1-u);
        ripple(c,f.x+drift,f.y,r+Math.abs(drift)*.48,(1-u)**1.73*.86,.299+.095*(f.y-l.y)/l.depth,'#e8fff5',f.x);
      }
      for(const f of l.flowers)if(f.y<b.y)this.blossom(c,l,f,t);
      this.cover(c,b,t,l);
      for(const f of l.flowers)if(f.y>=b.y)this.blossom(c,l,f,t);
      for(const f of l.flights){
        if(t<f.t)continue;
        const p=clamp((t-f.t)/f.duration);
        const arc=(f.kind==='skip'?.55+.09*f.bounces:.048)*l.size;
        const u=still?.92:f.kind==='skip'?p:p*(.36+.64*p);
        const x=lerp(f.x,f.tx,u),y=lerp(f.y,f.ty,u);
        const z=y-4*arc*u*(1-u);
        const r=f.size*(1-.26*u);
        const dx=f.tx-f.x,dy=f.ty-f.y-4*arc*(1-2*u);
        const stretch=still?1:1+clamp(Math.hypot(dx,dy)/f.duration*.44,0,.31)*sin(PI*u);
        glow(c,x,z,r*2,'#d7fffca0');
        c.save();c.translate(x,z);
        const angle=Math.atan2(dy,dx);
        c.rotate(angle);c.scale(stretch,1/Math.sqrt(stretch));c.rotate(-angle);
        c.drawImage(this.drop,-r,-r,r*2,r*2);
        c.restore();
        if(!still){
          dot(c,x,y+r,r,.32*r,'#8ae8f157');
          if(u>.48&&f.kind==='skip')ray(c,x,z-2.1*r,x,z-1.1*r,'#f2fffca2',1.21);
        }
      }
      for(const p of l.petals){
        const u=clamp((t-p.t)/2600);
        if(u<=0)continue;
        const z=clamp(u*2.5),k=l.size*.17;
        const x=p.x+p.wind*l.size*(1.55*z+.3*u),y=p.y+sin(p.angle)*z*l.size*.46-4*p.lift*z*(1-z)+u*16;
        c.save();c.translate(x,y);c.rotate(p.angle+u*1.8);
        c.globalAlpha=clamp((1-u)*1.7);
        c.beginPath();c.moveTo(0,-k);
        c.bezierCurveTo(-k*.74,-k*.18,-k*.5,k*.65,0,k*.75);
        c.bezierCurveTo(k*.55,k*.61,k*.53,-k*.24,0,-k);
        c.fillStyle=wash(c,0,-k,0,k,p.twin?'#e8fff7':'#fff4e3',p.twin?'#95ddff':'#ffb8b4','#b26481');
        c.fill();stroke(c,'#ffefdaaf',.61);
        for(let j=-1;j<=1;j++){
          c.beginPath();c.moveTo(0,k*.69);c.quadraticCurveTo(k*j*.4,k*.15,0,-k);
          stroke(c,j?'#ffffff49':'#ffecb2a1',j?.55:.74);
        }
        c.restore();
      }
    }
  }
  RainPiano.Leaf=Leaf;
})();
