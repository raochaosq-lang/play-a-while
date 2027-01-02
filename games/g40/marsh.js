// The bank, petals, irises and mottled skin are painted once at close range.
// Each singer is assembled in its own little reflection buffer. Its eyes,
// vocal sac, feet and head can all move independently over the floating leaf.
(() => {
  'use strict';
  const {sin,cos,exp,PI,sqrt,abs}=Math,TAU=2*PI;
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const ease=v=>v*v*(3-2*v);
  const amber='#ffdc74',mint='#a2fff2',ice='#8be7ff';
  const palette=[mint,amber,ice];
  function buf(w,h,s=1){
    const a=document.createElement('canvas');
    a.width=Math.ceil(w*s);a.height=Math.ceil(h*s);
    const c=a.getContext('2d');c.scale(s,s);return c;
  }
  function seed(z){
    return ()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296);
  }
  function stroke(c,line,w){
    c.strokeStyle=line;c.lineWidth=w;c.stroke();
  }
  function fill(c,color,edge,width){
    c.fillStyle=color;c.fill();if(edge)stroke(c,edge,width);
  }
  function oval(c,x,y,rx,ry,color,a=0){
    c.beginPath();c.ellipse(x,y,rx,ry,a,0,TAU);fill(c,color);
  }
  function shade(g,cols){cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g;}
  function wash(c,x,y,u,v,...cols){return shade(c.createLinearGradient(x,y,u,v),cols);}
  function sun(c,x,y,r,...cols){return shade(c.createRadialGradient(x,y,0,x,y,r),cols);}
  function glint(c,x,y,r,a=1){
    oval(c,x,y,r*1.25,r*.5,'rgba(255,255,255,'+a+')',-.47);
    oval(c,x+r*1.45,y-r*.57,.34*r,.25*r,'rgba(244,255,254,'+a+')');
  }
  function patch(c,path,color,edge,w){
    const p=new Path2D(path);
    c.fillStyle=color;c.fill(p);
    if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(p);}
  }
  function line(c,x,y,a,b,u,v,col,w){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(a,b,u,v);stroke(c,col,w);
  }
  function mirror(c,fn){
    for(const direction of [-1,1]){c.save();c.scale(direction,1);fn(direction);c.restore();}
  }
  function pearl(c,x,y,r){
    oval(c,x+r*.15,y+r*.43,r*1.12,r*.64,'#062727ba');
    oval(c,x,y,r,r*.88,sun(c,x,y-r*.33,1.27*r,'#9bdbf0','#094858','#6ddbdc','#ebfff5'));
    glint(c,x-r*.37,y-r*.49,r*.33);
  }
  function leaf(){
    const c=buf(252,130,2);c.translate(126,72);
    const rng=seed(5093);
    const edge=new Path2D();
    for(let k=0;k<=156;k++){
      const a=k*TAU/156;
      const r=1+.037*sin(5*a)+.016*cos(18*a)-.54*exp(-235*(a-1.22)**2);
      edge.lineTo(cos(a)*r*113,sin(a)*r*48-5+2.4*cos(a*5.1));
    }
    edge.closePath();
    c.save();c.translate(0,4);c.fillStyle='#001a23db';c.fill(edge);c.restore();
    c.fillStyle=wash(c,0,-55,2,44,'#98d895','#398961','#24604e','#0d3b34','#215449','#5ea669');c.fill(edge);
    c.save();c.clip(edge);
    c.fillStyle=sun(c,-38,-24,91,'#a8c8737d','#6ac88538','#03362000');c.fillRect(-120,-56,240,113);
    for(let k=0;k<22;k++){
      const a=(k+.31*rng())*TAU/22,x=140*cos(a),y=63*sin(a)-8;
      const u=136*cos(a+.29),v=63*sin(a+.29)-8;
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(x*.44,y*.54+6,x,y);
      c.lineTo(u,v);c.quadraticCurveTo(u*.42,v*.51+4,0,0);
      fill(c,wash(c,x*.63,y*.63,u*.63,v*.63,'#01282b83','#75da8431','#093e4247'));
      line(c,0,0,x*.44,y*.54+6,x,y,'#183d36b7',2);
      line(c,0,0,x*.44,y*.54+5,x,y,'#e2eea678',.81);
      for(let j=0;j<13;j++){
        const w=rng()*.7+.13;
        line(c,x*w,y*w+3,x*w*.87+u*w*.25,y*w*.87+v*w*.25+2,x*w*.4+u*w*.78,y*w*.4+v*w*.78,'#c5f1a633',.43);
      }
    }
    for(let i=0;i<321;i++){
      c.fillStyle=i%3?'#e5ff962b':'#212d3753';
      c.fillRect(rng()*234-117,rng()*111-57,1+rng()*1.4,.35+rng());
    }
    c.restore();c.strokeStyle=wash(c,-107,-34,95,8,'#9cebc2','#e6ffb7','#327c57','#aeefa9');c.lineWidth=.88;c.stroke(edge);
    for(let j=0;j<23;j++){
      const a=rng()*TAU,r=rng()*.25+.57;
      pearl(c,109*r*cos(a),46*r*sin(a)-4,1.12+rng()**2*3.2);
    }
    return c.canvas;
  }
  function jewel(i,pond){
    const c=buf(128,120,1.5);c.translate(64,60);
    const col=RainPiano.notes[i].color;
    oval(c,0,21,59,24,'#02152187');
    oval(c,0,22,54,22,'#082a2d9f');
    oval(c,0,11,53,39,wash(c,2,15,4,49,'#132d31',col,'#104348'));
    oval(c,0,4,54,41,sun(c,0,-6,53,'#041a2b','#09394b',col+'dc','#e8fff0'));
    c.save();c.clip();
    oval(c,0,9,51,35,sun(c,9,7,50,'#0d2f39','#124651',col+'ab'));
    // Refract the mountains, crescent and uneven lake bottom through
    // the body. Only the rim of the sphere carries the pitch tint.
    const sky=pond.sky,water=pond.bed.water.reflection;
    const grid=buf(146,116),img=grid.createImageData(146,116);
    for(let py=0;py<116;py++)for(let px=0;px<146;px++){
      const u=(px-72.5)/72,v=(py-57.5)/57,d=u*u+v*v;
      if(d>1)continue;
      const z=sqrt(1-d),w=1-z,k=4*(py*146+px);
      const x=.468+u*(.346+.109*d)+.055*sin(i);
      const y=.37+v*(.432+.21*d)-.061*z;
      const a=4*(Math.floor(clamp(.37-v*.642+.11*w)*191)*sky.width+Math.floor(x*383));
      const b=4*(Math.floor(clamp(y)*383)*water.width+Math.floor((1-x)*383));
      const side=clamp((v+.21)*2.98+.31*w),fresnel=w*w*114;
      for(let j=0;j<3;j++)img.data[k+j]=lerp(sky.data[a+j]*1.48,water.data[b+j]*1.93,side)+fresnel;
      img.data[k+3]=clamp(.62-.82*w)*255;
    }
    grid.putImageData(img,0,0);
    c.drawImage(grid.canvas,-53,-38,106,84);
    c.beginPath();c.ellipse(0,12,49,27,0,.1,PI-.19);stroke(c,col+'bb',4.05);
    c.beginPath();c.ellipse(-2,-11,42,20,-.07,3.03,6.45);stroke(c,'#e4ffff82',1.4);
    oval(c,-4,-18,44,18,wash(c,0,-38,0,-4,'#f9fffbd9',col+'93','#ffffff00'),-.12);
    for(let k=0;k<4;k++)line(c,13,35+k,25,37,43+k,17-k*3,'#f4ffeab7',.92);
    glint(c,-24,-25,8.2);glint(c,36,-18,3.1,.8);
    c.restore();line(c,-36,43,-3,52,27,45,col+'97',1.2);
    return c.canvas;
  }
  const greens=['#e5ffc0','#a6d853','#61a434','#2c773c','#154631','#092e25'];
  const blues=['#d3fff7','#74ddc3','#36aa9a','#157b77','#125357','#0b313c'];
  // These tiny ridges catch the sky on one side, warm light from the
  // water on the other. Bake them into the skin, never repaint per frame.
  function skinGrain(c,rng,n,w,h){
    for(let k=0;k<n;k++){
      const x=rng()*w-w/2,y=rng()*h-h/2;
      const r=.23+rng()**4*1.46,angle=rng()-.5;
      oval(c,x,y,r,r*.76,'#0629172a',angle);
      oval(c,x-.16*r,y-.53*r,r*.78,r*.42,k%4?'#ecffd131':'#fffce262',angle);
    }
  }
  function head(blue){
    const c=buf(160,116,2.25);c.translate(80,63);
    const rng=seed(blue?715:350),s=blue?blues:greens;
    const shape=new Path2D('M-69 3 C-69 -13 -63 -16 -61 -31 C-57 -53 -39 -60 -25 -49 C-14 -40 -13 -41 0 -42 C13 -41 15 -40 24 -49 C38 -60 58 -52 61 -31 C63 -16 69 -13 69 3 C68 24 34 35 0 35 C-32 35 -68 26 -69 3Z');
    c.fillStyle=wash(c,0,-49,3,30,...s);c.fill(shape);
    c.save();c.clip(shape);
    c.save();c.scale(1,.54);
    oval(c,0,-47,58,39,sun(c,-4,-45,44,s[1],s[1]+'00'));
    c.restore();
    mirror(c,()=>{
      oval(c,40,-26,26,29,wash(c,30,-52,51,-4,s[0],s[2],s[4],s[5]));
      line(c,17,-35,36,-66,56,-39,'#f6ffe2b6',1.45);
      patch(c,'M18 -21 Q22 -3 39 -3 Q61 -4 61 -24 Q69 1 49 9 L22 6Z',
        wash(c,53,-21,47,6,s[5],s[4],s[1]));
      oval(c,47,6,22,15,sun(c,43,-2,22,s[1],s[2],s[3]),-.23);
      oval(c,51,5,14,9,sun(c,53,5,13,'#ffb75d65','#f3c04300'),-.23);
      line(c,30,1,48,-8,58,-2,'#f7ffc380',1.12);
      for(let j=0;j<33;j++){
        const x=17+rng()*49,y=2-rng()*48;
        oval(c,x,y,.5+rng()*3,.6+rng()*1.7,s[5]+'40',rng()-.5);
      }
      line(c,63,-17,58,-3,45,-3,s[0]+'91',.86);
    });
    patch(c,'M-70 4 Q-52 9 -37 11 Q3 18 37 11 Q52 9 70 4 L70 44 L-70 44Z',
      wash(c,-4,9,0,36,'#abaf60','#fff7be','#e5d69d','#82884f'));
    c.save();c.translate(0,-.4);c.scale(1,.42);
    oval(c,0,-5,60,43,sun(c,-6,-13,59,s[1],s[2],s[3],s[4]+'00'));
    c.restore();
    line(c,-24,-7,-2,-16,20,-6,'#ffffc12b',4);
    line(c,-22,-8,-5,-14,7,-10,'#ffffdea6',1.12);
    skinGrain(c,rng,1130,140,94);
    mirror(c,()=>{
      oval(c,10,-2,4.7,3.1,sun(c,11,-2,5,s[4],s[2]+'00'),-.49);
      oval(c,10,-2,2.05,1.17,s[5],-.46);
      line(c,7,-2,9,-5,12,-5,'#ffffdfc9',1.19);
      oval(c,54,7,3.9,1.65,s[5]+'8c',-.37);
      line(c,49,11,56,10,59,7,'#fffeccdf',1.12);
      line(c,61,-13,73,-1,63,14,'#daffed6f',1.6);
    });
    c.restore();
    c.strokeStyle=wash(c,0,-54,0,30,'#ffffe2','#b2ffe1ae','#b6ffbd63','#44765200');
    c.lineWidth=1.2;c.stroke(shape);
    glint(c,-25,-6,1.9,.72);glint(c,-15,-37,1.44,.69);
    pearl(c,4,-33,3.04);pearl(c,10,-30,1.31);
    return c.canvas;
  }
  function iris(blue){
    const c=buf(48,48,3);c.translate(24,24);
    const pale=blue?'#deffdf':'#ffe78b',shadow=blue?'#589886':'#8e5520';
    oval(c,0,0,20,19.5,wash(c,0,-19,0,19,'#081615',shadow,pale,shadow,pale));
    c.save();c.clip();
    const r=seed(blue?517:50);
    for(let j=0;j<178;j++){
      const a=TAU*j/178,x=cos(a),y=sin(a),len=10+r()*10;
      line(c,x*8,y*5,x*14+r()*2,y*10,x*len,y*len,j%3?'#321b0b52':'#fff1aa80',r()+.22);
      for(let k=0;k<3;k++){
        const d=11+r()*9;
        oval(c,x*d,y*d,r()*.79+.12,r()*.55+.16,k?'#16090462':'#fff8c87a',a);
      }
    }
    oval(c,0,0,20,20,sun(c,0,0,20,'#fff60000','#ffd72100','#f5ffa500','#33280e2f','#130c0bc4'));
    c.restore();
    return c.canvas;
  }
  // A fixed corneal highlight and a travelling reflection of the played
  // pearl sit above the pupil. Both disappear under the same eyelids.
  function eye(c,f,d,lid){
    const s=f.blue?blues:greens;
    const x=f.gaze*5.17-d*(.55+.54*f.focus),y=f.down*4.46;
    const h=11.16+1.14*f.focus-.49*f.lit;
    c.save();c.translate(39,-25);c.scale(d,1);
    oval(c,0,-.5,22.15,22.26,wash(c,-6,-23,1,23,s[3],s[5],s[2],s[0]));
    oval(c,0,0,20.7,20.3,wash(c,-7,-20,7,21,s[1],s[2],s[3],s[2]));
    const seam=3.53*lid;
    c.save();
    c.beginPath();c.ellipse(0,0,20.8,20.2,0,0,TAU);c.clip();
    const top=(seam-19.6*(1-lid))*4/3,bottom=(seam+19.8*(1-lid))*4/3;
    const span=19.4-10*lid;
    c.beginPath();c.moveTo(-21,0);
    c.bezierCurveTo(-span,top,span,top,21,0);
    c.bezierCurveTo(span,bottom,-span,bottom,-21,0);
    c.clip();
    oval(c,0,0,21.5,21.2,'#101b15');
    c.drawImage(f.eye,-24+x*.24,-24+y*.22,48,48);
    oval(c,x,y,13.9,h+1.34,'#45220ac2');
    oval(c,x,y,13.5,h+.49,'#fbdf9ba6');
    oval(c,x,y,13.24,h,sun(c,x-2,y-6,18,'#153735','#040f16','#000207'));
    oval(c,-2,-7,16,7.8,wash(c,-3,-14,0,.13,'#b2f8ffab','#a8eaff25','#84dfec00'),-.19);
    line(c,-13,-6,-6,-13,7,-12,'#effffba0',.75);
    glint(c,-6.7+x*.47,-8.2+y*.41,3.23);oval(c,-11,-6.2,1.03,.84,'#eefffb');
    line(c,1,12,9,13,13,6,'#a2f7fc7b',1.12);
    const glimmer=f.focus*.68+.32;
    c.globalAlpha=glimmer;
    const gx=4+x,gy=5+y*.79;
    oval(c,gx,gy,4.3,4.3,sun(c,gx,gy,4.3,'#caffffad','#8acfee00'));
    oval(c,gx,gy,1.32,.96,'#f8ffeb');
    c.restore();
    c.beginPath();c.moveTo(-21,0);c.bezierCurveTo(-span,top,span,top,21,0);stroke(c,s[5],1.35);
    c.beginPath();c.moveTo(-20,-1);c.bezierCurveTo(-span,top-1,span,top-1,20,-1);stroke(c,'#e9ffc68f',.87);
    if(lid>.34)line(c,-15,3,0,seam*2+31*(1-lid)+1,16,3,s[0]+'70',1.2);
    c.restore();
  }
  function flower(){
    const c=buf(100,66,2);c.translate(50,54);
    for(let k=0;k<3;k++){
      for(let j=0;j<12;j++){
        const a=(j+.38*k)*TAU/12;
        const x=(43-k*9)*cos(a),y=sin(a)*(13-k*3)-11-k*10;
        const mx=x*.51,my=y*.53-7;
        c.beginPath();c.moveTo(0,-1);c.quadraticCurveTo(mx+10*sin(a),my-10*cos(a),x,y);
        c.quadraticCurveTo(mx-11*sin(a),my+10*cos(a),0,0);
        fill(c,wash(c,0,0,x,y,'#245c7b','#8cdef4','#fdfff1'),'#d9fffd86',.74);
      }
    }
    oval(c,0,-12,8,6,'#ffe999');
    return c.canvas;
  }
  function settle(f){
    Object.assign(f,{pitch:3,last:-6000,ear:-6000,pat:-6000,kick:0,jump:0,lit:0,
      gaze:0,down:0,look:0,nod:0,focus:0,turn:0,breath:0,pet:0,reach:0,inlet:0,
      lid:0,blinkAt:-1,tone:null});
  }
  function frog(blue){
    const f={blue,head:head(blue),eye:iris(blue),c:buf(230,172,2),random:seed(blue?170:823)};
    settle(f);return f;
  }
  function observe(f,l,t,dt,j,x,y,k,pair){
    const still=l.still,hand=l.pet;
    if(f.blinkAt<0)f.enter=t;
    const stroked=hand?.who===j;
    const recent=t-f.ear;
    const time=t-f.last;
    const singing=f.tone&&time<f.tone.duration;
    const next=l.reply?.queue.find(n=>n.v===j);
    const lead=next?next.at-t:l.take&&(!j||l.take.pair)?l.until-t+105:Infinity;
    const prep=clamp(1-lead/263);
    const watch=l.take&&(l.hands.size||recent<596);
    const phase=t*(j?.00351:.00308)+(j?3.08:0);
    // Quieter glances on the offbeat. During a phrase the eyes acquire
    // a finger first, while the heavy head is still turning to the last note.
    let aim=0,dy=0,focus=0;
    if(hand||watch){
      const u=hand?hand.x:f.tx,v=hand?hand.y:f.ty;
      aim=clamp((u-x)/Math.max(k*.81,l.w*(stroked?.11:.31)),-1,1);
      dy=clamp((v-y+k*.91)/(stroked?k*.64:l.h*.377),-1,1);
      focus=1;
    }else if(prep||singing){
      const note=l.pads[prep&&next?next.i:f.pitch];
      aim=.81*clamp((note.x-x)/(l.w*.37),-1,1);
      dy=singing?.57-.14*f.pitch:.38-prep*.84;
      focus=.72;
    }else if(pair>.66&&(l.reply||time<1650||recent<1780)){
      aim=j?-.96:.96;dy=j?-.23:.24;focus=.8;
    }else if(recent<1030){
      aim=clamp((f.tx-x)/(l.w*.36),-1,1)*.74;dy=-.41;focus=.68;
    }else if(!still){
      // Follow an actual firefly over the water, occasionally meeting
      // the player's gaze instead of endlessly scanning the whole pond.
      const cycle=(t-f.enter)/1190+(j?.8:0),part=Math.floor(cycle);
      if(part%4===1){
        const n=part%3;
        aim=clamp((l.w*(.5+.448*cos(n*2.28+.23*sin(t*(.0012+.00022*cos(n))+n)))-x)/(l.w*.39),-.83,.83);
        dy=-.43;
      }else if(pair>.68&&part%4===3){aim=j?-.87:.87;dy=j?-.14:.19;}
      else{aim=.086*sin(phase*.62);dy=.13*cos(phase*.74);}
    }
    const smooth=(value,target,speed)=>still?target:lerp(value,target,1-exp(-dt*speed));
    f.gaze=smooth(f.gaze,aim,watch||hand?34:17);
    f.down=smooth(f.down,dy,watch||hand?29:17);
    f.look=smooth(f.look,f.gaze,9.4);f.nod=smooth(f.nod,f.down,8);
    f.focus=smooth(f.focus,focus,14);
    f.inlet=smooth(f.inlet,prep,16);
    f.turn=smooth(f.turn,stroked?aim:0,10);
    f.pet=smooth(f.pet,stroked?clamp((t-hand.t)/296):0,stroked?14:6.7);
    f.reach=smooth(f.reach,stroked&&hand.rub?1:0,10);
    const rhythm=phase+.27*sin(phase*.54)+.1*sin(phase*1.73);
    f.breath=still?0:(.66*sin(rhythm)+.34*sin(2*rhythm-.67))*(1-.54*f.focus);
    if(f.blinkAt<0)f.blinkAt=t+(j?1030:1630)+f.random()*940;
    if(t>f.blinkAt+250)f.blinkAt=t+1930+f.random()*3220;
    if(watch&&recent<180&&f.blinkAt>t)f.blinkAt=Math.max(f.blinkAt,t+230);
    const blink=t-f.blinkAt;
    const close=clamp(Math.min(blink/69,(229-blink)/137));
    const pat=clamp(1-abs(t-f.pat-72)/143);
    f.lid=still?(f.pet>.84?.77:0):Math.max(ease(close),pat*.86,f.pet*1.04);
    // Preserve the previous sac volume through quick repeated syllables.
    const push=singing?f.tone.sac(time):0;
    f.lit=smooth(f.lit,push,push>f.lit?44:18);
    for(let i=0;i<4;i++){
      f.kick+=(-229*f.jump-16*f.kick)*dt*.25;f.jump+=f.kick*dt*.25;
    }
    if(still)f.jump=0;
  }
  function throat(c,f,puff,b){
    // A single folded membrane attached under the jaw. The lower edge
    // stretches more than its root, keeping the sac joined to the chest.
    const h=19+27.2*puff+3.34*b+3.4*f.inlet;
    const r=32.5+4.62*puff+.83*b;
    const blue=f.blue,lit=blue?'#a6fbff':'#ffdc76';
    c.save();c.translate(0,17.2);c.scale(r/34,h/33);
    c.globalAlpha=.36+.64*puff;
    c.beginPath();c.moveTo(-32,-3);
    c.bezierCurveTo(-38,10,-34,32,-1,33);
    c.bezierCurveTo(29,33,40,15,32,-3);
    c.quadraticCurveTo(0,4,-32,-3);c.closePath();
    c.save();c.clip();
    c.fillStyle=wash(c,0,1,0,34,'#dfd699','#fff2bb','#c4bb7c','#777945');
    c.fillRect(-38,-2,76,36);
    c.globalAlpha=.08+puff*.92;
    c.fillStyle=sun(c,-6,14,41,'#fffde6',lit,blue?'#66cfc9':'#e8a447',blue?'#164348':'#855035');
    c.fillRect(-38,-3,76,37);
    c.globalAlpha=.2-.14*puff;
    for(let i=0;i<3;i++){
      const p=7+i*2.8;
      line(c,-30,p,0,21+i*5,30,p,'#765d2f7f',.61);
      line(c,-27,p+2,0,22+i*5,27,p+2,'#fffdeca0',1);
    }
    c.globalAlpha=.19+puff*.68;
    mirror(c,()=>{
      line(c,27,3,34,20,17,26,'#b4804654',.69);
      line(c,30,13,27,10,26,10,'#9a764841',.62);
      line(c,17,26,27,19,22,3,'#86593336',.48);
    });
    line(c,-29,19,-9,40,21,25,'#ffffdda9',1.18);
    oval(c,-14,9,11,4.12,wash(c,-14,6,-15,13,'#fffde7da','#fffdeb00'),-.23);
    glint(c,-20,8,1.95,.8);
    c.restore();c.restore();
  }
  function frontLeg(c,d,f,skin,wave,still){
    const bend=still?0:2.9*f.pet+f.nod*1.8+f.jump*.46;
    c.save();c.translate(0,-wave);c.scale(1,1-bend*.022-wave*.021);
    patch(c,'M42 -45 C57 -45 64 -28 54 -17 C49 -11 47 -8 48 2 Q43 7 36 5 C32 1 34 -10 39 -17 C43 -24 32 -22 31 -32 Q32 -43 42 -45Z',
      wash(c,35,-16,57,-6,skin[4],skin[2],skin[1],skin[3],skin[5]));
    line(c,55,-35,60,-25,49,-16,skin[0]+'86',1.21);
    line(c,43,-15,39,-8,41,-2,skin[0]+'90',.86);
    oval(c,42,-11,2.22,1.33,skin[4]+'62',-.68);
    oval(c,44,-16,1.7,1.15,skin[5]+'6e');
    c.restore();
    c.save();c.translate(44+wave*.26,1-wave);
    oval(c,0,1,6.5,4.25,wash(c,-1,-2,0,5,skin[1],skin[2]));
    for(let j=0;j<3;j++){
      const x=(j-1)*11-1,y=9+(j===1?4:j===2?1:0)+.11*wave*d;
      if(wave<.75)oval(c,x,y+2,6,3.2,'#13241d93');
      line(c,0,0,x*.74,1,x,y,'#7a972f',4.34);
      line(c,0,-.4,x*.74,.5,x,y,'#d2d66c',2.76);
      oval(c,x,y,4.64,3.29,wash(c,x,y-3,x,y+4,'#fff0a0','#f7b052','#9a4b28'),-.25);
      glint(c,x-1,y-1.36,1.1,.84);
    }
    c.restore();
  }
  function drawFrog(f,t,still){
    const c=f.c,skin=f.blue?blues:greens;
    const puff=clamp(f.lit),rock=f.breath;
    const nod=still?0:f.nod,look=still?0:f.look;
    const nest=still?0:f.pet;
    const bow=still?0:clamp(1-(t-f.pat)/344);
    const tilt=still?0:look*.119+f.turn*.14+f.look*rock*.019;
    const rise=still?0:(3+.67*f.pitch)*puff+2*f.inlet;
    const y=-66-1.83*rock+3.33*nod+6.1*nest+4.2*bow-rise+f.jump;
    c.clearRect(0,0,230,172);c.save();c.translate(115,142);c.lineCap='round';
    mirror(c,d=>{
      c.save();c.translate(57+rock,-21+1.4*rock+1.3*nest);
      c.rotate(.83+.08*d*look);
      oval(c,0,0,23,37,wash(c,-21,-7,17,15,skin[1],skin[3],skin[5]));
      for(let j=0;j<7;j++)oval(c,12*sin(j*1.74),21-7*j,1.8+j*.32,1.36+j*.34,skin[5]+'60');
      line(c,-16,-16,-10,-34,0,-35,'#e9ffa288',1.65);
      line(c,-15,-21,-12,-30,-7,-31,'#f9ffcf65',.8);
      c.restore();
      oval(c,60,2,23,6,skin[4]);
      line(c,58,4,69,5,78,-1,skin[2]+'88',1.05);
    });
    const ribs=rock+1.9*f.inlet-1.7*puff;
    oval(c,0,-31,54+2*ribs,40,wash(c,-53,-23,49,-28,skin[5],skin[2],skin[1],skin[3],skin[5]));
    oval(c,0,-22,42+ribs,32,wash(c,0,-53,0,10,'#364b2e','#aea064','#eee3a1','#737a43'));
    c.save();c.translate(look*4,y+35);c.scale(1,.69);
    oval(c,0,0,46,46,sun(c,0,0,46,'#162c1896','#29392052','#18251500'));c.restore();
    mirror(c,d=>{
      const wave=still?0:Math.max(clamp(1-(t-f.last)/217)*Math.max(0,d*look)*9,
        f.reach*(d*(f.turn||.1)>0?9:1));
      frontLeg(c,d,f,skin,wave,still);
    });
    c.save();c.translate(look*7.35,y);c.rotate(tilt);
    c.scale(1+puff*.034,1-nest*.032);
    c.drawImage(f.head,-80,-63,160,116);
    mirror(c,d=>eye(c,f,d,clamp(f.lid*(1+.033*d))));
    c.save();c.rotate(-tilt*.77);c.translate(-look*2.43,0);
    throat(c,f,puff,rock);
    c.restore();
    const grin=1.85*bow+.68*puff+2.6*nest+1.06*f.focus;
    const lip=7.5-grin;
    line(c,-54,lip+1,0,28+grin,54,lip+1,'#fff9cccd',2.3);
    line(c,-54,lip,0,27+grin,54,lip,'#213220',1.68);
    line(c,-24,15,0,20,22,15,'#553222a1',.9);
    c.restore();c.restore();
  }
  function light(color){
    const c=buf(110,110);c.translate(55,55);
    oval(c,0,0,55,55,sun(c,0,0,55,color+'ef',color+'70',color+'21',color+'00'));
    return c.canvas;
  }
  function shine(c,sprite,x,y,r,alpha=.85,ratio=1){
    if(r<.1||alpha<.005)return;
    c.save();c.globalAlpha*=alpha;c.drawImage(sprite,x-r,y-r*ratio,r*2,r*2*ratio);c.restore();
  }
  function sprite(c,img,x,y,k,w,h){
    c.drawImage(img,x-w*k*.5,y-h*k*.5,w*k,h*k);
  }
  function rings(c,x,y,r,tint,alpha){
    if(alpha<.04||r<.8)return;
    c.save();c.translate(x,y);
    for(let j=0;j<3;j++){
      c.globalAlpha=alpha*(1-.29*j);
      const s=r*(.75+j*.118);
      c.beginPath();c.ellipse(0,0,s,s*.32,0,j*2.6,j*2.6+4.39);
      stroke(c,j===1?'#0c2630':tint,j===1?1.5:.85);
    }
    c.restore();
  }
  function icon(){
    const c=document.querySelector('#frog-door canvas').getContext('2d');
    const f=frog(false);
    drawFrog(f,0,true);
    c.drawImage(leaf(),-3,57,174,58);
    c.drawImage(f.c.canvas,1,0,166,106);
  }
  class Marsh {
    constructor(pond){
      this.pond=pond;
      this.canvas=document.getElementById('marsh');
      this.c=this.canvas.getContext('2d');
      this.trips=[];this.waves=[];this.until=0;
      icon();
    }
    fit(l){
      const scale=Math.min(1.9,devicePixelRatio||1,1870/Math.max(l.w,l.h));
      this.canvas.width=Math.round(l.w*scale);this.canvas.height=Math.round(l.h*scale);
      this.c.setTransform(scale,0,0,scale,0,0);
      if(!this.singers){
        this.singers=[frog(false),frog(true)];
        this.lily=leaf();this.bloom=flower();
        this.keys=l.pads.map(p=>jewel(p.i,this.pond));
        this.glow=palette.map(light);
      }
      this.waves.length=0;
    }
    reset(pair){
      this.pair=+pair;this.target=this.pair;this.start=this.pair;this.shift=-5000;
      this.trips.length=this.waves.length=0;this.until=0;
      for(const f of this.singers){
        settle(f);
      }
    }
    live(t){return t<this.until;}
    join(pair,t){
      if(this.target===+pair)return;
      this.target=+pair;this.start=this.pair;this.shift=t;
      this.until=t+1550;
    }
    follow(x,y){
      for(const f of this.singers){f.tx=x;f.ty=y;}
    }
    pat(t,who,tone){
      const f=this.singers[who];
      f.pat=f.last=t;f.tone=tone;f.kick=59;
      this.until=t+1120;
    }
    hit(l,i,voice,index,t,tone){
      const p=l.pads[i];
      if(voice<0){
        this.follow(p.x,p.y);
        for(const f of this.singers){
          f.ear=t;f.pitch=i;f.tone=null;f.kick=55;
        }
      }else{
        const f=this.singers[voice];
        f.pitch=i;f.last=t;f.kick=-(43+5*i);f.tone=tone;
      }
      if(!l.still){
        if(this.trips.length>15)this.trips.shift();
        this.trips.push({i,index,voice,t,duration:voice<0?498:624});
        this.splash(t,p.x+p.tip*p.r,p.y+p.depth*p.r,p.r,voice);
      }
      this.until=t+1680;
    }
    splash(t,x,y,r,v){
      if(this.waves.length>=20)this.waves.shift();
      this.waves.push({t,x,y,r,v});
    }
    sky(c,l,t){
      const still=l.still;
      for(let j=0;j<l.track.length;j++){
        const a=l.track[j],on=l.current[j];
        const color=palette[j+1];
        for(let k=0;k<a.length;k++){
          const {x,y}=a[k],hot=on===k;
          if(k>0){
            const from=a[k-1];
            line(c,from.x,from.y+4,(x+from.x)*.5,(y+from.y)*.5+11,x,y+4,color+'75',.86);
          }
          const twinkle=still?0:sin(t*.003+k*1.54+j);
          const dy=still?0:twinkle*1.92;
          const r=hot?19:10;
          shine(c,this.glow[j+1],x,y-10,r*1.63,(hot?.83:.53)+.13*twinkle);
          const u=x+twinkle*2,v=y-11+dy;
          const wings=still?2.1:1.7+1.05*cos(k+t*.042);
          oval(c,u-2.8,v-1.7,wings,1.04,color+'bb',.63);
          oval(c,u+2.8,v-1.7,wings,1.04,color+'bb',-.63);
          oval(c,u,v,hot?2.7:1.85,hot?2.9:2.1,hot?'#fffad1':color);
        }
      }
    }
    ripple(c,t){
      for(let j=this.waves.length-1;j>=0;j--){
        const f=this.waves[j],u=clamp((t-f.t)/1420);
        if(u>=1){this.waves.splice(j,1);continue;}
        rings(c,f.x,f.y+5,f.r*(.66+1.62*sqrt(u)),palette[f.v+1],(1-u)**1.8*.71);
      }
    }
    notes(c,l,t,dt){
      const still=l.still;
      for(const p of l.pads){
        // The digit, highlight and contact shadow share a damped waterline.
        let u=0,v=0,weight=0,n=0;
        for(const h of l.hands.values())if(h.i===p.i) {
          u+=clamp((h.px-p.x)/p.r,-1,1);v+=clamp((h.py-p.y)/p.r,-1,1);
          weight+=h.weight;n++;
        }
        // The drop rolls across the leaf before the more heavily damped
        // stem follows. Opposite thumbs on one pearl can balance it.
        const load=n?weight/n:0;
        const depth=load*(.174+.053*v/(n||1)),tip=n?.146*u/n:0;
        const steps=Math.max(1,Math.ceil(dt/.009)),h=dt/steps;
        for(let j=0;j<steps;j++){
          p.vel+=((depth-p.depth)*334-19*p.vel)*h;
          p.spin+=((tip-p.tip)*398-23*p.spin)*h;
          p.depth+=p.vel*h;p.tip+=p.spin*h;
        }
        const r=p.r,tilt=still?0:p.tip,dy=still?0:p.depth;
        const x=p.x+tilt*r,y=p.y+dy*r;
        const angle=tilt*.74;
        const flat=still?0:clamp(.38*dy+p.vel*.023,-.055,.142);
        const offset='translate('+(x-p.x).toFixed(2)+'px,'+(y-p.y+p.shift).toFixed(2)+'px) rotate('+angle.toFixed(3)+'rad)';
        if(p.lit!==offset){p.label.style.transform=offset;p.lit=offset;}
        const pulse=clamp(p.pulse),glow=this.glow[p.side+1];
        c.save();c.translate(p.x+tilt*r*.33,p.y+r*(.32+dy*.53));
        c.rotate(.16*sin(p.i*1.47)+tilt*1.03);
        c.drawImage(this.lily,-r*1.26,-r*.52,2.52*r,r*1.33);
        oval(c,tilt*r*.59,.04*r,.75*r,.21*r,'#031f2c9c');
        c.restore();
        if(pulse>.015)shine(c,glow,x,y,r*2.28,pulse);
        c.save();c.translate(x,y);c.rotate(angle);c.scale(1+.42*flat,1-flat);
        c.drawImage(this.keys[p.i],-r*1.08,-r*1.09,r*2.16,r*2.12);
        c.restore();
        if(pulse>.015){
          shine(c,glow,x,y,r*1.31,pulse*.74);
          c.save();c.globalAlpha=pulse;
          c.beginPath();c.ellipse(x,y+r*.125,r*.99,r*.764,0,.05,3.31);
          stroke(c,palette[p.side+1],2.23);c.restore();
        }
        p.pulse*=exp(-dt*3.76);
      }
    }
    sing(c,l,t,dt,j){
      const f=this.singers[j],still=l.still,s=this.pair;
      const k=l.radius*(j?.648:1-s*.234);
      const shift=Math.min(l.w*.244,l.radius*1.06);
      const x=l.w*.5+(j?shift*(1+.88*(1-s)):-shift*s);
      const y=l.cy+(j?.182:-.054)*k*s;
      const a=j?clamp(s*2):1;
      const leap=!still&&j?4*s*(1-s):0;
      observe(f,l,t,dt,j,x,y,k,s);
      const bob=still?0:sin(t*.0024+j*3.46)*.015+f.jump*.003+f.pet*.035;
      f.x=x;f.y=y+k*(bob-leap*.88);
      const z=k/100;
      drawFrog(f,t,still);
      c.save();c.globalAlpha=a;c.translate(x,y+k*bob);
      shine(c,this.glow[j+1],0,-k*.3,k*1.94,.105+.39*f.lit,.74);
      if(!still&&f.lit>.1)rings(c,0,0,k*(1.77-.76*f.lit),palette[j+1],f.lit*.58*a);
      // A broken, inverted reflection, anchored to the leaf.
      for(let n=0;n<11;n++){
        const dx=still?0:1.75*sin(t*.004+n*1.42);
        c.globalAlpha=a*(.255-.021*n)*(1-leap);
        const h=12+3*sin(n*4);
        c.drawImage(f.c.canvas,0,(145-n*11)*2,f.c.canvas.width,h*2,
          dx-108*z,(24+n*4.2)*z,216*z,3.64*z);
      }
      c.globalAlpha=a;oval(c,0,10*z,k*1.1,k*.296,'#031b2396');
      sprite(c,this.lily,0,4*z,z,243,98);
      oval(c,0,2*z,k*(.76-.24*leap),k*.158,'#021b21ae');
      c.translate(0,-leap*k*.88);
      c.rotate(still?0:-.19*leap-.021*f.look);
      c.drawImage(f.c.canvas,-115*z,-142*z,230*z,172*z);
      c.restore();
    }
    flights(c,l,t){
      for(let j=this.trips.length-1;j>=0;j--){
        const f=this.trips[j],u=clamp((t-f.t)/f.duration);
        if(u>=1||l.still){this.trips.splice(j,1);continue;}
        const note=l.pads[f.i],frog=this.singers[Math.max(f.voice,0)],lane=f.voice+1;
        const a=f.voice<0?u:1-u;
        const x=lerp(note.x+note.tip*note.r,frog.x,a)+sin(a*PI)*l.radius*.19*(f.index%2?1:-1);
        const y=lerp(note.y+note.depth*note.r,frog.y-l.radius*.42,a)-l.radius*.38*4*a*(1-a);
        const r=(2+1.8*sin(PI*u))*clamp(l.radius/97,.74,1.24);
        shine(c,this.glow[lane],x,y,r*6,.93);
        oval(c,x,y,r*.83,r,palette[lane]);glint(c,x-r*.26,y-r*.32,r*.39);
        if(f.voice>=0){
          const target=l.track[f.voice]?.[f.index];
          if(target){
            const x2=lerp(frog.x,target.x,u)+l.radius*.24*sin(PI*u);
            const y2=lerp(frog.y-l.radius*.73,target.y,u);
            shine(c,this.glow[lane],x2,y2,r*4);
            oval(c,x2,y2,1.86,1.86,'#fff9c7');
          }
        }
      }
    }
    garden(c,l,t){
      const s=this.pair,r=l.radius,still=l.still;
      const e=l.track[0]?.length||0;
      // Each phrase makes a different shoreline. Only a second singing
      // part opens the pale flowers between the little outlying leaves.
      for(let j=0;j<8;j++){
        const x=l.w*.5+((j%2)?1:-1)*Math.min(l.w*(.26+.212*abs(sin(j*2))),r*(1.28+j*.246));
        const y=l.horizon+(l.cy-l.horizon)*(.17+.179*j);
        const k=r*(.16+.074*cos(1.5*j));
        c.save();c.translate(x,y);
        c.globalAlpha=.39+s*.52; c.rotate(sin(j*3.66)*.145);
        c.drawImage(this.lily,-1.33*k,-.53*k,2.66*k,1.06*k);
        const open=s*(.4+.6*clamp((e-j*.29)/2));
        if(open>.01)c.drawImage(this.bloom,-k*open,-1.19*k*open,2*k*open,1.34*k*open);
        c.restore();
      }
      const n=4+e*3;
      for(let j=0;j<n;j++){
        const phase=still?j:t*(.0012+.00022*cos(j))+j*5.2;
        const x=l.w*(.5+.448*cos(j*2.28+.23*sin(phase)));
        const y=l.horizon+(l.cy-l.horizon)*(.55+.52*sin(j*4.35+cos(phase)*.21));
        const r=.88+.86*cos(phase),color=s>.5&&j%2?2:1;
        if(r>.55){
          shine(c,this.glow[color],x,y,r*9,.51);
          oval(c,x,y,r,r,palette[color]);
        }
      }
    }
    paint(l,t,dt){
      const c=this.c;c.clearRect(0,0,l.w,l.h);
      const u=l.still?1:ease(clamp((t-this.shift)/488));
      if(this.pair!==this.target && u===1&&!l.still)this.splash(t,l.w*.5+Math.min(l.w*.244,l.radius*1.06),l.cy,l.radius*.82,1);
      this.pair=lerp(this.start,this.target,u);
      this.sky(c,l,t);this.ripple(c,t);this.garden(c,l,t);
      this.sing(c,l,t,dt,0);
      if(this.pair>.004)this.sing(c,l,t,dt,1);
      this.notes(c,l,t,dt);this.flights(c,l,t);
    }
  }
  RainPiano.Marsh=Marsh;
})();
