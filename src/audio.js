// "Jinjiang / After Image" — original 40-bar score, 137 1/7 BPM.
// The transport runs on the audio clock. Each bar occupies exactly 1.75 seconds.
const step=1.75/16;
const limit=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const hz=n=>440*Math.pow(2,(n-69)/12);
const harmony=[
  [38,53,57,60,64], [34,53,57,60,62], [29,53,57,60,65], [36,55,58,62,64],
  [38,53,57,60,65], [34,53,57,62,65], [31,55,58,62,69], [33,52,55,60,62]
];
const melody=[62,65,69,72,74,77,81,84];
const hook=[
  [0,3,4,2,1,2,4,3], [1,2,3,1,0,2,5,4], [1,3,4,5,2,1,3,4], [3,2,0,1,3,4,2,1],
  [0,4,5,6,4,3,2,0], [1,2,3,4,1,2,4,5], [2,3,4,2,1,0,4,5], [4,3,2,3,1,2,0,2]
];
function pipe(...nodes){
  for(let i=1;i<nodes.length;i++)nodes[i-1].connect(nodes[i]);
  return nodes[0]
}
function smooth(param,value,time,tc=.05){param.setTargetAtTime(value,time,tc)}

export class Sound {
  constructor(){
    this.master=.72;this.music=.56;this.mode='menu';this.state={};
    this.index=0;this.next=0;this.heat=0;this.lastTick=-1;this.lastClick=-1;
  }

