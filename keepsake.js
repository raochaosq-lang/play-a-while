/* Shared by the lobby and each game. A game sends arcade:stamp only on its own
   signature interaction. Each key is independent so two open games can save at once. */
(() => {
  'use strict';
  const script = document.currentScript;
  const id = script.dataset.game;
  const prefix = 'play-a-while/stickers/v2/';
  function read(game) {
    for (const area of ['localStorage', 'sessionStorage']) {
      try {
        const value = Number(window[area].getItem(prefix + game));
        if (Number.isSafeInteger(value) && value > 0) return value;
      } catch {}
    }
    return 0;
  }
  if (!id) {
    window.arcadeStickers = { read, prefix };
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
        @keyframes stick {0% {transform:translateY(-6px) rotate(-30deg) scale(.4)}
          64% {transform:rotate(6deg) scale(1.22)}}
        @media(prefers-reduced-motion:no-preference) {img {animation:stick .48s both}}
      </style>
      <section><img alt=""><div><strong>收到了新贴纸</strong><span></span></div></section>`;
    const img = root.querySelector('img');
    img.src = new URL('stamps/' + id + '.svg', script.src).href;
    img.onerror = () => img.remove();
    const info = root.querySelector('span');
    info.textContent = area === 'localStorage' ? '回游戏厅，在贴纸册里查看'
      : area === 'sessionStorage' ? '本次保存在这个标签页里' : '浏览器未允许保存';
    document.body.append(host);
    if (host.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      host.animate([{opacity:0,transform:'translateY(-10px)'},{opacity:1,transform:'none',offset:.1},
        {opacity:1,offset:.88},{opacity:0}],{duration:2850,fill:'forwards'});
    }
    setTimeout(() => host.remove(), 2900);
  }
  window.addEventListener('arcade:stamp', () => {
    if (!read(id)) showSticker(save());
  }, {once:true});
})();
