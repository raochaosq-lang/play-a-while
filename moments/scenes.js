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
  function select(index, user) {
    stepIndex = null;
    stop();
    at = (index + shots.length) % shots.length;
    const item = shots[at];
    try { history.replaceState(history.state, '', '#' + item.id) } catch {}
    document.title = item.name + ' · 随手玩一会儿 3.1';
    document.documentElement.style.setProperty('--wash', item.color);
    $('#title').textContent = item.name;
    $('#headline').textContent = item.headline;
    $('#gesture').textContent = item.tip;
    $('#enter').href = item.url;
    $('#enter').setAttribute('aria-label', '去玩' + item.name);
    $('#page').textContent = pad(at+1) + ' / ' + shots.length;
    tabs.forEach((t,j) => j===at ? t.setAttribute('aria-current','true') : t.removeAttribute('aria-current'));
    const tab = tabs[at];
    list.scrollLeft = tab.offsetLeft - (list.clientWidth - tab.offsetWidth)/2;
    if (list.contains(document.activeElement)) tab.focus({preventScroll:true});
    seekTo = null;
    progress(0);
    film.poster = item.poster;
    film.src = item.movie;
    applySpeed();
    film.setAttribute('aria-label', item.name + '手机实玩画面');
    mark(false);
    msg.textContent = '';
    steps.hidden = true;
    const back = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
    if (user || (!back && !reduce.matches && !navigator.connection?.saveData)) start();
  }
  function fromURL() {
    const i = shots.findIndex(item => item.id === location.hash.slice(1));
    select(i < 0 ? 0 : i, false);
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
    if (!e.touches.length) return;
    startX = e.touches.length === 1 ? e.touches[0].clientX : null;
    startY = e.touches[0].clientY;
  };
  play.ontouchend = e => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    const dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > Math.max(48,1.6*Math.abs(dy))) {
      e.preventDefault();
      select(at + (dx < 0 ? 1 : -1), true);
    }
  };
  document.addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.target === seek) return;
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
  film.muted = true;
  fromURL();
})();
