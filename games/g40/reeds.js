// Foreground of the rain harp. Cache the glass, branch and scale work. Only
// the suspended water, fins and ripples are integrated during a performance.
(() => {
  'use strict';
  const {PI,sin,cos}=Math, tau=2*PI;
  const $=id=>document.getElementById(id);
  const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v));
  const colors=['#77f6ff','#ffd476'];
  const pale=['#dbffff','#fff4ce'];
  const sol=[1,2,3,5,6,1,2,3];
  const lengths=[.38,.46,.42,.36,.31,.37,.32,.26];
  function board(w,h,k=1){
    const c=document.createElement('canvas');
    c.width=Math.ceil(w*k);c.height=Math.ceil(h*k);
    const p=c.getContext('2d');
    p.scale(k,k);return p;
  }
  function wash(c,x,y,u,v,...tones){
    const g=c.createLinearGradient(x,y,u,v);
    tones.forEach((s,i)=>g.addColorStop(i/(tones.length-1),s));
    return g;
  }
  function glow(c,x,y,r,tint,strength=1,s=1){
    if(r<.01 || strength<=.001)return;
    c.save();c.translate(x,y);c.scale(1,s);c.globalAlpha*=strength;
    const l=c.createRadialGradient(0,0,0,0,0,r);
    l.addColorStop(0,tint);l.addColorStop(.42,tint+'64');l.addColorStop(1,tint+'00');
    c.fillStyle=l;c.fillRect(-r,-r,2*r,2*r);c.restore();
  }
  function dot(c,x,y,a,b,color,angle=0){
    c.beginPath();c.ellipse(x,y,a,b,angle,0,tau);
    c.fillStyle=color;c.fill();
  }
  function line(c,color,w=.68){
    c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  function ray(c,x,y,u,v,color,w){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);line(c,color,w);
  }
  function glitter(c,x,y,s){
    glow(c,x,y,s*5,'#c9ffff',.53);
    dot(c,x,y,s*.42,s*2.3,'#e8fffe');dot(c,x,y,s*2,.42*s,'#fff');
  }
  function willow(c,x,y,size,angle,fresh){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(34,-23,57,-2,89,34);
    c.bezierCurveTo(55,2,26,17,0,0);
    c.fillStyle=fresh?wash(c,4,-11,2,9,'#c5e7af','#70a697','#115754','#0c3035'):
      wash(c,5,-8,3,10,'#659c89','#235959','#0a3034','#061923');c.fill();
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(36,-13,82,27);
    line(c,'#bae9c697',.9);
    for(let j=2;j<12;j++){
      const x=4*j,y=-x*.263+x*x*.007;
      ray(c,x,y,x+11,y-6+j*.21,'#a2eed641',.6);
      ray(c,x,y,x+8,y+6,'#091f313b',.7);
    }
    c.restore();
  }
  // Water lens cut to a dewdrop contour. A reversed lake is sampled through
  // the belly, then rim reflection, meniscus and highlights sit above it.
  function lens(i,lake){
    const c=board(44,68,3);
    const a=colors[i],b=pale[i];
    c.translate(22,45);c.save();
    c.beginPath();c.moveTo(0,-43);
    c.bezierCurveTo(-1.4,-23,-18,-13,-18,0);
    c.bezierCurveTo(-18,25,18,25,18,0);
    c.bezierCurveTo(18,-12,1.4,-23,0,-43);c.closePath();c.clip();
    const g=c.createRadialGradient(1,-4,2,0,1,21);
    g.addColorStop(0,i?'#56331f':'#0c3644');
    g.addColorStop(.59,i?'#75431b':'#0c6a79');
    g.addColorStop(.88,i?'#f5ab4f':'#56d3dc');g.addColorStop(1,b);
    c.fillStyle=g;c.fillRect(-20,-43,40,64);
    if(lake?.width){
      c.save();c.scale(-1,-1);c.globalAlpha=.53;
      for(let j=-17;j<18;j++){
        const stretch=Math.sqrt(1-j*j/340);
        const sx=(.5+Math.asin(j/18)*.31)*lake.width;
        c.drawImage(lake,sx,0,lake.width*.025,lake.height,j,-16*stretch,1.1,39*stretch);
      }
      c.restore();
    }
    c.fillStyle=wash(c,-16,-8,13,9,b,a+'3a','#02162768','#0f253f34',a+'94',b+'cd');
    c.fillRect(-20,-42,40,62);
    c.fillStyle=wash(c,0,-43,0,-10,a+'97','#1a4e63d9',a+'00');c.fillRect(-15,-43,30,34);
    dot(c,1,1,12.5,10.1,'#01182d4d');
    c.beginPath();c.moveTo(-14,6);c.bezierCurveTo(-3,24,16,12,17,0);
    c.bezierCurveTo(7,12,-1,14,-14,6);c.fillStyle=a;c.fill();
    c.beginPath();c.moveTo(-13,-4);c.quadraticCurveTo(-1,-14,11,-8);line(c,'#e9ffff69',.84);
    dot(c,-9,-10,6,2.1,'#edffff',-.93);
    dot(c,10,-5,1.35,3.5,b+'bb',-.34);
    dot(c,6,12,4.5,1.1,'#fff',-.4);glitter(c,9,10,1.45);
    dot(c,-4,-20,1,3.5,'#fff',.45);
    c.restore();
    c.beginPath();c.moveTo(.1,-36);c.bezierCurveTo(-2.2,-22,-17.8,-12,-17.8,0);
    c.bezierCurveTo(-17.8,25,17.8,25,17.8,0);c.bezierCurveTo(18,-12,2,-22,0,-36);
    line(c,b+'d9',.85);
    return c.canvas;
  }
  function icon(){
    const c=$('reed').querySelector('canvas').getContext('2d');c.scale(2,2);
    const image=lens(0);
    glow(c,49,35,46,'#69d9fa',.33,.56);
    c.beginPath();c.moveTo(4,9);c.bezierCurveTo(28,17,71,11,94,2);line(c,'#b7dbc0',1.53);
    willow(c,7,10,.38,.44,false);willow(c,34,12,.34,-.73,true);
    willow(c,68,10,.36,.75,false);willow(c,67,10,.27,.18,true);
    for(const [x,y,k] of [[28,34,.39],[50,42,.54],[71,29,.33]]){
      ray(c,x,11,x,y-17*k,'#c1fff6',.72);
      glow(c,x,y,26*k,'#91faff',.63);
      c.drawImage(image,x-22*k,y-45*k,44*k,68*k);
      dot(c,x,54,17*k,1,'#aafcff6b');
    }
    glitter(c,45,37,2);
  }
  function canopy(width,roof,scale,k){
    const c=board(width,roof+88*scale,k);
    const y=x=>roof-20*scale*Math.cos(x/width*tau+.23);
    c.save();
    for(let j=0;j<2;j++){
      c.beginPath();
      for(let x=-1;x<=width+9;x+=5)c.lineTo(x,y(x)+j*.1-5*scale);
      line(c,j?'#94c8ac':'#122f36',scale*(j?1.3:5));
    }
    const count=Math.max(5,Math.floor(width/(55*scale)));
    for(let i=0;i<=count;i++){
      const x=i*width/count;
      const z=y(x)-6*scale;
      const q=.39+.16*Math.sin(8*i);
      willow(c,x,z,scale*q,i%2?.66:.41,i%3===0);
      willow(c,x+8*scale,z,scale*q*.88,i%2?2.24:2.97,i%3!==0);
      if(i%3!==1)willow(c,x+3*scale,z,scale*q*.9,-.38,false);
      dot(c,x+15*scale,z+5*scale,1.8*scale,1.4*scale,'#d8ffed');
      glow(c,x+16*scale,z+5*scale,10*scale,'#a8ffe0',.66);
    }
    c.restore();return c.canvas;
  }

  // Koi swim in the lower pool. Scales are baked once, translucent fins
  // and the two lobes of the tail flex independently along the spine.
  function koiSkin(i){
    const c=board(114,70,2.2);c.translate(58,35);
    const gold=!!i;
    c.save();
    c.beginPath();c.moveTo(-54,0);
    c.bezierCurveTo(-16,-9,-15,-23,20,-19);
    c.bezierCurveTo(54,-15,58,15,20,19);
    c.bezierCurveTo(-15,23,-16,9,-54,0);c.closePath();c.clip();
    c.fillStyle=gold?wash(c,2,-20,7,21,'#ffc456','#fff9da','#ec7834','#ffae48','#fff0b8'):
      wash(c,2,-20,7,21,'#c0ffff','#488da9','#1e537d','#a2efee','#d6fffd');
    c.fillRect(-58,-26,115,53);
    for(let j=0;j<8;j++){
      const x=sin(3*j+i)*27+7,y=sin(j*4.56+i)*14;
      dot(c,x,y,8+2*sin(j),6+2*cos(j),j%2?'#fffce8db':gold?'#cd471ae8':'#207992e8',j);
    }
    for(let j=0;j<16;j++)for(let u=-4;u<=4;u++){
      const x=-43+j*4.1,y=u*4+j%2*2;
      c.beginPath();c.arc(x,y,3.63,2.21,4.07);
      line(c,(j+u)%3?'#fffbd592':'#ffffffc4',.78);
    }
    c.beginPath(); c.moveTo(-24,0);c.quadraticCurveTo(2,-9,18,0);
    c.quadraticCurveTo(-1,3,-24,0);c.fillStyle='#fffcdfa9';c.fill();
    for(const k of [-1,1]){
      c.beginPath();c.moveTo(23,k*3);c.quadraticCurveTo(12,k*10,26,k*18);line(c,'#fff8d6d1',1.26);
      dot(c,34,k*9,3.3,3.04,'#ffffdb');
      dot(c,34.2,k*9,2.5,2.53,'#081e30');dot(c,35,k*8.15,1,1,'#fff');
    }
    c.restore();return c.canvas;
  }
  function koi(c,f,i,s,t){
    const color=colors[i],light=pale[i];
    const flick=sin(t*5+i)*.27;
    c.save();c.translate(f.x,f.y);c.rotate(f.a);c.scale(s,s);
    glow(c,0,0,103,color,.38,.54);
    c.save();c.translate(-32,0);c.rotate(flick*.73);
    for(const k of [-1,1]){
      const edge=k*(27+sin(t*4+i+k)*9),end=flick*81+edge;
      c.beginPath();c.moveTo(6,k*5);
      c.bezierCurveTo(-23,-k*2,-30,edge*1.6,-102,end);
      c.bezierCurveTo(-43,end*.4,-48,0,-29,0);
      c.quadraticCurveTo(-8,2,5,-k*3);
      c.fillStyle=wash(c,-100,end,0,0,light+'26',color+'a6',light+'f8',color);
      c.fill();line(c,light+'a9',.85);
      for(let j=0;j<7;j++){
        const a=j/7;
        c.beginPath();c.moveTo(0,k*3);
        c.bezierCurveTo(-32,-k*2,-23,edge*(1.6-a),-109+a*47,end*(1-a*.68));
        line(c,light+(j%3?'77':'d9'),j%3?.8:1.27);
      }
    }
    c.restore();
    for(const k of [-1,1]){
      c.save();c.translate(21,k*13);c.scale(1,k);c.rotate(.23*sin(t*4.3+k));
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-3,14,-4,18,-44,27);
      c.quadraticCurveTo(-27,12,-21,-4);c.fillStyle=wash(c,0,0,-45,24,color,light+'4c');c.fill();
      for(let j=0;j<6;j++)ray(c,-1,1,-42+j*4,27-j*1.28,light+'78',.8);
      c.restore();
      c.beginPath();c.moveTo(44,k*6);c.quadraticCurveTo(54,k*4,58,k*13);line(c,light+'d1',.91);
    }
    c.drawImage(f.skin,-58,-35,114,70);
    c.restore();
  }
  function lotus(c,x,y,k,t){
    if(k<=0)return;
    c.save();c.translate(x,y);c.scale(k,k);
    glow(c,0,-11,81,'#ffd697',.53,.74);
    for(let row=0;row<3;row++){
      for(let j=-3;j<=3;j++){
        c.save();c.translate(j*2,0);c.rotate(j*(.39+.081*row)+sin(t*.9)*.025);
        const h=47-row*9-Math.abs(j)*3;
        c.beginPath();c.moveTo(0,0);
        c.bezierCurveTo(-14,-10,-11,-h*.66,0,-h);
        c.bezierCurveTo(9,-h*.64,16,-7,0,0);
        c.fillStyle=wash(c,0,-h,0,0,row===2?'#fffceb':'#fff5e4',row===1?'#ffa694':'#ffbcc4','#ad5055');
        c.fill();line(c,'#fff5edbd',.79);
        ray(c,0,-3,0,1-h,'#ffedc499',.91);
        c.restore();
      }
      if(row===1)glow(c,0,-20,27,'#ffea8f',.95);
    }
    c.restore();
  }
  class Reeds {
    constructor(pond){
      this.pond=pond;this.canvas=$('silk');icon();
      this.fish=[{a:0},{a:PI}];
    }
    fit(h){
      const b=h.surface.getBoundingClientRect();
      const w=this.w=this.canvas.clientWidth,H=this.h=this.canvas.clientHeight;
      const ratio=this.ratio=Math.min(devicePixelRatio||1,2,1640/Math.max(w,H));
      this.canvas.width=w*ratio;this.canvas.height=H*ratio;
      this.c=this.canvas.getContext('2d');this.c.setTransform(ratio,0,0,ratio,0,0);
      this.left=b.left;this.top=b.top;this.span=b.width;this.step=b.width/8;
      this.area=b.height;this.roof=b.top+b.height*.142;
      this.water=b.top+b.height*.663;
      this.scale=clamp(Math.min(b.width/390,b.height/531),.48,1.4);
      this.r=clamp(Math.min(this.step*.366,this.area*.042),10,28);
      this.roofSize=Math.min(1.34,this.scale);
      this.branch=canopy(w,this.roof,this.roofSize,ratio);
      this.lens=colors.map((_,i)=>lens(i,this.pond.lake));
      this.fish.forEach((f,i)=>{
        if(!f.skin)f.skin=koiSkin(i);
        f.w=H<=560?62:84;f.h=H<=560?44:60;
      });
      this.reset(h);
    }
    reset(h){
      this.level=h.speed||0;
      h.threads.forEach((b,id)=>{
        b.dx=b.dy=b.vx=b.vy=0;b.at=-5000;b.x=this.cx(id);
        b.y=this.top+this.area*(lengths[id]+this.level*.096);
      });
      this.fish.forEach((f,i)=>{
        f.x=f.tx=this.cx(i?5:2);f.at=-4000;
        f.y=this.top+this.area*(i?.895:.78);
        f.a=i?PI:0;f.life=0;
      });
    }
    cx(id){return this.left+this.step*(id+.5);}
    rise(i,x,now){
      const f=this.fish[i];f.tx=x;f.at=now;
    }
    pool(c,h,now,t,dt){
      const {area,top,span,scale:k,left}=this;
      const mid=left+span*.5,still=h.reduced;
      const age=h.pair?now-h.pair:0;
      const pair=h.pair?(still?1:clamp(age/960)):0;
      const z=top+area*.839;
      for(let i=0;i<2;i++){
        const f=this.fish[i];
        const strength=h.parts[i]?clamp((h.parts[i].until-now)/990,.45,1):.128;
        f.life=still?strength:f.life+(strength-f.life)*clamp(dt*(strength?8:3));
        if(f.life<.018)continue;
        const u=t*1.4+i*PI;
        const tx=still || !h.parts[i] ? mid+(i?1:-1)*span*.21 :
          mid+clamp((f.tx-mid)*.65+span*.105*sin(u),-span*.317,span*.317);
        const ty=z+area*((i?.058:-.056)+.038*sin(t*2.3+i));
        // Each fish visits its new falling note, turning towards it over
        // several frames. The pair parts around a breathing lotus.
        const target=tx*(1-pair)+pair*(mid+span*(.191+.029*cos(u))*(i?1:-1));
        const dx=target-f.x;
        const angle=still||pair>.25||!h.parts[i]?(i?PI:0):Math.abs(dx)<19?f.a:dx>0?0:PI;
        const turn=angle-f.a;
        f.a+=still?turn:Math.atan2(sin(turn),cos(turn))*clamp(dt*5);
        f.x+=dx*(still?1:clamp(dt*2.95));
        f.y+=(ty-f.y)*(still?1:clamp(dt*2.5));
        const size=Math.min(1.4,k,area/652,span/502);
        // Bend away from the shoreline before the long silk fins clip it.
        const extent=129*size;
        f.x=clamp(f.x,extent*Math.max(.38,cos(f.a)),this.w-extent*Math.max(.38,-cos(f.a)));
        f.y=clamp(f.y,this.water+extent*Math.max(.38,sin(f.a)),top+area-extent*Math.max(.38,-sin(f.a)));
        const body=size*(1+.06*clamp(1-(now-f.at)/448));
        c.save();c.globalAlpha=f.life;
        koi(c,f,i,body,t);c.restore();
        if(h.parts[i])h.fry[i].style.transform='translate('+(f.x-f.w*.5).toFixed(1)+'px,'+(f.y-f.h*.5).toFixed(1)+'px)';
      }
      if(pair){
        const s=Math.min(k,area/425);
        for(let j=0;j<4;j++){
          c.beginPath();c.ellipse(mid,z+9*s,(46+6*j)*s*pair,(9+2*j)*s*pair,0,0,tau);
          line(c,j%2?'#98e8e055':'#ffedac66',.63);
        }
        lotus(c,mid,z+8*s,s*(1-(1-pair)**3),t);
      }
    }
    bead(c,b,id,now,t,h,dt){
      const r=this.r,base=this.cx(id),still=h.reduced;
      const tilt=still?0:2.15*sin(t*1.83+id*.71);
      const baseY=this.top+this.area*(lengths[id]+this.level*.096)+tilt;
      const ceiling=this.water-this.area*.122-r*3.6;
      const y=baseY-Math.max(0,baseY-ceiling)*(h.bow?.drawn||0);
      let dx=0,dy=0;
      for(const hand of h.hands.values()){
        if(!hand.bow && hand.k===id && hand.kind!=='catch'){
          dx=clamp((hand.x-base)*.52,-this.step*.3,this.step*.3);
          dy=clamp((hand.y-y)*.15,-r*.74,r*1.24);
        }
      }
      if(!still) {
        // Integrate the pluck and damp it even on long frames.
        const steps=Math.ceil(dt/.012);
        for(let j=0;j<steps;j++){
          const d=dt/steps;
          b.vx+=((dx-b.dx)*220-11*b.vx)*d;
          b.vy+=((dy-b.dy)*255-13*b.vy)*d;
          b.dx+=b.vx*d;b.dy+=b.vy*d;
        }
      }
      const x=b.x=base+(still?0:b.dx+tilt);
      b.y=y+(still?0:b.dy);
      const heat=clamp(1-(now-b.at)/630);
      let blue=false,gold=false;
      if(h.parts[0])for(const n of h.parts[0].notes)if(n.id===id)blue=true;
      if(h.parts[1])for(const n of h.parts[1].notes)if(n.id===id)gold=true;
      const active=gold||blue;
      const i=heat?b.color:gold&&!blue?1:0,a=colors[i];
      const top=this.roof-(20*cos(base/this.w*tau+.23)+5)*this.roofSize;
      const mid=(top+b.y)*.5;
      c.save();c.globalAlpha=active?.94:.68;
      c.beginPath();c.moveTo(base,top);c.quadraticCurveTo(x+1.6*(x-base),mid,x,b.y);
      line(c,'#021c31c9',2.65);line(c,a,active?1.56:1);
      line(c,'#fffdea',.44);
      const d=(b.y-top);
      for(let j=0;j<3;j++){
        const phase=still?.09+.22*j:(t*.172+id*.35+j*.34)%1;
        const px=base+(x-base)*phase*(5.2-4.2*phase);
        if(phase*d<d-r*1.54){
          dot(c,px,top+phase*d,1.5,2.62,pale[i]);
          dot(c,px,top+phase*d+4,.73,.87,a);
        }
      }
      c.restore();
      dot(c,base,top,3.6,2.9,'#a87c47');dot(c,base-1,top-1,1.82,1.52,'#fceab0');
      if(active||heat){
        glow(c,x,b.y,r*(2.2+heat*1.25),a,.29+heat*.47);
        c.beginPath();c.moveTo(x,b.y);c.lineTo(base,this.water);
        line(c,wash(c,x,b.y,base,this.water,a+'8a',a+'19',a+'53'),1);
      }
      const k=r/18;
      c.save();c.translate(x,b.y);
      if(!still){
        const squish=clamp(b.vy/1350,-.15,.15);
        c.rotate(-b.vx*.0011);c.scale(1-squish,1+squish);
      }
      c.drawImage(this.lens[i],-22*k,-45*k,44*k,68*k);
      c.fillStyle='#fff9e8';c.font='600 '+Math.max(12,r*.9)+'px Georgia,serif';
      c.textAlign='center';c.textBaseline='middle';
      c.shadowBlur=3;c.shadowColor='#001827';c.fillText(sol[id],0,r*.08);
      if(id>=5)dot(c,0,-r*.5,1.4,1.3,'#fffce8');
      c.restore();
      if(heat>.03)glitter(c,x-r*.48,b.y-r*.53,(1+heat*2)*k);
      for(let j=0;j<2;j++)if(j?gold:blue) {
        const padX=base+((blue&&gold)?j*10-5:0);
        const padR=Math.min(5,r*.32);
        glow(c,padX,this.water,padR*3.6,colors[j],.75);
        dot(c,padX,this.water,padR,padR,colors[j]);
        dot(c,padX-1,this.water-1.3,padR*.53,padR*.45,'#fbfff8');
      }
    }
    paint(h,now,dt){
      const c=this.c,{w,water,r}=this;
      const still=h.reduced,t=still?1:now*.001;
      c.clearRect(0,0,w,this.h);
      c.drawImage(this.branch,0,0,w,this.roof+88*this.roofSize);
      this.level+=(h.speed-this.level)*(still?1:clamp(dt*7));
      this.pool(c,h,now,t,dt);
      const s=this.scale;
      for(let j=0;j<8;j++){
        const x=this.cx(j);
        const k=clamp(r/18,.6,1.35);
        glow(c,x,water,34*k,'#86e5d7',.21,.33);
        c.beginPath();c.ellipse(x,water,18*k,5*k,0,0,tau);
        line(c,'#a2f8f681',.8);
        c.beginPath();c.ellipse(x,water+1,14*k,3*k,0,.22,2.82);line(c,'#e7fffac9',.78);
        this.bead(c,h.threads[j],j,now,t,h,dt);
      }
      for(const d of h.beads){
        if(now<d.start)continue;
        const x=d.x,y=d.y;
        const p=(now-d.start)/(d.lands-d.start);
        if(!d.held && still){
          glow(c,x,water,25,colors[d.i],.67,.4);continue;
        }
        const wide=r*(d.held?.91:d.track?.60:.45)*(d.held?1:clamp(.76+p,.7,1));
        const a=colors[d.i];
        glow(c,x,y,wide*2.8,a,.66);
        const stretch=d.held?1:1+p*.37;
        const size=wide/18;
        c.save();c.translate(x,y);
        if(!d.held)c.rotate(d.angle||0);
        c.scale(1/Math.sqrt(stretch),stretch);
        c.drawImage(this.lens[d.i],-22*size,-45*size,44*size,68*size);
        c.restore();
        if(d.held) {
          const dest=this.cx(h.at(x));
          ray(c,x,y,dest,water,pale[d.i],1.55);
          glow(c,dest,water,r*2.51,a,.86,.37);
        }
      }
      for(let j=h.rings.length-1;j>=0;j--){
        const q=h.rings[j],p=(now-q.at)/1110,x=q.x;
        if(p>=1){h.rings.splice(j,1);continue;}
        const a=colors[q.i];
        const k=(.68+.44*q.level)*s;
        c.save();c.globalAlpha=(1-p)**1.24;
        glow(c,x,water,61*k,a,.77,.31);
        if(!still){
          const width=(6+93*(1-(1-p)**2))*k;
          for(let u=0;u<3;u++){
            const z=width*(1-u*.133);
            c.beginPath();c.ellipse(x,water,z,.225*z,0,.16+u,4.85+u);
            line(c,u===0?pale[q.i]:a+'af',1.5-u*.34);
          }
          const jolt=clamp(p*2.65);
          for(let u=-3;u<=3;u++){
            const x0=x+u*(12*jolt+2)*k;
            const y0=water-4*jolt*(1-jolt)*(34-4*Math.abs(u)+sin(u*8)*4)*k;
            dot(c,x0,y0,1.71*k*(1-jolt),3.2*k*(1-jolt),pale[q.i],u*.22);
          }
        }
        c.restore();
      }
    }
  }
  RainPiano.Reeds=Reeds;
})();
