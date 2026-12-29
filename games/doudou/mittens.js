// Projected knitted mittens. Knit the yarn and biscuit once, then hinge
// the fingertips over the palm. Both the room and the lap use this pair.
window.winterHands=function(){
  const {sin,cos,PI,pow}=Math;
  let seed=73;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function patch(w,h,k=2){
    const canvas=document.createElement('canvas');canvas.width=w*k;canvas.height=h*k;
    const ctx=canvas.getContext('2d');ctx.scale(k,k);ctx.lineJoin=ctx.lineCap='round';return ctx
  }
  function dot(c,x,y,rx,ry,col,a=0){
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,a,0,2*PI);c.fill()
  }
  function stops(g,cols){for(let i=0;i<cols.length;i++)g.addColorStop(i/(cols.length-1),cols[i]);return g}
  function line(c,p,w,col){c.lineWidth=w;c.strokeStyle=col;c.stroke(p)}
  function paw(c,x,y,size,col){
    c.save();c.translate(x,y);c.scale(size,size);
    for(const s of [-1,1]){
      dot(c,s*14,-3,4.1,5.8,col,s*.4);dot(c,s*5.1,-9,4.4,6,col,s*.12);
    }
    c.fillStyle=col;c.fill(new Path2D('M-11 5Q-5 -2 0 -2Q5 -2 11 5C17 12 10 17 4 15Q0 13 -4 15C-11 17 -17 12 -11 5Z'));c.restore()
  }
  function bake(){
    const c=patch(122,77,2.4),bone=new Path2D('M24 6C8 1 -1 19 10 32C-2 52 17 65 26 59C35 58 31 47 43 47L78 47C89 46 86 59 98 59C114 64 126 43 112 32C124 19 112 0 97 6C86 9 91 18 78 18L43 18C30 18 36 10 24 6Z');
    for(let i=8;i>=0;i--){
      c.save();c.translate(0,i);
      c.fillStyle=i?stops(c.createLinearGradient(0,0,122,0),['#98400f','#ed8b32','#a44a0d','#ba550f','#f49734','#813509']):stops(c.createLinearGradient(0,3,16,67),['#ffdf90','#ffc164','#ffb64d','#e68121']);
      c.fill(bone);
      if(!i){
        c.clip(bone);line(c,bone,6,'#bd500d47');line(c,bone,2.6,'#fff4bfaf');
        for(let j=0;j<1270;j++){
          const x=rand()*122,y=rand()*63,r=.12+pow(rand(),5)*1.13;
          dot(c,x,y,r,r*.84,rand()>.34?'#ba530e48':'#fff1bf8e')
        }
        for(const x of [21,101])for(const y of [19,45]){
          dot(c,x,y+1,2.05,2.3,'#ffe8a0');dot(c,x,y,1.95,2.13,'#af4b10')
        }
        paw(c,61,35,.8,'#ffdf95');paw(c,61,33.7,.8,'#ad470d');paw(c,61,34.6,.71,'#d77320')
      }
      c.restore()
    }
    return c.canvas
  }
  const cookie=bake();
  const biscuit=(c,x,y,scale,roll)=>{
    if(scale<=0)return;
    c.save();c.translate(x,y);c.rotate(roll);c.scale(scale,scale);
    dot(c,0,5,54,18,'#461d0759');c.drawImage(cookie,-61,-38.5,122,77);c.restore()
  };
  // Variable loop thickness, stray yarn and warm grazing light at the rim.
  function knit(){
    const c=patch(80,80);c.fillStyle='#888';c.fillRect(0,0,80,80);
    for(let i=-1;i<17;i++)for(let j=-1;j<11;j++)for(let s of [-1,1]){
      const x=i*5+s*1.12+rand()*.35,y=j*8;
      dot(c,x,y,1.35,4.5,'#493122ad',s*.27);
      dot(c,x-.23,y+.2,1.13,3.85,'#e7dace9b',s*.32);
      dot(c,x-.57,y-.4,.5,2.65,'#fff5ed68',s*.35)
    }
    for(let i=0;i<1800;i++)dot(c,rand()*80,rand()*80,.26,rand()*.98,rand()>.48?'#ffffff6a':'#3a241659',(rand()-.5)*2);
    return c.canvas
  }
  let pattern;
  function mitten(a){
    const green=a===-1;
    const shade=green?['#88b6ac','#4a918a','#2c706b','#1b5553','#103737']:['#ec9780','#d86953','#ad4233','#883526','#5e241f'];
    const cream=['#fff9ef','#ffefd0','#ebd0a6','#cda885','#a57151'];
    const dark=shade[4];
    function panel(path,y,r,base=shade,ornament){
      const c=patch(178,194);c.translate(89,97);const p=new Path2D(path);
      c.fillStyle=stops(c.createRadialGradient(green?13:-19,y-19,0,-2,y,r),base);
      c.fill(p);line(c,p,1.6,base[3]);c.save();c.clip(p);
      if(ornament)ornament(c);
      c.globalCompositeOperation='soft-light';c.globalAlpha=.84;
      c.fillStyle=c.createPattern(pattern,'repeat');c.scale(.5,.5);c.fillRect(-180,-196,360,392);
      c.restore();line(c,p,3,'#39180e22');line(c,p,.84,'#fff5d969');
      c.save();c.clip(p);c.translate(.3,1.1);c.setLineDash([1,3]);line(c,p,1.1,'#fff1ca9e');c.restore();
      return c.canvas
    }
    const palm=panel('M-39 55 Q-55 19 -50 -41 C-50 -76 -34 -94 0 -94 C35 -94 48 -68 48 -41 Q51 24 36 55 Q0 72 -39 55Z',-32,94,shade,c=>{
      for(let i=0;i<4;i++){
        const s=new Path2D('M-34 '+(i*10+2)+' Q-1 '+(i*10+16)+' 32 '+(i*10+2));
        c.setLineDash([1,4]);line(c,s,1.2,'#fff8d145')
      }
      paw(c,-3,-4,.87,'#fff1cd9f')
    });
    const fist=panel('M-49 -14 Q-50 -48 -32 -54 C-16 -64 15 -65 32 -55 Q52 -43 48 -6 Q48 26 37 30 Q1 43 -40 30 Q-53 23 -49 -14Z',-18,64,shade,c=>{
      paw(c,0,-17,1.17,dark);paw(c,0,-18.5,1.16,'#ffe6bb');
      c.setLineDash([2,3]);line(c,new Path2D('M-51 18Q-15 35 51 16'),1.9,'#ffdf9ec4')
    });
    const thumb=panel('M-10 15C-23 -3 -17 -49 -7 -56 C8 -68 22 -55 21 -37 Q20 7 8 15 Q-2 18 -10 15Z',-32,45,shade,c=>{
      line(c,new Path2D('M-16 -42Q-12 -60 3 -58'),1.5,'#fff7d770')
    });
    const band=panel('M-46 -22 Q-2 -6 45 -22 Q55 -24 51 10 Q45 23 -1 24 Q-47 25 -50 9 Q-54 -24 -46 -22Z',-4,65,cream,c=>{
      for(let i=-12;i<=12;i++){
        let x=i*4.47;
        line(c,new Path2D('M'+x+' -24l-1 49'),1.94,'#50270d47')
      }
      line(c,new Path2D('M-56 2 Q0 26 56 2'),3,shade[2]);line(c,new Path2D('M-56 -4 Q0 20 56 -4'),1.3,shade[2])
    });
    // Ribbed olive/brick wool softens into wider folds as the wrist
    // turns towards the viewer. Cache the yarn instead of redrawing it.
    const yarn=patch(162,400,1.4);
    yarn.translate(81,0);
    yarn.clip(new Path2D('M-42 0Q-42 22 -49 42Q-55 50 -50 65Q-61 86 -56 102L-84 400H84L58 127Q61 105 54 70Q59 55 49 40Q45 15 42 0Z'));
    yarn.fillStyle=stops(yarn.createLinearGradient(-53,0,57,0),[shade[4],shade[2],shade[1],shade[2],shade[3],shade[4]]);
    yarn.fillRect(-81,0,162,400);
    for(let i=-12;i<=12;i++){
      const x=i*6;
      const path=new Path2D('M'+x+' 0 q10 71 '+x*.22+' 132 l'+x*.46+' 268');
      line(yarn,path,2.8,'#270e0d3e');yarn.translate(1.4,0);line(yarn,path,1.2,'#ffe6ca35');yarn.translate(-1.4,0)
    }
    yarn.save();yarn.globalCompositeOperation='soft-light';yarn.fillStyle=yarn.createPattern(pattern,'repeat');yarn.scale(.5,.56);yarn.fillRect(-170,0,341,746);yarn.restore();
    for(const [y,x,r] of [[52,41,-.24],[80,-42,.21],[136,53,-.23]]){
      yarn.save();yarn.translate(x,y);yarn.rotate(r);yarn.scale(1,.22);
      const fold=stops(yarn.createRadialGradient(0,0,1,0,0,79),['#230f0c93','#31170c45','#ffa76400']);
      dot(yarn,0,0,80,80,fold);yarn.restore()
    }
    yarn.fillStyle=stops(yarn.createLinearGradient(0,7,0,51),['#190b09b0','#34170660','#12070000']);yarn.fillRect(-60,0,120,53);
    return {palm,fist,thumb,band,shade,yarn:yarn.canvas}
  }
  let pieces;
  function draw(c,x,y,s,a,closed,bend,tilt,id,contact){
    if(!pieces){pattern=knit();pieces=[mitten(-1),mitten(1)]}
    const {palm,fist,thumb,band,yarn}=pieces[id];
    const part=image=>c.drawImage(image,-89,-97,178,194);
    c.save();c.translate(x,y);c.rotate(tilt);c.scale(-a*s,s);
    c.save();c.translate(0,61);c.rotate(-.067);
    c.drawImage(yarn,-81,0,162,400);c.restore();
    c.scale(1+.051*contact,1-.1*contact);
    c.save();c.translate(0,13*closed);c.scale(1,1-.24*closed);part(palm);c.restore();
    bend();
    if(closed>.005){
      c.save();c.translate(0,-41+42*closed);c.scale(1,.16+.84*closed);
      c.globalAlpha=Math.min(1,closed*5);
      dot(c,0,29,46,15,'#1e0c0a68');part(fist);c.restore()
    }
    c.save();c.translate(0,65);part(band);c.restore();
    c.save();c.translate(38-2*closed,21+5*closed);c.rotate(.38-1.64*closed);
    dot(c,-5,-17,19,36,'#1c130d46');part(thumb);c.restore();
    if(contact>.01){
      const g=c.createRadialGradient(3,-52,2,3,-52,43);
      g.addColorStop(0,'#301806a6');g.addColorStop(1,'#30180600');c.globalAlpha=contact;
      dot(c,3,-52,43,38,g)
    }
    c.restore()
  }
  // Draw only the part of the biscuit outside the lips. Keep it full
  // size during the catch; two jaw closures pull it in, end first.
  function nibble(c,x,y,s,side,u){
    const first=.61*Math.min(1,u/.38),last=.39*Math.min(1,Math.max(0,(u-.55)/.45));
    const move=first+last;
    c.save();c.translate(x,y);c.scale(side*s,s);c.rotate(.17+.11*Math.sin(2*Math.PI*u));
    c.beginPath();c.rect(-4,-54,126,108);c.clip();
    biscuit(c,54-118*move,0,1,0);
    const shade=c.createLinearGradient(-4,0,16,0);
    shade.addColorStop(0,'#46170770');shade.addColorStop(1,'#46170700');
    c.fillStyle=shade;c.fillRect(-3,-10,18,21);
    c.restore()
  }
  function crumbs(c,x,y,s,side,remaining){
    if(remaining<=0)return;
    c.save();c.translate(x,y);c.scale(side*s,s);c.globalAlpha*=remaining;
    // Three oat flakes stay attached to the muzzle until the lick.
    for(const [a,b,r] of [[3,-1.7,3.45],[-2,1.2,2.4],[7,2.9,1.65]]){
      dot(c,a+.5,b+1.3,r*1.1,r*.89,'#542907bd',-.4);
      dot(c,a,b,r,r*.79,'#d17b28',-.4);
      dot(c,a-.1,b-.86,r*.8,r*.57,'#ffd083',-.5);
      dot(c,a+.72,b-.44,r*.23,r*.27,'#a25418')
    }
    c.restore()
  }
  return {draw,biscuit,cookie,nibble,crumbs}
}
