(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const canvas = $('pond');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    $('mode-hint').textContent = '浏览器暂时无法绘制池塘，请用新版 Safari、Chrome 或 Edge 打开。';
    return;
  }
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const state = {
    mode: 'water', rain: true, sound: false, paused: false,
    quiet: motionQuery.matches, time: 0, active: false,
    flowers: [], lights: [], ripples: [], sparks: [], target: null,
    keyboard: { x: .52, y: .55, visible: false },
  };
  let width = 0, height = 0, dpr = 1, pond;
  let base, lastFrame = 0, rainTimer = 0, lastTouch = 0, pointerDown = false, pointerId = null;
  let toastTimer, undoTimer, clearBackup = null;
  let randomSeed = 4286;
  const seeded = () => {
    randomSeed = (randomSeed * 1664525 + 1013904223) >>> 0;
    return randomSeed / 4294967296;
  };
  const fish = Array.from({ length: 6 }, (_, i) => ({
    x: .42 + Math.random() * .48, y: .29 + Math.random() * .4,
    angle: Math.random() * TAU, size: [23, 18, 25, 16, 21, 15][i],
    color: ['#dfb78a', '#edd8b6', '#cf9176', '#e2cda5', '#e3b58e', '#b3c5ac'][i],
    phase: Math.random() * TAU, speed: rand(.011, .019), turn: 0,
  }));
  const leaves = [
    [.77, .31, 33, -.5], [.825, .365, 24, .7], [.72, .35, 17, 1.2],
    [.39, .69, 31, .4], [.32, .65, 19, -.8], [.43, .73, 16, .8],
    [.85, .65, 24, -1.1],
  ];
  const reeds = Array.from({ length: 54 }, (_, i) => ({
    theta: i < 26 ? rand(-1.3, -.1) : rand(.6, 1.5),
    distance: rand(1.03, 1.12), length: rand(16, 65), bend: rand(-25, 25),
    shade: ['#7c9470', '#8b9c78', '#68836a', '#a6b18a'][i % 4],
  }));

  function point(nx, ny) {
    return { x: pond.x + (nx - .5) * pond.rx * 2, y: pond.y + (ny - .5) * pond.ry * 2 };
  }
  function normal(x, y) {
    return { x: .5 + (x - pond.x) / (2 * pond.rx), y: .5 + (y - pond.y) / (2 * pond.ry) };
  }
  function inPond(x, y, margin = .93) {
    return ((x - pond.x) / pond.rx) ** 2 + ((y - pond.y) / pond.ry) ** 2 < margin ** 2;
  }
  function pondPath(c, scale = 1) {
    c.beginPath();
    c.ellipse(pond.x, pond.y, pond.rx * scale, pond.ry * scale, -.065, 0, TAU);
  }
  function ellipse(c, x, y, rx, ry, fill, angle = 0) {
    c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), angle, 0, TAU);
    c.fillStyle = fill; c.fill();
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width; height = rect.height; dpr = Math.min(devicePixelRatio || 1, 1.8);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pond = width <= 700
      ? { x: width * .57, y: height * .565, rx: width * .59, ry: Math.min(height * .265, width * .53) }
      : { x: width * .61, y: height * .51, rx: width * .355, ry: height * .325 };
    buildLandscape();
    draw();
  }
  function buildLandscape() {
    base = document.createElement('canvas');
    base.width = canvas.width; base.height = canvas.height;
    const c = base.getContext('2d');
    c.scale(dpr, dpr);
    randomSeed = 4286;
    const bg = c.createLinearGradient(0, 0, width * .7, height);
    bg.addColorStop(0, '#e3e9dc'); bg.addColorStop(.55, '#d9e4d6'); bg.addColorStop(1, '#cddcc8');
    c.fillStyle = bg; c.fillRect(0, 0, width, height);
    // Soft banks, like translucent washes on paper.
    for (let i = 7; i >= 1; i--) {
      pondPath(c, 1 + i * .012);
      c.fillStyle = `rgba(103,135,106,${.017 + (7 - i) * .003})`; c.fill();
    }
    pondPath(c, 1.015); c.fillStyle = '#b2c5ad'; c.fill();
    pondPath(c);
    const water = c.createLinearGradient(pond.x - pond.rx, pond.y - pond.ry, pond.x + pond.rx * .6, pond.y + pond.ry);
    water.addColorStop(0, '#9fbcb0'); water.addColorStop(.3, '#8aafa5');
    water.addColorStop(.7, '#719a95'); water.addColorStop(1, '#8caea0');
    c.fillStyle = water; c.fill();
    c.save(); pondPath(c); c.clip();
    const reflection = c.createRadialGradient(pond.x - pond.rx * .17, pond.y - pond.ry * .15, 0, pond.x, pond.y, pond.rx);
    reflection.addColorStop(0, '#e9eed84d'); reflection.addColorStop(.7, '#b5d6bd00');
    c.fillStyle = reflection; c.fillRect(0, 0, width, height);
    for (let i = 0; i < 55; i++) {
      const p = point(seeded(), seeded());
      ellipse(c, p.x, p.y, 1 + seeded() * 12, 1 + seeded() * 5, '#4c766c0a', seeded());
    }
    // A few fine reflections, kept sparse to leave room for touch.
    c.lineWidth = .6;
    for (let i = 0; i < 65; i++) {
      const p = point(seeded(), seeded());
      c.beginPath(); c.moveTo(p.x, p.y);
      c.bezierCurveTo(p.x + 15, p.y - 2, p.x + 27, p.y + 2, p.x + 35 + seeded() * 50, p.y);
      c.strokeStyle = '#e5edce14'; c.stroke();
    }
    c.restore();
    // A garden edge with imperfect, hand-painted stones.
    const stoneAngles = [-1.1, -.9, -.72, -.51, .43, .55, .72, 1.06, 1.17, 1.35, 2.3, 2.43];
    stoneAngles.forEach((a, i) => {
      const x = pond.x + Math.cos(a) * pond.rx * 1.015;
      const y = pond.y + Math.sin(a) * pond.ry * 1.025;
      const s = 9 + seeded() * 16;
      ellipse(c, x + 1, y + 5, s * 1.2, s * .56, '#33534412', -.2);
      const g = c.createLinearGradient(x, y - s, x + s, y + s);
      g.addColorStop(0, ['#d7d9bf', '#c8cdb5', '#e0ddc6'][i % 3]); g.addColorStop(1, '#a8b39b');
      ellipse(c, x, y, s, s * .61, g, seeded() * .6 - .3);
      c.beginPath(); c.ellipse(x - 2, y - 2, s * .72, s * .3, -.2, Math.PI, Math.PI * 1.7);
      c.strokeStyle = '#f0f0d944'; c.lineWidth = 1; c.stroke();
    });
    reeds.forEach((r) => {
      const x = pond.x + Math.cos(r.theta) * pond.rx * r.distance;
      const y = pond.y + Math.sin(r.theta) * pond.ry * r.distance;
      c.beginPath(); c.moveTo(x, y);
      c.quadraticCurveTo(x + r.bend * .3, y - r.length * .8, x + r.bend, y - r.length);
      c.quadraticCurveTo(x + r.bend * .25 + 4, y - r.length * .5, x + 2, y);
      c.fillStyle = r.shade; c.globalAlpha = .54; c.fill(); c.globalAlpha = 1;
    });
    // Fine deterministic grain, generated once rather than every frame.
    for (let i = 0; i < width * height / 105; i++) {
      c.fillStyle = i % 2 ? '#ffffff0d' : '#48644908';
      c.fillRect(seeded() * width, seeded() * height, 1, 1);
    }
    // A foreground branch frames the water without covering the interaction area.
    c.save(); c.globalAlpha = .58;
    const bx = width * .96, by = -12;
    c.beginPath(); c.moveTo(bx, by);
    c.bezierCurveTo(width * .92, height * .08, width * .87, height * .11, width * .82, height * .17);
    c.strokeStyle = '#6e876a'; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < 14; i++) {
      const t = i / 14, x = bx - t * width * .14, y = by + t * height * .18;
      ellipse(c, x + (i % 2 ? 9 : -8), y, 15 + seeded() * 9, 4 + seeded() * 3, '#789171', i % 2 ? -.7 : .6);
    }
    c.restore();
  }

  function drawLeaf(nx, ny, size, angle, t) {
    const p = point(nx, ny), s = size * (width <= 700 ? .72 : 1);
    ctx.save(); ctx.translate(p.x, p.y + Math.sin(t * .5 + nx * 8) * 1.2); ctx.rotate(angle);
    ellipse(ctx, 2, 5, s * 1.03, s * .63, '#234d4220');
    ctx.scale(1, .65);
    const g = ctx.createRadialGradient(-s * .3, -s * .4, 0, 0, 0, s);
    g.addColorStop(0, '#aebf80'); g.addColorStop(1, '#6d9470');
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, s, .23, TAU - .12); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
    for (let a = .6; a < 6.1; a += .6) {
      ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(Math.cos(a) * s * .85, Math.sin(a) * s * .85);
      ctx.strokeStyle = '#d5dda229'; ctx.lineWidth = .6; ctx.stroke();
    }
    ellipse(ctx, -s * .23, -s * .2, 2.7, 2.2, '#e1efd48c');
    ctx.restore();
  }
  function drawFlower(x, y, s, angle, opacity = 1) {
    ctx.save(); ctx.globalAlpha = opacity; ctx.translate(x, y); ctx.rotate(angle); ctx.scale(1, .75);
    ellipse(ctx, 2, 6, s * 1.1, s * .8, '#244e4526');
    for (let j = 0; j < 2; j++) {
      const n = j ? 6 : 7, petalSize = s * (j ? .73 : 1);
      for (let i = 0; i < n; i++) {
        ctx.save(); ctx.rotate(i / n * TAU + j * .38);
        const g = ctx.createLinearGradient(0, -petalSize, 0, 3);
        g.addColorStop(0, j ? '#f4e1cc' : '#f0d2be'); g.addColorStop(1, '#d99c8e');
        ctx.beginPath(); ctx.moveTo(0, 4);
        ctx.bezierCurveTo(-petalSize * .6, 1, -petalSize * .48, -petalSize * .8, 0, -petalSize);
        ctx.bezierCurveTo(petalSize * .48, -petalSize * .8, petalSize * .6, 1, 0, 4);
        ctx.fillStyle = g; ctx.fill(); ctx.restore();
      }
    }
    ellipse(ctx, 0, 0, s * .19, s * .19, '#ddba6d');
    for (let i = 0; i < 5; i++) ellipse(ctx, Math.cos(i * 1.26) * s * .13, Math.sin(i * 1.26) * s * .13, 1, 1, '#fff0b7');
    ctx.restore();
  }
  function drawFish(f, t) {
    const p = point(f.x, f.y), s = f.size * (width <= 700 ? .8 : 1);
    const tail = Math.sin(t * 2.5 + f.phase) * .25;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(f.angle);
    ctx.globalAlpha = .64;
    ellipse(ctx, -2, 6, s * .78, s * .31, '#254e461b');
    ctx.save(); ctx.translate(-s * .7, 0); ctx.rotate(tail);
    ctx.beginPath(); ctx.moveTo(5, 0); ctx.quadraticCurveTo(-s * .6, -s * .5, -s * .65, -s * .24);
    ctx.quadraticCurveTo(-s * .4, 0, -s * .65, s * .24); ctx.quadraticCurveTo(-s * .6, s * .5, 5, 0);
    ctx.fillStyle = f.color; ctx.fill(); ctx.restore();
    ctx.save(); ctx.globalAlpha *= .65;
    ellipse(ctx, -s * .08, -s * .3, s * .3, s * .13, f.color, -.6 + tail * .3);
    ellipse(ctx, -s * .08, s * .3, s * .3, s * .13, f.color, .6 - tail * .3);
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(s * .8, 0);
    ctx.bezierCurveTo(s * .52, -s * .44, -s * .45, -s * .34, -s * .79, 0);
    ctx.bezierCurveTo(-s * .45, s * .34, s * .52, s * .44, s * .8, 0);
    ctx.fillStyle = f.color; ctx.fill();
    ellipse(ctx, s * .22, -.06 * s, s * .22, s * .19, '#fff1d076', -.3);
    ellipse(ctx, -s * .25, 0, s * .18, s * .2, '#c87a5f5c', -.3);
    ellipse(ctx, s * .53, -s * .13, 1.1, 1.1, '#35574d');
    ellipse(ctx, s * .53, s * .13, 1.1, 1.1, '#35574d');
    ctx.restore();
  }
  function drawLight(o, t) {
    const p = point(o.x, o.y), s = o.size, life = Math.min(o.age / 1.5, 1) * o.opacity;
    ctx.save(); ctx.globalAlpha = life; ctx.translate(p.x, p.y + Math.sin(t + o.phase) * 1.1);
    const glow = ctx.createRadialGradient(0, -4, 1, 0, -4, s * 3.8);
    glow.addColorStop(0, '#f9d79855'); glow.addColorStop(.4, '#f9d79822'); glow.addColorStop(1, '#f9d79800');
    ellipse(ctx, 0, -4, s * 3.8, s * 3, glow);
    ellipse(ctx, 0, 9, s * .85, 4, '#edcf9a30');
    ctx.rotate(Math.sin(t * .3 + o.phase) * .08);
    ctx.beginPath(); ctx.moveTo(-s, -2); ctx.lineTo(s, -2); ctx.lineTo(s * .62, s * .55); ctx.lineTo(-s * .62, s * .55); ctx.closePath();
    ctx.fillStyle = '#c09e6d'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s, -2); ctx.lineTo(0, -s * .48); ctx.lineTo(s, -2); ctx.lineTo(0, s * .23); ctx.closePath();
    ctx.fillStyle = '#e8d5a8'; ctx.fill();
    ellipse(ctx, 0, -2, s * .25, s * .2, '#f6edc9');
    ctx.beginPath(); ctx.moveTo(0, -s);
    ctx.bezierCurveTo(-s * .33, -s * .45, -s * .22, -3, 0, -3);
    ctx.bezierCurveTo(s * .27, -3, s * .2, -s * .6, 0, -s);
    ctx.fillStyle = '#fff1bf'; ctx.fill();
    ctx.restore();
  }
  function draw() {
    if (!base) return;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(base, 0, 0, width, height);
    const t = state.time;
    ctx.save(); pondPath(ctx); ctx.clip();
    fish.forEach(f => drawFish(f, t));
    state.ripples.forEach(r => {
      const p = point(r.x, r.y);
      const progress = r.age / r.duration;
      const size = r.size * (1 - (1 - progress) ** 2);
      for (let i = 0; i < (r.rain ? 1 : 3); i++) {
        const radius = Math.max(.1, size - i * 12);
        if (radius <= 1) continue;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, radius, radius * .47, -.06, 0, TAU);
        ctx.strokeStyle = `rgba(236,246,220,${(1 - progress) * (r.rain ? .23 : .53) * (1 - i * .22)})`;
        ctx.lineWidth = r.rain ? .7 : .95; ctx.stroke();
        if (!r.rain) {
          ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, radius + 1, radius * .47 + 1, -.06, 0, TAU);
          ctx.strokeStyle = `rgba(49,96,82,${(1 - progress) * .08})`; ctx.lineWidth = 1; ctx.stroke();
        }
      }
    });
    leaves.forEach(l => drawLeaf(...l, t));
    const flowerPos = point(.77, .305);
    drawFlower(flowerPos.x - 4, flowerPos.y - 3, width <= 700 ? 12 : 17, -.1);
    state.flowers.forEach(o => {
      const p = point(o.x, o.y);
      drawFlower(p.x, p.y, o.size * Math.min(1, .5 + o.age * .5), o.phase + Math.sin(t * .3 + o.phase) * .12, Math.min(1, o.age / .8) * o.opacity);
    });
    state.lights.forEach(o => drawLight(o, t));
    state.sparks.forEach(s => {
      const p = point(s.x, s.y);
      ellipse(ctx, p.x + Math.cos(s.phase) * s.age * 8, p.y - s.age * 15, Math.max(.2, 2 * (1 - s.age / 2)), Math.max(.2, 2 * (1 - s.age / 2)), `rgba(255,241,190,${.7 * (1 - s.age / 2)})`);
    });
    if (state.keyboard.visible) {
      const p = point(state.keyboard.x, state.keyboard.y);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 13, 7, 0, 0, TAU);
      ctx.strokeStyle = '#f4f2cf'; ctx.lineWidth = 1.5; ctx.stroke();
      ellipse(ctx, p.x, p.y, 2, 2, '#fff2c6');
    }
    ctx.restore();
    // Thin, slow rain is an atmosphere, not a screen full of particles.
    if (state.rain && !state.quiet) {
      ctx.save(); ctx.strokeStyle = '#f1f6e343'; ctx.lineWidth = .65;
      for (let i = 0; i < 43; i++) {
        const x = ((i * 163.7 + t * 9) % (width + 80)) - 40;
        const y = ((i * 97.3 + t * (55 + i % 7 * 4)) % (height + 40)) - 20;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 11); ctx.stroke();
      }
      ctx.restore();
    }
  }
  function update(dt) {
    state.time += dt * (state.quiet ? .4 : 1);
    const t = state.time;
    if (state.target) {
      state.target.life -= dt;
      if (state.target.life <= 0) state.target = null;
    }
    fish.forEach((f, i) => {
      let wanted;
      const edge = ((f.x - .5) / .44) ** 2 + ((f.y - .5) / .43) ** 2;
      if (edge > 1) wanted = Math.atan2((.5 - f.y) * pond.ry, (.5 - f.x) * pond.rx);
      else if (state.target && i < 4) {
        const dx = state.target.x - f.x, dy = state.target.y - f.y;
        wanted = Math.hypot(dx, dy) > .075
          ? Math.atan2(dy * pond.ry, dx * pond.rx)
          : f.angle + .5;
      } else wanted = f.angle + Math.sin(t * .24 + f.phase) * .35;
      const delta = Math.atan2(Math.sin(wanted - f.angle), Math.cos(wanted - f.angle));
      f.angle += clamp(delta, -.65 * dt, .65 * dt);
      const speed = f.speed * (state.quiet ? .3 : 1);
      f.x += Math.cos(f.angle) * speed * dt;
      f.y += Math.sin(f.angle) * speed * dt * pond.rx / pond.ry;
      f.x = clamp(f.x, .035, .965); f.y = clamp(f.y, .035, .965);
    });
    for (const key of ['flowers', 'lights']) {
      state[key].forEach(o => {
        o.age += dt;
        o.x += Math.sin(t * .2 + o.phase) * .0007 * dt;
        o.y += Math.cos(t * .15 + o.phase) * .00035 * dt;
        const dx = o.x - .5, dy = o.y - .5;
        if (dx * dx + dy * dy > .20) { o.x -= dx * .01 * dt; o.y -= dy * .01 * dt; }
        if (o.leaving) { o.opacity -= dt / 4; o.x += .006 * dt; }
      });
      state[key] = state[key].filter(o => o.opacity > 0);
    }
    state.ripples.forEach(r => r.age += dt);
    state.ripples = state.ripples.filter(r => r.age < r.duration);
    state.sparks.forEach(s => s.age += dt);
    state.sparks = state.sparks.filter(s => s.age < 2);
    if (state.rain) {
      rainTimer += dt;
      if (rainTimer > (state.quiet ? 1.1 : .22)) {
        rainTimer = 0;
        const x = rand(.08, .92), y = rand(.08, .92), p = point(x, y);
        if (inPond(p.x, p.y)) ripple(x, y, true);
      }
    }
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || state.paused) { lastFrame = now; return; }
    if (now - lastFrame < 1000 / (state.quiet ? 24 : 30)) return;
    const dt = Math.min((now - lastFrame) / 1000, .07);
    lastFrame = now; update(dt); draw();
  }
  function ripple(x, y, rain = false) {
    state.ripples.push({ x, y, age: 0, duration: rain ? 2.8 : 4.2, size: rain ? rand(10, 22) : rand(55, 85), rain });
    if (state.ripples.length > 75) state.ripples.shift();
  }
  function toast(message, undo = false) {
    clearTimeout(toastTimer);
    $('toast-text').textContent = message; $('undo').hidden = !undo; $('toast').hidden = false;
    toastTimer = setTimeout(() => { $('toast').hidden = true; }, undo ? 8000 : 3800);
  }
  function interact(x, y, drag = false) {
    if (state.paused || document.hidden) return;
    if (!inPond(x, y)) {
      if (!drag) toast('点一点绿色的水面就好');
      return;
    }
    if (!state.active) {
      state.active = true; $('app').classList.add('playing');
      document.querySelector('.intro').inert = true;
    }
    const p = normal(x, y), now = performance.now();
    if (drag && (state.mode !== 'water' || now - lastTouch < 105)) return;
    lastTouch = now;
    ripple(p.x, p.y);
    state.target = { x: p.x, y: p.y, life: 9 };
    if (state.mode !== 'water') {
      const list = state.mode === 'flower' ? state.flowers : state.lights;
      // Older pieces softly leave as new ones arrive; memory stays bounded.
      if (list.length >= 24) {
        const oldest = list.find(o => !o.leaving);
        if (oldest) oldest.leaving = true;
      }
      if (list.length >= 32) list.shift();
      list.push({ x: p.x, y: p.y, size: state.mode === 'flower' ? rand(11, 18) : rand(9, 12), phase: rand(0, TAU), age: 0, opacity: 1, leaving: false });
      if (state.mode === 'light') {
        for (let i = 0; i < 4; i++) state.sparks.push({ x: p.x, y: p.y, age: 0, phase: rand(0, TAU) });
        if (state.sparks.length > 80) state.sparks.splice(0, state.sparks.length - 80);
      }
    }
    if (state.sound) audio.touch(state.mode, drag);
  }
  function setMode(mode) {
    state.mode = mode;
    document.querySelectorAll('[data-mode]').forEach(button => {
      const active = button.dataset.mode === mode;
      button.classList.toggle('selected', active); button.setAttribute('aria-pressed', String(active));
    });
    $('mode-hint').textContent = {
      water: '轻点或划过水面，小鱼会慢慢游来',
      flower: '轻点水面，放一朵花，让它慢慢漂',
      light: '轻点水面，留下一小团暖光',
    }[mode];
  }
  function setPaused(paused) {
    state.paused = paused;
    $('pause-overlay').hidden = !paused;
    $('pause-toggle').setAttribute('aria-pressed', String(paused));
    $('pause-toggle').setAttribute('aria-label', paused ? '继续池塘' : '暂停池塘');
    $('pause-toggle').title = paused ? '继续池塘' : '暂停池塘';
    for (const selector of ['.topbar', '.bottom-area', '#pond', '#help-panel', '#toast']) {
      document.querySelector(selector).inert = paused;
    }
    document.querySelector('.intro').inert = paused || state.active;
    if (paused) {
      $('help-panel').hidden = true;
      $('help-toggle').setAttribute('aria-expanded', 'false');
    }
    syncAudio();
    if (paused) { pointerDown = false; $('resume').focus(); }
    else { lastFrame = performance.now(); canvas.focus({ preventScroll: true }); }
  }
  function setQuiet(quiet) {
    state.quiet = quiet;
    $('motion-toggle').setAttribute('aria-pressed', String(quiet));
    $('motion-toggle').textContent = quiet ? '轻柔动态' : '更静一点';
    $('motion-toggle').title = quiet ? '恢复轻柔的雨丝与水面动画' : '减少雨丝与水面动画';
  }
  function toggleHelp(open) {
    $('help-panel').hidden = !open;
    $('help-toggle').setAttribute('aria-expanded', String(open));
    if (open) $('help-close').focus(); else $('help-toggle').focus();
  }

  // All sound is synthesized locally. No network request, audio file or microphone.
  const audio = {
    context: null, master: null, rainGain: null, waterGain: null, lastNote: 0,
    volume: .45, ready: false,
    async init() {
      if (!this.context) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) throw new Error('Audio unsupported');
        this.context = new AudioContext();
        const c = this.context;
        this.master = c.createGain(); this.master.gain.value = 0; this.master.connect(c.destination);
        const length = c.sampleRate * 7;
        const buffer = c.createBuffer(2, length, c.sampleRate);
        for (let channel = 0; channel < 2; channel++) {
          const data = buffer.getChannelData(channel);
          let brown = 0;
          for (let i = 0; i < length; i++) {
            brown = (brown + .02 * (Math.random() * 2 - 1)) / 1.02;
            data[i] = brown * 3.5;
          }
        }
        const source = c.createBufferSource(); source.buffer = buffer; source.loop = true;
        const lowpass = c.createBiquadFilter(); lowpass.type = 'lowpass'; lowpass.frequency.value = 2600;
        this.rainGain = c.createGain(); this.rainGain.gain.value = .26;
        source.connect(lowpass); lowpass.connect(this.rainGain); this.rainGain.connect(this.master); source.start();
        const waterFilter = c.createBiquadFilter(); waterFilter.type = 'lowpass'; waterFilter.frequency.value = 280;
        this.waterGain = c.createGain(); this.waterGain.gain.value = .12;
        source.connect(waterFilter); waterFilter.connect(this.waterGain); this.waterGain.connect(this.master);
        this.ready = true;
      }
      await this.context.resume();
      if (this.context.state !== 'running') throw new Error('Audio suspended');
    },
    level(on) {
      if (!this.ready) return;
      const now = this.context.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(on ? this.volume * .8 : 0, now, .35);
    },
    setRain(on) {
      if (this.ready) this.rainGain.gain.setTargetAtTime(on ? .26 : .015, this.context.currentTime, 1.8);
    },
    touch(mode, drag) {
      if (!this.ready || this.context.state !== 'running') return;
      const c = this.context, now = c.currentTime;
      if (now - this.lastNote < (drag ? .23 : .1)) return;
      this.lastNote = now;
      const oscillator = c.createOscillator(), gain = c.createGain();
      const frequencies = [261.63, 293.66, 329.63, 392, 440, 523.25];
      const frequency = mode === 'water' ? rand(380, 670) : frequencies[Math.floor(Math.random() * frequencies.length)];
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, now);
      if (mode === 'water') oscillator.frequency.exponentialRampToValueAtTime(frequency * .48, now + .22);
      const duration = mode === 'water' ? .45 : 2.6;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(mode === 'water' ? .055 : .045, now + .025);
      gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
      oscillator.connect(gain); gain.connect(this.master);
      oscillator.start(now); oscillator.stop(now + duration + .1);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    },
  };
  function syncAudio() {
    const shouldPlay = state.sound && !state.paused && !document.hidden;
    if (shouldPlay && audio.context?.state === 'suspended') {
      audio.context.resume().then(() => {
        audio.level(state.sound && !state.paused && !document.hidden);
      }).catch(() => toast('声音暂时暂停了，点一下声音按钮可以重新开启。'));
    } else audio.level(shouldPlay);
  }
  async function toggleSound() {
    if (state.sound) {
      state.sound = false;
    } else {
      try {
        $('sound-toggle').disabled = true; $('invite-sound').disabled = true;
        await audio.init(); audio.setRain(state.rain); state.sound = true;
      } catch {
        toast('声音暂时没能开启，可以再点一次，或换个浏览器试试。');
      } finally {
        $('sound-toggle').disabled = false; $('invite-sound').disabled = false;
      }
    }
    syncAudio();
    $('sound-toggle').setAttribute('aria-pressed', String(state.sound));
    $('sound-label').textContent = state.sound ? '声音已开' : '开启声音';
    $('sound-toggle').title = state.sound ? '关闭声音' : '开启雨声与水声';
    $('invite-sound').hidden = state.sound;
    $('sound-icon').innerHTML = state.sound
      ? '<path d="m11 5-5 4H3v6h3l5 4V5Zm5 3a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>'
      : '<path d="m11 5-5 4H3v6h3l5 4V5Zm5 4 5 6m0-6-5 6" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>';
  }

  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 || pointerDown) return;
    pointerDown = true; pointerId = e.pointerId; state.keyboard.visible = false;
    canvas.setPointerCapture(e.pointerId);
    const r = canvas.getBoundingClientRect();
    interact(e.clientX - r.left, e.clientY - r.top);
  });
  canvas.addEventListener('pointermove', e => {
    if (!pointerDown || e.pointerId !== pointerId) return;
    const r = canvas.getBoundingClientRect(); interact(e.clientX - r.left, e.clientY - r.top, true);
  });
  const endPointer = () => { pointerDown = false; pointerId = null; };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('lostpointercapture', endPointer);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('keydown', e => {
    const k = state.keyboard;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter'].includes(e.key)) {
      e.preventDefault(); k.visible = true;
      if (e.key === ' ' || e.key === 'Enter') { const p = point(k.x, k.y); interact(p.x, p.y); }
      else {
        const x = k.x + (e.key === 'ArrowRight' ? .035 : e.key === 'ArrowLeft' ? -.035 : 0);
        const y = k.y + (e.key === 'ArrowDown' ? .035 : e.key === 'ArrowUp' ? -.035 : 0);
        const p = point(x, y);
        if (inPond(p.x, p.y)) { k.x = x; k.y = y; }
      }
    }
  });
  canvas.addEventListener('blur', () => { state.keyboard.visible = false; });
  document.addEventListener('keydown', e => {
    if (state.paused && e.key === 'Tab') {
      e.preventDefault(); $('resume').focus(); return;
    }
    if (e.target instanceof HTMLInputElement) return;
    if (e.key === 'Escape') {
      if (!$('help-panel').hidden) toggleHelp(false);
      else setPaused(!state.paused);
    }
    if (!state.paused && ['1', '2', '3'].includes(e.key)) setMode(['water', 'flower', 'light'][Number(e.key) - 1]);
  });
  document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  $('rain-toggle').addEventListener('click', () => {
    state.rain = !state.rain; $('rain-label').textContent = state.rain ? '细雨' : '雨停';
    $('rain-toggle').setAttribute('aria-pressed', String(state.rain)); audio.setRain(state.rain);
  });
  $('sound-toggle').addEventListener('click', toggleSound);
  $('invite-sound').addEventListener('click', toggleSound);
  $('pause-toggle').addEventListener('click', () => setPaused(!state.paused));
  $('resume').addEventListener('click', () => setPaused(false));
  $('help-toggle').addEventListener('click', () => toggleHelp($('help-panel').hidden));
  $('help-close').addEventListener('click', () => toggleHelp(false));
  $('motion-toggle').addEventListener('click', () => setQuiet(!state.quiet));
  $('volume').addEventListener('input', e => {
    audio.volume = Number(e.target.value) / 100; $('volume-value').value = `${e.target.value}%`; syncAudio();
  });
  $('clear').addEventListener('click', () => {
    const flowers = state.flowers.filter(o => !o.leaving), lights = state.lights.filter(o => !o.leaving);
    if (!flowers.length && !lights.length) { toast('水面已经很清静了'); return; }
    clearTimeout(undoTimer);
    clearBackup = { flowers: flowers.map(o => ({ ...o })), lights: lights.map(o => ({ ...o })) };
    [...flowers, ...lights].forEach(o => { o.leaving = true; });
    toast('让它们慢慢漂远', true);
    undoTimer = setTimeout(() => { clearBackup = null; }, 8000);
  });
  $('undo').addEventListener('click', () => {
    if (!clearBackup) return;
    for (const key of ['flowers', 'lights']) {
      state[key] = [...state[key].filter(o => !o.leaving), ...clearBackup[key].map(o => ({ ...o, opacity: 1, leaving: false }))].slice(-32);
    }
    clearBackup = null; clearTimeout(undoTimer); toast('它们还在');
  });
  document.addEventListener('visibilitychange', () => {
    endPointer(); syncAudio(); lastFrame = performance.now();
    if (document.hidden && audio.context?.state === 'running') audio.context.suspend().catch(() => {});
    else if (!document.hidden && state.sound && !state.paused && audio.context) {
      audio.context.resume().then(syncAudio).catch(() => {});
    }
  });
  window.addEventListener('pagehide', () => { audio.context?.suspend().catch(() => {}); });
  window.addEventListener('pageshow', () => {
    if (state.sound && !state.paused && audio.context) audio.context.resume().then(syncAudio).catch(() => {});
  });
  motionQuery.addEventListener('change', e => setQuiet(e.matches));
  window.addEventListener('resize', resize);
  setQuiet(state.quiet); resize(); requestAnimationFrame(frame);
})();
