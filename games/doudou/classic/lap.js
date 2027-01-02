// Two original photographs, one shallow relief mesh. The muzzle projects
// in front of the cheekbones. The outer rim is supported by the knees.
window.makeLap = function(frame, photos, audio, reduced, expression) {
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
  const {exp,sin,abs,max,min,hypot}=Math;
  const smooth=x=>(x=clamp(x),x*x*(3-2*x));
  const canvas=document.createElement('canvas');
  canvas.id='embrace';canvas.hidden=true;canvas.setAttribute('aria-hidden','true');
  frame.append(canvas);
  function relief(){
    const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,powerPreference:'low-power'});
    if(!gl)return;
    const program=gl.createProgram();
    const attach=(kind,code)=>{
      const sh=gl.createShader(kind);
      gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+code);gl.compileShader(sh);
      gl.attachShader(program,sh);gl.deleteShader(sh)
    };
    attach(gl.VERTEX_SHADER,`
      layout(location=0) in vec2 grid;
      uniform vec4 port;
      uniform vec4 pose, ears, motion, tip[2];
      uniform vec2 stroke[2];
      out vec2 openUV, restUV;
      out vec3 lighting;
      out float closing;
      float patchAt(vec2 r){float v=max(0.,1.-dot(r,r));return v*v;}
      void main(){
        vec2 uv=port.xy+grid*port.zw;
        vec2 q=uv-vec2(.5,.58),p=uv;
        float side=sign(q.x), x=abs(q.x);
        float head=1.-smoothstep(.66,1.09,length(q/vec2(.257,.34)));
        float nose=patchAt((q-vec2(.0,.129))/vec2(.132,.159));
        float depth=.65*head+.35*nose;
        float back=patchAt((uv-vec2(.5,.315))/vec2(.207,.342));
        float tail=patchAt((uv-vec2(.525,.14))/vec2(.169,.217));
        float pinna=patchAt((vec2(x,uv.y)-vec2(.224,.418))/vec2(.145,.202));
        float ear=mix(ears.x,ears.y,step(.0,q.x));
        // Correspondence at the two ear tips and lids. A tilted pinna
        // covers the floor behind it, independently of the other ear.
        vec2 map=vec2(side*.044,.061)*pinna;
        float socket=patchAt((vec2(x,uv.y)-vec2(.083,.54))/vec2(.074,.08));
        map.y+=.0058*socket;
        openUV=p-map;restUV=p+map;
        float blink=clamp(pose.z+side*ears.z,0.,1.);
        float fold=mix(ears.w,ear,smoothstep(.107,.179,x));
        float edge=abs(uv.y-.541+.006*socket);
        float lid=smoothstep(.38,.63,blink+clamp(edge*17.,0.,.46)-.22);
        openUV.x-=.0045*pose.x*34.*socket;
        openUV.y-=.0024*socket*blink;
        closing=mix(fold,lid,clamp(socket*3.,0.,1.));
        p+=map*(mix(ear,blink,socket)*2.-1.);
        p.x+=tail*motion.y;
        p.xy+=back*vec2(q.x*.069,-.01)*motion.x;
        p.xy+=q*pose.w*depth;
        p.x+=(pose.x+pose.y*q.y)*depth;
        p.y+=(-2.15*pose.y*q.x+motion.z)*depth;
        p.y+=motion.w*nose;
        float shade=1.;
        for(int i=0;i<2;i++){
          vec2 dist=p-tip[i].xy;
          float f=patchAt(dist/vec2(.073,.116));
          float load=tip[i].z*f;
          p+=(dist*.19+stroke[i]*.018)*load;
          shade+=load*(.053-.123*f+dist.y*1.05);
        }
        // Continue the wood and the fabric into the extra height of
        // a phone, sampling only the outer edge, never a second face.
        vec2 outside=uv-clamp(uv,0.,1.);
        vec2 rim=outside+.009*(1.-exp(-abs(outside)*10.))*sign(outside);
        openUV-=rim;restUV-=rim;
        lighting=vec3(shade,max(abs(uv.x-.5),abs(uv.y-.5))-.5,max(0.,outside.y));
        p=(p-port.xy)/port.zw;
        gl_Position=vec4(2.*p.x-1.,1.-2.*p.y,-.25*depth,1.);
      }`);
    attach(gl.FRAGMENT_SHADER,`
      uniform sampler2D awake,relaxed;
      in vec2 openUV,restUV;
      in float closing;
      in vec3 lighting;
      out vec4 pixel;
      void main(){
        float soften=6.2*smoothstep(-.052,.089,lighting.y);
        vec3 a=textureLod(awake,openUV,soften).rgb,b=textureLod(relaxed,restUV,soften).rgb;
        pixel=vec4(mix(a,b,closing)*lighting.x*(1.-.39*smoothstep(.0,.28,lighting.z)),1.);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
    gl.useProgram(program);
    const loc=k=>gl.getUniformLocation(program,k);
    for(const [i,key] of ['lap','snug'].entries()){
      const tex=gl.createTexture();
      gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,photos[key]);
      for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(loc(i?'relaxed':'awake'),i)
    }
    const w=148,h=104,grid=new Float32Array((w+1)*(h+1)*2),faces=new Uint16Array(w*h*6);
    for(let j=0,n=0;j<=h;j++)for(let i=0;i<=w;i++){
      const a=j*(w+1)+i,b=a+w+1;
      grid[a*2]=i/w*1.38-.19;grid[a*2+1]=j/h*1.18-.09;
      if(i<w&&j<h){
        faces[n++]=a;faces[n++]=b;faces[n++]=a+1;
        faces[n++]=b;faces[n++]=a+1;faces[n++]=b+1;
      }
    }
    for(const [target,data] of [[gl.ARRAY_BUFFER,grid],[gl.ELEMENT_ARRAY_BUFFER,faces]]){
      gl.bindBuffer(target,gl.createBuffer());gl.bufferData(target,data,gl.STATIC_DRAW)
    }
    gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(0);
    const R=loc('port'),P=loc('pose'),E=loc('ears'),M=loc('motion'),F=loc('tip[0]'),D=loc('stroke[0]');
    return ()=>{
      const sway=reduced?.16:1;
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform4fv(R,port);
      gl.uniform4f(P,sway*lean,sway*tilt,eyes,sway*reach);
      gl.uniform4f(E,left,right,lids,fold);
      gl.uniform4f(M,sway*breath,sway*wag,sway*sink,sway*sniff);
      gl.uniform4fv(F,points);gl.uniform2fv(D,drag);
      gl.drawElements(gl.TRIANGLES,faces.length,gl.UNSIGNED_SHORT,0)
    }
  }
  const port=new Float32Array(4),tips=new Map(),points=new Float32Array(8),drag=new Float32Array(4);
  let lure=null;
  let live=false,render,building=false,next=0,last=0,t=0,held=0;
  let lean=0,tilt=0,reach=0,eyes=0,left=0,right=0,lids=0,fold=0,breath=0,wag=0,sink=0,sniff=0;
  let comfort=0,vigour=0,direction=0,after=-10,blinkAt=2.2,pulse=-10,sniffAt=-10,hushAt=-10;
  let autoUntil=0,phase=0,wasClosed=false;
  // The hand moves first, the cheek slides with it, then the head tips
  // back into the palm. A cancelled stroke must not ask for another.
  let shear=0,slip=0,settled=0;
  function init(){
    if(building||render)return;
    building=true;
    Promise.all([photos.lap.decode?.(),photos.snug.decode?.()]).then(()=>{
      if(!live||!photos.lap.naturalWidth||!photos.snug.naturalWidth)return;
      try{render=relief()}catch{}
    }).catch(()=>{}).finally(()=>building=false)
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();canvas.hidden=true;render=null;frame.classList.remove("active-depth")});
  canvas.addEventListener('webglcontextrestored',()=>{if(live)init()});
  function zone(x,y){
    const dx=x-.5-lean,dy=y-.58-sink;
    if(y<0||y>.99||x<0||x>1)return 'knee';
    if(abs(dx)<.19&&y<.26)return y<.16?'tail':'back';
    if(abs(dx)>.13&&y>.26&&y<.523)return 'ear';
    if(hypot(dx/.057,(dy-.128)/.079)<1)return 'nose';
    if(abs(dx)>.225||y>.887||abs(dx)>.222-max(0,y-.562)*.39)return 'knee';
    if(y>.742)return 'chin';
    if(abs(dx)>.068&&y>.497)return 'cheek';
    return 'head'
  }
  function set(id,x,y,pressure){
    const now=performance.now(),kind=zone(x,y);
    let g=tips.get(id);
    if(!g){
      if(tips.size>=3)return;
      g={x,y,at:now,vx:0,vy:0,speed:0,force:0,age:0,kind,dx:0,dy:0};tips.set(id,g);
      if(tips.size===1){held=0;autoUntil=0}
      pulse=t;
      if(kind==='nose'){sniffAt=t;audio.play('sniff')}
      if(kind==='knee')audio.play('cloth')
    }
    const ms=clamp(now-g.at,6,150),k=1-exp(-ms/42);
    const vx=(x-g.x)*frame.clientWidth/ms,vy=(y-g.y)*frame.clientHeight/ms;
    g.vx+=(clamp(vx,-1,1)-g.vx)*k;g.vy+=(clamp(vy,-1,1)-g.vy)*k;
    g.speed+=(min(1.5,hypot(vx,vy))-g.speed)*k;
    Object.assign(g,{x,y,kind,at:now,pressure});
    audio.touch(id,kind,g.speed,pressure,clamp(.5+(x-.5)*2))
  }
  function end(id,cancel){
    const g=tips.get(id);
    if(!g)return;
    tips.delete(id);audio.release(id,!cancel);
    if(!tips.size){
      after=cancel?-10:t;
      if(cancel){pulse=-10;slip=0;settled=0}
      if(!cancel&&g.kind==='nose')sniffAt=t;
      // A pat on either knee invites the chin onto that side.
      if(!cancel&&g.kind==='knee'&&g.age<.36){
        direction=g.x<.5?-.96:.96;held=.19;autoUntil=t+1.14
      }
    }
  }
  function tick(now){
    next=0;if(!live||document.hidden)return;
    next=requestAnimationFrame(tick);
    if(now-last<(tips.size||t-after<1.2||t<1?13:30))return;
    const dt=clamp((now-last)/1000,.001,.05);last=now;t+=dt;
    const follow=(v,to,hz)=>v+(to-v)*(1-exp(-hz*dt));
    let side=0,want=0,chin=0,nose=0,energy=0,ears=0,cheek=0,press=0;
    let i=0,carry=0;
    for(const g of tips.values()){
      const fade=exp(-max(0,now-g.at-21)*.013),speed=g.speed*fade;
      g.age+=dt;g.force=follow(g.force,min(1,.28+g.pressure*.59+.25*smooth(g.age/.65)),20);
      if(i<2){
        points[4*i]=g.x;points[4*i+1]=g.y;points[4*i+2]=g.force;
        g.dx=follow(g.dx,g.vx*fade,21);g.dy=follow(g.dy,g.vy*fade,21);
        const friction=(reduced?.36:1)*(g.kind==='ear'?1.24:g.kind==='nose'?.42:1);
        drag[2*i]=friction*g.dx;drag[2*i+1]=friction*g.dy;++i;
        if(['ear','cheek','chin','head'].includes(g.kind))carry+=g.force*g.dx;
      }
      const s=clamp((g.x-.5)*8,-1,1),p=g.force;
      side+=s*p;
      const fast=clamp(speed/1.17);
      energy=max(energy,fast+(g.kind==='tail'?.46:0));
      if(g.kind==='ear')ears+=s*p;
      if(g.kind==='cheek')cheek+=s*p;
      if(g.kind==='chin')chin=p;
      if(g.kind==='nose')nose=p;
      if(g.kind==='head')press=p;
      want=max(want,p*(g.kind==='nose'?.18:g.kind==='tail'?.28:.98)*(1-.54*fast));
    }
    while(i<2){points[i*4+2]*=exp(-dt*17);i++}
    if(autoUntil&&t>=autoUntil){after=t;autoUntil=0}
    const active=tips.size>0||t<autoUntil;
    if(active){
      held+=dt;
      if(t<autoUntil)want=max(want,.92);
      if(tips.size)direction=clamp(side/tips.size,-1,1);
      if(held>1.18&&held<1.3&&want>.48&&t-hushAt>4){hushAt=t;audio.play('settle')}
    }
    const delta=t-after,rest=active?1:1-smooth(delta/(.95+1.5*comfort));
    const n=Math.ceil(dt/.01),h=dt/n;
    for(let j=0;j<n;j++){
      slip+=((clamp(carry,-1,1)-shear)*238-19*slip)*h;
      shear+=slip*h
    }
    if(active)settled=smooth(held/.56);
    const seek=active?settled:settled*(1-smooth(delta/1.14))*(1+.19*sin(6*delta));
    comfort=follow(comfort,active?want:0,active?.65:.083);
    vigour=follow(vigour,clamp(energy),energy>vigour?10:3.7);
    // A slower exhale settles a cheek closer to the knee.
    const air=.5+.5*sin(t*1.92+comfort*.8);
    const slow=2*smooth(air)-1;
    const beat=t-pulse;
    const blink=blinkAt<t?smooth((t-blinkAt)/.082)*smooth((blinkAt+.24-t)/.14):0;
    if(t>blinkAt+.3)blinkAt=t+2.35+Math.random()*3.8;
    const relax=active?clamp(want*1.49+comfort*.54):smooth((rest-.24)/.57)*smooth(comfort/.29);
    const close=max(blink,lure?.squint||0,relax,.52*smooth(beat/.06)*smooth((.26-beat)/.17));
    eyes=follow(eyes,close,blink?39:close>eyes?12:5.7);
    lids=follow(lids,clamp(ears*.19+cheek*.17,-.23,.23),13);
    fold=follow(fold,relax,relax>fold?8:4);
    left=follow(left,clamp(fold-.53*ears),11);right=follow(right,clamp(fold+.53*ears),11);
    const nuzzle=direction*seek*(.029+.015*comfort);
    breath=slow*(.67+comfort*.32);
    const pull=direction*rest;
    const turn=lure?.look||0,pressIn=lure?.lean||0;
    lean=follow(lean,.014*shear+.082*turn+.008*pull+nuzzle+.005*sin(t*2.39)*rest-.002*slow,7.4);
    tilt=follow(tilt,.027*shear+.11*turn+.036*pull+.043*cheek+.016*ears,8);
    sink=follow(sink,.037*pressIn+.015*fold+.012*press-.039*chin+.009*rest*slow,9.7);
    sniff=follow(sniff,-.017*nose+.014*sin((t-sniffAt)*22)*smooth((sniffAt+.43-t)/.33),14);
    reach=follow(reach,.085*pressIn+.083*seek+.048*rest+.015*slow-.06*(1-smooth(t/.54)),6.7);
    phase+=dt*(4.3+vigour*8+2.6*rest);
    wag=(.008+rest*.022+.048*vigour)*sin(phase);
    const repose=lure&&!render?max(fold,lure.squint,pressIn):fold;
    if(wasClosed?repose<.3:repose>.64){
      wasClosed=!wasClosed;expression(wasClosed,!!render);
    }
    if(render){
      render();
      if(canvas.hidden){canvas.hidden=false;frame.classList.add('active-depth')}
    }
  }
  function reset(){
    for(const id of tips.keys())end(id,true);
    after=-10;autoUntil=0;points.fill(0);drag.fill(0);held=shear=slip=settled=0
  }
  function activate(on){
    if(on===live)return;
    live=on;
    cancelAnimationFrame(next);reset();canvas.hidden=true;frame.classList.remove("active-depth");
    if(!on)return;
    t=comfort=vigour=direction=lean=tilt=reach=eyes=left=right=lids=fold=0;
    blinkAt=2.76;after=pulse=sniffAt=hushAt=-10;wasClosed=false;
    last=performance.now();init();next=requestAnimationFrame(tick)
  }
  function resize(w,h,x,y){
    port.set([-x/w,-y/h,innerWidth/w,innerHeight/h]);
    w=innerWidth;h=innerHeight;
    Object.assign(canvas.style,{left:-x+'px',top:-y+'px',width:w+'px',height:h+'px'});
    const ratio=min(1.65,devicePixelRatio||1,Math.sqrt(1270000/(w*h)));
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
  }
  function pause(){
    reset();cancelAnimationFrame(next);next=0;
  }
  function resume(){
    if(live&&!next&&!document.hidden){last=performance.now();next=requestAnimationFrame(tick)}
  }
  document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
  window.addEventListener('pagehide',pause);window.addEventListener('pageshow',resume);
  return {activate,set,end,reset,resize,zone,follow(value){lure=value},pet(){
    held=0;autoUntil=t+1.83;pulse=t;direction=direction>=0?-.65:.65;audio.play('pet')
  }}
};
