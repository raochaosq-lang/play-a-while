(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const tones=[0,1,2,4,5,7];
  const time=()=>performance.now();

  class Lotus {
    constructor(opts){
      Object.assign(this,opts);
      this.input.lotus=this;
      this.art=new RainPiano.Leaf(this.pond);
      this.sound=new RainPiano.Shower(this.audio);
      this.open=false;this.hand=null;this.sky=$('catch-rain');
      this.cup={};this.drops=[];this.rings=[];this.flights=[];this.flowers=[];this.petals=[];
      const {bind}=this,b=this.sky;
      bind($('leaf'),'click',()=>this.enter());
      bind($('return-keys'),'click',()=>this.exit());
      bind(b,'pointerdown',e=>{
        if(this.hand || e.button!==0 || !this.open)return;
        e.preventDefault();
        try{b.setPointerCapture(e.pointerId);}catch{}
        this.begin(e.pointerId,e.clientX,e.clientY,e.pressure);
      });
      bind(b,'touchstart',()=>this.audio.unlock(),{passive:true});
      bind(b,'pointermove',e=>{
        if(e.pointerId!==this.hand?.id)return;
        if(e.pointerType==='mouse' && !(e.buttons&1)){this.cancel();return;}
        e.preventDefault();
        this.move(e.clientX,e.clientY,e.pressure);
      });
      bind(b,'pointerup',e=>{
        const h=this.hand;
        if(e.pointerId!==h?.id)return;
        if(e.clientX!==h.x || e.clientY!==h.y)this.move(e.clientX,e.clientY,h.pressure);
        this.finish();
      });
      for(const type of ['lostpointercapture','pointercancel'])bind(b,type,e=>{
        if(e.pointerId===this.hand?.id)this.cancel();
      });
      bind(b,'contextmenu',e=>e.preventDefault());
      bind(b,'click',e=>{
        if(e.detail || this.hand || !this.open)return;
        this.begin('tap',this.w*.5,this.bottom*.74,.5);this.finish();
      });
      bind(window,'keydown',e=>{
        if(!this.open || e.defaultPrevented || e.isComposing || e.altKey || e.metaKey || e.ctrlKey || e.composedPath().some(n=>n.tagName==='DIALOG'))return;
        if(e.key==='Escape'){e.preventDefault();this.exit();return;}
        if(e.target!==b || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter'].includes(e.key))return;
        e.preventDefault();if(this.hand && this.hand.id!=='key')return;
        if(!this.hand){
          this.begin('key',this.cup.x,this.cup.y+this.depth*.117,.5);
          this.hand.key=e.key;
        }
        const h=this.hand;
        if(e.key.startsWith('Arrow')){
          const hor=+(e.key==='ArrowRight')-+(e.key==='ArrowLeft');
          const ver=+(e.key==='ArrowDown')-+(e.key==='ArrowUp');
          this.move(h.x+hor*this.w*.116,h.y+ver*this.depth*.115,.5);
        }
      });
      bind(window,'keyup',e=>{
        if(this.hand?.id==='key' && this.hand.key===e.key){
          e.preventDefault();this.finish();
        }
      });
      bind(b,'blur',()=>{if(this.hand?.id==='key')this.cancel();});
      const resize=()=>{
        if(!this.open)return;
        if(this.hand)this.cancel();
        this.fit();
      };
      bind(window,'resize',resize);bind(this.visual.reduced,'change',resize);
      $('leaf').hidden=false;
    }
    cue(line){
      const tip=$('lotus-tip');
      if(tip.textContent!==line)tip.textContent=line;
    }
    wake(){
      if(this.audio.volume && ['off','interrupted','error'].includes(this.audio.state))this.audio.start();
    }
    enter(){
      if(this.open||this.input.pointers.size||this.input.voyage||this.input.rill?.open)return;
      this.input.reset(true);
      this.wasPlaying=this.phrase.playing;
      if(this.wasPlaying)this.phrase.pause();
      this.before=this.phrase.now();this.band?.pause();this.input.band=null;
      this.visual.reset();this.open=true;
      document.body.dataset.lotus='';
      $('lotus').hidden=false;
      this.wake();this.fit(true);this.interrupt();this.sound.warm();
      this.cue('按住接雨，松手开花');
      this.sky.focus({preventScroll:true});
      this.frame(time());
    }
    exit(){
      if(!this.open)return;
      this.interrupt();this.open=false;
      $('lotus').hidden=true;delete document.body.dataset.lotus;
      this.input.band=this.band;
      this.phrase.offset-=this.phrase.now()-this.before;
      if(this.wasPlaying && this.phrase.phase==='paused')this.phrase.start(true);
      this.band?.resume();this.phrase.update();this.input.measure();
      $('leaf').focus({preventScroll:true});
    }
    fit(first=false){
      const oldW=this.w,oldY=this.y,oldDepth=this.depth,oldSize=this.size;
      const rect=this.sky.getBoundingClientRect();
      this.w=this.pond.lake.clientWidth;this.h=this.pond.lake.clientHeight;
      this.y=Math.round(this.h*parseFloat(getComputedStyle(this.pond.lake).getPropertyValue('--horizon'))/100);
      this.bottom=rect.bottom;this.depth=rect.bottom-this.y;
      this.size=Math.min(this.w*.309,this.depth*.311,184);
      this.reduced=this.visual.reduced.matches;
      if(!first && oldW){
        for(const blossom of this.flowers){
          blossom.x*=this.w/oldW;
          blossom.y=this.y+(blossom.y-oldY)*this.depth/oldDepth;
        }
        this.rings.length=this.petals.length=0;
        for(const f of this.flights){
          f.x*=this.w/oldW;f.tx*=this.w/oldW;
          f.y=this.y+(f.y-oldY)*this.depth/oldDepth;
          f.ty=this.y+(f.ty-oldY)*this.depth/oldDepth;
          f.size*=this.size/oldSize;
        }
      }
      this.rest();this.art.fit(this);
      this.last=0;
    }
    rest(){
      const x=this.w*.5,y=this.y+this.depth*.505;
      Object.assign(this.cup,{x,y,tx:x,ty:y,vx:0,vy:0,size:this.size*.88,
        tilt:0,depth:.53,mass:.076,split:0,bob:0,jolt:0,roll:0,drift:0});
    }
    interrupt(){
      this.hand=null;this.rain=0;this.wind=0;this.clearing=0;this.next=0;
      this.drops.length=this.rings.length=this.flowers.length=this.flights.length=this.petals.length=0;
      this.sound.stop();this.rest();this.art.reset();
      this.last=0;this.cue('按住接雨，松手开花');
    }
    cancel(){
      this.hand=null;this.sound.stop();
      this.wind=0;this.rain=0;this.clearing=0;
      this.drops.length=0;
      this.cup.mass=.075;this.cup.jolt=-8;this.art.reset();
      this.cue('按住接雨，松手开花');
    }
    target(x,y){
      const d=clamp((y-this.y)/this.depth);
      const c=this.cup;
      c.tx=clamp(x,this.size*.65,this.w-this.size*.65);
      c.ty=this.y+this.depth*clamp(d-.117,.177,.71);
    }
    begin(id,x,y,pressure){
      const t=time(),c=this.cup;
      this.wake();this.sound.warm();this.target(x,y);
      this.hand={id,x,y,pressure:pressure||.5,x0:x,y0:y,t,down:t,stir:t,sx:x,sy:y,
        vx:0,vy:0,length:0,turn:0,twin:false,angle:null};
      this.clearing=0;this.wind*=.27;this.rain=Math.max(.22,this.rain);
      c.mass=Math.max(c.mass,.205);c.jolt=-35;c.split=0;
      this.next=t;this.tickNote=t+440;
      this.ring(x,clamp(y,this.y+10,this.bottom-8),.67);
      this.sound.note(t,tones[clamp(Math.floor(6*x/this.w),0,5)],.4,x/this.w);
      this.cue(y<this.y+this.depth*.52?'远雨轻，往下牵近些':'听近雨，轻抬手开花');
    }
    move(x,y,pressure){
      const h=this.hand,t=time(),dt=Math.max(3,t-h.t);
      x=clamp(x,0,this.w);y=clamp(y,0,this.h);
      const k=1-Math.exp(-dt/48);
      h.vx=lerp(h.vx,clamp((x-h.x)/dt,-2.7,2.7),k);
      h.vy=lerp(h.vy,clamp((y-h.y)/dt,-2.7,2.7),k);
      // Count the turning of the tangent, ignoring sub-finger jitter and
      // sharp backtracking. A loose hand-drawn loop splits the water.
      const dx=x-h.sx,dy=y-h.sy,l=Math.hypot(dx,dy);
      if(l>7){
        h.length+=l;h.stir=t;
        const a=Math.atan2(dy,dx);
        if(h.angle!==null){
          const da=a-h.angle,turn=Math.atan2(Math.sin(da),Math.cos(da));
          if(Math.abs(turn)<1.46)h.turn+=turn;
          else h.turn*=.37;
        }
        h.angle=a;h.sx=x;h.sy=y;
        if(!h.twin && Math.abs(h.turn)>4.55 && h.length>this.size*1.45 &&
          Math.hypot(x-h.x0,y-h.y0)<h.length*.27){
          h.twin=true;this.cup.jolt=27;
          this.sound.note(t,7,.58,x/this.w);
        }
      }
      h.t=t;h.x=x;h.y=y;h.pressure=pressure||h.pressure;
      this.target(x,y);
      if(t-h.stir>6460)return;
      if(h.twin)this.cue('两颗雨珠，松手开并蒂莲');
      else if(this.throwing(t))this.cue('松手，让雨珠打水漂');
      else this.cue(this.cup.ty<this.y+.405*this.depth?'远雨轻，往下牵近些':'听近雨，轻抬手开花');
    }
    throwing(t){
      const h=this.hand;
      return h && !h.twin && h.length>Math.min(68,this.w*.16) &&
        Math.abs(h.vx)*Math.exp(-Math.max(0,t-h.t-52)/58)>.445;
    }
    finish(){
      const h=this.hand,c=this.cup,t=time();
      const sweep=this.throwing(t),twins=h.twin;
      this.hand=null;
      const near=clamp((h.y-this.y)/this.depth);
      const big=clamp((t-h.down)/1540);
      // Continue from the pearl's actual position on the tilted leaf.
      const radius=c.size*(14+42*Math.sqrt(c.mass))/204;
      const angle=this.reduced?0:c.tilt,sn=Math.sin(angle),cs=Math.cos(angle);
      const pearlX=c.roll*185*c.size/204,pearlY=c.drift*112*c.size/204*(.965+c.mass*.11);
      const px=c.x+cs*pearlX-sn*pearlY;
      const py=c.y+(this.reduced?0:c.bob+Math.sin(t*.002)*1.64)+c.size*c.mass*.061+sn*pearlX+cs*pearlY;
      if(sweep){
        this.flights.length=0;
        const dir=Math.sign(h.vx),speed=clamp(Math.abs(h.vx)/1.35);
        this.wind=dir*(.64+.36*speed);this.clearing=t;
        const x=clamp(px,0,this.w),z=clamp(c.y+this.size*.58,this.y+20,this.bottom-38);
        const far=dir>0?this.w*.96:this.w*.04;
        for(let j=0;j<3;j++){
          const delay=j*114,dist=far-x;
          this.fly(t+delay,x,py,x+dist*(.36+.16*speed-.065*j),z+j*5,
            320+j*42,radius*(.79-j*.18),'skip',j,2-j);
        }
        for(const f of this.flowers)this.scatter(f,dir,t);
        this.flowers.length=0;
        this.sound.note(t,0,.72,x/this.w,true);
        this.cue('雨散了 · 按住再接一阵');
      }else{
        const x=clamp(c.tx,this.size*.6,this.w-this.size*.6);
        const z=clamp(c.ty+c.size*.88,this.y+this.depth*.28,this.bottom-this.size*.25);
        for(let j=0;j<(twins?2:1);j++){
          const s=twins?(j?1:-1):0;
          const tx=clamp(x+s*this.size*.51,this.size*.37,this.w-this.size*.37);
          const dx=s*c.split*c.size*52/204;
          const f=this.fly(t+j*95,px+cs*dx,py+sn*dx,tx,z+s*this.size*.089,520+j*59,
            radius*(twins?.8:1),'bloom',j,0);
          f.near=near;f.big=big;f.twin=twins;
        }
        this.cue(twins?'并蒂莲 · 轻拂水面散开':big>.75?'轻轻画圈，雨珠会分成两颗':'横向轻甩，雨珠打水漂');
      }
      this.drops.length=0;
      c.jolt=-32;c.mass=.025;
      c.ty=Math.max(this.y+this.depth*.18,c.ty-this.size*.47);
      c.tx=clamp(c.tx-(h.x-this.w*.5)*.26,this.size*.6,this.w-this.size*.6);
    }
    fly(t,x,y,tx,ty,duration,size,kind,j,bounces){
      if(this.flights.length>=12)this.flights.shift();
      const f={t,x,y,tx,ty,duration,size,kind,j,bounces};
      this.flights.push(f);return f;
    }
    scatter(f,dir,t){
      if(this.reduced)return;
      for(let j=0;j<9;j++){
        if(this.petals.length>=34)this.petals.shift();
        const wind=dir*(.3+Math.random()*.85);
        this.petals.push({x:f.x,y:f.y,t:t+j*32,wind,angle:Math.random()*6.28,
          lift:this.size*(.28+Math.random()*.78),twin:f.twin});
      }
    }
    ring(x,y,volume,drift=0){
      if(this.rings.length>=15)this.rings.shift();
      this.rings.push({x,y,volume,drift,t:time()});
    }
    land(f,t){
      const {tx:x,ty:y}=f;
      const pan=x/this.w;
      if(f.kind==='bloom'){
        const id=f.twin?(f.j?7:4):f.near>.54?2:5;
        this.sound.note(t,id,.72+f.big*.17,pan,true);
        for(let i=this.flowers.length-1;i>=0;i--){
          const other=this.flowers[i];
          if(Math.hypot(x-other.x,(y-other.y)*1.6)<this.size*.49)this.flowers.splice(i,1);
        }
        if(this.flowers.length===6)this.flowers.shift();
        this.flowers.push({x,y,t,twin:f.twin,near:f.near,size:.345+.17*f.big+.1*f.near,side:f.j,
          load:clamp(f.size/this.size*5,.43,1.22)});
        this.ring(x,y,.79+.26*f.big);
      }else{
        this.sound.note(t,tones[5-f.bounces-f.j],.64-f.j*.12,pan);
        this.ring(x,y,(.85-f.j*.18)*(.65+.18*f.bounces),clamp((x-f.x)/f.duration,-.77,.77));
        if(f.bounces) {
          const nextX=x+(x-f.x)*.7;
          this.fly(t,x,y,clamp(nextX,8,this.w-8),y+6,f.duration*.75,f.size*.68,'skip',f.j,f.bounces-1);
        }
      }
    }
    integrate(t,dt){
      const c=this.cup,h=this.hand,age=h?t-h.down:0;
      const speed=h?Math.hypot(h.vx,h.vy)*Math.exp(-(t-h.t)/106):0;
      const force=h?h.pressure:0;
      // Unmoving fingers let the shower pass. A real displacement,
      // not pressure changes or jitter, stirs the clouds again.
      const hush=h?Math.exp(-Math.max(0,t-h.stir-3300)/1590):0;
      const density=h?hush*clamp(.31+.55*(1-Math.exp(-age/1030))+force*.14+.057*Math.sin(age*.003)) :0;
      this.rain=lerp(this.rain,density,1-Math.exp(-dt*(h?4:this.clearing?4.7:.67)));
      this.wind=lerp(this.wind,h?h.vx*Math.exp(-(t-h.t)/210)*.7:0,1-Math.exp(-dt*(h?9:1.9)));
      const n=Math.ceil(dt/.013);
      for(let i=0;i<n;i++){
        const step=dt/n;
        c.vx+=((c.tx-c.x)*113-c.vx*16)*step;
        c.vy+=((c.ty-c.y)*113-c.vy*16)*step;
        c.x+=c.vx*step;c.y+=c.vy*step;
        c.jolt+=(-145*c.bob-c.jolt*9)*step;c.bob+=c.jolt*step;
      }
      c.depth=clamp((c.y-this.y)/this.depth/.73);
      c.size=this.size*(.63+.37*c.depth);
      c.tilt=lerp(c.tilt,clamp(c.vx/1330,-.36,.36),1-Math.exp(-dt*8));
      c.roll=lerp(c.roll,clamp(-c.vx/1300,-.44,.44),1-Math.exp(-dt*10));
      c.drift=lerp(c.drift,clamp(-c.vy/1900,-.28,.28),1-Math.exp(-dt*10));
      c.split=lerp(c.split,h?.twin?1:0,1-Math.exp(-dt*11));
      c.mass=h?clamp(c.mass+dt*(.255+force*.13+this.rain*.073)*(1-c.mass*.76)):lerp(c.mass,.07,dt*2.2);
      if(h){
        if(hush<.14)this.cue('指尖轻移，雨又来了');
        else if(h.twin)this.cue('两颗雨珠，松手开并蒂莲');
        else if(t-h.stir>300 && age>850)this.cue(c.depth<.55?'远处细雨 · 松手开花':'近处听荷 · 松手开花');
        if(hush>.15 && t>=this.next){
          this.next=t+530+Math.random()*580;
          this.ring(c.x,c.y+c.size*.21,.59+this.rain*.24);
        }
        if(hush>.12 && t>this.tickNote){
          this.tickNote=t+660+Math.random()*1150;
          this.sound.note(t,tones[(Math.floor(t*.01)+Math.floor(c.x*.01))%6],(.17+force*.13)*hush,c.x/this.w);
        }
      }
      for(let j=this.flights.length-1;j>=0;j--){
        const f=this.flights[j];if(t-f.t<f.duration)continue;
        this.flights.splice(j,1);this.land(f,t);
      }
      for(const list of [this.flowers,this.petals,this.rings]){
        const life=list===this.flowers?24300:list===this.petals?2600:2330;
        for(let j=list.length-1;j>=0;j--)if(t-list[j].t>life)list.splice(j,1);
      }
      this.sound.mix(t,this.rain,c.depth,c.x/this.w,clamp(this.wind+speed*.13,-1,1));
    }
    frame(t){
      const active=(this.hand && t-this.hand.stir<5000) || this.flights.length || this.rain>.015 || this.petals.length || this.rings.length;
      const elapsed=t-this.last;
      if(elapsed<(active?15:this.flowers.length?60:155))return;
      const dt=Math.min(.065,elapsed*.001);
      this.last=t;
      this.integrate(t,dt);
      this.art.paint(this,t,dt);
    }
  }
  RainPiano.Lotus=Lotus;
})();
