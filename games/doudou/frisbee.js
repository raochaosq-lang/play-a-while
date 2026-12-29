// Shared touch control & artwork. Both renderers use the very same printed disc.
(() => {
  'use strict';
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const tau=Math.PI*2;
  const ease=t=>(t=clamp(t,0,1),t*t*(3-2*t));
  function print(){
    const art=document.createElement('canvas');
    art.width=art.height=512;
    const c=art.getContext('2d');
    c.translate(256,256);
    const blaze=c.createRadialGradient(-94,-88,14,0,0,258);
    for(const [at,color] of [[0,'#ff8651'],[.65,'#fc4230'],[.77,'#db201d'],[.855,'#ff6347'],[.935,'#ff4234'],[1,'#be1915']])blaze.addColorStop(at,color);
    c.fillStyle=blaze;c.fillRect(-256,-256,512,512);
    function ring(r,w,color,a=0,b=tau){
      c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(0,0,r,a,b);c.stroke();
    }
    c.lineCap='round';
    ring(246,4,'#ffc573');ring(206,10,'#ffdf79');ring(192,3,'#ffb66a');
    ring(226,8,'#fff1c6ab',3.24,4.46);ring(226,7,'#ffe0b8aa',4.61,4.86);
    ring(167,4,'#ffda6a',.31,1.27);ring(167,4,'#ffda6a',1.86,2.79);
    ring(168,4,'#ffda6a',3.49,4.05);ring(168,4,'#ffda6a',5.41,5.98);
    c.fillStyle='#ffe878';
    for(let i=0;i<3;i++){
      c.save();c.rotate([0,Math.PI,Math.PI/2][i]);c.translate(166,0);
      c.beginPath();c.moveTo(0,-30);c.quadraticCurveTo(4,-4,21,0);c.quadraticCurveTo(5,5,0,30);
      c.quadraticCurveTo(-5,5,-21,0);c.quadraticCurveTo(-4,-5,0,-30);c.fill();c.restore();
    }
    c.shadowColor='#b11b12';c.shadowOffsetY=8;c.fillStyle='#fff6d2';
    c.beginPath();c.moveTo(-75,46);c.bezierCurveTo(-26,-38,26,-38,75,46);
    c.bezierCurveTo(111,111,57,121,13,103);c.quadraticCurveTo(0,98,-13,103);
    c.bezierCurveTo(-57,121,-111,111,-75,46);c.fill();
    for(const s of [-1,1]){
      c.beginPath();c.ellipse(s*38,-76,30,44,.16*s,0,tau);c.fill();
      c.beginPath();c.ellipse(s*103,-25,25,38,.49*s,0,tau);c.fill();
    }
    return art;
  }
  window.makeFrisbee=function(parent,dock,events){
    const face=print(),button=document.createElement('button');
    button.id='frisbee';button.type='button';
    button.setAttribute('aria-label','抛飞盘。轻点可扔，左右来回晃再松手抛回旋盘。叼回来时按住拔河。');
    button.setAttribute('aria-keyshortcuts','9');
    button.innerHTML='<canvas aria-hidden="true" width="512" height="390"></canvas><span class="cast"><svg viewBox="0 0 24 24"><path d="M5 20Q17 16 17 4M10 9l7-6 4 8"/></svg><span>抛飞盘</span></span>';
    parent.insertBefore(button,dock);
    // Project the same molded lip in the hand and the photo scene.
    // The rim keeps its thickness when the plate turns edge-on. Only the
    // print spins. The bevel and grip ribs catch light from the window.
    const canvas=button.firstChild,c=canvas.getContext('2d');
    const edge=c.createLinearGradient(-252,0,252,0);
    ['#751614','#db3020','#ff7235','#f74822','#c52d18','#8b1414'].forEach((v,i)=>edge.addColorStop(i/5,v));
    const sheen=c.createLinearGradient(-212,-90,110,142);
    [[0,'#fff1bb95'],[.27,'#ffe7b532'],[.48,'#fffad406'],[1,'#8c1e1824']].forEach(([u,v])=>sheen.addColorStop(u,v));
    function renderDisc(ctx,turn=0,tilt=1,grip=0){
      const slope=tilt*.555,ry=249*slope;
      const depth=39*Math.sqrt(1-slope*slope),pinch=grip*5;
      ctx.clearRect(0,0,512,390);ctx.save();
      ctx.translate(256,184+pinch);
      function ellipse(rx,y,r,fill){
        ctx.beginPath();ctx.ellipse(0,y,rx,r,0,0,tau);ctx.fillStyle=fill;ctx.fill()
      }
      ellipse(244,depth,ry,'#8b1d17');
      ellipse(249,depth*.81,ry,edge);
      ctx.fillRect(-249,0,498,depth*.81);
      // Regular ridges lie on the near arc of the rolled sidewall.
      ctx.lineWidth=2.8;ctx.strokeStyle='#93211788';ctx.lineCap='round';
      ctx.beginPath();
      for(let i=0;i<=44;i++){
        const phi=i*Math.PI/44,x=248*Math.cos(phi),y=ry*Math.sin(phi);
        ctx.moveTo(x,y+depth*.28);ctx.lineTo(x,y+depth*.6)
      }
      ctx.stroke();
      ctx.beginPath();ctx.ellipse(0,depth*.19,249,ry,0,0,Math.PI);
      ctx.lineWidth=4;ctx.strokeStyle='#ffbc5e';ctx.stroke();
      ctx.save();ctx.scale(1,slope);ctx.rotate(turn);
      ctx.beginPath();ctx.arc(0,0,249,0,tau);ctx.clip();
      ctx.drawImage(face,-249,-249,498,498);ctx.restore();
      ctx.beginPath();ctx.ellipse(0,0,249,ry,0,0,tau);ctx.clip();
      ctx.fillStyle=sheen;ctx.fillRect(-250,-ry,500,2*ry);
      ctx.beginPath();ctx.ellipse(0,0,237,ry*.95,0,3.39,4.61);
      ctx.strokeStyle='#fffbe8b5';ctx.lineWidth=5;ctx.stroke();
      ctx.restore()
    }
    renderDisc(c);
    const pos={x:0,y:0,d:0},base={x:0,y:0};
    let touch=null,canPlay=true,turn=1,offer=null;
    function moveTo(x,y){
      pos.x=x;pos.y=y;
      button.style.transform='translate3d('+(x-pos.d*.5)+'px,'+(y-pos.d*.38)+'px,0)';
    }
    function layout(){
      const w=innerWidth,h=innerHeight,portrait=w<h*.87;
      const d=pos.d=parseFloat(getComputedStyle(button).width);
      base.x=clamp(w*.5+Math.min(w*.291,h*.478),d*.55,w-d*.58);
      base.y=dock.getBoundingClientRect().top-d*.44-clamp(h*.026,17,42);
      if(!portrait)base.y-=h*.05;
      if(!touch&&!offer)moveTo(base.x,base.y);
    }
    function reset(){
      const prev=touch;touch=null;
      if(prev&&button.hasPointerCapture(prev.id))button.releasePointerCapture(prev.id);
      button.classList.remove('grab','charged');button.style.removeProperty('--bank');
      if(!offer)moveTo(base.x,base.y);
    }
    function cancel(){
      if(!touch)return;
      const held=touch.shared;
      if(!held)button.classList.add('settling');
      reset();events.cancel(held);
    }
    function begin(e){
      if(!canPlay||touch||e.button!==0)return;
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      const shared=!!offer;
      touch={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),ox:offer?.x??base.x,oy:offer?.y??base.y,
        shared,latched:!!offer?.latched,dx:0,dy:0,extent:0,direction:0,swings:0,history:[]};
      if(!shared)button.classList.remove('offered');
      button.classList.remove('settling');button.classList.add('grab');
      follow(e);events.grab(pos,shared);
    }
    function follow(e){
      const g=touch;
      if(!g||g.id!==e.pointerId)return;
      g.dx=e.clientX-g.x;g.dy=e.clientY-g.y;
      // Direction changes count only after a real stroke, not finger jitter.
      const threshold=Math.min(innerWidth,innerHeight)*.135;
      const step=g.dx-g.extent;
      if(g.direction*step>0)g.extent=g.dx;
      else if(Math.abs(step)>threshold){
        const old=g.direction;
        g.direction=Math.sign(step);g.extent=g.dx;
        if(old)g.swings++;
        if(g.swings===2)button.classList.add('charged');
        events.swing?.(g);
      }
      const now=performance.now();
      g.history.push({x:g.dx,y:g.dy,t:now});
      while(g.history.length>2&&g.history[1].t<now-125)g.history.shift();
      if(g.shared)return;
      // Pick the rim up gradually, keeping the initial contact fixed.
      const r=pos.d*.48,reach=ease(Math.hypot(g.dx,g.dy)/r);
      const bank=clamp(g.dx/r,-1,1)*12;
      button.style.setProperty('--bank',bank.toFixed(2)+'deg');
      moveTo(clamp(g.ox+g.dx,r,innerWidth-r),clamp(g.oy+g.dy-r*.47*reach,r,innerHeight-r));
    }
    function send(){
      if(!canPlay)return;
      const g=touch,unit=Math.min(innerWidth,innerHeight);
      const now=performance.now(),old=g?.history[0];
      const dx=g?.dx||0,dy=g?.dy||0;
      // Use the last flick to aim if the player first waved the toy the other way.
      const vx=old?(dx-old.x)/Math.max(now-old.t,32):0;
      const vy=old?(dy-old.y)/Math.max(now-old.t,32):0;
      const aim=old&&Math.abs(vx)>.32&&Math.abs(dx-old.x)>unit*.095?vx*unit*.31:dx;
      const side=Math.abs(aim)>unit*.066?Math.sign(aim):turn;
      const strength=Math.hypot(aim*.44,Math.max(0,-dy));
      // Loose taps all get a satisfying toss. Sweep into rolling
      // strength without an abrupt cliff at a distance threshold.
      const flick=Math.hypot(vx*.55,Math.min(vy,0));
      const motion=ease((strength-5)/(unit*.154));
      const power=.55+motion*(clamp(.24+strength/(unit*.72)+flick*.14,.24,1)-.55);
      const shared=!!offer;
      const shot={...(offer||pos),side,power,curve:clamp(aim/(unit*.38),-1,1),shared,spinBack:g?.swings>=2};
      turn=-side;reset();events.toss(shot);
    }
    button.addEventListener('pointerdown',begin);
    button.addEventListener('pointermove',e=>{if(touch?.id===e.pointerId){follow(e);events.aim(pos)}});
    button.addEventListener('pointerup',e=>{
      if(touch?.id!==e.pointerId)return;
      follow(e);send();
    });
    for(const type of ['pointercancel','lostpointercapture'])button.addEventListener(type,e=>{if(touch?.id===e.pointerId)cancel()});
    button.onclick=e=>{if(!e.detail)send()};
    button.oncontextmenu=e=>e.preventDefault();
    button.addEventListener('transitionend',e=>{
      if(e.target===button)button.classList.remove('settling')
    });
    window.addEventListener('blur',cancel);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
    window.addEventListener('resize',()=>{cancel();layout()});
    layout();
    return {
      face,button,pos,layout,cancel,send,renderDisc,
      visible(on){
        if(canPlay===on)return;
        if(!on){offer=null;button.classList.remove('offered');reset()}
        canPlay=on;button.hidden=!on;
      },
      offer(x,y,size,latched=true){
        offer={x,y,d:size,latched};
        button.classList.add('offered');
        button.style.transform='translate3d('+(x-pos.d*.5)+'px,'+(y-pos.d*.38)+'px,0) scale('+clamp(size/pos.d,1,2.35)+')';
      },
      get offered(){return !!offer},
      get grip(){return touch?.shared?touch:null},
      get gesture(){return touch},
      again(){
        offer=null;button.classList.remove('offered');
        if(!touch)moveTo(base.x,base.y);
        button.querySelector('.cast span').textContent='再扔一次'
      }
    };
  };
})();
