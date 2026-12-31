import {tracks,divisions,prepareInstruments,scores} from './score.js'
import {CampusSound} from './campusSound.js'
export {tracks}

// "Jinjiang / After Image" — original 40-bar score, 137 1/7 BPM.
const limit=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
// Calibrated on isolated music stems, before engine and stereo ambience.
const balance={classic:1,sky:.78,lantern:.97,undertow:.67}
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
    this.track='classic';this.step=70/(16*divisions.classic)
    this.retired=[];this.lastEvent=Object.create(null)
    this.cost=.016;this.economy=false;this.running=false
  }

  setTrack(id){
    const next=Object.hasOwn(tracks,id)?id:'classic'
    if(next===this.track)return
    this.track=next
    this.step=70/(16*divisions[next])
    if(this.ctx&&this.running)this.startScore()
  }
  // Separate the transport from the rendering clock. Crossfade the outgoing bus,
  // then disconnect its feedback taps, never its active voices in mid-attack.
  startScore(){
    const t=this.ctx.currentTime
    if(this.musicRoute){
      smooth(this.musicRoute.bus.gain,0,t,.049)
      this.musicRoute.until=t+.48
      this.retired.push(this.musicRoute)
    }
    const bus=pipe(this.gain(0),this.score)
    const taps=[]
    this.musicRoute={bus,taps}
    this.scoreFilter=pipe(this.filter('lowpass',2450,.5),bus)
    this.pulse=pipe(this.gain(1),this.scoreFilter)
    const tail=this.track==='sky'?.41:this.track==='lantern'?.26:.32
    this.delayFeed=this.echo(this.scoreFilter,3*this.step,this.track==='sky'?.26:.20,tail,taps)
    smooth(bus.gain,balance[this.track],t,.041)
    this.index=0;this.next=t+.014
  }

  unlock(){
    const Context=globalThis.AudioContext||globalThis.webkitAudioContext
    if(!Context||this.unsupported||!this.master||globalThis.document?.hidden)return
    if(!this.ctx){
      try{
        this.initialize(new Context({latencyHint:'interactive'}))
      }catch{
        // Audio support is optional. Unsupported WebViews still receive input.
        this.unsupported=true
        this.ctx?.close?.().catch(()=>{})
        this.ctx=null
        return
      }
    }
    if(this.ctx.state==='suspended'||this.ctx.state==='interrupted')this.ctx.resume().catch(()=>{})
  }
  initialize(c){
    this.ctx=c
    this.output=this.gain(0);this.score=this.gain(this.music)
    this.sfx=this.gain(.82);this.engine=this.gain(0);this.city=this.gain(.25)
    const mix=this.gain(.92)
    const limiter=c.createDynamicsCompressor()
    limiter.threshold.value=-12;limiter.knee.value=10;limiter.ratio.value=5.5
    limiter.attack.value=.002;limiter.release.value=.17
    // A transparent linear region plus a soft ceiling for simultaneous hits.
    const guard=c.createWaveShaper(),curve=new Float32Array(2049)
    for(let i=0;i<curve.length;i++){
      const x=i/1024-1
      curve[i]=Math.abs(x)<=.68?x:Math.sign(x)*(.68+.17*Math.tanh((Math.abs(x)-.68)/.17))
    }
    guard.curve=curve
    pipe(mix,limiter,guard,this.output,c.destination)
    this.sfx.connect(mix);this.engine.connect(mix);this.city.connect(mix)
    this.score.connect(mix)
    this.sfxFeed=this.echo(this.sfx,.105,.115,.16)
    this.noise=c.createBuffer(1,Math.round(c.sampleRate*3.175),c.sampleRate)
    const data=this.noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    prepareInstruments(this)
    this.running=true
    this.startScore()
    this.sites=new CampusSound(this)
    this.buildAir()
    this.buildRoom(mix)
    this.setVolume(this.master,this.music)
    if(typeof document!=='undefined'){
      document.addEventListener('visibilitychange',()=>{
        if(document.hidden){
          c.suspend().catch(()=>{})
        }else if(this.master>0){
          c.resume().catch(()=>{});this.next=c.currentTime+.035
        }
      })
    }
  }
  setVolume(master,music){
    const previous=this.master
    this.master=limit(master);this.music=limit(music)
    if(!this.ctx){
      if(!previous&&this.master&&(globalThis.navigator?.userActivation?.isActive??true))this.unlock()
      return
    }
    const c=this.ctx,t=c.currentTime
    smooth(this.output.gain,this.master,t,.019)
    smooth(this.score.gain,this.music,t,.057)
    clearTimeout(this.muteTimer)
    if(!this.master){
      this.muteTimer=setTimeout(()=>{
        if(!this.master&&this.ctx===c)c.suspend().catch(()=>{})
      },220)
    }else if(!previous){
      this.unlock();this.next=t+.025
    }
  }
  gain(v){const n=this.ctx.createGain();n.gain.value=v;return n}
  filter(type,f,q){
    const n=this.ctx.createBiquadFilter();n.type=type
    n.frequency.value=Math.min(this.ctx.sampleRate*.47,f);n.Q.value=q;return n
  }
  pan(x){
    const n=this.ctx.createStereoPanner();n.pan.value=limit(x,-1,1);return n
  }
  echo(bus,time,amount,feedback,taps=[]){
    const feed=this.gain(amount)
    for(const sign of [-1,1]){
      const delay=this.ctx.createDelay(1)
      delay.delayTime.value=time*(sign<0?1:1.49)
      pipe(feed,delay,this.filter('lowpass',3500,.45),this.pan(sign*.71),bus)
      pipe(delay,this.gain(feedback),delay)
      taps.push(delay)
    }
    return feed
  }
  // Bridge soffit, opposite wall and a pair of longer, damped reflections.
  // The return contains the local vehicle and effects only, never the music.
  buildRoom(mix){
    this.room=this.gain(0)
    this.engine.connect(this.room)
    pipe(this.sfx,this.gain(.69),this.room)
    const diffuse=this.filter('highpass',92,.44)
    this.room.connect(diffuse)
    for(const [ms,pan,amount,feedback] of [
      [19,-.62,.53,0],[31,.6,.48,0],[63,-.78,.34,.32],[89,.83,.31,.28]
    ]){
      const line=this.ctx.createDelay(.12)
      line.delayTime.value=ms*.001
      const shade=this.filter('lowpass',ms<40?2820:1660,.55)
      pipe(diffuse,line,shade,this.pan(pan),this.gain(amount),mix)
      if(feedback)pipe(shade,this.gain(feedback),line)
    }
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
      pipe(o,this.filter('lowpass',1560,.3),this.gain(.06),p,this.engine);o.start();
      this.bells.push(o)
    }
    const layer=(type,f,q,pan,bus,amount,rate=1)=>{
      const n=c.createBufferSource(),g=this.gain(amount),p=this.pan(pan),filter=this.filter(type,f,q);
      n.buffer=this.noise;n.loop=true;n.playbackRate.value=rate;
      pipe(n,filter,g,p,bus);n.start(0,Math.random()*2.5);return {n,g,p,filter}
    };
    this.rush=layer('bandpass',1280,.68,0,this.engine,0,1.09);
    this.river=layer('bandpass',1970,.41,-.1,this.city,0,.72);
    this.wind=layer('lowpass',520,.57,0,this.engine,.085,.96);
    this.air=layer('bandpass',1400,.88,0,this.engine,.06);
    this.dd=layer('bandpass',400,.72,0,this.city,.22,.75);
    this.rain=layer('highpass',2200,.45,0,this.city,0,.89);
    this.rail=layer('bandpass',515,1.38,0,this.city,0,.63);
    this.hiss=layer('lowpass',134,.76,.36,this.city,.27,.84);
  }
  // One-shot voices terminate on the audio clock, including when the render loop stalls.
  tone(time,note,duration,amplitude,type='sine',bus=this.pulse,pan=0,end=0,attack=.006,send=null,detune=0){
    const c=this.ctx,o=c.createOscillator(),g=this.gain(.00001);
    if(typeof type==='string')o.type=type;else o.setPeriodicWave(type);o.frequency.setValueAtTime(note,time);o.detune.value=detune;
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

  sustain(t,frequency,duration,amplitude,wave,pan=0,attack=.04,drift=0){
    const c=this.ctx,o=c.createOscillator(),g=this.gain(.00001)
    if(typeof wave==='string')o.type=wave
    else o.setPeriodicWave(wave)
    o.frequency.value=frequency
    if(drift){
      o.detune.setValueAtTime(drift,t);o.detune.linearRampToValueAtTime(-drift*.45,t+duration)
    }
    const hold=Math.max(attack+.008,duration*.64)
    g.gain.setValueAtTime(.00001,t)
    g.gain.linearRampToValueAtTime(amplitude,t+attack)
    g.gain.linearRampToValueAtTime(amplitude*.73,t+hold)
    g.gain.exponentialRampToValueAtTime(.00001,t+duration)
    if(pan)pipe(o,g,this.pan(pan),this.pulse)
    else pipe(o,g,this.pulse)
    o.start(t);o.stop(t+duration+.013)
  }
  pick(t,pitch,amplitude,pan,length){
    const n=this.ctx.createBufferSource(),out=this.pan(pan),g=this.gain(.00001)
    n.buffer=this.string
    const rate=2**((pitch-62)/12)
    n.playbackRate.setValueAtTime(rate*1.014,t)
    n.playbackRate.exponentialRampToValueAtTime(rate,t+.024)
    const end=t+Math.min(length,1.76/rate)
    g.gain.setValueAtTime(.00001,t)
    g.gain.linearRampToValueAtTime(amplitude,t+.002)
    g.gain.setValueAtTime(amplitude,end-Math.min(.055,length*.65))
    g.gain.linearRampToValueAtTime(.00001,end)
    pipe(n,g,out,this.pulse);out.connect(this.delayFeed)
    n.start(t);n.stop(end+.02)
  }
  reese(t,frequency,duration,amplitude){
    const f=this.filter('lowpass',410,2.05)
    f.frequency.setValueAtTime(311,t)
    f.frequency.exponentialRampToValueAtTime(885+this.heat*1580,t+duration*.32)
    f.frequency.exponentialRampToValueAtTime(233,t+duration)
    f.connect(this.pulse)
    for(const cents of [-13,13]){
      const o=this.ctx.createOscillator(),g=this.gain(.00001)
      o.setPeriodicWave(this.voices.edge);o.frequency.value=frequency;o.detune.value=cents
      g.gain.setValueAtTime(.00001,t)
      g.gain.linearRampToValueAtTime(amplitude,t+.016)
      g.gain.linearRampToValueAtTime(amplitude*.74,t+duration*.74)
      g.gain.exponentialRampToValueAtTime(.00001,t+duration)
      if(this.economy)pipe(o,g,f)
      else pipe(o,g,this.pan(cents*.026),f)
      o.start(t);o.stop(t+duration+.017)
    }
  }
  duck(t,duration,depth){
    const a=this.pulse.gain
    a.cancelScheduledValues(t)
    a.setValueAtTime(1,t)
    a.linearRampToValueAtTime(depth,t+.011)
    a.linearRampToValueAtTime(1,t+duration)
  }
  beat(i,t){
    if(this.track!=='classic'){
      scores[this.track](this,i,t,this.mode==='play'||this.mode==='replay')
      return
    }
    const n=i%16,bar=Math.floor(i/16)%8,c=harmony[bar],heat=this.heat;
    const racing=this.mode==='play'||this.mode==='replay';
    const sprint=racing&&this.state.left<=10;
    const bass=hz(c[0]);
    // Overlapping detuned pads form the river motif. Long tails continue into the next bar.
    if(n===0){
      for(let j=1;j<c.length;j++){
        const v=hz(c[j]),pan=j%2===0?.52:-.52;
        this.tone(t,v,3.3,.045,'triangle',this.pulse,pan,0,.39,this.delayFeed,-6);
        if(!this.economy)this.tone(t,v*.5,2.9,.024,'sawtooth',this.pulse,-pan,0,.49,null,7);
      }
      if(!racing)this.tone(t,bass,2.1,.115,'sine',this.pulse,0,0,.18);
    }
    if(racing) {
      if(n%4===0||(sprint&&n===14)){
        this.tone(t,148,.35,.39,'sine',this.scoreFilter,0,35,.003);
        this.burst(t,.065,.155,5600,730,0,this.scoreFilter);
        this.duck(t,.18,.45)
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

  update(dt,state,camera){
    const c=this.ctx
    if(!c||!this.running||c.state!=='running'||!this.master)return
    const {throttle=0,boost=false,speed=0,combo=0,left=Infinity,mode='menu',
      weather='clear',rain=+(weather==='rain'),pan=0,height=8,proximity=0,tunnel=0,paused=false}=state
    const t=c.currentTime,replay=mode==='replay',hold=replay&&paused
    const play=mode==='play'||replay&&!hold,quiet=mode==='pause'||mode==='photo'||hold
    const start=mode==='play'&&this.mode==='count'
    const changed=mode!==this.mode||hold!==this.held
    if(start){
      this.startScore();this.heat=.22
    }
    if(hold!==this.held){
      this.held=hold;this.next=t+.018
      smooth(this.musicRoute.bus.gain,hold?0:balance[this.track],t,.034)
    }
    this.mode=mode;this.state=state
    for(let i=this.retired.length-1;i>=0;i--){
      const route=this.retired[i]
      if(route.until<=t){
        for(const delay of route.taps)delay.disconnect()
        route.bus.disconnect();this.retired.splice(i,1)
      }
    }
    const v=limit(speed/59),tilt=limit(pan,-1,1),power=limit(throttle)
    const close=limit(proximity),under=limit(tunnel),alt=limit(height/110)
    const target=play?limit(.15+v*.32+combo*.038+(boost?.21:0)+(left<=10?.45:0)):0
    this.heat+=(target-this.heat)*(1-Math.exp(-dt*3))
    this.cost+=.045*(limit(dt,0,.12)-this.cost)
    this.economy=this.cost>(this.economy?.032:.042)
    if(this.next<t-.035)this.next=t+.006
    if(!hold){
      while(this.next<t+(this.economy?.17:.11)){
        if(this.music>.0001)this.beat(this.index,this.next)
        this.index++;this.next+=this.step
      }
    }
    // Keep filter updates independent of display refresh rate.
    if(!changed&&t-this.lastTick<(this.economy?1/23:1/43))return
    this.lastTick=t
    const inside=this.sites.update(state.campus,camera,play)
    const cutoff=quiet?750:mode==='count'?1180:play?3550+this.heat*9400:3650
    smooth(this.scoreFilter.frequency,Math.min(c.sampleRate*.46,cutoff),t,.115)
    const level=play?(replay?.57:.82):mode==='count'?.38:mode==='hangar'&&boost?.34:0
    smooth(this.engine.gain,level,t,quiet?.027:.057)
    smooth(this.room.gain,play?.048+.29*under+.098*close:0,t,.056)
    smooth(this.city.gain,hold?0:quiet?.12:play?.67-.35*alt:.75,t,quiet?.05:.28)
    const train=state.rail
    if(train){
      const exhaust=train.steam?.69+.26*Math.sin(21*t)+.12*Math.sin(42*t):1
      smooth(this.rail.g.gain,train.volume*(.07+.3*train.run)*exhaust,t,train.steam?.025:.105)
      // A soft multi-chime steam whistle as the engine comes into earshot.
      if(train.steam&&play&&train.volume>.18&&!this.heardWhistle&&t>=(this.nextWhistle||0)){
        this.heardWhistle=true;this.nextWhistle=t+9
        for(const [hz,gain] of [[313,.056],[386,.045],[466,.028],[632,.012]]){
          this.tone(t+.003,hz,1.5,gain,'triangle',this.city,train.pan,hz*.965,.16,this.sfxFeed)
          this.tone(t+1.1,hz*.99,.56,gain*.54,'triangle',this.city,train.pan,hz*.98,.085,this.sfxFeed)
        }
      }
      if(!train.steam||train.volume<.045)this.heardWhistle=false
      smooth(this.rail.p.pan,train.pan,t,.08)
      smooth(this.rail.filter.frequency,236+train.run*612,t,.13)
    }
    smooth(this.rain.g.gain,rain*.043*(1-.65*under)*(1-.58*inside),t,.31)
    smooth(this.dd.p.pan,Math.sin(t*.42)*.7,t,.12)
    smooth(this.dd.filter.frequency,306+106*Math.sin(t*.45)+alt*190,t,.4)
    smooth(this.dd.g.gain,.16+.063*Math.sin(t*.38),t,.2)
    const skim=limit(1-Math.max(0,height)/8)*v
    smooth(this.river.g.gain,play?skim*.136:0,t,.085)
    smooth(this.river.filter.frequency,1130+v*1190,t,.097)
    smooth(this.river.p.pan,tilt*.3+.34*Math.sin(t*2.1),t,.12)
    if(!level&&!changed)return
    const rpm=64+power*155+v*34+(boost?42:0)
    for(let i=0;i<4;i++){
      const x=i%2===0?-1:1
      smooth(this.bells[i].frequency,rpm*(1+(i-1.5)*.014+x*.069*tilt+.005*Math.sin(i+t*11)),t,.041)
    }
    smooth(this.wind.g.gain,(.032+v*.48+(boost?.095:0)+.095*under)*(1-.36*inside),t,.11)
    smooth(this.wind.filter.frequency,190+v*515+alt*190,t,.083)
    smooth(this.air.g.gain,.016+v*.067+(boost?.053:0)+alt*.018,t,.078)
    smooth(this.air.filter.frequency,880+v*2280-under*555,t,.1)
    smooth(this.air.p.pan,tilt*.48,t,.055)
    smooth(this.wind.p.pan,tilt*.29,t,.08)
    smooth(this.rush.g.gain,v*(close*.19+under*.105),t,.038)
    smooth(this.rush.filter.frequency,640+v*1320+close*810-under*553,t,.045)
    smooth(this.rush.p.pan,tilt*.62,t,.038)
    if(play&&v>.38&&close>.69&&(this.lastNear||0)<=.69)this.event('near',tilt*.68)
    this.lastNear=close
  }
  event(name,pan=0){
    if(!this.ctx||!this.running||this.master<.001||globalThis.document?.hidden)return;
    const t=this.ctx.currentTime+.003,p=limit(pan,-1,1);
    const category=['low','skim','near'].includes(name)?'pass':name
    const interval=category==='pass'?.247:category==='rewind'?.235:category==='miss'?.13:.035
    if(t-(this.lastEvent[category]??-1)<interval)return
    this.lastEvent[category]=t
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
      case 'bridge':
        gust(.65,.43,630,119);voice(.03,45,.71,.23,'sine',p,46)
        this.burst(t+.048,.42,.23,1920,870,-.58)
        this.burst(t+.109,.59,.164,1500,324,.61)
        break
      case 'low':case 'skim':case 'near':{
        const near=name!=='low',side=Math.abs(p)>.18?p:(Math.sin(t*6)>0?.65:-.65)
        this.burst(t,.32,near?.25:.18,near?2320:1240,352,side,this.sfx,.84,.054)
        if(near)this.burst(t+.083,.28,.149,1090,249,-side,this.sfx,1.27)
        break
      }
      case 'medal':
        chord([62,69,74,78,81],.083,.97,.143)
        voice(.38,86,1.27,.075,'sine',.37);break
      case 'discover':
        chord([69,76,81,83,88],.073,1.15,.137)
        this.burst(t,.77,.08,670,4410,-.32,this.sfx,1,.24);break
      case 'rewind':
        voice(0,79,.33,.092,'sine',.42,228,false)
        voice(.063,74,.36,.072,'triangle',-.42,144,false)
        this.burst(t,.32,.124,2170,326,-.22,this.sfx,1.16,.057);break
      case 'split':voice(0,76,.19,.091);voice(.073,81,.29,.085,'sine',-p);break
      case 'champion':
        chord([50,57,62,66,69,74,78,81,86],.117,1.63,.145)
        voice(1.1,81,1.25,.097,'triangle',-.3);voice(1.21,90,1.54,.078,'sine',.36)
        this.burst(t+.77,1.2,.071,552,6110,.26,this.sfx,.84,.25);break
      case 'record':
        chord([50,57,62,66,69,74,81,86],.071,1.41,.153)
        this.burst(t+.19,.97,.103,780,5350,.21,this.sfx,.62,.235);break
      case 'miss': case 'reset': voice(0,57,.22,.117,'triangle',p,91,false);break;
    }
  }
}
