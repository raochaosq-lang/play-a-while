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
  // A suggestion is an invitation, never an unlock requirement. Prefer a
  // different, as yet unseen action. No extra progress or timer is stored.
  const invitations = {
    doudou: ['藏好饼干，等它伸爪','趁它还在闻，换只手','把饼干递到鼻尖'],
    g35: ['留一个小小的点','拉出一条长长的线','试着让首尾相接'],
    g40: ['再牵一条并排的水弦','让两条水弦交叉','让两滴雨落在同一颗石头上'],
    g07: ['轻碰一下鼻尖','把手贴上它的爪子','在白雾上留一笔'],
    g08: ['一笔划过半个池塘','沿水面画一弯月牙','让水里的光拐两次弯'],
    g39: ['把光送往左边','让光停在小猫鼻尖','往右边慢慢挪一挪'],
    g37: ['试试画一条长弧','把珠轨连成一个圈','从轨道中间岔出去'],
    g41: ['带小鸟飞到左边','带小鸟停在正中间','拨过铃，再划向右侧湖面'],
    g44: ['从左边推开沙丘','向左慢慢拉开金沙','把一捧沙往上托'],
    'g44-2': ['从左向右轻划冰面','从右向左慢划冰面','往上划，指尖停一停'],
    g51: ['在草地上留条小溪','把小溪引到岛边','让水路绕个圈'],
    g11: ['从右脸开始打暗号','从左脸开始打暗号','两颊点过，再碰额头'],
    g13: ['揉出泡泡就甩甩水','把泡泡往正上方提','让泡泡往一旁卷'],
    g19: ['把球送到远处','在脚边画一座小拱桥','带着球绕两个弯'],
    g24: ['把叶子放在两耳间','让落叶披在背上','给胸前也添点秋色'],
    g25: ['把梦牵到左边','带着梦往右飘','把梦送到夜空最高处']
  };
  function nextMove(game, entries = moments(game)) {
    const choices = invitations[game];
    if (!choices || !entries.length) return '';
    const other = [1,2].map(n => (entries[0].variant+n)%3);
    const next = other.find(v => !entries.some(entry => entry.variant === v));
    return choices[next ?? entries.at(-1).variant];
  }
  if (!id) {
    window.arcadeStickers = { read, prefix, record };
    window.arcadeMoments = { moments, scope, nextMove };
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

/* The pocket projector stores only finished, game-rendered artwork. One latest
   frame per scene, and up to twelve hand-picked prints. No network requests. */
const Pocket = (() => {
  'use strict';
  const name = 'play-a-while-cinema-v6', table = 'frames', preference = 'play-a-while/cinema/pause';
  const ids = 'doudou g35 g40 g07 g08 g39 g37 g41 g44 g44-2 g51 g11 g13 g19 g24 g25'.split(' ');
  const enabled = () => { try { return localStorage.getItem(preference) !== '1' } catch {return false} };
  function setEnabled(on) {
    try {
      if (on) localStorage.removeItem(preference);
      else localStorage.setItem(preference,'1');
      return enabled() === on;
    } catch {return false}
  }
  function use(mode, task) {
    return new Promise((resolve,reject) => {
      let cancelled = false;
      const open = indexedDB.open(name,1);
      open.onupgradeneeded = () => open.result.createObjectStore(table,{keyPath:'id'});
      open.onblocked = open.onerror = () => {cancelled=true; reject(new Error('暂时不能读取本机相册'))};
      open.onsuccess = () => {
        const db=open.result;
        if (cancelled) {db.close();return}
        db.onversionchange = () => db.close();
        try {
          const tx=db.transaction(table,mode);
          let result;
          tx.oncomplete=()=>resolve(result);
          tx.onabort=tx.onerror=()=>reject(tx.error || new Error('本机相册空间不足'));
          task(tx.objectStore(table),value=>{result=value});
        } catch(err) {reject(err)}
        finally {db.close()}
      };
    });
  }
  function valid(r) {
    return r && ids.includes(r.game) && [0,1,2].includes(r.variant) &&
      Number.isSafeInteger(r.time) && r.time > 0 && r.blob instanceof Blob && r.blob.size > 0 &&
      r.blob.size < 3500000 && /^(image\/jpeg|image\/png|image\/webp)$/.test(r.blob.type) &&
      (r.id===r.game+'-'+r.variant || r.id==='print-'+r.game+'-'+r.time);
  }
  // Some WebKit profiles support IndexedDB but refuse Blob/File writes.
  // Encode before creating the transaction so it can't auto-close during I/O.
  async function pack({blob,game,variant,id,time}) {
    const bytes=await blob.arrayBuffer();
    return {game,variant,id,time,bytes,mime:blob.type};
  }
  function unpack(row) {
    if(row?.blob instanceof Blob)return row;
    if(!(row?.bytes instanceof ArrayBuffer)||row.bytes.byteLength>=3500000)return null;
    const {bytes,mime,...entry}=row;
    return {...entry,blob:new Blob([bytes],{type:mime})};
  }
  const all = () => use('readonly',(s,end)=>{
    s.getAll().onsuccess=e=>end(e.target.result.map(unpack).filter(valid).sort((a,b)=>b.time-a.time));
  });
  async function save(entry) {
    if (!valid(entry)) return Promise.reject(new Error('图片没有准备好'));
    const packed=await pack(entry);
    return use('readwrite',(s,end)=>{
      s.get(entry.id).onsuccess=e=>{
        if ((e.target.result?.time || 0)>entry.time || !enabled()) return end(false);
        s.put(packed);end(true);
      };
    });
  }
  async function pin(entry) {
    const id='print-'+entry.game+'-'+entry.time;
    if (!valid(entry)) return Promise.reject(new Error('无法收藏这张画面'));
    const packed=await pack(entry);
    return use('readwrite',(s,end)=>{
      s.getAllKeys().onsuccess=e=>{
        const keys=e.target.result;
        if (keys.includes(id)) return end(id);
        if (keys.filter(k=>String(k).startsWith('print-')).length>=12) return end(false);
        s.put({...packed,id}); end(id);
      };
    });
  }
  // Never remove a newer picture saved by another tab.
  function remove(entries) {
    return use('readwrite',(s,end)=>{
      for (const entry of entries) {
        s.get(entry.id).onsuccess=e=>{if(e.target.result?.time===entry.time)s.delete(entry.id)};
      }
      end(true);
    });
  }
  return {all,save,pin,remove,enabled,setEnabled};
})();

  // Called by the games only for a finished, user-created scene. The source is
  // copied synchronously so a WebGL frame needn't keep preserveDrawingBuffer on.
  const projectorHome=new URL('pocket/',script.src);
  let lastFrame, pending, shownAt=0, toast;
  function announceFrame(shot, saved) {
    if(document.hidden || Date.now()-shownAt < 5500) return;
    shownAt=Date.now();
    toast?.remove();
    const host=toast=document.createElement('div');
    host.setAttribute('role','status');
    host.style.cssText='all:initial;pointer-events:none;position:fixed;z-index:2147483590;left:calc(12px + env(safe-area-inset-left, 0px));top:calc(61px + env(safe-area-inset-top, 0px))';
    const root=host.attachShadow({mode:'open'});
    root.innerHTML='<style>span{display:flex;align-items:center;gap:8px;background:#211d29e8;color:#fff2d8;box-shadow:0 4px 18px #17111b38;border:1px solid #fcddb74a;padding:5px 12px 5px 7px;border-radius:9px;font:500 12px/1.25 system-ui,sans-serif}canvas{display:block;width:31px;height:34px;object-fit:cover;transform:rotate(-5deg);border:2px solid #fff6df;border-bottom-width:5px;border-radius:2px;background:#201925}</style><span></span>';
    const text=saved?'已收进口袋放映室':'存不下了，点返回可存图';
    root.querySelector('span').append(shot,text);
    document.body.append(host);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      host.animate?.([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none',offset:.14},{opacity:1,offset:.83},{opacity:0}],{duration:2550,fill:'both'});
    }
    setTimeout(()=>host.remove(),2600);
  }
  addEventListener('arcade:frame',e=>{
    const {variant,canvas}=e.detail||{};
    if(!engaged||![0,1,2].includes(variant)||!(canvas instanceof HTMLCanvasElement)||
      !canvas.width||!canvas.height||!Pocket.enabled()) return;
    const time=Date.now(), id=key+'-'+variant;
    if(lastFrame?.id===id && time-lastFrame.time<850) return;
    const scale=Math.min(1,1140/Math.max(canvas.width,canvas.height));
    const shot=document.createElement('canvas');
    shot.width=Math.max(1,Math.round(canvas.width*scale));
    shot.height=Math.max(1,Math.round(canvas.height*scale));
    const frame={game:key,id,variant,time};
    try{
      const ctx=shot.getContext('2d',{alpha:false});
      ctx.fillStyle='#151528';
      ctx.fillRect(0,0,shot.width,shot.height);
      ctx.drawImage(canvas,0,0,shot.width,shot.height);
      lastFrame=frame;
      let done;
      pending=new Promise(resolve=>{done=resolve});
      shot.toBlob(async blob=>{
        if(!blob){frame.saved=false;done();return}
        frame.blob=blob;
        let saved=false;
        try{saved=await Pocket.save(frame)}catch{}
        frame.saved=saved;
        done();
        if(saved) try { localStorage.setItem('play-a-while/cinema/latest',String(time)); } catch {}
        if(lastFrame!==frame || !Pocket.enabled()) return;
        markMoment?.();
        announceFrame(shot,saved);
      },'image/jpeg',.9);
    }catch{if(lastFrame===frame){lastFrame=undefined;pending=null}}
  });
  function addProjectorLink(menu,links,box) {
    const open=document.createElement('a');
    open.className='pocket';
    menu.append(open);
    links.push(open);
    const frame=lastFrame;
    function refresh() {
      open.removeAttribute('aria-disabled');
      open.href=projectorHome.href+'#'+(frame?.saved?'frame-'+frame.id:key);
      open.textContent=frame?.saved?'看刚才的作品  ·  口袋放映室':'口袋放映室  ·  看作品和新玩法';
      if(frame?.saved===false && frame.blob){
        const exportLink=document.createElement('a');
        const url=URL.createObjectURL(frame.blob);
        exportLink.textContent='未能自动保存，点此单独存图';
        exportLink.href=url;exportLink.download='随手玩一会儿.jpg';
        exportLink.className='pocket';
        box.addEventListener('close',()=>setTimeout(()=>URL.revokeObjectURL(url),30000),{once:true});
        menu.append(exportLink);
      }
    }
    // The player can still choose any other destination while the image saves.
    if(frame && frame.saved===undefined){
      open.setAttribute('aria-disabled','true');
      open.textContent='正在收好这张作品…';
      pending.then(()=>{if(box.open)refresh()});
    }else refresh();
  }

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
          aside {margin:0 0 14px;padding:8px;border-inline:1px solid #f5dfba;background:#fff9ed;
            border-radius:9px;color:#784c23;font:550 14px/1.5 -apple-system,"PingFang SC",sans-serif}
          @media(max-height:440px){aside{margin:0 0 8px;padding:4px}}
          .pocket{grid-column:1/-1;background:#242435;color:#ffe6ae;font-size:14px;min-height:44px}
          @media(max-height:670px){article{padding:12px}img{width:54px;height:54px}small{margin-top:6px}p{margin-bottom:6px} h2{margin:0}nav{gap:6px}}
          @media(max-height:440px) and (min-width:500px){dialog{width:min(525px,92vw)}img{display:none}small{margin-top:5px}h2{font-size:16px}nav{grid-template-columns:1fr 1fr}nav a.moment,nav a.pocket{grid-column:auto;grid-row:auto;font-size:13px}}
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
      const previous = moments(key);
      const resume = lastSaved || previous[0];
      const classic = location.pathname.includes('/doudou/classic/');
      if (resume && !classic) {
        const entry = {key, variant:resume.variant};
        const tip = document.createElement('aside');
        const action = nextMove(key,[entry,...previous.filter(row => row.variant !== entry.variant)]);
        if (action) {
          tip.textContent = '再试试 · ' + action;
          ui.querySelector('nav').before(tip);
        }
      }
      moment.href = new URL('moments/#' + key + (resume ? '/' + resume.variant + (resume.area ? '/card' : '') : ''), home).href;
      moment.textContent = resume?.area === 'localStorage' ? '瞬间已收好 · 做一张明信片'
        : resume?.area === 'sessionStorage' ? '瞬间仅留在此标签页 · 做明信片'
        : lastSaved ? '无法保存记录 · 看实玩示范' : '看看实玩示范';
      hall.after(moment);
      links.push(moment);
      // The optional toy chooser is a round trip, without changing normal game links.
      if (location.hash === '#relax' && !classic) {
        const another = document.createElement('a');
        another.href = new URL('relax/#after-' + key,home).href;
        another.textContent = '换一款';
        another.style.cssText = 'background:#0c736c;color:#fff';
        const nav=ui.querySelector('nav');
        nav.style.gridTemplateColumns='repeat(3,minmax(0,1fr))';
        nav.prepend(another);
        links.push(another);
      }
      addProjectorLink(ui.querySelector("nav"),links,box);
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
