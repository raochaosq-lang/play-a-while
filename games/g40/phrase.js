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
      // Reproject a mid-air reply on the next frame after a rotation.
      this.reproject = () => this.lowerArc();
      window.addEventListener('resize',this.reproject);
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
      const messages = {
        idle: free ? '轻划连奏，按住上滑加快' : loop ? '弹一段，停下就会循环' : '慢拖到另一颗，留住一滴雨',
        listening: loop ? '停下后循环' : this.draft.length===1 ? '慢拖到另一颗，留住一滴雨' : '停一停，雨会回应',
        answer: '雨在回唱',
        loop: this.layer ? '已叠 ' + this.layer + ' 层' : '跟弹会叠进下一圈',
        paused: '已暂停',
        done: this.reopened ? '上次的旋律还在' : '',
      };
      const full = loop && this.track.length >= MAX && this.phase === 'loop';
      const hint = this.undoUntil ? (this.layer ? '已撤回一层' : '只剩原曲')
        : full ? '可撤回一层再叠奏' : messages[this.phase];
      if ($('hint').textContent !== hint) $('hint').textContent = hint;
      document.body.dataset.phase = this.phase;
      document.body.dataset.mode = this.mode;
      for (const item of document.querySelectorAll('.mode')) {
        item.setAttribute('aria-pressed',String(item.dataset.mode === this.mode));
      }
      const show = !free && (this.recording ? loop || this.draft.length >= 3 : this.track.length > 0);
      this.score.hidden = !show;
      $('status').hidden = show;
      $('listen').hidden = !show || this.recording;
      $('listen').querySelector('span').textContent = this.playing ? '暂停' : this.phase === 'paused' ? '继续' : '再听';
      $('undo').hidden = !show || this.recording || !this.layer;
      $('undo').setAttribute('aria-label','撤回最近一圈的叠奏');
      this.input.band?.caption();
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
      this.clearShort();
      this.draft.push(event);
      this.last = now + delay;
      // A long stroke is still a performance, never an instruction to
      // interrupt it. Keep a moving eight-second window with room for layers.
      while (this.draft.length > 1 && (this.draft.length > MAX/2 ||
             event.t - this.draft[0].t > LIMIT)) this.draft.shift();
      const lead = this.draft[0].t;
      if (lead > 0) {
        this.started += lead;
        for (const n of this.draft) n.t -= lead;
      }
      this.update();
    }
    discardStroke(sequence) {
      if (!this.recording) return;
      this.clearShort();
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
    lowerArc() {
      if (!this.hop) return;
      this.visual.bed.endArc(this.hop);
      this.hop = null;
    }
    clearShort() {
      this.lowerArc();
      this.reply = null;
      this.visual.falling([]);
    }
    // A tap stands alone. Two nearby taps share one drop, at the player's
    // interval, unless the first has already had an answer. Start no new
    // transport: a third finger note can continue the score at any time.
    answerShort(now) {
      const last = this.draft.at(-1);
      const due = this.last + 1460;
      if (!last || last.answered || due-now > LEAD) return;
      if (!this.reply) {
        const first = this.draft[0], gap = last.t-first.t;
        // A held note may contain an automatic beat. Keep its single
        // original aftertone instead of adding a second beat on lift.
        this.reply = !first.answered && first!==last && last.kind!=='rain' && gap<=REST
          ? [{note:first,at:due},{note:last,at:due+Math.max(0,gap)}]
          : [{note:last,at:due}];
      }
      const [lead,tail] = this.reply, drops = [];
      const interval = tail && tail.at-lead.at;
      // Don't whip a droplet across the whole screen for a fast chord.
      const travel = interval >= 220 && !this.visual.reduced.matches;
      for (const {note,at} of this.reply) {
        if (note.answered) continue;
        const remaining = at-now;
        if (remaining > 0) {
          if (travel && note===last) {
            if (now>=due) {
              const bed = this.visual.bed;
              this.hop ||= bed.beginArc(lead.note.id,lead.note,last.id,last);
              bed.fly(this.hop,1-remaining/interval);
            }
          } else if (remaining<=LEAD) drops.push({note,remaining});
          continue;
        }
        note.answered = true;
        if (remaining < -140) continue;
        const g = {...note,echo:true,afterglow:true,pan:this.input.gesture(note.id,note.kind).pan};
        if (this.clock) this.audio.play(note.id,0,g);
        this.visual.hit(note.id,g);
        this.pond.ring(note.id,g);
      }
      if (!travel) this.lowerArc();
      if (last.answered) this.clearShort();
      else this.visual.falling(drops);
    }
    finish() {
      this.clearShort();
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
      this.clearShort();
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
      this.clearShort();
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
        const busy = this.visual.rain.size || this.input.pointers.size;
        if (busy && this.reply) this.clearShort();
        if (!busy && enough && now - this.last >= REST) this.finish();
        else if (!busy && !enough && now - this.last > 4800) this.cancel();
        else if (!busy && !enough) this.answerShort(now);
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
      // Zoom in on a short run, while reserving the right edge for the
      // rest of the bar. Both voices share the same map and audio times.
      const notes=this.recording ? this.draft : this.track;
      const span=Math.max(185,notes.at(-1)?.t || 0);
      const split=notes.length>1 && span<duration*.62;
      const x = t => {
        const fraction=!split ? t/duration : t<=span
          ? .62*t/span : .62+.38*(t-span)/(duration-span);
        return 10+(w-20)*Math.min(1,fraction);
      };
      const active = this.playing || this.recording || this.phase==='paused';
      const duet = this.phase==='loop' || (this.playing && this.companion.length>0);
      c.clearRect(0,0,w,h);
      // Read the two voices like a duet. The live top line stays separate
      // from the remembered phrase, even when both strike the same note.
      function lane(top, events, color) {
        const center = h*.5 + (duet ? (top ? -9 : 9) : 0);
        const y = id => center+(3.5-id)*1.55;
        if (!events.length) return;
        c.beginPath();
        for(const e of events) c.lineTo(x(e.t),y(e.id));
        c.lineWidth=1.1; c.strokeStyle=color+'68'; c.stroke();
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
    }
    destroy() {
      window.removeEventListener('resize',this.reproject);
      this.lowerArc();
      this.resize.disconnect();
    }
  }
  window.RainPiano.Phrase=Phrase;
})();
