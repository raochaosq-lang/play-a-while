// A pair of low, uncorrelated stereo rain fields: drops striking distant
// water, and nearer hollow impacts on a leaf. Both pass through the
// original volume, filter and mute graph. No microphone or extra context.
(() => {
  'use strict';
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
  const water={modes:[[1,1,.008,.25],[2,.28,.006,.12],[3,.074,.011,.075]]};
  const seed={modes:[[1,1,.023,.39],[.5,.58,.042,.43],[2,.17,.012,.17]]};
  const layer='lotus';
  function* rainField(ctx,near){
    const hz=18000,len=near?71041:91081;
    const buf=ctx.createBuffer(2,len,hz);
    for(let channel=0;channel<2;channel++){
      const a=buf.getChannelData(channel);
      let state=874519+channel*709+near*515;
      function random(){
        state=(Math.imul(state,1664525)+1013904223)>>>0;
        return state/4294967296;
      }
      let dark=0,light=0;
      for(let n=0;n<len;n++){
        const v=2*random()-1;
        light+=(v-light)*.67;dark+=(v-dark)*.117;
        a[n]=(light-dark)*(near?.068:.31);
        if((n&8191)===8191)yield;
      }
      // Each impact has a differently damped fundamental and wet knock.
      // Write the tail across the buffer edge to avoid a seam in the rain.
      for(let j=0;j<(near?188:1170);j++){
        if((j&31)===31)yield;
        const start=(random()*len)|0;
        const w=2*Math.PI*(near?250+random()*620:620+random()*2460)/hz;
        const speed=1.987*Math.cos(w),k=.987;
        let y=.1,prev=Math.sin(-w),wet=0;
        const gain=(near?.27:.108)*(.14+.86*random()**2);
        let fade=1;
        for(let t=0;t<408;t++){
          const next=speed*y-k*prev;prev=y;y=next;
          wet+=((random()*2-1)-wet)*.59;
          const f=clamp(t/13)*gain*fade;
          a[(t+start)%len]+=(.58*y+wet)*f;
          fade*=near?.994:.985;
        }
      }
    }
    return buf;
  }
  class Shower {
    constructor(audio){
      this.audio=audio;this.layers=[];this.cache=[];this.last=-1000;this.sent=0;
    }
    // Start on entering the scene, never on the first touch of a stone.
    // Split the samples across short tasks so that a finger already on
    // the water hears its attack and sees a ripple from the first frame.
    warm(){
      const a=this.audio;
      if(this.timer||this.cache.length===2||!a.volume||a.state==='muted'||!a.context)return;
      const run=()=>{
        this.timer=0;
        if(document.hidden||!a.volume||a.state==='muted')return;
        const until=performance.now()+2.5;
        do{
          if(!this.prep)this.prep=rainField(a.context,this.cache.length);
          const {value,done}=this.prep.next();
          if(done){
            this.cache.push(value);
            this.prep=null;
            if(this.cache.length===2)return;
          }
        }while(performance.now()<until);
        this.timer=setTimeout(run,5);
      };
      this.timer=setTimeout(run,0);
    }
    ensure(){
      const ctx=this.audio.context,i=this.layers.length;
      if(i>=2)return;
      if(!this.cache[i]){this.warm();return;}
      const src=ctx.createBufferSource(),shade=ctx.createBiquadFilter();
      const level=ctx.createGain(),pan=ctx.createStereoPanner?.();
      level.gain.value=0;
      shade.type='lowpass';shade.Q.value=.28;
      src.buffer=this.cache[i];src.loop=true;
      src.connect(shade).connect(level);
      if(pan)level.connect(pan).connect(this.audio.bus);
      else level.connect(this.audio.bus);
      src.onended=()=>{src.disconnect();shade.disconnect();level.disconnect();pan?.disconnect();};
      src.start(0,Math.random()*src.buffer.duration);
      this.layers.push({src,shade,level,pan});
    }
    mix(now,amount,near,x,wind){
      const a=this.audio;
      if(a.state!=='on'||!a.volume||document.hidden||amount<.013){
        if(this.layers.length)this.end();
        return;
      }
      if(now-this.sent<36)return;
      this.sent=now;this.ensure();
      const at=a.context.currentTime;
      for(let i=0;i<this.layers.length;i++){
        const {src,level,shade,pan}=this.layers[i];
        const intensity=i?(.36+near*.81):(.67+.29*near);
        level.gain.setTargetAtTime(intensity*amount*(.87+.2*Math.abs(wind)),at,.073);
        const cutoff=i?1250+near*1270:1310+near*2580;
        shade.frequency.setTargetAtTime(cutoff,at,.104);
        src.playbackRate.setTargetAtTime(.92+i*.05+wind*.056+amount*.086,at,.18);
        pan?.pan.setTargetAtTime(clamp(((x-.5)*1.38+wind*.1)*(i?.84:.46),-.68,.68),at,.103);
      }
    }
    note(now,id,level,x,lower=false){
      const a=this.audio;
      if(a.state!=='on'||!a.volume||document.hidden||now-this.last<96)return;
      this.last=now;
      a.play(id,0,{kind:'rain',echo:true,layer,part:lower?seed:water,
        level,pan:2*clamp(x)-1,x:0,y:0});
    }
    end(){
      for(const {src,level} of this.layers){
        const at=src.context.currentTime;
        level.gain.cancelScheduledValues(at);
        level.gain.setTargetAtTime(0,at,.023);
        src.stop(at+.115);
      }
      this.layers.length=0;
    }
    stop(){
      clearTimeout(this.timer);this.timer=0;
      this.end();this.audio.stopEcho(layer);
    }
  }
  RainPiano.Shower=Shower;
})();
