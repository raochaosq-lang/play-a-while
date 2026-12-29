'use strict';
const $=selector=>document.querySelector(selector);
const all=selector=>Array.from(document.querySelectorAll(selector));
const items=all('.game');
const catalog=$('#catalog');
const input=$('#q');
const likes=$('#likes');
const storage='play-a-while/hearts/v1';
const normal=s=>s.normalize('NFKC').toLowerCase().replace(/[\s·，。]/g,'');
const terms=items.map(card=>normal([card.dataset.name,card.dataset.tags,card.dataset.clue,
  card.querySelector('.open').title,card.querySelector('.hint').textContent,card.dataset.group].join(' ')));
const sandModes = all('#chooser-g44 .version');
const sandHint = $('#hint-g44').textContent;
const originalHints = new Map(items.map(card => [card.id, card.querySelector('.hint').textContent]));
const returnHints = new Map();
function sandLabel(snow) {
  return returnHints.get(snow ? 'g44-2' : 'g44') || (snow ? '划开冰河，引鲸换气' : sandHint);
}
let group='', saved=new Set(), saveFailed=false, timer;
function remember(){
 try{saved=new Set(JSON.parse(localStorage.getItem(storage)||'[]'))}catch{saveFailed=true}
}
remember();
function note(text){
 $('#note').textContent=text;$('#note').hidden=false;
 clearTimeout(timer); timer=setTimeout(()=>$('#note').hidden=true,2300);
}
function show(store=true){
 const fav=group==='favorites';
 likes.setAttribute('aria-pressed',String(fav));
 const tokens=input.value.trim().split(/\s+/).map(normal).filter(Boolean);
 const snow=tokens.some(t=>/冰|听雪|雪花|雪景/.test(t));
 $('#g44 .open').href=sandModes[snow?1:0].href;
 $('#hint-g44').textContent=sandLabel(snow);
 const filtering=!!group||tokens.length>0;
 let count=0;
 items.forEach((game,i)=>{
  const liked=saved.has(game.id), visible=(!group||(fav?liked:game.dataset.group===group))&&tokens.every(t=>terms[i].includes(t));
  game.hidden=!visible;
  if(visible)count++;
  const btn=game.querySelector('.save');
  btn.setAttribute('aria-pressed',String(liked));
  btn.setAttribute('aria-label',(liked?'取消收藏':'收藏')+game.dataset.name);
 });
 catalog.hidden=!count;
 $('#total').hidden=filtering;
 $('footer').hidden=!count;
 $('#premiere').hidden=filtering;
 $('#celebration').hidden=!!input.value.trim()||fav;
 all('.cat').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.key===group)));
 $('#clear').hidden=!input.value;
 $('#empty').hidden=count>0;
 $('#results').hidden=!count||!filtering;
 $('#results span').textContent=(fav?'我的收藏':group||'搜索结果')+' · '+count+' 款';
 const noFav=fav&&!items.some(game=>saved.has(game.id));
 $('#empty h2').textContent=noFav?'还没有收藏游戏':'没有找到匹配的游戏';
 $('#empty p').textContent=noFav?'点游戏旁的爱心，就能收藏到这台设备。':'换个关键词，或切换到全部游戏试试。';
 $('#random').disabled=!count;
 if(store)try{
  const url=new URL(location.href);
  url.searchParams.delete('view');
  history.replaceState({...history.state,group,q:input.value},'',url);
 }catch{}
}
function filter(key){group=key;input.value='';show()}
function restore(){
 const state=history.state||{};
 group=state.group==='favorites'||all('.cat').some(c=>c.dataset.key===state.group)?state.group:'';
 input.value=typeof state.q==='string'?state.q:'';
 show(new URL(location.href).searchParams.get('view')==='latest')
}
function modal(el){
 if(el.showModal)el.showModal();else el.setAttribute('open','');
}
function closeBox(el){if(el.close)el.close();else el.removeAttribute('open')}
all('.close').forEach(el=>el.onclick=()=>closeBox(el.closest('dialog')));
all('dialog').forEach(el=>el.onclick=ev=>{if(ev.target!==el)return;const b=el.getBoundingClientRect();if(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom)closeBox(el)});
all('.variant').forEach(btn=>btn.onclick=()=>modal(document.getElementById(btn.getAttribute('aria-controls')||'chooser')));
all('.version').forEach(el=>el.onclick=()=>closeBox(el.closest('dialog')));
all('.cat').forEach(el=>el.onclick=()=>filter(el.dataset.key));
likes.onclick=()=>filter(group==='favorites'?'':'favorites');
input.oninput=()=>show();
input.addEventListener('keydown',ev=>{
 if(ev.key==='Enter' && !ev.isComposing)input.blur();
});
$('#clear').onclick=()=>{input.value='';input.focus();show()};
$('#reset').onclick=$('#restore').onclick=e=>{
 filter('');
 if(e.detail===0) $('.cat[data-key=""]').focus();
};
$('#catalog').addEventListener('click',e=>{
 const btn=e.target.closest('.save');if(!btn)return;
 const card=btn.closest('.game'),id=card.id, was=saved.has(id);
 if(was)saved.delete(id);else saved.add(id);
 try{localStorage.setItem(storage,JSON.stringify([...saved]));saveFailed=false}catch{saveFailed=true}
 show();
 if(saveFailed) note('浏览器未允许保存，本次更改仅在当前页面有效');
 else note(was?'已取消收藏':'已收藏到此浏览器');
 if(card.hidden && e.detail===0) {
  const next = items.find(item=>!item.hidden);
  (next ? next.querySelector('.save') : $('#restore')).focus();
 }
});
$('#random').onclick=()=>{
 const pool=items.filter(i=>!i.hidden);if(pool.length)pool[Math.floor(Math.random()*pool.length)].querySelector('.open').click();
}
// File previews open each entry explicitly and never share a private file path.
const localPreview = location.protocol === 'file:';
if(localPreview){
 $('.brand').href = 'index.html';
 all('.open, .version').forEach(link=>link.href = new URL('index.html',link.href).href);
}
const homepage = localPreview ? 'https://raochaosq-lang.github.io/play-a-while/' : new URL('./',location.href).href;
$('#url').value=homepage;
$('#url').onclick=e=>e.target.select();
$('#copy').onclick=async()=>{
 try{
  if(!navigator.clipboard)throw Error();
  await navigator.clipboard.writeText(homepage);closeBox($('#sharebox'));note('链接已复制');
 }catch{$('#url').focus();$('#url').select();$('#sharebox p').textContent='链接已选中，请长按或使用复制快捷键。'}
}
$('#share').onclick=async()=>{
 if(localPreview)$('#sharebox p').textContent='这里分享的是线上游戏厅，与你正在看的本地预览可能不同。';
 if(!localPreview&&navigator.share)try{await navigator.share({title:document.title,url:homepage});return}catch(e){if(e.name==='AbortError')return}
 if(!localPreview&&/MicroMessenger/i.test(navigator.userAgent))$('#sharebox p').textContent='点微信右上角的「···」发送给朋友，或复制链接。';
 modal($('#sharebox'));
}
$('#up').onclick=()=>window.scrollTo(0,0);
addEventListener('scroll',()=>$('#up').hidden=scrollY<600,{passive:true});
addEventListener('storage',ev=>{if(ev.key===storage){remember();show(false)}});
addEventListener('pageshow',()=>{if(!saveFailed)remember();restore()});
restore();

