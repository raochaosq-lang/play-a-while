// A single finger can set up a chamber ensemble. A part has two physical
// landings and an absolute pulse, independent of the captured melody.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
  const TAU=Math.PI*2, BEAT=210, LIFT=92;
  // Water glass, wooden bell, plucked harp and a mellow low flute.
  const voices=[
    [[1,1,.005,.31],[2,.41,.009,.18],[3,.09,.006,.094],[4,.16,.006,.04]],
    [[1,1,.004,.24],[2,.19,.003,.09],[3,.32,.003,.057],[5,.074,.004,.033]],
    [[1,1,.006,.35],[2,.5,.005,.15],[3,.23,.004,.10],[5,.13,.003,.057]],
    [[1,1,.016,.39],[2,.17,.025,.22],[3,.085,.011,.16]]
  ];
  const palette=[[105,233,246],[255,184,92],[226,163,247],[162,239,158]];
  const inks=palette.map(rgb=>'rgb('+rgb+')');
  const rgba=(slot,a)=>'rgba('+palette[slot]+','+a+')';
  const high=id=>id===7?'1̇':String(id+1);

  // A spherical droplet refracts the inverted sky inside its lower caustic.
  // Only this small optical surface is cached, not its changing silhouette.
  function lens(sky,slot) {
    const tex=document.createElement('canvas'), n=88;
    tex.width=tex.height=n;
    const ctx=tex.getContext('2d'), pixels=ctx.createImageData(n,n);
    const tint=palette[slot];
    for(let i=0;i<n*n;i++) {
      const x=2*(i%n+.5)/n-1, y=2*((i/n|0)+.5)/n-1;
      const r=x*x+y*y;
      if(r>=1) continue;
      const z=Math.sqrt(1-r);
      const u=clamp(.607-x*(.34+.47*(1-z)),0,1);
      const v=clamp(.756-y*(.63+.67*(1-z)),0,1);
      const p=4*((u*(sky.width-1)|0)+sky.width*(v*(sky.height-1)|0));
      const rim=1/(1+415*(r-.896)**2);
      const moon=1/(1+214*((x+.34)**2+(y+.49)**2));
      const crescent=1/(1+185*(y-.64+.79*x*x)**2);
      const floor=1/(1+11*((x-.18)**2+(y-.41)**2));
      for(let k=0;k<3;k++) {
        const glint=294*moon+109*rim+67*crescent;
        pixels.data[i*4+k]=sky.data[p+k]*1.12+tint[k]*(.13+.28*rim+.53*floor+.27*crescent)+glint;
      }
      pixels.data[i*4+3]=clamp((1-r)*31,0,1)*(235+20*r);
    }
    ctx.putImageData(pixels,0,0);
    return tex;
  }
  class Ensemble {
    constructor({audio,input,visual,pond,phrase,bind}) {
      Object.assign(this,{audio,input,visual,pond,phrase});
      this.bed=pond.bed;
      this.canvas=$('ensemble');
      this.parts=[];
      this.announced=0;this.variant=undefined;
      this.hands=new Set();
      this.dirty=true;
      this.pulses=[];
      this.underKey=null;
      this.clock=0;
      this.suspended=0;
      this.refresh=true;
      bind($('drain'),'click',()=>this.clear());
      bind(window,'resize',()=>{this.refresh=true;this.cancelHands();});
      bind(window,'pointerdown',()=>this.resume(),{capture:true,passive:true});
      bind(window,'keydown',()=>this.resume(),{capture:true});
      bind($('parts'),'pointerdown',e=>{
        const part=this.parts.find(d=>d.button===e.target.closest('.part'));
        if(!part || part.inHand || (e.pointerType==='mouse' && e.button!==0)) return;
        e.preventDefault();
        try{$('parts').setPointerCapture(e.pointerId);}catch{}
        const hand={id:e.pointerId};
        this.pick(hand,part,e,true);
      });
      const railHand=e=>[...this.hands].find(h=>h.rail && h.pointer===e.pointerId);
      bind($('parts'),'pointermove',e=>{const h=railHand(e);if(h)this.move(h.p,e);});
      bind($('parts'),'pointerup',e=>{const h=railHand(e);if(h)this.finish(h.p,e);});
      for(const type of ['pointercancel','lostpointercapture']) bind($('parts'),type,e=>{
        const h=railHand(e);if(h)this.abort(h.p);
      });
      bind($('parts'),'click',e=>{
        if(e.detail) return;
        const part=this.parts.find(d=>d.button===e.target.closest('.part'));
        if(part) this.remove(part);
      });
    }
    get active() { return !this.suspended && !!(this.parts.length || this.hands.size || this.pulses.length || this.run); }
    get still() { return this.visual.reduced.matches; }
    caption() {
      if(!this.parts.length) return;
      $('hint').textContent=this.parts.length===1 ? '再慢拖一对，听雨合奏'
        : this.replied ? '拖动水珠换音，轻点收起' : '轻点相连的琴石，听对面回应';
    }
    update() {
      $('duets').hidden=!this.parts.length;
      document.body.toggleAttribute('data-ensemble',!!this.parts.length);
      this.phrase.update();
    }
    slot() {
      for(let i=0;i<4;i++) if(!this.parts.some(d=>d.slot===i)) return i;
      return this.parts[0].slot;
    }
    seed(p,id,e) {
      if(this.phrase.mode!=='answer' || this.input.pointers.size!==1) return;
      const h={p,root:id,start:e.timeStamp,sx:p.x,sy:p.y,slot:this.slot(),pointer:e.pointerId};
      this.hands.add(h); p.grip=h;
    }
    catchAir(p,e,nearest) {
      if(!this.parts.length) return false;
      const k=this.input.geometry[nearest];
      if(k && Math.hypot((p.x-k.x)/k.rx,(p.y-k.y)/k.ry)<.73) return false;
      for(let i=this.parts.length-1;i>=0;i--) {
        const part=this.parts[i];
        if(!part.inHand && Math.hypot(p.x-part.x,p.y-part.y)<part.r+13) {
          this.pick(p,part,e,false);
          return true;
        }
      }
      return false;
    }
    pick(p,part,e,rail) {
      this.hush(part);
      this.dirty=true;
      part.inHand=true;
      const h={p,root:part.a.id,slot:part.slot,pointer:e.pointerId,part,rail,held:true,
        sx:e.clientX,sy:e.clientY,x:e.clientX,y:e.clientY,target:-1};
      this.hands.add(h); p.grip=h;
    }
    nearest(x,y) {
      let target=-1,best=1;
      for(const [i,g] of this.input.geometry.entries()) {
        const d=((x-g.x)/(g.rx+14))**2+((y-g.y)/(g.ry+14))**2;
        if(d<best) {best=d;target=i;}
      }
      return target;
    }
    move(p,e) {
      const h=p.grip;
      if(!h) return false;
      const dx=e.clientX-h.sx,dy=e.clientY-h.sy;
      if(!h.held) {
        const g=this.input.geometry[h.root];
        // A deliberate slow drag can start without a dwell. Once a finger
        // sweeps out quickly, never steal it back midway through a run.
        const age=Math.max(0,e.timeStamp-h.start),distance=Math.hypot(dx,dy);
        if(this.input.pointers.size>1 || (age<155 && distance>Math.max(14,3+age*.46))) {
          this.abort(p); return false;
        }
        h.x=e.clientX; h.y=e.clientY;
        if(age<52 || Math.hypot(dx/g.rx,dy/g.ry)<.74 ||
            Math.hypot((e.clientX-g.x)/g.rx,(e.clientY-g.y)/g.ry)<.91) return false;
        h.held=true;
        for(const stone of p.active) this.input.release(h.pointer,stone);
        p.active.clear();
        this.phrase.discardStroke(p.sequence);
      }
      h.x=e.clientX;h.y=e.clientY;
      const target=this.nearest(h.x,h.y);
      if(target!==h.target) h.overAt=performance.now();
      h.target=target;
      return true;
    }
    finish(p,e) {
      const h=p.grip;
      if(!h) return false;
      if(!h.held && !this.move(p,e)) {
        if(p.grip && e.timeStamp-h.start<365 && Math.hypot(e.clientX-h.sx,e.clientY-h.sy)<15)
          this.pluck(h.root);
        this.abort(p);
        return false;
      }
      this.hands.delete(h);p.grip=null;
      const target=this.nearest(e.clientX,e.clientY);
      const sameSpot=Math.hypot(e.clientX-h.sx,e.clientY-h.sy)<12;
      if(h.part) h.part.inHand=false;
      this.dirty=true;
      if(h.part && (sameSpot || target===h.root)) this.remove(h.part);
      else if(target>=0 && target!==h.root) {
        const g=this.input.geometry[target];
        const height=clamp((e.clientY-g.y)/g.ry,-1,1);
        this.cast(h.root,target,height,h.part,p.sequence);
      }
      return true;
    }
    abort(p) {
      const h=p.grip;
      if(!h) return;
      if(h.part) h.part.inHand=false;
      this.dirty=true;
      this.hands.delete(h);p.grip=null;
    }
    cancelHands() {
      for(const h of this.hands) this.abort(h.p);
      this.underKey=null;
    }
    keyboard(e) {
      if(e.key==='Escape' && (this.parts.length || this.underKey!==null)) {
        this.clear();return true;
      }
      if(!e.shiftKey || !/^Digit[1-8]$/.test(e.code) || this.phrase.mode!=='answer') return false;
      e.preventDefault();
      if(e.repeat) return true;
      const id=+e.code.slice(-1)-1;
      if(this.underKey===null) {
        this.underKey=id;
        this.input.hit(id,0,this.input.gesture(id,'keyboard'));
        this.input.focusStone(id);
      } else {
        const first=this.underKey;this.underKey=null;
        if(id!==first)this.cast(first,id,0);
      }
      return true;
    }
    foot(id,slot) {
      return {id,x:[-.43,.42,-.4,.4][slot],y:slot<2?-.26:.43,pan:this.input.gesture(id,'rain').pan};
    }
    // Long throws span more beats. A high or low landing shortens or
    // lengthens the interval without losing the pulse of the other parts.
    cast(start,end,height,old,sequence) {
      const same=this.parts.find(p=>p.a.id===start&&p.b.id===end || p.b.id===start&&p.a.id===end);
      if(same && same!==old && same.inHand) return;
      if(old && same && same!==old) return;
      let part=old || same;
      const added=!part;
      if(!part) {
        if(this.parts.length>=4) {
          const first=this.parts.find(p=>!p.inHand);
          if(!first) return;
          this.remove(first);
        }
        const slot=this.slot();
        part={slot,modes:voices[slot],button:document.createElement('button')};
        part.button.className='part';part.button.type='button';
        part.button.style.setProperty('--ink',inks[slot]);
        $('parts').append(part.button);
        this.parts.push(part);
      }
      this.hush(part);
      const now=performance.now();
      if(this.parts.length===1) {
        this.clock=now;
        this.phrase.cancel();
      }
      let ticks=clamp(2+Math.round(Math.abs(end-start)/3)+Math.round(height),2,5);
      part.a=this.foot(start,part.slot);part.b=this.foot(end,part.slot);
      const other=this.parts.find(p=>p!==part && !p.inHand);
      const variant=other ? this.relationship(part) : -1;
      // Interleaved echoes on parallel strings, a cross-rhythm when the
      // strings cross, a unison pulse when two voices share a stone.
      if(other && Math.abs(height)<.5) {
        const base=other.duration/BEAT;
        if(variant===1 && ticks===base) ticks=base===2 ? 3 : base-1;
        if(variant===2) ticks=base;
      }
      const duration=BEAT*ticks;
      let origin=this.clock;
      if(other && !variant && other.duration===duration) origin=other.next+.5*duration;
      const next=origin+(Math.round((now-origin)/BEAT)+ticks)*BEAT;
      Object.assign(part,{
        start:now,next,duration,count:0,sequence,scheduled:false});
      part.button.innerHTML=high(start)+'<i></i>'+high(end)+'<b></b>';
      part.button.setAttribute('aria-label','从第'+(start+1)+'颗到第'+(end+1)+'颗，轻点收起，拖动换音');
      part.dot=part.button.querySelector('b');
      this.update();
      this.sound(part,part.b,0);
      this.impact(part,part.b,now);
      if(other && (added || (old && !same))) this.join(part,now,variant);
    }
    relationship(part) {
      const key=i=>this.input.geometry[i.id];
      const a=key(part.a), b=key(part.b);
      const side=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
      let variant=0;
      for(const p of this.parts) {
        if(p===part || p.inHand) continue;
        const c=key(p.a), d=key(p.b);
        if(a===c || b===c || a===d || b===d) {variant=2;break;}
        if(side(a,b,c)*side(a,b,d)<0 && side(c,d,a)*side(c,d,b)<0)variant=1;
      }
      return variant;
    }
    join(part,now,variant) {
      this.variant=variant;
      for(const p of this.parts) p.shine=now;
      if(variant===0) for(const p of this.parts) this.visual.bloom(p.b.id);
      else if(variant===2) {
        const root=part.a.id;
        const shared=this.parts.some(p=>p!==part && (p.a.id===root || p.b.id===root));
        this.visual.bloom(shared?root:part.b.id);
      } else {
        this.visual.bloom(part.a.id);
        this.visual.bloom(part.b.id);
      }
      this.pond.light(now);
      // Keep the flourish on each join, but only mark each arrangement
      // once until the player takes it back to a single voice.
      const bit=1<<variant;
      if(!(this.announced & bit)) {
        this.announced|=bit;
        window.dispatchEvent(new CustomEvent('arcade:moment',{detail:{variant}}));
      }
    }
    // The normal answer and looper already own their notes. In free play
    // trace the actual sweep. Alongside a band, turn it back once at lift.
    finger(id,g) {
      if(!g.sequence || (!this.parts.length && this.phrase.mode!=='free')) return;
      if(g.kind==='tap') this.run=null;
      const keys=g.sequence.runKeys??=[];
      if(keys.at(-1)?.id===id) return;
      const now=performance.now();
      // A vertical run stays on the outer shoulder of the stones. Drawing
      // through the contact centres would bisect their numerals.
      const edge=this.input.geometry[id].x<this.pond.w*.5 ? -1 : 1;
      const x=g.kind==='tap' || Math.abs(g.y)>=Math.abs(g.x) ? edge*.61 : g.x*.47;
      keys.push({id,x,y:-.55,pan:g.pan,at:now});
      if(keys.length>8) keys.shift();
      if(keys.length<2) return;
      this.run={keys,until:now+620};
      this.dirty=true;
    }
    releaseRun(sequence) {
      const r=this.run;
      if(!r || r.keys!==sequence.runKeys || !this.parts.length || r.keys.length<3) return;
      // Follow the player's phrasing, compressed to a short aftersound.
      const keys=r.keys;
      r.next=keys.length-2;
      let t=performance.now()+60;
      for(let i=r.next;i>=0;i--) {
        const back=keys[i+1].at-keys[i].at;
        keys[i].depart=t;
        keys[i].arrive=t+=clamp(back*.59,110,198);
      }
      r.until=t+405;
    }
    runStep(now) {
      const r=this.run;
      if(now>=r.until) { this.run=null;this.dirty=true;return; }
      if(!(r.next>=0)) return;
      const k=r.keys[r.next];
      if(now<k.arrive) return;
      r.next--;
      this.dirty=true;
      if(now-k.arrive>95) return;
      const g={kind:'rain',echo:true,afterglow:true,level:.85,x:k.x,y:k.y,pan:k.pan};
      if(this.audio.state==='on') this.audio.play(k.id,0,g);
      this.visual.hit(k.id,g);
      this.pond.ring(k.id,g,true);
    }
    drawRun(now) {
      const c=this.ctx,r=this.run;
      const fade=this.still ? 1 : clamp((r.until-now)/405,0,1);
      c.save();c.lineCap='round';
      let [ax,ay]=this.point(r.keys[0]);
      for(let i=1;i<r.keys.length;i++) {
        const [bx,by]=this.point(r.keys[i]);
        const lift=Math.min(26,Math.hypot(bx-ax,by-ay)*.14);
        const bend=Math.abs(bx-ax)<Math.abs(by-ay)*.55
          ? Math.sign(ax-this.pond.w*.5)*lift*.88 : 0;
        // Each segment subsides just after the returning bead passes it.
        const passed=r.keys[i-1].arrive;
        c.globalAlpha=fade*(!passed || this.still ? 1 : clamp(1-(now-passed)/350,.14,1));
        this.bounds(Math.min(ay,by)-lift-12,Math.max(ay,by)+12);
        c.beginPath();c.moveTo(ax,ay);c.quadraticCurveTo((ax+bx)*.5+2*bend,(ay+by)*.5-2*lift,bx,by);
        c.lineWidth=5;c.strokeStyle='rgba(123,238,245,.12)';c.stroke();
        c.lineWidth=1.4;c.strokeStyle='rgba(193,255,250,.78)';c.stroke();
        c.fillStyle='#d6fffc';c.beginPath();c.arc(ax,ay,2.6,0,TAU);c.fill();
        if(i===r.next+1 && !this.still) {
          const k=r.keys[i-1],p=clamp((now-k.depart)/(k.arrive-k.depart),0,1);
          this.ball(1,bx+(ax-bx)*p+4*bend*p*(1-p),by+(ay-by)*p-4*lift*p*(1-p),this.radius*.73,ax-bx,ay-by,0,now);
        }
        ax=bx;ay=by;
      }
      c.beginPath();c.arc(ax,ay,2.6,0,TAU);c.fill();
      c.restore();
    }
    // A short touch sends a small crest down every attached string. The
    // crossing takes a little longer for each voice, like a broken chord.
    // Keep at most one crest per string, separate from its regular pulse.
    pluck(id) {
      const now=performance.now();
      let strings=0;
      for(const d of this.parts) {
        if(d.inHand || (d.a.id!==id && d.b.id!==id)) continue;
        const to=d.a.id===id ? d.b : d.a;
        const span=245+Math.abs(to.id-id)*14+strings++*103;
        d.reply={to,at:now,end:now+span};
      }
      if(!strings) return;
      this.dirty=true;
      if(!this.replied) { this.replied=true; this.caption(); }
    }
    answer(d,now) {
      const {end,to}=d.reply;
      if(now<end) return;
      d.reply=null;
      this.dirty=true;
      if(now-end>95) return;
      // Merge arrivals already falling on this stone, instead of
      // retriggering a second attack or changing the loop's phase.
      for(const p of this.parts) {
        if(p.inHand) continue;
        if((p.count%2 ? p.a : p.b).id===to.id && now-p.last<85) return;
        if((p.count%2 ? p.b : p.a).id===to.id && Math.abs(p.next-now)<85) return;
      }
      this.sound(d,to,0,true);
      this.impact(d,to,now,true);
    }
    sound(part,f,delay,reply=false) {
      const g={kind:'rain',echo:true,part,reply,sequence:part.sequence,x:f.x,y:f.y,pan:f.pan,
        level:(reply ? .67 : .81+.075*Math.cos(part.count*1.47))/Math.sqrt(1+.28*(this.parts.length-1))};
      if(!reply) part.landing=g.level;
      if(this.audio.state==='on') this.audio.play(f.id,delay,g);
      else if(!reply && !delay && this.audio.state==='starting') {
        const a=this.audio;
        // If a first drag unlocks the audio clock only on release, the
        // still-silent source attack belongs to a stone we already left.
        if(!part.count && g.sequence && a.lead?.sequence===g.sequence &&
            navigator.userActivation?.isActive && a.context?.state==='suspended' &&
            !a.route && a.quietUntil<=performance.now()) {
          const source=a.leadId,original=a.lead;
          a.cancelLead(g.sequence);
          if(!a.arm(f.id,g)) a.arm(source,original);
        } else a.repeatContact(f.id,g);
      }
    }
    impact(part,f,now,reply=false) {
      this.dirty=true;
      if(!reply) part.last=now;
      const g={kind:'rain',echo:true,x:f.x,y:f.y,pan:f.pan,
        level:reply ? .67/Math.sqrt(1+.28*(this.parts.length-1)) : part.landing};
      this.visual.hit(f.id,g);
      this.pond.ring(f.id,g,true);
      if(!this.still) this.pulses.push({at:now,f,slot:part.slot});
    }
    hush(part) {
      part.reply=null;
      for(const v of this.audio.voices) if(v.part===part) {
        const now=this.audio.context.currentTime;
        if(v.onset>now) this.audio.dispose(v);
        else if(!v.releasing) this.audio.release(v,now);
      }
      part.scheduled=false;
    }
    remove(part) {
      this.hush(part);
      this.dirty=true;part.button.remove();
      this.parts.splice(this.parts.indexOf(part),1);
      if(this.parts.length<2) { this.announced=0;this.variant=undefined; }
      if(!this.parts.length) { this.replied=false;this.run=null;this.pulses=[];this.hide(); }
      this.update();
    }
    clear() {
      this.cancelHands();
      this.run=null;
      this.replied=false;
      this.pulses=[];this.suspended=0;
      for(const part of this.parts) { this.hush(part);part.button.remove(); }
      this.parts=[];
      this.announced=0;this.variant=undefined;
      this.hide();this.update();
    }
    pause() {
      this.cancelHands();
      this.run=null;
      this.pulses=[];
      if(!this.parts.length) this.hide();
      else if(!this.suspended) this.suspended=performance.now();
      for(const part of this.parts) this.hush(part);
    }
    resume() {
      if(!this.suspended || document.hidden || this.input.band!==this) return;
      const gap=performance.now()-this.suspended;
      this.clock+=gap;this.suspended=0;
      for(const p of this.parts) {p.start+=gap;p.next+=gap;}
      if(this.audio.state==='interrupted' && this.audio.volume) this.audio.start();
    }
    hide() { this.canvas.hidden=true; }
    inspect() {
      return {parts:this.parts.map(p=>[p.a.id,p.b.id,p.duration,p.count,Math.round(p.x),Math.round(p.y)]),
        held:this.hands.size,paused:!!this.suspended,variant:this.variant};
    }
    // A shared pulse avoids drift. Queue at most the next audio quantum
    // window, never a list of overdue impacts after a slow frame.
    step(d,now) {
      if(d.inHand) return;
      if(now>=d.next) {
        const count=1+Math.floor((now-d.next)/d.duration);
        d.count+=count;
        d.start=d.next+(count-1)*d.duration;
        d.next=d.start+d.duration;
        const f=d.count%2 ? d.a : d.b;
        if(now-d.start<135) {
          if(!d.scheduled || count>1) this.sound(d,f,0);
          this.impact(d,f,now);
        }
        d.scheduled=false;
      }
      if(!d.scheduled && this.audio.state==='on' && d.next-now<48) {
        this.sound(d,d.count%2 ? d.b : d.a,(d.next-now)/1000);
        d.scheduled=true;
      }
      const t=clamp((now-d.start)/(d.next-d.start),0,1);
      d.phase=d.count%2 ? t : 1-t;
      d.dot.style.transform='translateX('+((this.still?(d.count%2 ? 0 : 1):d.phase)-.5)*18+'px)';
    }
    tick(now) {
      if(!this.active) {
        if(!this.suspended && !this.canvas.hidden) this.hide();
        return;
      }
      for(const d of this.parts) this.step(d,now);
      for(const d of this.parts) if(d.reply) this.answer(d,now);
      if(this.run) this.runStep(now);
      const hand=[...this.hands].some(h=>h.held || now-h.start>=LIFT && now-h.start<550);
      if(!hand && !this.parts.length && !this.pulses.length && !this.run) return this.hide();
      if(this.refresh || !this.ctx || this.sky!==this.pond.sky) this.resize();
      if(this.still && !hand && !this.dirty) return;
      this.dirty=false;
      const c=this.ctx;
      if(!c) return;
      this.canvas.hidden=false;
      c.clearRect(0,this.top,this.pond.w,this.bottom-this.top);
      this.top=this.pond.h;this.bottom=0;
      if(this.run) this.drawRun(now);
      for(const d of this.parts) if(!d.inHand) this.route(d,now);
      for(const d of this.parts) if(!d.inHand) this.ball(d.slot,d.x,d.y,d.r,d.vx,d.vy,d.pressure,now);
      for(const h of this.hands) this.drag(h,now);
      for(let i=this.pulses.length-1;i>=0;i--) {
        const p=this.pulses[i],t=(now-p.at)/455;
        if(t>=1 || this.still) {this.pulses.splice(i,1);continue;}
        const [x,y]=this.point(p.f);
        this.bounds(y-35,y+35);
        const size=6+(1-(1-t)**2)*this.radius*2.6;
        c.save();c.translate(x,y);c.scale(1,.49);c.lineWidth=1.6-1.2*t;
        c.strokeStyle=rgba(p.slot,(1-t)**2*.94);
        c.beginPath();c.arc(0,0,size,0,TAU);c.stroke();c.restore();
      }
      if(!this.active) this.hide();
    }
    resize() {
      const scale=Math.min(devicePixelRatio||1,1.85,1250/Math.max(this.pond.w,this.pond.h));
      this.canvas.width=Math.round(this.pond.w*scale);
      this.canvas.height=Math.round(this.pond.h*scale);
      this.ctx=this.canvas.getContext('2d');
      if(!this.ctx) return;
      this.ctx.scale(scale,scale);
      this.radius=clamp(this.input.geometry[0].rx*.26,10,19);
      this.sky=this.pond.sky;
      this.dirty=true;
      this.ceiling=$('hint').getBoundingClientRect().bottom+this.radius*1.2+5;
      this.skins=[];
      this.refresh=false;this.top=0;this.bottom=this.pond.h;
    }
    bounds(y0,y1) {
      this.top=Math.min(this.top,Math.floor(y0)-3);
      this.bottom=Math.max(this.bottom,Math.ceil(y1)+3);
    }
    point(f) {
      const g=this.input.geometry[f.id];
      if(!this.bed.renderer || this.still) return [g.x+f.x*g.rx*.8,g.y+f.y*g.ry*.7];
      return this.bed.pointOn(f.id,f.x,f.y);
    }
    // Two fixed contact patches on the curved glass. The lateral bow lets
    // vertical intervals clear neighbouring stones. Gravity acts in screen y.
    route(d,now) {
      const [ax,ay]=this.point(d.a),[bx,by]=this.point(d.b);
      const dx=bx-ax,dy=by-ay;
      const length=Math.hypot(dx,dy);
      const broad=this.pond.w>this.pond.h;
      // Solve for the vertex of the parabola, including endpoints at
      // different heights. Leave the hint and the volume controls clear.
      const room=Math.max(1,Math.min(ay,by)-this.ceiling);
      const maxLift=(Math.sqrt(room)+Math.sqrt(room+Math.abs(dy)))**2*.25;
      const lift=Math.min(maxLift,clamp((broad?26:39)+length*.19+(d.duration-420)*.058,32,broad?96:153));
      const side=Math.abs(dx)<length*.48 ? (ax<this.pond.w*.5 ? 1 : -1) : dx>0 ? -1:1;
      const depth=Math.abs(dy)/(length||1);
      const edge=this.still?0:Math.sin(d.phase*Math.PI)*(d.count%2 ? -1 : 1);
      const bow=side*Math.min(52,length*.22)*depth+edge*(broad ? 4 : 13)*depth;
      const mx=ax+dx*.5+2*bow, my=ay+dy*.5-2*lift;
      const c=this.ctx;
      const t=this.still?.5:d.phase,q=t*(1-t)*4;
      d.x=ax+dx*t+bow*q;d.y=ay+dy*t-lift*q;
      const direction=d.count%2 ? 1:-1;
      d.vx=direction*(dx+4*bow*(1-2*t));
      d.vy=direction*(dy-4*lift*(1-2*t));
      d.r=this.radius*(.82+.25*q)*(1-.045*d.slot);
      d.pressure=this.still?0:Math.exp(-Math.max(0,now-d.last)/68)*.49;
      this.bounds(Math.min(my,ay,by)-30,Math.max(ay,by)+32);
      c.save();
      const shimmer=this.still?0:clamp(1-(now-(d.shine??-4000))/2150,0,1);
      c.lineCap='round';
      c.beginPath();c.moveTo(ax,ay);c.quadraticCurveTo(mx,my,bx,by);
      c.lineWidth=4.8;c.strokeStyle=rgba(d.slot,.064+shimmer*.12);c.stroke();
      c.lineWidth=1.12;c.strokeStyle=rgba(d.slot,.39+shimmer*.33);c.stroke();
      for(const at of [0,1]) {
        const x=ax+dx*at,y=ay+dy*at;
        const f=d.count%2 ? 0 : 1;
        c.lineWidth=1.1;c.strokeStyle=rgba(d.slot,at===f?.94:.69);
        c.beginPath();c.ellipse(x,y,8,4,0,0,TAU);c.stroke();
        c.fillStyle=inks[d.slot];c.beginPath();c.arc(x,y,at===f?3.5:2,0,TAU);c.fill();
      }
      if(d.reply) {
        const {at,end,to}=d.reply;
        const progress=this.still ? 1 : clamp((now-at)/(end-at),0,1);
        const sense=to===d.a ? -1 : 1;
        const tip=sense>0 ? progress : 1-progress;
        // Light follows the moving Bézier, even when the stone tips.
        let x=ax+dx*tip+4*bow*tip*(1-tip);
        let y=ay+dy*tip-4*lift*tip*(1-tip);
        const headX=x,headY=y;
        for(let j=1;j<=9 && !this.still;j++) {
          const u=tip-sense*j*.028;
          if(u<0 || u>1) break;
          const px=ax+dx*u+4*bow*u*(1-u), py=ay+dy*u-4*lift*u*(1-u);
          c.beginPath();c.moveTo(x,y);c.lineTo(px,py);
          c.lineWidth=1+(10-j)*1.35;c.strokeStyle=rgba(d.slot,(10-j)*.058);c.stroke();
          c.lineWidth=(10-j)*.42;c.strokeStyle='rgba(255,252,221,'+((10-j)*.103)+')';c.stroke();
          x=px;y=py;
        }
        this.ball(d.slot,headX,headY,this.radius*.6,0,0,0,now);
        c.fillStyle='#fffdea';c.beginPath();c.arc(headX,headY,3,0,TAU);c.fill();
      }
      if(!this.still) {
        // A moving silver neck breaks into smaller beads in the wake.
        const span=Math.min(.36,110/Math.max(1,Math.hypot(d.vx,d.vy)));
        for(let j=1;j<=9;j++) {
          const u=t-direction*j*span/9;
          if(u<=0 || u>=1)break;
          const p=u+direction*span/9, k=4*u*(1-u), l=4*p*(1-p);
          c.strokeStyle=rgba(d.slot,.85*(1-j/10));c.lineWidth=1+4*(1-j/10)**2;
          c.beginPath();c.moveTo(ax+dx*p+bow*l,ay+dy*p-lift*l);
          c.lineTo(ax+dx*u+bow*k,ay+dy*u-lift*k);c.stroke();
          if(j===5 || j===8) {
            const r=(10-j)*d.r*.064;
            const lensImage=this.skins[d.slot]??=lens(this.sky,d.slot);
            c.drawImage(lensImage,ax+dx*u+bow*k-r,ay+dy*u-lift*k-r,2*r,2*r);
          }
        }
        if(shimmer) {
          const p=1-shimmer;
          for(let n=0;n<3;n++) {
            const u=(p*1.5+n/3)%1,k=4*u*(1-u);
            c.fillStyle=rgba(d.slot,shimmer*.9);
            c.beginPath();c.arc(ax+dx*u+bow*k,ay+dy*u-lift*k,1+2*shimmer,0,TAU);c.fill();
          }
        }
      }
      c.restore();
    }
    ball(slot,x,y,r,vx,vy,squash,now) {
      const c=this.ctx;
      this.bounds(y-r*2.3,y+r*2.3);
      const skin=this.skins[slot]??=lens(this.sky,slot);
      const speed=this.still?0:Math.min(.23,Math.hypot(vx,vy)*.00034);
      const tilt=speed ? Math.atan2(vy,vx):0;
      c.save();c.translate(x,y);
      c.scale(1+squash,1/(1+squash));c.rotate(tilt);
      c.scale(1+speed,1/Math.sqrt(1+speed));c.rotate(-tilt);
      const halo=c.createRadialGradient(0,0,.68*r,0,0,2.08*r);
      halo.addColorStop(0,rgba(slot,.44));halo.addColorStop(1,rgba(slot,0));
      c.fillStyle=halo;c.fillRect(-2.1*r,-2.1*r,4.2*r,4.2*r);
      c.drawImage(skin,-r,-r,r*2,r*2);
      c.strokeStyle=rgba(slot,.87);c.lineWidth=1.1;
      c.beginPath();c.arc(0,0,r*.955,.1,3.2);c.stroke();
      const flick=this.still?0:Math.sin(now*.006+slot)*.08;
      c.strokeStyle='#fffef2';c.lineWidth=r*.1;c.lineCap='round';
      c.beginPath();c.arc(0,0,r*.77,3.65+flick,4.53+flick);c.stroke();
      c.fillStyle='#faffff';c.beginPath();c.arc(r*.43,r*.38,r*.095,0,TAU);c.fill();
      c.restore();
    }
    drag(h,now) {
      const age=now-h.start;
      if(!h.held && (age<LIFT || age>=550 || this.still))return;
      const c=this.ctx;
      const [ax,ay]=this.point(this.foot(h.root,h.slot));
      const x=h.x??h.sx;
      const y=(h.y??h.sy)-Math.min(43,this.radius*2.45);
      const rise=h.held?1:Math.min(1,(age-LIFT)/114,(550-age)/95);
      if(rise<=0)return;
      let tx=ax+(x-ax)*rise,ty=Math.max(this.ceiling,ay+(y-ay)*rise);
      if(h.target>=0 && h.target!==h.root) {
        const [ex,ey]=this.point(this.foot(h.target,h.slot));
        const pull=this.still ? 1 : 1-(1-clamp((now-h.overAt)/182,0,1))**3;
        tx+=(ex-tx)*pull;
        ty+=(ey-ty-this.radius*.56)*pull;
      }
      this.bounds(Math.min(ay,ty)-34,Math.max(ay,ty)+40);
      c.save();c.lineCap='round';
      c.beginPath();c.moveTo(ax,ay);c.quadraticCurveTo((ax+tx)*.5,(ay+ty)*.5+20,tx,ty);
      c.lineWidth=6;c.strokeStyle=rgba(h.slot,.23*rise);c.stroke();
      c.lineWidth=1.8;c.strokeStyle=rgba(h.slot,.94*rise);c.stroke();
      if(h.held) {
        // Show both endpoints before release. The stone under the thumb
        // receives its own halo, without covering its engraved numeral.
        for(const id of [h.root,h.target]) {
          if(id<0 || (id===h.root && h.target===h.root)) continue;
          const k=this.input.geometry[id], root=id===h.root;
          const light=root ? .6 : this.still ? 1 : .56+.44*clamp((now-h.overAt)/90,0,1);
          this.bounds(k.y-k.ry-10,k.y+k.ry+10);
          c.beginPath();c.ellipse(k.x,k.y,k.rx*.96,k.ry*.87,0,0,TAU);
          c.strokeStyle=rgba(h.slot,.18*light);c.lineWidth=7;c.stroke();
          c.strokeStyle=rgba(h.slot,light);c.lineWidth=1.7;c.stroke();
          c.fillStyle=rgba(h.slot,.12*light);c.fill();
        }
      }
      c.restore();
      this.ball(h.slot,tx,ty,this.radius*1.08*rise,0,0,0,now);
    }
  }
  RainPiano.Ensemble=Ensemble;
})();
