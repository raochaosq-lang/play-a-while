// Shared touch control & artwork. Both renderers use the very same printed disc.
(() => {
  'use strict';
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const tau=Math.PI*2;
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
    button.setAttribute('aria-label','抛飞盘，轻点或按住向上滑，左右晃逗豆豆');
    button.setAttribute('aria-keyshortcuts','9');
    button.innerHTML='<canvas aria-hidden="true" width="512" height="390"></canvas><span class="cast"><svg viewBox="0 0 24 24"><path d="M5 20Q17 16 17 4M10 9l7-6 4 8"/></svg><span>抛飞盘</span></span>';
    parent.insertBefore(button,dock);
    const canvas=button.firstChild,c=canvas.getContext('2d');
    c.translate(256,188);c.scale(1,.555);
    c.beginPath();c.ellipse(0,45,249,253,0,0,tau);
    const edge=c.createLinearGradient(-250,0,250,0);
    ['#941a15','#ef3b19','#ff7737','#d12918','#9c1111'].forEach((v,i)=>edge.addColorStop(i/4,v));
    c.fillStyle=edge;c.fill();
    c.beginPath();c.arc(0,0,249,0,tau);c.clip();
    c.drawImage(face,-249,-249,498,498);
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
      button.classList.remove('grab');moveTo(base.x,base.y);
    }
    function cancel(){
      if(!touch)return;
      reset();events.cancel();
    }
    function begin(e){
      if(!canPlay||touch||e.button!==0)return;
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      touch={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),ox:offer?.x??base.x,oy:offer?.y??base.y};
      button.classList.remove('offered');
      button.classList.add('grab');
      follow(e);events.grab(pos);
    }
    function follow(e){
      if(!touch||touch.id!==e.pointerId)return;
      const r=pos.d*.48;
      moveTo(clamp(touch.ox+e.clientX-touch.x,r,innerWidth-r),clamp(touch.oy+e.clientY-touch.y-r*.63,r,innerHeight-r));
    }
    function send(dx=0,dy=0,ms=0){
      if(!canPlay)return;
      const unit=Math.min(innerWidth,innerHeight);
      const side=Math.abs(dx)>unit*.066?Math.sign(dx):turn;
      const strength=Math.hypot(dx*.44,Math.max(0,-dy));
      const power=strength<12?.63:clamp(strength/(unit*.59)+strength/Math.max(ms,60)*.14,.18,1);
      const shot={...pos,side,power,curve:clamp(dx/(unit*.38),-1,1)};
      turn=-side;reset();events.toss(shot);
    }
    button.addEventListener('pointerdown',begin);
    button.addEventListener('pointermove',e=>{if(touch?.id===e.pointerId){follow(e);events.aim(pos)}});
    button.addEventListener('pointerup',e=>{
      if(touch?.id!==e.pointerId)return;
      follow(e);send(e.clientX-touch.x,e.clientY-touch.y,performance.now()-touch.t);
    });
    for(const type of ['pointercancel','lostpointercapture'])button.addEventListener(type,e=>{if(touch?.id===e.pointerId)cancel()});
    button.onclick=e=>{if(!e.detail)send()};
    button.oncontextmenu=e=>e.preventDefault();
    window.addEventListener('blur',cancel);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
    window.addEventListener('resize',()=>{cancel();layout()});
    layout();
    return {
      face,button,pos,layout,cancel,send,
      visible(on){
        if(canPlay===on)return;
        if(!on){offer=null;button.classList.remove('offered');reset()}
        canPlay=on;button.hidden=!on;
      },
      offer(x,y,size){
        offer={x,y};
        button.classList.add('offered');
        button.style.transform='translate3d('+(x-pos.d*.5)+'px,'+(y-pos.d*.38)+'px,0) scale('+clamp(size/pos.d,1,2.35)+')';
      },
      get offered(){return !!offer},
      again(){
        offer=null;button.classList.remove('offered');
        if(!touch)moveTo(base.x,base.y);
        button.querySelector('.cast span').textContent='再扔一次'
      }
    };
  };
})();
