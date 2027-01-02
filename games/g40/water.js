// Surface displacements are measured in CSS pixels. Compress the depth axis in
// screen space so a circular disturbance spreads along the plane of the lake.
(() => {
  'use strict';
  const tau=2*Math.PI;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  // Impact cavity, scalloped sheet and capillary jet. Draw the rear wall
  // first, then the cavity and the near lip, all in the same projection.
  function crown(c,age,force,gold,deep,phase) {
    const t=clamp(age/420,0,1);
    const hue=gold?'#e4b579':'#98bcc6';
    const energy=(deep?1.22:.78)*force;
    const size=Math.sqrt(energy);
    const hollow=Math.max(0,1-age/152);
    const rise=clamp(age/228,0,1);
    const swell=Math.sin(Math.PI*rise)**1.5;
    const radius=3+size*14*Math.sqrt(Math.min(1,age/184));
    // Broken slivers of reflected sky move along the two sides of a crest.
    const width=radius*(1+t*.86),depth=width*.4;
    const glint=(from,to,a)=>{
      c.globalAlpha=(1-t)**1.74*a;
      c.beginPath(); c.ellipse(0,0,width,depth,0,from,to);
      c.strokeStyle='#041d2861';c.lineWidth=1.37;c.stroke();
      c.strokeStyle=gold?'#ffe9a3e1':'#edffffcd';c.lineWidth=.66;c.stroke();
    };
    glint(.12,2.22-t*.57,1);
    glint(2.32,3.22-t*.54,.83);
    glint(3.3+t*.8,4.88,.72);
    glint(5.41+t*.57,6.17,.98);
    if(hollow>0) {
      const shade=c.createRadialGradient(0,1,0,0,1,radius);
      shade.addColorStop(0,'#132f47ab');shade.addColorStop(.66,'#36708f47');shade.addColorStop(1,'#f4ffff9a');
      c.save();c.scale(1,.39);c.globalAlpha=hollow;
      c.beginPath(); c.arc(0,0,radius,0,tau); c.fillStyle=shade; c.fill(); c.restore();
    }
    if(swell>0) {
      const height=swell*(deep?11.5:8.8)*size;
      const outer=radius*(1+.17*swell);
      const lobes=8+Math.round(1.6*Math.cos(phase));
      const wall=c.createLinearGradient(0,-height-3,0,height);
      wall.addColorStop(0,'#ffffffbb');wall.addColorStop(.25,hue+'60');
      wall.addColorStop(.49,'#06172878');wall.addColorStop(.64,hue+'77');wall.addColorStop(1,'#feffff84');
      for(let half=0;half<2;half++) {
        const start=half?0:Math.PI;
        c.globalAlpha=Math.min(1,swell*1.95)*(half?.89:.69);
        c.beginPath();
        for(let i=0;i<=54;i++) {
          const a=start+i*Math.PI/54;
          const tip=Math.max(0,Math.cos(a*lobes+phase+.82*Math.sin(3*a+rise)))**1.8;
          const side=Math.cos(phase+2*a);
          const h=height*(.46+.61*tip+.15*side+.084*Math.sin(a*3+phase));
          const r=outer+size*(2.2*tip+1.7*side-.84*Math.sin(a*4-phase));
          c.lineTo(Math.cos(a)*r+.12*h*Math.sin(phase),Math.sin(a)*r*.37-h);
        }
        // Break the skyline into short highlights on the curved sheet.
        const gloss=c.createLinearGradient(-outer,0,outer,0);
        for(let j=0;j<=12;j++) {
          const light=.54+.45*Math.cos(j*2.81+rise+phase+half*2.2);
          gloss.addColorStop(j/12,'rgba(228,244,247,'+light+')');
        }
        c.strokeStyle=gloss; c.lineWidth=.84; c.stroke();
        c.ellipse(0,1,radius,radius*.39,0,start+Math.PI,start,true);
        c.closePath(); c.fillStyle=wall;c.fill();
      }
    }
    if(deep && age>112 && age<327) {
      const f=(age-112)/215,h=Math.sin(f*Math.PI)*13*size;
      c.globalAlpha=Math.min(.9,h/6);
      const jet=c.createLinearGradient(-3,0,3,0);
      jet.addColorStop(0,'#fffffff2');jet.addColorStop(.33,hue+'9a');
      jet.addColorStop(.73,'#205779ac');jet.addColorStop(1,hue+'ae');
      c.beginPath();c.moveTo(-7,0);c.quadraticCurveTo(-1,1,-.9,-h);
      c.lineTo(1.6,-h);c.quadraticCurveTo(.35,1,8,1);
      c.fillStyle=jet;c.fill();c.strokeStyle='#daffffcf';c.lineWidth=.7;c.stroke();
      bubble(c,.3,-h,2.8*size,gold);
    }
    if(age>58) {
      for(let i=0;i<5;i++) {
        const t=(age-58)/(232+(i%3)*42);
        if(t>1) continue;
        c.globalAlpha=Math.min(1,(1-t)*4,t*8);
        const angle=phase+i*tau/5;
        const x=Math.cos(angle)*size*(9+t*15);
        const y=-size*(5+4*t*(1-t)*(15+6*Math.cos(angle*2)))+Math.sin(angle)*5*size;
        bubble(c,x,y,size*(2.4-(i%2)*.72)*(1-t*.39),gold);
      }
    }
  }

  function bubble(c,x,y,r,gold) {
    const glass=c.createRadialGradient(x+.16*r,y+.49*r,0,x,y,r);
    glass.addColorStop(0,'#fffdf1');
    glass.addColorStop(.52,gold?'#ffd67bca':'#99edffe6');
    glass.addColorStop(.86,gold?'#b8712fd4':'#32748fc2');
    glass.addColorStop(1,'#fcffff');
    c.fillStyle=glass; c.beginPath(); c.arc(x,y,r,0,tau); c.fill();
    c.fillStyle='#ffffff'; c.beginPath(); c.arc(x-.25*r,y-.33*r,.27*r,0,tau); c.fill();
  }

  class Surface {
    constructor(bed) {
      this.bed=bed;
      this.patch=document.createElement('canvas');
      this.crest=document.createElement('canvas');
      this.crest.className='stone-bed';
      this.crest.setAttribute('aria-hidden','true');
      bed.canvas.after(this.crest);
      this.ink=this.crest.getContext('2d');
      this.spray=[];
      this.necks=[];
      this.until=0;
    }
    resize() {
      const rect=this.crest.getBoundingClientRect();
      const scale=Math.min(2,devicePixelRatio||1);
      this.left=rect.x; this.top=rect.y;
      this.crest.width=Math.ceil(rect.width*scale);
      this.crest.height=Math.ceil(rect.height*scale);
      this.ink.setTransform(scale,0,0,scale,-rect.x*scale,-rect.y*scale);
      const g=this.bed.shapes[0];
      const light=navigator.hardwareConcurrency<=4 || navigator.deviceMemory<=4;
      this.dx=light ? Math.max(3.25,g.rx*.056,rect.width/176,rect.height/135)
                    : Math.max(2.22,g.rx*.041,rect.width/251,rect.height/180);
      this.dy=this.dx*clamp(.89*g.ry/g.rx,.49,.73);
      this.speed=3.3*g.rx;
      this.cols=this.patch.width=Math.ceil(rect.width/this.dx)+2;
      this.rows=this.patch.height=Math.ceil(rect.height/this.dy)+2;
      const n=this.cols*this.rows;
      this.u=new Float32Array(n); this.v=new Float32Array(n);
      this.loss=new Float32Array(n);
      this.ctx=this.patch.getContext('2d');
      this.image=this.ctx.createImageData(this.cols,this.rows);
      this.sample();
      this.clear();
    }
    sample() {
      const n=this.cols*this.rows;
      // Resample the moon path once. Only the moving part of the grid
      // displaces these samples during a stroke.
      const map=this.reflection;
      const {clientWidth:width,clientHeight:height}=this.bed.lake;
      const y=height*this.bed.waterline;
      this.radiance=new Uint8Array(n*3);
      for(let j=0;j<this.rows;j++) for(let i=0;i<this.cols;i++) {
        const edge=Math.min(i,j,this.cols-1-i,this.rows-1-j);
        this.loss[j*this.cols+i]=Math.max(0,1-edge*.09)**2;
        const u=clamp(Math.floor((this.left+i*this.dx)/width*map.width),0,map.width-1);
        const v=clamp(Math.floor((this.top+j*this.dy-y)/(height-y)*map.height),0,map.height-1);
        const src=(v*map.width+u)*4, dst=(j*this.cols+i)*3;
        this.radiance[dst]=map.data[src];
        this.radiance[dst+1]=map.data[src+1];
        this.radiance[dst+2]=map.data[src+2];
      }
    }
    clear() {
      this.u?.fill(0); this.v?.fill(0);
      this.until=0; this.spray.length=this.necks.length=0;
      this.wet=false;
      this.ink.clearRect(this.left,this.top,this.crest.width,this.crest.height);
    }
    // A downward impulse is surrounded by a raised lip. Pulses enter the
    // same grid with their sign intact, including the suction at lift-off.
    impulse(x,y,r,force,tx=0,ty=0) {
      const px=(x-this.left)/this.dx, py=(y-this.top)/this.dy;
      const width=r/this.dx, size=width+5;
      // Propagation can widen the support by at most one cell per solver
      // step. Keep a quiet first note local, including on a cold JS engine.
      const x0=Math.max(1,Math.floor(px-size)),x1=Math.min(this.cols-2,Math.ceil(px+size));
      const y0=Math.max(1,Math.floor(py-size)),y1=Math.min(this.rows-2,Math.ceil(py+size));
      if(!this.until) {
        this.area={x0,x1,y0,y1};
        this.image.data.fill(0);
      } else {
        const a=this.area;
        a.x0=Math.min(a.x0,x0); a.x1=Math.max(a.x1,x1);
        a.y0=Math.min(a.y0,y0); a.y1=Math.max(a.y1,y1);
      }
      this.until=performance.now()+1280;
      for(let j=y0;j<=y1;j++) {
        for(let i=x0;i<=x1;i++) {
          const u=i-px,v=j-py,d=Math.sqrt(u*u+v*v), q=d-width;
          if(Math.abs(q)>4.8) continue;
          const w=1+.68*(tx*u+ty*v)/(d+1);
          const a=j*this.cols+i;
          const bump=force*w*(q*.96)*Math.exp(-q*q*.41);
          this.u[a]=clamp(this.u[a]+bump,-6,6);
          this.v[a]=clamp(this.v[a]+bump*14,-180,180);
        }
      }
    }
    height(x,y) {
      const fx=clamp((x-this.left)/this.dx,0,this.cols-1.01);
      const fy=clamp((y-this.top)/this.dy,0,this.rows-1.01);
      const i=fx|0,j=fy|0,x1=fx-i,y1=fy-j;
      const k=j*this.cols+i,l=k+this.cols,u=this.u;
      return (u[k]*(1-x1)+u[k+1]*x1)*(1-y1)+(u[l]*(1-x1)+u[l+1]*x1)*y1;
    }
    // Damped 2-D wave equation. Respect the CFL limit even after a missed
    // frame. A broad absorbing boundary keeps reflections off the crop.
    advance(dt,now) {
      if(!this.until) return;
      if(now>this.until) {
        this.u.fill(0); this.v.fill(0); this.until=0;
        return;
      }
      const {u,v,loss,cols:w}=this, rate=this.speed/this.dx;
      const n=Math.max(1,Math.ceil(dt*rate/.58)), h=dt/n;
      const box=this.area;
      for(let k=0;k<n;k++) {
        box.x0=Math.max(1,box.x0-1); box.x1=Math.min(w-2,box.x1+1);
        box.y0=Math.max(1,box.y0-1); box.y1=Math.min(this.rows-2,box.y1+1);
        for(let j=box.y0*w;j<=box.y1*w;j+=w) {
          for(let a=j+box.x0;a<=j+box.x1;a++) {
            const lap=u[a-1]+u[a+1]+u[a-w]+u[a+w]-4*u[a];
            v[a]=(v[a]+rate*rate*h*lap)*(1-h*5.9)*(1-.36*loss[a]);
          }
        }
        for(let j=box.y0*w;j<=box.y1*w;j+=w) {
          for(let a=j+box.x0;a<=j+box.x1;a++) u[a]=(u[a]+h*v[a])*(1-.12*loss[a]);
        }
      }
    }
    // Light and dark facets are oriented by the combined slope. Draw below
    // the stones. Sampling the same heights in the mesh joins the two rims.
    paint(c,now,notes) {
      if(!this.until) return;
      const {u,cols:w,image}=this, pixels=image.data;
      const box=this.area;
      const x0=Math.max(1,box.x0-1), x1=Math.min(w-2,box.x1+1);
      const y0=Math.max(1,box.y0-1), y1=Math.min(this.rows-2,box.y1+1);
      for(let j=y0*w;j<=y1*w;j+=w) {
        const low=-j/w, high=this.rows-1+low;
        for(let a=j+x0;a<=j+x1;a++) {
          const tx=u[a-1]-u[a+1],ty=u[a-w]-u[a+w];
          const slope=.44*tx+.87*ty, light=slope-.21*u[a];
          const dst=a*4;
          if(Math.abs(light)+.24*Math.abs(tx)<.033) {pixels[dst+3]=0;continue;}
          const du=clamp(Math.round(tx*3),j-a,j+w-1-a);
          const dv=clamp(Math.round(ty*6),low,high);
          // A sloped facet sees a displaced point on the bed. A narrow
          // group of normals picks up the bright moon path across the lake.
          const map=this.radiance, src=3*(a+du+w*dv);
          const delta=map[src+1]-map[a*3+1], surf=Math.max(0,light);
          const focus=1/(1+27*(light-.74)**2+6*(tx+.15*ty)**2);
          const shine=focus*157+Math.min(1,surf)*61;
          const gain=clamp(.85+light*.78,.18,1.4);
          pixels[dst]=map[src]*gain+shine*.78;
          pixels[dst+1]=map[src+1]*gain+shine;
          pixels[dst+2]=map[src+2]*gain+shine*1.09;
          const m=1-this.loss[a];
          pixels[dst+3]=m*m*m*Math.min(205,Math.abs(light)*224+Math.abs(tx)*25+Math.abs(delta));
        }
      }
      this.ctx.putImageData(image,0,0);
      // Return notes cast warm light on the same moving facets. Source-atop
      // preserves gaps in a cancelled wave and keeps the still water clear.
      const ink=this.ctx;
      ink.globalCompositeOperation='source-atop';
      for(const note of notes) {
        if(!note?.echo) continue;
        const age=(now-note.at)/800;
        if(age<0 || age>=1) continue;
        const g=this.bed.shapes[note.id];
        const x=(g.x-this.left)/this.dx+.5, y=(g.y+.19*g.ry-this.top)/this.dy+.5;
        const r=(g.rx+.8*age*this.speed)/this.dx;
        const light=ink.createRadialGradient(x,y,0,x,y,r+9);
        light.addColorStop(0,'#f8ba594d');
        light.addColorStop(Math.max(0,1-17/(r+9)),'#ffcc7798');
        light.addColorStop(1-8/(r+9),'#ffe09ff8');
        light.addColorStop(1,'#ffe58c00');
        ink.globalAlpha=(1-age)*.58;
        ink.fillStyle=light;
        ink.fillRect(x-r-10,y-r-10,r*2+20,r*2+20);
      }
      ink.globalAlpha=1;
      ink.globalCompositeOperation='source-over';
      c.drawImage(this.patch,this.left-this.dx*.5,this.top-this.dy*.5,w*this.dx,this.rows*this.dy);
    }
    // Deposit a short, signed bow wave in the water between keys. Sample
    // by distance, so a coalesced swipe and a 120 Hz stroke move alike.
    skim(x,y,p) {
      const dx=p.x-x,dy=p.y-y,len=Math.hypot(dx,dy);
      if(len<.6 || !p.speed) return;
      const step=Math.max(6,this.dx*2.6);
      const n=Math.min(18,Math.ceil(len/step));
      const ux=dx/len,uy=dy/len;
      const power=Math.min(1,len/(n*step))*(.31+.82*Math.min(1,p.speed/1.25))*p.weight;
      // The start of a coalesced stroke has already spread before its
      // last sample reaches us. Avoid stamping a row of identical rings.
      const elapsed=Math.min(.055,len/(1000*p.speed));
      const keys=this.bed.shapes;
      for(let i=0;i<n;i++) {
        const k=(i+.5)/n,sx=x+dx*k,sy=y+dy*k;
        if(sx<this.left || sx>this.left+this.cols*this.dx || sy<this.top || sy>this.top+this.rows*this.dy) continue;
        let clearance=1.46;
        for(const key of keys) {
          const q=((sx-key.x)/key.rx)**2+((sy-key.y)/key.ry)**2;
          if(q<clearance)clearance=q;
          if(q<.82)break;
        }
        if(clearance<=.82)continue;
        const spread=this.speed*elapsed*(1-k);
        const force=power*Math.sqrt((clearance-.82)/.64)/(1+.085*spread);
        this.impulse(sx,sy,6+spread,force,ux,uy);
        this.impulse(sx-ux*step,sy-uy*step,3+spread*.48,-force*.37);
      }
    }
    pulse(id,g) {
      const stone=this.bed.shapes[id];
      const force=g.kind==='lift' ? -1.65*g.rise : RainPiano.load(g)*(g.echo?3.52:3.18);
      const x=g.x||0,y=g.y||0;
      // The low shoulder sheds a stronger crest. Preserve a weaker wave
      // at the opposite shore, rather than translating the entire stone.
      const dx=x+.26*(g.vx||0),dy=y+.26*(g.vy||0);
      this.impulse(stone.x+stone.rx*x*.064,stone.y+(.19+y*.079)*stone.ry,
        stone.rx*(.991-.062*Math.hypot(x,y)),force,clamp(dx,-1,1),clamp(dy,-1,1));
    }
    // A changing finger position pushes one bank down and lifts the other.
    // These are short, local impulses rather than another musical strike.
    rock(id,x,y) {
      const g=this.bed.shapes[id], cx=g.x, cy=g.y+.16*g.ry;
      const r=Math.hypot(x,y);
      const dx=g.rx*x/r, dy=g.ry*.9*y/r;
      const amount=Math.min(2.75,r*18);
      this.impulse(cx+dx,cy+dy,4,amount);
      this.impulse(cx-dx,cy-dy,4,-amount*.74);
    }
    // Sample the pressure on each side of a free body. Crossed crests can
    // therefore roll a neighbour the other way or cancel its motion.
    load(b,id,dt) {
      const g=this.bed.shapes[id], x=g.x, y=g.y+g.ry*.16;
      const l=this.height(x-g.rx,y), r=this.height(x+g.rx,y);
      const a=this.height(x,y-g.ry*.9), z=this.height(x,y+g.ry*.9);
      if(Math.max(Math.abs(l),Math.abs(r),Math.abs(a),Math.abs(z))<.085) return;
      const lift=h=>clamp(h,-.16,.81);
      const L=lift(l), R=lift(r), A=lift(a), Z=lift(z);
      b.stroke-=28*dt*clamp(L+R+A+Z,-.61,1.03);
      b.spin+=41*dt*(L-R);
      b.nod+=28*dt*(A-Z);
    }
    strike(id,g,point,strength) {
      if(this.spray.length>=18) this.spray.shift();
      const wet=g.echo || g.kind==='rain';
      this.spray.push({id,point,born:performance.now(),gold:!!g.echo,energy:strength*(wet?1:.49)});
    }
    fall(id,x,y,z,d,gold,now) {
      const key=this.bed.shapes[id];
      const r=Math.max(.001,Math.hypot(x,y)), nx=x/r,ny=y/r;
      const sx=key.x+key.rx*x, sy=key.y+key.ry*(.56*y-z+.148)/.64;
      const reach=Math.max(.02,1.135-r);
      const flight=clamp(435*Math.sqrt(Math.max(.018,z-.064)),74,187);
      const airborne=flight*.001;
      const tx=sx+key.rx*(nx*reach+clamp(d.vx*airborne*.51,-.27,.27));
      const ty=key.y+key.ry*((.56*(y+ny*reach)+.117)/.64+clamp(d.vy*airborne*.43,-.24,.24));
      if(this.spray.length>=18) this.spray.shift();
      this.spray.push({id,sx,sy,tx,ty,gold,born:now+flight,flight,
        r:d.r*key.rx,energy:clamp(d.r*9,.6,1.2),hidden:ny<-.17 && Math.abs(nx)<.92});
    }
    // The wet film pushed up around the contact patch. Its axis follows
    // the tangent of the stroke; a second, lower arc catches the lake.
    rim(c,b,key,project) {
      const [u,v]=project(b,[b.padX,b.padY,b.padZ]);
      const speed=Math.hypot(b.dragX,b.dragY);
      const r=key.rx*clamp(.088+b.dent*.92,.11,.24);
      c.save();c.translate(key.x+u*key.rx,key.y+v*key.ry);
      c.rotate(b.roll+b.padX*.26);
      c.scale(1,.46+b.pitch*.36+b.padY*.14);
      c.rotate(Math.atan2(b.dragY,b.dragX));c.scale(1+speed*.67,1);
      c.rotate(-Math.atan2(b.dragY,b.dragX));
      c.globalAlpha=clamp(b.dent*7,0,.83);
      const film=c.createRadialGradient(0,0,.39*r,0,0,r);
      film.addColorStop(0,'#0e343c00');film.addColorStop(.67,'#032a41a8');
      film.addColorStop(.87,'#d9ffff91');film.addColorStop(1,'#c2efff00');
      c.fillStyle=film;c.fillRect(-r,-r,2*r,2*r);
      c.strokeStyle='#efffffdb';c.lineWidth=1.45;
      c.beginPath();c.arc(0,0,r*.89,.48,2.26);c.stroke();
      c.strokeStyle='#cbffffcb';c.lineWidth=.88;
      c.beginPath();c.arc(0,0,r*.91,3.38,4.35);c.stroke();
      c.restore();
    }
    neck(c,a,b) {
      const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
      const r=Math.min(a.size,b.size)*7;
      const width=r*clamp(1.76-d/(7*(a.size+b.size)),0,.75);
      if(width<.5)return;
      c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(dy,dx));
      c.globalAlpha=Math.min(a.alpha,b.alpha,width*.67);
      const wet=c.createLinearGradient(0,-r,0,r);
      wet.addColorStop(0,'#e2fafd');wet.addColorStop(.45,'#1741549e');wet.addColorStop(1,'#a6faff');
      c.fillStyle=wet;c.strokeStyle='#d3ffffda';c.lineWidth=.79;
      c.beginPath();c.moveTo(0,-r);
      c.quadraticCurveTo(d*.5,r-width*2,d,-r);c.lineTo(d,r);
      c.quadraticCurveTo(d*.5,width*2-r,0,r);c.closePath();c.fill();c.stroke();c.restore();
    }
    draw(now,project) {
      const c=this.ink;
      const paint=this.spray.length || this.necks.length || this.bed.bodies.some(b=>b.held&&b.dent>.018);
      if(!paint && !this.wet)return;
      this.wet=!!paint;
      c.clearRect(this.left,this.top,this.crest.width,this.crest.height);
      for(const [a,b] of this.necks)this.neck(c,a,b);
      for(let i=0;i<this.bed.bodies.length;i++){
        const b=this.bed.bodies[i];
        if(b.held && b.dent>.018)this.rim(c,b,this.bed.shapes[i],project);
      }
      for(let i=this.spray.length-1;i>=0;i--) {
        const e=this.spray[i],g=this.bed.shapes[e.id];
        const age=now-e.born;
        if(age>440) { this.spray.splice(i,1); continue; }
        if(e.point) {
          const [x,y]=project(this.bed.bodies[e.id],e.point);
          e.tx=g.x+x*g.rx; e.ty=g.y+y*g.ry;
        } else if(age<0) {
          if(e.hidden) continue;
          const p=1+age/e.flight;
          const x=e.sx+(e.tx-e.sx)*p, y=e.sy+(e.ty-e.sy)*p*p;
          // The liquid bridge narrows at the neck, then breaks free.
          const stretch=1+.42*Math.sin(Math.PI*p*.84);
          if(p<.61) {
            const dx=x-e.sx,dy=y-e.sy,h=Math.hypot(dx,dy);
            const a=e.r*(1-p/.61);
            c.save();c.translate(e.sx,e.sy);c.rotate(Math.atan2(dy,dx));
            c.beginPath();c.moveTo(0,-a*.67);
            c.quadraticCurveTo(h*.54,a*.46,h,-a);
            c.lineTo(h,a);c.quadraticCurveTo(h*.54,-a*.46,0,a*.67);
            c.fillStyle='#9abec675';c.fill();c.strokeStyle='#d8ffffac';c.lineWidth=.6;c.stroke();
            c.restore();
          }
          c.save();
          c.translate(x,y); c.scale(1/stretch,stretch);
          const size=e.r*.96;
          c.drawImage(this.lenses[+!!e.gold],-size,-size,2*size,2*size);
          c.restore();
          continue;
        } else if(!e.entered) {
          e.entered=true;
          this.impulse(e.tx,e.ty,3,4.8*e.energy);
          // The first cavity and the returning jet pull in opposite directions.
          this.bed.bodies[e.id].stroke+=.31*e.energy;
          this.bed.active=true;
        } else if(age>=91 && !e.bounced) {
          e.bounced=true;
          this.impulse(e.tx,e.ty,4,-2.1*e.energy);
        }
        if(e.hidden) continue;
        c.save(); c.translate(e.tx,e.ty);
        if(e.point) {
          const b=this.bed.bodies[e.id];
          c.rotate(e.point[0]*.37+b.roll*.92);
          c.scale(.89,.88+.31*e.point[1]+.53*b.pitch);
        }
        const size=clamp(g.rx/56,.65,1.15);
        c.scale(size,size);
        const phase=e.id*2.31+e.born*.013;
        crown(c,Math.max(0,age),e.energy,e.gold,!!e.flight,phase);
        c.restore();
      }
    }
  }
  RainPiano.Surface=Surface;
})();
