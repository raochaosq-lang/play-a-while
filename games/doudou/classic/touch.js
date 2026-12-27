// Spring-loaded contact shadows, bent fur, afterglow and short star trails.
// Geometry is in CSS pixels. Draw only while the player is touching or a spring is settling.
window.makeTouch = function(canvas, reduced) {
  const c=canvas.getContext('2d'), tips=new Map(), traces=[];
  let W,H,frame=0,last=0;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function resize(){
    const d=Math.min(2,devicePixelRatio||1,Math.sqrt(1800000/(innerWidth*innerHeight)));
    W=innerWidth; H=innerHeight;
    canvas.width=W*d;canvas.height=H*d;
    c.setTransform(d,0,0,d,0,0);
  }
  const hairs=Array.from({length:150},()=>[Math.random()*Math.PI*2,Math.sqrt(Math.random()),Math.random()]);
  function press(p,t){
    const r=clamp(Math.min(H*.057,W*.104),28,58);
    const a=clamp(p.depth,0,1), q=p.kind==='paw', airy=p.kind==='air';
    c.save();
    c.translate(p.x,p.y);
    c.scale(1+.08*p.speed,1-.11*p.speed);
    if(!airy){
      const g=c.createRadialGradient(0,1,0,0,0,r*1.5);
      g.addColorStop(0,'rgba(95,35,10,'+a*.35+')');
      g.addColorStop(.39,'rgba(122,53,11,'+a*.23+')');
      g.addColorStop(.62,'rgba(255,247,210,'+a*.28+')');
      g.addColorStop(1,'rgba(255,240,200,0)');
      c.fillStyle=g;c.fillRect(-r*2,-r*2,r*4,r*4);
      if(!q && p.kind!=='nose'){
        c.lineCap='round';c.lineWidth=1;
        for(const [angle,len,s] of hairs){
          const dx=Math.cos(angle),dy=Math.sin(angle),u=len*r*1.32;
          const x=dx*u,y=dy*u;
          const force=1-len,drag=r*force*a;
          c.strokeStyle=s<.29?'#72340c':'#ffedcd';c.globalAlpha=force*a*.58;
          c.beginPath();c.moveTo(x,y);
          c.quadraticCurveTo(x+dx*drag*.24,y+dy*drag*.24,x+(dx*.52+p.sx*.62)*drag,y+(dy*.52+p.sy*.62)*drag+3*s);c.stroke();
        }
      }
    }
    const e=p.up ? clamp((t-p.up)/400,0,1) : 0;
    c.globalAlpha=p.up?(1-e)**2*.8:.67;
    c.strokeStyle='#fffce2';c.lineWidth=1.8;
    const radius=r*(.46+.34*a+e*.95+.055*Math.sin((t-p.birth)*.008));
    c.beginPath();c.arc(0,0,Math.max(4,radius),0,Math.PI*2);c.stroke();
    if(!p.up){
      c.beginPath();c.strokeStyle='#ffc658';c.lineWidth=3.5;
      c.arc(0,0,radius,-Math.PI/2,-Math.PI/2+Math.PI*2*clamp((t-p.birth)/1250,0,1));c.stroke();
    }
    c.restore();
  }
  function draw(t){
    const dt=Math.min(.036,(t-last)*.001);last=t;frame=0;
    c.clearRect(0,0,W,H);
    for(const [id,p] of tips){
      if(p.up&&t-p.up>400){tips.delete(id);continue}
      const target=p.up?0:clamp(.43+(t-p.birth)*.00038+.24*p.force,0,1);
      for(let i=0;i<4;i++){
        p.vel+=((target-p.depth)*710-p.vel*(p.up?27:37))*dt*.25;p.depth+=p.vel*dt*.25;
      }
      const ease=Math.exp(-9*dt);p.sx*=ease;p.sy*=ease;p.speed*=ease;
      press(p,t);
    }
    for(let i=traces.length-1;i>=0;i--){
      const k=traces[i],age=(t-k.t)*.001,life=1-age/k.life;
      if(life<=0){traces.splice(i,1);continue}
      c.save();c.translate(k.x+k.dx*age,k.y+k.dy*age+53*age*age);
      c.rotate(k.rot*age);c.globalAlpha=.91*life;c.fillStyle=k.color;
      c.beginPath();const s=k.size*Math.sqrt(life);
      c.moveTo(0,-s);for(let j=0;j<4;j++){c.quadraticCurveTo(0,0,s*.8,0);c.rotate(Math.PI/2)}
      c.fill();c.restore();
    }
    if(tips.size||traces.length)frame=requestAnimationFrame(draw);
  }
  function set(id,x,y,kind,speed=0,pressure=.5){
    if(reduced)return;
    const t=performance.now();
    let p=tips.get(id);
    if(!p||p.up){
      p={x,y,depth:.43,vel:0,birth:t,sx:0,sy:0,speed:0};tips.set(id,p);
    }
    const dx=x-p.x,dy=y-p.y,dist=Math.hypot(dx,dy);
    if(dist>0){
      p.sx=clamp(p.sx*.6+dx/13,-1,1);p.sy=clamp(p.sy*.6+dy/13,-1,1);
    }
    if(!p.kind||dist>3){
      const n=Math.min(10,Math.max(1,Math.ceil(dist/16)));
      for(let i=1;i<=n;i++){
        traces.push({t,x:p.x+dx*i/n,y:p.y+dy*i/n,dx:(Math.random()-.5)*60+dx*.28,dy:-52-Math.random()*73,life:.48+Math.random()*.47,size:2+Math.random()*4+speed*2,rot:Math.random()*5-2.5,color:['#ffeb9e','#fffbe3','#ffbbb1'][traces.length%3]});
      }
      if(traces.length>100)traces.splice(0,traces.length-100);
    }
    Object.assign(p,{x,y,speed,force:pressure,kind});
    if(!frame){last=t;frame=requestAnimationFrame(draw)}
  }
  resize();
  return {set,up(id){const p=tips.get(id);if(p)p.up=performance.now()},
    reset(){tips.clear();traces.length=0;cancelAnimationFrame(frame);frame=0;c.clearRect(0,0,W,H)},resize};
};
