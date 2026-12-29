/* Shared by the lobby and each game. A game sends arcade:stamp only on its own
   signature interaction. Each key is independent so two open games can save at once. */
(() => {
  'use strict';
  const script = document.currentScript;
  const id = script.dataset.game;
  const prefix = 'play-a-while/stickers/v2/';
  function record(game) {
    for (const area of ['localStorage', 'sessionStorage']) {
      try {
        const value = Number(window[area].getItem(prefix + game));
        if (Number.isSafeInteger(value) && value > 0) return {value, area};
      } catch {}
    }
    return {value:0, area:null};
  }
  const read = game => record(game).value;
  // A postcard remembers the outcome and its dates. No player gestures or media
  // are captured. Separate keys allow two games in different tabs to finish together.
  const scope = 'play-a-while/moments/v5/';
  function moments(key) {
    const now = Date.now(), entries = [];
    for (let variant = 0; variant < 3; variant++) {
      let best;
      for (const area of ['localStorage','sessionStorage']) {
        try {
          const [first, last] = JSON.parse(window[area].getItem(scope + key + '/' + variant) || '[]');
          if (![first,last].every(Number.isSafeInteger) || first < 1 || last < first || last > now + 60000) continue;
          if (!best || last > best.last) best = {key, variant, first, last, area};
        } catch {}
      }
      if (best) entries.push(best);
    }
    return entries.sort((a,b) => b.last - a.last);
  }
  if (!id) {
    window.arcadeStickers = { read, prefix, record };
    window.arcadeMoments = { moments, scope };
    return;
  }
  const key = id === 'g44' && location.pathname.includes('/g44-2/') ? 'g44-2' : id;
  let engaged = false, lastSaved, markMoment;
  function begin(e) {
    if (e.isTrusted && !e.composedPath().some(n => n.dataset?.arcade === 'menu')) engaged = true;
  }
  for (const type of ['pointerdown','keydown','click']) addEventListener(type, begin, true);
  addEventListener('arcade:moment', e => {
    const variant = e.detail?.variant;
    if (!engaged || ![0,1,2].includes(variant)) return;
    const now = Date.now();
    if (lastSaved?.variant === variant && now - lastSaved.last < 1500) return;
    const previous = moments(key).find(item => item.variant === variant);
    const payload = JSON.stringify([Math.min(previous?.first ?? now, now), now]);
    lastSaved = {variant, last:now};
    for (const area of ['localStorage','sessionStorage']) {
      try {
        window[area].setItem(scope + key + '/' + variant, payload);
        lastSaved.area = area;
        break;
      } catch {}
    }
    markMoment?.();
  });

  function save() {
    for (const area of ['localStorage', 'sessionStorage']) {
      try {
        window[area].setItem(prefix + id, String(Date.now()));
        return area;
      } catch {}
    }
  }
  // A single quiet confirmation by the return control. It never blocks play.
  function showSticker(area) {
    const host = document.createElement('div');
    host.setAttribute('role', 'status');
    host.setAttribute('aria-live', 'polite');
    host.style.cssText = 'all:initial;position:fixed;top:calc(env(safe-area-inset-top,0px) + 58px);left:calc(env(safe-area-inset-left,0px) + 12px);pointer-events:none;z-index:2147483600';
    const root = host.attachShadow({mode:'open'});
    root.innerHTML = `
      <style>
        section {display:flex;align-items:center;gap:5px;padding:3px 11px 3px 4px;
          background:#17212be0;color:white;border-radius:19px;
          box-shadow:0 2px 9px #101c2b24;white-space:nowrap;
          font:500 13px/26px -apple-system,"PingFang SC",sans-serif}
        img {display:block;width:27px;height:27px}
        span:only-child {padding-left:7px}
        @keyframes appear {0%,100%{opacity:0} 14%,77%{opacity:1}}
        @media(prefers-reduced-motion:no-preference) {
          section {animation:appear var(--duration) ease both}
        }
      </style>
      <section><img alt=""><span></span></section>`;
    const img = root.querySelector('img');
    img.onerror = () => img.remove();
    img.src = new URL('stamps/' + id + '.svg', script.src).href;
    const duration = area === 'localStorage' ? 1580 : 2450;
    host.style.setProperty('--duration', duration + 'ms');
    document.body.append(host);
    root.querySelector('span').textContent = area === 'localStorage' ? '贴纸已收好'
      : area === 'sessionStorage' ? '贴纸仅在本标签页保留' : '浏览器未允许保存贴纸';
    setTimeout(() => host.remove(), duration);
  }
  window.addEventListener('arcade:stamp', () => {
    if (!read(id)) showSticker(save());
  }, {once:true});

  // Direct links can open without a previous page. Use the title area so
  // neither the play surface nor the bottom gesture controls are obscured.
  function mountMenu() {
    const title = document.querySelector('#identity, #profile, h1');
    if (!title || !title.attachShadow) return;
    if (document.querySelector('[data-arcade="menu"]')) return;
    const ownButton = id === 'doudou' || id === 'g40';
    const mark = title.closest('.wordmark, .identity, .title, .brand') || title;
    const home = new URL('./',script.src);

    const host = document.createElement('span');
    host.dataset.arcade = 'menu';
    host.style.cssText = 'all:initial;display:block;pointer-events:auto;height:42px;z-index:2;position:relative;';
    if (ownButton) {
      host.style.cssText += 'flex:0 0 clamp(34px,9vw,44px);align-self:center;margin-left:-9px;';
      title.style.marginRight = 'auto';
      title.before(host);
    } else {
      if (getComputedStyle(mark).position === 'static') mark.style.position = 'relative';
      mark.style.translate = '12px 0';
      host.style.cssText += 'position:absolute;left:-19px;top:50%;transform:translateY(-50%);width:min(82px,100% + 10px);';
      mark.append(host);
    }
    if (!ownButton) host.style.color = id === 'g13' ? '#fff8da' : 'inherit';
    const badge = host.attachShadow({mode:'open'});
    badge.innerHTML = `
      <style>
        button {width:100%;height:100%;display:flex;align-items:center;justify-content:${ownButton?'center':'start'};
          color:${ownButton ? (id === 'doudou' ? '#5c311c' : '#fffae8') : 'inherit'};
          padding:0;border:none;background:none;-webkit-tap-highlight-color:transparent;cursor:pointer;touch-action:manipulation;border-radius:15px}
        svg {width:${ownButton?22:18}px;filter:drop-shadow(0 1px 2px #20102777)}
        button.fresh::after {content:'';width:7px;height:7px;border-radius:50%;position:absolute;top:6px;
          left:${ownButton?'calc(50% + 5px)':'12px'};background:#ffbc4b;box-shadow:0 0 0 1.5px #fff9ea,0 1px 4px #35290866}
        button:active {transform:translateX(-2px)}
        button:focus-visible {outline:2px solid currentColor}
      </style>
      <button type="button" aria-haspopup="dialog" aria-label="回游戏厅或查看贴纸" title="回游戏厅或查看贴纸">
        <svg viewBox="0 0 20 24" aria-hidden="true"><path d="M13 5.5 6.5 12l6.5 6.5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.8"/></svg>
      </button>`;
    const back = badge.querySelector('button');
    markMoment = () => {
      back.classList.add('fresh');
      back.setAttribute('aria-label', '回游戏厅、查看贴纸或刚才的瞬间');
    };
    if (lastSaved) markMoment();
    const stop = e => e.stopPropagation();
    for (const type of ['pointerdown','pointerup','touchstart','touchend','keydown','keyup']) {
      host.addEventListener(type, stop);
    }
    back.onclick = e => {
      e.stopPropagation();
      const layer = document.createElement('div');
      layer.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483620';
      const ui = layer.attachShadow({mode:'open'});
      const {value:found, area} = record(id);
      ui.innerHTML = `
        <style>
          dialog {margin:auto;padding:0;width:min(328px,92vw);max-height:92vh;max-height:92dvh;overflow:auto;
            border:1px solid white;border-radius:26px;color:#1e3059;text-align:center;
            background:radial-gradient(ellipse at top,#fff5de,transparent 64%),#fff;
            box-shadow:0 18px 64px #12234444;font:500 15px/1.5 -apple-system,"PingFang SC",sans-serif}
          dialog::backdrop {background:#0f1e3e70;backdrop-filter:blur(5px)}
          article {padding:18px} img {width:102px;height:102px;display:block;margin:auto;transform:rotate(-8deg)}
          h2 {font-size:19px;margin:4px 0} p {margin:5px 0 16px;color:#516284}
          nav {display:grid;grid-template-columns:1fr 1fr;gap:8px} a,button {display:grid;place-items:center;flex:1;border-radius:15px;
            font:600 15px/1.35 -apple-system,"PingFang SC",sans-serif;min-height:46px;cursor:pointer;
            background:#eef2fc;color:#294276;text-decoration:none;touch-action:manipulation}
          button {width:100%;background:#295ce1;color:white;border:none;margin-top:8px}
          .moment {grid-row:2;grid-column:1/-1;background:#fff2d1;color:#754820;font-size:14px}
          small {display:block;margin-top:12px;color:#637492;font-size:12px}
          @media(max-height:440px){img{width:52px;height:52px}article{padding:12px 16px}p{margin-bottom:8px}}
        </style>
        <dialog aria-labelledby="label"><article>
          <img alt=""><h2 id="label"></h2><p></p>
          <nav><a>回游戏厅</a><a>看贴纸册</a></nav>
          <button type="button" autofocus>继续玩</button>
          <small>离开后，本局可能会重新开始</small>
        </article></dialog>`;
      const box = ui.querySelector('dialog');
      const img = ui.querySelector('img');
      img.onerror = () => img.remove();
      img.src = new URL('stamps/' + id + '.svg', home).href;
      ui.querySelector('h2').textContent = found ? '这枚贴纸已经收好啦' : '这枚贴纸藏在哪儿？';
      ui.querySelector('p').textContent = !found ? script.dataset.hint || '打开贴纸册，看看这款游戏的线索'
        : area === 'sessionStorage' ? '这枚贴纸只在当前标签页保留'
        : '去贴纸册，把它做成贺卡送给朋友';
      const [hall,album] = ui.querySelectorAll('a');
      hall.href = home.href;
      album.href = home.href + '#album=' + key;
      const links = [hall, album];
      const moment = document.createElement('a');
      moment.className = 'moment';
      moment.href = new URL('moments/#' + key, home).href;
      moment.textContent = lastSaved?.area === 'localStorage' ? '瞬间已收好 · 做一张明信片'
        : lastSaved?.area === 'sessionStorage' ? '瞬间仅留在此标签页 · 做明信片'
        : lastSaved ? '无法保存记录 · 看实玩示范' : '看看 5.0 新玩法';
      hall.after(moment);
      links.push(moment);
      if (window !== window.top) for (const link of links) link.target = '_top';
      const dismiss = () => {
        if (box.close) box.close();
        layer.remove();
        back.focus({preventScroll:true});
      };
      for (const type of ['pointerdown','pointerup','touchstart','touchend','keydown','keyup','click']) {
        layer.addEventListener(type, stop);
      }
      ui.querySelector('button').onclick = dismiss;
      box.oncancel = ev => { ev.preventDefault(); dismiss() };
      box.onclick = ev => { if (ev.target === box) dismiss() };
      // Don't restore an open exit menu when a page returns from the back cache.
      for (const link of links) link.onclick = () => setTimeout(dismiss, 0);
      document.body.append(layer);
      if (box.showModal) box.showModal();
      else {
        layer.style.background = '#0f1e3e70';
        box.setAttribute('open','');
        box.style.cssText = 'display:block;position:absolute;inset:0;height:max-content';
      }
    };
  }
  mountMenu();
})();
