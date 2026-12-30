// The illuminated paper boat, the figures above the lake and their reflections
// share one plane at the existing water line. No additional image resources.
(() => {
  'use strict';
  const TAU=Math.PI*2, {sin,cos}=Math;
  const unit=x=>Math.max(0,Math.min(1,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const palettes=[
    ['#76f4eb','#94b5fe','#dbffff'],
    ['#ffb578','#fa91aa','#ffefbe'],
    ['#ffbb64','#5de7db','#ffedb1']
  ];
  function ramp(c,y,h,...stops) {
    const g=c.createLinearGradient(0,y,0,h);
    stops.forEach((p,i)=>g.addColorStop(i/(stops.length-1),p));
    return g;
  }
  function oval(c,x,y,w,h,fill,angle=0) {
    c.beginPath();c.ellipse(x,y,w,h,angle,0,TAU);c.fillStyle=fill;c.fill();
  }
  function halo(c,x,y,r,color,alpha=1,ratio=1) {
    c.save();c.globalAlpha*=alpha;c.translate(x,y);c.scale(1,ratio);
    const g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,color);g.addColorStop(.38,color+'63');g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore();
  }
  const paths=new Map();
  function form(c,d,color,line,width=.7) {
    let p=paths.get(d);
    if(!p){ p=new Path2D(d);paths.set(d,p); }
    if(color){ c.fillStyle=color;c.fill(p); }
    if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke(p);}
    return p;
  }
  function stroke(c,color,w) {c.strokeStyle=color;c.lineWidth=w;c.stroke();}
  function ray(c,x,y,u,v,color,width) {
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);stroke(c,color,width);
  }
  function spark(c,x,y,r,color) {
    halo(c,x,y,r*5,color,.45);
    oval(c,x,y,r*.78,r*2.75,color);
    oval(c,x,y,r*2.2,r*.54,color);oval(c,x,y,r*.83,r*.83,'#fffffc');
  }
  function hull(c,x,y,s,t) {
    c.save();c.translate(x,y);c.scale(s,s);
    halo(c,0,0,41,'#ffd27a',.48,.14);
    for(let i=0;i<6;i++) oval(c,sin(i+t)*5,i*2+1,25/(i+1),.55,i<3?'#ffdd9bc9':'#ffbb5f60');
    c.rotate(.047*sin(t));
    halo(c,0,-11,29,'#ff993b',.56);
    form(c,'M-29 -15L-5 -10L28 -15L14 -1L-14 0Z',ramp(c,-16,1,'#fff1c2','#ffbf5c','#b75028'),'#ffe6a6');
    form(c,'M-26 -14L14 -1L-14 0Z',ramp(c,-12,0,'#b6541a','#f7bc6a'));
    form(c,'M-12 -10L0 -31L13 -10L1 -5Z',ramp(c,-32,-6,'#fffef2','#ffe28b','#f89424'),'#ffe6ab');
    form(c,'M0 -31L-2 -6L-12 -10Z','#ffbf5799');
    form(c,'M-14 -10L1 -6L28 -15L15 -1L-13 0Z',ramp(c,-15,0,'#fffdd4','#fff0b5','#e79148'),'#ffe29f');
    form(c,'M1 -6L28 -15L15 -1Z','#ffca72');
    ray(c,1,-6,14,-1,'#fff9d1',.9);ray(c,0,-30,-2,-9,'#fff5ab',.7);
    spark(c,-1,-18,1.8,'#fff5bc');
    c.restore();
  }

  // Arched humpback. The pleats on the throat follow the jaw curve.
  // Tail, flukes and pectoral fins articulate independently of its pitch.
  let map;
  function velvet() {
    if(map)return map;
    map=document.createElement('canvas');map.width=440;map.height=158;
    const m=map.getContext('2d'),tex=m.createImageData(map.width,map.height);
    for(let y=0;y<158;y++)for(let x=0;x<440;x++){
      const p=4*(x+440*y);
      const angle=sin(x*.083+y*.14)+.74*cos(y*.097-x*.064);
      const plane=sin(angle*1.69+.1*x)+cos(y*.22+angle*3);
      const light=grain(p)+.22*plane+.22*angle;
      tex.data[p]=light<.55?0:189;tex.data[p+1]=light<.55?44:237;
      tex.data[p+2]=light<.55?59:255;tex.data[p+3]=Math.min(62,48*Math.abs(light-.55));
    }
    m.putImageData(tex,0,0);return map;
  }
  function whale(c,x,y,s,angle,t) {
    c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
    const flex=.14+sin(t)*.13;
    c.save();c.translate(-74,-1);c.rotate(flex);
    form(c,'M22 -11 Q-11 -10 -34 12 Q-39 18 -42 12 Q-63 -3 -78 5 Q-65 6 -61 16 Q-56 28 -39 22 Q-51 39 -39 57 Q-36 36 -19 31 Q-24 26 -32 19 Q-10 5 22 7Z',
      ramp(c,-8,50,'#4687a9','#0e3860','#217499','#95dce1'),'#a6ecf6',.78);
    form(c,'M-33 19 Q-50 19 -57 11 M-35 21 Q-29 26 -36 35 M-37 18 Q-16 0 8 1',null,'#acfaff78',.91);
    c.restore();
    c.save();c.translate(20,-17);c.rotate(.17*cos(t+.6));
    form(c,'M-8 0 Q-15 -13 -34 -22 Q-45 -25 -50 -33 Q-29 -35 6 -8 L15 3Z',
      ramp(c,-35,0,'#bcf5ec','#31748e','#0b344f'),'#7fbdd2');
    c.restore();
    const body=form(c,'M-90 -4 Q-74 -10 -60 -14 Q-59 -18 -64 -21 Q-56 -23 -48 -18 C-11 -39 38 -42 79 -27 Q104 -20 109 -8 Q106 5 85 17 C53 35 21 35 -12 21 Q-53 4 -85 7Z',
      ramp(c,-37,33,'#acfff6','#4d91be','#274f7e','#082a4a','#1e537c','#68afc1','#b1e0e9'));
    form(c,'M-90 -4 Q-74 -10 -60 -14 Q-59 -18 -64 -21 Q-56 -23 -48 -18 C-11 -39 38 -42 79 -27 Q104 -20 109 -8 Q106 5 85 17 C53 35 21 35 -12 21 Q-53 4 -85 7',null,'#cafbff',.82);
    c.save();c.clip(body);
    halo(c,51,-34,73,'#89ecff',.45,.43);
    c.drawImage(velvet(),-88,-38,199,72);
    for(let k=0;k<43;k++){
      const a=k*2.29,dx=69*cos(a),dy=sin(k*4.19)*17-8;
      oval(c,dx+5,dy,2.5+(k%5)*1.2,.51+k%3*.69,'#c4fffc12',-.08);
    }
    form(c,'M108 -9 Q83 4 58 7 Q8 14 -53 -1 Q-16 34 30 36 Q90 36 108 -9',
      ramp(c,2,33,'#2e6b85','#81c8d7','#cff3e9','#7bc1d5'));
    for(let j=0;j<8;j++){
      const k=j/7;c.beginPath();c.moveTo(108,-7);
      c.bezierCurveTo(88,9+15*k,49,13+42*k,-35,4+k*10);
      stroke(c,'#0b46618a',.92);
    }
    form(c,'M108 -9 Q85 3 61 6 Q45 8 33 5',null,'#002744',1.5);
    form(c,'M106 -8 Q78 7 56 6',null,'#dcfffcac',.56);
    for(let i=0;i<19;i++){
      const u=i/18;
      oval(c,-47+145*u,-14-18*sin(2.82*u)+6*cos(i*2.1),1.42,.68,'#c1fffdb0');
    }
    c.restore();
    halo(c,-77,1,14,'#1f5177',.94,.49);
    for(let i=0;i<13;i++) {
      const q=i/13;
      oval(c,52+52*q,-26+13*q+1.8*cos(6*i),1.3,.64,'#a1ddffb8',.21);
    }
    halo(c,46,1,7,'#44e9fc',.44);
    oval(c,46,1,3.6,2.56,'#062335',-.15);
    oval(c,46.6,.76,1.24,1.33,'#effffb');
    form(c,'M40 .9 Q45 -3 51 -.6',null,'#c4e9ee',.83);
    c.save();c.translate(17,8);c.rotate(.22*cos(t-.37));
    form(c,'M6 1 C-8 22 -33 39 -65 42 Q-54 36 -46 28 C-21 2 -11 -4 -4 -6',
      ramp(c,-7,43,'#1c5475','#13638c','#478eaf','#d6fffa'),'#8ed2dd');
    form(c,'M-52 38 Q-27 32 -4 10',null,'#effffe73',1.25);
    for(let i=0;i<12;i++) oval(c,-11-i*3,7+i*2.55,.95,.57,'#cefff9a1');
    c.restore();
    form(c,'M-44 -19 C-8 -41 51 -38 79 -26',null,'#d2fffd',1.35);
    c.restore();
  }

  // Feather shafts fan at the wrist. The tips lag the elbow on a downbeat.
  function wing(c,t,far) {
    c.save();
    c.rotate((far?-.18:.12)+.33*cos(t));
    c.scale(far?.81:1,(far?.65:1)*(.67+.38*sin(t)));
    c.translate(-3,-5);
    const g=ramp(c,-75,1,'#fff4e4','#ffe7c6','#dfc0ac','#805c69');
    for(let k=0;k<14;k++){
      const p=k/13,x=15-p*105,y=-55-24*sin(3.78*p+.05)+7*sin(t-1.4*p);
      c.beginPath();c.moveTo(8,3);
      c.bezierCurveTo(18-32*p,-18,x+11,-36,x,y);
      c.bezierCurveTo(x-13,y+8,-21,-4,-16,0);
      c.fillStyle=k<5 ? g : ramp(c,y,0,'#241d36','#774955','#f8dbb6');c.fill();
      stroke(c,k<6?'#fff7df9a':'#f6c59b8c',.53);
    }
    for(let k=0;k<12;k++){
      const p=k/11,x=11-62*p,y=-39-16*sin(p*4.5);
      c.beginPath();c.moveTo(12,8);c.quadraticCurveTo(24-56*p,-34,x,y);
      c.quadraticCurveTo(x-14,y+17,-15,8);
      c.fillStyle=ramp(c,y,5,'#fffceb','#f4dcbd','#a36f72');c.fill();
      stroke(c,'#fff2d8ab',.5);
    }
    c.restore();
  }
  function crane(c,x,y,s,t) {
    c.save();c.translate(x,y);c.scale(s,s);
    wing(c,t+.37,true);
    for(const k of [0,1]){
      ray(c,-19,4,-89,13+5*k,'#391e2c',2);
      ray(c,-25,3,-89,12.1+5*k,'#ffc488',.69);
      ray(c,-87,13+5*k,-96,14+6*k,'#392638',1.45);
    }
    form(c,'M-21 -6 Q-36 -10 -56 4 L-38 5 L-51 10 Q-32 13 -16 9Z','#392738','#f3be96');
    form(c,'M-35 2 Q-9 -19 23 -5 Q39 0 66 -18 L69 -12 Q40 12 13 12 Q-12 18 -35 2',
      ramp(c,-12,15,'#fffff6','#fff6dc','#ffdbb7','#af7780'),'#ffedce');
    form(c,'M17 6 Q35 5 65 -16 L68 -12 Q41 10 17 11Z','#2f2837');
    oval(c,68,-15,9.5,5.1,'#fff7de',-.25);
    oval(c,69,-18.8,5.6,2,'#e6422b',-.13);
    form(c,'M74 -17 L101 -20 L75 -13Z','#edac59','#fff39d',.51);
    oval(c,72,-16.2,1.46,1.33,'#251927');
    wing(c,t,false);
    c.restore();
  }

  // Two fish share a centre of curvature. Fine rays and scales move
  // with the body, rather than a second sprite following the head.
  function carp(c,x,y,heading,t,gold) {
    c.save();c.translate(x,y);c.rotate(heading);c.scale(1,.93);
    const bright=gold?'#ffe19d':'#befeff',mark=gold?'#ef5d1c':'#298a99',deep=gold?'#932f23':'#163659';
    const f=7*sin(t);
    c.save();c.translate(-32,0);c.rotate(.41*sin(t));
    form(c,'M0 -4 C-16 -13 -23 -36 -49 -28 Q-30 -24 -32 -11 Q-32 -3 -13 0 C-35 4 -25 19 -49 23 Q-35 31 -19 20 Q-3 10 0 4Z',
      ramp(c,-26,24,bright+'50',mark+'bf',bright+'a3'),bright,.52);
    for(let j=-4;j<=4;j++)if(j){
      c.beginPath();c.moveTo(-2,0);c.quadraticCurveTo(-27,3*j,-32,5*j);stroke(c,bright+'8f',.57);
    }
    c.restore();
    for(const k of [-1,1]){
      c.save();c.scale(1,k);
      c.beginPath();c.moveTo(25,10);c.quadraticCurveTo(17,24,-4,28+f*.4);
      c.quadraticCurveTo(3,17,8,10);
      c.fillStyle=bright+'b4';c.fill();stroke(c,bright,.72);
      for(let j=1;j<6;j++)ray(c,18,10,3+j*2,27-j*1.1,bright,.53);
      c.restore();
    }
    const body=form(c,'M49 0 C45 -22 12 -23 -9 -14 Q-32 -4 -42 -4 L-42 4 C-14 6 9 32 39 14 Q48 9 49 0Z',
      ramp(c,-18,19,deep,mark,bright,'#ffefcd',mark,deep),bright);
    c.save();c.clip(body);
    for(let i=0;i<9;i++){
      const l=(i*37%56)-21;
      oval(c,l,11*sin(i*2.24),5+i%3*2,7, i%2?mark+'b3':bright+'c0');
    }
    for(let a=0;a<12;a++)for(let b=-3;b<=3;b++){
      const xx=26-a*4.9,yy=b*5+(a%2)*2.5;
      c.beginPath();c.arc(xx,yy,3.25,1.96,4.3);
      stroke(c,'#ffffeaa3',.46);
    }
    c.restore();
    for(const k of [-1,1]) {
      oval(c,39,k*8,2.8,2.4,bright);oval(c,40,k*8,1.95,1.84,'#271e2a');
      oval(c,40.8,k*7.4,.72,.59,'#fff');
      c.beginPath();c.moveTo(46,3*k);c.quadraticCurveTo(53,9*k,55,3*k);stroke(c,bright,.7);
    }
    c.restore();
  }

  const grain=i=>((Math.sin(i*39.1587+67.38)*3545.27)%1+1)%1;
  function stars(c,t,v,song,color) {
    const [a,b,light]=color;
    for(let j=0;j<5;j++) {
      c.beginPath();
      const aim=song[j%song.length]?.id??4;
      for(let x=-193;x<=193;x+=5) {
        const y=-104+21*cos(.022*x+.7*j+t*.1)+.13*x*(v===1?1:-1)+aim*1.9;
        c.lineTo(x,y);
      }
      c.lineTo(193,-210);c.lineTo(-193,-210);
      c.fillStyle=ramp(c,-186,-66,b+'00',b+'07',a+'0c');c.fill();
    }
    for(let i=0;i<60;i++) {
      const x=grain(i)*360-180, y=-grain(i+100)*151-8;
      const k=.62+.38*cos(t*2+i*9);
      if(i%15===0)spark(c,x,y,.58+.4*k,light);
      else oval(c,x,y,.4+k*.62,.42+k*.43,light+'a8');
    }
  }
  function foam(c,t,color,rise) {
    c.save();
    c.globalAlpha*=rise;
    for(let j=0;j<2;j++) {
      c.save();c.translate(j?82:-93,-3);c.scale(j?-1:1,1);
      halo(c,-1,0,77,color,.6,.14);
      for(let k=0;k<26;k++){
        const f=grain(152+k),h=10+62*grain(k+27),p=(t*.61+f)%1;
        const x=-52+82*f;
        const s=k%6===0?1.6:.74;
        const y=-h*4*p*(1-p);
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(x*p*.5,-2*h*p,x*p,y);
        stroke(c,'#dfffff45',s*.54);
        oval(c,x*p,y,s*.8,s*1.14,'#fffeda');
      }
      c.restore();
    }
    c.restore();
  }
  function scene(c,v,t,p,song,accent) {
    const [a,b,light]=palettes[v],baby=song.map(n=>n.id).join('')==='0247';
    const swell=1-(1-p)**3;
    c.save();
    halo(c,0,-59,201,a,.36,.49);
    halo(c,v===1?-55:36,-91,114,b,.44);
    stars(c,t,v,song,[a,b,light]);
    // Each fountain rises with its pitch. Bright droplets travel through the
    // spray in the same order as the melody.
    for(const [i,n] of song.entries()) {
      const x=134*(2*i/Math.max(1,song.length-1)-1),h=24+7.1*n.id;
      c.save();c.translate(x,0);
      halo(c,0,-h*.35,h*.55,a,.19,1.6);
      for(let j=0;j<10;j++){
        const progress=(t*.63+grain(j+72)+n.t*.001)%1;
        const dx=(n.x*28+24*grain(7*i+j+66)-11)*progress;
        const dy=-4*progress*(1-progress)*h*(.62+.38*grain(j));
        c.beginPath();c.moveTo(dx,dy);c.lineTo(dx-.54,dy+2.9+3*grain(j));
        stroke(c,light+'64',.82);
        oval(c,dx,dy,.65,1.05,light+'b9');
      }
      halo(c,0,-2,29+accent*12,light,.55,.21);c.restore();
    }
    if(v===0) {
      foam(c,t,a,p);
      const x=-26+37*swell+6*sin(t*.6);
      const y=64-154*swell+4*sin(t*.9)+(baby?-6:0);
      whale(c,x,y,baby?1.01:1.13,-.302+.066*sin(t*.7),t*2.2);
      c.save();c.globalAlpha*=p;
      for(let j=0;j<62;j++){
        const a=grain(j+333),k=(a+t*.52)%1;
        const x=-119+74*a, yy=-29*grain(j+31)*(1-k*k);
        oval(c,x,yy,.46+k*.34,.52+1.4*k,light+'ba');
      }
      halo(c,-108,-2,73,'#b1f9ff',.8,.12);
      c.restore();
      if(baby)whale(c,62+10*sin(t),y+54+4*cos(t),.47,-.26+sin(t*.93)*.1,t*2.6+.9);
    } else if(v===1) {
      // Three planes of flight against the low sunlight.
      halo(c,-84,-63,58,'#ffb16d',.87);
      oval(c,-84,-63,24,24,ramp(c,-87,-39,'#fffbca','#ffd283','#ffa451'));
      for(let j=0;j<9;j++) {
        const x=-164+34*j,y=-82-32*sin(j*.61+t*.36);
        const u=3.2+2*grain(j);
        c.beginPath();c.moveTo(x-u,y);c.quadraticCurveTo(x-u/2,y-.8,x,y+2*cos(t*3-j));
        c.quadraticCurveTo(x+u/2,y-.8,x+u,y);stroke(c,'#ffeabdef',.94);
      }
      const dx=152*(swell-1)+sin(t*.54)*13;
      crane(c,-73+dx,-32+6*sin(t),.55,2.22*t-.35);
      crane(c,41+dx,-62+5*cos(t),1.03,2.22*t);
      for(let j=0;j<4;j++) {
        c.beginPath();c.moveTo(-180,-7-5*j);c.bezierCurveTo(-70,-12,62,-2,175,-32-8*j);
        stroke(c,'#ffdc974f',.82);
      }
    } else {
      c.translate(0,55-131*swell);
      const rot=.75*sin(t*.69)+.16;
      c.save();c.scale(1.4,.88);
      for(let i=0;i<7;i++){
        c.beginPath();c.arc(0,0,66+i*2,t*.48+i*.94,t*.48+i*.94+2.68);
        stroke(c,i%2 ? a+'65':b+'77',i%3 ? 1.1 : .57);
      }
      c.restore();
      halo(c,0,0,62,'#ffe5ae',.8);
      const jewel=c.createRadialGradient(-4,-6,1,0,0,21);
      jewel.addColorStop(0,'#fff7cf');jewel.addColorStop(.39,'#ffc879');
      jewel.addColorStop(.74,'#a9745d');jewel.addColorStop(.92,'#e5a258');
      jewel.addColorStop(1,'#ffffd9');
      oval(c,0,0,21,21,jewel);
      c.beginPath();c.arc(0,0,18,3.9,5.3);stroke(c,'#fffce7bc',1.8);
      c.beginPath();c.arc(0,0,16,1,2.36);stroke(c,'#ffd592ae',2);
      spark(c,-9,-12,2.2,'#fffbdd');
      for(let i=0;i<2;i++){
        const theta=rot+Math.PI*i;
        c.save();c.translate(72*cos(theta),36*sin(theta));
        c.scale(.92,.92);
        carp(c,0,0,theta+Math.PI*.52,t*3+i*2,i===0);c.restore();
      }
    }
    c.restore();
  }

  class Tide {
    constructor(pond,canvas,pearls) {
      this.pond=pond;this.canvas=canvas;this.pearls=pearls;
      this.stage=document.createElement('canvas');
      this.resize=true;this.flash=-1e4;this.last=-1e4;
    }
    boatIcon(canvas) {
      const c=canvas.getContext('2d');
      c.setTransform(2,0,0,2,0,0);hull(c,41,37,.93,0);
    }
    fit() {
      const {w,h,y}=this.pond;
      const ratio=Math.min(1.8,window.devicePixelRatio||1,1450/Math.max(w,h));
      this.w=w;this.h=h;this.y=y;this.scale=ratio;
      this.canvas.width=Math.round(w*ratio);this.canvas.height=Math.round(h*ratio);
      this.c=this.canvas.getContext('2d');this.c.setTransform(ratio,0,0,ratio,0,0);
      const pw=this.pw=this.pearls.clientWidth,ph=this.ph=this.pearls.clientHeight;
      this.pearls.width=Math.round(pw*ratio);this.pearls.height=Math.round(ph*ratio);
      this.score=this.pearls.getContext('2d');this.score.setTransform(ratio,0,0,ratio,0,0);
      this.size=Math.min(w/370,y/(h<440 ? 158 : 202));
      const k=Math.max(1,Math.min(this.size*ratio,2.1));
      this.stage.width=Math.round(396*k);this.stage.height=Math.round(207*k);
      this.s=this.stage.getContext('2d');
      this.s.setTransform(k,0,0,k,this.stage.width*.5,this.stage.height);
      this.resize=false;this.dirty=true;
    }
    hit(id,now,echo) {
      this.flash=now;this.activeKey=id;this.gold=echo;this.dirty=true;
    }
    scoreLine(notes,selected,q) {
      const c=this.score,{pw:w,ph:h}=this;
      c.clearRect(0,0,w,h);
      const count=notes.length||8;
      const step=Math.min(44,w/(count+1)),duration=notes.at(-1)?.t||0;
      const scale=(w-count*step)/(duration+680);
      const start=(w-(count-1)*step-duration*scale)*.5;
      const at=i=>[start+i*step+(notes[i]?.t||0)*scale,h*.5+(3.5-(notes[i]?.id??3.5))*Math.min(2.36,h*.04)];
      c.beginPath();
      for(let i=0;i<count;i++)c.lineTo(...at(i));
      stroke(c,notes.length?'#c7f2ed75':'#accad035',1);
      for(let i=0;i<count;i++){
        const [x,y]=at(i);
        if(!notes[i]){ oval(c,x,y,2.1,2.1,'#e4ede970');continue; }
        const pin=this.pearls.parentNode.children[i+1];
        const left=x.toFixed(1)+'px',size=step+'px';
        if(pin.style.left!==left)pin.style.left=left;
        if(pin.style.width!==size)pin.style.width=size;
        const current=i===selected || q?.cursor===i;
        const r=Math.min(14,h*.255)+(current?1.4:0),g=c.createRadialGradient(x-2,y+2,r*.3,x,y,r);
        if(current)halo(c,x,y,r*2.27,'#ffd371',.6);
        g.addColorStop(0,current?'#855023':'#154556');g.addColorStop(.68,current?'#b38440':'#27697c');
        g.addColorStop(1,current?'#ffe398':'#96dfe0');
        oval(c,x,y,r,r,g);
        c.beginPath();c.arc(x,y,r*.86,3.7,4.6);stroke(c,'#ffffe5cd',1.75);
        c.fillStyle='#fffde8';c.font='600 '+(r*1.1)+'px Georgia,serif';
        c.textAlign='center';c.textBaseline='middle';c.fillText(notes[i].id%7+1,x,y+1);
        if(notes[i].id===7)oval(c,x,y-r*.53,1.18,1.18,'#fff');
      }
    }
    draw(notes,pen,selected,q,now,peak) {
      if(this.resize || this.w!==this.pond.w || this.h!==this.pond.h)this.fit();
      const still=this.pond.motion.matches;
      if(!peak && !this.dirty && (still || now-this.last<(q?25:53)))return;
      const c=this.c,{w,h,y,size:s}=this;
      if(!c || !this.s || !this.score)return;
      this.last=now;this.dirty=false;
      const cursor=pen.length ? pen.at(-1).id : notes.at(-1)?.id;
      if(q?.seen && notes===this.recall) this.shown=q;
      if(this.recall!==notes || pen.length || this.count!==notes.length)this.shown=null;
      if(peak){this.shown=q;this.recall=notes;this.count=notes.length;}
      const focus=q||this.shown;
      const pulse=still?0:unit(1-(now-this.flash)/635);
      const t=still ? .68 : now*.001;
      c.clearRect(0,0,w,h);
      const color=focus ? palettes[focus.v][0] : '#89e8ed';
      if(focus) {
        const elapsed=q?now-q.at:focus.peak;
        const growth=still ? 1 : unit((elapsed-focus.peak+1200)/1200);
        const power=q ? .14+.86*unit(growth*2)-.33*unit((elapsed-focus.duration+780)/780) : .67;
        const r=this.s;r.clearRect(-200,-211,400,214);
        const phase=still ? .72 : (now-focus.at)*.001;
        scene(r,focus.v,phase,growth,notes,pulse);
        r.save();r.globalCompositeOperation='destination-in';
        const sides=r.createLinearGradient(-198,0,198,0);
        sides.addColorStop(0,'#fff0');sides.addColorStop(.08,'#fff');
        sides.addColorStop(.92,'#fff');sides.addColorStop(1,'#fff0');
        r.fillStyle=sides;r.fillRect(-200,-210,400,213);r.restore();
        c.save();
        halo(c,w*.5,y-26*s,w*.74,color,.19*power,.51);
        const dx=w*.5-198*s;
        c.globalAlpha=power;
        c.drawImage(this.stage,dx,y-207*s,396*s,207*s);
        // Broken specular reflection, sampled from this exact pose.
        const depth=Math.min(66*s,h*.076),image=this.stage;
        for(let j=0;j<19;j++){
          const a=j/19;
          const sy=1-(j+1)/19*.69;
          c.globalAlpha=power*.73*(1-a)**1.37;
          const drift=(4*sin(j*3.17+t*2)+3*sin(t*1.5+j*1.7))*s;
          c.drawImage(image,0,sy*image.height,image.width,image.height*.037,
            dx+drift,y+a*depth,396*s,depth/19+.4);
        }
        c.restore();
      }
      // A little pilot light and a line of reflections follow the score.
      const key=q?.cursor??notes.length-1;
      const tx=notes.length>1 ? .23+.54*key/(notes.length-1) : .25;
      const x=w*(.5+(tx-.5)*Math.min(1,480/w));
      if(!Number.isFinite(this.sailX) || still)this.sailX=x;
      this.sailX+=.14*(x-this.sailX);
      const by=y+Math.min(15,h*.016)+sin(t*2)*2;
      hull(c,this.sailX,by,Math.min(1,s*.81),t);
      if(cursor!=null) {
        const low=this.pond.stage.geometry;
        const hot=(this.activeKey!=null && (still||pulse))?this.activeKey:cursor;
        if(low[hot]){
          const g=low[hot],a=g.x,b=g.y-g.ry*.8;
          if(pulse) {
            const u=1-pulse;
            const mid=(by+b)*.5;
            c.save();c.globalAlpha=Math.min(.84,2.4*pulse);
            c.beginPath();c.moveTo(a,b);c.bezierCurveTo(a,mid,this.sailX,mid,this.sailX,by);
            stroke(c,this.gold?'#ffdf9c83':'#c0fff97a',1);
            const k=u*u*(3-2*u);
            spark(c,a+(this.sailX-a)*k,b+(by-b)*(.5*u*(3-3*u+2*u*u)),2,this.gold?'#ffde88':'#bdffec');
            c.restore();
          }
        }
      }
      // The played stones keep a small mark even after the last echo.
      const used=new Set(notes.map(n=>n.id));
      for(const id of used){
        const g=this.pond.stage.geometry[id];
        const hot=pen.length ? cursor===id : notes[q?.cursor]?.id===id;
        const radius=Math.min(g.ry,g.rx);
        const x=g.x,y=g.y+g.ry*.83;
        halo(c,x,y,radius*1.36,color,hot?.91:.48,.36);
        c.beginPath();c.ellipse(x,y,g.rx*.88,g.ry*.32,0,.3,2.84);
        stroke(c,hot?'#fffad8':color+'ad',hot?1.6:.84);
      }
      this.scoreLine(notes,selected,q);
    }
    // Snapshot only game artwork. WebGL is redrawn here in the same frame
    // because its default backing store is allowed to be discarded.
    picture(visual) {
      const {w,h}=this,p=this.pond,bed=p.bed;
      const out=document.createElement('canvas');
      const ratio=Math.min(1.8,1170/Math.max(w,h));
      out.width=Math.round(w*ratio);out.height=Math.round(h*ratio);
      const c=out.getContext('2d');if(!c)return;
      c.scale(ratio,ratio);
      for(const layer of [p.lake,p.overlay,this.canvas]) c.drawImage(layer,0,0,w,h);
      const origin=p.lake.getBoundingClientRect();
      function stamp(el) {
        const g=el.getBoundingClientRect();
        if(g.width && g.height)c.drawImage(el,g.x-origin.x,g.y-origin.y,g.width,g.height);
      }
      if(bed.renderer) {
        bed.renderer.draw(bed.bodies,bed.shapes,bed.water);
        stamp(bed.canvas);
      }
      for(let i=0;i<8;i++){
        const button=p.stage.buttons[i],g=bed.shapes[i];
        if(!bed.renderer){
          c.save();c.beginPath();c.ellipse(g.x,g.y,g.rx,g.ry,0,0,TAU);c.clip();
          const lens=button.querySelector('.lens');
          if(lens.width) c.drawImage(lens,g.x-g.rx,g.y-g.ry,g.rx*2,g.ry*2);
          c.restore();
        }
        const label=button.querySelector('.stone-number'),r=label.getBoundingClientRect();
        const x=r.left-origin.left+r.width*.5,y=r.top-origin.top+r.height*.5;
        const font=parseFloat(getComputedStyle(label).fontSize);
        c.font='550 '+font+'px Georgia,serif';c.textAlign='center';c.textBaseline='middle';
        c.fillStyle='#fff8e6'; c.shadowBlur=3;c.shadowColor='#021322';
        c.fillText(i%7+1,x,y+1);
        if(i===7) oval(c,x,y-.6*font,1.9,1.9,'#fff6da');
        c.shadowBlur=0;
        if(visual.flowers.has(i))stamp(button.querySelector('.blossom'));
      }
      stamp(this.pearls);
      return out;
    }
  }
  RainPiano.Tide=Tide;
})();
