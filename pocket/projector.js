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

(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const catalog=JSON.parse($('#catalog').textContent);
  const games=new Map(catalog.map(item=>[item.id,item]));
  const date=t=>new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'long',day:'numeric'}).format(t);
  const $image=$('#image'),rail=$('#rail'),source=$('#source');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let mode='ideas', pool=[], selection=[], index=0, timer, playing=false, noticeId, access=true;
  let pendingAction, ticketURL, paintToken=0, tone=0, currentImage=0;
  const isPin=x=>x.id.startsWith('print-');
  const member=x=>pool.find(item=>isPin(item)&&item.game===x.game&&item.time===x.time);
  const label=x=> x.demo?x.title:games.get(x.game).names[x.variant];
  const pad=x=>String(x).padStart(2,'0');
  const demos=catalog.map(x=>({...x,game:x.id,demo:true,url:x.photo}));
  function tell(text){
    $('#status').textContent=text;clearTimeout(noticeId);
    noticeId=setTimeout(()=>$('#status').textContent='',3400);
  }
  function keyOfHash(){return location.hash.slice(1)}
  function active(){return selection[index]||demos[0]}
  function replaceHash(value){
    try{history.replaceState(null,'',location.pathname+location.search+'#'+value)}catch{}
  }
  function options(type) {
    return type==='ideas'?demos:pool.filter(x=>isPin(x)===(type==='favs'));
  }
  // In landscape, tapping the film strip can leave the picture above the viewport.
  // Return to the full picture on touch, while preserving keyboard focus on the strip.
  function reveal(e){
    if(e.detail && selection.length && $('#screen').getBoundingClientRect().top < -1)
      scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
  }
  function select(type,id) {
    stop();
    mode=type;
    selection=options(mode);
    index=Math.max(0,selection.findIndex(row=>row.id===id));
    for(const el of document.querySelectorAll('nav button')){
      el.setAttribute('aria-pressed',String(el.dataset.list===type));
      if(el.querySelector('span'))el.querySelector('span').textContent=options(el.dataset.list).length;
    }
    rail.replaceChildren();
    for(const [no,row] of selection.entries()){
      const game=games.get(row.game),button=document.createElement('button');
      button.type='button';
      button.setAttribute('aria-label',game.name+' · '+label(row));
      const img=new Image();
      img.loading='lazy';img.alt='';img.src=row.url;
      const title=document.createElement('b');
      title.textContent=row.demo?game.name:label(row);
      button.append(img,title);
      button.onclick=e=>{stop();show(no);reveal(e)};
      rail.append(button);
    }
    const empty=!selection.length;
    $('#empty').hidden=!empty;
    rail.hidden=empty;
    $('#empty p').textContent=!access?'此浏览器暂时无法读取本机作品。你仍可以玩所有游戏。':
      type==='mine'?(Pocket.enabled()?'玩出新的场景，它就会留在这里。挑一件感兴趣的试试吧。':'已暂停收集作品，可在右上角重新开启。'):
      '在我的作品里点「···」，就能把喜欢的那张留下来。';
    $('#foot').textContent=mode==='ideas'?
      (!access?'本机存储不可用，可以继续玩。':Pocket.enabled()?'这里是试玩画面。你玩出的作品只保存在本机。':'这里是试玩画面。本机收集已暂停。'):
      mode==='mine'?'每种结果保留最新一张。点「···」珍藏或保存原图。':'珍藏保留在此浏览器。清除网站数据前，记得保存图片。';
    show(index);
  }
  function show(i,slide=false) {
    const total=selection.length;
    index=total?(i+total)%total:0;
    const row=active(),g=games.get(row.game);
    const token=++currentImage;
    $('#error').hidden=true;
    $image.onerror=()=>{if(currentImage===token)$('#error').hidden=false};
    $image.onload=()=>{
      if(currentImage!==token)return;
      if(!reduced.matches)$image.animate?.([{opacity:.18},{opacity:1}],{duration:slide?400:180});
    };
    $image.alt=g.name+' · '+label(row);
    $image.src=row.url;
    $('.glow').style.backgroundImage='url("'+row.url+'")';
    $('#kind').textContent=row.demo?'6.0 · 试玩画面':mode==='favs'?'我的珍藏':'我的作品';
    $('#count').textContent=total?pad(index+1)+' / '+pad(total):'';
    $('#source').textContent=g.name;
    $('#title').textContent=label(row);
    $('#lead').textContent=row.demo?g.tip:date(row.time)+'  ·  '+g.title;
    $('#go').href=g.href;
    $('#go').textContent=row.demo?'去试试':'再玩';
    $('#start').hidden=total<2;
    $('#make').hidden=$('#moreBtn').hidden=!!row.demo;
    $('.next').hidden=$('.prev').hidden=total<2;
    for(const [j,b] of Array.from(rail.children).entries())b.setAttribute('aria-current',String(j===index));
    const item=rail.children[index];
    if(item){
      const left=rail.scrollLeft+item.getBoundingClientRect().left-rail.getBoundingClientRect().left;
      rail.scrollTo({left:left-(rail.clientWidth-item.clientWidth)/2,behavior:reduced.matches||!slide?'instant':'smooth'});
    }
    replaceHash(total?(mode==='mine'?'frame-'+row.id:row.id):mode);
    if(playing){
      $('#meter').classList.remove('on');void $('#meter').offsetWidth;$('#meter').classList.add('on');
      timer=setTimeout(()=>{if(index===total-1){stop();tell('放映结束')}else show(index+1,true)},4500);
    }
  }
  function stop() {
    playing=false;clearTimeout(timer);
    $('#start span').textContent='连播';$('#start use').setAttribute('href','#play');
    $('#start').setAttribute('aria-pressed','false');$('#meter').classList.remove('on');
  }
  function move(d) {if(selection.length>1){stop();show(index+d,true)}}
  $('#start').onclick=()=>{
    if(playing){stop();return}
    playing=true;$('#start span').textContent='暂停';
    $('#start use').setAttribute('href','#stop');
    $('#start').setAttribute('aria-pressed','true');
    show(index===selection.length-1?0:index);
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  $('.prev').onclick=()=>move(-1);$('.next').onclick=()=>move(1);
  let grip;
  const screen=$('#screen');
  screen.onpointerdown=e=>{
    if(!e.isPrimary||e.target.closest('button')){grip=null;return}
    grip={id:e.pointerId,x:e.clientX,y:e.clientY};
    screen.setPointerCapture(e.pointerId);
  };
  screen.onpointerup=e=>{
    const g=grip; grip=null;
    if(!g||e.pointerId!==g.id)return;
    const x=e.clientX-g.x;
    if(Math.abs(x)>36&&Math.abs(x)>1.45*Math.abs(e.clientY-g.y))move(x>0?-1:1);
  };
  screen.onpointercancel=screen.onlostpointercapture=()=>{grip=null};
  addEventListener('keydown',e=>{
    if($('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){move(e.key==='ArrowRight'?1:-1);e.preventDefault()}
  });
  for(const el of document.querySelectorAll('[data-list]'))el.onclick=e=>{select(el.dataset.list);reveal(e)};
  $('#empty button').onclick=e=>{select('ideas');reveal(e)};
  function open(id){stop();$(id).showModal()}
  for(const b of document.querySelectorAll('.dismiss'))b.onclick=()=>b.closest('dialog').close();
  for(const box of document.querySelectorAll('dialog'))box.onclick=e=>{
    if(e.target!==box)return;
    const r=box.getBoundingClientRect();
    if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)box.close();
  };
  $('#settings').onclick=()=>{
    $('#autoSave').checked=Pocket.enabled();
    $('#clear').disabled=!pool.length;
    open('#controls');
  };
  $('#autoSave').onchange=e=>{
    if(!Pocket.setEnabled(e.target.checked)){e.target.checked=Pocket.enabled();tell('浏览器未允许保存设置')}
    $('#controls').close();select(mode,active().id);
  };
  function ask(title,description,action){
    $('dialog[open]')?.close();pendingAction=action;
    $('#ask h2').textContent=title;$('#ask p').textContent=description;open('#ask');
  }
  $('#yes').onclick=async()=>{
    const call=pendingAction;pendingAction=null;$('#ask').close();
    try{await call?.()}catch{tell('未能移除，原画面仍在')}
  };
  function changed(){
    try{localStorage.setItem('play-a-while/cinema/latest',String(Date.now()))}catch{}
  }
  $('#clear').onclick=()=>{
    const copy=pool.slice();
    ask('清空放映室？','本机作品和珍藏都会移除，不能撤销。游戏进度、贴纸和明信片不受影响。',async()=>{
      await Pocket.remove(copy);changed();await load('ideas');tell(!access?'暂时无法确认清空结果':pool.length?'保留了其他页面的新作品':'放映室已清空');
    });
  };
  $('#moreBtn').onclick=()=>{
    const row=active();
    $('#download').href=row.url;$('#download').download=label(row)+'.jpg';
    $('#heartBtn').hidden=mode==='favs'||!!member(row);
    $('#heartBtn').textContent='珍藏这张画面';
    $('#remove').textContent=mode==='favs'?'从珍藏移除':'移除这张作品';
    open('#options');
  };
  $('#heartBtn').onclick=async()=>{
    const row=active();$('#options').close();
    try{
      const id=await Pocket.pin(row);
      if(!id)return tell('已珍藏 12 张。先保存原图，再为新作腾个位置吧。');
      changed();await load(id);tell('已珍藏，以后再玩也不会替换这张');
    }catch{tell('暂时无法珍藏，请保存原图')}
  };
  $('#remove').onclick=()=>{
    const row=active();
    ask('移除「'+label(row)+'」？',mode==='favs'?'这份珍藏会从本机移除。其他作品不受影响。':'这张画面会从本机移除。已珍藏的副本和游戏进度不受影响。',async()=>{
      await Pocket.remove([row]);changed();await load(mode);tell(!access?'暂时无法确认移除结果':pool.some(x=>x.id===row.id)?'保留了其他页面的新作品':'已移除');
    });
  };
  let loadToken=0;
  async function load(want){
    for(const dialog of document.querySelectorAll("dialog[open]"))dialog.close();
    const token=++loadToken;
    let rows=[];
    try{rows=await Pocket.all();access=true}catch{access=false}
    if(token!==loadToken)return;
    for(const row of pool)URL.revokeObjectURL(row.url);
    pool=rows.filter(row=>games.get(row.game)?.names[row.variant]).map(row=>({...row,url:URL.createObjectURL(row.blob)}));
    // The sand scene 'g44-2' and the ice game's id are the same string.
    // Keep the address of an actual frame distinct from a demo link.
    const frame=want?.startsWith('frame-');
    if(frame)want=want.slice(6);
    const found=pool.find(row=>row.id===want && (frame||!games.has(want)));
    if(found)select(isPin(found)?'favs':'mine',want);
    else if(['ideas','mine','favs'].includes(want))select(want);
    else if(!frame && games.has(want))select('ideas',want);
    else if(games.has(want?.replace(/-[012]$/,''))){
      select('ideas',want.replace(/-[012]$/,''));
      tell('本机没有这张作品，先看看同款玩法吧');
    }
    else if(options('mine').length)select('mine');
    else if(options('favs').length)select('favs');
    else select('ideas');
  }
  addEventListener('pageshow',e=>{if(e.persisted)load(keyOfHash())});
  addEventListener('hashchange',()=>load(keyOfHash()));
  // Keep the viewer usable in a private browser even if IndexedDB is blocked.
  const requested=keyOfHash();
  select('ideas',requested);
  load(requested);
  // The souvenir is rendered entirely from the player's locally retained frames.
  const papers=[['#fff1d5','#382320','#a44128'],['#e7f0e9','#172d30','#0f6861'],['#f8e2e3','#3a2139','#874367']];
  async function printTicket(row){
    const token=++paintToken;
    const others=pool.filter(x=>x.time!==row.time&&x.game!==row.game);
    const picks=[row,...others.filter((x,i)=>others.findIndex(q=>q.game===x.game)===i).slice(0,2)];
    const images=await Promise.all(picks.map(async x=>{
      const img=new Image();img.src=x.url;await img.decode();return img;
    }));
    if(token!==paintToken)return;
    const card=document.createElement('canvas');
    card.width=1000;card.height=1480;
    const pen=card.getContext('2d');
    const [paper,ink,seal]=papers[tone];
    pen.fillStyle=paper;pen.fillRect(0,0,1000,1480);
    const line=(x,y,u,v,width=2)=>{
      pen.beginPath();pen.moveTo(x,y);pen.lineTo(u,v);pen.strokeStyle=ink;pen.lineWidth=width;pen.stroke();
    };
    function words(text,x,y,size,style,color=ink,align='left',limit=830){
      pen.fillStyle=color;pen.textAlign=align;
      pen.font=style==='title'?'800 '+size+'px "Songti SC", serif':
        (style==='code'?'bold '+size+'px ui-monospace, monospace':'600 '+size+'px "PingFang SC", sans-serif');
      pen.fillText(text,x,y,limit);
    }
    function fit(img,x,y,w,h,mode='cover'){
      pen.save();pen.beginPath();pen.rect(x,y,w,h);pen.clip();
      const k=(mode==='cover'?Math.max:Math.min)(w/img.naturalWidth,h/img.naturalHeight);
      const iw=img.naturalWidth*k,ih=img.naturalHeight*k;
      pen.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);pen.restore();
    }
    pen.strokeStyle=ink;pen.lineWidth=3;
    pen.strokeRect(30,30,940,1420);
    words('口 袋 放 映 室',65,112,43,'title');
    words('随手玩一会儿',932,111,33,'text',ink,'right');
    line(65,146,935,146,3);line(65,154,935,154);
    const last=images.length;
    const h=last>1?770:870;
    const left=last>1?592:870;
    pen.fillStyle=ink;pen.fillRect(65,189,870,h);
    pen.globalAlpha=.35;fit(images[0],65,189,left,h);pen.globalAlpha=1;
    pen.fillStyle='#19111d6a';pen.fillRect(65,189,left,h);
    fit(images[0],65,189,left,h,'contain');
    if(last>1){
      const sh=(h-10)/(last-1)-10;
      for(let j=1;j<last;j++)fit(images[j],667,199+(sh+10)*(j-1),258,sh);
      words('同场放映   /   '+picks.slice(1).map(label).join('  ·  '),65,1020,27,'text',seal);
    }
    words(label(row),62,1163,82,'title',ink,'left',670);
    pen.save();pen.translate(850,1131);pen.rotate(-.14);pen.strokeStyle=seal;pen.lineWidth=4;
    pen.beginPath();pen.arc(0,0,68,0,Math.PI*2);pen.stroke();
    pen.beginPath();pen.arc(0,0,59,0,Math.PI*2);pen.lineWidth=1.6;pen.stroke();
    words('首 映',0,13,34,'title',seal,'center');pen.restore();
    pen.setLineDash([12,12]);line(32,1244,968,1244);pen.setLineDash([]);
    words(games.get(row.game).name,66,1322,39,'text',ink,'left',540);
    words(date(row.time),66,1395,31,'text',ink);
    words('NO. '+row.time.toString(36).toUpperCase().slice(-7),932,1322,38,'code',seal,'right');
    words('仅 此 一 席',932,1394,28,'text',seal,'right');
    for(const x of [0,1000]){
      pen.globalCompositeOperation='destination-out';pen.beginPath();pen.arc(x,1244,40,0,Math.PI*2);pen.fill();
    }
    const data=await new Promise(resolve=>card.toBlob(resolve,'image/png'));
    if(!data||token!==paintToken)return;
    if(ticketURL)URL.revokeObjectURL(ticketURL);
    $('#print img').src=$('#file').href=ticketURL=URL.createObjectURL(data);
    $('#file').download='票根 · '+label(row)+'.png';
    if(!$('#print').open)open('#print');
  }
  function makeTicket(){
    stop();
    printTicket(active()).catch(()=>tell('票根未生成，请试试保存原图'));
  }
  $('#make').onclick=makeTicket;
  $('#style').onclick=()=>{tone=(tone+1)%papers.length;makeTicket()};
  $('#print').onclose=()=>{paintToken++};
})();
