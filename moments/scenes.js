(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const shots = JSON.parse($('#scenes').textContent);
  const area = $('.screen'), film = $('#film'), play = $('#transport'), sound = $('#sound');
  const list = $('nav'), seek = $('#time'), msg = $('#message');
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
  function mark(playing) {
    area.classList.toggle('playing', playing);
    area.classList.toggle('ended', !playing && film.ended);
    play.setAttribute('aria-label', playing ? '暂停' : film.ended ? '重播' : '播放');
    if (!playing) clearTimeout(wait);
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
    stop();
    at = (index + shots.length) % shots.length;
    const item = shots[at];
    try { history.replaceState(history.state, '', '#' + item.id) } catch {}
    document.title = item.name + ' · 随手玩一会儿 3.0';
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
    film.setAttribute('aria-label', item.name + '手机实玩画面');
    mark(false);
    msg.textContent = '';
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
    const t = seek.value / 1000;
    progress(t);
    if (Number.isFinite(film.duration) && film.readyState > 0) film.currentTime = t * film.duration;
    else seekTo = t;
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
