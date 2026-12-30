(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const shots = JSON.parse($('#scenes').textContent);
  const area = $('.screen'), film = $('#film'), play = $('#transport'), sound = $('#sound');
  const list = $('nav'), seek = $('#time'), msg = $('#message');
  const speed = $('#slow'), steps = $('.steps'), backFrame = $('#rewind'), nextFrame = $('#advance');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let at = 0, request = 0, startX, startY, wait, seekTo = null;
  const pad = n => String(n).padStart(2, '0');
  const tabs = shots.map((shot, i) => {
    const item = document.createElement('button');
    const cover = new Image();
    cover.src = shot.thumb;
    cover.alt = '';
    item.append(cover, document.createTextNode(shot.name.replace('指尖彩砂 · ', '彩砂 · ')));
    item.setAttribute('aria-label', '看' + shot.name + '实玩');
    item.onclick = () => {
      if (i !== at) select(i, true);
      else { seekTo = null; if (film.readyState) film.currentTime = 0; start(); }
    };
    list.append(item);
    return item;
  });
  const lens = $('#lens');
  let close = false, pan = null, ignoreClick = false;
  let x = 0, y = 0;
  function frame(dx, dy) {
    const scale = close ? shots[at].focus[2] : 1;
    const bound = (scale - 1) / 2;
    x = Math.max(-bound, Math.min(bound, dx));
    y = Math.max(-bound, Math.min(bound, dy));
    film.style.transform = close ? `translate(${100*x}%, ${100*y}%) scale(${scale})` : '';
  }
  function magnify(enabled) {
    close = enabled;
    pan = null;
    ignoreClick = false;
    area.classList.remove('dragging');
    area.classList.toggle('close', close);
    lens.setAttribute('aria-pressed', String(close));
    lens.querySelector('span').textContent = close ? '还原' : '近看';
    lens.title = close ? '还原画面' : '放大画面，可拖动查看';
    const [cx,cy,k] = shots[at].focus;
    frame((.5-cx)*k, (.5-cy)*k);
    trace.hidden = close;
    follow();
  }
  lens.onclick = () => magnify(!close);
  play.onpointerdown = e => {
    ignoreClick = false;
    if (!close || !e.isPrimary || e.button !== 0) return;
    play.setPointerCapture(e.pointerId);
    pan = {id:e.pointerId, startX:e.clientX, startY:e.clientY, x, y, w:area.clientWidth, h:area.clientHeight};
  };
  play.onpointermove = e => {
    if (!pan || pan.id !== e.pointerId) return;
    const dx = e.clientX-pan.startX, dy = e.clientY-pan.startY;
    if (!ignoreClick && Math.hypot(dx,dy) < 6) return;
    ignoreClick = true;
    area.classList.add('dragging');
    frame(pan.x + dx/pan.w, pan.y + dy/pan.h);
  };
  play.onlostpointercapture = play.onpointercancel = play.onpointerup = e => {
    if (pan && e.pointerId === pan.id) {
      pan = null;
      area.classList.remove('dragging');
    }
  };
  // A drag can generate a synthetic click on release. Keyboard clicks have detail 0.
  play.addEventListener('click',e => {
    if (ignoreClick && e.detail) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    ignoreClick = false;
  },true);
  let half = false;
  function applySpeed() {
    film.defaultPlaybackRate = film.playbackRate = half ? .5 : 1;
    speed.setAttribute('aria-pressed',String(half));
    speed.querySelector('span').textContent = half ? '0.5×' : '慢放';
    speed.title = half ? '恢复原速' : '半速播放';
  }
  speed.onclick = () => {
    half = !half;
    applySpeed();
    if (film.ended) start();
  };
  // Keep consecutive key presses relative to the requested frame while a seek decodes.
  let stepIndex = null;
  function frameIndex(time) {
    const {fps, frames} = shots[at];
    return Math.min(frames - 1, Math.max(0, Math.floor(time * fps)));
  }
  function syncFrameButtons(time) {
    const index = stepIndex ?? frameIndex(time);
    backFrame.disabled = index === 0;
    nextFrame.disabled = index === shots[at].frames - 1;
  }
  function showSteps() {
    steps.hidden = !film.paused || !film.videoWidth || !!film.error || !Number.isFinite(film.duration);
    if (!steps.hidden) syncFrameButtons(film.currentTime);
  }
  function step(by) {
    if (steps.hidden || !film.paused) return;
    const {fps, frames} = shots[at];
    const index = (stepIndex ?? frameIndex(film.currentTime)) + by;
    if (index < 0 || index >= frames) return;
    // Seek inside the frame so decoder timestamp rounding cannot land on its neighbour.
    stepIndex = index;
    const target = (index + .5) / fps;
    seekTo = null;
    film.currentTime = target;
    progress(target / film.duration);
    syncFrameButtons(target);
  }
  backFrame.onclick = () => step(-1);
  nextFrame.onclick = () => step(1);
  film.addEventListener('seeked', () => { if (film.paused) mark(false); });
  film.addEventListener('loadeddata',showSteps);
  film.addEventListener('playing',showSteps);
  function mark(playing) {
    area.classList.toggle('playing', playing);
    area.classList.toggle('ended', !playing && film.ended);
    play.setAttribute('aria-label', playing ? '暂停' : film.ended ? '重播' : '播放');
    if (playing) steps.hidden = true;
    else {
      clearTimeout(wait);
      // WebKit can pause before its first periodic timeupdate.
      if (Number.isFinite(film.duration) && film.duration > 0 && seekTo === null) {
        progress(film.currentTime / film.duration);
      }
      showSteps();
    }
  }
  function stop() {
    request++;
    film.pause();
    mark(false);
    if (!film.error) msg.textContent = '';
  }
  function fail() {
    stop();
    msg.textContent = '片段暂时没加载好，点播放重试，或直接去玩';
  }
  function start() {
    stepIndex = null;
    if (document.hidden) return;
    if (film.error || !film.getAttribute('src')) film.src = shots[at].movie;
    const token = ++request;
    msg.textContent = '';
    clearTimeout(wait);
    wait = setTimeout(() => {
      if (token === request) msg.textContent = '正在加载实玩片段…';
    }, 1500);
    mark(true);
    film.play().then(() => {
      if (token !== request || film.paused) return;
      clearTimeout(wait);
      msg.textContent = '';
    }).catch(e => {
      if (token !== request) return;
      if (e.name === 'NotAllowedError') stop();
      else fail();
    });
  }
  function select(index, user, showAlbum = false, variation = null) {
    stepIndex = null;
    stop();
    at = (index + shots.length) % shots.length;
    if (close) magnify(false);
    const item = shots[at];
    const invited = variation !== null && item.guides?.[variation];
    try { history.replaceState(history.state, '', '#' + item.id + (invited ? '/' + variation : '')) } catch {}
    document.title = item.name + ' · 随手玩一会儿 10.0';
    document.documentElement.style.setProperty('--wash', item.color);
    $('#title').textContent = item.name + (invited ? (showAlbum ? ' · 我的瞬间' : ' · 朋友的玩法') : '');
    $('#headline').textContent = invited ? item.variants[variation] : item.headline;
    $('#gesture').textContent = invited ? item.guides[variation] : item.tip;
    $('#enter').href = item.url;
    $('#compare').href = 'compare/#' + item.id;
    $('#compare').setAttribute('aria-label',item.name + '，查看 3.2 和 4.0 实玩画面对照');
    $('#enter').setAttribute('aria-label', '去玩' + item.name);
    $('#page').textContent = pad(at+1) + ' / ' + shots.length;
    tabs.forEach((t,j) => j===at ? t.setAttribute('aria-current','true') : t.removeAttribute('aria-current'));
    const tab = tabs[at];
    list.scrollLeft = tab.offsetLeft - (list.clientWidth - tab.offsetWidth)/2;
    if (list.contains(document.activeElement)) tab.focus({preventScroll:true});
    seekTo = null;
    progress(0);
    point.hidden = true;
    film.poster = item.poster;
    film.src = item.movie;
    applySpeed();
    film.setAttribute('aria-label', item.name + '手机实玩画面');
    mark(false);
    msg.textContent = '';
    steps.hidden = true;
    const back = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
    if (showAlbum) { document.body.dataset.album = 'open'; return; }
    if (user || (!back && !reduce.matches && !navigator.connection?.saveData)) start();
  }
  function fromURL() {
    const [id,which,action] = location.hash.slice(1).split('/');
    const i = shots.findIndex(item => item.id === id);
    const variant = i >= 0 && /^[012]$/.test(which) ? Number(which) : null;
    const card = action === 'card' && variant !== null &&
      window.arcadeMoments.moments(id).some(row => row.variant === variant);
    const showAlbum = location.hash === '#mine' || card;
    select(i < 0 ? 0 : i, false, showAlbum, variant);
    if (card) document.body.dataset.album = 'card';
    if (showAlbum) window.dispatchEvent(new Event('arcade:album'));
  }
  function progress(fraction) {
    seek.value = Math.round(1000*fraction);
    seek.parentElement.style.setProperty('--pos', 100*fraction+'%');
    seek.setAttribute('aria-valuetext', Math.round(100*fraction)+'%');
  }
  seek.oninput = () => {
    stepIndex = null;
    const t = seek.value / 1000;
    progress(t);
    if (Number.isFinite(film.duration) && film.readyState > 0) {
      seekTo = null;
      film.currentTime = t * film.duration;
      if (film.paused) syncFrameButtons(t * film.duration);
    } else seekTo = t;
  };
  film.oncanplay = () => {
    if (seekTo === null) return;
    film.currentTime = seekTo * film.duration;
    seekTo = null;
  };
  film.ontimeupdate = () => {
    if (film.duration && seekTo === null) progress(film.currentTime / film.duration);
  };
  film.onpause = () => { if (film.paused) mark(false) };
  film.onended = () => { if (film.ended) mark(false) };
  film.onerror = () => { if (film.error) fail() };
  play.onclick = () => film.paused ? start() : stop();
  sound.onclick = () => {
    film.muted = !film.muted;
    sound.setAttribute('aria-pressed',String(!film.muted));
    sound.setAttribute('aria-label',film.muted ? '打开原声' : '静音');
    if (!film.muted && film.paused) start();
  };
  $('#prev').onclick = () => select(at-1, true);
  $('#next').onclick = () => select(at+1, true);
  // Keep the media controls independent of horizontal flicks.
  play.ontouchstart = e => {
    if (close || !e.touches.length) return;
    startX = e.touches.length === 1 ? e.touches[0].clientX : null;
    startY = e.touches[0].clientY;
  };
  play.ontouchend = e => {
    if (close || startX == null) return;
    const dx = e.changedTouches[0].clientX - startX;
    const dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > Math.max(48,1.6*Math.abs(dy))) {
      e.preventDefault();
      select(at + (dx < 0 ? 1 : -1), true);
    }
  };
  document.addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.target === seek) return;
    if (close && e.key === 'Escape') { magnify(false); return; }
    if (close && (e.target === lens || e.target === play) && e.key.startsWith('Arrow')) {
      const [dx,dy] = {ArrowLeft:[1,0], ArrowRight:[-1,0], ArrowUp:[0,1], ArrowDown:[0,-1]}[e.key];
      e.preventDefault();
      frame(x+dx*.09, y+dy*.09);
      return;
    }
    if (!steps.hidden && (e.key === ',' || e.key === '.')) {
      e.preventDefault();
      step(e.key === ',' ? -1 : 1);
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      select(at + (e.key === 'ArrowLeft' ? -1 : 1), true);
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop() });
  addEventListener('pagehide', stop);
  addEventListener('hashchange', fromURL);
  $('#enter').addEventListener('click', stop);
  // Trace the touches from the example take. Coordinates are in its 390 × 468 crop.
  const point = $('#point'), trace = $('#trace');
  let traceFrame;
  function drawTouch() {
    const t = Math.round(film.currentTime * 1000);
    const path = shots[at].trail;
    let i = 0;
    if (path) while (i < path.length && path[i][0] <= t) i++;
    const sample = path?.[i-1];
    point.hidden = close || !sample || sample.length < 3 || trace.getAttribute('aria-pressed') !== 'true';
    if (point.hidden) return;
    const next = path[i];
    const mix = next?.length === 3 ? (t-sample[0])/(next[0]-sample[0]) : 0;
    const coord = n => sample[n] + (mix ? (next[n] - sample[n])*mix : 0);
    point.style.left = (coord(1)/3.9) + '%';
    point.style.top = (coord(2)/4.68) + '%';
  }
  function follow() {
    cancelAnimationFrame(traceFrame);
    drawTouch();
    if (!film.paused && !film.ended && !close && trace.getAttribute('aria-pressed') === 'true') {
      traceFrame = requestAnimationFrame(follow);
    }
  }
  trace.onclick = () => {
    if (close) magnify(false);
    else trace.setAttribute('aria-pressed',String(trace.getAttribute('aria-pressed') !== 'true'));
    follow();
  };
  film.addEventListener('playing',follow);
  film.addEventListener('seeked',drawTouch);
  film.addEventListener('pause',drawTouch);
  if (reduce.matches) trace.setAttribute('aria-pressed','false');

  film.muted = true;
  fromURL();
})();
