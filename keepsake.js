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
  if (!id) {
    window.arcadeStickers = { read, prefix, record };
    return;
  }

  function save() {
    for (const area of ['localStorage', 'sessionStorage']) {
      try {
        window[area].setItem(prefix + id, String(Date.now()));
        return area;
      } catch {}
    }
  }
  // Isolate the toast from the games' typography, layout and pointer handlers.
  function showSticker(area) {
    const host = document.createElement('div');
    host.setAttribute('aria-live', 'polite');
    host.style.cssText = 'all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483600';
    const root = host.attachShadow({mode:'open'});
    root.innerHTML = `
      <style>
        section {position:absolute;top:calc(env(safe-area-inset-top, 0px) + clamp(50px,9vh,84px));
          left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:8px;
          padding:5px 18px 5px 10px;border:1px solid #fff3cfbc;border-radius:40px;
          color:#fff;background:linear-gradient(115deg,#192e59f7,#283e6bf5);
          box-shadow:0 5px 22px #10234647;white-space:nowrap;
          font:500 12px/1.45 -apple-system,"PingFang SC",sans-serif}
        strong {display:block;color:#ffe297;font-size:14px;letter-spacing:.03em}
        img {width:56px;height:56px;margin:-8px 0 -8px -8px;transform:rotate(-9deg);
          filter:drop-shadow(0 2px 3px #08163f55)}
        @media(max-height:480px) and (orientation:landscape) {
          section {top:auto;bottom:calc(10px + env(safe-area-inset-bottom,0px));left:auto;right:12px;transform:none}
          img {width:44px;height:44px;margin:-5px 0 -5px -7px}
        }
        @keyframes stick {0% {transform:translateY(-6px) rotate(-30deg) scale(.4)}
          64% {transform:rotate(6deg) scale(1.22)}}
        @media(prefers-reduced-motion:no-preference) {img {animation:stick .48s both}}
      </style>
      <section><img alt=""><div><strong>收到了新贴纸</strong><span></span></div></section>`;
    const img = root.querySelector('img');
    img.src = new URL('stamps/' + id + '.svg', script.src).href;
    img.onerror = () => img.remove();
    const info = root.querySelector('span');
    info.textContent = area === 'localStorage' ? '点标题旁的 ‹ 看贴纸册'
      : area === 'sessionStorage' ? '本次保存在这个标签页里' : '浏览器未允许保存';
    document.body.append(host);
    if (host.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      host.animate([{opacity:0,transform:'translateY(-10px)'},{opacity:1,transform:'none',offset:.1},
        {opacity:1,offset:.88},{opacity:0}],{duration:2260,fill:'forwards'});
    }
    setTimeout(() => host.remove(), 2300);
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
    const key = id === 'g44' && location.pathname.includes('/g44-2/') ? 'g44-2' : id;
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
        button:active {transform:translateX(-2px)}
        button:focus-visible {outline:2px solid currentColor}
      </style>
      <button type="button" aria-haspopup="dialog" aria-label="回游戏厅或查看贴纸" title="回游戏厅或查看贴纸">
        <svg viewBox="0 0 20 24" aria-hidden="true"><path d="M13 5.5 6.5 12l6.5 6.5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.8"/></svg>
      </button>`;
    const back = badge.querySelector('button');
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
          nav {display:flex;gap:8px} a,button {display:grid;place-items:center;flex:1;border-radius:15px;
            font:600 15px/1.35 -apple-system,"PingFang SC",sans-serif;min-height:46px;cursor:pointer;
            background:#eef2fc;color:#294276;text-decoration:none;touch-action:manipulation}
          button {width:100%;background:#295ce1;color:white;border:none;margin-top:8px}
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
      if (window !== window.top) hall.target = album.target = '_top';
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
      for (const link of [hall,album]) link.onclick = () => setTimeout(dismiss, 0);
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