// The canvas is idle until the visitor lights a firework.
;(() => {
  const banner = document.getElementById('celebration');
  const button = document.getElementById('spark');
  const canvas = document.getElementById('sky');
  if (!banner || !button || !canvas) return;
  const lettering = banner.querySelector('.lettering');
  const useText = () => lettering.replaceWith(lettering.alt);
  lettering.addEventListener('error', useText, { once: true });
  if (lettering.complete && !lettering.naturalWidth) useText();

  const landscape = banner.querySelector('.landscape');
  const night = landscape.querySelector('img');
  const showNight = () => { night.hidden = !night.naturalWidth };
  night.addEventListener('error', showNight);
  night.addEventListener('load', showNight);
  if (night.complete) showNight();
  const compact = matchMedia(landscape.querySelector('source').media);
  let ctx;
  try { ctx = canvas.getContext('2d'); } catch {}
  button.hidden = !ctx;
  if (!ctx) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const colors = ['#ff92aa', '#95e7ff', '#ffcf76', '#ffac91'];
  const bursts = [];
  let frame = 0, timeout = 0, index = 0, last = -Infinity;
  const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
  const spread = t => 1 - Math.exp(-5 * t);

  function stop() {
    cancelAnimationFrame(frame);
    clearTimeout(timeout);
    frame = 0;
    bursts.length = 0;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function draw({ x, y, radius, color, sparks, sticker }, age) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    glow.addColorStop(0, '#fff1cf');
    glow.addColorStop(.16, color + 'a0');
    glow.addColorStop(1, color + '00');
    ctx.globalAlpha = .95 * (1 - age) ** 3;
    ctx.fillStyle = glow;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

    // Drag slows the expansion while gravity bends each fading tail.
    const fall = radius * 1.06;
    const tail = Math.max(0, age - .24);
    const mid = (tail + age) / 2;
    const start = spread(tail), half = spread(mid), end = spread(age);
    const intensity = clamp(radius / 54, .72, 1);
    for (const p of sparks) {
      const fade = clamp((p.life - age) * 2.1, 0, 1);
      if (!fade) continue;
      const size = p.size * intensity;
      const px = p.x * end, py = p.y * end + fall * age * age;
      ctx.beginPath();
      ctx.moveTo(p.x * start, p.y * start + fall * tail * tail);
      ctx.quadraticCurveTo(p.x * half, p.y * half + fall * tail * mid, px, py);
      ctx.strokeStyle = color;
      ctx.globalAlpha = fade * .21;
      ctx.lineWidth = size * 3.6;
      ctx.stroke();
      ctx.globalAlpha = fade * .84;
      ctx.lineWidth = size * .7;
      ctx.stroke();
      ctx.globalAlpha = fade * (.76 + .24 * Math.sin(p.phase + age * 34));
      ctx.fillStyle = '#fff2d0';
      ctx.beginPath();
      ctx.arc(px, py, size, 0, 2 * Math.PI);
      ctx.fill();
      ctx.globalAlpha = fade * .67;
      for (let i = 1; i <= 5; i++) {
        const t = age - i * p.delay;
        if (t <= 0) break;
        const scale = spread(t);
        ctx.fillRect(p.x * scale + Math.sin(p.phase * i) * 1.7,
          p.y * scale + fall * (t * t + .24 * (age - t)), size, size);
      }
    }
    if (sticker?.naturalWidth) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = clamp((1 - age) * 3, 0, 1);
      const side = radius * (.85 + Math.sin(age * Math.PI) * .28) * spread(age * 2);
      ctx.translate(0, radius * (age * age - .1));
      ctx.rotate(-.28 + age * .5);
      ctx.drawImage(sticker, -side/2, -side/2, side, side);
    }
    ctx.restore();
  }

  function paint(now) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    while (bursts.length && now - bursts[0].born >= 1500) bursts.shift();
    for (const burst of bursts) draw(burst, (now - burst.born) / 1500);
    frame = bursts.length ? requestAnimationFrame(paint) : 0;
  }

  banner.addEventListener('click', event => {
    const now = performance.now();
    if (now - last < 130 || document.hidden) return;
    const { width: w, height: h, left, top } = canvas.getBoundingClientRect();
    if (!w || !h) return;
    last = now;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    if (!bursts.length) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx.scale(ratio, ratio);
    }
    // Each composition leaves a different patch of sky between the greeting and the faces.
    const art = landscape.getBoundingClientRect();
    const start = Math.max(...Array.from(banner.querySelector('.greeting').children,
      el => el.getBoundingClientRect().right)) - left + 4;
    const end = w - (compact.matches ? .4 * art.width : .47 * Math.max(art.width, h * 3));
    const radius = Math.max(8, Math.min(h * .38, (end - start) / 2.12));
    const minX = start + radius;
    const maxX = Math.max(minX, end - radius);
    const [u, v] = [[.08, .39], [.57, .51], [.29, .32], [.86, .42]][index % 4];
    const auto = button.contains(event.target) || !event.detail;
    const x = auto ? minX + u * (maxX - minX) : clamp(event.clientX - left, minX, maxX);
    // On phones the painted gold burst already fills the upper sky.
    const y = auto ? h * (compact.matches ? v + .18 : v) : clamp(event.clientY - top, .25 * h, .62 * h);
    const count = radius > 60 ? 60 : 40;
    const pins = all('.pin img').filter(img => img.naturalWidth);
    const sticker = pins.length ? pins[index % pins.length] : null;
    const heart = index % 3 === 2;
    const sparks = Array.from({ length: count }, (_, i) => {
      const angle = (i + Math.random() * .6) * 2 * Math.PI / count;
      const r = radius * (i % 3 ? .82 + Math.random() * .22 : .45 + Math.random() * .26);
      const cx = Math.cos(angle), sy = Math.sin(angle);
      const px = heart ? radius * sy ** 3 : r * cx;
      const py = heart ? radius * (-13*cx + 5*Math.cos(2*angle) + 2*Math.cos(3*angle)
        + Math.cos(4*angle) - 4) / 16 : r * sy - radius * .09;
      return { x: px, y: py, phase: angle * 9,
        size: .65 + Math.random() * .84, life: .55 + Math.random() * .45, delay: .06 + Math.random() * .07 };
    });
    const burst = { x, y, radius, color: heart ? colors[0] : colors[index % colors.length], sparks, sticker, born: now - 30 };
    index++;
    if (reduced.matches) {
      stop();
      draw(burst, .29);
      timeout = setTimeout(stop, 1300);
      return;
    }
    if (bursts.length === 3) bursts.shift();
    bursts.push(burst);
    if (!frame) paint(now);
  });

  addEventListener('pagehide', stop);
  addEventListener('resize', stop);
  document.addEventListener('visibilitychange', stop);
  reduced.addEventListener?.('change', stop);
})();

