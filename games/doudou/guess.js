// A pocket-sized scent game, driven by the same gestures in either room.
// All clocks run in playing time. Nothing is queued on a wall-clock timer.
window.whichHand=function(host){
  const {min,max,sin,cos,exp,abs,hypot,PI}=Math;
  const clamp=(v,l=0,h=1)=>min(h,max(l,v)),mix=(a,b,u)=>a+(b-a)*u;
  const ease=x=>(x=clamp(x),x*x*(3-2*x));
  const motion=matchMedia('(prefers-reduced-motion: reduce)').matches?.22:1;
  const audio=window.dogSound,art=winterHands(),button=document.createElement('button');
  button.id='biscuit';button.setAttribute('aria-label','猜哪手，和豆豆轮流藏饼干');
  button.append(art.cookie,document.createElement('span'));
  // One local preference, shared by the room and the original photos.
  // Remember the last successful hand, never a miss or a cancelled drag.
  const memory='dd3.lastPalm';
  let familiar=0;
  function recall(){
    try{
      const a=Number(localStorage.getItem(memory));
      if(abs(a)===1)familiar=a;
    }catch{}
    button.lastChild.textContent=familiar?'再猜一回':'猜哪手'
  }
  function remember(){
    familiar=side;
    try{localStorage.setItem(memory,String(side))}catch{}
  }
  recall();
  window.addEventListener('pageshow',recall);
  window.addEventListener('storage',e=>{if(e.key===memory)recall()});
  const panel=document.createElement('section');
  panel.hidden=true;panel.id='guess';panel.setAttribute('aria-label','猜猜饼干在哪只手');
  panel.innerHTML='<canvas aria-hidden="true"></canvas><div class="exchange"><button class="finish" aria-label="结束猜哪手"></button><button class="turn"></button></div><span class="line" role="status"></span><button class="choice">左手</button><button class="choice">右手</button>';
  document.body.append(button);
  (host.photo?document.getElementById('game'):document.body).append(panel);
  const canvas=panel.firstChild,c=canvas.getContext('2d'),line=panel.querySelector('.line'),turn=panel.querySelector('.turn');
  const choices=panel.querySelectorAll('.choice');
  const state={look:0,down:0,lean:0,tilt:0,peek:0,paw:0,side:1,bite:0,lick:0,joy:0,squint:0};
  const mouth={x:0,y:0},lip={x:0,y:0},nose={x:0,y:0},pad={x:0,y:0};
  let mode='',time=0,t=0,side=1,swaps=0,carried=0,turns=0;
  let w,h,s,radius,cx,hy,cy,small,frame,clock=0,drag=null;
  let recallPaw=0,greet=0,checked=0,cheek=1,autoFeed=false;
  let hiding=false,empty=0,origin=1,flip=false,heard=false,confirmed=false;
  const hands=[-1,1].map(a=>({a,x:0,y:0,closed:0,hover:0,tap:0,press:0}));
  const palm=a=>hands[a<0?0:1],aim=x=>x<cx?-1:1;
  const lastBiscuit={x:0,y:0},feedStart={x:0,y:0};
  let handoff=null;
  function measure(){
    w=innerWidth;h=innerHeight;cx=w*.5;small=w>h;
    const ratio=min(2,devicePixelRatio||1,Math.sqrt(1230000/(w*h)));
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    c.setTransform(ratio,0,0,ratio,0,0);
    s=min(w/370,h/(small?507:674),1.5);
    radius=s*94;hy=h*(small?.755:h<662?.676:.721);cy=hy+(h<662?27:58)*s;
    if(host.photo&&!small)hy+=h*.038;
    if(host.photo&&small)radius*=1.29;
    line.style.top=small?'13%':'min('+Math.round(cy+76*s)+'px, calc(100% - 78px - max(env(safe-area-inset-bottom),12px)))';
    for(let i=0;i<2;i++){
      const p=hands[i];
      p.x=cx+p.a*radius;p.y=hy;
      choices[i].style.left=(p.x-60*s)+'px';
      choices[i].style.width=(120*s)+'px';choices[i].style.top=hy-92*s+'px';
      choices[i].style.height=160*s+'px';
    }
  }
  function say(msg){
    if(msg!==line.textContent){line.hidden=!msg;line.textContent=msg}
  }
  function enter(name){
    delete panel.dataset.target;
    mode=name;panel.dataset.phase=mode;t=0;heard=false;
  }
  function startRound(reverse,invite=false,from=null){
    handoff=reverse?(from||(mode==='found'?{...lastBiscuit}:null)):null;
    recallPaw=invite&&!reverse?familiar:0;greet=0;checked=0;
    hiding=reverse;empty=carried=swaps=0;confirmed=false;drag=null;
    turn.textContent=hiding?'我来藏':'豆豆来藏';
    turn.setAttribute('aria-label',turn.textContent);
    if(hiding){
      origin=handoff&&abs(handoff.x-cx)>radius*.14?aim(handoff.x):Math.random()>.5?1:-1;
      // A dog that notices you following may return the biscuit to
      // the first hand. Watch the very last nudge rather than a timer.
      flip=(++turns%3===2);
      side=flip?origin:-origin;
      enter('hide');say('看仔细，豆豆来藏');audio.play('sniff');
    }else{
      enter('offer');say(recallPaw?'换只手逗逗它':'拖进手心，让豆豆猜');
    }
  }
  function open(){
    if(mode||button.hidden)return;
    time=0;state.paw=0;state.look=state.tilt=state.lean=0;
    for(const hand of hands)hand.closed=hand.hover=hand.tap=hand.press=0;
    recall();host.begin();
    panel.hidden=false;button.hidden=true;document.body.classList.add('guessing');
    measure();startRound(false,true);line.style.opacity='0';audio.play('cloth');
    if(host.photo)resume();
  }
  function end(){
    if(!mode)return;
    drag=null;mode='';panel.hidden=true;button.hidden=false;
    document.body.classList.remove('guessing');
    cancelAnimationFrame(frame);frame=0;host.end();recall();
    if(document.activeElement===turn)button.focus({preventScroll:true})
  }
  // Picking up the biscuit on the rug can be the first half of the
  // gesture. Transfer capture to the play surface without a second tap.
  let picking=null;
  button.addEventListener('pointerdown',e=>{
    if(e.button!==0||picking)return;
    picking={x:e.clientX,y:e.clientY,id:e.pointerId};button.setPointerCapture(e.pointerId)
  });
  button.addEventListener('pointermove',e=>{
    if(!picking||picking.id!==e.pointerId||hypot(e.clientX-picking.x,e.clientY-picking.y)<10)return;
    picking=null;open();
    if(mode==='offer')down(e,true)
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,e=>{
    if(e.pointerId===picking?.id)picking=null
  });
  button.onclick=open;panel.querySelector('.finish').onclick=end;
  turn.onclick=()=>{drag=null;startRound(!hiding);audio.play('cloth')};
  function track(x,y){
    drag.x=clamp(x,0,w);drag.y=clamp(y,0,h);
    if(mode!=='carry')return;
    preview(x,y);
    const a=aim(x);
    if(abs(x-cx)>radius*.4&&a!==carried&&y>=hy-.9*radius){
      if(carried)swaps++;
      carried=a;audio.impact('treat',.27,x/w)
    }
  }
  function hide(a){
    side=a;empty=0;
    if(carried&&carried!==side)swaps++;
    checked=swaps||familiar===-side?-side:side;
    enter('seek');say('还能换手');audio.play('cloth');
  }
  function choose(a){
    if(a!==side){
      empty=a;audio.play('sniff');palm(a).tap=1;
      say(hiding?'再看看另一只手':'它在等另一只手');return
    }
    if(confirmed)return;
    confirmed=true;empty=0;remember();
    const variant=hiding?2:swaps?1:0;
    enter('found');say('');audio.play('cloth');
    window.dispatchEvent(new CustomEvent('arcade:moment',{detail:{variant}}));
  }
  function serve(x,y,fromPalm=false){
    cheek=x===cx?side:aim(x);autoFeed=fromPalm;
    feedStart.x=x;feedStart.y=y;
    enter('bite');say('')
  }
  // The biscuit can be grabbed before the room has finished refocusing.
  // Decide on release using the *same* target the last preview showed.
  function target(x,y){
    const horizontal=abs(x-cx),high=y<hy-radius*.71;
    const central=horizontal<radius*.36;
    if(!high)return 'palm';
    const nextToMouth=hypot(x-mouth.x,y-mouth.y)<s*59;
    if(central&&(!drag?.rug||y<=nose.y+10*s||!nextToMouth))return 'nose';
    if(drag?.rug&&horizontal<radius*1.55&&y<hy-radius*.77)return 'mouth';
    if(y<=nose.y+10*s&&hypot(x-nose.x,y-nose.y)<52*s)return 'nose';
    if(nextToMouth||horizontal<radius*.87&&y<hy-radius*1.12)return 'mouth';
    return central?'nose':'palm'
  }
  function preview(x,y){
    const to=target(x,y);
    if(to!==panel.dataset.target){
      panel.dataset.target=to;
      say(to==='mouth'?'松手，喂给豆豆':to==='nose'?'松手，让豆豆藏':'松手，藏进手心');
    }
    return to
  }
  function offerAt(x,y,to){
    if(mode==='offer'||mode==='carry'||mode==='seek'){
      if(to==='mouth'){serve(x,y-11*s);return}
      if(to==='nose'){startRound(true,false,{x,y:y-s*11});return}
      hide(abs(x-cx)<radius*.29?(carried||-state.side):aim(x));
    }else if(mode==='wait'||mode==='guess')choose(aim(x))
  }
  function down(e,transfer=false){
    if((!transfer&&e.button!==0)||drag||!mode)return;
    e.preventDefault();
    const x=e.clientX,y=e.clientY;
    if(mode==='chew'&&t>.68)startRound(false);
    if(mode==='found'&&t>.14){
      enter('feed')
    }else if(mode==='seek'||mode==='wait'||mode==='guess'){
      palm(aim(x)).tap=1
    }else if(mode==='offer'){
      carried=0;swaps=0;enter('carry');say('');audio.play('cloth');
    }else return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x,y,sx:x,sy:y,was:mode,moved:false,rug:transfer};
    if(mode==='carry')track(x,y)
  }
  function move(e){
    if(!drag||e.pointerId!==drag.id)return;
    const x=e.clientX,y=e.clientY;
    if(hypot(x-drag.sx,y-drag.sy)>11)drag.moved=true;
    // An upward stroke from the chosen mitten gives the dog its
    // reward in one gesture. Do not count it until the finger lifts.
    if((mode==='wait'||mode==='guess')&&drag.moved&&aim(drag.sx)===side&&
        drag.sy>hy-radius*1.3&&drag.sy-y>max(5,abs(x-drag.sx)*.56)){
      drag.was=mode;enter('lift');audio.play('cloth');say('送到嘴边')
    }
    if(mode==='lift'){drag.x=x;drag.y=y}
    if(!hiding&&(mode==='seek'||mode==='wait'||mode==='lift'&&y>hy-radius*.65&&aim(x)!==side)&&drag.moved){
      carried=side;enter('carry');say('');audio.play('cloth')
    }
    if(mode==='carry'||mode==='feed')track(x,y);
  }
  function cancel(){
    if(!drag)return;
    const from=drag.was;
    drag=null;
    if(mode==='lift'){enter(from);say('点手心，打开看看')}
    else if(mode==='carry')startRound(false);
    else if(mode==='feed'){enter('found');t=.56}
    for(const hand of hands)hand.tap=0;
  }
  function release(e){
    if(!drag||e.pointerId!==drag.id)return;
    if(e.type!=='pointerup'){cancel();return}
    const d=drag,x=e.clientX,y=e.clientY;
    const to=mode==='carry'?panel.dataset.target||target(x,y):null;
    drag=null;
    if(mode==='feed'||mode==='lift'){
      if(mode==='lift')choose(side);
      if(d.moved)serve(x,y-11*s);
      else serve(palm(side).x,palm(side).y,true)
    }else if(mode==='seek'){
      // A tap during a sniff means "this one". It draws the nose
      // towards a fist; never log a reveal on an interrupted hold.
      if(t>.63&&aim(x)===side){enter('wait');choose(side)}
      else{state.tilt=aim(x)*.28;palm(aim(x)).tap=.87;audio.play('cloth')}
    }else if(mode==='guess'&&d.moved)choose(aim(d.sx));
    else if(mode==='wait'&&y<hy-105*s)choose(side);
    else offerAt(x,y,to);
  }
  canvas.addEventListener('pointerdown',down);
  canvas.addEventListener('pointermove',move);
  for(const k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,release);
  canvas.oncontextmenu=e=>e.preventDefault();
  for(const [i,b] of choices.entries())b.onclick=()=>offerAt(cx+(i?1:-1)*radius,hy);
  document.addEventListener('keydown',e=>{
    if(!mode||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.key==='Escape'){end();e.stopImmediatePropagation();return}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      offerAt(cx+(e.key==='ArrowRight'?1:-1)*radius,hy);e.preventDefault()
    }else if(/^[1-9]$/.test(e.key))end()
  },true);

  // Social cues in dog space. The eyes lead the nose, the shoulder rises
  // after a sniff, and the wrist settles last. Screen-space contact with
  // the animated nose and paw is resolved after the pose is rendered.
  let deposit=0,point=0,sniffSide=0;
  function advance(dt){
    if(!mode)return;
    time+=dt;t+=dt;
    const follow=(v,to,k)=>mix(v,to,1-exp(-dt*k));
    const pulse=(a,b)=>ease((t-a)/b)*ease((a+2*b-t)/b);
    let look=0,down=.15,lean=0,tilt=0,bite=0,joy=.37,lick=0,squint=0,reach=0;
    deposit=point=sniffSide=0;
    greet=0;
    if(mode==='offer'&&recallPaw&&t<2.18){
      // On the next visit Doudou offers the paw that worked last time.
      // The player may interrupt the invitation at any point.
      greet=ease((t-.46)/.5)*ease((2.1-t)/.68);
      point=recallPaw;reach=greet;
      tilt=-point*.159;look=point*(.74-.55*ease((t-.78)/.51));
      down=.21-.24*ease((t-.82)/.52);joy=1.07;
      if(!heard&&t>.96){audio.play('mitt');heard=true}
    }else if(mode==='offer'){
      look=sin(time*2.2)*.14;tilt=.15*sin(time*2.1);
      down=.15+.092*sin(time*2.3);bite=.26+.06*sin(t*8);
    }else if(mode==='carry'||mode==='feed'||mode==='lift'){
      const d=drag||{x:cx,y:cy};
      look=clamp((d.x-cx)/radius,-1.23,1.23);
      down=clamp((d.y-h*.46)/h*1.1,-.39,.38);
      tilt=-look*.19;
      lean=.15+.14*ease((t-.4)/.84);joy=.84;
      const to=mode==='carry'?preview(d.x,d.y):'mouth';
      if(to==='mouth'){bite=.88;tilt*=.31;lean*=.42}
      else if(to==='nose'){bite=.03;tilt*=.49;lean=.31}
    }else if(mode==='seek'){
      // A feint makes the dog check the last hiding spot first.
      const late=swaps?.66:checked!==side?.46:0,u=t-late;
      look=side*(late?2*ease((t-late+.19)/.42)-1:.76+.24*ease(t/.36));
      const fake=late?pulse(.01,late*.45):0;
      lean=max(fake*.83,ease((u-.06)/.33)*ease((1.1-u)/.35))*(.94+.06*sin(35*t));
      sniffSide=look;
      down=.16+.058*lean;tilt=look*(.16-.34*ease((u-.43)/.41));
      if(!heard&&t>.19){audio.play('sniff');heard=true}
      if(u>.18&&late&&heard===true){audio.play('sniff');heard=2}
      if(u>.38)say('');
      if(u>.94){enter('wait');say('点手心，打开看看')}
    }else if(mode==='wait'){
      reach=ease(t/.36);point=side;
      look=side*(.89-.7*ease((t-.24)/.42)+.28*sin(t*3.81));
      tilt=-side*(.18+.053*sin(t*3.45));
      down=.22-.28*ease((t-.27)/.42)+.07*sin(t*3.81);
      joy=1.04;
      if(t>.33&&!heard){audio.play('mitt');heard=true}
    }else if(mode==='hide'){
      const slide=ease((t-.42)/.7),reverse=flip?ease((t-1.53)/.56):0;
      const u=t-(flip?.75:0);
      deposit=ease((u-1.43)/.28);
      look=origin*(1-slide*2+reverse*2);tilt=look*.18;
      lean=.48+.39*sin(t*4);down=.22;
      sniffSide=look;
      if(t>1.04&&!heard){audio.play('cloth');heard=true}
      if(u>1.93){enter('guess');say('猜猜在哪只手')}
    }else if(mode==='guess'){
      const hint=ease((t-.52)/.54)*max(0,sin((t-.41)*2.81));
      look=side*(.1+.8*hint);tilt=-side*(.16+.082*hint);
      down=.18*hint-.045;joy=.72;
      if(empty||t>4.1){
        point=side;reach=empty?ease((t+.1)/.46):ease((t-4.1)/.55);
        if(!heard&&reach>.81){audio.play('mitt');heard=true}
      }
    }else if(mode==='found'){
      look=side*(1-.3*ease(t/.58));lean=.51*ease(t/.42);
      tilt=.13*side;down=.22;joy=1.28;
      point=side;reach=state.paw*(1-ease(t/.43));
      if(t>.39)say('把饼干送到嘴边');
      if(t>2.35&&!drag)serve(lastBiscuit.x,lastBiscuit.y,true)
    }else if(mode==='bite'){
      const u=ease(t/.46);
      look=cheek*(1-u)*.38;down=.15-.21*u;tilt=-.093*cheek;
      bite=.78+.23*sin(9*t)-.59*ease((t-.47)/.14)+.34*ease((t-.63)/.09);
      if(t>.51&&!heard){audio.play('treat');heard=true}
      if(t>.83)enter('chew')
    }else if(mode==='chew'){
      bite=.23+.217*sin(t*18)*ease((.73-t)/.35);
      squint=.84*ease(t/.16)*ease((1.24-t)/.58);
      joy=1.42;tilt=.135*cheek;down=-.094+.046*sin(t*19)*squint;
      lick=clamp((t-.49)/1.21);
      if(t>1.91)startRound(false,true)
    }
    if(point&&point!==state.side&&state.paw<.04)state.side=point;
    state.paw=follow(state.paw,point===state.side?reach:0,point===state.side?26:15);
    state.look=follow(state.look,look,14);
    state.lean=follow(state.lean,lean,13);
    state.tilt=follow(state.tilt,tilt*motion,10);
    state.down=follow(state.down,down,15);
    state.meal=mode==='bite'||mode==='chew'||mode==='feed'||mode==='lift'||mode==='carry'&&bite>.62;state.cheek=cheek;
    state.joy=joy;state.lick=lick;state.squint=squint;state.bite=bite;
    state.wave=motion*(mode==='wait'?-.5*pulse(.32,.13)+.28*pulse(.5,.14):0);
    const closed=mode==='seek'||mode==='wait'||mode==='guess';
    for(const p of hands){
      const hit=point===p.a?state.paw:0;
      const over=drag&&carried===p.a&&mode==='carry'&&panel.dataset.target==='palm';
      let fold=closed&&empty!==p.a?1:mode==='hide'?deposit:0;
      if(mode==='offer'&&p.a===recallPaw)fold=greet;
      if(mode==='found'&&p.a!==side)fold=1-ease((t-.29)/.45);
      if(mode==='carry'&&drag&&over)fold=.32*ease(1-hypot(drag.x-p.x,drag.y-p.y)/(93*s));
      p.closed=follow(p.closed,fold,fold>.4?16:12);
      p.hover=follow(p.hover,over?1:0,16);p.tap=follow(p.tap,0,8);
      p.press=follow(p.press,hit>.9?1:0,16)
    }
    if(host.photo)host.follow(state,mode,t)
  }

  function paint(dt){
    if(!mode)return;
    host.project(mouth,nose,pad,lip,cheek);
    const start=1-ease(time/.42),enterY=182*s*start*motion;
    // Keep the invitation clear of the biscuit while the hands come up.
    if(time<.52||line.style.opacity!=='1')line.style.opacity=mode==='offer'?String(ease((time-.26*motion)/.15)):'1';
    c.clearRect(0,0,w,h);c.globalAlpha=1-start;
    let dx=cx,dy=cy,size=.58,clamped=false,roll=-.17+motion*.048*sin(time*2.45),under=0;
    const hidden=mode==='seek'||mode==='wait'||mode==='guess'||mode==='chew';
    for(const p of hands){
      const a=p.a;
      const weight=point===a?ease((state.paw-.24)/.65):0;
      const sniff=sniffSide*a>0?state.lean*min(1,abs(sniffSide)*1.44):0;
      const lift=mode==='found'&&a===side?ease(t/.36)*(host.photo?.08:1):0;
      const centre=cx+a*radius;
      let x=centre-a*s*(7*p.hover+11*lift);
      let y=hy+enterY+s*(11*p.tap-26*p.hover-32*lift+motion*2.95*sin(3*time+a));
      if(sniff){
        x=mix(x,clamp(nose.x,centre-28*s,centre+28*s),sniff);
        y=mix(y,clamp(nose.y+56*s,hy-160*s,hy),sniff)
      }
      if(weight){
        x=mix(x,clamp(pad.x,centre-32*s,centre+32*s),weight);
        y=mix(y,clamp(pad.y+61*s,hy-110*s,hy+37*s),weight)
      }
      const k=1-exp(-dt*22);
      p.x=mix(p.x,x,k);p.y=mix(p.y,y,k);
    }
    if(mode==='carry'||mode==='feed'||mode==='lift'){
      if(drag){
        dx=drag.x;dy=drag.y-11*s;
        roll+=clamp((dx-lastBiscuit.x)*.009,-.4,.4);size=.64;
        if(mode!=='carry'&&dy<hy-radius*.66)say('')
      }
    }else if(mode==='hide'){
      const u=ease(t/.42);
      const cross=ease((t-.42)/.7),back=flip?ease((t-1.53)/.56):0;
      // Let the nose receive the same biscuit that the finger carried.
      // The first nudge begins there, rather than down between the cuffs.
      dx=mix(handoff?.x??cx,cx+radius*origin*(1-2*cross+2*back),u);
      dy=mix(handoff?.y??cy,hy-9*s,u);
      const shove=(sin(PI*cross)+sin(PI*back))**.66;
      dy=mix(dy,min(dy,nose.y+25*s),shove);
      dx=mix(dx,nose.x,shove*.72);
      size=.53;roll=origin*(.38-.87*cross+.72*back);
      if(deposit>.01)under=side
    }else if(mode==='found'){
      const p=palm(side);
      dx=p.x;dy=p.y-4*s;roll=-side*.24;under=side;size=.59;
    }else if(mode==='bite'){
      const u=ease(t/.39);
      dx=mix(feedStart.x,mouth.x+cheek*s*26,u);
      dy=mix(feedStart.y,mouth.y+4*s,u)-s*(autoFeed?29:8)*sin(PI*u)*motion;
      roll=cheek*mix(-.2,.17,u);size=mix(.59,.49,u);clamped=t>.39
    }
    lastBiscuit.x=dx;lastBiscuit.y=dy;
    for(const p of hands){
      const tilt=-p.a*(.197-.122*p.closed+.089*p.hover)+motion*.021*sin(time*2.9+p.a);
      const beneath=()=>{if(under===p.a)art.biscuit(c,0,-3,size,-.07)};
      art.draw(c,p.x,p.y,s,p.a,p.closed,beneath,tilt,p.a<0?0:1,p.press);
    }
    if(drag)c.globalAlpha=1;
    if(clamped)art.nibble(c,mouth.x,mouth.y,.49*s,cheek,clamp((t-.39)/.44));
    else if(!hidden&&!under)art.biscuit(c,dx,dy+(drag?0:enterY),size*s,roll);
    if(mode==='chew')art.crumbs(c,lip.x,lip.y,s,cheek,1-ease((t-1.03)/.32));
    c.globalAlpha=1;
  }
  function loop(now){
    frame=0;
    if(!mode||document.hidden)return;
    const dt=clamp((now-clock)/1000,0,.09);clock=now;
    advance(dt);paint(dt);frame=requestAnimationFrame(loop)
  }
  function resume(){
    if(mode&&host.photo&&!frame&&!document.hidden){clock=performance.now();frame=requestAnimationFrame(loop)}
  }
  function pause(){cancel();cancelAnimationFrame(frame);frame=0}
  window.addEventListener('resize',()=>{cancel();if(mode)measure()});
  window.addEventListener('pagehide',pause);window.addEventListener('pageshow',resume);
  window.addEventListener('blur',cancel);
  document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
  return {get active(){return !!mode},state,advance,paint,button,canvas,end,cancel}
};
