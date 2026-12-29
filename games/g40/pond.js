// The still landscape is drawn once per resize. Only the transparent surface
// needs to be refreshed while playing. All coordinates are in CSS pixels.
(() => {
  'use strict';
  const tau = Math.PI * 2;
  const clamp = x => Math.max(0, Math.min(1,x));
  function seed(n) {
    return () => { n = (Math.imul(n,1664525) + 1013904223) >>> 0; return n / 4294967296; };
  }
  function fit(canvas, scale) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(scale,0,0,scale,0,0);
    return ctx;
  }
  function oval(c,x,y,w,h,color,angle=0) {
    c.fillStyle = color;
    c.beginPath(); c.ellipse(x,y,w,h,angle,0,tau); c.fill();
  }
  function glow(c,x,y,r,color,flatten=1) {
    c.save(); c.translate(x,y); c.scale(1,flatten);
    const g = c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=g; c.fillRect(-r,-r,r*2,r*2); c.restore();
  }
  function gradient(c,y0,y1,colors) {
    const g = c.createLinearGradient(0,y0,0,y1);
    colors.forEach(([at,color])=>g.addColorStop(at,color));
    return g;
  }
  function path(c,d,color) {
    c.fillStyle=color; c.fill(new Path2D(d));
  }
  function line(c,x1,y1,x2,y2,color,width=1) {
    c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.strokeStyle=color; c.lineWidth=width; c.stroke();
  }
  function glint(c,x,y,r,color) {
    c.beginPath();
    c.moveTo(x,y-r); c.quadraticCurveTo(x,y,x+r*.71,y);
    c.quadraticCurveTo(x,y,x,y+r); c.quadraticCurveTo(x,y,x-r*.71,y);
    c.quadraticCurveTo(x,y,x,y-r); c.fillStyle=color; c.fill();
  }

  // A covered skiff with a bamboo spar, lamp and its broken reflection.
  function skiff(c,x,y,s,random) {
    c.save(); c.translate(x,y); c.scale(s,s);
    for(let i=0;i<93;i++) {
      const d=random()*random()*58;
      c.globalAlpha=.73*(1-d/60);
      const drift=(random()-.5)*(14+d*.45);
      oval(c,-31+drift,d,random()*6+1,.2+random()*.48,'#ffc664c2',Math.cos(d)*.04);
    }
    c.globalAlpha=1;
    glow(c,-31,7,36,'#fc9f3b89',.55);
    oval(c,1,2,68,4,'#0a30449e');
    line(c,-71,2,71,2,'#ffdf9455');
    path(c,'M-57 -10 Q-22 -4 33 -8 L55 -12 Q47 0 36 1 L-42 1 Q-53 -3 -57 -10Z','#0c1e30');
    path(c,'M-56 -10 Q0 -5 55 -12 Q10 -3 -43 -7Z','#dba162');
    path(c,'M-15 -7 Q-14 -36 7 -34 L23 -33 Q37 -30 38 -8Z','#102032');
    path(c,'M-15 -7 Q-15 -36 10 -33 Q-5 -34 -4 -7Z','#bc7746');
    path(c,'M-14 -7 Q-11 -29 -4 -27 Q-7 -20 -7 -7Z','#ffcd75');
    path(c,'M-20 -14 Q-12 -39 10 -35 L25 -34 Q34 -33 40 -13 Q31 -33 18 -32 L1 -32 Q-14 -31 -17 -13Z','#1a3448');
    for(let i=1;i<=5;i++) {
      c.beginPath(); c.moveTo(-6+i*6,-32); c.quadraticCurveTo(-12+i*6,-25,-9+i*6,-9);
      c.strokeStyle='#65757a89'; c.stroke();
    }
    for(let i=0;i<14;i++) {
      const h=i*1.42;
      line(c,-3-h*.066,-29+h,31+h*.23,-29+h,'#c4996330',.37);
    }
    line(c,-46,-4,31,-3,'#a0674370',.72);
    line(c,-42,-2,22,-1.6,'#dcb27c74',.46);
    line(c,-24,-6,-28,-42,'#102236',2); line(c,-32,-37,-24,-38,'#102236',1.5);
    line(c,-32,-37,-32,-30,'#122034');
    glow(c,-32,-24,33,'#ff8e2ad1'); glow(c,-9,-14,25,'#ffad3f73');
    oval(c,-32,-24,5,7,'#ffaf43'); oval(c,-32,-24,3,6,'#fff3b5');
    line(c,-35,-31,-29,-31,'#864119',1.65);
    line(c,-35,-17,-29,-17,'#9b491d',1.42);
    line(c,-32,-17,-32.4,-14,'#df5839',1.2);
    for(let i=0;i<5;i++)line(c,-36.4,-29+i*2.36,-27.6,-29+i*2.36,'#c3732b69',.54);
    line(c,39,-14,68,6,'#142738',2);
    path(c,'M60 1 L69 4 L71 7 L65 6Z','#0a1e2a');
    c.strokeStyle='#99ced789';c.lineWidth=.57;c.beginPath();c.ellipse(68,6,8,1.5,0,-1.3,2.75);c.stroke();
    c.restore();
  }

  // A petal is a curved blade in a tilted corolla. Rotate each blade out of
  // the bud around its base, then project it and draw the near petals last.
  function lotus(c,x,y,scale,open,tint) {
    c.save();
    c.translate(x,y); c.scale(scale,scale);
    const width=.65+.35*open;
    oval(c,0,4,32*width,6.6,'#061f2e81');
    glow(c,-1,-4,36,'#ffcc7d68',.57);
    c.beginPath(); c.ellipse(0,3,35*width,7,.01,.18,3.65);
    c.strokeStyle='#ffedbecc'; c.lineWidth=.84; c.stroke();
    c.fillStyle=gradient(c,1,8,[[0,'#5eae87'],[1,'#195455']]);
    c.beginPath();c.ellipse(-1.7,2,27*width,6.6,-.05,.83,6.77);c.lineTo(0,1);c.fill();
    c.lineWidth=.7; c.strokeStyle='#9ce4ad';c.stroke();
    line(c,-12,10,12,10,tint+'9a',1.7);line(c,-4,12,18,12,tint+'58',1.1);
    const petals=[];
    for(let ring=0;ring<3;ring++) {
      const count=11-ring*2;
      for(let i=0;i<count;i++) {
        const a=tau*(i+.32*ring)/count+.12;
        const dx=Math.cos(a),dy=Math.sin(a);
        const unfold=clamp((open-ring*.094+dx*.036)/(1-ring*.094));
        const angle=.21+unfold*(1.03-ring*.31+.09*Math.sin(a*3));
        const len=(28-ring*4)*(1+.07*Math.cos(5*a));
        const reach=len*Math.sin(angle), up=len*Math.cos(angle);
        petals.push({dx,dy,reach,up,depth:dy*reach,wide:5.5-ring*.73});
      }
    }
    petals.sort((a,b)=>a.depth-b.depth);
    let heart=false;
    for(const {dx,dy,reach,up,wide} of petals) {
      if(!heart && dy>0) {
        heart=true;
        oval(c,0,-7,7.5,4.6,'#ffa548');
        for(let i=0;i<13;i++) {
          const tx=8*Math.sin(i*2.4),ty=-11.4-3.2*Math.cos(i*2.4);
          line(c,0,-3,tx,ty,'#ffcc65',.91);
          oval(c,tx,ty,1.08,1.38,'#fff1aa');
        }
        glow(c,0,-10,13,'#fffabcb7',.84);
      }
      const tx=dx*reach,ty=dy*reach*.41-up;
      const midX=tx*.59,midY=ty*.61+2.9;
      const vx=dy*wide*1.48,vy=-(dx*.67+.38)*wide;
      const petal=gradient(c,3,Math.min(-5,ty),[[0,'#a13364'],[.47,tint],[.84,'#ffe3c8'],[1,'#fffce7']]);
      c.beginPath(); c.moveTo(0,0);
      c.quadraticCurveTo(midX+vx,midY+vy,tx,ty);
      c.quadraticCurveTo(midX-vx,midY-vy,0,0);
      c.fillStyle=petal;c.fill();
      c.strokeStyle='#fffbd99a'; c.lineWidth=.34; c.stroke();
      c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(midX+.52*vx,midY+.52*vy,tx,ty);
      c.strokeStyle='#fffedc50';c.lineWidth=.33;c.stroke();
      c.beginPath();c.moveTo(0,0);
      c.quadraticCurveTo(midX,midY+1.6,tx,ty);
      c.quadraticCurveTo(midX-vx,midY-vy,0,0);
      c.fillStyle=dy>.15?'#89245640':'#fff4d945'; c.fill();
    }
    glow(c,0,-9,10,'#ffec92cf',.74);
    c.restore();
  }
  RainPiano.blossom=(canvas,id,open)=>{
    const colors=['#ff9eaa','#ffb380','#ffabb5','#ffa3c3','#99d8ff','#c8a2fd','#ff9eaa','#faba7b'];
    const c=canvas.getContext('2d');
    c.clearRect(0,0,canvas.width,canvas.height);
    lotus(c,84,82,2.12,open,colors[id]);
  };

  // Fold the leaves upward at the rim. Veins fan from the point where
  // the stem meets the blade and split into smaller veins near the edge.
  function lily(c,x,y,r,angle,flower) {
    const random=seed(Math.round(1e4+r*71+y));
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(r,r*.52);
    oval(c,.04,.18,1.12,1,'#021118b7');
    c.lineWidth=.72/r;c.beginPath();c.ellipse(.04,.07,1.055,1.14,.01,.22,2.55);
    c.strokeStyle='#98c8be64';c.stroke();
    const contour=new Path2D();
    contour.moveTo(.08,.04);
    for(let i=0;i<=92;i++) {
      const a=.34+i*(tau-.32)/92;
      const t=1+.03*Math.cos(a*6)+.025*Math.sin(9*a+.71*y)+.014*random();
      contour.lineTo(Math.cos(a)*t,Math.sin(a)*t-.067*Math.cos(5*a));
    }
    contour.closePath();
    const wash=c.createRadialGradient(-.3,-.65,.13,.18,.19,1.21);
    wash.addColorStop(0,'#709a85');wash.addColorStop(.32,'#38716a');
    wash.addColorStop(.72,'#164c4a');wash.addColorStop(1,'#0a393e');
    c.fillStyle=wash;c.fill(contour);
    c.strokeStyle='#6baf8b99';c.lineWidth=.48/r;c.stroke(contour);
    c.clip(contour);
    for(let i=0;i<16;i++) {
      const a=.36+i*.37, u=Math.cos(a),v=Math.sin(a);
      const t=1+.02*random(), x=u*t, y=v*t;
      c.beginPath();c.moveTo(.08,0);
      c.quadraticCurveTo(x*.5-v*.05,y*.5+u*.05,x,y);
      c.lineWidth=.46/r;c.strokeStyle='#bbdeb643';c.stroke();
      for(let j=.25;j<.9;j+=.16) {
        const dx=x*j-.02*v,dy=y*j+.02*u;
        line(c,dx,dy,dx+.23*u-.11*v,dy+.23*v+.11*u,'#a7ddb52e',.26/r);
      }
    }
    for(let i=0;i<64;i++) {
      oval(c,random()*2-1,random()*2-1,.04*random(),.024,random()<.5?'#9eb78421':'#0d372e31');
    }
    for(let i=0;i<3;i++) {
      const xx=-.71+random()*1.08, yy=-.57+random()*.79, s=.034+random()*.077;
      oval(c,xx+s*.3,yy+s*.51,s,s*1.42,'#081e2a94');
      oval(c,xx,yy,s,s*1.49,gradient(c,yy-s,yy+s,[[0,'#eefbda'],[.33,'#214e52'],[.71,'#83bab5'],[1,'#eaf7c6']]));
      oval(c,xx-.28*s,yy-.59*s,.27*s,.48*s,'#ffffff');
    }
    c.restore();
    if(flower) lotus(c,x,y-2,r*.031,1,'#ffa9be');
  }

  // A small spherical lens used both in free flight and when the liquid
  // bridge breaks. Inversion comes from the far face of the drop.
  function rainLens(scene,gold) {
    const canvas=document.createElement('canvas');
    const n=canvas.width=canvas.height=48;
    const c=canvas.getContext('2d'), tex=c.createImageData(n,n);
    const {data,width,height}=scene;
    for(let i=0;i<n*n;i++) {
      const x=((i%n)+.5)/24-1,y=((i/n|0)+.5)/24-1;
      const t=x*x+y*y;
      if(t>=1) continue;
      const z=Math.sqrt(1-t);
      const u=clamp(.61-.65*x*(1.5-z));
      const v=clamp(.72-.93*y*(1.45-z));
      const p=4*(Math.floor(u*(width-1))+width*Math.floor(v*(height-1)));
      const edge=1/(1+160*(t-.91)**2);
      const sun=1/(1+110*((x+.36)**2+(y+.44)**2));
      const arc=1/(1+170*(y-.58+.71*x*x)**2);
      const flare=302*sun+110*edge+112*arc;
      const a=clamp((data[p+1]*.84+data[p]*.16)/242);
      tex.data[i*4]=gold ? 118+143*a+flare : 7+204*a+flare;
      tex.data[i*4+1]=gold ? 60+164*a+flare : 46+195*a+flare;
      tex.data[i*4+2]=gold ? 9+128*a+flare : 72+166*a+flare;
      tex.data[i*4+3]=255*clamp((1-t)*15);
    }
    c.putImageData(tex,0,0);
    return canvas;
  }

  function willow(c,x,y,size,side,random) {
    c.save(); c.translate(x,y); c.scale(side*size,size);
    path(c,'M-7 6 Q50 5 111 -33 L94 -33 Q45 -5 -7 -7Z','#081e32');
    for(let j=0;j<17;j++) {
      const u=j*6+random()*4;
      const length=(118-u*.87)*(.51+.55*random());
      c.beginPath(); c.moveTo(u,-u*.37); c.quadraticCurveTo(u+18,10,u+6,length);
      c.strokeStyle='#0d2939'; c.lineWidth=.8; c.stroke();
      for(let i=0;i<length;i+=4.5+random()*3) {
        const k=i/length, a=u+21*k-15*k*k;
        c.save(); c.translate(a,i); c.rotate((random()-.45)*1.3);
        path(c,'M0 0 Q5 5 -1 16 Q0 9 0 0',random()>.45?'#0a2a39':'#123b45');
        c.restore();
      }
    }
    c.restore();
  }

  // A small, repeatable height field feeds erosion, thin cloud and the
  // surface normals of the water. Only sampled when the viewport changes.
  const relief=(()=>{
    const rand=seed(42619), noise=new Float32Array(65536);
    for(let size=2;size<=128;size*=2) {
      const layer=new Float32Array(size*size), gain=.48*(2/size)**.62;
      for(let i=0;i<layer.length;i++) layer[i]=(rand()*2-1)*gain;
      for(let j=0;j<256;j++) {
        const y=j*size/256, row=(y|0)*size, next=(row+size)%layer.length;
        let v=y%1;v=v*v*(3-2*v);
        for(let i=0;i<256;i++) {
          const x=i*size/256, left=x|0,right=(left+1)%size;
          let u=x%1;u=u*u*(3-2*u);
          noise[j*256+i]+=((1-u)*layer[row+left]+u*layer[row+right])*(1-v)
            +((1-u)*layer[next+left]+u*layer[next+right])*v;
        }
      }
    }
    return (x,y)=>noise[((y&255)<<8)+(x&255)];
  })();

  function skyline(c,w,y,mx,my,r) {
    const field=document.createElement('canvas');
    const scale=navigator.hardwareConcurrency<=4 || navigator.deviceMemory<=4 ? 1.25 : 1.68;
    const width=field.width=Math.min(830,Math.ceil(w*scale));
    const height=field.height=Math.min(430,Math.ceil(y*scale));
    const k=field.getContext('2d'), buffer=k.createImageData(width,height), rgb=buffer.data;
    const rand=seed(3243);
    // Silhouettes define the main karst peaks. The smaller ridges and cliff
    // faces below each silhouette share the same erosion field.
    const ranges=[
      [.38,.48,.25,.31,.44,.52,.39,.59,.71,.85,.79,.58,.41,.33,.57,.51,.35],
      [.37,.18,.24,.55,.45,.57,.68,.8,.75,.88,.83,.6,.56,.42,.29,.35,.49],
      [.26,.35,.53,.48,.54,.73,.79,.89,.93,.96,.91,.82,.65,.64,.48,.18,.25],
      [.43,.54,.59,.69,.72,.89,.93,1,1,1,1,.96,.79,.82,.53,.45,.34]
    ];
    const tint=[[71,106,128],[42,81,105],[14,49,68],[4,23,37]];
    const ridges=ranges.map((heights,id)=>{
      const out=new Float32Array(width);
      for(let i=0;i<width;i++) {
        const a=i/width*16, q=a|0, f=a-q;
        const h=heights[q]+(heights[q+1]-heights[q])*(.38*f+.62*f*f*(3-2*f));
        const dx=(i/width*w-mx)/r;
        const valley=.82-.13*Math.max(0,Math.abs(dx)-.23)+.06*relief(i*.89,201);
        const rough=.12*relief(i*.58+id*25,55+id*57)+.032*relief(i*3,11+id*41);
        out[i]=Math.max(valley,Math.min(.98,h+rough+(rand()-.5)*.009));
      }
      return out;
    });
    for(let j=0;j<height;j++) {
      const f=j/height, v=(f*y-my)/r;
      for(let i=0;i<width;i++) {
        const u=(i/width*w-mx)/r, d=u*u+v*v;
        const px=i/width*360, py=f*210;
        const cloud=relief(px*.73,py*2.1)+.58*relief(px*.41+41,py*5.3);
        const veil=clamp(.18+cloud*1.12);
        const glow=1/(.66+d*.49);
        let red=7+31*f+glow*(121+veil*67)+veil*20;
        let green=21+63*f+glow*(109+veil*55)+veil*22;
        let blue=41+80*f+glow*(67+veil*32)+veil*19;
        if(d<1) {
          const dz=Math.sqrt(1-d);
          const sea=clamp(.51+relief((u+1)*128+dz*51,(v+1)*105)*2.58
            +.77*relief(u*263,v*224)+.21*relief(u*475,v*520));
          const sun=dz*.39+.15+.5*sea;
          red=244+25*sun+veil*4;green=188+72*sun+veil*7;blue=128+94*sun+veil*13;
        } else if(d<1.49) {
          const rim=55/(1+19*(d-1));
          red+=rim;green+=rim*.8;blue+=rim*.5;
        }
        for(let m=3;m>=0;m--) {
          const top=ridges[m][i];
          if(f<top)continue;
          const depth=f-top;
          const flutes=relief(px*3.9+py*.4,py*.64)+.44*relief(px*8.23+py*.74,py*3.1);
          const face=relief(px*1.61+15*m,py*.54);
          const shade=clamp(.51+face+flutes);
          const light=(.18+.82*shade)*(.46+glow*2.1);
          const mist=clamp((f-.68)*2.6+.21*cloud+depth*.21);
          const edge=(1-clamp(depth*3))*glow;
          const fill=(4-m)*mist*(.35+glow)+edge;
          const base=tint[m];
          red=base[0]+light*14+fill*32;
          green=base[1]+light*24+fill*34;
          blue=base[2]+light*19+fill*26;
          break;
        }
        const dust=(rand()-.5)*3.4;
        const p=(j*width+i)*4;
        rgb[p]=red+dust; rgb[p+1]=green+dust;rgb[p+2]=blue+dust;rgb[p+3]=255;
      }
    }
    k.putImageData(buffer,0,0);
    c.drawImage(field,0,0,w,y+.5);
    for(let i=0;i<w*.19;i++) {
      const x=rand()*width, h=rand()*.55;
      if(h>ridges[0][x|0]||Math.hypot(x/width*w-mx,h*y-my)<r*1.3) continue;
      oval(c,x*w/width,y*h,.21+rand()*.58,.51,'#f2fff9a9');
    }
    // Pine canopies resolve at the nearer waterline.
    for(let m=2;m<4;m++) {
      const tone=m===3?'#081f2ebb':'#14364557';
      for(let x=0;x<width;x+=1+rand()*3) {
        const b=ridges[m][x|0];
        if(b>.94 || b>ridges[3][x|0]+.01)continue;
        const sx=x*w/width, sy=y*b;
        const h=(.014+.056*rand()**2)*y;
        c.beginPath(); c.moveTo(sx,sy-h);
        for(const side of [1,-1]) {
          for(let n=1;n<9;n++){
            const k=(side===1?n:9-n)/8;
            c.lineTo(sx+side*h*(.085+rand()*.19)*k,sy-h+1.29*k*h);
            c.lineTo(sx+side*.03*h,sy-h+1.18*k*h);
          }
        }
        c.closePath(); c.fillStyle=tone;c.fill();
      }
    }
    glow(c,mx,y-3,r*3.8,'#ffd6946c',.24);
    glow(c,mx,y-7,w*.66,'#f6f5d046',.045);
    return buffer;
  }

  // Project reflected rays from a wind-rippled plane. At grazing angles the
  // mountains dominate. Near the viewer, more light comes from the lake bed.
  function waterView(c,w,h,y,mx,r,sky) {
    const patch=document.createElement('canvas'), k=patch.getContext('2d');
    const width=patch.width=Math.min(804,Math.ceil(w*1.3));
    const height=patch.height=Math.min(870,Math.ceil((h-y)*1.2));
    const out=k.createImageData(width,height), rgb=out.data;
    const sw=sky.width, sh=sky.height, source=sky.data;
    for(let j=0;j<height;j++) {
      const z=j/height, b=z*(h-y), depth=b/y;
      const t=1580*Math.log(1+depth*4.6);
      const rough=.031+.45*Math.min(1,depth*2);
      const fresnel=.72/(1+depth*3.75);
      const fade=1-clamp((z-.52)*2.48);
      for(let i=0;i<width;i++) {
        const x=i/width*w, d=(x-mx)/r;
        const swell=relief(x*.52,t*.12+x*.45);
        const ripple=relief(x*1.83,t*.97+x*.54+swell*44);
        const fine=relief(x*5.26,t*2.83-x*1.21+swell*29);
        const tilt=(.84*ripple+.65*fine+.45*swell)*rough;
        const warp=(.58*relief(x*1.82,t*.73)+.37*fine)*rough;
        const u=clamp(i/width+warp*r*1.2/w),v=clamp(1-depth*.91+tilt);
        const p=4*((u*(sw-1)|0)+(v*(sh-1)|0)*sw);
        const shimmer=1/(1+3.4*(d+warp*5)**2);
        const light=shimmer*clamp(.11+tilt*2.1+fine*.45)*fade*(.64+.36*fade);
        const tone=clamp(.52+tilt*.51+.54*ripple+.36*fine)*fade;
        const back=1/(1+depth*2.7);
        const a=(j*width+i)*4;
        const lunar=1/(1+1620*(depth*.84-.41+tilt)**2+3*(d+warp*7)**2);
        rgb[a]=2+tone*8+7*back+source[p]*fresnel+light*122+lunar*138;
        rgb[a+1]=17+tone*35+22*back+source[p+1]*fresnel+light*89+lunar*107;
        rgb[a+2]=28+tone*36+28*back+source[p+2]*fresnel+light*52+lunar*66;
        rgb[a+3]=255;
      }
    }
    k.putImageData(out,0,0);
    c.drawImage(patch,0,y,w,h-y);
    return out;
  }

  function landscape(c,w,h,y,mx,my,r) {
    const random=seed(817);
    const scene=skyline(c,w,y,mx,my,r);
    const refraction=waterView(c,w,h,y,mx,r,scene);
    // A handful of distant house lights along the shore.
    for(let i=0;i<22;i++) {
      const x=(i<7?.08:.76)*w+random()*.16*w;
      const z=y-random()*y*.041-3;
      glow(c,x,z,6,'#ffac516e'); oval(c,x,z,1.5,.9,'#ffdd8c');
      for(let j=0;j<5;j++) {
        oval(c,x+random()*3-1.5,y+2+j*2.7,.75+random()*2.6,.31+random()*.47,'#ffd68765');
      }
    }
    for(let i=0;i<3;i++) {
      c.save();c.translate(mx-r*(1.36+i*.53),my+r*(.12+Math.sin(i*1.8)*.21));
      c.scale(r/54*(1-i*.18),r/54*(1-i*.18));
      path(c,'M-9 -3 Q-4 -4 0 .4 Q2 -4 8 -5 Q2 -3 0 2 Q-4 -2 -9 -3Z','#102636cc'); c.restore();
    }
    glow(c,mx,y+2,r*3.1,'#ffdd8c76',.23);
    glow(c,mx,y+1,r*1.9,'#ffffdf89',.045);
    // Leave the short instruction legible across the reflection.
    glow(c,w*.5,y+h*(w>h?.078:.061),Math.min(w*.6,370),'#041c2ede',w<560?.26:.17);
    skiff(c,w*(w>h?.275:.23),y+5,Math.min(w/486,y/165,1.52),random);
    const edge=Math.min(w*.22,h*.17,155);
    for(const side of [-1,1]) {
      const x0=side===1?0:w;
      willow(c,x0,y*.33,Math.min(w/680,y/180)*(side===1?1.04:1.4),side,random);
      for (const [x,z,scale,flower] of [[.08,.19,.27,0],[.4,.23,.24,1],[.04,.26,.24,0],[.2,.65,.19,0],[.02,.7,.25,0],[.47,.72,.31,1],[.22,.76,.34,0],[.83,.775,.14,0]]) {
        const v=side===1 ? z : z + (z>.5?-.09:.12);
        lily(c,x0+side*x*edge,y+(h-y)*v,scale*edge*(.74+random()*.34),side*(random()-.5)*.5,flower);
      }
    }
    return {refraction, lenses:[rainLens(scene,false),rainLens(scene,true)]};
  }

  // A curved spine tapers into two translucent tail lobes. Flanks, markings
  // and dorsal highlight follow the same bend as the tail changes direction.
  function koi(c,x,y,s,angle,t,gold) {
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(s,s);
    const tail=Math.sin(t)*7.8, fin=6.4+Math.sin(t+.6)*1.4;
    const wave=Math.sin(t-.83)*1.8;
    const milk=gold?'#fce9ba':'#e2f5f0', red=gold?'#f57926':'#dd5934';
    c.fillStyle=gold?'#ffcd76a2':'#c5f8ff9a';
    c.beginPath(); c.moveTo(-16,tail*.52);
    c.quadraticCurveTo(-19,tail,-32,tail-7);
    c.quadraticCurveTo(-30,tail,-24,tail+.4);
    c.quadraticCurveTo(-27,tail+3,-32,tail+7);
    c.quadraticCurveTo(-22,tail+6,-16,tail*.52); c.fill();
    for(let k=-1;k<=1;k+=2) {
      for(let j=1;j<4;j++) line(c,-18,tail*.55,-25-j,tail+j*k*1.8,'#fff1c154',.39);
      c.beginPath(); c.moveTo(6,2*k);c.bezierCurveTo(2,fin*k,-3,(fin+5)*k,-6,(fin+2)*k);
      c.quadraticCurveTo(-6,fin*k,-1,k); c.fill();
      line(c,4,k*3,-4,k*(fin+1),'#f6f7df8d',.7);
    }
    c.beginPath(); c.moveTo(13,0);
    c.bezierCurveTo(12,-10,-4,wave-5,-20,tail*.5-.99);
    c.lineTo(-20,tail*.5+.99);
    c.bezierCurveTo(-7,wave+3.2,11,11,13,0);
    const side=gold?'#863e13':'#285970';
    c.fillStyle=gradient(c,-5.8,5.8,[[0,side],[.31,milk],[.62,milk],[1,side]]);
    c.fill(); c.save(); c.clip();
    oval(c,6,-.6,3.9,3.1,red,.22);
    oval(c,3.1,-2.6,2.1,1.81,red,.38);
    oval(c,-3,wave*.31-.88,2.7,3.6,red,.66);
    oval(c,-6,wave*.49+1.2,2.6,1.8,red,.14);
    oval(c,-11,tail*.18-.5,2,1.54,red,.14);
    for(let j=0;j<15;j++) {
      const u=j/15;
      const h=wave*u+tail*u*u*.17;
      oval(c,4-j,h+(j%3-1)*1.8,.51,.24,'#ffffdc8e',-.22);
    }
    c.beginPath(); c.moveTo(4,0);c.quadraticCurveTo(-7,wave,-16,tail*.41);
    c.strokeStyle='#fffbd796'; c.lineWidth=.64;c.stroke();
    c.restore();
    for(let k=-1;k<=1;k+=2) {
      oval(c,10,2.9*k,1.08,.91,'#d29b4d');
      oval(c,10,2.9*k,.77,.74,'#07151b');
      oval(c,10.23,2.9*k-.26,.2,.2,'#fcffff');
    }
    c.restore();
  }

  // The lantern body has two folded sides and a bright, open base. Its
  // profile and illumination are constant, so bake them once for the duet.
  const paper=(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=160;
    const c=canvas.getContext('2d');
    c.translate(80,80); c.scale(3,3);
    glow(c,0,1,26,'#ff972967');glow(c,0,1,12,'#ffa72f72');
    c.beginPath(); c.moveTo(-5.8,-8.2);
    c.bezierCurveTo(-5,-11.2,4,-11.7,6,-8.2);
    c.quadraticCurveTo(7,-4,3.94,6.38);
    c.quadraticCurveTo(0,8.2,-4.3,6.52);
    c.quadraticCurveTo(-6.55,1.2,-5.8,-8.2);
    c.fillStyle=gradient(c,-10,7,[[0,'#e56732'],[.44,'#ffae41'],[.8,'#ffdf75'],[1,'#ffb443']]);
    c.fill();
    path(c,'M-5.7 -8 L-3.5 -9 L-2.2 6.8 L-4.3 6.4 Q-6.1 0 -5.7 -8','#9b241e6b');
    path(c,'M3.4 -9 L6 -8 Q7 -4 3.94 6.38 L2.2 6.8Z','#b42e197c');
    line(c,-3.6,-9,-2.2,6.65,'#ffe69194',.35);
    line(c,3.3,-9,2.2,6.4,'#fff3ad84',.34);
    oval(c,0,6.1,4.17,1.18,'#a05525');
    oval(c,0,5.99,3.71,.84,'#ffe998');glow(c,0,4,6,'#fffaddf9');
    path(c,'M0 6 Q-2.4 4 .56 -.26 Q2.4 5 0 6','#ffffea');
    return canvas;
  })();
  function lantern(c,x,y,s,tilt=0) {
    c.save(); c.translate(x,y);c.rotate(tilt);
    c.drawImage(paper,-26*s,-26*s,52*s,52*s);
    c.restore();
  }

  // Bend the actual skyline over each pebble. The tiny texture is generated
  // once per layout. Its lower edge also supplies the reflection in the pond.
  function polish(canvas,lake,waterline,id) {
    canvas.width=256; canvas.height=168;
    const c=canvas.getContext('2d');
    const tint=RainPiano.notes[id].color;
    const rand=seed(520+id*17);
    const dome=c.createRadialGradient(106,59,5,128,84,128);
    dome.addColorStop(0,'#ffffff55');
    dome.addColorStop(.48,'#ffffff10');
    dome.addColorStop(.68,'#17406826');
    dome.addColorStop(.86,'#16395154');
    dome.addColorStop(.97,'#eaffff4d');
    dome.addColorStop(1,'#c4f9ff89');
    c.fillStyle=tint;
    c.fillRect(0,0,256,168);
    c.save();c.translate(0,30);c.scale(1,.65);c.fillStyle=dome;c.fillRect(0,-48,256,263);c.restore();
    // A lens in the upper hemisphere reflects the moon and the line of pines.
    const skyHeight=lake.height*waterline;
    for(let x=5;x<252;x+=2) {
      const k=(x-128)/123, z=Math.sqrt(Math.max(0,1-k*k));
      const left=lake.width*(.5+.39*k+(id-3.5)*.028);
      const width=Math.max(1,lake.width*.78/123);
      c.globalAlpha=.48*z;
      c.drawImage(lake,left,0,width,skyHeight,x,73-z*72,2,z*53);
    }
    c.globalAlpha=1;
    const crown=gradient(c,0,92,[[0,'#ffffffec'],[.20,'#ffffff87'],[.57,'#f1ffff47'],[1,'#ffffff00']]);
    oval(c,126,67,115,64,crown,-.035);
    glow(c,98,77,92,'#fffefa65',.65);
    glow(c,153,142,102,tint+'cf',.24);
    // The lower caustic is deliberately broken up: thicker near the light
    // source, with a second, much finer band behind it.
    path(c,'M14 80C21 126 75 149 136 145Q205 142 232 103C205 161 65 179 22 111Z',
      gradient(c,92,153,[[0,'#ddffff00'],[.63,'#deffff34'],[1,'#fbfffeef']]));
    path(c,'M51 138Q128 178 216 121Q150 179 51 138Z','#ebffffbf');
    path(c,'M8 85Q8 17 124 7Q20 22 8 85Z','#fcffffed');
    path(c,'M24 67Q52 14 141 18Q61 20 36 62Z','#fffffff4');
    path(c,'M182 15Q247 28 247 84Q237 32 182 15Z','#ffffffaa');
    path(c,'M206 125Q245 104 222 57Q250 94 206 125Z','#fcfff7a8');
    for(let n=0;n<33;n++) {
      const a=rand()*tau, r=.61+rand()*.31;
      const x=128+116*r*Math.cos(a), b=83+73*r*Math.sin(a);
      const s=.36+rand()**4*2.6;
      oval(c,x,b,s,s,'#eaffff99');
      if(s>1.3) oval(c,x-.25*s,b-.32*s,s*.4,s*.39,'#ffffffdc');
    }
    const lightX=54+id*2.2;
    glow(c,lightX,32,23,'#ffffffdd',.53);
    glint(c,lightX,32,8,'#ffffffff');
    glow(c,181,135,16,'#fffde1c7',.37);
    glint(c,181,135,5,'#fffde9ec');
  }

  class Pond {
    constructor(stage, motion) {
      this.lake=document.querySelector('#lake');
      this.overlay=document.querySelector('#weather');
      this.motion=motion;
      this.stage=stage;
      this.bed=new RainPiano.KeyBed(stage,motion);
      this.bed.onFallback=()=>this.polish();
      this.bed.onLift=(id,b)=>this.ring(id,{kind:'lift',x:b.x,y:b.y});
      this.waves=[]; this.floats=[]; this.lastShow=-10000;
      this.refresh=()=>this.resize();
      this.observer=new ResizeObserver(this.refresh);
      this.observer.observe(this.lake);
      this.motion.addEventListener('change',this.refresh);
      // The observer also delivers an initial size notification.
      this.resize();
    }
    resize() {
      const w=this.lake.clientWidth,h=this.lake.clientHeight;
      if(!w || !h) return;
      if(w===this.w && h===this.h && this.still===this.motion.matches) return;
      this.still=this.motion.matches;
      this.w=w; this.h=h;
      const dpr=Math.min(2,window.devicePixelRatio||1);
      const y=this.y=Math.round(h*parseFloat(getComputedStyle(this.lake).getPropertyValue('--horizon'))/100);
      const r=this.radius=Math.min(y*.17,w*.098);
      this.mx=w*(w>h?.57:.61); this.my=y*.6;
      const {refraction,lenses}=landscape(fit(this.lake,dpr),w,h,y,this.mx,this.my,r);
      this.bed.water.reflection=refraction;
      this.bed.water.lenses=lenses;
      for(const button of this.stage.buttons) {
        for(const drop of button.querySelectorAll('.rain-drop,.return-drop')) {
          const lens=drop.firstElementChild || drop.appendChild(document.createElement('canvas'));
          lens.width=lens.height=48;
          lens.getContext('2d').drawImage(lenses[+drop.classList.contains('return-drop')],0,0);
        }
      }
      this.bed.resize(this.lake,y/h);
      if(!this.bed.renderer) this.polish();
      this.ctx=fit(this.overlay,Math.min(dpr,1.55));
      this.waves.length=0; this.last=[];
      const rand=seed(55);
      this.rain=Array.from({length:Math.min(130,Math.round(w*.067+18))},()=>({
        x:rand()*w,y:y+(h-y)*rand()*.95,at:rand(),speed:1.3+rand()*1.7,size:rand()
      }));
      this.paint(performance.now());
    }
    polish() {
      this.lenses=this.stage.buttons.map((button,id)=>{
        const surface=button.querySelector('.lens');
        polish(surface,this.lake,this.y/this.h,id);
        return surface;
      });
    }
    ring(id,gesture,playing=false) {
      if(this.motion.matches) return;
      const g=this.bed.shapes[id], at=performance.now();
      if(this.bed.renderer) this.bed.water.pulse(id,gesture);
      const rain=!!gesture.echo, lift=gesture.kind==='lift';
      const color=lift ? '#9bd9de' : rain ? '#ffda8c' : '#82f3f2';
      // Show the path under the fingers, then trace the same path in gold.
      // A tap in the duet joins the most recent rain note to the blossom.
      let previous;
      for(let i=this.waves.length-1;i>=0;i--) {
        if(!this.waves[i].lift && this.waves[i].echo===(playing || rain)) { previous=this.waves[i]; break; }
      }
      const from=!lift && previous && previous.id!==id && at-previous.at<920
        ? {x:previous.x,y:previous.y,color:previous.color} : null;
      const crowded=previous && at-previous.at<160;
      const power=lift ? .43 : (gesture.kind==='glide' ? .71 : gesture.kind==='rain' ? .78 : 1)
        * (crowded ? .77 : 1);
      const x=g.x+(gesture.x || 0)*g.rx*.19, y=g.y+(gesture.y || 0)*g.ry*.23;
      const v={id,x,y,lift,r:g.rx,ry:g.ry,at,color,echo:rain,from,power,reached:1<<id};
      if(this.waves.length>=16) this.waves.shift();
      this.last[id]=v;
      this.waves.push(v);
    }
    thread(c,v,age) {
      const a=v.from, dx=v.x-a.x, dy=v.y-a.y;
      const d=Math.hypot(dx,dy);
      if (d<1 || age>820) return;
      const curve=Math.min(v.r*1.1,d*.36);
      const cx=a.x+dx*.5+curve*dy/d,cy=a.y+dy*.5-curve*dx/d;
      const fade=(1-age/820)**1.4*v.power;
      const blend=c.createLinearGradient(a.x,a.y,v.x,v.y);
      blend.addColorStop(0,a.color);
      blend.addColorStop(.52,'#fffee8');
      blend.addColorStop(1,v.color);
      c.strokeStyle=blend;
      c.beginPath(); c.moveTo(a.x,a.y); c.quadraticCurveTo(cx,cy,v.x,v.y);
      c.lineWidth=5; c.globalAlpha=fade*.23; c.stroke();
      c.lineWidth=1.55; c.globalAlpha=fade; c.stroke();
      for(let n=0;n<3;n++) {
        const t=(n+age/440)%3/3, u=1-t;
        const x=a.x*u*u+2*cx*u*t+v.x*t*t;
        const y=a.y*u*u+2*cy*u*t+v.y*t*t;
        glint(c,x,y,n===2?6:3,'#fafff8');
      }
    }
    // The submerged part of the stone appears in broken slivers. The nearest
    // impact stirs the mirror, which settles sooner than the spreading wave.
    reflections(c,t,now) {
      this.stage.geometry.forEach(({x,y,rx,ry},id)=>{
        const lens=this.lenses[id];
        const v=this.last[id];
        const kick=v ? clamp(1-(now-v.at)/840) * v.power : 0;
        const phase=v ? (now-v.at)*.015 : 0;
        const drift=Math.sin(t*1.41+id)*1.1;
        const bottom=y+ry*1.01;
        for(let i=0;i<7;i++) {
          const z=i/7;
          const wiggle=Math.sin(i*2.7+t*1.65+id)*(.6+z);
          const spread=Math.sin(phase-i*1.65)*kick;
          const half=rx*(.4+z*.4+wiggle*.08);
          const dx=drift+wiggle+spread*6;
          const dy=ry*(.015+z*.41)+spread*1.35;
          c.globalAlpha=(1-z)**1.4*(.22+.22*kick);
          c.drawImage(lens,50,150-i*16,156,12,x-half+dx,bottom+dy,2*half,ry*.043);
          if(i===1 || i===4) {
            c.globalAlpha*=1.35;
            const a=x-half*.77+dx;
            line(c,a,bottom+dy,a+half*(.78+.12*wiggle),bottom+dy,'#f3ffff',.74);
          }
        }
      });
      c.globalAlpha=1;
    }
    // Contact shadow, refracted light on the bed, and short open arcs around
    // the meniscus. Their centre is the water plane, not the top of the key.
    rims(c,t,now) {
      const shine=this.bed.bodies;
      this.bed.shapes.forEach(({x,y,rx,ry},id)=>{
        const b=shine[id],v=this.last[id];
        const color=RainPiano.notes[id].color;
        const lift=b.sink*ry;
        const kick=v ? clamp(1-(now-v.at)/850)*v.power : 0;
        const warp=kick*Math.sin((now-(v?.at||0))*.014);
        const cy=y+ry*.154+lift*.42;
        const cx=x+b.roll*rx*.072;
        c.globalAlpha=1;
        glow(c,cx,cy+ry*.38,rx*1.46,'#011622d9',ry/rx*.82);
        c.save();
        c.translate(cx,cy);
        c.scale(rx,ry);
        const shade=c.createRadialGradient(.025,.18,.77,.025,.18,1.2);
        shade.addColorStop(0,'#000a1bea');
        shade.addColorStop(.40,'#001224c1');
        shade.addColorStop(1,'#00193300');
        c.fillStyle=shade;c.fillRect(-1.28,-1.2,2.56,2.65);
        c.restore();
        const dx=rx*(.12+.25*b.roll), depth=ry*(.96+.045*warp);
        glow(c,cx+dx,cy+depth,rx*1.03,color+'6c',.235);
        const arc=ry*(.13+.19*warp);
        for(let i=0;i<4;i++) {
          const drift=Math.sin(4.7*i+t*.88+id);
          const a=cx+dx+rx*.36*drift;
          const top=cy+depth+arc+ry*.056*i;
          c.globalAlpha=(.32-i*.061)*(.88+kick);
          oval(c,a,top,rx*(.22+.13*drift+.04*warp),.47+i*.13,i===0?'#ecfffc':color,-.016+.037*drift);
        }
      });
      c.globalAlpha=1;
    }
    wave(c,v,age) {
      const p=clamp(age/1220);
      const energy=(1-p)**2.35*v.power;
      // The back lip and foreground lip have distinct arcs of reflected light.
      const crest=.91+2.7*(1-Math.exp(-p*2.14));
      if(this.bed.renderer) return;
      this.bed.transmit(v,crest);
      const width=v.r*crest;
      const height=v.ry*crest*.91;
      const b=v.y+.18*v.ry;
      const lip=(scale,lo,hi,color,alpha,weight)=>{
        c.beginPath();
        c.ellipse(v.x,b,width*scale,height*scale,0,lo,hi);
        c.globalAlpha=energy*alpha;
        c.strokeStyle=color; c.lineWidth=weight; c.stroke();
      };
      if(p<.52 && !v.lift) {
        c.globalAlpha=energy*(1-p/.52);
        glow(c,v.x,b,width*1.45,v.color+'83',height/width);
      }
      if(v.lift) {
        lip(.94,.2,2.9,'#092035',.84,1.9);
        lip(.966,-.28,3.39,'#d6ffff',.94,1.16);
        lip(1.02,1.48,3.85,'#a6ffff',.53,.8);
        return;
      }
      lip(1,0,tau,v.color,.42,1.05);
      lip(1,.31+p,2.35-.36*p,'#f6ffff',.62,1.38);
      lip(.985,3.21+p,4.6+p,v.color,.66,1.15);
      lip(.945,.5,2.79,'#0f5264',.45,1.45);
      if(v.echo) {
        lip(.88,.89,3.75,'#fff9d2',.5,1.1);
        lip(.89,4.62,6.42,'#fff1b4',.52,1.1);
      }
    }
    light(now) {
      if (now-this.lastShow<7000) return;
      this.lastShow=now;
      this.floats=Array.from({length:this.w<650?12:21},(_,i)=>({
        at:now+i*122,x:.04+(i*.374)% .9,s:.41+(i*.511)% .83
      }));
      if (this.motion.matches) this.paint(now);
    }
    paint(now) {
      const {w,h,ctx:c,y,mx,radius:r}=this;
      const still=this.motion.matches;
      const t=still ? 1.52 : now/1000;
      const show=now-this.lastShow;
      const warmth=still ? 0 : clamp(show/650)*clamp((7200-show)/1800);
      c.clearRect(0,0,w,h);
      if(warmth>0) {
        c.globalAlpha=warmth*.77;
        glow(c,mx,this.my,r*3.4,'#ffc25268');
        glow(c,mx,y,r*4,'#ffcd5b5f',.37);
        c.globalAlpha=1;
      }
      for (const drop of this.rain) {
        const p=(t/drop.speed+drop.at)%1;
        const k=drop.size;
        if(p<.45) {
          const a=drop.y*(p/.45);
          const x=drop.x+(drop.y-a)*.115;
          line(c,x,a,x+1.1+k,a-7-k*11,'#c8ebf747',.55+k*.5);
        } else {
          const life=(p-.45)/.55, radius=(4+k*20)*(life**.64);
          c.strokeStyle='#b7efff'; c.lineWidth=.9; c.globalAlpha=(1-life)*.36;
          c.beginPath(); c.ellipse(drop.x,drop.y,radius,radius*.31,0,0,tau); c.stroke();
          if(life<.26) oval(c,drop.x,drop.y-life*10,1.1,1.5,'#c1f4ff');
          c.globalAlpha=1;
        }
      }
      for(let i=0;i<28;i++) {
        const z=(i*3.23)%1, x=mx+Math.sin(i*4.76+t*.54)*r*(.75+z*.85);
        const b=y+z*h*.47;
        c.globalAlpha=(1-z)*(.42+.37*Math.cos(t*2+i));
        oval(c,x,b,1+i%6,.28+z*.42,'#ffefbd',.037*Math.cos(i*4));
        if(i%5===0) glow(c,x,b,3+i%3,'#ffe6999a');
      }
      for(let i=0;i<17;i++) {
        const x=((i*.313)%1)*w+Math.sin(i*7+t*.46)*17;
        const b=y*.81+(i*.341%1)*(h*.62)+Math.cos(i+t*.78)*11;
        c.globalAlpha=(.48+.48*Math.sin(t*1.4+i*3.38));
        glow(c,x,b,6,'#ffda775e'); oval(c,x,b,.65+i%3*.4,.65+i%3*.4,'#ffeda5');
      }
      // Swimming paths extend behind the keys, changing depth as the fish turn.
      const s=Math.min(1.65,w/335,h/460);
      for(let i=0;i<2;i++) {
        const q=t*(i===0?.27:-.25)+i*2.8+.86;
        const a=w>h?w*.23:w*.34, b=(h-y)*.208;
        const x=w*.5+Math.cos(q)*a, z=y+(h-y)*.43+Math.sin(q*2)*b;
        const angle=Math.atan2(2*b*Math.cos(q*2),-a*Math.sin(q)) + i*Math.PI;
        c.globalAlpha=.57+.13*Math.sin(q*3)+warmth*.27;
        koi(c,x,z,s*(1-i*.12),angle,t*4+i,i===0);
      }
      c.globalAlpha=1;
      this.bed.step(now);
      if(this.bed.renderer) { this.rims(c,t,now); this.bed.water.paint(c,now,this.last); }
      else this.reflections(c,t,now);
      if(still) {
        // Hold a quiet tableau after the response, without ascending lights.
        for (const l of this.floats) lantern(c,l.x*w,y*(.44+.42*l.s),l.s*.78);
        return;
      }
      this.waves=this.waves.filter(v=>now-v.at<1220);
      for(const v of this.waves) {
        const age=Math.max(0,now-v.at);
        if(v.from) this.thread(c,v,age);
        this.wave(c,v,age);
      }
      for(const l of this.floats) {
        const p=(now-l.at)/5700;
        if(p<0 || p>1) continue;
        c.globalAlpha=clamp(p*7)*clamp((1-p)*5);
        const x=w*l.x+Math.sin(7*l.x+p*4)*w*.04;
        const z=y*(1.02-p*.84);
        lantern(c,x,z,l.s*Math.min(1,y/160),.096*Math.sin(t*1.94+11*l.x));
        const brightness=c.globalAlpha*(1-p*.75);
        const surface=y+3+(y-z)*.24;
        c.globalAlpha=brightness*.32;
        glow(c,x,surface,15,'#ffd574cc',1.16);
        for(let i=0;i<8;i++) {
          const sway=Math.sin(t*1.81+i*5.76+l.x*14);
          const tilt=Math.sin(i*4.2+x*.144);
          const b=surface+i*1.86+sway;
          c.globalAlpha=brightness*(1-i/8)*(.49+tilt*.27);
          oval(c,x+5*sway+3.5*tilt,b,(3.6+1.78*tilt)*l.s,.54+.24*sway,'#ffe4a1',sway*.084);
        }
      }
      c.globalAlpha=1;
      if(show>7600 && this.floats.length) this.floats.length=0;
    }
    destroy() {
      this.observer.disconnect();
      this.motion.removeEventListener('change',this.refresh);
    }
  }
  window.RainPiano.Pond=Pond;
})();
