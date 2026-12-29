(() => {
'use strict';
const $ = id => document.getElementById(id);
const stage = $('stage'), frame = $('frame'), img = $('scene'), game = $('game'), actions = $('actions');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pic = window.pic = key => window.embedded?.[key] || 'assets/' + key + '.webp';
const sound = key => window.dogSound.play(key);
const clamp = (v,a,b) => Math.max(a,Math.min(v,b));
const pick = arr => arr[Math.floor(Math.random()*arr.length)];
function get(key,def) {
  try {return localStorage.getItem('doudou.'+key) ?? def} catch {return def}
}
function save(key,v) {
  try {localStorage.setItem('doudou.'+key,v)} catch {}
}
// The nose is the reference point for petting, toy landings and portrait framing.
const scenes = {
  snooze:[.56,.674,'豆豆枕着沙发睡着了'],rub:[.51,.41,'豆豆眯着眼让你挠下巴'],
  left:[.377,.447,'豆豆往左看'],right:[.589,.456,'豆豆往右看'],
  shake:[.5,.50,"豆豆举起软软的爪子"],night:[.49,.63,"豆豆和你一起看新年烟花"],
  home:[.497,.525,'豆豆把两只前爪搭在沙发上'], blink:[.497,.525,'豆豆眯起眼睛'],
  pet:[.5,.525,'豆豆眯着眼享受摸摸头'], wag:[.522,.51,'听到零食袋，豆豆歪着头'],
  lick:[.498,.53,'豆豆舔了舔鼻子'], chin:[.56,.674,'豆豆把下巴搁在沙发沿上'],
  lap:[.5,.705,'豆豆把脑袋钻进膝盖之间'], snug:[.502,.703,'豆豆闭上眼睛贴着你'],
  play:[.475,.427,'豆豆在骨头旁边抬头看你'], foot:[.497,.651,'豆豆抱住你的脚'],
  bone:[.48,.4,'豆豆叼起骨头'], catch:[.485,.368,'豆豆跃起来接住球'],
  away:[.458,.338,'豆豆背对你走进小窝'], bed:[.54,.39,'豆豆在灰色窝里坐着看你'],
  sleep:[.546,.711,'豆豆蜷在窝里睡着了'], come:[.545,.421,'豆豆跑出窝来迎接你']
};
const directLap=window.name==='doudou-lap'||location.hash==='#lap';
const photos = {};
for (const key of Object.keys(scenes)){
  const image = photos[key] = new Image();
  if(!directLap||['lap','snug','home'].includes(key))image.src=pic(key);
}
let pose='home', mode='home', timers=[], points=Number(get('points',62))||62, audible=get('audio','0')==='1';
let toastTimer, lastReward=-Infinity, idleTime=Date.now();
const later = (delay,fn) => timers.push(setTimeout(fn,delay));
const pause = () => {timers.forEach(clearTimeout);timers=[]};
const center = (u=scenes[pose][0],v=scenes[pose][1]) => [box.x+box.w*u,box.y+box.h*v];
// Do not delay the first close-up. Once it is visible, give the two
// petting reactions a head start before the player returns to the sofa.
const sofaPets=['rub','pet'];
if(directLap&&!navigator.connection?.saveData){
  window.addEventListener('load',()=>{
    for(const key of sofaPets)if(!photos[key].src){
      photos[key].fetchPriority='low';
      photos[key].src=pic(key);
    }
  },{once:true});
}
let originalScenesReady=!directLap;
function loadOriginalScenes(){
  if(originalScenesReady)return;
  originalScenesReady=true;
  for(const key of Object.keys(photos))if(!photos[key].src){
    photos[key].fetchPriority=sofaPets.includes(key)?'high':'low';photos[key].src=pic(key)
  }
}
if(directLap)audible=getMainSound();
function getMainSound(){
  try{return localStorage.getItem('dd3.sound')==='1'}catch{return false}
}
const lap=makeLap(frame,photos,window.dogSound,reduced,(closed,live)=>{
  if(mode!=='lap')return;
  const key=closed?'snug':'lap';
  if(!live){show(key,170);return}
  pose=game.dataset.pose=key;
  img.src=pic(key);img.alt=scenes[key][2]
});
let box={};
function layout(){
  const W=game.clientWidth,H=game.clientHeight,ratio=W/H;
  const narrow=ratio<.8;
  const sofa=['home','pet','blink','wag','lick','shake','chin','lap','snug','left','right','snooze','rub'].includes(pose);
  const focus=scenes[pose][0];
  let h=H,w=H*1.6,x=0,y=0;
  if(narrow){
    h=Math.min(H*.96,W*(['lap','snug','chin','snooze'].includes(pose)?1.46:1.79));
    w=h*1.6;
    y=(H-h)*(ratio>.59 ? .06 : .42);
    const portraitCenters={shake:.446,left:.463,right:.507,chin:.529,snooze:.529,sleep:.524,play:.45,bone:.47};
    x=W/2-w*(portraitCenters[pose] ?? (sofa ? .493 : focus));
  }else{
    h=Math.max(H*(sofa?1.095:1.008),Math.min(W/1.6,H*(sofa?1.15:1.065)));
    w=Math.max(W,h*1.6);
    // Avoid stretching on very wide screens.
    w=Math.min(w,h*1.78);
    x=(W-w)/2;
    y=sofa?H-h-2:(H-h)*.48;
  }
  if(pose==='night'){
    h=clamp(W/1.6,H,H*1.42);w=h*1.6;
    x=(W-w)/2;y=(H-h)*.58;
  }
  if(mode==='lap'){
    h=Math.min(H*1.02,W*1.365);
    if(W>H*1.6)h=H*.98;
    w=h*1.6;x=(W-w)/2;y=(H-h)*.443;
    if(H<490&&W>H)y-=H*.085;
    lap.resize(w,h,x,y)
  }
  box={w,h,x,y};
  if(pose==='catch'){
    const [cx,cy]=center(.485,.467),d=Math.max(48,h*.158);
    Object.assign($('offer').style,{left:cx+'px',top:cy+'px',width:d+'px',height:d+'px'});
  }
  Object.assign(frame.style,{width:w+'px',height:h+'px',left:x+'px',top:y+'px'});
  const feather=h<H?'to bottom':w<W?'to right':'';
  const fade=feather?'linear-gradient('+feather+',transparent,#000 6%,#000 94%,transparent)':'';
  frame.style.maskImage=fade;
  stage.style.backgroundImage=feather?'url("'+pic(pose)+'")':'';
  stage.classList.toggle('soft',!!feather);
  positionText();
}
function positionText(){
  const W=game.clientWidth,H=game.clientHeight;
  const [sx,sy]=center(.612,.257);
  const [lx,ly]=center(.353,.29);
  let tx=sx+H*.016,ty=sy;
  if(W/H<.96){
    tx=W-$('talk').offsetWidth-W*.06;
    ty=Math.max($('profile').getBoundingClientRect().bottom+H*.046,box.y+box.h*.107);
  } else if (mode==='chin'||pose==='foot') {
    tx=box.x+box.w*.665; ty=box.y+box.h*.31;
  } else if(mode==='bed') {
    tx=box.x+box.w*.65;ty=box.y+box.h*.22;
  }
  $('talk').style.left=clamp(tx,12,W-$('talk').offsetWidth-20)+'px';
  $('talk').style.top=ty+'px';
  $('rays').style.left=Math.max(lx,game.clientWidth*.12)+'px';
  $('rays').style.top=ly+'px';
  $('rays').style.opacity=+(pose==='home' && mode==='home' && W/H>.58);
}
function say(text,heart=true){
  if(mode==='lap'||mode==='pet')text='';
  if(text===$('line').textContent && $('talk').style.opacity==='1')return;
  $('line').textContent=text;
  $('bubble').lastElementChild.style.display=heart?'':'none';
  $('talk').style.opacity=+!!text;
  positionText();
  if(!reduced&&text) $('talk').animate([{scale:'.92'},{scale:'1'}],{duration:240,easing:'ease-out'});
}
function show(key,ms=255){
  if(pose===key)return;
  img.onload=img.onerror=null;
  stage.querySelector(':scope > img')?.remove();
  pose=key;
  $('still').replaceChildren();
  const before=img.cloneNode();
  before.removeAttribute('id');
  before.alt='';
  // Let the outgoing photograph fade over the new frame.
  if(!reduced && ms>0 && img.naturalWidth){
    const r=frame.getBoundingClientRect();
    Object.assign(before.style,{width:r.width+'px',height:r.height+'px',position:'absolute',left:r.x+'px',top:r.y+'px',zIndex:2});
    stage.append(before);
    const fade=()=>{
      img.onload=img.onerror=null;
      const transition=before.animate([{opacity:1},{opacity:0}],{duration:ms,easing:'ease-in-out'});
      transition.onfinish=()=>before.remove();
    };
    if(photos[key]&&!photos[key].naturalWidth){
      // Keep the last clear pose until the next image actually arrives.
      img.onload=fade;
      img.onerror=()=>{img.onload=img.onerror=null;img.src=before.src;before.remove()};
    }else fade();
  }
  img.alt=scenes[key][2];
  img.src=pic(key);
  stage.setAttribute('aria-label',key==='catch'&&mode==='disc'?'豆豆叼着飞盘，按住拔河，松手再扔':scenes[key][2]+(key==='catch'?'，拿球再扔':'，轻触互动'));
  game.dataset.pose=key;
  layout();
}
function start(next){
  pause();
  cancelAll();
  if(next!=='play')bubbles.reset();
  if(mode==='night'&&next!=='night')wishes.set(false);
  idleTime=Date.now();
  if(mode==='night'||next==='night')$('toast').classList.remove('show');
  $('effects').replaceChildren();
  if(next!=='lap')loadOriginalScenes();
  mode=game.dataset.mode=next;
  lap.activate(mode==='lap');
  photoDisc.change(next);
  $('breath').hidden=true;
  actions.replaceChildren();actions.hidden=true;
  for(const b of $('dock').children){
    const selected=b.dataset.act===next;
    b.setAttribute('aria-pressed',String(selected));
    if(b.dataset.act==='lap')b.lastChild.nodeValue=selected?'回沙发':'贴贴';
    if(b.dataset.act==='bed')b.lastChild.nodeValue=selected?'唤回来':'回窝';
    if(b.dataset.act==='play')b.lastChild.nodeValue=selected?'回沙发':'陪玩';
  }
}
function options(...items){
  actions.replaceChildren();
  for(const [label,fn,icon,primary,toyKind] of items){
    const b=document.createElement('button');
    b.className='small-action'+(primary?' primary':'');
    if(icon!==null&&icon!==undefined){
      const i=new Image();i.src=pic('i'+icon);i.alt='';b.append(i);
    }
    b.append(label);
    if(toyKind)b.dataset.toy=toyKind;
    b.onclick=e=>{if(toyKind&&e.detail)return;sound('click');fn()};
    actions.append(b);
  }
  actions.hidden=!items.length;
}
window.toast = text => {
  clearTimeout(toastTimer);
  $('toast').textContent=text;
  $('toast').classList.add('show');
  toastTimer=setTimeout(()=>$('toast').classList.remove('show'),1700);
};
function update(){
  $('lvl').textContent='Lv. '+(1+Math.floor(points/100));
  $('fill').style.width=(points%100)+'%';
  $('affinity').textContent='亲密度  '+$('lvl').textContent+'  ·  '+points%100+' / 100';
}
function reward(amount=4){
  if(Date.now()-lastReward<650)return;
  lastReward=Date.now();

  points+=amount;
  save('points',points);
  update();
}
function particle(x,y,delay=0,type='love'){
  if(reduced||type!=='z'||$('effects').childElementCount)return;
  const el=document.createElement('div');
  el.className='particle';
  if(type==='z'){el.textContent='Z';el.classList.add('zzz')}
  else el.innerHTML='<svg width="100%" height="100%"><use href="#'+type+'"/></svg>';
  Object.assign(el.style,{left:x+'px',top:y+'px',fontSize:(17+Math.random()*16)+'px'});
  $('effects').append(el);
  const dx=(Math.random()-.5)*105,dy=70+Math.random()*85;
  el.animate([{opacity:0,translate:'0 0',scale:.3},{opacity:1,offset:.18,scale:1.05},{opacity:0,translate:dx+'px -'+dy+'px',rotate:dx+'deg',scale:.8}],{duration:type==='z'?2500:1280,delay,fill:'both',easing:'ease-out'}).onfinish=()=>el.remove();
}
function burst(x,y,n=5){
  for(let i=0;i<n;i++) particle(x+(Math.random()-.5)*65,y+(Math.random()-.5)*25,i*95,i%4===3?'paw':'love');
}
function sofa(text='摸摸我嘛～'){
  start('home'); show('home'); say(text);
}
function pet(x,y){
  if(mode==='lap'){lap.pet();reward();return}
  start('pet');show('pet',165);say('');
  reward(4);sound('pet');
  settle();
}
function settle(){
  pause();
  later(2150,()=>show('blink',175));
  later(2600,()=>sofa(''));
}
function chin(){
  start('chin');show('chin');say('借我靠一下～');sound('sniff');reward(4);
  sparks(...center(.71,.58),2);
  options(['抬起头',()=>sofa('嗯？叫我呀～'),0]);
  doze();
}
function doze(){
  pause();
  later(3350,()=>say(''));
  later(7300,()=>{
    if(mode==='chin'&&!contacts.size){
      show('snooze',590);
      audio.impact('snore',.28,.5);
    }
  });
}
function cuddle(){
  if(mode==='lap'){sofa('');return}
  start('lap');show('lap',directLap&&pose==='home'?0:280);say('');
  reward(6);
}
function kennel(){
  if(mode==='bed'){call();return}
  start('bed');show('away');say('我回窝啦～',false);sound('click');reward(3);
  later(1620,()=>{show('bed',230);say('在这儿等你～')});
  bedOptions();
}
function bedOptions(){
  options(['哄睡',sleep,5],['叫豆豆',call,0,true]);
}
function sleep(){
  start('bed');show('sleep',450);say('晚安呀～');sound('sleep');reward(5);
  options(['陪它呼吸',breathe,3],['叫豆豆',call,0,true]);
  later(3100,()=>say(''));
}
function breathe(){
  pause();let count=0;
  say('');
  $('breath').hidden=false;
  options(['结束呼吸',sleep],['叫豆豆',call,0,true]);
  const cycle=()=>{
    $('phase').textContent='慢慢吸气 · '+(++count)+'/3';
    later(4000,()=>$('phase').textContent='轻轻呼气 · '+count+'/3');
    later(10000,()=>{if(count<3)cycle();else{reward(8);sleep();say('陪你慢慢放松～');starlight('heart',...center(.54,.56))}});
  };
  cycle();
}
function call(){
  start('call');show('come',185);say('来啦！');sound('call');reward(5);
  burst(...center(.56,.5),3);
  later(1550,()=>sofa('想我了嘛～'));
}
// Keep scene transitions independent of pointer capture: a captured finger
// may change what the dog is doing without losing the rest of the gesture.
const contacts=new Map(), grip=makeTouch($('touch'),reduced);
let pinch=null;
const audio=window.dogSound;
let toss=null, lastVibe=-Infinity, lastLine=-Infinity, warm=0, lastGift=-Infinity, lastNose=-1000;
let keepsakes=get('lights','').split(',').filter(k=>['paw','heart','spark'].includes(k)).slice(-3);
function lantern(){
  $('lantern').dataset.lit=keepsakes.length;
  $('lantern').setAttribute('title',keepsakes.length?'去看刚才攒下的烟花':'去窗边画烟花');
}
lantern();
let starTime=-Infinity;
function starlight(kind,x,y){
  if(mode==='night'||performance.now()-starTime<1050)return;
  starTime=performance.now();
  keepsakes.push(kind);
  if(keepsakes.length>3)keepsakes.shift();
  save('lights',keepsakes.join(','));
  lantern();
  if(reduced)return;
  const r=$('lantern').getBoundingClientRect(),dx=r.left+18-x,dy=r.top+r.height/2-y;
  const el=document.createElement('div');
  el.className='lantern-spark';
  el.style.left=x+'px';el.style.top=y+'px';
  el.innerHTML=kind==='spark'?'✦':'<svg width="22" height="22"><use href="#'+(kind==='heart'?'love':'paw')+'"/></svg>';
  $('air').append(el);
  el.animate([{opacity:0,transform:'scale(.55)'},{opacity:1,offset:.19},
    {transform:'translate('+dx*.45+'px,'+(dy*.56-54)+'px) scale(1.1)',offset:.55},
    {opacity:.8,transform:'translate('+dx+'px,'+dy+'px) scale(.36)'}],
    {duration:930,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>{
      el.remove();if(mode!=='night')$('lantern').animate([{scale:1},{scale:1.12},{scale:1}],270);
    };
}
function tick(strength=6){
  const now=performance.now();
  if($('haptic').checked && now-lastVibe>228 && navigator.vibrate){
    try{navigator.vibrate(strength)}catch{}
    lastVibe=now;
  }
}
function pointIn(x,y){return [(x-box.x)/box.w,(y-box.y)/box.h]}
function zone(x,y){
  const [a,b]=pointIn(x,y),[nx,ny]=scenes[pose];
  if(pose==='sleep')return 'sleep';
  const near=(u,v,w,h)=>Math.hypot((a-u)/w,(b-v)/h)<1;
  if(pose==='shake'&&near(.325,.49,.07,.145))return 'high';
  if(pose==='play'&&near(.305,.66,.077,.105))return 'bone';
  if(['home','pet','blink','lick','wag','shake'].includes(pose)){
    if(near(.657,.52,.071,.14))return 'tail';
    if(near(.603,.76,.066,.096)||near(.367,.76,.064,.094))return 'paw';
  }
  if(pose==='bed'&&near(.3,.55,.076,.09))return 'tail';
  if((pose==='play'||pose==='catch'||pose==='bone')&&near(.705,.2,.096,.15))return 'tail';
  if(near(nx,ny,.031,.044))return 'nose';
  const wide=mode==='chin';
  if(near(nx-(wide ? .144 : .087),ny-.22,wide ? .085 : .057,.12)||near(nx+(wide ? .144 : .087),ny-.22,wide ? .085 : .057,.12))return 'ear';
  if(near(nx,ny-.044,wide ? .24 : .145,wide ? .31 : .246))return Math.abs(a-nx)>.052&&b>ny-.092?'cheek':'fur';
  if(near(nx,ny+.148,.157,.17))return 'belly';
  return 'air';
}
function react(text,force=false){
  if(force||performance.now()-lastLine>1000){
    say(text);lastLine=performance.now();
  }
}
function sparks(x,y,n=3){
  const [nx,ny]=center();
  const s=Math.min(innerWidth*.39,box.h*(mode==='chin' ? .29 : .195));
  if(y>ny-box.h*.31&&y<ny+box.h*.17&&Math.abs(x-nx)<s){
    x=nx+(x<nx?-s:s);
  }
  burst(clamp(x,35,innerWidth-35),clamp(y-21,90,innerHeight-45),Math.min(n,3));
}
function awake(){
  return ['home','pet','paw','tail','chin','call'].includes(mode);
}
function petPose(kind){
  if(!awake())return;
  if(kind==='tail'){show('wag',115);return}
  if(kind==='paw'||kind==='high'){show('shake',140);return}
  if(kind==='nose'||kind==='air')return;
  if(mode==='chin'&&kind==='cheek'){show('chin',210);return}
  mode=game.dataset.mode='pet';
  show(kind==='cheek'||kind==='belly'?'rub':'pet',135);
  for(const b of $('dock').children)b.setAttribute('aria-pressed',String(b.dataset.act==='pet'));
}
function releasePose(k){
  if(contacts.size||toss!==null||toys.busy())return;
  if(mode==='lap')return;
  else if(mode==='play'&&['bone','catch'].includes(pose)){
    later(1080,()=>{if(!contacts.size&&!toys.busy()){show('play');say('')}});
  }else if(awake()){
    if(mode==='chin'&&(pose==='chin'||pose==='snooze')){doze();return}
    if(pose==='shake')later(k==='high'?1380:3600,()=>sofa('再击个掌？'));
    else if(pose==='pet'||pose==='rub')settle();
    else later(1660,()=>sofa(pick(['再摸摸耳朵～','我在呢～','碰碰小爪子？'])));
  }
}
const phrases={
  ear:['耳朵痒痒的～','再挠两下嘛～','就是这里！'],
  fur:['好舒服呀～','再顺顺毛～','我眯一会儿～'],
  paw:['来，击个掌！'],high:['啪！说好啦～','击掌成功！'],tail:['尾巴藏不住啦～','小卷卷被发现啦！'],
  cheek:['脸蛋软乎乎～','再揉一揉～'],nose:['鼻尖凉凉的～'],belly:['暖暖的～','趴一会儿～']
};
function greet(g){
  const {kind:k,x,y}=g;
  if(k==='sleep'){
    audio.impact('snore',.36,x/innerWidth);particle(x,y,0,'z');return;
  }
  if(k==='air'){
    particle(x,y,0,'paw');
    if(awake()&&mode!=='chin'&&y<innerHeight*.61){
      pause();show(x<innerWidth*.5?'left':'right',125);
      react('我看见啦～');
    }
    return;
  }
  if(awake())pause();
  if(k==='nose'){
    audio.play('sniff');tick();particle(x,y);
    return;
  }
  const high=k==='high';
  if(high){tick(11);audio.impact('heart',.92,x/innerWidth);starlight('paw',x,y)}
  else if(k==='paw')sound('call');
  if(contacts.size===1)petPose(k);
  if(!high&&contacts.size>1){
    react('两边一起揉～',true);
    if(awake())show('blink',110);
  }else react(pick(phrases[k]||phrases.fur),high||k==='paw');
  sparks(x,y,high?5:1);reward(high?6:2);
}
function tipDown(id,x,y,p){
  const now=performance.now(),kind=zone(x,y);
  const g={id,x,y,kind,start:now,t:now,base:[x,y],lastDust:now,lastSpeak:now,dist:0,turns:0,dx:0,angle:0,arc:0,pressure:p};
  contacts.set(id,g);
  if(contacts.size===2&&awake()){
    const [a,b]=contacts.values();
    const span=Math.hypot(a.x-b.x,a.y-b.y);
    if(span>65&&![a.kind,b.kind].includes('air'))pinch={a,b,span,closed:false};
  }
  grip.set(id,x,y,kind,0,p);
  audio.touch(id,kind==='high'?'paw':kind==='cheek'?'fur':kind,0,p,x/innerWidth);
  greet(g);
  g.hold=setTimeout(()=>{
    if(g.dist>36||kind==='sleep'||kind==='air'||kind==='high'||kind==='paw'||pinch?.closed)return;
    if(contacts.size>1&&id!==contacts.keys().next().value)return;
    if(awake()&&mode!=='chin'&&pose!=='rub'&&pose!=='pet')show('blink',180);
    if(mode==='chin'){show('snooze',440);say('')}
    else react(contacts.size>1?'脸都揉圆了～':pose==='rub'?'再挠一会儿嘛～':'把头枕在你手里～',true);
    tick(7);audio.play('settle');audio.impact('heart',.31,x/innerWidth);sparks(g.x,g.y);
  },1230);
  g.purr=setInterval(()=>{
    if(document.hidden||contacts.keys().next().value!==id||performance.now()-g.t<550)return;
    if(g.kind==='sleep'||pose==='snooze'){audio.impact('snore',.32,g.x/innerWidth);return}
    if(g.kind==='air')return;
    particle(g.x+Math.random()*32-16,g.y-24);
    audio.impact('heart',.22,g.x/innerWidth);
  },1810);
}
function tipMove(g,x,y,p){
  const now=performance.now(),dx=x-g.x,dy=y-g.y,d=Math.hypot(dx,dy);
  if(d<1.1)return;
  const v=clamp(d/Math.max(6,now-g.t)/1.22,0,1);
  g.dist+=d;
  if(Math.abs(dx)>1.5&&g.dx*dx<0&&now-(g.reverse||g.start)>90){g.turns++;g.reverse=now}
  if(Math.abs(dx)>1.5)g.dx=dx;
  if(g.dist>18){
    const a=Math.atan2(dy,dx);
    if(g.hasAngle)g.arc+=Math.atan2(Math.sin(a-g.angle),Math.cos(a-g.angle));
    g.hasAngle=true;
    g.angle=a;
  }
  const k=zone(x,y);
  if(g.kind==='air'&&k!=='air'&&k!=='bone'){
    if(awake())pause();
    petPose(k);
  }
  if(mode==='pet'&&contacts.size===1&&v<.68&&now-(g.switched||g.start)>410){
    // Return to the hand on the sofa when a slow stroke changes from
    // the crown to the cheek. Don't flip poses for every crossed pixel.
    const target=k==='cheek'||k==='belly'?'rub':k==='ear'||k==='fur'?'pet':null;
    if(target&&pose!==target){show(target,213);g.switched=now}
  }
  Object.assign(g,{x,y,t:now,kind:k});
  grip.set(g.id,x,y,k,v,p);
  audio.touch(g.id,k==='cheek'?'fur':k,v,p,x/innerWidth);
  if(pinch&&contacts.size===2){
    const {a,b,span,closed}=pinch;
    const d=Math.hypot(a.x-b.x,a.y-b.y);
    if(!closed&&d<span*.65){
      pinch.closed=true;
      show('rub',135);
      const u=(a.x+b.x)/2,v=(a.y+b.y)/2;
      tick(9);audio.impact('heart',.75,u/innerWidth);
      sparks(u,v,3);starlight('heart',u,v);
      react('捏出一只糯米团～',true);
    }else if(closed&&d>span*.83){
      pinch.closed=false;
      show('blink',152);
      audio.impact('spark',.4,x/innerWidth);tick(4);
    }
    return;
  }
  if(k==='sleep'||k==='air'||mode==='night')return;
  if(now-g.lastDust>430-v*110){sparks(x,y-8,1);g.lastDust=now}
  const loop=Math.abs(g.arc)>4.6&&g.dist>117&&Math.hypot(x-g.base[0],y-g.base[1])<52;
  if((g.turns>=4||loop)&&now-lastGift>1050){
    lastGift=now;
    g.loops=(g.loops||0)+1;
    if(g.loops===1)react(loop?pick(['绕了一个圈～','画了个小甜甜圈！','圈住你啦～']):'快揉成小毛球啦～',true);
    else if(g.loops===2)say('');
    g.turns=g.arc=0;g.base=[x,y];g.hasAngle=false;
    if(awake()&&mode!=='chin')show(g.loops===1?'lick':v>.54?'pet':'blink',145);
    tick(6);sparks(x,y,g.loops===1?3:1);audio.impact('spark',.45+v*.26,x/innerWidth);reward(4);
  }else if(now-g.lastSpeak>1310){
    if(now-g.start<3300&&!g.loops)react(v>.68?'好痒呀～':pick(phrases[k]||phrases.fur));
    else if(now-g.start>4200)say('');
    if(awake()&&mode!=='chin'&&pose!=='shake'&&v>.56)show('lick',140);
    g.lastSpeak=now;reward(2);
  }
}
function tipEnd(id,cancel){
  const g=contacts.get(id);if(!g)return;
  if(pinch&&(pinch.a===g||pinch.b===g))pinch=null;
  clearTimeout(g.hold);clearInterval(g.purr);
  contacts.delete(id);audio.release(id,!cancel);grip.up(id);
  if(cancel)return;
  const held=performance.now()-g.start;
  if(g.kind==='nose'&&g.dist<20&&held<650&&!contacts.size){
    const now=performance.now();
    if(mode==='chin'||(now-lastNose<700&&awake()))cuddle();
    else if(awake())chin();
    else if(mode==='bed'&&pose==='bed')call();
    else if(mode==='feed')serve('treat');
    else react('小鼻子碰一下～',true);
    lastNose=now;return;
  }
  if(held>370&&g.kind!=='air'&&g.kind!=='sleep'){
    const energy=clamp(held/1900+g.dist/900,.2,.9);
    audio.impact('heart',energy,g.x/innerWidth);tick(4);
    if(g.dist>38||held>930){sparks(g.x,g.y,2);starlight('heart',g.x,g.y)}
  }
  releasePose(g.kind);
}
function optToy(kind,label,icon,primary){
  return [label,()=>serve(kind),icon,primary,kind];
}
function feed(){
  if(mode==='feed'){serve('treat');return}
  start('feed');show('wag',159);say('饼干拖给我～',false);sound('sniff');
  options(optToy('treat','递给豆豆',2,true),['收起来',()=>sofa('那就摸摸头～')]);
}
function playOptions(){
  options(['伸伸脚',foot],optToy('bone','递骨头',2),optToy('ball','丢小球',4,true));
}
function play(){
  if(mode==='play'){sofa('玩得好开心～');return}
  start('play');show('play',175);say('用球碰泡泡！',false);sound('call');playOptions();bubbles.play();
}
function foot(){
  start('play');show('foot',140);say('抓住你啦！');sound('lap');reward(5);
  sparks(...center());playOptions();
}
function ready(kind){
  if(kind==='treat'&&mode!=='feed')feed();
  else if(kind!=='treat'&&mode!=='play')play();
  pause();
  show(kind==='treat'?'wag':'play',110);
}
function serve(kind){
  ready(kind);
  hitBubbles=0;
  const b=actions.querySelector('[data-toy="'+kind+'"]')||$('dock');
  const r=b.getBoundingClientRect();
  say('');toys.tap(kind,r.x+r.width/2,r.y);
}
let hitBubbles=0;
const bubbles=makeBubbles({holder:$('suds'),reduced,
  face:()=>[...center(scenes[pose][0],scenes[pose][1]-.086),box.h*.145],
  pop(x,y,r,chain,byToy){
  if(byToy)hitBubbles++;
  audio.impact('bubble',Math.min(1,.082+chain*.15),x/innerWidth);
  tick(4);
  if(chain===3||hitBubbles===2&&byToy){
    starlight('spark',x,y);react('噗噗噗，连成串啦～',true);
  }
}});
const toys=makeToys({
  holder:$('air'),reduced,
  sweep:bubbles.probe,
  point:k=>k==='treat'?center(scenes[pose][0],scenes[pose][1]+.065):k==='bone'?center(.48,.455):center(.485,.461),
  floor:()=>Math.min($('dock').getBoundingClientRect().top,actions.hidden?innerHeight:actions.getBoundingClientRect().top)-6,
  impact:(k,x,y,e)=>{audio.impact(k,e,x/innerWidth);if(e>.42)tick(5)},
  catch(k,x,y,style){
    const food=k==='treat';
    show(food?'lick':k==='bone'?'bone':'catch',92);
    tick(8);reward(5);
    if(food){sound('treat');say(pick(['好香呀～','咔嚓，吃掉啦！','连渣都舔光啦～']))}
    else{audio.impact('heart',.7,x/innerWidth);say(k==='bone'?'叼给你～':hitBubbles?'啪！泡泡碎啦！':style)}
    sparks(x,y,3);
    starlight(food?'heart':'spark',x,y);
    if(k==='ball'){
      const [bx,by]=center(.485,.467);
      bubbles.spray(bx,by);
      later(1260,()=>{if(pose==='catch')say('拿球再扔吧～')});
    }
    later(food?1750:k==='ball'?8200:2460,()=>{
      if(!contacts.size&&!toys.busy()){
        show(food?'wag':'play',160);
        say(food?'还想来一块～':'再来一次？');
      }
    });
  }
});
function launchDrag(id,kind,x,y,recapture=false,fromDog=false){
  if(!recapture){ready(kind);hitBubbles=0}
  toss=id;
  say('');
  toys.begin(kind,x,y,id,fromDog);
  tick(4);audio.impact(kind,.2,x/innerWidth);
}

const wishes=makeWish({holder:$('fire'),reduced,echo(x){audio.impact('firework',.45,x/innerWidth)},burst(x,y,e,title){
  audio.impact('firework',e,x/innerWidth);tick(6);
  reward(3);warm++;
  updateShow();
  if(warm===1||warm===2&&title==='豆豆的爪印')window.toast(title);
}});
function updateShow(){
  if(mode!=='night')return;
  const [,clear,replay]=actions.children;
  clear.textContent=wishes.canRestore()?'恢复夜空':'清空夜空';
  replay.hidden=reduced;
  replay.disabled=!wishes.count();
}
function night(){
  start('night');show('night',315);wishes.set(true);
  say('');warm=0;
  options(['回家',()=>sofa('新年也要一起呀～')],
    ['清空夜空',()=>{pause();wishes.reset();warm=0;updateShow();$('toast').classList.remove('show')}],
    ['重放',()=>{pause();wishes.replay();$('toast').classList.remove('show')}],
    ['存贺卡',()=>window.album.snap('night',true),3,true]);
  updateShow();
  const first=keepsakes.slice();
  window.toast(first.length?'你和豆豆攒的星光，开花啦':'划过夜空，画一场烟花');
  first.forEach((shape,i)=>later(240+i*360,()=>{
    wishes.welcome(shape,i,first.length);
    updateShow();
    audio.impact('firework',.32,.5);
    keepsakes.shift();save('lights',keepsakes.join(','));lantern();
  }));
}
window.captureNight=(c,w,h)=>{
  if(!photos.night.naturalWidth)return false;
  const sx=w/innerWidth,sy=h/innerHeight;
  c.fillStyle='#0b1123';c.fillRect(0,0,w,h);
  if(box.w<innerWidth){
    c.save();c.filter='blur(22px)';
    c.drawImage(photos.night,-40,-40,w+80,h+80);c.restore();
  }
  c.drawImage(photos.night,box.x*sx,box.y*sy,box.w*sx,box.h*sy);
  wishes.paint(c,w,h);
};
$('lantern').onclick=night;

const photoDisc=window.makeFrisbee&&window.makePhotoDisc?.({
  game,dock:$('dock'),center,show,say,sound,reduced,pose:()=>pose,height:()=>box.h,
  prepare(){start('tease')},
  launch(){start('disc')},
  spark(x,y){burst(x+box.h*.108,y,4);tick(9)},
  home:sofa,
  finish(){reward(6);starlight('paw',...center(.59,.66))}
})||{change(){},stop(){},send(){}};
if(photoDisc.photo){
  const previous=window.pic;
  window.pic=key=>key==='disc'?photoDisc.photo(photos.catch)||previous('catch'):previous(key)
}
const guess=window.whichHand({
  photo:true,
  begin(){
    cancelAll();pause();say('');photoDisc.stop();
    if(mode!=='lap'){start('find');show('home')}
  },
  end(){
    lap.follow(null);
    if(mode!=='lap')sofa('')
  },
  follow(g,phase,t){
    if(mode==='lap'){lap.follow(g);return}
    const key=phase==='chew'?(t>.31?'lick':'blink'):g.squint>.33?'blink':
      g.paw>.5?'shake':g.lean>.54?'wag':g.look>.44?'right':g.look<-.44?'left':'home';
    if(pose!==key&&photos[key].naturalWidth)show(key,145)
  },
  project(mouth,nose,pad,lip,side){
    const [x,y]=center();
    const dir=guess.state.look;
    nose.x=x+(mode==='lap'?box.w*.078*dir:0);nose.y=y+box.h*.041*guess.state.lean;
    mouth.x=nose.x;mouth.y=nose.y+box.h*.076;
    lip.x=mouth.x+side*box.h*.049;lip.y=mouth.y-box.h*.009;
    pad.x=game.clientWidth*.5+guess.state.side*game.clientWidth*.22;
    pad.y=game.clientHeight*.685
  }
});
const dogActs={pet:()=>{if(mode==='disc')photoDisc.pet();else pet()},lap:cuddle,bed:kennel,feed,play};
const grabs=new Map();
function cancelAll(){
  clearTimeout(glanceTimer);
  lap.reset();
  bubbles.cancel();
  for(const id of contacts.keys())tipEnd(id,true);
  for(const [id,g] of grabs)if(g.type==='wish')wishes.end(id,g.x,g.y,true);
  grabs.clear();grip.reset();toys.reset();toss=null;
}
function routeDown(e){
  if(guess.active)return;
  if(e.button!==0)return;
  const preview=$('memoryPreview');
  if(preview&&!preview.hidden)preview.hidden=true;
  const id=e.pointerId,x=e.clientX,y=e.clientY,btn=e.target.closest('button');
  if(!btn&&mode==='disc'){photoDisc.pet();return}
  if(!btn&&mode==='tease')return;
  if(btn&&!btn.dataset.toy&&!btn.matches('#dock button[data-act=feed],#dock button[data-act=play]'))return;
  idleTime=Date.now();
  if(!btn&&mode==='lap'){
    e.preventDefault();stage.setPointerCapture(id);
    lap.set(id,...pointIn(x,y),e.pressure||.5);
    grabs.set(id,{type:'nest',x,y});return
  }
  let kind=btn?.dataset.toy||toys.hit(x,y),type=kind?'toy':'touch';
  const recapture=!btn&&!!kind;
  let fromDog=false;
  if(!kind&&!btn&&mode==='play'&&pose==='catch'){
    const [cx,cy]=center(.485,.467);
    if(Math.hypot(x-cx,y-cy)<=Math.max(26,box.h*.082)){
      kind='ball';type='toy';fromDog=true;
    }
  }
  if(btn&&!kind){kind=btn.dataset.act==='feed'?'treat':'ball';type='pending'}
  if(mode==='night'&&!btn)type='wish';
  if(type==='touch'&&(bubbles.probe(x,y,x,y)||mode==='play'&&zone(x,y)==='air'))type='soap';
  if(type==='touch'&&zone(x,y)==='bone'){kind='bone';type='toy'}
  if((type==='pending'||type==='toy')&&toss!==null)return;
  e.preventDefault();
  const el=btn||stage;
  el.setPointerCapture(id);
  if(type==='toy')launchDrag(id,kind,x,y,recapture,fromDog);
  else if(type==='wish')wishes.begin(id,x,y);
  else if(type==='touch')tipDown(id,x,y,e.pressure||.5);
  else if(type==='soap'){grip.set(id,x,y,'air');bubbles.breathe(id,x,y)}
  grabs.set(id,{x,y,type,kind,btn});
}
let glance=0,glanceTimer;
function follow(x,y){
  clearTimeout(glanceTimer);
  if(mode!=='feed'||pose==='lick'||toss===null)return;
  const u=(x-innerWidth*.5)/Math.min(innerWidth,innerHeight);
  const key=y>innerHeight*.65||Math.abs(u)<.165?'wag':u<0?'left':'right';
  if(key===pose)return;
  const delay=135-(performance.now()-glance);
  if(delay>0){
    glanceTimer=setTimeout(()=>follow(x,y),Math.ceil(delay));return;
  }
  glance=performance.now();show(key,100);
}
function routeMove(e){
  const id=e.pointerId,g=grabs.get(id),x=e.clientX,y=e.clientY;
  if(!g){if(e.pointerType==='mouse')stage.style.cursor=mode==='night'?'crosshair':zone(x,y)==='air'?'default':'pointer';return}
  if(g.type==='nest'){lap.set(id,...pointIn(x,y),e.pressure||.5);return}
  if(g.type==='pending'&&Math.hypot(x-g.x,y-g.y)>8){
    g.type='toy';launchDrag(id,g.kind,g.x,g.y);grabs.set(id,g);
  }
  if(g.type==='toy'){toys.move(id,x,y);follow(x,y)}
  if(g.type==='soap'||g.type==='touch'){
    bubbles.probe(g.x,g.y,x,y);g.x=x;g.y=y;
    if(g.type==='soap'){grip.set(id,x,y,'air');bubbles.breathe(id,x,y)}
  }
  if(g.type==='wish')wishes.move(id,x,y);
  if(g.type==='touch'&&contacts.has(id))tipMove(contacts.get(id),x,y,e.pressure||.5);
}
function routeEnd(e){
  const id=e.pointerId,g=grabs.get(id);if(!g)return;
  grabs.delete(id);idleTime=Date.now();
  const cancel=e.type!=='pointerup';
  if(g.type==='nest'){lap.end(id,cancel);return}
  if(g.type==='pending'&&!cancel)dogActs[g.btn.dataset.act]();
  if(g.type==='wish')wishes.end(id,e.clientX,e.clientY,cancel);
  if(g.type==='touch')tipEnd(id,cancel);
  if(g.type==='soap'){grip.up(id);bubbles.lift(id)}
  if(g.type==='toy'){
    clearTimeout(glanceTimer);
    toys.end(id,e.clientX,e.clientY,cancel);if(toss===id)toss=null;
    if(cancel&&mode==='feed'){show('wag');say('还想尝一口～')}
    if(cancel&&mode==='play')say('我在这里等球～');
  }
  if(cancel&&!contacts.size)releasePose('');
}
game.addEventListener('pointerdown',routeDown);
game.addEventListener('pointermove',routeMove);
for(const event of ['lostpointercapture','pointerup','pointercancel'])game.addEventListener(event,routeEnd);
game.addEventListener('contextmenu',e=>e.preventDefault());
for(const button of $('dock').children)button.onclick=e=>{
  if(e.detail&&['feed','play'].includes(button.dataset.act))return;
  dogActs[button.dataset.act]();
};
function interrupt(){
  cancelAll();
  if(awake())releasePose('');
}
window.addEventListener('blur',interrupt);
window.addEventListener('pagehide',interrupt);
document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
stage.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(mode==='night'){wishes.begin(99,innerWidth*.5,innerHeight*.28);wishes.end(99,innerWidth*.5,innerHeight*.28,false)}else if(mode==='play'&&pose==='catch'){
  const [x,y]=center(.485,.467);launchDrag(-1,'ball',x,y,false,true);toys.end(-1,x,y);toss=null;
}else pet()}};
$('haptic-label').hidden=typeof navigator.vibrate!=='function';
$('haptic').checked=!$('haptic-label').hidden&&get('vibe','0')==='1';
$('haptic').onchange=()=>{save('vibe',$('haptic').checked?1:0);tick()};
$('music').checked=get('music','1')==='1';
$('music').onchange=()=>{save('music',$('music').checked?1:0);audio.quiet(!$('music').checked)};
audio.quiet(!$('music').checked);

function volume(){
  window.dogSound.enable(audible);
  $('sound').setAttribute('aria-pressed',String(audible));
  $('sound').title=audible?'关闭声音':'打开声音';
  $('sound').setAttribute('aria-label',$('sound').title);
}
$('sound').onclick=()=>{audible=!audible;if(directLap){try{localStorage.setItem('dd3.sound',audible?'1':'0')}catch{}}
  else save('audio',audible?'1':'0');
  volume();sound('click');if(mode!=='lap')window.toast(audible?($('music').checked?'轻音乐和音效已开启':'音效已开启'):'已静音')};
$('camera').onclick=()=>window.album.snap(mode==='disc'&&pose==='catch'?'disc':pose);
$('album').onclick=()=>{sound('click');window.album.open()};
$('profile').onclick=()=>{sound('click');$('guide').showModal()};
$('guide').onclick=e=>{if(e.target.closest('button'))$('guide').close()};
document.addEventListener('keydown',e=>{
  if(e.repeat||document.querySelector('dialog[open]'))return;
  if(guess.active)return;
  if(e.key==='Escape')sofa();
  if(e.key==='9')photoDisc.send();
  if(e.key>='1'&&e.key<='5'&&e.key.length===1)$('dock').children[Number(e.key)-1].click();
});
function blink(){
  if(!grabs.size&&!document.hidden&&!reduced&&mode==='home'&&pose==='home'&&photos.blink.complete&&!document.querySelector('dialog[open]')){
    const eyes=photos.blink.cloneNode();
    eyes.style.maskImage='radial-gradient(ellipse 11% 9% at 49% 43%,black 63%,transparent)';
    $('still').append(eyes);
    eyes.animate([{opacity:0},{opacity:1,offset:.28},{opacity:1,offset:.69},{opacity:0}],210).onfinish=()=>eyes.remove();
  }
  setTimeout(blink,3300+Math.random()*4100);
}
setInterval(()=>{
  if(document.hidden||document.querySelector('dialog[open]'))return;
  if(pose==='sleep'&&$('breath').hidden)particle(...center(.59,.565),0,'z');
  if(pose==='snooze')particle(...center(.665,.43),0,'z');
  if(!grabs.size&&mode==='home'&&pose==='home'&&!reduced){
    const quiet=Date.now()-idleTime;
    if(quiet>42900){
      start('chin');show('chin',490);say('');
      options(['抬起头',()=>sofa('嗯？叫我呀～'),0]);
      doze();
    }else if(quiet>20800&&quiet<22750){
      show(pick(['left','right','wag']),240);say('');
      later(2500,()=>show('home',220));
    }
  }
},1950);
window.addEventListener('resize',()=>{photoDisc.stop();interrupt();grip.resize();layout();if(mode==='play')bubbles.play()});
new ResizeObserver(positionText).observe($('talk'));
update();layout();say('');volume();if(directLap)cuddle();setTimeout(blink,4500);
})();
