(() => {
  'use strict';
  const $ = q => document.querySelector(q);
  const $$ = q => [...document.querySelectorAll(q)];
  const list = JSON.parse($('#tapes').textContent);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tabs = $$('nav button');
  const size = list.length / tabs.length;
  const cover = $('#cover'), dial = $('#dial'), belt = $('#dial div');
  const reel = $('#reel'), details = $('#details');
  let group = 0, station = 0, hold, offset = 0, bounce, last = 0, suppress = 0;
  let current;
  const at = n => ((n % size) + size) % size;
  const dots = Array.from({length:size},() => $('#stations').appendChild(document.createElement('i')));
  // Only keep the current slide and its two neighbours mounted.
  function mount(){
    const active=new Set();
    for(const d of [0,-1,1]){
      const row=list[group * size+at(station + d)];
      let node = [...reel.children].find(el=>el.dataset.key===row.id);
      if(!node){
        node = document.createElement('div');
        node.className = 'slide';
        node.dataset.key = row.id;
        node.setAttribute('aria-hidden','true');
        const img = new Image();
        img.alt = '';img.draggable=false;img.decoding='async';
        img.onerror=()=>{const alt=document.createElement('span');alt.textContent=row.title;img.replaceWith(alt)};
        img.src = row.cover;
        node.append(img);reel.append(node);
      }
      active.add(node);
      node.dataset.slot = d;
    }
    for(const el of [...reel.children]) if(!active.has(el))el.remove();
    paint();
  }
  function paint(){
    const shift=reduced.matches?0:offset;
    for(const slide of reel.children){
      slide.style.transform='translate3d('+((Number(slide.dataset.slot)+shift)*100)+'%,0,0)';
    }
    belt.style.transform='translateX('+(shift*90)+'px)';
  }
  function show(){
    current = list[group * size + station];
    $('#title').textContent=current.title;
    $('#name').textContent=current.name;
    $('#tip').textContent=current.tip;
    $('#play').href = $('#start').href = cover.href = current.href;
    cover.setAttribute('aria-label','玩'+current.name);
    dial.setAttribute('aria-valuenow',station+1);
    dial.setAttribute('aria-valuetext',current.title+'，第'+(station+1)+'款，共'+size+'款');
    tabs.forEach((el,i)=>el.setAttribute('aria-pressed',group===i));
    dots.forEach((el,i)=>el.classList.toggle('on',i===station));
    mount();
    try{history.replaceState(null,'','#'+current.id)}catch{}
  }
  // Velocity is expressed in slides/second. A damped spring stops at the notch.
  function settle(speed=0){
    cancelAnimationFrame(bounce);
    if(reduced.matches){offset=0;paint();return}
    last=performance.now();
    function tick(t){
      const dt=Math.min(.024,Math.max(0,(t-last)*.001));
      last=t;
      speed+=(-310*offset-31*speed)*dt;
      offset+=speed*dt;
      if(Math.abs(speed)<.025 && Math.abs(offset)<.002){offset=0;paint();return}
      paint();bounce=requestAnimationFrame(tick);
    }
    bounce=requestAnimationFrame(tick);
  }
  function step(dir,speed=0){
    if(hold)return;
    if(dir!==0){
      station=at(station+dir);
      offset=Math.max(-1,Math.min(1,offset+dir));
      show();
    }
    settle(speed);
  }
  function pick(i){
    cancelAnimationFrame(bounce);hold=null;offset=0;
    group=Math.floor(i/size);station=i%size;
    show();
  }
  // Draw a whole set without repeats. Only the selected game goes in
  // the address, so a friend who opens it gets the very same suggestion.
  const cheerful=new Set(['doudou','g11','g13','g19','g24','g39','g44','g07']);
  const draw={};
  for(const mood of ['cheer','still']){
    const pool=list.map((game,i)=>cheerful.has(game.id)===(mood==='cheer')?i:-1).filter(i=>i>=0);
    let deck=[];
    draw[mood]=()=>{
      if(hold||details.open)return;
      const active=group*size+station;
      if(!deck.length || (deck.length===1&&deck[0]===active))deck=pool.slice();
      const available=deck.filter(i=>i!==active);
      const choice=available[Math.floor(Math.random()*available.length)];
      deck.splice(deck.indexOf(choice),1);
      pick(choice);
    };
    $('#'+mood).onclick=draw[mood];
  }
  function fromLink(){
    const hash=location.hash.slice(1),after=hash.startsWith('after-');
    if(hash==='cheer'||hash==='still'){draw[hash]();return}
    const i=list.findIndex(r=>r.id===(after?hash.slice(6):hash));
    if(i<0)pick(0);
    else pick(after?Math.floor(i/size)*size+at(i+1):i);
  }
  for(const control of [dial,cover]){
    control.addEventListener('dragstart',e=>e.preventDefault());
    control.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||hold||e.button!==0)return;
      cancelAnimationFrame(bounce);
      hold={id:e.pointerId,control,x:e.clientX,y:e.clientY,origin:offset,prev:e.clientX,t:e.timeStamp,
        scale:control===dial?Math.max(86,control.clientWidth*.63):Math.max(116,control.clientWidth),moved:false,v:0};
      suppress=0;control.setPointerCapture(e.pointerId);
    });
    control.addEventListener('pointermove',e=>{
      if(hold?.id!==e.pointerId)return;
      const dx=e.clientX-hold.x;
      if(!hold.moved&&Math.abs(dx)<6)return;
      hold.moved=true;
      const dt=e.timeStamp-hold.t;
      if(dt>=5){
        const v=1000*(e.clientX-hold.prev)/hold.scale/dt;
        hold.v=.42*hold.v+.58*Math.max(-3,Math.min(3,v));
        hold.prev=e.clientX;hold.t=e.timeStamp;
      }
      offset=Math.max(-.985,Math.min(.985,dx/hold.scale+hold.origin));
      paint();
    });
    function finish(e){
      if(hold?.id!==e.pointerId)return;
      const grip=hold;hold=null;
      if(e.type!=='pointerup'){settle();return}
      const delta=e.clientX-grip.x;
      if(!grip.moved&&Math.abs(delta)<6){
        if(control===dial)step(e.clientX<control.getBoundingClientRect().left+control.clientWidth/2?-1:1);
        else settle();
        return;
      }
      suppress=performance.now()+480;
      const velocity=e.timeStamp-grip.t>95?0:grip.v;
      const project=delta/grip.scale+.09*velocity;
      step(Math.abs(project)>.18?-Math.sign(project):0,velocity);
    }
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])control.addEventListener(ev,finish);
  }
  cover.onclick=e=>{
    if(e.detail && performance.now()<suppress){e.preventDefault();e.stopPropagation()}
  };
  tabs.forEach((el,i)=>el.onclick=()=>{
    if(i===group)step(1);
    else pick(i*size);
  });
  $('#prev').onclick=()=>step(-1);
  $('#next').onclick=()=>step(1);
  $('#mix').onclick=()=>pick((group*size+station+1+Math.floor(Math.random()*(list.length-1)))%list.length);
  const stills=$$('#shots button');
  function enlarge(target){
    for(const el of stills){
      const zoom=el===target;
      el.hidden=!!target&&!zoom;
      el.setAttribute('aria-pressed',String(zoom));
      el.setAttribute('aria-label',zoom?'还原大小':'放大'+el.firstElementChild.alt);
    }
    details.scrollTop=0;
  }
  for(const el of stills)el.onclick=()=>enlarge(el.getAttribute('aria-pressed')==='true'?null:el);
  const names = {7:'自在玩',8:'手感',9:'解压',10:'好心情',11:'轻与重'};
  const editions = $('#editions');
  // Keep the controls still while loading the selected pair of photos.
  function explain(row){
    enlarge(null);
    for(const button of editions.children){
      button.setAttribute('aria-pressed',Number(button.value)===row.volume);
    }
    $('#detailName').textContent=row.title;
    $('#how').textContent=row.how;
    $('#second').textContent=row.second;
    $$('#shots img').forEach((img,i)=>{
      img.hidden=false;
      img.onerror=()=>{img.parentElement.hidden=true};
      img.alt=row.title+'，'+(i===0?row.how:row.second);
      img.src=row.shots[i];
    });
  }
  $('#peek').onclick=()=>{
    const controls=[current,...current.past].map(row=>{
      const button=document.createElement('button');
      button.value=row.volume;
      button.textContent=names[row.volume];
      button.setAttribute('aria-label',names[row.volume]+'，'+row.title);
      button.onclick=()=>explain(row);
      return button;
    });
    editions.replaceChildren(...controls);
    explain(current);
    details.showModal();details.scrollTop=0;
  };
  $('#start').onclick=()=>details.close();
  $('#close').onclick=()=>details.close();
  details.onclick=e=>{
    const r=details.getBoundingClientRect();
    if(e.target===details&&(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom))details.close();
  };
  addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||details.open||hold||document.querySelector('main').inert)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();step(e.key==='ArrowRight'?1:-1);
    }else if(e.target===dial){
      if(e.key==='Home'||e.key==='End'){e.preventDefault();pick(group*size+(e.key==='Home'?0:size-1))}
      if(e.key==='Enter'||e.key===' '){e.preventDefault();$('#play').click()}
    }
  });
  addEventListener('pagehide',()=>{if(details.open)details.close();hold=null;offset=0;cancelAnimationFrame(bounce);paint()});
  addEventListener('hashchange',()=>{if(location.pathname.endsWith('/relax/'))fromLink()});
  fromLink();
})();
