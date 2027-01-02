// A pluck sounds now, its falling bead answers at the water. Left and right
// sweeps bring in independent schools. No score or reward state is shared.
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
  const keys=[0,1,2,4,5,7,1,2];
  const labels=['Do','Re','Mi','Sol','La','高音 Do','高音 Re','高音 Mi'];
  const layer='silk';
  // Two pentatonic registers over the existing correctly tuned keys. The
  // partials stay harmonic, even when a finger pulls the whole curtain down.
  const harp=[
    [[1,1,.004,.31],[2,.32,.011,.155],[3,.14,.009,.095],[5,.045,.016,.07]],
    [[1,1,.006,.38],[2,.15,.014,.22],[3,.13,.016,.12],[.5,.29,.019,.32]]
  ];
  const pool=[
    [[1,1,.012,.34],[2,.28,.014,.19],[3,.085,.021,.11]],
    [[.5,1,.036,.54],[1,.65,.018,.4],[1.5,.18,.026,.22]]
  ];
  const voices=table=>table.map(modes=>[ {modes}, {modes:modes.map(([n,...rest])=>[2*n,...rest])} ]);
  const plucked=voices(harp),landed=voices(pool);
  const cushion={modes:[[.5,1,.075,.65],[1,.53,.066,.46],[1.5,.21,.04,.29]]};

  class Rill {
    constructor(opts) {
      Object.assign(this,opts);
      this.input.rill=this;
      this.open=false;
      this.surface=$('strings');
      this.fry=[$('azure'),$('amber')];
      this.threads=keys.map(()=>({x:0,y:0,dx:0,dy:0,vx:0,vy:0,at:-5000,color:0}));
      this.hands=new Map();
      this.parts=[null,null];this.beads=[];this.rings=[];
      this.art=new RainPiano.Reeds(this.pond);
      if(RainPiano.Moonbow)this.bow=new RainPiano.Moonbow(this);
      const {bind}=opts;
      this.nodes=keys.map((id,k)=>{
        const b=document.createElement('button');
        b.type='button';b.setAttribute('aria-label',labels[k]+' 雨珠');
        bind(b,'click',e=>{if(e.detail===0)this.key(k);});
        this.surface.appendChild(b);
        return b;
      });
      $('reed').hidden=false;
      bind($('reed'),'click',()=>this.enter());
      bind($('fold'),'click',()=>this.exit());
      bind($('quiet'),'click',()=>this.clear());
      this.fry.forEach((b,i)=>bind(b,'click',()=>this.hush(i)));
      bind(this.surface,'contextmenu',e=>e.preventDefault());
      bind(this.surface,'pointerdown',e=>this.down(e));
      bind(this.surface,'pointermove',e=>this.move(e));
      bind(this.surface,'pointerup',e=>this.lift(e));
      for(const type of ['pointercancel','lostpointercapture'])bind(this.surface,type,e=>this.cancel(e.pointerId));
      bind(this.surface,'touchstart',()=>this.audio.unlock(),{passive:true});
      bind(window,'keydown',e=>{
        if(!this.open || e.ctrlKey || e.metaKey || e.altKey || e.isComposing ||
          e.composedPath().some(el=>el.tagName==='DIALOG'))return;
        if(e.defaultPrevented)return;
        const k=this.nodes.indexOf(e.target);
        if(e.key==='Escape'){e.preventDefault();this.exit();}
        if(/^[1-8]$/.test(e.key) && !e.repeat){e.preventDefault();this.key(+e.key-1);}
        if(k<0)return;
        if(e.key==='ArrowUp' || e.key==='ArrowDown'){
          e.preventDefault();this.speed=clamp(this.speed+(e.key==='ArrowDown'?.12:-.12),-1,1);
          this.cue(this.speed>0?'雨点加快了':'雨点放慢了');
        }
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
          e.preventDefault();
          this.nodes[clamp(k+(e.key==='ArrowLeft'?-1:1),0,7)].focus({preventScroll:true});
        }
      });
      const resize=()=>{
        if(!this.open)return;
        // A layout change ends the current drag, not the music. Reproject
        // falling notes and swimming fish without changing the sound clock.
        for(const id of this.hands.keys())this.cancel(id);
        const a=this.art,{left,top,span,area}=a;
        const fish=a.fish.map(f=>({...f}));
        const last=this.last;
        this.fit();
        const x=v=>a.left+(v-left)*a.span/span;
        const y=v=>a.top+(v-top)*a.area/area;
        for(const d of this.beads){
          d.x0=x(d.x0);d.y0=y(d.y0);d.x=x(d.x);d.y=y(d.y);
          if(d.kick)d.kick*=a.span/span;
        }
        for(const ring of this.rings)ring.x=a.cx(ring.id);
        fish.forEach((f,i)=>Object.assign(a.fish[i],{
          x:x(f.x),tx:x(f.tx),y:y(f.y),a:f.a,life:f.life,at:f.at
        }));
        this.update();
        this.last=last;
      };
      bind(window,'resize',resize);bind(this.visual.reduced,'change',resize);
    }
    wake(){
      if(this.audio.volume && ['off','interrupted','error'].includes(this.audio.state))this.audio.start();
    }
    enter(){
      if(this.open || this.input.pointers.size || this.input.voyage)return;
      this.input.reset(true);
      this.previous=this.phrase.playing;
      if(this.previous)this.phrase.pause();
      this.before=this.phrase.now();
      this.band?.pause();this.input.band=null;
      this.visual.reset();
      this.open=true;
      document.body.dataset.rill='';
      $('rill').hidden=false;
      this.wake();this.fit();this.clear(true);
      this.nodes[0].focus({preventScroll:true});
      const now=performance.now();
      // Let the clicked dew pendant fall once. Only playing the large
      // strings can create the repeating voices.
      this.release(6,0,now,.66);
      this.last=now-40;this.frame(now);
    }
    fit(){
      this.art.fit(this);
      this.bow?.fit();
      this.reduced=this.visual.reduced.matches;
      this.last=0;
    }
    exit(){
      if(!this.open)return;
      this.interrupt();
      this.open=false;
      $('rill').hidden=true;
      delete document.body.dataset.rill;
      this.input.band=this.band;
      this.phrase.offset-=this.phrase.now()-this.before;
      if(this.previous && this.phrase.phase==='paused')this.phrase.start(true);
      this.band?.resume();this.phrase.update();this.input.measure();
      $('reed').focus({preventScroll:true});
    }
    interrupt(){this.clear(true);}
    clear(hard=false){
      for(const id of this.hands.keys())this.cancel(id);
      this.bow?.reset();
      this.parts.fill(null);this.beads.length=0;this.rings.length=0;
      this.speed=0;this.pair=0;this.lastPluck=0;this.showRingsAt=0;
      if(hard){
        this.audio.stopEcho(layer);
        this.art.reset(this);
      }
      // With an intentional stop let the already sounding notes decay.
      this.update();
    }
    cue(line){
      if($('current').textContent!==line)$('current').textContent=line;
    }
    update(){
      const count=Number(!!this.parts[0])+Number(!!this.parts[1]);
      $('quiet').disabled=count===0;
      for(let i=0;i<2;i++)this.fry[i].hidden=!this.parts[i];
      this.nodes.forEach((b,i)=>{
        const active=this.parts.some(p=>p?.notes.some(n=>n.id===i));
        b.setAttribute('aria-pressed',String(active));
      });
      if(count<2){this.pair=0;this.showRingsAt=0;}
      if(count===2)this.cue('上推放慢，下拉加快');
      else if(count===1)this.cue(this.parts[0]?'往左拨，唤一尾金鱼':'往右拨，唤一尾青鱼');
      else this.cue(this.bow?'横拨雨珠 · 也可划月弓':'横拨雨珠，听一串水声');
      this.last=Math.min(this.last||0,performance.now()-32);
    }
    hush(i){
      const p=this.parts[i];if(!p)return;
      this.parts[i]=null;
      this.beads=this.beads.filter(d=>d.track!==p);
      this.update();
    }
    key(k){
      if(!this.open)return;
      this.wake();
      const now=performance.now(),i=k<4?0:1;
      this.release(k,i,now,.97,true);
      this.start(i,[{id:k,space:560}],now);
    }
    at(x){return clamp(Math.floor((x-this.art.left)/this.art.step),0,7);}
    down(e){
      if(e.button!==0 || this.hands.size>=4 || !this.open)return;
      e.preventDefault();this.wake();
      if(this.bow)this.bow.flight=null;
      this.cancel(e.pointerId);
      try{this.surface.setPointerCapture(e.pointerId);}catch{}
      const x=e.clientX,y=e.clientY,k=this.at(x);
      const t=performance.now();
      const h={sx:x,sy:y,x,y,k,last:t,speed:this.speed,
        list:[{id:k,space:530}],i:k<4?0:1,kind:'touch',next:t+510};
      this.hands.set(e.pointerId,h);
      // Catch a free-falling echo below the string, never intercept
      // a normal crosswise pluck on the pendants.
      // Every occupied water ring is also a stationary handle for the
      // corresponding note. This works when motion is reduced or an airborne
      // bead goes by too quickly. At a shared pool, pick the nearer half.
      const a=this.art;
      if(Math.abs(y-a.water)<clamp(a.area*.056,17,31)){
        const preferred=x<=a.cx(k)?0:1;
        for(const i of [preferred,1-preferred]){
          const track=this.parts[i],slot=track?.notes.findIndex(n=>n.id===k);
          if(slot==null || slot<0)continue;
          h.drop={id:k,i,track,slot,x:a.cx(k),y:a.water,start:t,lands:t+320,level:.68,anchor:true};
          this.beads.push(h.drop);
          break;
        }
      }
      let nearest=h.drop?0:Math.min(25,this.art.step*.56);
      for(const d of this.beads){
        if(!d.track || d.track!==this.parts[d.i] || d.held || d.sent ||
          d.y<this.threads[d.id].y+27 || d.lands<t+70)continue;
        const dist=Math.hypot(d.x-x,d.y-y);
        if(dist<nearest){nearest=dist;h.drop=d;}
      }
      if(h.drop){
        h.kind='catch';h.drop.held=true;h.i=h.drop.i;
        this.cue('把雨滴放到另一根弦');
      }else this.release(k,h.i,t,.94,true,null,0,h);
    }
    move(e,lifting=false){
      const h=this.hands.get(e.pointerId);
      if(!h)return;
      if(!lifting && e.pointerType==='mouse' && !(e.buttons&1)){this.cancel(e.pointerId);return;}
      e.preventDefault();
      const x=e.clientX,y=e.clientY,t=performance.now(),k=this.at(x);
      const dx=x-h.sx,dy=y-h.sy;
      h.x=x;h.y=y;
      if(h.kind==='catch'){
        h.drop.x=x;h.drop.y=clamp(y,this.art.roof,this.art.water);
        h.k=k;return;
      }
      if(h.kind==='touch'){
        if(Math.abs(dy)>15 && Math.abs(dy)>Math.abs(dx)*1.36)h.kind='stretch';
        else if(k!==h.k && Math.abs(dx)>7){h.kind='sweep';h.i=k>h.k?0:1;}
      }
      if(h.kind==='stretch'){
        this.speed=clamp(h.speed+dy/Math.max(82,this.art.area*.205),-1,1);
        this.showRingsAt=t+1600;
        this.cue(this.speed>.16?'急雨 · 上推放慢':this.speed<-.16?'疏雨 · 下拉加快':'细雨 · 上下调快慢');
      }else if(h.kind==='sweep' && k!==h.k) {
        const dir=Math.sign(k-h.k),count=Math.abs(k-h.k);
        const gap=clamp(183+(t-h.last)*.88/count,221,688);
        const brush=clamp(46*count/Math.max(1,t-h.last));
        for(let j=1;j<=count;j++){
          const id=h.k+j*dir;
          // Give coalesced events a short spread instead of an abrupt chord.
          const at=Math.min(t+124,Math.max(t,this.lastPluck+28));
          this.lastPluck=at;
          this.release(id,h.i,at,.715+brush*.145,true,null,0,h,dir*(.41+.65*brush));
          if(h.list.length===16)h.list.shift();
          h.list.push({id,space:gap});
        }
        h.k=k;h.last=t;h.next=t+550;
      }
    }
    releaseKey(id){
      // Explicitly drop capture even on pointercancel. Otherwise WebKit can
      // send the next control click back to the strings after an interruption.
      try{this.surface.releasePointerCapture(id);}catch{}
    }
    cancel(id){
      this.releaseKey(id);
      const h=this.hands.get(id);if(!h)return;
      this.hands.delete(id);
      if(h.bow){this.bow.abort(h);this.update();return;}
      if(h.kind==='stretch')this.speed=h.speed;
      if(h.drop){
        if(h.drop.anchor)this.beads=this.beads.filter(d=>d!==h.drop);
        else {h.drop.held=false;this.redirect(h.drop,h.drop.id,performance.now());}
      }
      this.beads=this.beads.filter(d=>d.owner!==h);
      this.update();
    }
    lift(e){
      this.releaseKey(e.pointerId);
      const h=this.hands.get(e.pointerId);
      if(!h)return;
      if(e.clientX!==h.x || e.clientY!==h.y)this.move(e,true);
      this.hands.delete(e.pointerId);
      const t=performance.now();
      if(h.drop){
        const d=h.drop;d.held=false;
        if(d.track===this.parts[d.i]){
          d.track.notes[d.slot].id=h.k;
          d.track.until=Math.max(d.track.until,t+5800);
          this.redirect(d,h.k,t);
          this.update();
          if(h.k!==h.list[0].id)this.cue('换好了 · 点鱼可单独收声');
          else this.cue('拖动水圈，换一滴雨');
        }else this.update();
      }else if(h.kind!=='stretch' || !this.parts.some(Boolean)){
        this.start(h.i,h.list,t);
      }else {
        for(const p of this.parts)if(p)p.until=Math.max(p.until,t+4600);
      }
    }
    redirect(d,k,now){
      d.id=k;d.x0=d.x;d.y0=d.y;d.start=now;d.anchor=false;
      d.kick=d.angle=0;
      d.lands=now+clamp((this.art.water-d.y)*1.3,160,445);
    }
    start(i,notes,t){
      if(this.parts[i])this.hush(i);
      const other=this.parts[1-i];
      const single=notes.length===1;
      if(!single)notes[0].space=notes[1].space*1.33;
      this.parts[i]={notes,at:t,until:t+(single?4200:13200),cursor:0,
        next:single?670:clamp(notes[0].space+90,490,825),count:0};
      if(other){
        other.until=Math.max(other.until,t+6800);
        this.pair=t;this.showRingsAt=t+3670;this.chord=0;
      }
      this.update();
    }
    tone(id,i,level,at,attack=false,part=null){
      if(this.audio.state!=='on' || !this.audio.volume)return;
      const n=keys[id],voice=part||(attack?plucked:landed)[i][+(id>=6)];
      this.audio.play(n,Math.max(0,(at-performance.now())/1000),{
        kind:'rain',echo:true,layer,level,pan:id/3.5-1,x:0,y:0,part:voice
      });
    }
    launch(d) {
      const b=this.threads[d.id],a=this.art;
      b.at=d.start;b.color=d.i;
      b.vx=clamp(b.vx+d.bend*126,-221,221);
      b.vy=clamp(b.vy*.31+d.force,-149,251);
      d.kick=clamp(b.vx*(d.lands-d.start)*.00021,-a.step*.37,a.step*.37);
      d.x0=b.x;d.y0=b.y+a.r*.77;
      d.pending=false;
    }
    release(id,i,t,level,touch=false,track=null,slot=0,owner=null,bend=0){
      const b=this.threads[id];
      if(touch)this.tone(id,i,level,t,true);
      const a=this.art;
      const fall=clamp(Math.sqrt(Math.max(1,(a.water-b.y)/a.area))*629,238,510);
      if(this.beads.length>=22){
        const k=this.beads.findIndex(d=>!d.held);
        if(k<0)return;
        this.beads.splice(k,1);
      }
      const d={id,i,track,slot,bend,start:t,lands:t+fall,x0:b.x,y0:b.y+a.r*.77,
        x:b.x,y:b.y,level:touch?level*.43:level,owner,force:(touch?209:141)*level,pending:true};
      this.beads.push(d);
      if(t<=performance.now())this.launch(d);
    }
    step(now,dt){
      this.bow?.tick(now);
      for(const h of this.hands.values()){
        if(h.bow || h.kind==='catch' || now<h.next)continue;
        this.release(h.k,h.i,now,.64,false,null,0,h);
        h.next=now+475/(1+this.speed*.44);
      }
      if(this.showRingsAt && now>=this.showRingsAt && !this.hands.size){
        this.showRingsAt=0;
        if(this.parts.some(Boolean))this.cue('拖动水圈换音 · 点鱼收声');
      }
      // The two tails open a flower together. Its two gentle notes follow
      // the responding phrase and leave the attacks under the finger clear.
      if(this.pair && this.chord<2 && now-this.pair>300+this.chord*428){
        const first=this.parts[1].notes[0].id;
        const root=first===4 || first===2 ? 4 : 0;
        this.tone(this.chord?(root===4?2:3):root,1,this.chord?.24:.36,now+11,false,cushion);
        this.chord++;
      }
      const rate=1+this.speed*.48;
      for(let i=0;i<2;i++){
        const p=this.parts[i];if(!p)continue;
        if(now>=p.until){
          // Wait in silence for a late edit. Cancel, explicit dismissal
          // and leaving the page must still be free to end the part.
          let held=false;
          for(const h of this.hands.values())if(h.drop?.track===p || h.pick?.track===p){held=true;break;}
          if(!held)this.hush(i);
          continue;
        }
        p.next-=dt*rate;
        if(p.next>0)continue;
        const n=p.notes[p.cursor],strength=clamp((p.until-now)/2800);
        const single=p.notes.length===1;
        const volume=(single?.78:.91)*(.83+.12*Math.cos(p.count*1.42))*strength;
        this.release(n.id,i,now,volume,false,p,p.cursor);
        p.cursor=(p.cursor+1)%p.notes.length;
        p.count++;
        // The gold part leans back just behind the answering blue voice.
        p.next+=Math.max(195*rate,p.notes[p.cursor].space*(i?1.108:1))+
          (single?p.count*62:0);
      }
      // A single input event can cross several strings. Start each pluck
      // on its own attack, in order, even when the sound was queued ahead.
      for(const d of this.beads)if(d.pending && now>=d.start)this.launch(d);
      for(let j=this.beads.length-1;j>=0;j--){
        const d=this.beads[j];
        if(d.held || d.pending)continue;
        const remain=d.lands-now;
        const t=clamp(1-remain/(d.lands-d.start));
        const x=this.art.cx(d.id);
        // A drop leaves with the thread's lateral velocity. Surface
        // tension bends it back to its pool with zero sideways speed.
        const slip=d.kick ?? 0;
        d.x=d.x0+(x-d.x0)*(t*(2-t))+slip*6.75*t*(1-t)**2;
        const dx=(2*(x-d.x0)+slip*6.75*(1-3*t))*(1-t);
        d.angle=clamp(-Math.atan2(dx,40+2*t*(this.art.water-d.y0)),-.62,.62);
        d.y=d.y0+(this.art.water-d.y0)*t*t;
        if(this.art.water-d.y0<23)d.y-=4*t*(1-t)*this.art.r*1.56;
        if(remain<=45 && !d.sent){
          d.sent=true;
          if(remain>-94){
            this.tone(d.id,d.i,d.level,d.lands);
            const p=d.track;
            if(p && p.count%5===1 && d.level>.27 && (!this.pair || d.i===0)){
              this.tone(d.id===4 || d.id===2?4:0,1,.31*d.level,d.lands+39,false,cushion);
            }
          }
        }
        if(remain<=0){
          this.beads.splice(j,1);
          if(remain< -140)continue;
          if(this.rings.length>19)this.rings.shift();
          this.rings.push({x,id:d.id,i:d.i,at:now,level:d.level});
          this.art.rise(d.i,x,now);
        }
      }
    }
    frame(now){
      const live=!!(this.bow?.live || this.beads.length || this.hands.size || this.rings.length || this.parts[0] || this.parts[1]);
      const dt=now-this.last;
      if(dt<(live?11:this.reduced?100:40))return;
      this.last=now;
      this.step(now,Math.min(96,dt));
      this.art.paint(this,now,Math.min(40,dt)*.001);
      this.bow?.paint(this.art.c,now);
    }
  }
  RainPiano.Rill=Rill;
})();
