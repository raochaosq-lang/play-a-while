(() => {
  'use strict';
  // Poses are bundled offline. Only custom fireworks need image data in storage.
  const poses = {
    home: ['沙发上的笑脸', '等豆豆趴上沙发'],
    chin: ['借我靠一下', '轻点鼻尖'],
    snooze: ['沙发边的小盹', '把下巴搁好，静静等一会儿'],
    rub: ['喜欢挠下巴', '揉揉豆豆的脸颊'],
    blink: ['放心地眯眼', '按住额头，等它眯起眼睛'],
    pet: ['手心里的小太阳', '摸摸头'],
    shake: ['击个掌', '拍拍豆豆的爪子'],
    left: ['左边藏了什么', '饼干举到左边'],right: ['跟着香味走', '饼干举到右边'],
    wag: ['听到零食袋了', '拿出零食'],
    lick: ['一口都不剩', '喂完零食'],
    lap: ['钻进你怀里', '和豆豆贴贴'],
    snug: ['再靠近一点', '贴贴时摸头'],
    play: ['等你陪我玩', '陪豆豆玩'],
    foot: ['抓到你的脚啦', '陪玩时伸伸脚'],
    bone: ['我的大骨头', '递给豆豆骨头'],
    catch: ['接住啦', '丢一颗球'],
    away: ['毛茸茸的背影', '刚钻进窝时'],
    bed: ['乖乖等你', '等豆豆在窝里坐好'],
    sleep: ['一团好梦', '哄豆豆睡觉'],
    come: ['我来啦', '叫豆豆出窝']
  };
  // A bonus print only appears after capture. Existing completed albums
  // keep their original count and completion status until that moment.
  if(window.makePhotoDisc&&window.makeFrisbee)poses.disc=['飞盘时光','接住飞盘时拍一张'];
  const keys = Object.keys(poses);
  const storageKey = 'doudou.album.1';
  const times = {};
  let saved = true;
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    for (const key of keys) if (data?.[key] > 0 && Number.isFinite(data[key])) times[key] = data[key];
  } catch { saved = false; }
  const nightKey='doudou.newyear.2027';
  const wishes=['新的一年，愿你每天都有人等你回家','愿你所盼的，都像花火一样盛开','岁岁有陪伴，朝朝有欢喜'];
  let nights=[], stored=true;
  try {
    const data=JSON.parse(localStorage.getItem(nightKey));
    if(Array.isArray(data))nights=data.filter(item=>item&&/^data:image\/jpeg;base64,/.test(item.src)&&typeof item.text==='string').slice(0,3);
  } catch { stored=false }
  function saveNights(){
    try{localStorage.setItem(nightKey,JSON.stringify(nights));stored=true}
    catch{stored=false}
  }
  function capture(){
    const c=document.createElement('canvas'), game=document.getElementById('game');
    const ratio=1440/Math.max(game.clientWidth,game.clientHeight);
    c.width=Math.round(game.clientWidth*ratio);c.height=Math.round(game.clientHeight*ratio);
    try{
      const ctx=c.getContext('2d');
      if(window.captureNight(ctx,c.width,c.height)===false)throw Error('not ready');
      const num=(wishes.indexOf(nights[0]?.text)+1)%wishes.length;
      const photo={src:c.toDataURL('image/jpeg',.9),time:Date.now(),text:wishes[num]};
      nights=[photo,...nights.slice(0,2)];
      saveNights();
      return photo;
    }catch{
      window.toast('等夜空亮起来，再拍一张吧');
      return null;
    }
  }

  const dialog = document.createElement('dialog');
  dialog.id = 'memoryBook';
  dialog.setAttribute('aria-labelledby', 'memoryTitle');
  dialog.innerHTML = `
    <header><h2 id="memoryTitle"></h2><button type="button" class="mb-close" aria-label="关闭相册">×</button></header>
    <div class="mb-content"></div>`;
  const shot = document.createElement('button');
  shot.type = 'button';
  shot.id = 'memoryPreview';
  shot.hidden = true;
  shot.innerHTML = '<img alt=""><span></span>';
  const flash = document.createElement('div');
  flash.id = 'memoryFlash';
  document.body.append(dialog, shot, flash);
  const content = dialog.querySelector('.mb-content');
  const title = dialog.querySelector('h2');
  const close = dialog.querySelector('button');
  let timer;
  close.onclick = () => dialog.close();
  dialog.addEventListener('click', e => {
    if (e.target.closest('button')) window.dogSound.play('click');
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    }
  });

  function stamp(time) {
    const d = new Date(time);
    return [d.getFullYear(), d.getMonth()+1, d.getDate()].map(v => String(v).padStart(2, '0')).join('.');
  }

  function grid(focus) {
    title.textContent = '豆豆的相册';
    const count = Object.keys(times).length;
    const visibleKeys=keys.filter(key=>key!=='disc'||times.disc);
    const note = !saved ? '当前浏览器无法存档，请下载留念' :
      count === visibleKeys.length ? '每个小瞬间都收集到啦！' : '点相机，收集豆豆的小动作';
    content.innerHTML = `<section class="mb-wishes" hidden><h3>2027 新年明信片 <small></small></h3><div></div></section>
      <div class="mb-progress"><span>${note}</span><b>${count} / ${visibleKeys.length}</b></div><div class="mb-grid"></div>`;
    const shelf=content.querySelector('section');
    shelf.hidden=!nights.length;
    shelf.querySelector('small').textContent=stored?'保留最近 3 张':'临时保存，请下载';
    for(const item of nights){
      const btn=document.createElement('button');
      const img=new Image();img.src=item.src;img.alt='编辑新年祝福';
      btn.append(img);
      btn.onclick=()=>edit(item);
      shelf.querySelector('div').append(btn);
      if(focus===item)btn.focus();
    }
    const wrap = content.querySelector('.mb-grid');
    for (const key of [...visibleKeys].sort((a,b) => (times[b] || 0) - (times[a] || 0))) {
      const cell = document.createElement('button');
      const [caption, hint] = poses[key];
      if (times[key]) {
        cell.innerHTML = `<img alt="" src="${window.pic(key)}"><span>${caption}</span>`;
        cell.onclick = () => detail(key);
      } else {
        cell.disabled = true;
        cell.innerHTML = `<div class="mb-empty"><svg viewBox="0 0 32 32" width="32" fill="currentColor" aria-hidden="true"><ellipse cx="5" cy="13" rx="3.4" ry="4.6"/><ellipse cx="12" cy="7" rx="3.3" ry="4.8"/><ellipse cx="21" cy="7" rx="3.3" ry="4.8"/><ellipse cx="27" cy="13" rx="3.4" ry="4.6"/><path d="M6 23 Q16 4 26 23 C29 31 21 29 16 28 C10 29 3 31 6 23"/></svg></div><span>${hint}</span>`;
      }
      wrap.append(cell);
      if (focus === key) cell.focus();
    }
  }

  function detail(key) {
    const caption = poses[key][0], date = stamp(times[key]);
    title.textContent = caption;
    content.innerHTML = `<figure><img alt="${caption}" src="${window.pic(key)}"><figcaption>豆豆在家 <time>${date}</time></figcaption></figure>
      <div class="mb-actions"><button>返回相册</button><button>下载明信片</button></div>`;
    const [back, download] = content.querySelectorAll('button');
    back.onclick = () => grid(key);
    back.focus({preventScroll:true});
    content.scrollTop = 0;
    const img = content.querySelector('img');
    download.disabled = true;
    img.onload = () => { download.disabled = false; };
    if (img.complete && img.naturalWidth) download.disabled = false;
    download.onclick = () => {
      const a = document.createElement('a');
      const c = document.createElement('canvas');
      c.width = img.naturalWidth + 88;
      c.height = img.naturalHeight + 218;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fffaee';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 44, 44);
      ctx.fillStyle = '#623a24';
      ctx.font = 'bold 51px sans-serif';
      ctx.fillText(caption, 60, c.height-70);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#9a6a43';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText('豆豆在家   ·   ' + date, c.width-60, c.height-74);
      try {
        a.href = c.toDataURL('image/jpeg', 0.95);
        a.download = '豆豆在家-' + caption + '-' + date + '.jpg';
      } catch {
        a.href = img.src;
        a.download = '豆豆-' + caption + '.webp';
        download.textContent = '下载原图';
      }
      a.click();
    };
  }

  function paintCard(canvas,photo,text){
    const w=photo.naturalWidth,h=photo.naturalHeight;
    const side=Math.min(w,h), frame=Math.round(side*.022);
    const footer=Math.round(side*.236), cx=w/2+frame;
    canvas.width=w+frame*2;canvas.height=h+footer+frame*2;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff1cd';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(photo,frame,frame);
    const y=h+frame;
    const bg=ctx.createLinearGradient(0,y,0,y+footer);
    bg.addColorStop(0,'#301b38');bg.addColorStop(1,'#4d2238');
    ctx.fillStyle=bg;ctx.fillRect(frame,y,w,footer);
    ctx.fillStyle='#ffd581';ctx.textAlign='center';ctx.textBaseline='middle';
    const yearSize=side*.061;
    ctx.font='bold '+yearSize+'px Georgia,serif';
    ctx.fillText('2027',cx,y+footer*.27);
    for(const sign of [-1,1]){
      ctx.save();
      ctx.translate(cx,y+footer*.27);ctx.scale(sign*side,side);
      ctx.fillRect(.114,0,.095,.0015);
      ctx.beginPath();ctx.moveTo(.089,-.012);ctx.lineTo(.095,0);ctx.lineTo(.089,.012);ctx.lineTo(.083,0);ctx.fill();
      ctx.restore();
    }
    const font=side*.05;
    ctx.fillStyle='#fff6da';ctx.font='bold '+font+'px "PingFang SC","Microsoft YaHei",sans-serif';
    const max=w*.915;
    const chars=Array.from(text);
    const lines=ctx.measureText(text).width<=max ? [text] :
      [chars.slice(0,Math.ceil(chars.length/2)).join(''),chars.slice(Math.ceil(chars.length/2)).join('')];
    lines.forEach((line,i)=>ctx.fillText(line,cx,y+footer*(lines.length===1 ? .672 : .56+.257*i),max));
  }
  function edit(item){
    title.textContent='寄给 2027 的你';
    content.innerHTML=`<canvas class="mb-card" aria-label="新年明信片预览"></canvas>
      <label class="mb-edit">写下祝福<input type="text" autocomplete="off" maxlength="30" placeholder="新年快乐，万事顺意"></label>
      <div class="mb-actions"><button>返回相册</button><button disabled>下载明信片</button></div>`;
    const [back,download]=content.querySelectorAll('button');
    const input=content.querySelector('input'),canvas=content.querySelector('canvas');
    input.value=item.text;
    const img=new Image();
    function draw(){paintCard(canvas,img,input.value.trim()||input.placeholder)}
    img.onload=()=>{draw();download.disabled=false};
    img.src=item.src;
    input.oninput=()=>{item.text=input.value;if(img.naturalWidth)draw()};
    input.onchange=()=>{saveNights();if(!stored)title.textContent='请下载保存明信片'};
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)input.blur()};
    back.onclick=()=>grid(item);
    back.focus({preventScroll:true});content.scrollTop=0;
    download.onclick=()=>{
      const a=document.createElement('a');
      a.href=canvas.toDataURL('image/jpeg',.96);
      a.download='豆豆的新年花火-2027-'+stamp(item.time)+'.jpg';a.click();
    };
  }

  function open(key) {
    shot.hidden = true;
    if (nights.includes(key)) edit(key);
    else if (times[key]) detail(key);
    else grid();
    if (!dialog.open) dialog.showModal();
    content.scrollTop = 0;
  }

  function snap(key,writeCard=false) {
    const scene=key;
    if (!keys.includes(key)&&scene!=='night') return;
    const night=scene==='night'?capture():null;
    if(scene==='night'&&!night)return;
    window.dogSound.play('photo');
    if(night&&writeCard){open(night);return}
    const repeat = !!times[key];
    if(!night){
      times[key] = Date.now();
      try {
        localStorage.setItem(storageKey, JSON.stringify(times));
        saved = true;
      } catch { saved = false; }
    }
    shot.classList.toggle('mb-night',!!night);
    shot.querySelector('img').src = night?.src||window.pic(key);
    shot.querySelector('span').textContent = night ? (stored?'写张贺卡':'临时保存 · 查看') :
      saved ? (repeat ? '已更新 · 查看' : '已收藏 · 查看') : '临时保存 · 查看';
    shot.onclick = () => open(night||key);
    shot.style.top=Math.ceil(document.getElementById('tools').getBoundingClientRect().bottom+15)+'px';
    clearTimeout(timer);
    shot.hidden = false;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      flash.animate([{opacity:.52},{opacity:0}], 300);
      shot.animate([{opacity:0, transform:'translateY(-12px) rotate(8deg) scale(.8)'},{opacity:1, transform:'rotate(3deg)'}], 240);
    }
    timer = setTimeout(() => { shot.hidden = true; }, 2800);
  }
  window.album = {open: () => open(), snap};
})();
