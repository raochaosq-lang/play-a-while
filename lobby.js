'use strict';
const $=selector=>document.querySelector(selector);
const all=selector=>Array.from(document.querySelectorAll(selector));
const items=all('.game');
const featured=$('#featured');
const picks=all('#picks .game');
const newGames=all('.game[data-release="new"]');
const grid=$('#grid');
const input=$('#q');
const likes=$('#likes');
const storage='play-a-while/hearts/v1';
const normal=s=>s.normalize('NFKC').toLowerCase().replace(/[\s·，。]/g,'');
const terms=items.map(card=>normal([card.dataset.name,card.dataset.tags,card.dataset.group].join(' ')));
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
 const fav=group==='favorites', latest=group==='latest';
 likes.setAttribute('aria-pressed',String(fav));
 const tokens=input.value.trim().split(/\s+/).map(normal).filter(Boolean);
 // Keep a single copy of each card while switching between shelves and results.
 const filtering=!!group||tokens.length>0;
 if(featured&&featured.hidden!==filtering){
  if(filtering)grid.prepend(...picks);
  else $('#picks').append(...picks);
  featured.hidden=($('#more-top')||$('#more')).hidden=filtering;
 }
 if(latest!==document.body.classList.contains('latest')){
  document.body.classList.toggle('latest',latest);
  if(latest)grid.prepend(...newGames);
  else if(filtering)grid.prepend(...picks);
 }
 let count=0;
 items.forEach((game,i)=>{
  const liked=saved.has(game.id), visible=(!group||(fav?liked:latest?!!game.dataset.release:game.dataset.group===group))&&tokens.every(t=>terms[i].includes(t));
  game.hidden=!visible;
  if(visible)count++;
  const btn=game.querySelector('.save');
  btn.setAttribute('aria-pressed',String(liked));
  btn.setAttribute('aria-label',(liked?'取消收藏':'收藏')+game.dataset.name);
 });
 all('.cat').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.key===group)));
 $('#clear').hidden=!input.value;
 $('#empty').hidden=count>0;
 $('#results').hidden=!count||!filtering;
 $('#results span').textContent=(fav?'我的收藏':latest?'本次更新':group||'搜索结果')+' · '+count+' 款';
 const noFav=fav&&!saved.size;
 $('#empty h2').textContent=noFav?'还没有收藏游戏':'没有找到匹配的游戏';
 $('#empty p').textContent=noFav?'点游戏名旁的爱心，把喜欢的游戏留在这台设备上。':'换个关键词，或切换到全部游戏试试。';
 $('#random').disabled=!count;
 if(store)try{
  const url=new URL(location.href);
  if(!latest)url.searchParams.delete('view');
  history.replaceState({group,q:input.value},'',url);
 }catch{}
}
function filter(key){group=key;input.value='';show()}
function restore(){
 group=history.state?.group??(new URL(location.href).searchParams.get('view')==='latest'?'latest':'');input.value=history.state?.q||'';show(false)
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
$('#clear').onclick=()=>{input.value='';input.focus();show()};
$('#reset').onclick=$('#restore').onclick=()=>filter('');
$('#skip-picks')?.addEventListener('click',()=>{
 const more=$('#more');
 more.focus({preventScroll:true});
 more.scrollIntoView({block:'start'});
});
($('#catalog')||grid).addEventListener('click',e=>{
 const btn=e.target.closest('.save');if(!btn)return;
 const card=btn.closest('.game'),id=card.id, was=saved.has(id);
 if(was)saved.delete(id);else saved.add(id);
 try{localStorage.setItem(storage,JSON.stringify([...saved]));saveFailed=false}catch{saveFailed=true}
 show();
 note(was?'已取消收藏':saveFailed?'浏览器未允许保存，本次打开期间可用':'已收藏到此浏览器');
});
$('#random').onclick=()=>{
 const pool=items.filter(i=>!i.hidden);if(pool.length)pool[Math.floor(Math.random()*pool.length)].querySelector('.open').click();
}
const homepage=new URL('./',location.href).href;
$('#url').value=homepage;
$('#url').onclick=e=>e.target.select();
$('#copy').onclick=async()=>{
 try{
  if(!navigator.clipboard)throw Error();
  await navigator.clipboard.writeText(homepage);closeBox($('#sharebox'));note('链接已复制');
 }catch{$('#url').focus();$('#url').select();$('#sharebox p').textContent='链接已选中，请长按或使用复制快捷键。'}
}
$('#share').onclick=async()=>{
 if(navigator.share)try{await navigator.share({title:document.title,url:homepage});return}catch(e){if(e.name==='AbortError')return}
 if(/MicroMessenger/i.test(navigator.userAgent))$('#sharebox p').textContent='点微信右上角的「···」发送给朋友，或复制链接。';
 modal($('#sharebox'));
}
$('#up').onclick=()=>window.scrollTo(0,0);
addEventListener('scroll',()=>$('#up').hidden=scrollY<600,{passive:true});
addEventListener('storage',ev=>{if(ev.key===storage){remember();show(false)}});
addEventListener('pageshow',()=>{if(!saveFailed)remember();restore()});
restore();
