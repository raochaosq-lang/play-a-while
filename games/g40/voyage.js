// A small, separate instrument. A boat carries at most eight notes. No audio,
// pictures or identifying information go into the three local score slots.
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const KEY='play-a-while/g40/voyages-1', MAX=8;
  const titles=['鲸跃月湾','白鹤归汀','双鲤抱月'];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const variant=s=>s.at(-1).id>s[0].id ? 0 : s.at(-1).id<s[0].id ? 1 : 2;
  const calf=s=>s.map(n=>n.id).join('')==='0247';
  const copy=s=>s.map(n=>({...n}));
  const equal=(s,b)=>JSON.stringify(s)===JSON.stringify(b);
  function valid(s) {
    return Array.isArray(s) && s.length>=2 && s.length<=MAX && s.every((n,i)=>
      Number.isInteger(n?.id) && n.id>=0 && n.id<8 && Number.isInteger(n.t) &&
      (i===0 ? n.t===0 : n.t>=s[i-1].t && n.t-s[i-1].t<=2400) &&
      [n.x,n.y].every(v=>Number.isFinite(v) && Math.abs(v)<=1));
  }
  function read() {
    try {
      const book=JSON.parse(localStorage.getItem(KEY));
      if(Array.isArray(book)) return book.slice(0,3).filter(valid).map(s=>s.map(({id,t,x,y})=>({id,t,x,y})));
    } catch {}
    return [];
  }
  // Triads in C major, each containing the lead pitch. The left and right
  // shoulders of a stone choose different inversions of its answering chord.
  const chords=[[0,2,4],[4,6,1],[0,2,4],[3,5,0],[0,2,4],[5,0,2],[4,6,1],[0,2,4]];
  const timber=[
    {modes:[[1,1,.007,.39],[2,.36,.011,.23],[3,.14,.014,.125],[5,.05,.016,.08]]},
    {modes:[[1,1,.019,.34],[2,.13,.024,.24],[3,.28,.015,.16]]},
    {modes:[[1,1,.005,.28],[2,.47,.009,.17],[3,.17,.013,.137],[6,.062,.008,.054]]}
  ];
  const cello={modes:[[.5,1,.051,.61],[1,.65,.037,.54],[1.5,.28,.059,.26],[2,.07,.021,.15]]};
  const lowLead={modes:[[1,1,.008,.375],[2,.33,.01,.21],[3,.09,.013,.09],[.5,.57,.035,.51]]};
  function arrange(s) {
    const v=variant(s),score=[],last=s.at(-1);
    const gaps=s.slice(1).map((n,i)=>n.t-s[i].t).filter(dt=>dt>88).sort((a,b)=>a-b);
    const beat=clamp(gaps[gaps.length>>1]||355,240,560);
    let bassAt=-1000;
    function add(t,id,level,part,point,index=-1) {
      score.push({t,id,level,part,index,x:point?.x??-.29,y:point?.y??.17});
    }
    s.forEach((n,i)=>{
      const root=chords[n.id][0],sub= n.t-bassAt>530;
      add(n.t,n.id,.95,sub && root===n.id ? lowLead : timber[v],n,i);
      if(sub) {
        bassAt=n.t;
        if(root!==n.id) add(n.t+36,root,.51,cello);
      }
      const gap=s[i+1]?.t-n.t;
      if(gap>450) {
        const triad=chords[n.id].filter(k=>k!==n.id);
        add(n.t+gap*.54,n.x>.09 ? triad.at(-1) : triad[0],.51,timber[(v+1)%3]);
      }
    });
    const finish=last.t+beat*.88;
    const chord=chords[last.id];
    const turn=last.x<-.22 ? [chord[1],chord[2],chord[0]] : chord;
    const reply=v===0 ? [...turn,turn[1]] : v===1 ? [...turn].reverse() : [turn[1],turn[2],turn[0],turn[2]];
    const stride=beat*[.8,.94,.69][v];
    reply.forEach((k,i)=>add(finish+i*stride,k,.63-.066*i,i===0 ? cello : timber[v]));
    const tail=finish+stride*reply.length;
    if(calf(s)) {
      [7,4,2,0].forEach((key,i)=>add(tail+i*195,key,.57-i*.051,i===3 ? lowLead : timber[1]));
    } else add(tail,last.id,.47,timber[v],last);
    return {score:score.sort((a,b)=>a.t-b.t),peak:Math.max(1350,finish+470),
      duration:Math.max(2850,tail+(calf(s)?1700:1120)),v,beat};
  }

  class Voyage {
    constructor(opts) {
      Object.assign(this,opts);
      this.art=new RainPiano.Tide(this.pond,$('night'),$('pearls').querySelector('canvas'));
      this.art.boatIcon($('skiff').querySelector('canvas'));
      this.book=read();
      this.song=copy(this.book[0]||[]);
      this.old=[];this.pen=[];this.chosen=-1;this.lastKey=-1;
      this.open=false;this.live=false;this.hand=null;
      const {bind}=this;
      $('skiff').hidden=false;
      bind($('skiff'),'click',()=>this.enter());
      bind($('ashore'),'click',()=>this.exit());
      bind($('fresh'),'click',()=>{
        if(!this.song.length) return;
        this.keep();this.load([]);
      });
      bind($('unwrite'),'click',()=>{
        if(this.old.length) this.load(this.old.pop());
      });
      bind($('sail'),'click',()=>{
        if(this.play) {this.stop();this.ui();}
        else if(this.song.length>1) this.listen();
      });
      bind($('songs'),'click',()=>{
        const i=this.book.findIndex(s=>equal(this.song,s));
        const next=this.book[(i+1)%this.book.length];
        if(next) {this.keep();this.load(next);}
      });
      this.pins=Array.from({length:MAX},(_,i)=>{
        const b=document.createElement('button');
        b.type='button';
        $('pearls').append(b);
        bind(b,'pointerdown',e=>{
          if(this.hand || !this.song[i] || this.song.length<2 || e.button!==0)return;
          try { b.setPointerCapture(e.pointerId); } catch {}
          this.hand={id:e.pointerId,index:i,x:e.clientX};
        });
        bind(b,'pointermove',e=>{
          const h=this.hand;
          if(!h || h.id!==e.pointerId)return;
          const dx=(e.clientX-h.x)*(i===0?-1:1);
          if(!h.draft && Math.abs(dx)<8)return;
          if(!h.draft){this.stop();this.chosen=-1;}
          h.draft=this.retime(i,Math.round(dx*8));
          this.art.dirty=true;
          $('line').textContent=dx>0 ? '拉开两声的间隔' : '让两声更近一些';
        });
        bind(b,'pointerup',e=>{
          const h=this.hand;
          if(!h || h.id!==e.pointerId)return;
          this.hand=null;
          if(h.draft) {
            this.swipe=performance.now();
            this.applyTiming(h.draft);
          }
        });
        for(const type of ['lostpointercapture','pointercancel'])bind(b,type,e=>{
          if(this.hand?.id===e.pointerId)this.dropHand();
        });
        bind(b,'keydown',e=>{
          if(this.song.length<2 || !['ArrowLeft','ArrowRight'].includes(e.key))return;
          e.preventDefault();e.stopPropagation();
          this.applyTiming(this.retime(i,(e.key==='ArrowLeft'?-90:90)*(i===0?-1:1)));
        });
        bind(b,'click',e=>{
          if(!this.song[i] || (e.detail && performance.now()-this.swipe<260)) return;
          this.stop();
          this.chosen=this.chosen===i?-1:i;
          this.ui();
        });
        return b;
      });
      bind(window,'keydown',e=>{
        if(this.open && e.key==='Escape' && !e.defaultPrevented) {e.preventDefault();this.exit();}
      });
      bind(window,'resize',()=>{
        if(this.open){this.dropHand();this.art.resize=true;}
      });
      bind(this.visual.reduced,'change',()=>{this.art.resize=true;});
    }
    // Move the notes after one gap together. Existing attacks on either
    // side of the gap retain their relative timing.
    retime(index,amount) {
      const split=Math.max(index,1),s=copy(this.song);
      const gap=s[split].t-s[split-1].t;
      const dt=clamp(gap+amount,65,2300)-gap;
      for(let j=split;j<s.length;j++)s[j].t+=dt;
      return s;
    }
    applyTiming(s) {
      this.stop();
      if(!equal(s,this.song)){
        this.keep();this.song=s;this.changed=true;this.previous=null;this.chosen=-1;
        this.due=performance.now()+520;
      }
      this.ui();
    }
    dropHand() {
      if(this.hand) {this.hand=null;this.ui();}
    }
    enter() {
      if(this.open || this.input.pointers.size) return;
      this.input.reset(true);
      this.priorPlay=this.phrase.playing;
      if(this.priorPlay) this.phrase.pause();
      this.before=this.phrase.now();
      this.band?.pause();
      if(this.band) this.band.canvas.hidden=true;
      this.input.band=null;
      this.input.voyage=this;
      this.visual.reset();
      this.open=true;this.lastKey=-1;
      document.body.dataset.voyage='';
      $('skiff').hidden=true;
      for(const el of document.querySelectorAll('.voyage')) el.hidden=false;
      $('night').hidden=false;
      this.art.resize=true;
      this.input.measure();this.ui();
      if(this.audio.volume && ['off','interrupted'].includes(this.audio.state)) this.audio.start();
      this.input.focusStone(0);
    }
    exit() {
      if(!this.open)return;
      this.input.reset(true);this.stop();this.visual.reset();
      this.open=false;this.hand=null;
      this.chosen=-1;
      this.input.band=this.band;
      this.input.voyage=null;
      delete document.body.dataset.voyage;
      $('skiff').hidden=false;
      $('night').hidden=true;
      for(const el of document.querySelectorAll('.voyage')) el.hidden=true;
      this.phrase.offset-=this.phrase.now()-this.before;
      if(this.priorPlay && this.phrase.phase==='paused') this.phrase.start(true);
      this.band?.resume();this.phrase.update();
      this.input.measure();
      $('skiff').focus({preventScroll:true});
    }
    keep() {
      if(this.old.length===12)this.old.shift();
      this.old.push(copy(this.song));
    }
    load(s) {
      this.hand=null;this.stop();this.chosen=-1;this.changed=false;this.lastKey=-1;
      this.previous=null;this.song=copy(s);this.ui();
    }
    save() {
      this.book=[copy(this.song),...this.book.filter(s=>!equal(this.song,s))].slice(0,3);
      try {localStorage.setItem(KEY,JSON.stringify(this.book));} catch {}
    }
    ui() {
      const n=this.song.length;
      const name=n>1 ? titles[variant(this.song)] : '';
      const guide=this.chosen>=0 ? '再弹一颗，换掉第 '+(this.chosen+1)+' 个音' :
        this.play ? (calf(this.song) && this.play.seen?'鲸妈妈和小鲸':name) :
        !n ? '轻弹两声，听小船和你合奏' :
        n===1 ? '再给小船一个音' :
        this.due ? '停下来听，或接着弹' :
        '点音珠换音，左右拖调节奏';
      $('line').textContent=guide;
      $('songs').hidden=!this.book.some(s=>!equal(s,this.song));
      $('sail').disabled=n<2;
      $('sail').textContent=this.play?'停下':this.due?'合奏':'再听';
      $('sail').toggleAttribute('data-playing',!!this.play);
      $('unwrite').disabled=!this.old.length;
      $('fresh').disabled=!n;
      this.pins.forEach((b,i)=>{
        b.hidden=!this.song[i];
        if(!b.hidden){
          b.setAttribute('aria-label','第'+(i+1)+'音，'+RainPiano.notes[this.song[i].id].solfege+'，点按换音，左右拖动或按方向键调节奏');
          b.setAttribute('aria-pressed',String(this.chosen===i));
        }
      });
      this.art.dirty=true;
    }
    stop() {
      if(this.play) this.audio.stopEcho('boat');
      this.pen=[];this.play=null;this.due=0;this.live=false;
      this.lastKey=-1;this.art.dirty=true;
    }
    interrupt() {this.hand=null;this.stop();this.ui();}
    note(id,g,offset) {
      if(g.kind==='rain') return;
      this.dropHand();
      if(!this.pen.length){
        this.extend=!!(this.due && this.previous!=null) || (this.song.length===1 && this.previous!=null && performance.now()-this.previous<2300);
        this.art.shown=null;
        this.stop();
      }
      if(this.pen.length<MAX) this.pen.push({id,x:g.x||0,y:g.y||0,at:performance.now()+offset*1000,source:g.sequence});
      this.lastKey=id; this.live=true;
      this.art.hit(id,performance.now(),false);
      if(!g.sequence) this.commit();
    }
    lift(sequence) {
      if(!this.pen.some(n=>n.source===sequence))return;
      for(const n of this.pen) if(n.source===sequence) n.source=null;
      if(!this.pen.some(n=>n.source))this.commit();
    }
    discard(sequence) {
      this.pen=this.pen.filter(n=>n.source!==sequence);
      if(this.pen.length && !this.pen.some(n=>n.source)) this.commit();
      if(!this.pen.length) { this.lastKey=-1;this.ui(); }
    }
    commit() {
      const ink=this.pen;
      if(!ink.length)return;
      this.keep();
      let prior=this.extend ? this.previous : null;
      if(this.chosen>=0) {
        const n=ink[0],e=this.song[this.chosen];
        Object.assign(e,{id:n.id,x:n.x,y:n.y});
        this.chosen=-1;
      } else {
        if(this.song.length===MAX)this.song=[];
        for(const n of ink) {
          if(this.song.length===MAX) break;
          const t=this.song.length ? this.song.at(-1).t+(prior==null ? 370 : clamp(Math.round(n.at-prior),0,2400)) : 0;
          this.song.push({id:n.id,t,x:n.x,y:n.y});prior=n.at;
        }
      }
      this.pen=[];this.previous=ink.at(-1).at;
      this.changed=!equal(this.song,this.old.at(-1)) && this.song.length>=2;
      this.due=this.song.length>=2 ? performance.now()+1030 : 0;
      this.single=performance.now();this.ui();
    }
    listen() {
      if(this.pen.length || this.input.pointers.size || this.hand) return;
      this.stop();
      if(this.audio.volume && ['off','interrupted','error'].includes(this.audio.state))this.audio.start();
      this.play={...arrange(this.song),at:performance.now()+74,seen:false,allow:this.changed};
      this.live=true;this.ui();
    }
    tick(now) {
      if(this.due && now>=this.due && !this.input.pointers.size && !this.input.keys.size) this.listen();
      const q=this.play;
      if(!q) {
        this.live=!!(this.pen.length || now-this.single<750);
        return;
      }
      const t=now-q.at;
      for(const n of q.score) {
        if(n.shown || t<n.t-68) continue;
        const g={kind:'rain',part:n.part,echo:true,x:n.x,y:n.y,level:n.level,
          pan:this.input.gesture(n.id,'rain').pan,layer:'boat'};
        if(!n.sent && this.audio.state==='on' && n.t>=t-100){
          this.audio.play(n.id,Math.max(0,n.t-t)/1000,g);n.sent=true;
        }
        if(t<n.t) continue;
        n.shown=true;
        if(t-n.t>130)continue;
        this.visual.hit(n.id,g);this.pond.ring(n.id,g,true);
        if(n.index>=0) {
          q.cursor=n.index;
          this.visual.bloom(n.id);
        }
        this.art.hit(n.id,now,true);
      }
      if(t>=q.duration) {
        this.play=null;this.live=false;this.lastKey=-1;this.ui();
      }
    }
    render(now) {
      const q=this.play,elapsed=q?now-q.at:0;
      const peak=q && !q.seen && elapsed>=q.peak;
      this.art.draw(this.hand?.draft || this.song,this.pen,this.hand?.draft ? this.hand.index : this.chosen,q,now,peak);
      if(!peak) return;
      q.seen=true;
      if(q.allow && this.changed) {
        this.changed=false;this.save();this.ui();
        const canvas=this.art.picture(this.visual);
        if(canvas) window.dispatchEvent(new CustomEvent('arcade:frame',{detail:{variant:q.v,canvas}}));
      }
    }
  }
  RainPiano.Voyage=Voyage;
})();
