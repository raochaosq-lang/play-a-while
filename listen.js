// Short stereo excerpts from touch play. Fetch only the selected track.
(() => {
  'use strict';
  const box = $('#listening'), opener = $('#listen'), audio = $('#listen-audio');
  if (!audio.canPlayType('audio/mpeg') || !box.showModal) return;

  const tracks = JSON.parse($('#sound-catalog').textContent).map(([id, label, tip, color, hash, wave, duration]) => {
    const sand = id === 'g44' || id === 'g44-2';
    const card = document.getElementById(sand ? 'g44' : id);
    const name = sand ? (id === 'g44' ? '指尖彩砂 · 聚砂' : '指尖彩砂 · 听雪') : card.dataset.name;
    const link = sand ? sandModes[Number(id === 'g44-2')] : card.querySelector('.open');
    return {id, name, tip, color, label, wave, duration, href:link.href,
      cover:id === 'g44-2' ? 'sounds/frost.jpg' : card.querySelector('.art img').src,
      src:new URL('sounds/' + id + '.mp3?v=' + hash, document.baseURI).href};
  });
  const list = $('#songs'), play = $('#toggle-clip'), go = $('#go-play');
  const signal = $('#signal'), seek = $('#scrub'), tip = $('#song-tip');
  const pad = n => String(n).padStart(2,'0');
  const clock = v => '0:' + pad(Math.floor(v));
  let current = 0, request = 0, raf = 0, slow, timeout, pendingTime = null;
  const rows = tracks.map((track, i) => {
    const row = document.createElement('button');
    const title = document.createElement('strong'), small = document.createElement('span');
    const img = new Image();
    img.loading = 'lazy';
    img.alt = '';
    img.src = track.cover;
    small.textContent = track.name;
    title.textContent = track.label;
    row.append(img, title, small);
    row.setAttribute('aria-label', '试听' + track.name + '，' + track.label);
    row.onclick = () => {
      if (i===current && !audio.paused) stop();
      else select(i,true);
    };
    list.append(row);
    return row;
  });

  let bandsPlayed = 0;
  function progress(time) {
    const t = Math.min(time / tracks[current].duration,1);
    const now = Math.round(t * signal.childElementCount);
    while (bandsPlayed < now) signal.children[bandsPlayed++].className = 'played';
    while (bandsPlayed > now) signal.children[--bandsPlayed].className = '';
    $('#elapsed').textContent = clock(time);
    seek.value = Math.round(t*1000);
    seek.setAttribute('aria-valuetext', Math.round(100*t)+'%');
  }
  function frame() {
    progress(audio.currentTime);
    if (!audio.paused && box.open) raf = requestAnimationFrame(frame);
  }
  function state(on) {
    clearTimeout(slow);
    clearTimeout(timeout);
    cancelAnimationFrame(raf);
    play.removeAttribute('aria-busy');
    box.classList.toggle('spinning', on);
    play.setAttribute('aria-label', on ? '暂停' : '播放');
    if (on) frame();
  }
  function stop() {
    request++;
    audio.pause();
    if (tracks[current] && !audio.error) tip.textContent = tracks[current].tip;
    state(false);
  }
  function error() {
    stop();
    tip.textContent = '暂时听不到，点播放重试或直接去玩';
  }
  function start() {
    if (!box.open || document.hidden) return;
    const track = tracks[current], token = ++request;
    if (audio.src !== track.src || audio.error) audio.src = track.src;
    tip.textContent = track.tip;
    clearTimeout(slow);
    clearTimeout(timeout);
    timeout = setTimeout(error, 12000);
    slow = setTimeout(() => { tip.textContent='正在加载，点暂停可以停下'; }, 1100);
    play.setAttribute('aria-label','暂停');
    play.setAttribute('aria-busy','true');
    audio.play().then(() => {
      if (token===request && !audio.paused) {
        tip.textContent = track.tip;
        state(true);
      }
    }).catch(() => { if(token===request) error() });
  }
  function select(index, autoplay) {
    stop();
    pendingTime = null;
    current = (index + tracks.length) % tracks.length;
    const track = tracks[current];
    if (audio.src !== track.src) audio.src = track.src;
    else if (audio.readyState) audio.currentTime=0;
    box.style.setProperty('--scene', track.color);
    $('#sleeve').src = track.cover;
    $('#track-no').textContent = pad(current+1) + ' / ' + tracks.length;
    $('#song-name').textContent = track.label;
    tip.textContent = track.tip;
    go.href = track.href;
    go.querySelector('span').textContent = '去玩 · ' + track.name;
    $('#length').textContent = clock(track.duration);
    // 68 bands of the recording's measured amplitude, in playback order.
    signal.replaceChildren(...Array.from(track.wave, c => {
      const band=document.createElement('i');
      band.style.height = (4 + (c.charCodeAt(0)-97)*.96) + 'px';
      return band;
    }));
    progress(0);
    rows.forEach((row,i)=>row.setAttribute('aria-pressed',String(i===current)));
    const row=rows[current];
    const horizontal = list.scrollWidth > list.clientWidth + 1;
    if(horizontal) list.scrollLeft=row.offsetLeft-(list.clientWidth-row.offsetWidth)/2;
    else list.scrollTop=row.offsetTop-(list.clientHeight-row.offsetHeight)/2;
    if (autoplay) start();
  }

  // Returning via browser history or a shared link must always be quiet.
  function open(playNow) {
    if (box.open || document.querySelector('dialog[open]')) return;
    box.showModal();
    box.scrollTop = 0;
    select(current, playNow);
    play.focus({preventScroll:true});
  }
  opener.onclick = e => { e.stopPropagation(); open(true) };
  opener.hidden = false;
  play.onclick = () => { if (audio.paused) start(); else stop() };
  $('#prev-clip').onclick = () => select(current-1,true);
  $('#next-clip').onclick = () => select(current+1,true);
  seek.oninput = () => {
    const time=+seek.value/1000 * tracks[current].duration;
    // A new load() during play() would cancel a slow first request.
    if (audio.readyState >= audio.HAVE_FUTURE_DATA) audio.currentTime = time;
    else pendingTime = time;
    progress(time);
  };
  audio.oncanplay = () => {
    if (pendingTime === null || audio.currentSrc !== tracks[current].src) return;
    audio.currentTime = pendingTime;
    pendingTime = null;
  };
  audio.onended=() => {
    state(false);
    progress(tracks[current].duration);
    play.setAttribute('aria-label','再听一次');
  };
  audio.onerror = () => { if (box.open && audio.error) error() };
  audio.onpause = () => { if (audio.paused) state(false) };
  box.addEventListener('close', () => { if (!box.open) stop() });
  box.addEventListener('cancel', stop);
  box.addEventListener('keydown', e => {
    if (e.target===seek || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
      e.preventDefault();
      select(current + (e.key==='ArrowLeft' ? -1 : 1), true);
      if (list.contains(e.target)) rows[current].focus({preventScroll:true});
    }
  });
  go.addEventListener('click', e => {
    stop();
    if(!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      const state = {...history.state, soundIndex:current};
      if (tracks[current].id.startsWith('g44')) state.lastPlayed = tracks[current].id;
      try { history.replaceState(state, '') } catch {}
      box.close();
    }
  });
  document.addEventListener('visibilitychange',() => { if(document.hidden) stop() });
  addEventListener('pagehide',stop);
  addEventListener('pageshow',()=>{
    const recall=history.state?.soundIndex;
    if(Number.isInteger(recall) && tracks[recall]){
      current=recall;
      try { history.replaceState({...history.state,soundIndex:null}, '') } catch {}
      open(false);
    }
  });
  function deepLink() {
    if (location.hash !== '#sounds') {
      if (box.open && document.querySelector('#book[open], #post[open]')) {
        stop();
        box.close();
      }
      return;
    }
    for (const dialog of document.querySelectorAll('dialog[open]')) {
      if (dialog !== box) dialog.close();
    }
    if(!box.open) open(false);
    try { history.replaceState(history.state,'',location.pathname+location.search) } catch {}
  }
  addEventListener('hashchange',deepLink);
  deepLink();
})();
