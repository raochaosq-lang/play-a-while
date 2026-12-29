(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const LIMIT = 8000;
  const REST = 1050;
  const LEAD = 380;
  const MAX = 128;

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
      this.resize = new ResizeObserver(() => { this.changed = true; });
      this.resize.observe(this.score);
      this.update();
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
      const messages = {
        idle: free ? '按住琴石，往上滑，雨更密' : loop ? '弹一段，停一下就会循环' : '弹三声，停一下，听雨回唱',
        listening: loop ? '停一下，就从头循环' : this.draft.length < 3 ? '弹三声，停一下，听雨回唱' : '雨在听，停一下让它接着弹',
        answer: '雨在回唱，试试和它合奏',
        loop: this.track.length >= MAX ? '旋律已满，撤回一层再弹' : this.layer ? '已叠奏，下一圈一起响' : '跟着雨弹，下一圈叠奏',
        paused: '点继续，或弹一段新曲',
        done: '再弹一段，或让这段旋律循环',
      };
      const hint = messages[this.phase];
      if ($('hint').textContent !== hint) $('hint').textContent = hint;
      document.body.dataset.phase = this.phase;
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
      if (this.mode === 'free' || this.phase === 'answer') return;
      const now = this.now();
      const event = { id, kind:g.kind, x:g.x, y:g.y, level:g.level, layer:0, first:0, sounded:-1, shown:-1 };
      if (this.phase === 'loop') {
        if (this.track.length >= MAX) return;
        const elapsed = now + delay - this.origin;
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
      this.draft.push(event);
      this.last = now + delay;
      this.update();
      if (event.t >= LIMIT || this.draft.length >= MAX/2) this.finish();
    }
    finish() {
      this.track = this.draft.sort((a,b)=>a.t-b.t);
      this.draft = [];
      // Leave one typical inter-note gap at the seam, preserving the player's
      // rubato throughout. A short chord still gets room to breathe.
      const gaps = this.track.slice(1).map((e,i)=>e.t-this.track[i].t).filter(g=>g>100).sort((a,b)=>a-b);
      const tail = Math.max(380,Math.min(1000,gaps[Math.floor(gaps.length/2)] || 620));
      this.duration = Math.max(1600,this.track.at(-1).t + tail);
      this.layer = 0;
      this.start();
    }
    start(resume = false) {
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
      if (!letRing) this.audio.stopEcho();
      this.pond.drops = [];
      this.draft = [];
      this.phase = this.track.length && this.mode !== 'free' ? 'done' : 'idle';
      this.update();
    }
    pause() {
      if (this.recording) { this.cancel(); return; }
      if (!this.playing) return;
      this.position = Math.max(0,this.now()-this.origin) % this.duration;
      this.audio.stopEcho();
      this.pond.drops = [];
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
      this.pass = -2;
      $('notice').textContent = '已撤回最近一圈的叠奏，保留原曲' + (this.layer ? '和' + this.layer + '层叠奏' : '');
      this.update();
    }
    tick() {
      const now = this.now();
      if (this.recording) {
        const enough = this.mode === 'loop' || this.draft.length >= 3;
        if (enough && (now - this.last >= REST || now - this.started >= LIMIT)) this.finish();
        else if (!enough && now - this.last > 2900) this.cancel();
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
        if (left > 0) drops.push({id:e.id,remaining:left});
        const g = {...e, echo:true, pan:this.input.gesture(e.id,e.kind).pan};
        if (left <= 125 && e.sounded < cycle && this.clock) {
          this.audio.play(e.id,left/1000,g);
          e.sounded = cycle;
        }
        if (left <= 0 && e.shown < cycle) {
          e.shown = cycle;
          this.visual.hit(e.id,g);
          this.pond.ring(e.id,g);
          this.returned++;
          if (this.returned === 1 || this.returned % 12 === 0) this.pond.light(performance.now());
          if (!this.stamped && this.returned >= 3 && this.track.filter(n=>n.shown>=0).length >= 3) {
            this.stamped = true;
            window.dispatchEvent(new CustomEvent('arcade:stamp'));
          }
        }
      }
      this.pond.drops = drops;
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
      const events = this.recording ? this.draft : this.track;
      const position = this.recording ? now-this.started : this.playing ? Math.max(0,now-this.origin)%this.duration :
        this.phase==='paused' ? this.position : this.duration;
      const duration = this.recording ? Math.max(2200,position+320) : this.duration;
      const x = t => 7 + (w-14)*t/duration;
      const y = i => h/2+(3.5-i)*3.4;
      c.clearRect(0,0,w,h);
      for (let k=-1;k<=1;k++) {
        c.fillStyle = k===0 ? '#92d3db65' : '#92d3db30';
        c.fillRect(6,h/2+k*10,w-12,1);
      }
      const active = this.playing || this.recording || this.phase==='paused';
      const head = x(position);
      if (active) {
        c.fillStyle='#ffdf96c9';
        c.fillRect(6,h/2,head-6,1);
        c.fillRect(head-1,5,2,h-10);
      }
      for(const e of events) {
        const a=x(e.t), b=y(e.id);
        const lit=active && position>=e.t && position-e.t<230;
        c.fillStyle=lit?'#fff8c2':e.layer?'#ffc575':RainPiano.notes[e.id].color;
        c.fillRect(a-.5,b,1,h/2-b);
        c.beginPath(); c.arc(a,b,lit?5:e.kind==='rain'?2.5:3.7,0,Math.PI*2); c.fill();
        if(e.layer) { c.strokeStyle='#ffe8b7'; c.stroke(); }
      }
    }
    destroy() { this.resize.disconnect(); }
  }
  window.RainPiano.Phrase=Phrase;
})();