// Restore the latest discovery even when Safari resumes a cached lobby.
(() => {
 const scene = JSON.parse($('#stories').textContent);
 const {moments,scope,nextMove} = window.arcadeMoments;
 function updateShelf() {
   const newest = [];
   returnHints.clear();
   for (const id of Object.keys(scene)) {
     const entries = moments(id);
     if (!entries.length) continue;
     newest.push(entries[0]);
     returnHints.set(id,nextMove(id,entries));
   }
   newest.sort((a,b) => b.last-a.last);
   for (const card of items) {
     const snow = card.id === 'g44' && card.querySelector('.open').href === sandModes[1].href;
     const hint = card.id === 'g44' ? sandLabel(snow) : returnHints.get(card.id);
     card.querySelector('.hint').textContent = hint || originalHints.get(card.id);
   }
   const recent = newest[0];
   const feature = recent?.key || 'g11';
   const {name,variants,url} = scene[feature];
   const next = returnHints.get(feature);
   $('#lead').textContent = recent ? variants[recent.variant] + ' · 我的瞬间' : '小柴会跟你眨眼吗？';
   $('#subline').textContent = next || '点点两边脸，等它回应';
   $('#featured').href = recent ? 'moments/#mine' : url;
   $('#featured').setAttribute('aria-label', recent ? '查看我的瞬间，' + name + variants[recent.variant] : '试试摸摸柴犬');
   $('#revisit').hidden = false;
   $('#revisit').textContent = recent ? '再玩一次' : '去试试';
   $('#revisit').href = url;
   $('#revisit').setAttribute('aria-label',(recent ? '再玩一次' : '去试试') + name + (next ? '，' + next : ''));
   const ids = [...new Set([feature,...newest.map(m=>m.key),'g44','g51','g11'])].slice(0,3).reverse();
   $('#strips').replaceChildren(...ids.map(id=>{
     const img = new Image();
     const cover = document.getElementById(id)?.querySelector('.art img');
     img.src = !recent && cover ? cover.src : 'moments/' + scene[id].thumb;
     img.loading = 'lazy';
     img.alt = '';
     return img;
   }));
 }
 updateShelf();
 addEventListener('pageshow',e=>{ if (e.persisted) updateShelf(); });
 addEventListener('arcade:return',updateShelf);
 addEventListener('storage',e=>{ if (!e.key || e.key.startsWith(scope)) updateShelf(); });
})();
