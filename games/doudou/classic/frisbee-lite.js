// A photo sequence for devices without WebGL. Mouth positions come from the
// existing photo framing, including its portrait crop and landscape letterbox.
window.makePhotoDisc=function(api){
  const {game,dock,show,say,center,reduced,pose}=api;
  const control=window.makeFrisbee(game,dock,{
    grab(){api.prepare();show('wag',125);say('往上一划，扔给我！',false)},
    aim(p){
      const x=p.x/innerWidth;
      const key=x<.35?'left':x>.65?'right':'wag';
      if(performance.now()-lastLook>132&&pose()!==key){lastLook=performance.now();show(key,95)}
    },
    cancel(){api.home('我等着你～')},
    toss(s){api.prepare();api.launch();fly(s)}
  });
  const body=control.button.querySelector('canvas').cloneNode(false);
  body.getContext('2d').drawImage(control.button.firstChild,0,0);
  body.setAttribute('aria-hidden','true');
  body.style.cssText='position:absolute;left:0;top:0;pointer-events:none;filter:drop-shadow(0 6px 5px #67290d52);z-index:2;transform-origin:50% 50%';
  const clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>clamp(t)**2*(3-2*clamp(t)),mix=(a,b,u)=>a+u*(b-a);
  let frame=0,active=false,lastLook=0,keepsake;
  function reset(){
    active=false;cancelAnimationFrame(frame);frame=0;body.remove();
  }
  function put(x,y,w,bank){
    const h=w*390/512;
    body.style.width=w+'px';body.style.height=h+'px';
    body.style.transform='translate3d('+(x-w*.5)+'px,'+(y-h*.5)+'px,0) rotate('+bank+'deg)';
  }
  function fly(s){
    reset();active=true;control.visible(false);
    game.append(body);show('play',140);say('看我的！',false);api.sound('call');
    const start=performance.now(),W=innerWidth,H=innerHeight;
    let caught=false,offered=false,home=false;
    function animate(now){
      if(!active)return;
      const t=(now-start)*.001;
      if(t>=1.26&&!caught){
        caught=true;show('catch',0);say('接住啦！');api.sound('reward');
        api.spark(...center(.485,.409))
      }
      if(t>=2.22&&!offered){offered=true;say('还给你～');api.sound('lap')}
      if(t>=2.68&&!home){home=true;show('home',0)}
      const [x,y]=center(.485,.49);
      const w=Math.max(80,api.height()*.319);
      if(t<1.26){
        const u=ease(t/1.26),arc=4*u*(1-u);
        const [a,b]=center(.475,.397);
        const lead=ease((u-.6)/.4);
        const side=Math.min(W*.26,H*.22)*s.side;
        const lift=reduced?0:Math.min(H*(.16+.12*s.power),b-68);
        const width=mix(s.d,w,ease((u-.68)/.32))*(1-arc*.39);
        const px=mix(s.x,mix(a,x,lead),u)+(reduced?0:side*arc);
        put(Math.max(width*.55,Math.min(W-width*.55,px)),mix(s.y,mix(b,y,lead),u)-arc*lift,
          width,reduced?0:arc*(s.side*21))
      }else if(t<2.68){
        put(x,y,w,reduced?0:Math.sin((t-1.26)*6)*3.5)
      }else{
        const u=ease((t-2.68)/.82);
        const [a,b]=center(.497,.601),dest=control.pos;
        put(mix(a,dest.x,u),mix(b,dest.y,u),mix(w,dest.d,u),-11*u);
        if(u===1){
          reset();control.again();api.home('再扔一次嘛～');
          api.finish();window.dispatchEvent(new CustomEvent('arcade:stamp'));return
        }
      }
      frame=requestAnimationFrame(animate)
    }
    frame=requestAnimationFrame(animate)
  }
  return {
    change(mode){
      if(mode!=='disc')reset();
      control.visible(mode==='home'||mode==='tease');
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
        const d=.319*h;
        ctx.drawImage(body,.485*w-d/2,.49*h-d*.38,d,d*.76);
        return keepsake=c.toDataURL('image/jpeg',.94)
      }catch{return null}
    },
    send:control.send
  }
};
