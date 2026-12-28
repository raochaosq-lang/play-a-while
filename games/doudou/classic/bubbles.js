// Soap film toys. Each bubble has a home to the side of Doudou, so its
// bobbing and collisions never permanently hide his face. No timers to beat.
window.makeBubbles = function({holder,reduced,pop,face}){
  const bubbles=[],tau=2*Math.PI,rand=(a,b)=>a+Math.random()*(b-a);
  const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
  const colors=['#66edff','#ff9dcc','#ffe15f','#b5a2ff','#8dffd5'];
  const jets=new Map();
  let raf=0,last=0,live=false,H,W,chain=0,lastPop=-1000;
  function soap(i){
    const art=document.createElement('canvas');
    art.width=art.height=200;art.className='soap';
    const ctx=art.getContext('2d');
    ctx.translate(100,100);
    const tint=colors[i%colors.length];
    const g=ctx.createRadialGradient(-8,-16,5,0,0,87);
    g.addColorStop(0,'#fffdf21a');g.addColorStop(.52,tint+'34');
    g.addColorStop(.77,tint+'60');g.addColorStop(.93,'#ffffffa1');g.addColorStop(1,tint+'f7');
    ctx.beginPath();ctx.arc(0,0,86,0,tau);ctx.fillStyle=g;ctx.fill();
    ctx.strokeStyle='#fffbecf2';ctx.lineWidth=4;ctx.stroke();
    ctx.lineCap='round';
    for(const [a,b,c,r,w] of [[3.48,4.47,'#ffffff',69,12],[4.71,5.04,'#ffffffd0',70,6],[.31,1.32,'#fff2b0',74,8],[1.38,2.33,'#ffc3e1',76,8],[.64,2.08,'#ffffffaa',63,3]]){
      ctx.beginPath();ctx.arc(0,0,r,a,b);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();
    }
    ctx.fillStyle='#fffff4';ctx.save();ctx.translate(49,-47);
    ctx.beginPath();ctx.moveTo(0,-18);
    for(let j=0;j<4;j++){ctx.quadraticCurveTo(0,0,18,0);ctx.rotate(tau/4)}ctx.fill();ctx.restore();
    ctx.beginPath();ctx.arc(-61,-4,6,0,tau);ctx.fill();
    return art;
  }
  function activate(b,t,delay){
    b.size=0;b.vx=b.vy=0;b.wobble=0;b.born=t+delay;
    b.x=b.hx;b.y=b.hy+(reduced?0:rand(15,48));b.el.hidden=true;
  }
  function reset(){
    cancelAnimationFrame(raf);live=false;
    jets.clear();
    bubbles.length=0;holder.replaceChildren();chain=0;
  }
  // Hold an empty spot or keep a finger on a popped bubble to blow a chain.
  // A short grace period lets the new bubbles leave the finger that made them.
  function breathe(id,x,y){
    if(!live||reduced)return;
    const f=jets.get(id);
    if(f){f.x=x;f.y=y}
    else jets.set(id,{x,y,next:performance.now()+430,angle:rand(0,tau)});
  }
  function blow(f,t){
    f.next=t+215;
    if(bubbles.length>=16)return;
    const r=clamp(Math.min(W,H)*rand(.033,.063),13,40);
    f.angle+=2.4;
    const el=soap(Math.floor(rand(0,5)));
    el.style.width=el.style.height=(r*2.32)+'px';holder.append(el);
    const x=clamp(f.x,r+2,W-r-2),y=clamp(f.y-12,r+2,H*.75);
    bubbles.push({el,x,y,r,born:t,phase:f.angle,size:0,wobble:0,free:true,
      vx:Math.sin(f.angle)*255,vy:-139+Math.cos(f.angle)*80});
  }
  function play(){
    reset();live=true;
    W=innerWidth;H=innerHeight;
    const big=W>H*1.12;
    const n=big?5:3;
    const coords=big?[[.135,.39],[.842,.61],[.238,.57],[.916,.32],[.077,.688]]:[[.105,.51],[.882,.52],[.205,.66]];
    last=performance.now();
    const base=clamp(Math.min(H*.054,W*.071),22,56);
    for(let i=0;i<n;i++){
      const r=base*[1,.81,.7,.69,.74][i], el=soap(i),[u,v]=coords[i];
      el.style.width=el.style.height=(r*2.32)+'px';holder.append(el);
      const b={el,r,hx:W*u,hy:H*v,phase:rand(0,tau)};
      activate(b,last,i*123);
      bubbles.push(b);
    }
    raf=requestAnimationFrame(animate);
  }
  function burst(b,byToy){
    const now=performance.now();
    chain=now-lastPop<750?chain+1:1;lastPop=now;
    for(const other of bubbles){
      if(other===b||other.size<.6)continue;
      const dx=other.x-b.x,dy=other.y-b.y,len=Math.hypot(dx,dy)||1;
      const impulse=Math.min(210,18000/len);
      other.vx+=dx*impulse/len;other.vy+=dy*impulse/len;
      other.wobble+=2;
    }
    if(!reduced){
      for(let j=0;j<12;j++){
        const d=document.createElement('i'),a=j*tau/12,dx=Math.sin(a)*b.r,dy=Math.cos(a)*b.r;
        d.className='drop';
        Object.assign(d.style,{left:b.x+'px',top:b.y+'px',background:j%2?colors[j%5]:'#fffada'});
        holder.append(d);
        d.animate([{translate:dx*.66+'px '+dy*.66+'px',scale:.7},
          {translate:dx*1.52+'px '+dy*1.52+'px',scale:1.1,offset:.28},
          {translate:dx*2+'px '+(dy*2+22)+'px',scale:.15,opacity:0}],
          {duration:rand(300,570),easing:'ease-out'}).onfinish=()=>d.remove();
      }
    }
    pop(b.x,b.y,b.r,chain,byToy);
    if(b.free){b.gone=true;b.size=0;b.el.remove()}
    else activate(b,now,rand(390,890));
  }
  // Sweep an entire segment; very fast flicks cannot tunnel past a bubble.
  function probe(x0,y0,x,y,r=7,toy=false){
    if(!live)return false;
    const dx=x-x0,dy=y-y0,d2=dx*dx+dy*dy;
    let hit=false;
    for(const b of bubbles){
      if(b.size<.45||b.free&&!toy&&performance.now()-b.born<245)continue;
      const a=d2>0?clamp(((b.x-x0)*dx+(b.y-y0)*dy)/d2,0,1):0;
      const u=x0+a*dx-b.x,v=y0+a*dy-b.y,len=Math.hypot(u,v);
      if(len<Math.max(18,b.r*b.size)+r){
        burst(b,toy);hit=true;
      }else if(!reduced&&len<r+b.r+43){
        b.vx-=u*1.4;b.vy-=v*1.4;b.wobble+=.38;
      }
    }
    return hit;
  }
  function animate(t){
    let dt=clamp((t-last)/1000,0,.04);last=t;
    const [fx,fy,span]=face();
    for(const f of jets.values())if(t>=f.next)blow(f,t);
    for(let i=bubbles.length-1;i>=0;i--){
      const b=bubbles[i];
      if(t<b.born)continue;
      const life=(t-b.born)/1000;
      if(b.gone||b.free&&(life>6.6||b.y<-b.r)){b.el.remove();bubbles.splice(i,1);continue}
      b.size=reduced?1:1-Math.exp(-11*life)*Math.cos(12*life);
      b.el.hidden=false;
      const a=b.phase+t*.0012;
      if(b.free){
        // Float around the dog's brow as if caught by his breath.
        const side=(b.x-fx)/span, rise=(b.y-fy)/span;
        const air=clamp(1-(side/1.4)**2-(rise/1.22)**2,0,1);
        b.vx+=dt*air*span*7*(side>=0?1:-1);
        b.vx+=dt*(36*Math.cos(a)-1.65*b.vx);
        b.vy+=dt*(-71-1.91*b.vy);
        b.x+=b.vx*dt;b.y+=b.vy*dt;
        if(b.x<b.r||b.x>W-b.r){b.vx*=-.7;b.x=clamp(b.x,b.r,W-b.r)}
        b.el.style.opacity=clamp((6.6-life)*2,0,1)*clamp((b.y/H-.095)*9,0,1)*(1-.77*air);
        if(b.y<H*.095)b.gone=true;
      }else{
        const tx=b.hx+Math.cos(a)*b.r*.33,ty=b.hy+Math.sin(a*.91)*b.r*.65;
        b.vx+=dt*(16*(tx-b.x)-5.7*b.vx);b.vy+=dt*(16*(ty-b.y)-5.7*b.vy);
        b.x=reduced?b.hx:clamp(b.x+b.vx*dt,b.r+3,W-b.r-3);
        b.y=reduced?b.hy:clamp(b.y+b.vy*dt,H*.26,H*.72);
      }
      b.wobble*=Math.exp(-5*dt);
      const squish=reduced?0:clamp(Math.cos(2*a)*.034+b.wobble*Math.sin(a*14)*.065,-.16,.16);
      b.el.style.transform='translate3d('+(b.x-b.r*1.16)+'px,'+(b.y-b.r*1.16)+'px,0) scale('+b.size*(1+squish)+','+b.size*(1-squish)+')';
    }
    if(live)raf=requestAnimationFrame(animate);
  }
  function spray(x,y){
    if(!live||reduced)return;
    const f={x,y,angle:Math.random()*tau};
    for(let i=0;i<3;i++)blow(f,performance.now());
  }
  return {play,reset,probe,breathe,spray,lift:id=>jets.delete(id),cancel:()=>jets.clear()};
};
