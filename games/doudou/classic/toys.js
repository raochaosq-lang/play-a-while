// All motion uses viewport pixels and seconds. One shared toy, available to grab
// again at any point during a throw. No timer or RAF left running between throws.
(() => {
  'use strict';
  const limit=(v,low,high)=>Math.max(low,Math.min(v,high));
  const tau=2*Math.PI;
  function circle(ctx,x,y,r,color){
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.arc(x,y,r,0,tau);
    ctx.fill();
  }

  // Paint a high-resolution, reusable small canvas instead of redrawing a full
  // screen at the device's pixel density every time a ball moves.
  function paint(kind){
    const art=document.createElement('canvas');
    art.width=art.height=360;
    const c=art.getContext('2d');
    c.translate(180,180); c.scale(3,3);
    if(kind==='ball'){
      const base=c.createRadialGradient(-22,-24,5,-10,-14,68);
      base.addColorStop(0,'#8be5ec');base.addColorStop(.45,'#42b8d3');
      base.addColorStop(.83,'#1b7796');base.addColorStop(1,'#184964');
      circle(c,0,0,50,base);
      c.save();c.beginPath();c.arc(0,0,50,0,tau);c.clip();
      c.rotate(-.16);
      const band=c.createLinearGradient(-48,0,48,0);
      band.addColorStop(0,'#b28f62');band.addColorStop(.22,'#fff1bd');
      band.addColorStop(.65,'#ffe9b5');band.addColorStop(1,'#b79564');
      c.strokeStyle='#194e62aa';c.lineWidth=9;
      c.beginPath();c.moveTo(-53,8);c.bezierCurveTo(-37,30,37,30,53,8);c.stroke();
      c.strokeStyle=band;c.lineWidth=7;c.stroke();
      // Rounded rubber nubs, spaced closer together around the silhouette.
      for(let i=0;i<3;i++){
        const rr=[31,41,47][i],n=[14,18,22][i];
        for(let j=0;j<n;j++){
          const x=Math.sin((j+i*.5)*tau/n)*rr,y=Math.cos((j+i*.5)*tau/n)*rr;
          if(Math.abs(y-24+x*x*.005)<7)continue;
          const a=3.6-i*.5;
          circle(c,x+.6,y+.9,a,'#0b466954');
          circle(c,x,y,a,'#72e3ea44');
          circle(c,x-.7,y-1,a*.55,'#c9faf678');
        }
      }
      c.restore();c.translate(-3,-9);
      c.lineJoin='round';
      const star=new Path2D();
      for(let i=0;i<10;i++){
        const r=i%2?11:21;
        star.lineTo(r*Math.sin(i*Math.PI/5),-r*Math.cos(i*Math.PI/5));
      }
      star.closePath();
      c.translate(1,2);c.lineWidth=5;c.strokeStyle='#724f2e88';c.stroke(star);
      c.translate(-1,-2);
      const gold=c.createLinearGradient(0,-18,0,18);
      gold.addColorStop(0,'#fff7b5');gold.addColorStop(.44,'#ffde49');gold.addColorStop(1,'#f5ae23');
      c.strokeStyle=c.fillStyle=gold;c.lineWidth=4;c.stroke(star);c.fill(star);
    }else{
      // Both are bone-shaped. A larger, pale chew toy and a lighter, toasted biscuit.
      const bone=new Path2D('M-29 -11 C-34 -31 -65 -19 -51 0 C-65 19 -34 31 -29 11 H29 C34 31 65 19 51 0 C65 -19 34 -31 29 -11 Z');
      const dark=kind==='treat';
      c.translate(0,3);c.fillStyle=dark?'#9d4c20':'#b27640';c.fill(bone);
      c.translate(0,-5);
      const baked=c.createLinearGradient(0,-18,0,20);
      baked.addColorStop(0,dark?'#ffe49d':'#ffedce');baked.addColorStop(.65,dark?'#efaa51':'#eec389');
      baked.addColorStop(1,dark?'#c97532':'#c38c55');
      c.fillStyle=baked;c.strokeStyle=dark?'#bd752f':'#b97f42';
      c.lineWidth=1.4;c.fill(bone);c.stroke(bone);c.clip(bone);
      for(let i=0;i<170;i++){
        const x=Math.sin(i*3.7)*55,y=Math.cos(i*21)*22;
        circle(c,x,y,((i*47)%10)/10,i%2?'#6c351624':'#fffad64b');
      }
      for(const x of [-16,0,16]){
        circle(c,x,1,2.8,'#fff3c477');circle(c,x,-.25,2.4,'#99451199');
      }
    }
    return art;
  }

  window.makeToys=function(api){
    const {holder,reduced}=api;
    const body=document.createElement('div'),shadow=document.createElement('div');
    body.className='doudou-toy';
    body.style.cssText='position:absolute;left:0;top:0;pointer-events:none;transform-origin:50% 50%;filter:drop-shadow(1px 3px 3px #4d270943);will-change:transform';
    shadow.style.cssText='position:absolute;left:0;top:0;pointer-events:none;filter:none;background:radial-gradient(ellipse,#41200880,transparent 68%);transform-origin:center';
    const sprites={};
    let t=null,raf=0,last=0;
    const residue=new Set();
    function reset(){
      cancelAnimationFrame(raf);raf=0;t=null;
      body.remove();shadow.remove();
      for(const el of residue)el.remove();
      residue.clear();
    }
    function hit(x,y){
      if(!t||t.id!=null)return null;
      return Math.hypot(t.x-x,t.y-y)<t.r*1.4+12?t.kind:null;
    }
    function spark(x,y,dx,dy,size){
      if(reduced||residue.size>=14)return;
      const el=document.createElement('span');
      el.style.cssText='position:absolute;pointer-events:none;filter:none;background:#fff5b8;clip-path:polygon(50% 0,65% 35%,100% 50%,65% 65%,50% 100%,35% 65%,0 50%,35% 35%);';
      Object.assign(el.style,{left:x+'px',top:y+'px',width:size+'px',height:size+'px'});
      holder.append(el);residue.add(el);
      el.animate([{opacity:.9,scale:.75,translate:'0 0'},{opacity:1,scale:1.12,offset:.35},
        {opacity:0,scale:.16,translate:dx+'px '+dy+'px',rotate:'65deg'}],{duration:330,easing:'ease-out'}).onfinish=()=>{residue.delete(el);el.remove()};
    }
    function render(){
      const s=t,d=2.4*s.r;
      const angle=s.angle;
      const sx=s.scale*(1+s.squish),sy=s.scale*(1-s.squish);
      body.style.transform='translate3d('+(s.x-d/2)+'px,'+(s.y-d/2)+'px,0) scale('+sx+','+sy+') rotate('+angle+'rad)';
      const near=1-limit((s.floor-s.r-s.y)/(6*s.r),0,1);
      shadow.style.transform='translate3d('+(s.x-d/2)+'px,'+(s.floor-d/9)+'px,0) scale('+(1.18-.35*near)+')';
      shadow.style.opacity=.1+.62*near;
    }
    let nextSide=1;
    function begin(kind,x,y,id,fromDog=false){
      const W=innerWidth,H=innerHeight;
      const r=limit(Math.min(W*.085,H*.061),23,63)*({ball:1,treat:.98,bone:1.36}[kind]);
      const floor=limit(api.floor(),2*r+4,H);
      const regrab=hit(x,y)===kind;
      const ox=regrab?t.x-x:0,oy=regrab?t.y-y:-.85*r;
      const px=limit(x+ox,r,W-r),py=limit(y+oy,r,floor-r);
      const angle=regrab?t.angle:kind==='ball' ? .18 : -.5;
      reset();
      const sprite=sprites[kind] ||= paint(kind);
      sprite.style.cssText='width:100%;height:100%;display:block';
      body.replaceChildren(sprite);
      body.style.width=body.style.height=shadow.style.width=2.4*r+'px';shadow.style.height=.53*r+'px';
      holder.append(shadow,body);
      t={kind,id,r,floor,W,H,fromDog,x:px,y:py,vx:0,vy:0,ax:x,ay:y,ox,oy,tx:px,ty:py,moved:0,
        angle,spin:0,scale:reduced||regrab?1:.82,squish:0,elastic:0,age:0,bounces:0,ground:0,
        history:[{x,y,time:performance.now()}],state:'held',regrab,charge:0,trail:0};
      t.prevX=px;t.prevY=py;
      render();
      last=performance.now();raf=requestAnimationFrame(frame);
    }
    function move(id,x,y){
      if(!t||t.id!==id||t.state!=='held')return;
      const {r,W,floor}=t;
      t.moved=Math.max(t.moved,Math.hypot(x-t.ax,y-t.ay));
      t.tx=limit(x+t.ox,r,W-r);t.ty=limit(y+t.oy,r,floor-r);
      const now=performance.now();
      t.history.push({x,y,time:now});
      while(t.history.length>2&&(t.history[0].time<now-95||t.history.length>36))t.history.shift();
    }
    function end(id,x,y,cancelled=false){
      if(!t||t.id!==id||t.state!=='held')return;
      if(cancelled){reset();return}
      move(id,x,y);
      const s=t;
      s.id=null;
      const prev=s.history[0],dt=Math.max(.024,(performance.now()-prev.time)*.001);
      s.vx=(x-prev.x)/dt;s.vy=(y-prev.y)/dt;
      const speed=Math.hypot(s.vx,s.vy),unit=Math.min(s.W,s.H);
      const k=Math.min(1,unit*4.2/Math.max(speed,1));
      s.vx*=k;s.vy*=k;
      s.x=s.tx;s.y=s.ty;
      s.spin=limit(s.vx*.006,-10,10);
      s.quick=s.moved<9;
      // A ball held down and released stores energy, while a quick tap sends
      // it directly. A side flick at the floor needs enough lift to skip.
      if(s.fromDog&&s.quick&&!reduced){
        s.vx=nextSide*unit*(.7+.42*s.charge);nextSide*=-1;
        s.vy=-s.H*(.81+.37*s.charge);s.spin=s.vx*.014;
        s.quick=false;
      }else if(s.kind==='ball'&&!reduced&&s.quick&&s.charge>.25){
        s.vy=-s.H*(.82+.84*s.charge);
        s.vx=(api.point(s.kind)[0]-s.x)*(.88+.72*s.charge);
        s.spin=-6-4*s.charge;
        s.quick=false;
      }
      if(!s.quick&&s.floor-s.y<s.r+5&&Math.abs(s.vx)>unit*.55&&s.vy>-.25*s.H){
        s.vy=-Math.min(.72*s.H,Math.abs(s.vx)*.55);
      }
      s.age=0;s.state='free';
      if(s.quick||reduced){
        s.vx=s.vy=0;
        scoop(true);
      }else if(!s.fromDog&&(atMouth()||nearFace(x,y))){
        s.vx*=.08;s.vy*=.08;
        scoop(false);
      }
      render();
    }
    function tap(kind,x,y){begin(kind,x,y,-1);end(-1,x,y)}
    function atMouth(){
      const [x,y]=api.point(t.kind);
      return Math.hypot(t.x-x,t.y-y)<t.r*1.08+8;
    }
    // Fingers cover the lower half of the toy. Accept the actual release
    // point as well as its raised sprite, particularly when feeding by hand.
    function nearFace(x,y){
      const [mx,my]=api.point(t.kind);
      const allowance=t.kind==='ball'?1.42:1.92;
      return Math.hypot((x-mx)*.89,y-my)<t.r*allowance+10;
    }
    // Retain tangential velocity where free flight hands off to the final catch.
    function scoop(auto){
      const s=t,[x,y]=api.point(s.kind),dist=Math.hypot(s.x-x,s.y-y);
      s.state='scoop';s.age=0;
      s.span=reduced ? .075 : limit(.11+.57*dist/s.H,.105,auto ? .51 : .42);
      s.x0=s.x;s.y0=s.y;
      s.dx=limit(s.vx*s.span,-dist,dist)*.5;s.dy=limit(s.vy*s.span,-dist,dist)*.5;
      s.arc=reduced?0:Math.min(dist*.2,s.H*.115,(Math.min(s.y,y)-s.r)*.65);
      s.turn=s.angle;
      s.targetAngle=Math.round(s.angle/tau)*tau+(s.kind==='ball'&&dist>s.r*4?(s.x>x?-tau:tau):0);
      s.targetAngle+=s.kind==='ball' ? .13 : -.12;
    }
    function impact(horizontal,speed){
      const s=t;
      if(speed<100)return;
      s.bounces++;
      const power=limit(speed/(1.85*Math.min(s.W,s.H)),.12,1);
      s.elastic=power*(horizontal?-8:8);
      s.spin=-s.spin*.55+s.vx*.007;
      const x=horizontal?(s.vx>0?s.r*.45:s.W-s.r*.45):s.x;
      const y=horizontal?s.y:(s.vy<0?s.floor-4:s.r*.4);
      for(let i=-1;i<=1;i++)spark(x,y,i*s.r*1.3,y<s.r?s.r*1.3:-s.r*(1.5-.75*Math.abs(i)),7+power*7);
      api.impact(s.kind,x,y,power);
    }
    function step(dt){
      const s=t;
      s.age+=dt;
      s.elastic+=(-915*s.squish-31*s.elastic)*dt;
      s.squish+=s.elastic*dt;
      if(s.state==='held'){
        // Critically damped spring. A heavier chew trails the fingers slightly more.
        const k=s.kind==='bone'?50:68;
        s.vx+=((s.tx-s.x)*k*k-1.78*k*s.vx)*dt;
        s.vy+=((s.ty-s.y)*k*k-1.78*k*s.vy)*dt;
        s.x+=s.vx*dt;s.y+=s.vy*dt;
        if(reduced){s.x=s.tx;s.y=s.ty;return}
        s.angle+=limit(s.vx*.005,-7,7)*dt;
        if(s.kind==='ball'&&s.moved<9){
          s.charge=limit((s.age-.14)/.66,0,1);
          s.elastic+=115*s.charge*dt;
        }
        s.scale+=(1.04+.025*Math.sin(4*s.age)-s.scale)*(1-Math.exp(-23*dt));
        return;
      }
      if(s.state==='scoop'){
        const p=Math.min(1,s.age/s.span),a=p*p*(3-2*p),b=p*(1-p)*(1-p);
        const [x,y]=api.point(s.kind);
        s.x=s.x0+(x-s.x0)*a+s.dx*b;
        s.y=s.y0+(y-s.y0)*a+s.dy*b-4*p*(1-p)*s.arc;
        s.scale=1-.34*a;
        s.angle=s.turn+(s.targetAngle-s.turn)*a;
        if(p===1){
          const style=s.regrab?'又接住啦！':s.ground>=2?'连弹两下！':s.ground?'弹地接住！':s.bounces?'反弹接住！':s.quick?'接住啦！':'稳稳接住！';
          reset();
          api.catch(s.kind,x,y,style);
        }
        return;
      }
      const bouncy=s.kind==='ball',r=s.r;
      const g=s.H*(bouncy?2.48:3.12);
      s.vy+=g*dt;s.vx*=Math.exp(-.23*dt);
      s.x+=s.vx*dt;s.y+=s.vy*dt;s.angle+=s.spin*dt;
      if(s.x<r||s.x>s.W-r){
        s.x=limit(s.x,r,s.W-r);
        const v=Math.abs(s.vx);
        s.vx=-s.vx*(bouncy ? .79 : .51);
        impact(true,v);
      }
      if(s.y<r||s.y>s.floor-r){
        const down=s.y>r;
        s.y=down?s.floor-r:r;
        const v=Math.abs(s.vy);
        s.vy=-s.vy*(bouncy ? .72 : .35);
        s.vx*=bouncy ? .87 : .52;
        if(down)s.ground++;
        impact(false,v);
      }
      if(((!s.fromDog||s.age>.23)&&atMouth())||s.age>(bouncy?1.18:.71)||s.ground>=2||s.bounces>=4||(!bouncy&&s.ground&&s.vy>=0))scoop(false);
    }
    function frame(now){
      const s=t;
      let elapsed=limit((now-last)/1000,0,.06);last=now;
      // Short substeps keep bounces and grabs consistent on slower screens.
      while(elapsed>0&&t===s){
        const dt=Math.min(elapsed,1/180);
        step(dt);elapsed-=dt;
      }
      if(t!==s)return;
      if(s.kind==='ball'&&api.sweep){
        if(api.sweep(s.prevX,s.prevY,s.x,s.y,s.r*.92,true)){
          s.elastic+=3;
          s.spin+=s.vx<0?-1.6:1.6;
        }
        s.prevX=s.x;s.prevY=s.y;
      }
      if(!reduced&&s.state==='free'&&s.age-s.trail>.055&&Math.hypot(s.vx,s.vy)>s.H){
        s.trail=s.age;spark(s.x,s.y,0,-14,8);
      }
      render();
      raf=requestAnimationFrame(frame);
    }
    return {begin,move,end,tap,reset,hit,busy:()=>!!t};
  };
})();
