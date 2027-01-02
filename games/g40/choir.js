// One phrase at a time. A new hand always wins over a reply.
// Only the eight most recent notes live here; no score or reward storage.
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const now=()=>performance.now();
  const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
  const names=['1','2','3','4','5','6','7','1̇'];
  const layer='frog-song';
  const pluck={modes:[[1,1,.005,.28],[2,.32,.018,.135],[3,.093,.02,.071]]};
  // The sac and the sound share the same pressure curve. A short train
  // of laryngeal pulses opens into a resonant vowel, then loses air.
  // Only the edges bend in pitch. The centre carries the player's note.
  const calls=new Map();
  function call(i,v,gap,stroke=false){
    const short=gap<303;
    const key=i+8*v+16*Number(short)+32*Number(stroke);
    if(calls.has(key))return calls.get(key);
    const duration=stroke?487:(short?262:398)+(v?24:0)-3*i;
    const pulses=(v?12:9)+(short?-3:0)+(stroke?4:0);
    const wave=u=>Math.sin(Math.PI*(.18+pulses*u*(1.14-.14*u)));
    const pressure=u=>{
      if(u<=0||u>=1)return 0;
      const chirp=v?.415:.3;
      const body=Math.sin(Math.PI*Math.min(1,u/chirp));
      const end=Math.sin(Math.PI*Math.max(0,(u-chirp*.68)/(1-chirp*.68)));
      return (.86*body+end*(stroke?1.06:v?.65:.82)*(1-u*.72))
        *Math.min(1,(1-u)*2);
    };
    let sample;
    function render(ctx,hz){
      // At most 8 notes x 2 singers x 3 inflections, built on demand.
      const rate=24000;
      const buf=ctx.createBuffer(1,Math.ceil(duration*.001*rate),rate);
      const data=buf.getChannelData(0);
      const tau=2*Math.PI*hz/rate,high=i/7;
      let phase=0,seed=613+i*77+v,breath=0;
      for(let n=0;n<data.length;n++){
        const u=n/(data.length-1),p=pressure(u),w=wave(u);
        const pulse=w*w*(.5+.5*w*w);
        const bend=v?.205:.257;
        const curve=1-bend*Math.max(0,1-u*7.36)**1.4
          +.017*(pulse-.4375)+.002*Math.sin(32*u)
          +(stroke?.108:.006)*Math.max(0,1-Math.abs(u-.52)*9)
          -(stroke?.54*Math.max(0,u-.51):.21*Math.max(0,u-.68));
        phase+=tau*curve;
        const a=Math.sin(phase),b=Math.cos(phase);
        const h2=2*a*b,h3=2*h2*b-a,h4=2*h3*b-h2,h5=2*h4*b-h3;
        const open=Math.sin(Math.PI*(u*.88+.12));
        const edge=(.24+.76*pulse)*(1-.28*high);
        const throat=(v?.27:.36)*h2*(1-.76*open)
          +h3*(.13+(v?.255:.16)*open)+h4*(.14+.09*open)+h5*(v?.23:.14)*open;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        breath=.72*breath+.28*(seed/2147483648-1);
        const air=breath*(.064+.19*edge);
        const reed=(.54+.46*pulse)*a+edge*throat+air;
        data[n]=p*(stroke?.98:1.31)*reed;
      }
      return buf;
    }
    const song={duration,sac(ms){
      const u=clamp(ms/duration,0,1);
      return Math.sqrt(pressure(u))*(.91+.107*wave(u)**2);
    },sound(ctx,voice,hz,at,level){
      if(!sample)sample=render(ctx,hz);
      const src=ctx.createBufferSource(),gain=ctx.createGain();
      src.buffer=sample;gain.gain.value=level;
      src.connect(gain).connect(voice.gate);
      voice.nodes.push(src,gain);voice.oscillators.push(src);
      src.start(at);
    }};
    calls.set(key,song);
    return song;
  }
  // A third above low notes, a third below high ones. At the end,
  // settle on the fifth of the tonic rather than extending the scale.
  const partner=[2,3,4,5,2,3,4,5];
  const invitation='轻点水珠，听小蛙学唱';
  class Choir {
    constructor(opts){
      Object.assign(this,opts);
      this.input.choir=this;
      this.open=false;
      this.art=new RainPiano.Marsh(this.pond);
      this.keys=$('lily-keys');this.other=$('croak');
      this.score=$('fireflies');this.line=$('frog-line');
      this.hands=new Map();this.last=0;this.song=null;this.take=null;this.reply=null;
      this.heard=new WeakSet();
      this.track=[];this.current=[-1,-1];
      this.pads=names.map((name,i)=>{
        const b=document.createElement('button');
        b.type='button';b.setAttribute('aria-label',RainPiano.notes[i].solfege+' 水珠');
        b.setAttribute('aria-pressed','false');
        const label=document.createElement('span');label.textContent=i===7?'1':name;b.append(label);
        this.keys.appendChild(b);
        this.bind(b,'click',e=>{if(!e.detail&&this.open){this.down('assist',i);this.up('assist');}});
        return {b,label,i,pulse:0,depth:0,vel:0,tip:0,spin:0,side:-1,lit:-1};
      });
      const {bind,keys:k}=this;
      bind($('frog-door'),'click',()=>this.enter());
      bind($('leave-choir'),'click',()=>this.exit());
      bind($('frog-rest'),'click',()=>this.interrupt());
      // Short taps keep the original swap. Stroking a brow is a separate
      // gesture and never edits the notes or starts a second transport.
      const face=this.other;
      this.pet=null;
      bind(face,'contextmenu',e=>e.preventDefault());
      bind(face,'pointerdown',e=>{
        if(!this.open||this.hands.size||this.pet||e.button!==0)return;
        this.wake();
        try{face.setPointerCapture(e.pointerId);}catch{}
        const x=e.clientX,y=e.clientY;
        const who=this.art.pair>.62&&x>this.w*.5?1:0;
        this.pet={id:e.pointerId,x,y,u:x,v:y,t:now(),who,rub:false};
      });
      bind(face,'click',e=>{if(!e.detail)this.swap();});
      bind(k,'contextmenu',e=>e.preventDefault());
      bind(k,'touchstart',()=>this.audio.unlock(),{passive:true});
      bind(k,'pointerdown',e=>{
        if(!this.open||e.button!==0)return;
        e.preventDefault();
        try{k.setPointerCapture(e.pointerId);}catch{}
        this.down(e.pointerId,this.at(e.clientX,e.clientY),e.clientX,e.clientY,e.pressure);
      });
      // On WebKit, touchcancel can defer lostpointercapture until the
      // *next* stroke, and even send its pointerup to the previous target.
      // Track the original owner by id, even when the finger crosses modes.
      const owner=id=>this.pet?.id===id?this.pet:this.hands.get(id);
      bind(window,'pointermove',e=>{
        if(!this.open||!owner(e.pointerId))return;
        if(e.pointerType==='mouse'&&!(e.buttons&1)){this.interrupt();return;}
        if(this.pet?.id===e.pointerId)this.stroke(e);
        else this.slide(e);
      },{capture:true});
      bind(window,'pointerup',e=>{
        if(!this.open)return;
        const h=owner(e.pointerId);if(!h)return;
        if(h!==this.pet){this.slide(e);this.up(e.pointerId);return;}
        this.stroke(e);this.pet=null;
        if(this.hands.size)return;
        if(h.rub||now()-h.t>=355){
          this.art.until=Math.max(this.art.until,now()+720);
          if(!this.reply&&!this.take)this.coax(h.who,true);
        }else this.swap();
      },{capture:true});
      bind(window,'gotpointercapture',e=>{
        const h=owner(e.pointerId);
        if(h&&e.target===(h===this.pet?face:k))h.captured=true;
      },{capture:true});
      for(const type of ['pointercancel','lostpointercapture'])bind(window,type,e=>{
        const h=owner(e.pointerId);if(!h)return;
        const target=h===this.pet?face:k;
        if(type==='lostpointercapture'&&(!h.captured||target!==e.target))return;
        if(h===this.pet){this.dropPet();this.art.until=now()+710;}
        else this.interrupt();
      },{capture:true});
      // Shift can turn a held 1 into ! before keyup. Release by its
      // physical key so a modifier never leaves an immortal hand behind.
      const keyId=e=>'key'+(e.code&&e.code!=='Unidentified'?e.code:e.key);
      bind(window,'keydown',e=>{
        if(!this.open||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.defaultPrevented||
          e.composedPath().some(el=>el.tagName==='DIALOG'))return;
        if(e.key==='Escape'){e.preventDefault();this.exit();return;}
        const i=this.pads.findIndex(p=>p.b===e.target);
        if(i>=0 && e.key.startsWith('Arrow')){
          const d=({ArrowUp:-this.cols,ArrowDown:this.cols,ArrowLeft:-1,ArrowRight:1})[e.key];
          e.preventDefault();this.pads[clamp(i+d,0,7)].b.focus({preventScroll:true});return;
        }
        const n=/^[1-8]$/.test(e.key)?Number(e.key)-1:[' ','Enter'].includes(e.key)?i:-1;
        if(n<0)return;
        e.preventDefault();
        if(!e.repeat)this.down(keyId(e),n);
      });
      bind(window,'keyup',e=>this.up(keyId(e)));
      const fit=()=>{
        if(!this.open)return;
        if(this.hands.size||this.pet)this.interrupt();
        this.fit();this.display();this.last=0;
      };
      bind(window,'resize',fit);bind(this.visual.reduced,'change',fit);
      $('frog-door').hidden=false;
    }
    cue(s){
      if(this.line.textContent!==s)this.line.textContent=s;
      $('frog-rest').hidden=!(this.reply||this.take);
    }
    wake(){
      if(this.audio.volume && ['off','interrupted','error'].includes(this.audio.state))this.audio.start();
    }
    // A copy of the player's last phrase can be sung on request. Neither
    // reading it nor changing singers sends notes back to the old transport.
    rememberKeys(){
      if(this.band?.parts.length || this.phrase.mode==='free')return;
      const source=this.phrase.recording?this.phrase.draft:this.phrase.track;
      if(!source.length||source.every(n=>this.heard.has(n)))return;
      for(const n of source)this.heard.add(n);
      const notes=source.slice(-8).map(n=>({i:n.id,t:n.t}));
      this.song={notes,pair:false,fromKeys:true};
    }
    enter(){
      if(this.open||this.input.pointers.size||this.input.voyage||
        this.input.rill?.open||this.input.lotus?.open)return;
      this.input.reset(true);
      this.rememberKeys();
      this.wasPlaying=this.phrase.playing;
      if(this.wasPlaying)this.phrase.pause();
      this.before=this.phrase.now();this.band?.pause();this.input.band=null;
      this.visual.reset();this.open=true;
      document.body.dataset.choir='';
      $('choir').hidden=false;
      this.wake();this.fit();this.interrupt();
      this.pads[0].b.focus({preventScroll:true});
      this.frame(now());
    }
    exit(){
      if(!this.open)return;
      this.interrupt();this.open=false;
      $('choir').hidden=true;delete document.body.dataset.choir;
      this.input.band=this.band;
      this.phrase.offset-=this.phrase.now()-this.before;
      if(this.wasPlaying && this.phrase.phase==='paused')this.phrase.start(true);
      this.band?.resume();this.phrase.update();this.input.measure();
      $('frog-door').focus({preventScroll:true});
    }
    fit(){
      const w=this.w=this.pond.lake.clientWidth,h=this.h=this.pond.lake.clientHeight;
      this.still=this.visual.reduced.matches;
      const high=$('home-link').getBoundingClientRect().bottom;
      const bottom=$('frog-line').parentElement.getBoundingClientRect().top;
      const horizon=this.horizon=this.pond.y;
      this.sky=Math.max(high+8,Math.min(horizon*.31,high+28));
      const water=bottom-horizon;
      const wide=w>=500&&h<=560 || w>=760 && w>h*1.18;
      this.cols=wide?8:4;
      const span=Math.min(w*.96,wide?980:520);
      const top=horizon+water*(wide?.56:.521);
      const height=(bottom-top)*.975;
      const left=(w-span)/2;
      const dx=span/this.cols,dy=height/(8/this.cols);
      this.grid={left,top,dx,dy};
      Object.assign(this.keys.style,{left:left+'px',top:top+'px',width:span+'px',height:height+'px',
        gridTemplateColumns:'repeat('+this.cols+',1fr)',gridTemplateRows:wide?'1fr':'1fr 1fr'});
      const r=Math.min(dx*.451,dy*.405);
      for(const p of this.pads){
        const arc=Math.abs(p.i%this.cols-(this.cols-1)/2)/(this.cols/2);
        p.x=left+dx*(p.i%this.cols+.5);
        p.y=top+dy*(Math.floor(p.i/this.cols)+.5)+(arc-.5)*r*.55;
        p.r=r;p.shift=(arc-.5)*r*.55;
        p.label.style.transform='translateY('+p.shift+'px)';
      }
      this.cy=horizon+water*.332;
      this.radius=Math.min(w*.282,water*.262,153);
      Object.assign(this.other.style,{left:'9%',width:'82%',top:(this.cy-this.radius*1.26)+'px',
        height:Math.min(this.radius*1.76,top-this.cy+this.radius*1.26)+'px'});
      this.art.fit(this);
    }
    at(x,y){
      const {left,top,dx,dy}=this.grid;
      const col=clamp(Math.floor((x-left)/dx),0,this.cols-1);
      const row=clamp(Math.floor((y-top)/dy),0,8/this.cols-1);
      return col+row*this.cols;
    }
    dropPet(){
      if(!this.pet)return;
      const {id}=this.pet;this.pet=null;
      try{this.other.releasePointerCapture(id);}catch{}
    }
    stroke(e){
      const h=this.pet;if(h?.id!==e.pointerId)return;
      h.x=e.clientX;h.y=e.clientY;
      h.rub ||= Math.hypot(h.x-h.u,h.y-h.v)>14;
    }
    coax(who,rub){
      const i=this.song?.notes.at(-1).i??0;
      const pitch=who?partner[i]:i,tone=call(pitch,who,450,rub);
      const f=this.art.singers[who];f.pitch=pitch;
      this.art.pat(now(),who,tone);
      if(!this.still)this.art.splash(now(),f.x,f.y,this.radius*.84,who);
      this.play(pitch,who,rub?.55:.59,0,tone);
    }
    play(id,voice,strength,offset=0,tone=pluck){
      if(this.audio.state!=='on'||!this.audio.volume||document.hidden)return;
      const p=this.pads[id],pan=p.x/this.w*2-1;
      this.audio.play(id,offset,{kind:'rain',echo:true,layer,part:tone,
        level:strength,pan:voice<0?pan:pan*.5+(voice?.47:-.33),x:0,y:0});
    }
    down(id,i,x=this.pads[i].x,y=this.pads[i].y,pressure=.5){
      if(!this.open||this.hands.has(id))return;
      this.wake();
      const t=now();
      if(!this.take){
        this.art.trips.length=0;
        this.audio.stopEcho(layer);this.reply=null;
        this.take={notes:[],pair:false};this.pluckTime=0;
        this.current=[-1,-1];
      }
      this.dropPet();
      const weight=clamp(.8+.4*(pressure||.5),.81,1.2);
      this.hands.set(id,{i,x,y,at:t,px:x,py:y,weight});
      this.record(i,t,false,weight);this.art.follow(x,y);
    }
    slide(e){
      const hand=this.hands.get(e.pointerId);
      const x=e.clientX,y=e.clientY,{dx,dy,top,left}=this.grid;
      if(y<top-22||y>top+dy*8/this.cols+22||x<left-22||x>this.w-left+22)return;
      this.art.follow(x,y);
      // Keep the original interpolation origin until the next crossing.
      // Within a single pearl the pressure centre still moves.
      hand.px=x;hand.py=y;
      if(e.pressure)hand.weight=clamp(.8+.4*e.pressure,.81,1.2);
      const tx=left+(hand.i%this.cols+.5)*dx,ty=top+(Math.floor(hand.i/this.cols)+.5)*dy;
      // A small lip between pearls resists tremor. Interpolate a quick
      // sweep so a missing pointer sample doesn't skip a middle pearl.
      if(Math.abs(x-tx)<dx*.564 && Math.abs(y-ty)<dy*.564)return;
      const count=Math.ceil(3*Math.max(Math.abs(x-hand.x)/dx,Math.abs(y-hand.y)/dy));
      const t=now();
      const brush=clamp(Math.hypot(x-hand.x,y-hand.y)/Math.max(1,t-hand.at)*.51,0,1);
      for(let j=1;j<=count;j++){
        const u=j/count;
        const i=this.at(hand.x+(x-hand.x)*u,hand.y+(y-hand.y)*u);
        if(i===hand.i)continue;
        const prev=hand.i;hand.i=i;
        this.light(prev,false);
        this.record(i,t-Math.min(85,t-hand.at)*(1-u),true,.8+.25*brush);
      }
      Object.assign(hand,{x,y,at:t});this.art.follow(x,y);
    }
    light(i,on){
      const held=on||[...this.hands.values()].some(h=>h.i===i);
      this.pads[i].b.setAttribute('aria-pressed',String(held));
    }
    record(i,t,linked,weight){
      const a=this.take.notes,prev=a.at(-1);
      if(a.length===8)a.shift();
      const beat=prev?Math.max(t,prev.t+1):t;
      a.push({i,t:beat});if(linked)this.take.pair=true;
      this.light(i,true);
      this.until=Infinity;
      // A single coalesced move can cross several pads. Give adjacent
      // attacks a little room without holding back a fresh finger.
      const at=now();
      if(!linked||this.pluckTime-at<125){
        const delay=linked?Math.max(0,this.pluckTime-at):0;
        this.play(i,-1,(linked?.53:.69)*Math.sqrt(weight),delay*.001);
        this.pluckTime=at+delay+22;
      }
      this.display();this.hit(i,-1,a.length-1,t,null,weight);
      this.cue(this.take.pair?'另一只小蛙也听见了':'小蛙在听');
    }
    up(id){
      const h=this.hands.get(id);if(!h)return;
      this.hands.delete(id);this.light(h.i,false);
      if(this.hands.size)return;
      const a=this.take.notes;
      this.until=now()+clamp(a.length>1?(a.at(-1).t-a.at(-2).t)*1.34:775,691,1100);
    }
    hit(i,voice,index,t,tone,weight=1){
      const p=this.pads[i],side=Math.max(0,voice);
      p.vel=clamp(.3*p.vel+(voice<0?2.25:1.77)*weight,-2,3);p.pulse=1;p.side=voice;
      this.art.hit(this,i,voice,index,t,tone);
      const a=this.track[side];
      if(a?.[this.current[side]])a[this.current[side]].el.removeAttribute('aria-current');
      this.current[side]=index;
      if(a?.[index])a[index].el.setAttribute('aria-current','step');
    }
    display(){
      const song=this.take||this.song,sky=this.score;
      this.track=[];sky.replaceChildren();
      this.other.setAttribute('aria-label',!song?'摸摸小蛙':song.fromKeys?'听小蛙唱刚才的琴声':song.pair?'点小蛙听独唱':'点小蛙听合唱');
      if(!song){sky.setAttribute('aria-label','夜空');return;}
      const {notes:a,pair}=song,span=Math.min(this.w*.817,480);
      const gaps=a.map((n,j)=>j?clamp((n.t-a[j-1].t)/360,.76,1.35):0);
      const sum=gaps.reduce((s,v)=>s+v,0),unit=Math.min(50,span/(sum||1));
      const room=Math.max(35,this.horizon-this.sky-5);
      const range=Math.min(pair?room*.4:room*.66,56);
      const labels=[];
      // Keep both voices clear of the moon, including the high Do.
      const mx=this.pond.mx,my=this.pond.my;
      for(let v=0;v<=(pair?1:0);v++){
        let x=this.w/2-sum*unit*.5;
        const row=this.track[v]=[];
        const line=[];
        for(let j=0;j<a.length;j++){
          const note=a[j],i=v?partner[note.i]:note.i;
          x+=unit*gaps[j];
          let y=this.sky+room*(pair?v?.79:.268:.5)+range*(.5-i/7);
          const separation=clamp(this.pond.radius+10,15,25);
          if(room>84 && Math.abs(x-mx)<separation && Math.abs(y-my)<separation)
            y+=y>my||v?separation-(y-my):-separation-(y-my);
          const el=document.createElement('span');el.textContent=names[i];
          if(v)el.className='sister';
          el.style.left=x+'px';el.style.top=y+'px';
          if(j===this.current[v])el.setAttribute('aria-current','step');
          sky.appendChild(el);row.push({x,y,el});line.push(RainPiano.notes[i].solfege);
        }
        labels.push((v?'和声 ':'旋律 ')+line.join(' '));
      }
      sky.setAttribute('aria-label',labels.join('，'));
    }
    swap(){
      if(this.hands.size||!this.open)return;
      this.wake();
      if(this.take){this.take.pair=!this.take.pair;this.respond(this.take);return;}
      if(this.song){this.respond({notes:this.song.notes,pair:!this.song.fromKeys&&!this.song.pair});return;}
      this.coax(0,false);this.cue('划过几颗水珠，听合唱');
    }
    respond(song){
      this.art.trips.length=0;this.audio.stopEcho(layer);this.take=null;this.song=song;
      this.current=[-1,-1];this.display();
      const t=now(),{pair,notes}=song;
      const queue=[];
      let at=t+(pair?329:105);
      for(let j=0;j<notes.length;j++){
        const i=notes[j].i;
        const gap=clamp(notes[j+1]?.t-notes[j].t||390,pair?238:174,1080);
        queue.push({at,i,v:0,j,gap});
        if(pair)queue.push({at:at+Math.min(gap*.442,168),i:partner[i],v:1,j,gap});
        at+=gap;
      }
      this.reply={queue,end:queue.at(-1).at+845};
      this.art.join(pair,t);
      this.cue(pair?'两只小蛙在合唱':'小蛙在学你唱');
    }
    interrupt(){
      // Blur and rotation can precede pointercancel. Drop any captures
      // here, or WebKit may deliver the next toolbar click to the keys.
      this.dropPet();
      for(const id of this.hands.keys()){
        this.hands.delete(id);
        if(typeof id==='number'){
          try{this.keys.releasePointerCapture(id);}catch{}
        }
      }
      for(const p of this.pads){
        p.vel=p.depth=p.pulse=p.tip=p.spin=0;p.lit=-1;
        p.b.setAttribute('aria-pressed','false');
        p.label.style.transform='translateY('+p.shift+'px)';
      }
      this.pluckTime=0;this.reply=this.take=null;
      this.audio.stopEcho(layer);
      this.art.reset(!!this.song?.pair);
      this.current=[-1,-1];this.last=0;
      this.display();
      this.cue(this.song?.fromKeys?'点小蛙，唱刚才那句':this.song?'点小蛙，换个唱法':invitation);
    }
    frame(t){
      const active=this.pet||this.take||this.reply||this.art.live(t);
      if(this.still&&!active&&this.last)return;
      if(t-this.last<(active&&!this.still?15:this.still?46:49))return;
      const dt=Math.min(55,t-this.last)*.001;this.last=t;
      if(this.take&&t>=this.until)this.respond(this.take);
      if(this.reply){
        const {queue,end}=this.reply;
        while(queue.length&&queue[0].at<=t){
          const {at,i,v,j,gap}=queue.shift();
          if(t-at>205)continue;
          const tone=call(i,v,gap);
          this.hit(i,v,j,t,tone);
          const weight=j===0?1:j===this.song.notes.length-1?.94:.91+.065*Math.cos(j*1.76+i*.9);
          this.play(i,v,weight*(v?.54:this.song.pair?.69:.83),0,tone);
        }
        if(t>end){
          this.reply=null;
          this.cue(this.song.pair?'点小蛙，再听独唱':'连划水珠，叫来另一只');
        }
      }
      this.art.paint(this,t,dt);
    }
  }
  RainPiano.Choir=Choir;
})();
