/* 豆豆在家 · Original score and foley. Nothing runs until sound is enabled. */
(() => {
  'use strict';

  let ctx, out, room, noise, score, timer, suspendTimer;
  let enabled = false, live = false, beat = 0, next = 0, chorus = 0;
  let quiet = false, composing = false;
  const previous = new Map();
  const active = new Set();
  const fingers = new Map();
  const rand = (min, max) => min + Math.random() * (max - min);
  const pitch = n => 440 * Math.pow(2, (n - 69) / 12);
  const unit = n => Math.max(0, Math.min(1, Number(n) || 0));
  const panFor = x => (unit(x) - 0.5) * 1.1;

  function ready(name, gap, now) {
    if (now - (previous.get(name) ?? -1e6) < gap) return false;
    previous.set(name, now);
    return true;
  }

  function init() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx = new Audio({latencyHint: 'interactive'});
    out = ctx.createGain();
    out.gain.value = 0;
    out.connect(ctx.destination);

    // Short stereo reflections, damped like a furnished room.
    const rate = ctx.sampleRate;
    const impulse = ctx.createBuffer(2, Math.floor(rate * 1.95), rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let mellow = 0;
      for (let i = Math.floor(0.022 * rate); i < data.length; i++) {
        mellow = 0.72 * mellow + 0.28 * rand(-1, 1);
        data[i] = mellow * Math.exp(-3.6 * i / rate);
      }
    }
    const verb = ctx.createConvolver();
    verb.buffer = impulse;
    room = ctx.createGain();
    room.gain.value = 0.35;
    room.connect(verb);
    verb.connect(out);
    score = ctx.createGain();
    score.gain.value = quiet ? 0 : 0.84;
    score.connect(out);
    score.connect(room);

    noise = ctx.createBuffer(1, rate * 2, rate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = rand(-1, 1);
  }

  function shape(source, input, start, length, attack, peak, pan, wet, offset) {
    const env = ctx.createGain(), stop = start + length;
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(peak, start + attack);
    env.gain.exponentialRampToValueAtTime(peak * 0.002, stop);
    input.connect(env);
    let end = env;
    if (pan && ctx.createStereoPanner) {
      end = ctx.createStereoPanner();
      end.pan.value = pan;
      env.connect(end);
    }
    end.connect(composing ? score : out);
    if (wet && !composing) end.connect(room);
    active.add(source);
    source.onended = () => {
      source.disconnect();
      active.delete(source);
    };
    if (offset == null) source.start(start);
    else source.start(start, offset);
    source.stop(stop);
  }

  function tone(t, f, volume, length, attack = 0.009, pan = 0, to = f) {
    const s = ctx.createOscillator();
    s.frequency.setValueAtTime(f, t);
    if (f !== to) s.frequency.exponentialRampToValueAtTime(to, t + length * 0.66);
    shape(s, s, t, length, attack, volume, pan, true);
  }

  function hush(t, from, to, volume, length, attack, pan = 0, q = 1) {
    const s = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    s.buffer = noise;
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + length * 0.75);
    s.connect(filter);
    shape(s, filter, t, length, attack, volume, pan, false, rand(0, 2 - length));
  }

  // Rounded hammer, slightly mistuned strings and a quick, soft upper partial.
  function key(t, midi, velocity, pan) {
    const f = pitch(midi), decay = 3.8 - midi * 0.022;
    const v = velocity * rand(0.91, 1.06);
    tone(t, f, v, decay, 0.018, pan);
    tone(t, f * 1.0025, v * 0.35, decay * 0.91, 0.021, pan + 0.2);
    tone(t, f * 2.001, v * 0.27, decay * 0.62, 0.01, pan);
    tone(t, f * 3.006, v * 0.11, decay * 0.31, 0.008, pan);
    hush(t, 1000, 400, v * 0.48, 0.09, 0.007, pan);
  }

  // Six eighths per bar. The second pass answers the first in a higher register.
  const bars = [
    [43, 50, 59, 64, 0, 62], [42, 50, 57, 0, 62, 0],
    [40, 47, 55, 59, 0, 62], [36, 43, 55, 0, 52, 0],
    [45, 52, 60, 64, 0, 67], [47, 54, 62, 0, 59, 0],
    [48, 55, 64, 67, 0, 64], [38, 45, 57, 0, 54, 0],
    [43, 50, 59, 62, 0, 67], [42, 50, 57, 0, 62, 0],
    [40, 47, 55, 59, 0, 64], [47, 54, 62, 0, 59, 0],
    [48, 55, 64, 0, 67, 0], [45, 52, 60, 0, 57, 0],
    [38, 45, 55, 57, 0, 54], [43, 50, 59, 0, 0, 0]
  ];
  const melody = [
    [71, 74, 0, 0], [69, 0, 66, 0], [67, 0, 71, 69], [67, 0, 0, 0],
    [0, 72, 71, 69], [71, 0, 0, 0], [69, 67, 0, 64], [66, 0, 0, 0],
    [74, 0, 71, 0], [69, 0, 74, 0], [76, 74, 0, 71], [69, 0, 0, 0],
    [67, 0, 76, 74], [72, 71, 0, 67], [69, 0, 66, 0], [67, 0, 0, 0]
  ];
  function schedule() {
    if (!live || quiet) return;
    const now = ctx.currentTime;
    if (next < now) next = now + 0.02;
    while (next < now + 0.34) {
      const bar = Math.floor(beat / 6), i = beat % 6;
      const chord = bars[bar];
      const n = chord[i];
      // The arpeggio takes turns carrying the tune. Leave quiet spaces between phrases.
      const lead = melody[bar][[0, -1, 1, 2, -1, 3][i]];
      const m = chorus === 1 ? (i === 4 ? chord[2] + 12 : 0)
              : chorus === 2 ? (i === 2 ? chord[1] + 24 : lead)
              : chorus === 3 ? 0 : lead;
      composing = true;
      try {
        if (n && (chorus !== 3 || i % 2 === 0)) key(next, n, i === 0 ? 0.039 : 0.021, -0.22);
        if (m) key(next + rand(0.012, 0.039), m, 0.033, 0.23);
        if (beat % 24 === 0) hush(next, 600, 300, 0.021, 1.85, 0.68, -0.25);
      } finally { composing = false; }
      next += 0.437 + 0.008 * Math.sin(beat / 3);
      beat = (beat + 1) % (6 * melody.length);
      if (!beat) chorus = (chorus + 1) % 4;
    }
  }

  function sync(pageAway = false) {
    if (!ctx) return;
    const shouldPlay = enabled && !document.hidden && !pageAway;
    if (shouldPlay && ctx.state !== 'running') ctx.resume().catch(() => {});
    if (shouldPlay === live) return;
    live = shouldPlay;
    const now = ctx.currentTime;
    clearTimeout(suspendTimer);
    clearInterval(timer);
    out.gain.cancelScheduledValues(now);
    out.gain.setTargetAtTime(live ? 0.79 : 0, now, live ? 0.06 : 0.013);
    if (live) {
      next = now + 0.06;
      schedule();
      timer = setInterval(schedule, 130);
    } else {
      // Let the gain settle before stopping even notes scheduled in the future.
      fingers.clear();
      for (const s of active) s.stop(now + 0.085);
      previous.clear();
      suspendTimer = setTimeout(() => {
        if (!live) ctx.suspend().catch(() => {});
      }, 95);
    }
  }

  // Frequency at rest, texture gain, and the pitch of a soft contact.
  const textures = {
    fur:   [790, 1, 146], ear: [1230, .79, 196], paw: [510, .94, 188],
    nose:  [950, .36, 290], belly: [490, 1, 124], tail: [990, 1, 153],
    sleep: [435, .56, 112], air: [1400, .20, 0]
  };
  function brush(id, t) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const body = ctx.createBiquadFilter(), fine = ctx.createBiquadFilter();
    body.type = fine.type = 'bandpass';
    body.Q.value = .9;
    fine.Q.value = 1.2;
    const gain = ctx.createGain(), detail = ctx.createGain();
    gain.gain.value = detail.gain.value = 0;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    source.connect(body).connect(gain).connect(pan);
    source.connect(fine).connect(detail).connect(pan);
    pan.connect(out);
    active.add(source);
    source.onended = () => {
      source.disconnect();
      pan.disconnect();
      active.delete(source);
    };
    source.start(t, rand(0,1.95));
    const f = {source, body, fine, gain, detail, pan, start:t, last:-1, travel:0};
    fingers.set(id, f);
    return f;
  }

  function soften(param, amount, t) {
    // When a finger pauses, the brushing should stop even without a pointer-up.
    param.cancelScheduledValues(t);
    param.setTargetAtTime(amount, t, .016);
    param.setTargetAtTime(0, t + .052, .05);
  }
  function touch(id, kind, speed, pressure, x=.5) {
    if (!live || ctx.state !== 'running') return;
    const t = ctx.currentTime, pan = panFor(x);
    const [freq, weight, note] = textures[kind] || textures.fur;
    const v = unit(speed), p = unit(pressure);
    let f = fingers.get(id);
    if (!f) {
      if (fingers.size >= 4 || active.size > 120) return;
      f = brush(id,t);
      if (note && ready('touch', .047, t)) {
        tone(t, note*rand(1.15,1.30), .042 + p*.025, .105, .005, pan, note*.77);
        hush(t, freq*1.4, freq*.75, .145*weight, .13, .014, pan);
        if (kind === 'nose') tone(t+.025, 370, .033, .094, .005, pan, 665);
      }
    }
    if (t-f.last < .009) return;
    if (f.last >= 0) f.travel += Math.min(.08,t-f.last)*v;
    f.last=t;
    f.x=x;
    f.kind=kind;
    f.pressure=p;
    const frequency=freq*(1-.24*p+.62*v);
    // Compress the loudest strokes, so quick scrubbing stays behind the short accents.
    const volume=weight*(.18+.145*p)*Math.sqrt(v)/(1+.36*v)/Math.sqrt(fingers.size);
    // Separate the cushion of the undercoat from the finer, faster outer hairs.
    f.body.frequency.setTargetAtTime(frequency, t, .032);
    f.fine.frequency.setTargetAtTime(frequency*2.85, t, .023);
    f.source.playbackRate.setTargetAtTime(.63+.33*v, t, .04);
    if (f.pan.pan) f.pan.pan.setTargetAtTime(pan,t,.026);
    soften(f.gain.gain,volume,t);
    soften(f.detail.gain,volume*(.09+.14*v),t);
  }
  function release(id) {
    const f=fingers.get(id);
    if (!f) return;
    fingers.delete(id);
    const t=ctx.currentTime, pan=panFor(f.x);
    for (const level of [f.gain.gain, f.detail.gain]) {
      level.cancelScheduledValues(t);
      level.setTargetAtTime(0,t,.017);
    }
    f.source.stop(t+.11);
    if (f.kind==='air' || !live || active.size>96 || !ready('lift',.13,t)) return;
    if (t-f.start>.46) {
      hush(t,460,910,.09+.09*f.pressure,.23,.035,pan);
      if (t-f.start>1.35 && f.kind!=='sleep' && ready('content',2.9,t)) {
        if (f.travel>.42) key(t+.08,f.x>.5 ? 76 : 74,.033,pan*.76);
        else hush(t+.04, 610, 270, .20, .82, .16, pan, 1.7);
      }
    }
  }

  const scale = [67,69,71,74,76,79];
  function impact(kind, energy=.5, x=.5) {
    if (!live || active.size > 112) return;
    const t=ctx.currentTime+.003, pan=panFor(x), e=unit(energy);
    const gap = {bubble:.032,ball:.041, bone:.043, treat:.043, heart:.38, firework:.13, spark:.105, snore:3}[kind];
    if (!gap || !ready('hit-'+kind,gap,t)) return;
    const v=.23+.77*Math.sqrt(e);
    const n=scale[Math.round(unit(x)*(scale.length-1))];
    if(kind==='bubble'){
      const hz=pitch(67+[0,2,4,7,9,12][Math.min(5,Math.floor(e*6))]);
      tone(t,hz*.46,.078,.105,.003,pan,hz*1.82);
      tone(t+.033,hz,.03,.45,.005,pan);
      hush(t,2300,620,.075,.068,.002,pan);
    }else if(kind==='ball') {
      const body=rand(132,148)+32*e;
      tone(t,body*1.45,.112*v,.17,.004,pan,body*.68);
      tone(t+.013,body*2,.039*v,.15,.009,pan,body*(2+.66*e));
      hush(t,1180,490,.19*v,.095,.004,pan);
    } else if(kind==='bone'||kind==='treat') {
      const hard = kind==='bone';
      tone(t,hard?460:302,.062*v,.081,.003,pan,hard?275:142);
      hush(t,hard?1670:920,640,.245*v,.095,.004,pan);
      hush(t+rand(.016,.037),1170,610,.12*v,.072,.003,pan);
    } else if(kind==='firework') {
      // Distant, muffled through the window. Sparkle instead of a startling bang.
      tone(t,133,.091*v,.64,.016,pan,69);
      hush(t,510,135,.39*v,1.08,.042,pan,.82);
      key(t+.06,n,.038*v,pan);
      for(let i=0;i<3;i++) {
        const start=t+.14+.105*i+rand(0,.07);
        tone(start,pitch(n+[7,12,16][i]),.018*v,.62,.015,pan+rand(-.16,.16));
        hush(start,2150,900,.056*v,.108,.012,pan);
      }
    } else if(kind==='spark') {
      tone(t,pitch(n+12),.029*v,.55,.008,pan);
      hush(t,1710,2400,.045*v,.115,.013,pan);
    } else if(kind==='heart') {
      for(const dt of [0,.18]) tone(t+dt,148,.075*v,.23,.016,pan,86);
      tone(t+.21,pitch(n),.029*v,.86,.033,pan);
    } else if(kind==='snore') {
      hush(t,310,555,.225*v,1.34,.40,pan,1.5);
      tone(t+.17,119,.028*v,.83,.15,pan,104);
      hush(t+1.14,630,250,.25*v,1.68,.34,pan,1.45);
    }
  }

  const cues = {
    pet(t) {
      hush(t, 1550, 580, 0.21, 0.34, 0.08, -0.16, 0.65);
      hush(t + 0.22, 900, 1550, 0.15, 0.31, 0.09, 0.19, 0.8);
      const n = [67,71,74][Math.floor(rand(0,3))];
      tone(t + 0.03, pitch(n), 0.037, 0.73, 0.026);
      tone(t + 0.19, pitch(n===67 ? 74 : 79), 0.027, 0.82, 0.018);
    },
    sniff(t) {
      for (const dt of [0, 0.19]) {
        hush(t + dt, 390, 930, 0.47, 0.19, 0.075, 0, 1.65);
        hush(t + dt, 1200, 2600, 0.13, 0.16, 0.083, 0, 1.5);
      }
    },
    treat(t) {
      for (const dt of [0, 0.22, 0.39]) {
        tone(t + dt, 195, 0.067, 0.085, 0.005, 0, 103);
        for (let i = 0; i < 5; i++) {
          const f = rand(780, 3600);
          hush(t + 0.017 * i, f, f * 0.46, rand(0.14, 0.32), rand(0.033, 0.085), 0.003);
        }
      }
      key(t + 0.54, 79, 0.046, -0.12);
      key(t + 0.65, 83, 0.038, 0.12);
    },
    lap(t) {
      hush(t, 1080, 280, 0.26, 0.7, 0.16, -0.12, 0.65);
      tone(t + 0.13, 178, 0.11, 0.22, 0.018, 0, 94);
      key(t + 0.24, 64, 0.07, -0.15);
      key(t + 0.35, 67, 0.075, 0.15);
    },
    sleep(t) {
      hush(t, 645, 230, 0.32, 1.6, 0.37, 0, 1.5);
      [74, 71, 67].forEach((n, i) => key(t + 0.32 * i, n, 0.052, 0.25 - 0.2 * i));
    },
    call(t) {
      tone(t, 587, 0.082, 0.32, 0.06, 0, 760);
      tone(t + 0.21, 805, 0.071, 0.51, 0.068, 0, 708);
      hush(t, 1200, 900, 0.072, 0.6, 0.115);
    },
    photo(t) {
      for (const dt of [0, 0.105]) {
        hush(t + dt, 3200, 1350, 0.26, 0.109, 0.005);
        tone(t + dt, dt ? 440 : 685, 0.096, 0.076, 0.002, 0, 147);
      }
      hush(t + 0.02, 880, 1830, 0.16, 0.17, 0.053);
    },
    reward(t) {
      [67, 71, 74, 79, 83].forEach((n, i) => {
        const start = t + i * 0.108;
        key(start, n, 0.069, -0.28 + i * 0.14);
        tone(start, pitch(n) * 2.01, 0.016, 1.54, 0.009);
      });
    },
    click(t) {
      tone(t, 730, 0.086, 0.1, 0.004, 0, 477);
      tone(t, 343, 0.077, 0.114, 0.004, 0, 202);
    }
  };

  document.addEventListener('visibilitychange', () => sync());
  window.addEventListener('pagehide', () => sync(true));
  window.addEventListener('pageshow', () => sync());
  // A stored preference can enable audio before the first permitted gesture.
  function unlock() {
    if (enabled && ctx?.state !== 'running') sync();
  }
  document.addEventListener('pointerdown', unlock, true);
  document.addEventListener('keydown', unlock, true);

  window.dogSound = {
    foleyBus: () => out,
    touch, release, impact,
    quiet(off) {
      quiet = !!off;
      if (!ctx) return;
      score.gain.setTargetAtTime(quiet ? 0 : .84, ctx.currentTime, .06);
      if (!quiet && live) schedule();
    },
    enable(on) {
      enabled = !!on;
      if (enabled && !ctx) {
        try { init(); } catch { ctx = null; }
      }
      sync();
    },
    play(name) {
      if (!live || active.size > 112 || !Object.prototype.hasOwnProperty.call(cues, name)) return;
      if (ctx.state !== 'running') sync();
      const t = ctx.currentTime + 0.012;
      const minGap = name === 'pet' ? 0.34 : name === 'click' ? 0.055 : 0.21;
      if (!ready(name,minGap,t)) return;
      cues[name](t);
    }
  };
})();
