// A second way of reaching the existing rain harp. A short brush travels
// through eight courses. Pickups borrow a score slot, never an audio voice.
(() => {
  'use strict';
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const names=['1','2','3','5','6','1̇','2̇','3̇'];
  const hue=['#6de9ff','#ffd684'];
  const frost=['#e0ffff','#fff8d8'];
  const now=()=>performance.now();
  const wrap=n=>(n+8)%8;
  class Moonbow {
    constructor(r){
      this.r=r;
      const b=this.button=document.getElementById('moonbow');
      b.hidden=false;
      this.pulses=new Float64Array(8);
      this.ink=new Uint8Array(8);
      this.pressed=new Uint8Array(8);
      this.liftY=new Float32Array(8);
      this.reset();
      const {bind}=r;
      bind(b,'contextmenu',e=>e.preventDefault());
      bind(b,'touchstart',()=>r.audio.unlock(),{passive:true});
      bind(b,'pointerdown',e=>{
        if(e.button!==0 || this.hand || !r.open || r.hands.size>=4)return;
        e.preventDefault();
        try{b.setPointerCapture(e.pointerId);}catch{}
        this.begin(e.pointerId,e.clientX,e.clientY);
      });
      bind(b,'pointermove',e=>{
        if(this.hand?.id!==e.pointerId)return;
        if(e.pointerType==='mouse' && !(e.buttons&1)){r.cancel(e.pointerId);return;}
        e.preventDefault();this.follow(e.clientX,e.clientY);
      });
      bind(b,'pointerup',e=>{
        const h=this.hand;
        if(h?.id!==e.pointerId)return;
        if(e.clientX!==h.x || e.clientY!==h.y)this.follow(e.clientX,e.clientY);
        this.finish(h);
      });
      for(const type of ['pointercancel','lostpointercapture'])bind(b,type,e=>r.cancel(e.pointerId));
      bind(b,'keydown',e=>this.key(e));
      bind(b,'blur',()=>{if(this.hand?.id==='keyboard')r.cancel('keyboard');});
      bind(b,'click',e=>{if(!e.detail && !this.hand)r.key(this.focus);});
    }
    get live(){return this.flight || this.settle;}
    fit(){
      const rect=this.button.getBoundingClientRect();
      this.center=rect.left+rect.width*.5;
      this.step=Math.min(27,rect.width/8.65);
      this.y=rect.top+rect.height*.31;
      this.range=clamp(this.r.art.area*.133,53,102);
      this.flight=null;this.settle=null;this.drawn=0;
    }
    reset(){
      this.focus=3;this.flight=this.hand=this.settle=null;
      this.pulses.fill(-9999);this.drawn=0;
    }
    x(k){return this.center+(k-3.5)*this.step;}
    yAt(k){return this.y+Math.min(10,this.step*.34)*(1-((k-3.5)/3.5)**2);}
    index(x){return clamp(Math.floor((x-this.center)/this.step+4),0,7);}
    pulse(k,i,t){
      this.pulses[k]=t;this.ink[k]=i;
    }
    // If a player is a little off the wet bead, prefer the nearest lit
    // course. At a unison, reach from above for blue or below for gold.
    nearest(k,x,y){
      const above=y<this.yAt(k);
      let pick=null,best=1.47;
      for(let i=0;i<2;i++){
        const track=this.r.parts[i];if(!track)continue;
        for(let j=0;j<track.notes.length;j++){
          const slot=(track.cursor+j)%track.notes.length;
          const n=track.notes[slot].id;
          const d=Math.abs(x-this.x(n))/this.step+((i===0)===above?0:.12);
          if(d<best){best=d;pick={track,slot,i,origin:n};}
        }
      }
      return pick;
    }
    begin(id,x,y){
      const r=this.r,t=now(),k=this.index(x);
      r.wake();this.flight=null;this.settle=null;
      const pick=this.nearest(k,x,y),i=pick?.i??(k<4?0:1);
      const h=this.hand={bow:true,id,k,i,sx:x,sy:y,x,y,pick,t,last:t,v:0,dir:0,
        kind:'seed',list:[{id:k,space:535}],delta:0,up:0,stamp:0,sounded:t};
      this.focus=k;r.hands.set(id,h);
      if(pick){
        // Audition a ringing key without replacing either of the voices.
        r.tone(k,i,.57,t,true);
        r.cue('上提亮珠 · 横划扫弦');
      }else{
        r.release(k,i,t,.86,true,null,0,h);
        r.cue('轻划逐音 · 快甩连拨');
      }
      this.pulse(k,i,t);
    }
    take(h){
      if(h.kind==='lift' || !h.pick)return;
      const {origin,i}=h.pick;
      h.kind='lift';h.k=origin;h.i=i;h.rest=false;h.whole=false;
      this.pulse(origin,i,now());
      this.r.cue('横移换音 · 高提移整串');
    }
    position(h,x,y,t){
      const {origin,i}=h.pick;
      const high=h.up>this.range*(h.whole?.79:1);
      const rest=h.raised && h.up<(h.rest?22:11);
      if(h.up>24)h.raised=true;
      const raw=origin+(x-h.sx)/this.step;
      // Keep a small detent either side of the boundary. The note under
      // a resting thumb should not chatter while its position jitters.
      const k=rest?origin:Math.abs(raw-h.k)>.61?clamp(Math.round(raw),0,7):h.k;
      if(high===h.whole && k===h.k && h.rest===rest)return;
      h.whole=high;h.rest=rest;h.k=k;h.delta=k-origin;this.focus=k;
      this.pulse(k,i,t);
      if(!rest && t-h.sounded>52){
        this.r.tone(k,i,.68,t,true);
        if(high && h.pick.track.notes.length>1){
          const next=(h.pick.slot+1)%h.pick.track.notes.length;
          this.r.tone(wrap(h.pick.track.notes[next].id+h.delta),i,.46,t+83);
        }
        h.sounded=t;
      }
      this.r.cue(rest?'松手放回 · 上提再试':high?'整串移弦 · 拉回可还原':'换这一音 · 高提移整串');
    }
    follow(x,y){
      const h=this.hand,t=now(),dx=x-h.x,dt=Math.max(1,t-h.last);
      h.x=x;h.y=y;h.up=h.sy-y;
      if(h.kind==='seed' && h.pick && h.up>13 && Math.abs(x-h.sx)<Math.max(18,h.up*1.24))this.take(h);
      if(h.kind==='lift'){this.position(h,x,y,t);return;}
      if(h.kind==='seed' && this.index(x)!==h.k && Math.abs(x-h.sx)>6){
        h.kind='brush';h.i=x>h.sx?0:1;h.pick=null;
        this.r.cue('急停留音 · 快甩连拨');
      }
      if(h.kind==='brush'){
        if(Math.abs(dx)>1){
          const dir=Math.sign(dx);
          // An abrupt reversal removes the previous throw's momentum.
          h.v=dir!==h.dir?dx/dt:h.v*.37+dx/dt*.63;h.dir=dir;
        }else h.v*=.45;
        const k=this.index(x);
        if(Math.abs(x-this.x(h.k))>this.step*.56 && k!==h.k)this.sweep(h,k,t);
      }
      h.last=t;
    }
    sweep(h,k,t){
      const n=Math.abs(k-h.k),dir=Math.sign(k-h.k);
      const space=clamp(169+(t-h.t)/n*.93,215,670);
      for(let j=0;j<n;j++){
        const id=h.k+=dir;
        const at=Math.min(t+112,Math.max(t,h.stamp+29));
        h.stamp=at;
        const bend=dir*(.41+.56*clamp(Math.abs(h.v||0)/1.18));
        this.r.release(id,h.i,at,.8,true,null,0,h,bend);
        this.pulse(id,h.i,at);
        if(h.list.length===16)h.list.shift();
        h.list.push({id,space});
      }
      h.t=t;this.focus=k;
    }
    abort(h){
      if(h!==this.hand)return;
      this.hand=null;
      this.r.beads=this.r.beads.filter(d=>d.owner!==h);
      this.recoil(h,now(),true);
    }
    recoil(h,t,revert){
      const k=revert&&h.pick?h.pick.origin:h.k;
      let mask=0;
      if(h.kind==='lift' && !revert){
        if(h.whole)for(const note of h.pick.track.notes)mask|=1<<note.id;
        else mask=1<<k;
      }
      this.settle=this.r.reduced?null:{k,i:h.i,t,mask};
    }
    finish(h){
      const r=this.r,t=now();
      r.hands.delete(h.id);this.hand=null;
      if(h.kind==='lift'){
        const {track,i,slot}=h.pick;
        if(h.rest || !h.delta || r.parts[i]!==track){
          this.recoil(h,t,true);r.update();r.cue('已放回 · 旋律不变');return;
        }
        if(h.whole){
          // Rotate the register, so even a phrase using both ends of the
          // harp can move without collapsing several notes onto an edge.
          for(const n of track.notes)n.id=wrap(n.id+h.delta);
        }else track.notes[slot].id=h.k;
        track.until=Math.max(track.until,t+(h.whole?8900:5800));
        r.update();
        r.release(h.k,i,t,.79,true);
        r.cue(h.whole?'整串换了弦 · 节奏还在':'换好一音 · 再提可移整串');
      }else if(h.kind==='seed' && r.parts[h.i]){
        // A quick tap is an accent. Replacing a playing melody takes a
        // deliberate sweep, including when the wet note is a few px away.
        const p=r.parts[h.i];
        p.until=Math.max(p.until,t+3600);
        if(h.pick)r.release(h.k,h.i,t,.5);
        r.cue('上提亮珠换音 · 再提移整串');
      }else{
        r.start(h.i,h.list,t);
        const dir=Math.sign(h.v);
        const distance=t-h.last<74?clamp(Math.floor((Math.abs(h.v)-.45)*5.1),0,6):0;
        const end=clamp(h.k+dir*distance,0,7);
        if(h.kind==='brush' && end!==h.k) {
          const track=r.parts[h.i];
          this.flight={h,track,end,next:Math.max(t+36,h.stamp+42),gap:43};
          track.next+=Math.abs(end-h.k)*65;
        }
        r.cue('上提亮珠换音 · 再提移整串');
      }
      this.recoil(h,t,false);
    }
    tick(t){
      const h=this.hand;
      const gap=clamp((t-(this.drawTime||t-16))/76);
      this.drawTime=t;
      const open=h?.kind==='lift'&&!h.rest?1:0;
      this.drawn+=(open-this.drawn)*(this.r.reduced?1:gap);
      if(h?.kind==='seed' && h.pick && t-h.t>226 && Math.abs(h.x-h.sx)<10)this.take(h);
      const f=this.flight;
      if(f){
        if(f.track!==this.r.parts[f.h.i] || t-f.next>270){this.flight=null;return;}
        if(t>=f.next){
          this.sweep(f.h,f.h.k+Math.sign(f.end-f.h.k),t);
          f.next=t+(f.gap+=16);
          this.recoil(f.h,t,false);
          this.r.update();
          if(f.h.k===f.end)this.flight=null;
        }
      }
      if(this.settle && t-this.settle.t>560)this.settle=null;
    }
    key(e){
      if(this.hand && this.hand.id!=='keyboard')return;
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' ','Escape'].includes(e.key))return;
      if(e.key==='Escape' && !this.hand)return;
      e.preventDefault();
      const h=this.hand;
      if(e.key==='Escape'||e.key==='ArrowDown'){if(h)this.r.cancel(h.id);return;}
      if(e.key==='ArrowUp'){
        if(!h){
          this.begin('keyboard',this.x(this.focus),this.y);
          if(this.hand.pick)this.take(this.hand);else this.finish(this.hand);
        }else this.follow(h.x,h.sy-this.range-8);
      }else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        this.focus=clamp(this.focus+(e.key==='ArrowRight'?1:-1),0,7);
        if(h)this.follow(h.sx+(this.focus-h.pick.origin)*this.step,h.y);
        else{this.r.wake();this.r.tone(this.focus,0,.76,now(),true);this.pulse(this.focus,0,now());}
      }else if(!e.repeat){
        if(h)this.finish(h);else this.r.key(this.focus);
      }
    }
    // The little moon bow fans out to the full water line. During a pickup,
    // display the proposed pitches above the finger; the actual wet beads
    // below remain where they were until the player lets go.
    paint(c,t){
      const r=this.r,a=r.art,H=this.hand,f=this.flight,s=this.settle;
      const gesture=H||f?.h||s;
      this.pressed.fill(0);
      for(let i=0;i<2;i++)if(r.parts[i]){
        for(const n of r.parts[i].notes)this.pressed[n.id]|=1<<i;
      }
      c.save();c.lineCap='round';
      if(gesture){
        const active=H||f?1:clamp(1-(t-s.t)/560);
        const accent=gesture.i;
        const breadth=gesture.kind==='lift'?1:.72;
        for(let j=0;j<8;j++){
          const x=this.x(j),y=this.yAt(j),dx=a.cx(j);
          const lit=j===gesture.k;
          c.globalAlpha=active*(lit?.86:this.pressed[j]?.32:.15)*breadth;
          c.strokeStyle=lit?frost[accent]:hue[accent];
          c.lineWidth=lit?1.35:.73;
          c.beginPath();c.moveTo(x,y);
          const bend=!r.reduced && t-this.pulses[j]<410?
            8*Math.sin((t-this.pulses[j])*.031)*clamp(1-(t-this.pulses[j])/410):0;
          c.bezierCurveTo(x+bend,y-(y-a.water)*.32,dx+bend,a.water+(y-a.water)*.34,dx,a.water);
          c.stroke();
          if(lit){
            c.beginPath();c.ellipse(dx,a.water,a.step*.39,6,0,0,6.284);c.stroke();
          }
        }
        c.globalAlpha=1;
        if(H?.kind==='lift')this.lifted(c,H);
        else if(!H&&!f&&s.mask){
          // Let each released bead settle into its own note, in distance order.
          for(let k=0;k<8;k++)if(s.mask&(1<<k)){
            const u=clamp((t-s.t-19*Math.abs(k-s.k))/350);
            const y=this.liftY[k]||a.water-12;
            this.jewel(c,k,s.i,y+(a.water-y)*u*u,Math.min(21,a.r*(k===s.k?1.12:.78))*(1-u**3),1-u**3);
          }
        }else{
          const pulse=H||f?1:active;
          this.jewel(c,gesture.k,accent,a.water-a.r*.92,Math.min(a.r*1.04,21)*pulse,pulse);
          if(!r.reduced && active<1){
            const rad=1-active;
            c.strokeStyle=hue[accent];c.globalAlpha=active;
            c.beginPath();c.ellipse(a.cx(gesture.k),a.water,a.step*rad*1.4,13*rad,0,0,6.284);c.stroke();
          }
        }
      }else{
        for(const hand of r.hands.values())if(hand.kind==='catch'){
          // The original catch stays under the fingertip; the magnified
          // target at the other end of the string remains unobstructed.
          this.jewel(c,hand.k,hand.i,Math.min(hand.y-42,a.water-27),Math.min(21,a.r*1.25),.93);
        }
      }
      c.globalAlpha=1;
      this.bridge(c,H,t);
      c.restore();
    }
    jewel(c,id,i,y,r,opacity){
      if(r<.5)return;
      const a=this.r.art,x=a.cx(id);
      y=Math.max(a.top+r*2.3,y);
      c.save();c.globalAlpha=opacity;
      shine(c,x,y,r*2.4,hue[i],.53);
      c.drawImage(a.lens[i],x-1.222*r,y-2.5*r,2.444*r,3.778*r);
      if(r>8){
        c.fillStyle='#ffffee';c.textAlign='center';c.textBaseline='middle';
        c.font='600 '+Math.max(11,r*.95)+'px Georgia,serif';
        c.shadowColor='#06131d';c.shadowBlur=2;
        c.fillText(names[id],x,y+r*.06);
      }
      c.restore();
    }
    lifted(c,h){
      const {r}=this,a=r.art,{origin,track,i}=h.pick;
      if(track!==r.parts[i])return;
      const chosen=h.k,x=a.cx(chosen),from=a.cx(origin),water=a.water;
      const nudge=Math.min(a.r*1.17,22);
      const rise=Math.min(a.area*.122,clamp(h.up,16,this.range*1.12));
      const tracks=h.whole?track.notes:[track.notes[h.pick.slot]];
      const gap=Math.min(a.r,.044*a.area);
      let used=0,first=8,last=-1;
      for(const n of tracks){
        const id=wrap(n.id+h.delta);
        if(used&(1<<id))continue;
        used|=1<<id;
        first=Math.min(first,id);last=Math.max(last,id);
        const offset=h.whole?gap*(((id-3.5)/3.5)**2-.4):0;
        // Even with landscape or rapid rain, leave clear air between
        // the number and the original glass drop above it.
        const floor=r.threads[id].y+a.r*1.14+2*(id===chosen?nudge:a.r*.74);
        this.liftY[id]=Math.min(water-8,Math.max(water-rise+offset,floor));
      }
      if(last>first){
        c.save();c.beginPath();c.moveTo(a.cx(first),this.liftY[first]);
        let prev=first;
        for(let j=first+1;j<=last;j++)if(used&(1<<j)){
          const x0=a.cx(prev),x1=a.cx(j),y0=this.liftY[prev],y1=this.liftY[j];
          c.bezierCurveTo(x0+(x1-x0)*.35,y0-7,x1-(x1-x0)*.35,y1-7,x1,y1);
          prev=j;
        }
        c.strokeStyle=hue[i];c.globalAlpha=.16;c.lineWidth=6;c.stroke();
        c.globalAlpha=.87;c.lineWidth=1.33;c.strokeStyle=frost[i];c.stroke();
        c.restore();
      }
      for(const n of tracks){
        const id=wrap(n.id+h.delta);
        if(!(used&(1<<id)))continue;
        used^=1<<id;
        const xx=a.cx(id),y1=this.liftY[id];
        const x0=a.cx(n.id);
        c.save();
        c.globalAlpha=h.rest?.46:id===chosen?.92:.59;
        c.beginPath();c.moveTo(x0,water);
        const middle=(x0+xx)*.5;
        c.bezierCurveTo(x0,water-rise*.55,middle,y1,xx,y1);
        c.strokeStyle='#05252faa';c.lineWidth=3.1;c.stroke();
        c.strokeStyle=frost[i];c.lineWidth=1.15;c.stroke();
        c.restore();
        if(id!==chosen)this.jewel(c,id,i,y1,Math.min(15,a.r*.74),.91);
      }
      const targetY=this.liftY[chosen];
      c.save();
      c.beginPath();c.moveTo(x,targetY);
      const knotX=clamp(h.x,10,a.w-10),knotY=clamp(h.y-39,targetY+13,this.y-18);
      const span=knotY-targetY;
      c.bezierCurveTo(x,targetY+span*.39,knotX,knotY-span*.37,knotX,knotY);
      c.strokeStyle=hue[i];c.lineWidth=1.63;c.stroke();
      c.strokeStyle=frost[i];c.lineWidth=.7;
      c.beginPath();c.ellipse(from,water,a.step*.39,6,0,0,6.284);c.stroke();
      shine(c,knotX,knotY,20,hue[i],.79);
      pearl(c,knotX,knotY,6,i,true);
      c.restore();
      this.jewel(c,chosen,i,targetY,nudge,h.rest?.58:1);
    }
    bridge(c,h,t){
      const r=this.r,dy=Math.min(16,this.step*.67),l=this.x(0)-this.step*.55,rt=this.x(7)+this.step*.55;
      const center=this.center;
      c.beginPath();c.moveTo(l,this.y-3);
      c.quadraticCurveTo(center,this.y+dy+2,rt,this.y-3);
      c.quadraticCurveTo(center,this.y+dy+17,l,this.y-3);
      c.fillStyle='#062c3aee';c.fill();
      c.lineWidth=1.3;c.strokeStyle='#b5e2dbd9';c.stroke();
      for(let i=0;i<8;i++){
        const mask=this.pressed[i];
        const selected=h?.k===i || (!h && this.button.matches(':focus-visible')&&i===this.focus);
        const live=clamp(1-(t-this.pulses[i])/440);
        const color=selected&&h?h.i:live?this.ink[i]:mask===2?1:0;
        const ripple=r.reduced?0:Math.sin(live*8)*live*2.1;
        const x=this.x(i),y=this.yAt(i)-(selected?4:0)-ripple;
        const radi=Math.min(8,this.step*.305)+(selected?2:0);
        if(mask===3){
          for(let j=0;j<2;j++){
            const level=j===1?4.6:-4.6;
            pearl(c,x,y+level,radi*.78,j,true);
          }
        }else pearl(c,x,y,radi,color,mask||live||selected);
        if(selected){
          c.beginPath();c.arc(x,y,radi+3,0,6.284);c.strokeStyle='#ffefc1';c.lineWidth=1.35;c.stroke();
        }
      }
    }
  }
  function shine(c,x,y,size,tint,power){
    const g=c.createRadialGradient(x,y,0,x,y,size);
    g.addColorStop(0,tint);g.addColorStop(1,tint+'00');
    c.save();c.globalAlpha*=power;c.fillStyle=g;
    c.fillRect(x-size,y-size,2*size,2*size);c.restore();
  }
  function pearl(c,x,y,r,i,lit){
    if(lit)shine(c,x,y,2.37*r,hue[i],.52);
    const g=c.createRadialGradient(x-.25*r,y-.55*r,.03*r,x,y,1.1*r);
    g.addColorStop(0,'#fffefa');
    g.addColorStop(.21,lit?frost[i]:'#afced1');
    g.addColorStop(.52,lit?hue[i]:'#335d69');
    g.addColorStop(.79,lit?(i?'#b16124':'#217389'):'#0a2639');
    g.addColorStop(1,frost[i]);
    c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    c.strokeStyle=lit?frost[i]:'#b5e9ef';c.lineWidth=.75;c.stroke();
  }
  RainPiano.Moonbow=Moonbow;
})();
