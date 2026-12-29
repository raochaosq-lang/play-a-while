// A photo sequence for devices without WebGL. Mouth positions come from the
// existing photo framing, including its portrait crop and landscape letterbox.
window.makePhotoDisc=function(api){
  const lens=document.getElementById('lens'),audio=window.dogSound;
  const {game,dock,show,say,center,reduced,pose}=api;
  const control=window.makeFrisbee(game,dock,{
    grab(p,shared){
      if(shared){say('拔河啦！',false);audio.disc('pull');return}
      api.prepare();show('wag',125);say('往上一划，扔给我！',false)
    },
    swing(g){
      if(g.shared)audio.disc('pull',.5+.23*g.direction,.86);
      if(g.swings===2){
        say('回旋飞盘！',false);api.spark(...center(.59,.41))
      }
    },
    aim(p){
      if(control.grip)return;
      const x=p.x/innerWidth;
      const key=x<.35?'left':x>.65?'right':'wag';
      if(performance.now()-lastLook>132&&pose()!==key){lastLook=performance.now();show(key,95)}
    },
    cancel(shared){if(shared)say('给你～');else api.home('我等着你～')},
    toss(s){
      if(s.shared&&active){audio.disc('free');deliver(true)}
      api.prepare();api.launch();fly(s)
    }
  });
  const body=control.button.querySelector('canvas').cloneNode(false);
  body.getContext('2d').drawImage(control.button.firstChild,0,0);
  body.setAttribute('aria-hidden','true');
  body.style.cssText='position:absolute;left:0;top:0;pointer-events:none;filter:drop-shadow(0 6px 5px #67290d52);z-index:2;transform-origin:50% 50%';
  const clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>clamp(t)**2*(3-2*clamp(t)),mix=(a,b,u)=>a+u*(b-a);
  // Keep the print spinning inside the rolled edge, while the highlights
  // and the little shadow of the muzzle stay in the light of the window.
  const ctx=body.getContext('2d'),base=control.button.firstChild;
  const shine=ctx.createLinearGradient(40,30,435,320);
  for(const [k,color] of [[0,'#ffde947d'],[.3,'#fffde631'],[.47,'#fff2cd06'],[.72,'#87120716'],[1,'#a5220844']])shine.addColorStop(k,color);
  const snout=ctx.createRadialGradient(256,36,7,256,36,110);
  snout.addColorStop(0,'#421504bb');snout.addColorStop(1,'#48170100');
  let lastTurn,lastBite;
  function paint(turn,bite){
    if(turn===lastTurn&&bite===lastBite)return;
    lastTurn=turn;lastBite=bite;
    ctx.clearRect(0,0,512,390);ctx.drawImage(base,0,0);ctx.save();
    ctx.translate(256,188);ctx.scale(1,.555);ctx.rotate(turn);
    ctx.beginPath();ctx.arc(0,0,248,0,2*Math.PI);ctx.clip();
    ctx.drawImage(control.face,-249,-249,498,498);ctx.restore();
    ctx.save();ctx.globalCompositeOperation='source-atop';ctx.fillStyle=shine;ctx.fillRect(0,0,512,390);
    if(bite){ctx.fillStyle=snout;ctx.fillRect(0,0,512,160)}
    ctx.restore()
  }
  function releaseLens(){
    lens.style.transform='';lens.style.transformOrigin=''
  }
  let frame=0,active=false,lastLook=0,keepsake;
  function reset(){
    active=false;cancelAnimationFrame(frame);frame=0;body.remove();releaseLens();audio.stopFlight()
  }
  function deliver(rethrow=false){
    reset();control.again();
    if(!rethrow){audio.disc('rest',control.pos.x/innerWidth);api.home('再扔一次嘛～')}
    api.finish();window.dispatchEvent(new CustomEvent('arcade:stamp'))
  }
  function put(x,y,w,bank,turn=0,bite=false,tilt=1){
    paint(turn,bite);
    const h=w*390/512;
    body.style.width=w+'px';body.style.height=h+'px';
    body.style.transform='translate3d('+(x-w*.5)+'px,'+(y-h*.5)+'px,0) rotate('+bank+'deg) scaleY('+tilt+')';
  }
  function fly(s){
    reset();active=true;control.visible(false);
    game.append(body);show('play',140);say(s.spinBack?'追回旋盘！':'看我的！',false);
    const W=innerWidth,H=innerHeight;
    let caught=false,offered=false,home=false,t=0,last=performance.now(),lean=0,heave=0,step=0;
    function animate(now){
      if(!active)return;
      // Keep the same photograph underneath a tug, including a long hold.
      // When cancelled the rest of the handoff plays at its normal speed.
      const grip=control.grip,dt=Math.max(0,Math.min(.15,(now-last)*.001));last=now;
      if(!grip)t+=dt;
      lean+=((grip?Math.max(-1,Math.min(1,grip.dx/(W*.27))):0)-lean)*(1-Math.exp(-16*dt));
      heave+=((grip?Math.max(-1,Math.min(1,grip.dy/(H*.23))):0)-heave)*(1-Math.exp(-14*dt));
      if(t>=1.26&&!caught){
        caught=true;show('catch',99);say('按住飞盘拔河！',false);control.visible(true);
        audio.stopFlight();audio.disc('bite');
        lens.style.transformOrigin='48.5% 49%';
        api.spark(...center(.485,.409))
      }
      if(t>=2.22&&!offered){offered=true;say('还给你～')}
      if(t>=2.68&&!home){home=true;releaseLens();show('home',104);audio.disc('free')}
      const [x,y]=center(.485,.49);
      const w=Math.max(80,api.height()*.336);
      if(t<1.26){
        const u=ease(t/1.26),arc=4*u*(1-u);
        const [a,b]=center(.475,.397);
        const lead=ease((u-.6)/.4);
        const side=Math.min(W*.26,H*.22)*s.side;
        const lift=reduced?0:Math.min(H*(.16+.12*s.power),b-68);
        const width=mix(s.d,w,ease((u-.68)/.32))*(1-arc*.39);
        const px=mix(s.x,mix(a,x,lead),u)+(reduced?0:side*arc*(s.spinBack?-Math.sin(2*Math.PI*u):1));
        const cx=Math.max(width*.55,Math.min(W-width*.55,px));
        const turns=s.spinBack?3:2;
        const spin=turns*2*Math.PI*s.side*(1-(1-u)**1.6);
        audio.fly(cx/W,u,s.power,s.spinBack);
        put(cx,mix(s.y,mix(b,y,lead),u)-arc*lift,width,
          reduced?0:arc*(s.side*21),reduced?0:spin,false,reduced?1:1-.45*arc);
      }else if(t<2.68){
        const age=t-1.26;
        // Frame a gentle landing, gradually approach, then brace on a tug.
        // Both the photo lens and disc pivot about the same mouth point.
        const drops=[.31,.49,.78,.95];
        if(step<drops.length&&age>=drops[step]){
          audio.disc('pad',step%2?.61:.39,.25+step*.12);step++
        }
        const beat=grip?Math.sin(now*.008)*.42:0;
        const impact=Math.exp(-age*5.2)*Math.sin(age*12);
        const bounce=Math.sin(age*13)*.016*Math.sin(Math.PI*ease(age/1.15));
        const zoom=reduced?1:1+.058*ease(age/.85)+.031*Math.abs(lean)+.013*beat;
        const dx=reduced?0:w*(lean*.106+.03*beat);
        const dy=reduced?0:w*(heave*.09-.086*impact+bounce-.044*beat);
        if(!reduced)lens.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+zoom+')';
        const tilt=lean*(reduced?3:14)+(reduced?0:Math.sin(age*6)*2.7+beat*5);
        const cx=x+dx+lean*w*.045,cy=y+dy-Math.abs(lean)*w*.013;
        put(cx,cy,w*zoom,tilt,0,true);control.offer(cx,cy,w*zoom)
      }else{
        const u=ease((t-2.68)/.82);
        const [a,b]=center(.497,.601),dest=control.pos;
        const cx=mix(a,dest.x,u),cy=mix(b,dest.y,u),width=mix(w,dest.d,u);
        put(cx,cy,width,-11*u+lean*12);control.offer(cx,cy,width);
        if(u===1){deliver();return}
      }
      frame=requestAnimationFrame(animate)
    }
    frame=requestAnimationFrame(animate)
  }
  return {
    change(mode){
      if(mode!=='disc'){reset();if(control.offered)control.again()}
      control.visible(mode==='home'||mode==='tease');
    },
    pet(){
      say('被夸啦～');api.sound('pet');api.spark(...center(.59,.34))
    },
    stop(){if(active)api.home('想玩飞盘吗？')},
    // Save just the pose's timestamp like the existing album. Recreate
    // the print on demand so it cannot be mistaken for the blue ball.
    photo(image){
      if(keepsake)return keepsake;
      if(!image.naturalWidth)return null;
      try{
        const c=document.createElement('canvas');
        const w=c.width=image.naturalWidth,h=c.height=image.naturalHeight;
        const ctx=c.getContext('2d');ctx.drawImage(image,0,0);
        const d=.336*h;paint(0,true);
        ctx.drawImage(body,.485*w-d/2,.49*h-d*.38,d,d*.76);
        return keepsake=c.toDataURL('image/jpeg',.94)
      }catch{return null}
    },
    send:control.send
  }
};
