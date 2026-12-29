(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const LIMIT = 8000;
  const REST = 1050;
  const LEAD = 380;
  const MAX = 128;
  const LAST_TUNE = 'play-a-while/g40/last-tune';
  const HAND = '#82f3f2', RAIN = '#ffda88';

  // A gesture is a score event, never a recording from the microphone. Audio
  // and graphics share one transport. While audible, use the hardware clock.
  class Phrase {
    constructor(audio, input, visual, pond) {
      this.audio = audio;
      this.input = input;
      this.visual = visual;
      this.pond = pond;
      this.mode = 'answer';
      this.phase = 'idle';
      this.score = $('score');
      this.track = [];
      this.draft = [];
      this.duration = 0;
      this.layer = 0;
      this.pass = -1;
      this.returned = 0;
      this.stamped = false;
      this.offset = 0;
      this.clock = null;
      this.changed = true;
      this.companion = [];
      this.restore();
      this.resize = new ResizeObserver(() => { this.changed = true; });
      this.resize.observe(this.score);
      this.update();
    }
    // Keep just one complete score in this tab. Picks and holds are notes,
    // not audio recordings. Reopening never starts the speaker or a loop.
    restore() {
      try {
        const saved = JSON.parse(sessionStorage.getItem(LAST_TUNE));
        if (!saved || !Number.isFinite(saved.duration) || saved.duration < 1600 ||
            saved.duration > LIMIT+1400 || !Array.isArray(saved.notes) ||
            !saved.notes.length || saved.notes.length > MAX) return;
        const notes = [];
        const layers = new Set();
        for (const n of saved.notes) {
          if (!Number.isInteger(n.id) || !RainPiano.notes[n.id] || !Number.isFinite(n.t) ||
              n.t < 0 || n.t >= saved.duration || !Number.isInteger(n.layer) ||
              n.layer < 0 || n.layer > MAX || !['tap','glide','rain','keyboard','assistive'].includes(n.kind) ||
              ![n.x,n.y].every(v=>Number.isFinite(v) && Math.abs(v)<=1) ||
              (n.kind === 'rain' && !(Number.isFinite(n.level) && n.level>0 && n.level<=1))) return;
          const {id,t,layer,kind,x,y,level} = n;
          notes.push({id,t,layer,kind,x,y,level,restored:true});
          layers.add(layer);
        }
        if (Math.max(...layers) !== layers.size-1) return;
        this.track = notes.sort((a,b)=>a.t-b.t);
        this.layer = layers.size-1;
        this.duration = saved.duration;
        this.phase = 'done';
        this.reopened = true;
      } catch {}
    }
    remember() {
      try {
        const notes = this.track.map(({id,t,layer,kind,x,y,level})=>({id,t,layer,kind,x,y,level}));
        sessionStorage.setItem(LAST_TUNE,JSON.stringify({duration:this.duration,notes}));
      } catch {}
    }
    now() {
      return (this.clock ? this.clock.currentTime * 1000 : performance.now()) + this.offset;
    }
    useClock(ctx) {
      const time = this.now();
      this.clock = ctx;
      this.offset = time - (ctx ? ctx.currentTime * 1000 : performance.now());
    }
    get playing() { return this.phase === 'loop' || this.phase === 'answer'; }
    get recording() { return this.phase === 'listening'; }
    update() {
      const free = this.mode === 'free', loop = this.mode === 'loop';
      const listening = [
        '', '再弹两声，雨就会唱', '再弹一声，停下听雨'
      ][this.draft.length] || '停一下，让雨接着弹';
      const loopHint = this.track.length >= MAX ? '旋律已满，撤回一层再弹'
        : this.layer ? '已叠 ' + this.layer + ' 层 · 下一圈一起响' : '跟着雨弹，下一圈叠奏';
      const messages = {
        idle: free ? '按住琴石，往上滑，雨更密' : loop ? '弹一段，停一下就会循环' : '弹三声，停一下，听雨回唱',
        listening: loop ? '停一下，就从头循环' : listening,
        answer: this.companion.length ? '你和雨在合奏 · 原曲不变' : '雨在回唱，跟弹会开花',
        loop: loopHint,
        paused: '点继续，或弹一段新曲',
        done: this.reopened ? '上次的曲子还在，点再听' : '再弹一段，或让这段旋律循环',
      };
      const hint = this.undoUntil ? (this.layer ? '已撤回 · 还剩 ' + this.layer + ' 层' : '已撤回，只剩原曲') : messages[this.phase];
      if ($('hint').textContent !== hint) $('hint').textContent = hint;
      document.body.dataset.phase = this.phase;
      document.body.dataset.mode = this.mode;
      for (const item of document.querySelectorAll('.mode')) {
        item.setAttribute('aria-pressed',String(item.dataset.mode === this.mode));
      }
      const show = !free && (this.recording || this.track.length > 0);
      this.score.hidden = !show;
      $('status').hidden = show;
      $('listen').hidden = !show || this.recording;
      $('listen').querySelector('span').textContent = this.playing ? '暂停' : this.phase === 'paused' ? '继续' : '再听';
      $('undo').hidden = !show || this.recording || !this.layer;
      $('undo').setAttribute('aria-label','撤回最近一圈的叠奏');
      this.changed = true;
    }
    note(id,delay,g) {
      if (this.mode === 'free') return;
      const now = this.now();
      const held = this.visual.rain.get(id);
      // A stroke or held note begun in the duet belongs to it until lift,
      // even if the last rain note has already faded.
      if (this.phase === 'answer' || g.sequence?.duet || held?.duet) {
        if (g.sequence) g.sequence.duet = true;
        if (held) held.duet = true;
        if (this.phase === 'answer') {
          this.companion.push({id,t:Math.max(0,now + delay - this.origin)});
          if (this.companion.length > MAX) this.companion.shift();
          this.visual.bloom(id);
          if (this.companion.length === 1) this.update();
        }
        return;
      }
      this.undoUntil = 0;
      const event = { id, kind:g.kind, x:g.x, y:g.y, level:g.level, layer:0, first:0, sounded:-1, shown:-1 };
      if (this.phase === 'loop') {
        if (this.track.length >= MAX) return;
        const elapsed = Math.max(0,now + delay - this.origin);
        const pass = Math.floor(elapsed / this.duration);
        if (pass !== this.pass || this.layer === 0) {
          this.layer++;
          this.pass = pass;
        }
        event.t = elapsed - pass * this.duration;
        event.first = pass + 1;
        event.layer = this.layer;
        this.track.push(event);
        this.track.sort((a,b)=>a.t-b.t);
        this.visual.bloom(id);
        this.remember();
        this.update();
        return;
      }
      if (this.phase === 'paused') this.cancel();
      if (!this.recording) {
        this.phase = 'listening';
        this.started = now;
        this.draft = [];
      }
      event.t = now - this.started + delay;
      event.source = g.sequence;
      this.draft.push(event);
      this.last = now + delay;
      this.update();
      if (event.t >= LIMIT || this.draft.length >= MAX/2) this.finish();
    }
    discardStroke(sequence) {
      if (!this.recording) return;
      // A system-cancelled drag must not create an answer or a sticker.
      // Keep completed taps and other fingers, including their timing.
      this.draft = this.draft.filter(event=>event.source!==sequence);
      if (!this.draft.length) { this.cancel(); return; }
      const lead = this.draft[0].t;
      this.started += lead;
      for (const e of this.draft) e.t -= lead;
      this.last = this.started + this.draft.at(-1).t;
      this.update();
    }
    finish() {
      this.track = this.draft.sort((a,b)=>a.t-b.t);
      for (const e of this.track) delete e.source;
      this.draft = [];
      // Leave one typical inter-note gap at the seam, preserving the player's
      // rubato throughout. A short chord still gets room to breathe.
      const gaps = this.track.slice(1).map((e,i)=>e.t-this.track[i].t).filter(g=>g>100).sort((a,b)=>a-b);
      const tail = Math.max(380,Math.min(1000,gaps[Math.floor(gaps.length/2)] || 620));
      this.duration = Math.max(1600,this.track.at(-1).t + tail);
      this.layer = 0;
      this.remember();
      this.start();
    }
    start(resume = false) {
      this.reopened = false;
      this.undoUntil = 0;
      this.companion = [];
      this.phase = this.mode;
      const position = resume ? this.position : 0;
      this.origin = this.now() + LEAD - position;
      this.pass = -2;
      this.returned = 0;
      for (const e of this.track) {
        e.first = 0;
        e.sounded = e.shown = e.t < position ? 0 : -1;
      }
      this.update();
    }
    cancel(letRing = false) {
      this.undoUntil = 0;
      if (!letRing) this.audio.stopEcho();
      this.companion = [];
      this.visual.falling([]);
      this.draft = [];
      this.phase = this.track.length && this.mode !== 'free' ? 'done' : 'idle';
      this.update();
    }
    pause() {
      if (this.recording) { this.cancel(); return; }
      if (!this.playing) return;
      this.undoUntil = 0;
      this.position = Math.max(0,this.now()-this.origin) % this.duration;
      this.audio.stopEcho();
      this.visual.falling([]);
      this.phase = 'paused';
      this.update();
    }
    toggle() {
      if (this.playing) this.pause();
      else if (this.track.length) this.start(this.phase === 'paused');
    }
    select(mode) {
      if (this.mode === mode) return;
      this.mode = mode;
      if (mode === 'loop') {
        if (this.recording) { this.finish(); return; }
        if (this.phase === 'answer') {
          this.companion = [];
          this.phase = 'loop';
          this.update();
          return;
        }
        if (this.track.length) { this.start(this.phase === 'paused'); return; }
      }
      this.cancel();
    }
    undo() {
      if (!this.layer) return;
      this.audio.stopEcho(this.layer);
      this.track = this.track.filter(e=>e.layer!==this.layer);
      this.layer--;
      this.remember();
      this.undoUntil = this.now() + 1420;
      this.pass = -2;
      $('notice').textContent = '已撤回最近一圈的叠奏，保留原曲' + (this.layer ? '和' + this.layer + '层叠奏' : '');
      this.update();
    }
    tick() {
      const now = this.now();
      if (this.undoUntil && now >= this.undoUntil) {
        this.undoUntil = 0;
        this.update();
      }
      if (this.recording) {
        const enough = this.mode === 'loop' || this.draft.length >= 3;
        if (enough && (now - this.last >= REST || now - this.started >= LIMIT)) this.finish();
        else if (!enough && (now - this.last > 4800 || now - this.started >= LIMIT)) this.cancel();
      }
      if (this.playing) this.playback(now-this.origin);
      if (!this.score.hidden && (this.playing || this.recording || this.changed)) this.draw(now);
    }
    playback(elapsed) {
      const once = this.phase === 'answer';
      if (once && elapsed >= this.duration) { this.cancel(true); return; }
      const drops = [];
      for (const e of this.track) {
        // Absolute timestamps avoid drift. Schedule the next cycle across the
        // seam before it begins, independently of the visual animation frame.
        const cycle = Math.max(0,e.first,Math.ceil((elapsed-e.t-155)/this.duration));
        if (once && cycle>0) continue;
        const left = e.t + cycle*this.duration - elapsed;
        if (left > LEAD) continue;
        if (left > 0) drops.push({note:e,remaining:left});
        const g = {...e, echo:true, pan:this.input.gesture(e.id,e.kind).pan};
        if (left <= 125 && e.sounded < cycle && this.clock) {
          this.audio.play(e.id,left/1000,g);
          e.sounded = cycle;
        }
        if (left <= 0 && e.shown < cycle) {
          e.shown = cycle;
          if (!e.restored) e.heard = true;
          this.visual.hit(e.id,g);
          this.pond.ring(e.id,g);
          this.returned++;
          if (this.returned === 1 || this.returned % 12 === 0) this.pond.light(performance.now());
          if (!this.stamped && this.returned >= 3 && this.track.filter(n=>n.heard).length >= 3) {
            this.stamped = true;
            window.dispatchEvent(new CustomEvent('arcade:stamp'));
          }
        }
      }
      this.visual.falling(drops);
    }
    draw(now) {
      const canvas = this.score;
      if (this.changed && (canvas.clientWidth !== this.width || canvas.clientHeight !== this.height)) {
        this.width = canvas.clientWidth;
        this.height = canvas.clientHeight;
        const s = Math.min(2,window.devicePixelRatio||1);
        canvas.width = Math.ceil(this.width*s);
        canvas.height = Math.ceil(this.height*s);
        this.ctx = canvas.getContext('2d');
        this.ctx.setTransform(s,0,0,s,0,0);
      }
      this.changed = false;
      const c=this.ctx, w=this.width, h=this.height;
      if(!w) return;
      const position = this.recording ? now-this.started : this.playing ? Math.max(0,now-this.origin)%this.duration :
        this.phase==='paused' ? this.position : this.duration;
      const duration = this.recording ? Math.max(2000,position+320) : this.duration;
      const x = t => 28 + (w-35)*t/duration;
      const active = this.playing || this.recording || this.phase==='paused';
      const head = x(position);
      c.clearRect(0,0,w,h);
      // Read the two voices like a duet. The live top line stays separate
      // from the remembered phrase, even when both strike the same note.
      function lane(top, events, color) {
        const center = h*.5 + (top ? -10 : 10);
        const y = id => center+(3.5-id)*1.55;
        c.font = '500 12px -apple-system,"PingFang SC",sans-serif';
        c.textBaseline = 'middle';
        c.fillStyle = color;
        c.fillText(top?'你':'雨',3,center);
        c.fillStyle = color+'40'; c.fillRect(22,center,w-24,1);
        if (!events.length) return;
        c.beginPath();
        for(const e of events) c.lineTo(x(e.t),y(e.id));
        c.lineWidth=1.2; c.strokeStyle=color+'88'; c.stroke();
        for(const e of events) {
          const hit=active && position>=e.t && position-e.t<180;
          const a=x(e.t),b=y(e.id);
          if(hit) {
            c.fillStyle=color+'50';
            c.beginPath(); c.arc(a,b,7,0,Math.PI*2); c.fill();
          }
          c.fillStyle=hit?'#fffbe1':color;
          c.beginPath(); c.arc(a,b,hit?4.2:e.kind==='rain'?2.2:3.2,0,Math.PI*2); c.fill();
          if (!top && e.layer) { c.strokeStyle=HAND; c.lineWidth=1.25; c.stroke(); }
        }
      }
      const cycle = this.playing ? Math.max(0,Math.floor((now-this.origin)/this.duration)) : 0;
      const pending = e => this.phase === 'loop' && e.layer && e.first > cycle;
      const upper = this.phase === 'loop' ? this.track.filter(pending) : this.companion;
      lane(true,this.recording ? this.draft : upper,HAND);
      lane(false,this.recording ? [] : this.track.filter(e=>!pending(e)),RAIN);
      if (active) {
        c.fillStyle=this.recording ? HAND : RAIN;
        c.fillRect(head-.75,3,1.5,h-6);
        if (this.recording && (this.mode === 'loop' || this.draft.length>=3)) {
          const rest = Math.max(0,Math.min(1,(now-this.last)/REST));
          c.strokeStyle=RAIN;
          c.lineWidth=2;
          c.beginPath(); c.arc(head,h/2+10,5,-Math.PI/2,(rest*2-.5)*Math.PI); c.stroke();
        }
      }
    }
    destroy() { this.resize.disconnect(); }
  }
  window.RainPiano.Phrase=Phrase;
})();