  unlock(){
    const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!Context)return;
    if(!this.ctx){
      const c=this.ctx=new Context({latencyHint:'interactive'});
      this.output=this.gain(0);this.score=this.gain(this.music);
      this.sfx=this.gain(.87);this.engine=this.gain(0);this.city=this.gain(.25);
      const limiter=c.createDynamicsCompressor();
      limiter.threshold.value=-11;limiter.knee.value=11;limiter.ratio.value=5;
      limiter.attack.value=.003;limiter.release.value=.18;
      pipe(this.output,limiter,c.destination);
      this.sfx.connect(this.output);this.engine.connect(this.output);this.city.connect(this.output);
      this.score.connect(this.output);
      this.scoreFilter=pipe(this.filter('lowpass',2000,.5),this.score);
      this.pulse=pipe(this.gain(1),this.scoreFilter);
      this.delayFeed=this.echo(this.scoreFilter,3*step,.22,.32);
      this.sfxFeed=this.echo(this.sfx,.105,.135,.16);
      this.noise=c.createBuffer(1,Math.round(c.sampleRate*3.175),c.sampleRate);
      const data=this.noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      this.buildAir();
      this.next=c.currentTime+.018;
      this.setVolume(this.master,this.music);
      if(typeof document!=='undefined'){
        document.addEventListener('visibilitychange',()=>{
          if(document.hidden){c.suspend().catch(()=>{})}
          else {c.resume().catch(()=>{});this.next=c.currentTime+.035}
        })
      }
    }
    if(this.ctx.state==='suspended'||this.ctx.state==='interrupted')this.ctx.resume().catch(()=>{})
  }
  setVolume(master,music){
    this.master=limit(master);this.music=limit(music);
    if(!this.ctx)return;
    const t=this.ctx.currentTime;
    smooth(this.output.gain,this.master,t,.026);
    smooth(this.score.gain,this.music,t,.08)
  }
  gain(v){const n=this.ctx.createGain();n.gain.value=v;return n}
  filter(type,f,q){
    const n=this.ctx.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;return n
  }
  pan(x){
    const n=this.ctx.createStereoPanner();n.pan.value=limit(x,-1,1);return n
  }
  echo(bus,time,amount,feedback){
    const feed=this.gain(amount);
    for(const sign of [-1,1]){
      const delay=this.ctx.createDelay(1);
      delay.delayTime.value=time*(sign<0?1:1.49);
      pipe(feed,delay,this.filter('lowpass',3500,.45),this.pan(sign*.71),bus);
      pipe(delay,this.gain(feedback),delay);
    }
    return feed
  }
  // Two propeller pairs occupy different places in the stereo field. Small independent
  // RPM variations make a changing beat frequency instead of a single sustained whine.
  buildAir(){
    const c=this.ctx;
    this.bells=[];
    const wave=c.createPeriodicWave(new Float32Array(9),new Float32Array([0,.82,.18,.52,.11,.075,.28,.028,.05]));
    for(let i=0;i<4;i++){
      const o=c.createOscillator(),p=this.pan(i%2?.57:-.57);
      o.setPeriodicWave(wave);o.frequency.value=85;
      pipe(o,this.filter('lowpass',1560,.3),this.gain(.069),p,this.engine);o.start();
      this.bells.push(o)
    }
    const layer=(type,f,q,pan,bus,amount,rate=1)=>{
      const n=c.createBufferSource(),g=this.gain(amount),p=this.pan(pan),filter=this.filter(type,f,q);
      n.buffer=this.noise;n.loop=true;n.playbackRate.value=rate;
      pipe(n,filter,g,p,bus);n.start(0,Math.random()*2.5);return {n,g,p,filter}
    };
    this.wind=layer('lowpass',520,.57,0,this.engine,.085,.96);
    this.air=layer('bandpass',1400,.88,0,this.engine,.06);
    this.dd=layer('bandpass',400,.72,0,this.city,.22,.75);
    this.rain=layer('highpass',2200,.45,0,this.city,0,.89);
    this.hiss=layer('lowpass',134,.76,.36,this.city,.27,.84);
  }
  // One-shot voices terminate on the audio clock, including when the render loop stalls.
  tone(time,note,duration,amplitude,type='sine',bus=this.pulse,pan=0,end=0,attack=.006,send=null,detune=0){
    const c=this.ctx,o=c.createOscillator(),g=this.gain(.00001);
    o.type=type;o.frequency.setValueAtTime(note,time);o.detune.value=detune;
    if(end)o.frequency.exponentialRampToValueAtTime(end,time+duration*.87);
    g.gain.setValueAtTime(.00001,time);
    g.gain.linearRampToValueAtTime(amplitude,time+attack);
    g.gain.exponentialRampToValueAtTime(.00001,time+duration);
    let out=g;
    if(pan){out=this.pan(pan);g.connect(out)}
    o.connect(g);out.connect(bus);
    if(send)out.connect(send);
    o.start(time);o.stop(time+duration+.015)
  }
  burst(time,duration,amplitude,from,to,pan,bus=this.sfx,q=.58,attack=.003){
    const n=this.ctx.createBufferSource(),g=this.gain(.00001),f=this.filter('bandpass',from,q);
    n.buffer=this.noise;
    f.frequency.setValueAtTime(from,time);f.frequency.exponentialRampToValueAtTime(to,time+duration);
    g.gain.setValueAtTime(.00001,time);g.gain.linearRampToValueAtTime(amplitude,time+attack);g.gain.exponentialRampToValueAtTime(.00001,time+duration);
    pipe(n,f,g,this.pan(pan),bus);n.start(time,Math.random());n.stop(time+duration+.015);
  }
  beat(i,t){
    const n=i%16,bar=Math.floor(i/16)%8,c=harmony[bar],heat=this.heat;
    const racing=this.mode==='play'||this.mode==='replay';
    const sprint=racing&&this.state.left<=10;
    const bass=hz(c[0]);
    // Overlapping detuned pads form the river motif. Long tails continue into the next bar.
    if(n===0){
      for(let j=1;j<c.length;j++){
        const v=hz(c[j]),pan=j%2===0?.52:-.52;
        this.tone(t,v,3.3,.045,'triangle',this.pulse,pan,0,.39,this.delayFeed,-6);
        this.tone(t,v*.5,2.9,.024,'sawtooth',this.pulse,-pan,0,.49,null,7);
      }
      if(!racing)this.tone(t,bass,2.1,.115,'sine',this.pulse,0,0,.18);
    }
    if(racing) {
      if(n%4===0||(sprint&&n===14)){
        this.tone(t,148,.35,.39,'sine',this.scoreFilter,0,35,.003);
        this.burst(t,.065,.155,5600,730,0,this.scoreFilter);
        const a=this.pulse.gain;
        a.cancelScheduledValues(t);a.setValueAtTime(.45,t);
        a.linearRampToValueAtTime(1,t+.18)
      }
      if(n===4||n===12){
        this.burst(t,.225,.245,2500,1230,-.09,this.scoreFilter);
        this.burst(t+.017,.15,.14,1900,1140,.17,this.scoreFilter);
        this.tone(t,246,.12,.116,'triangle',this.scoreFilter,0,143);
      }
      if(n%4===2||(heat>.54&&n%2===1)){
        this.burst(t,n%4===2?.145:.053,(n%4===2?.076:.041)*(.75+heat),9500,5300,n%4===1?-.45:.38,this.pulse,1.3)
      }
      if([0,3,6,8,11,14].includes(n)){
        const f=bass*(n===11||n===6?2:1);
        this.tone(t,f,.39,.218,'triangle',this.pulse,0,0,.009);
        this.tone(t,f*2,.185,.055,'sawtooth',this.pulse,.09,0,.005,null,-7);
      }
    }
    if(n%4===0||(racing&&n%2===0&&heat>.33)){
      const pitch=hz(melody[hook[bar][n>>1]]);
      const amt=n%4===0?.084:.049;
      this.tone(t,pitch,.84,amt,'sine',this.pulse,-.23,0,.008,this.delayFeed);
      this.tone(t,pitch*2,.235,amt*.51,'triangle',this.pulse,.37,0,.005,this.delayFeed,5);
    }
    if(racing&&heat>.55&&n%2===1){
      const lead=hz(c[1+((n+bar)%4)]+12);
      this.tone(t,lead,.195,.065*heat,'sawtooth',this.pulse,n%4===1?.52:-.52,0,.008,this.delayFeed,-5)
    }
    if(sprint&&n===0)this.burst(t,1.68,.086,440,5400,.1,this.pulse,1.3,1.27);
  }

  update(dt,state){
    const c=this.ctx;
    if(!c||c.state!=='running')return;
    const {throttle=0,boost=false,speed=0,combo=0,left=Infinity,mode='menu',weather='clear',pan=0}=state;
    const t=c.currentTime,play=mode==='play'||mode==='replay',quiet=mode==='pause'||mode==='photo';
    if(mode==='play'&&this.mode==='count'){
      this.index=0;this.next=t+.006;this.heat=.22;
    }
    this.mode=mode;this.state=state;
    const v=limit(speed/59),tilt=limit(pan,-1,1),power=limit(throttle);
    const target=play?limit(.15+v*.32+combo*.038+(boost?.21:0)+(left<=10?.45:0)):0;
    this.heat+=(target-this.heat)*(1-Math.exp(-dt*3));
    if(this.next<t-.06)this.next=t+.005;
    while(this.next<t+.096){
      if(this.music>.0001&&this.master>.0001)this.beat(this.index,this.next);
      this.index++;this.next+=step
    }
    // Keep automation bounded to 45 Hz regardless of display refresh rate.
    if(t-this.lastTick<1/45)return;
    this.lastTick=t;
    smooth(this.scoreFilter.frequency,quiet?500:mode==='count'?1190:play?3650+this.heat*9900:2900,t,.13);
    smooth(this.engine.gain,play?(mode==='replay'?.57:.9):mode==='count'?.43:mode==='hangar'&&boost?.36:0,t,.063);
    smooth(this.city.gain,quiet?.1:play?.64:.78,t,.45);
    smooth(this.rain.g.gain,weather==='rain'?.041:0,t,.5);
    smooth(this.dd.p.pan,Math.sin(t*.42)*.7,t,.12);
    smooth(this.dd.filter.frequency,306+106*Math.sin(t*.45),t,.4);
    smooth(this.dd.g.gain,.16+.063*Math.sin(t*.38),t,.2);
    const rpm=64+power*155+v*34+(boost?42:0);
    for(let i=0;i<4;i++){
      const x=i%2===0?-1:1;
      smooth(this.bells[i].frequency,rpm*(1+(i-1.5)*.014+x*.069*tilt+.005*Math.sin(i+t*11)),t,.041)
    }
    smooth(this.wind.g.gain,.032+v*.55+(boost?.12:0),t,.13);
    smooth(this.wind.filter.frequency,190+v*535,t,.1);
    smooth(this.air.g.gain,.016+v*.074+(boost?.064:0),t,.078);
    smooth(this.air.filter.frequency,880+v*2280,t,.1);
    smooth(this.air.p.pan,tilt*.48,t,.055);
    smooth(this.wind.p.pan,tilt*.29,t,.08)
  }

  event(name,pan=0){
    if(!this.ctx||this.master<.001)return;
    const t=this.ctx.currentTime+.003,p=limit(pan,-1,1);
    const voice=(at,n,d,a,w='sine',place=p,end=0,trail=true)=>
      this.tone(t+at,hz(n),d,a,w,this.sfx,place,end,.004,trail?this.sfxFeed:null);
    const chord=(notes,gap,d,v)=>notes.forEach((n,i)=>voice(i*gap,n,d,v*(1-i*.09),i%2?'triangle':'sine',p+i*.085));
    const gust=(duration,vol,from,to,place=p)=>this.burst(t,duration,vol,from,to,place);
    switch(name){
      case 'click':
        if(t-this.lastClick<.036)break;
        this.lastClick=t;voice(0,80,.071,.082,'triangle',0,460,false);gust(.051,.04,4100,1700);break;
      case 'tick': voice(0,74,.19,.22);voice(0,50,.23,.18);break;
      case 'go': chord([62,69,74,81],.042,.68,.245);gust(.57,.15,720,4600);break;
      case 'gate':case 'ring':case 'perfect':{
        const n=melody[Math.min(6,(this.state.combo||0)%7)];
        voice(0,n,.48,.196,'triangle',p);
        voice(.052,n+12,.32,.136);
        if(name==='perfect'){voice(.09,n+19,.43,.113);voice(.146,n+24,.66,.068)}
        gust(.32,.295,1470,225);break;
      }
      case 'secret': chord([69,74,77,81,84,86],.061,.82,.18);gust(.66,.24,2900,490);break;
      case 'crash':
        gust(.46,.87,3200,93);voice(0,48,.43,.54,'triangle',p,26,false);
        for(let j=0;j<5;j++)this.burst(t+.041*j,.13,.29/(1+j*.3),5300-j*700,450,p*(1-j*.36));
        break;
      case 'boost':case 'goFast':
        voice(0,40,.58,.29,'triangle',p,364,false);gust(.7,.51,385,5200);break;
      case 'roll':case 'flip':case 'trick':
        [62,69,74,77].forEach((n,i)=>voice(i*.052,n,.46,.146,'triangle',-.6+i*.4));break;
      case 'finish': chord([50,57,62,65,69,74,77,81],.076,1.52,.22);break;
      case 'warning': chord([74,74,81],.146,.32,.218);voice(0,38,.8,.24,'triangle');break;
      case 'bridge': gust(.57,.49,630,119);voice(.03,45,.62,.22,'sine',p,46);break;
      case 'low': case 'skim': case 'near': gust(.28,.26,1740,302);break;
      case 'miss': case 'reset': voice(0,57,.22,.117,'triangle',p,91,false);break;
    }
  }
}
