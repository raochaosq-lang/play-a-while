/* 豆豆的新年 · Hand-drawn spark trails and fireworks. No external assets. */
(() => {
  'use strict';
  const tau = 2 * Math.PI;
  const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
  const rand = (a,b) => a + Math.random() * (b-a);
  const colors = ['#ffbf46','#ff577b','#87e4ff','#ff9360','#cf9bff','#79f7d6'];
  const pairs = [[0,1],[2,0],[3,0],[4,1],[5,2],[1,4]];
  const cream = '#fff6c7';
  const time = () => performance.now() / 1000;

  // A small cached sprite per tint, rather than per-frame blur filters.
  const glow = colors.map(color => {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 56;
    const p = tile.getContext('2d'), g = p.createRadialGradient(28,28,0,28,28,28);
    for(const [stop,alpha] of [[0,'ff'],[.1,'e0'],[.25,'77'],[.54,'24'],[1,'00']])
      g.addColorStop(stop,color+alpha);
    p.fillStyle=g;
    p.fillRect(0,0,56,56);
    return tile;
  });

  // A loose constellation of four toes and a bean-shaped pad.
  function paw(t){
    if(t < .46){
      const a = tau*t/.46;
      return [.59*Math.cos(a),.36+.36*Math.sin(a)+.138*Math.cos(2*a)+.088*Math.cos(4*a)];
    }
    const n = (t-.46)/.135, toe = Math.min(3, Math.floor(n)), a = tau*n;
    const dir = toe-1.5;
    return [dir*.434+.15*Math.sin(a)-dir*.05*Math.cos(a),-.68+.155*dir*dir+.2*Math.cos(a)];
  }
  function heart(t){
    const a = tau*t;
    return [Math.sin(a)**3,(5*Math.cos(2*a)+2*Math.cos(3*a)+Math.cos(4*a)-13*Math.cos(a)-2)/16];
  }

  window.makeWish = function makeWish({holder, burst, echo, reduced}){
    const screen = document.createElement('canvas');
    screen.setAttribute('aria-hidden','true');
    screen.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;filter:none;transform:none;';
    screen.hidden=true;
    holder.append(screen);
    const ctx = screen.getContext('2d');
    const fingers = new Map(), blooms = [], designs = [], dust = [];
    let twin=null, next=-1, backup=[];
    let W=0,H=0,unit=1,scale=1,serial=0,active=false,raf=0,painted=-1;
    const motes=Array.from({length:32},()=>[Math.random(),rand(.015,.42),rand(0,10),rand(.6,1.7)]);

    // Leave enough sky for the whole bloom, even after a portrait-to-landscape turn.
    function fit(x,y,r){
      const middle=Math.abs(x-W/2)<H*.187+r*.55;
      const top=W<H*1.15 ? H*.111+7 : Math.abs(x-W/2)+r>W*.28 ? H*.17 : 8;
      const bottom=middle ? H*(W/H>1.83 ? .301 : .363) : H*.625;
      r=Math.min(r,(bottom-top)*.49,W*.31);
      return {x:clamp(x,r+2,W-r-2),y:clamp(y,top+r*.91,bottom-r*.98),r};
    }
    function size(){
      const w = holder.clientWidth || innerWidth, h = holder.clientHeight || innerHeight;
      if(w===W && h===H) return;
      const groups=[...designs,...backup];
      if(W && H){
        for(const group of groups){
          for(const p of group.points){ p.x*=w/W; p.y*=h/H; }
          group.x*=w/W; group.y*=h/H;
          group.sx*=w/W; group.sy*=h/H;
        }
        fingers.clear(); dust.length=blooms.length=0;
      }
      W=w; H=h; unit=clamp(Math.min(w,h)/480,.74,1.68);
      for(const p of groups)Object.assign(p,fit(p.x,p.y,p.base*unit));
      scale=Math.min(devicePixelRatio||1,2, Math.sqrt(2440000/(w*h)));
      screen.width=Math.round(w*scale);
      screen.height=Math.round(h*scale);
      ctx.setTransform(scale,0,0,scale,0,0);
      ctx.lineCap=ctx.lineJoin='round';
      draw(time());
    }
    function flare(x,y,r,k,a){
      ctx.globalAlpha=clamp(a,0,1);
      ctx.drawImage(glow[k],x-r,y-r,2*r,2*r);
    }
    function star(x,y,r,k,a,cross=false){
      flare(x,y,r*3.1,k,a*.84);
      ctx.globalAlpha=clamp(a,0,1);
      ctx.fillStyle=cream;
      ctx.beginPath();
      if(cross){
        ctx.moveTo(x,y-r*1.5);
        ctx.quadraticCurveTo(x+r*.08,y-r*.15,x+r,y);
        ctx.quadraticCurveTo(x+r*.08,y+r*.15,x,y+r*1.5);
        ctx.quadraticCurveTo(x-r*.08,y+r*.15,x-r,y);
        ctx.quadraticCurveTo(x-r*.08,y-r*.15,x,y-r*1.5);
      } else ctx.arc(x,y,r*.47,0,tau);
      ctx.fill();
    }
    function glitter(x,y,k,t,v=1){
      if(reduced)return;
      if(dust.length>=145)dust.shift();
      dust.push({x,y,k,t,vx:rand(-49,49)*unit*v,vy:rand(-90,15)*unit*v,
        life:rand(.38,.89),r:rand(1.1,3.1)*unit,star:Math.random()<.25});
    }
    function ignite(x,y,r,ink,style,t,small=false){
      if(reduced)return;
      const shape=style==='paw'?paw:style==='heart'?heart:null;
      const sparks=[], count=small?17:shape?78:52, spin=rand(-.2,.2);
      for(let i=0;i<count;i++){
        const a=tau*(i+Math.random()*.3)/count+spin;
        const speed=small?rand(.53,1):i%3===0?rand(.26,.58):rand(.78,1.04);
        const [dx,dy]=shape?shape(i/count):[Math.cos(a)*speed,Math.sin(a)*speed];
        sparks.push({dx:r*dx,dy:r*dy,k:ink[(i%3===0||shape&&i%2===0)?1:0],
          end:rand(1.04,1.64)*(small?.76:1),twinkle:rand(0,tau),r:unit*rand(.84,1.6)});
      }
      if(blooms.length>=9)blooms.shift();
      blooms.push({x,y,r,ink,shape,t,sparks});
    }
    function fireworks(b,t){
      const age=t-b.t;
      if(age<0)return;
      // Integrated velocity with viscous drag. All frames share the same trajectory.
      const drag=b.shape?6.8:3.9, u=1-Math.exp(-drag*age);
      const fall=unit*(b.shape?22:44), gravity=fall*(age-u/drag);
      const drift=unit*age*age*6;
      const before=Math.max(0,age-(b.shape?.049:.112));
      const tail=1-Math.exp(-drag*before);
      const gx=drift*(before/(age||1))**2, gy=fall*(before-tail/drag);
      if(age<.54){
        flare(b.x,b.y,b.r*(.62+age),b.ink[0],.61*(1-age/.54));
        star(b.x,b.y,(1-age/.54)*10*unit,b.ink[0],.95,true);
      }
      for(let i=0;i<b.sparks.length;i++){
        const s=b.sparks[i], progress=age/s.end;
        if(progress>=1)continue;
        const x=b.x+u*s.dx+drift,y=b.y+u*s.dy+gravity;
        const alpha=Math.min(1,(1-progress)*1.88)*(.83+.17*Math.sin(age*21+s.twinkle));
        const tailX=b.x+tail*s.dx+gx,tailY=b.y+tail*s.dy+gy;
        if(!b.shape || age<.35){
          ctx.strokeStyle=colors[s.k];ctx.lineWidth=s.r*(2.36-progress);
          ctx.globalAlpha=alpha*(b.shape ? .24 : .72);
          ctx.beginPath();ctx.moveTo(tailX,tailY);ctx.lineTo(x,y);ctx.stroke();
          ctx.lineWidth=s.r*.76;ctx.globalAlpha=alpha*.87;ctx.strokeStyle=cream;ctx.stroke();
        }
        star(x,y,s.r*(i%7?1.43:2.58),s.k,alpha,i%7===0);
      }
    }

    function trail(p,lit,t,weight){
      const a=p.points;
      const dissolve = lit || !p.dissolve ? 1 : reduced ? 0 : clamp(1-(t-p.t)*1.3,0,1);
      if(a.length>1 && dissolve){
        const opacity=lit ? .9 : weight*.66*dissolve;
        ctx.strokeStyle=colors[p.ink[0]];
        ctx.globalAlpha=opacity*.41;ctx.lineWidth=unit*(lit?5:3.7);
        ctx.beginPath();ctx.moveTo(a[0].x,a[0].y);
        for(let i=1;i<a.length;i++)ctx.lineTo(a[i].x,a[i].y);
        if(lit)ctx.lineTo(p.x,p.y);
        ctx.stroke();
        ctx.lineWidth=unit*(lit?1.8:1.13);ctx.globalAlpha=opacity;ctx.strokeStyle=cream;ctx.stroke();
        for(let i=0;i<a.length;i+=4){
          const {x,y}=a[i];
          star(x,y,unit*(i%16===0?3.6:1.95),p.ink[i%8?0:1],weight*dissolve*(.79+.21*Math.cos(t*2+i)),i%16===0);
        }
      }
      if(lit){
        const u=clamp((t-p.start)/1.15,0,1),r=(13+u*17)*unit;
        flare(p.x,p.y,r*1.88,p.ink[0],.84);
        star(p.x,p.y,unit*7,p.ink[0],1,true);
        for(let i=0;i<10;i++){
          const angle=i*tau/10+(reduced?0:t*1.6);
          star(p.x+r*Math.cos(angle),p.y+r*Math.sin(angle),unit*(1.4+1.4*u),p.ink[i%2],.89,i%3===0);
        }
        if(!reduced&&t-p.last>.055){
          p.last=t;
          glitter(p.x,p.y,p.ink[0],t);
        }
      }else{
        if(!reduced && p.delay && t-p.t<p.delay+.13){
          const progress=(t-p.t)/p.delay;
          for(let j=0;j<11;j++){
            const u=progress-j*.045;
            if(u<0||u>1)continue;
            const x=p.sx+(p.x-p.sx)*u+Math.sin(Math.PI*u)*p.bend;
            const y=p.sy+(p.y-p.sy)*(u*(1.56-.56*u));
            star(x,y,unit*(j?2.5-j*.15:5.3),p.ink[j%2],1-j*.085,!j);
          }
        }
        // Keep the player's pattern after the fast flight so it can be photographed.
        const reveal=reduced?1:clamp((t-p.t-.31)/.65,0,1);
        const shape=p.style==='paw'?paw:p.style==='heart'?heart:null;
        const m=shape?p.outline.length:19;
        if(reveal>0){
          for(let i=0;i<m;i++){
            const angle=tau*i/m,r=p.r*(i%2 ? .94 : .69);
            const x=shape?p.x+p.r*p.outline[i][0]:p.x+r*Math.cos(angle);
            const y=shape?p.y+p.r*p.outline[i][1]:p.y+r*Math.sin(angle);
            const shimmer=.76+.24*Math.sin(i*7.77+t*2.3);
            star(x,y,unit*(i%7===0?3.7:2.32),p.ink[i%2],weight*reveal*shimmer,i%7===0);
          }
          if(!shape)star(p.x,p.y,unit*6,p.ink[0],weight*reveal,true);
        }
      }
    }

    // Replay the actual strokes in order. No timers are left running if a
    // player interrupts to draw another star, rotates the phone or goes home.
    function replay(){
      if(reduced||!active||!designs.length)return;
      dust.length=blooms.length=0;
      const t=time();
      for(const [i,p] of designs.entries())p.t=t+i*.575;
      next=0;
      redraw();
    }
    function stopReplay(){
      if(next<0)return;
      next=-1;
      const old=time()-2;
      for(const p of designs)p.t=old;
      blooms.length=0;
    }
    function draw(t){
      if(next>=0){
        while(next<designs.length&&t>=designs[next].t){
          const p=designs[next++];
          ignite(p.x,p.y,p.r,p.ink,p.style,p.t+p.delay);
          if((p.style==='line'||p.style==='comet')&&p.points.length>9){
            for(let j=0;j<3;j++){
              const a=p.points[Math.floor(j*p.points.length/3)];
              ignite(a.x,a.y,p.r*.4,p.ink,'spark',p.t+.14*(3-j),true);
            }
          }
          if(t-p.t<.15)echo?.(p.x);
        }
        if(next===designs.length)next=-1;
      }
      ctx.clearRect(0,0,W,H);
      for(const [x,y,phase,r] of motes){
        star(x*W,y*H,r*unit,0,.38+.22*Math.sin(t*1.64+phase),r>1.3);
      }
      for(let i=0;i<designs.length;i++){
        const p=designs[i];
        if(t<p.t)continue;
        const rank=designs.length-i-1;
        const weight=clamp(1-rank*.105,.14,1);
        trail(p,false,reduced?p.t:t,weight);
      }
      for(let i=blooms.length-1;i>=0;i--){
        const b=blooms[i];
        if(t-b.t>1.68)blooms.splice(i,1);
        else fireworks(b,t);
      }
      for(const p of fingers.values())trail(p,true,t,1);
      for(let i=dust.length-1;i>=0;i--){
        const p=dust[i],age=t-p.t;
        if(age>=p.life){dust.splice(i,1);continue}
        const speed=(1-Math.exp(-3.1*age))/3.1;
        star(p.x+p.vx*speed,p.y+speed*p.vy+68*age*age*unit,p.r,p.k,1-age/p.life,p.star);
      }
      ctx.globalAlpha=1;
      painted=t;
    }
    function frame(){
      raf=0;
      if(!active || document.hidden)return;
      const t=time();
      const busy = fingers.size||blooms.length||dust.length||next>=0;
      if(!reduced && t-painted>(busy ? .009 : .092))draw(t);
      if(!reduced)raf=requestAnimationFrame(frame);
    }
    function redraw(){
      if(!active)return;
      draw(time());
      if(!reduced&&!raf)raf=requestAnimationFrame(frame);
    }
    function begin(id,x,y){
      if(!active || fingers.size>=8 || !Number.isFinite(x+y))return;
      stopReplay();
      x=clamp(x,0,W);y=clamp(y,0,H);
      if(!fingers.size)twin=null;
      const t=time();
      const p={x,y,start:t,last:t,lastMove:t,ink:pairs[serial++%pairs.length],r:0,
        points:[{x,y}],length:0,distance:0,fast:0,dual:fingers.size>0};
      for(const other of fingers.values())other.dual=true;
      fingers.set(id,p);
      redraw();
    }
    function move(id,x,y){
      const p=fingers.get(id);if(!p || !Number.isFinite(x+y))return;
      x=clamp(x,0,W);y=clamp(y,0,H);
      const t=time(),dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);
      if(d<.15)return;
      const speed=d/Math.max(.009,t-p.lastMove)/unit;
      p.fast=Math.max(p.fast*.93,speed);
      p.length+=d;
      p.distance+=d;
      const step=unit*5;
      while(p.distance>=step){
        p.distance-=step;
        const X=x-p.distance*dx/d,Y=y-p.distance*dy/d;
        if(p.points.length>=360)p.points.shift();
        p.points.push({x:X,y:Y});
        glitter(X,Y,p.ink[p.points.length%2],t,clamp(speed/660,.4,1.5));
      }
      p.x=x;p.y=y;p.lastMove=t;
      if(reduced)draw(t);
    }
    function end(id,x,y,cancelled){
      const p=fingers.get(id);
      if(!p)return;
      if(!cancelled)move(id,x,y);
      fingers.delete(id);
      if(cancelled){redraw();return}
      x=p.x; y=p.y;
      const t=time(),dt=t-p.start,pts=p.points;
      const len=p.length/unit, chord=Math.hypot(x-pts[0].x,y-pts[0].y)/unit;
      // Isoperimetric quotient distinguishes a genuine loop from back-and-forth rubs.
      let area=0,midX=0,midY=0,overFace=false;
      const faceWidth=Math.min(H*.175,W*.36);
      for(let i=0;i<pts.length;i++){
        const a=pts[i], b=pts[(i+1)%pts.length];
        area+=a.x*b.y-b.x*a.y;
        midX+=a.x;midY+=a.y;
        if(Math.abs(a.x-W*.5)<faceWidth && a.y>H*.46)overFace=true;
      }
      const roundness = tau*Math.abs(area)/(p.length*p.length+1);
      const loop=len>97 && chord<len*.197 && chord<87 && roundness>.72;
      const hold=len<55 && dt>.56;
      const fast=len>75 && len/(dt+.05)>440;
      const style=loop?'heart':hold?'paw':fast?'comet':p.dual?'twin':len>45?'line':'spark';
      const title={heart:'心愿花火',paw:'豆豆的爪印',comet:'流星雨',twin:'双星相伴',line:'星光画笔',spark:'星愿花火'}[style];
      const energy=clamp(.25+dt*.42+Math.min(len/1270,.3)+Math.min(.3,p.fast/3600),.25,1);
      const base=(67+energy*40)*(loop||hold?1.08:1);
      const {x:cx,y:cy,r:radius}=fit(loop?midX/pts.length:x,loop?midY/pts.length:y-unit*14,base*unit);
      const delay=(!loop||overFace)&&y>cy+radius ? clamp((y-cy)/H*.5,.13,.32) : 0;
      if(delay)for(let i=0;i<8;i++)glitter(x,y,p.ink[i%2],t,1.78);
      if(style==='comet'||style==='line'){
        const steps=clamp(Math.floor(len/110),1,5);
        for(let i=0;i<steps;i++){
          const q=pts[Math.floor(i*(pts.length-1)/steps)];
          ignite(q.x,q.y,radius*.37,p.ink,'spark',t+.126*(steps-i),true);
        }
      }
      ignite(cx,cy,radius,p.ink,style,t+delay);
      if(energy>.7&&!loop&&!hold){
        for(const dir of [-1,1])ignite(cx+dir*radius*.65,cy-radius*.45,radius*.43,[p.ink[1],0],'spark',t+delay+.34,true);
      }
      const shape=loop?heart:hold?paw:null;
      let line=pts.length>4?pts:[];
      if(style==='twin'){
        if(twin){
          const [tx,ty]=twin;
          // Link a pair of taps with a little bridge of stars.
          const length=Math.hypot(cx-tx,cy-ty);
          const count=Math.ceil(length/(6*unit));
          if(count>3)line=Array.from({length:count+1},(_,i)=>{
            const f=i/count;
            return {x:tx+(cx-tx)*f,y:ty+(cy-ty)*f+Math.sin(f*Math.PI)*Math.min(H*.04,length*.2)};
          });
          if(length>radius*2)ignite((tx+cx)/2,(ty+cy)/2+H*.04,radius*.36,[0,4],'spark',t+delay+.22,true);
          twin=null;
        }else twin=[cx,cy];
      }
      if(designs.length>=8)designs.shift();
      designs.push({x:cx,y:cy,r:radius,base,ink:p.ink,points:line,t,style,
        delay,sx:x,sy:y,bend:unit*rand(-20,20),dissolve:loop||overFace,
        outline:shape?Array.from({length:68},(_,i)=>shape(i/68)):null});
      backup=[];
      redraw();
      burst?.(cx,cy,energy,title);
    }
    // A gesture remembered from the sofa opens in its own part of the sky.
    function welcome(shape,index,total){
      if(!active||!W)return;
      stopReplay();
      backup=[];
      const base=Math.min(H*.095,W*.128,88)/unit,ink=pairs[serial++%pairs.length];
      const {x,y,r}=fit(W*(.5+(index-(total-1)/2)*.25),H*(total===3&&index===1 ? .20 : .275),base*unit);
      const map=shape==='paw'?paw:shape==='heart'?heart:null;
      const t=time();
      if(designs.length>=8)designs.shift();
      designs.push({x,y,r,base,ink,points:[],t,style:shape,
        delay:.25,sx:W*.5,sy:H*.66,bend:(x-W*.5)*.35,
        outline:map?Array.from({length:68},(_,i)=>map(i/68)):null});
      ignite(x,y,r,ink,shape,t+.25);
      redraw();
    }
    function reset(){
      stopReplay();
      if(designs.length)backup=designs.slice();
      else if(backup.length){designs.push(...backup);backup=[];redraw();return}
      fingers.clear();
      designs.length=blooms.length=dust.length=0;
      ctx.clearRect(0,0,W,H);
      redraw();
    }
    function set(on){
      active=!!on;screen.hidden=!active;
      if(active){size();redraw()}
      else{
        stopReplay();
        fingers.clear();blooms.length=dust.length=0;
        cancelAnimationFrame(raf);raf=0;
      }
    }
    function paint(context,w,h){
      if(!W||!H)return;
      draw(time());
      context.drawImage(screen,0,0,w,h);
    }
    window.addEventListener('resize',()=>{if(active)size()});
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){fingers.clear();cancelAnimationFrame(raf);raf=0}
      else if(active)redraw();
    });
    return {set,begin,move,end,reset,paint,welcome,replay,count:()=>designs.length,canRestore:()=>backup.length>0};
  };
})();
