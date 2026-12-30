// Three original arrangements for NIGHT FLIGHT 70. Timing is in sixteenths.
// Integral bars per race keep the launch and the cadence locked to 70 seconds.
export const tracks=Object.freeze({
  classic:'锦江余像', sky:'双塔云海', lantern:'芙蓉灯影', undertow:'逆流电场'
})
export const divisions=Object.freeze({classic:40,sky:28,lantern:35,undertow:48})
const hz=n=>440*2**((n-69)/12)
const tau=2*Math.PI

// One hand-plucked virtual string. Partial decay, a displaced second course and
// pick-position notches are rendered once, then pitched by the Web Audio engine.
function silkString(c){
  const sr=c.sampleRate,len=Math.ceil(sr*1.8)
  const sample=c.createBuffer(1,len,sr),d=sample.getChannelData(0)
  for(let h=1;h<=12;h++){
    const frequency=hz(62)*h*Math.sqrt(1+.00018*h*h)
    if(frequency>=sr*.45)break
    const angle=tau*frequency/sr
    const decay=Math.exp(-(3.6+.81*h)/sr)
    const co=Math.cos(angle)*decay,si=Math.sin(angle)*decay
    let x=0,y=Math.sin(.218*Math.PI*h)/(h**.84)
    for(let i=0;i<len;i++){
      const v=x*co+y*si
      y=y*co-x*si;x=v;d[i]+=x
    }
  }
  let seed=173,level=0
  for(let i=0;i<len;i++){
    const t=i/sr
    seed=(seed*16807)%2147483647
    const pick=(seed/2147483647-.5)*.32*Math.max(0,1-77*t)
    d[i]=(d[i]+.11*Math.sin(tau*hz(62)*1.007*t)*Math.exp(-4.3*t)+pick)*Math.min(1,t*750,(len-i)/600)
    level=Math.max(level,Math.abs(d[i]))
  }
  for(let i=0;i<len;i++)d[i]/=level
  return sample
}

export function prepareInstruments(s){
  const wave=partials=>s.ctx.createPeriodicWave(new Float32Array(partials.length),new Float32Array(partials))
  s.voices={
    cloud:wave([0,1,.045,.15,.014,.08,.041,.028,.006,.012,.023]),
    glass:wave([0,1,.07,.22,0,.04,.17,.013,.004,.017]),
    reed:wave([0,1,.32,.17,.03,.061,.014,.018]),
    sonar:wave([0,1,.01,.31,.04,.2,.02,.14,.03,.11,0,.08,.01,.063,.01,.044]),
    edge:wave([0,1,-.46,.31,-.13,.21,-.075,.08,-.02,.04,-.03,.05,-.01,.03])
  }
}

// Sky — 96 BPM. Broad suspended chords, a rising horn phrase and glass harmonics.
const skyChords=[
  [35,54,57,62,66],[31,55,59,62,69],[38,54,57,62,64],[33,52,57,61,66],
  [35,54,59,62,69],[30,54,57,62,66],[31,55,59,64,69],[33,52,57,62,64]
]
const skyLine=[
  [[0,66,7],[7,69,3],[10,74,6]], [[0,78,9],[10,76,3],[13,71,3]],
  [[0,69,4],[4,74,8],[12,73,3]], [[0,69,8],[8,64,5],[14,66,2]],
  [[0,71,5],[5,74,3],[8,81,8]], [[0,78,7],[7,76,2],[10,74,6]],
  [[0,71,3],[3,74,3],[6,76,6],[12,79,3]], [[0,78,4],[4,74,3],[8,73,5],[14,69,2]]
]
function sky(s,index,t,race){
  const n=index%16,b=Math.floor(index/16)%8,c=skyChords[b],d=s.step,h=s.heat
  const high=Math.floor(index/128)%3===2||h>.78
  if(!n){
    const root=hz(c[0])
    s.sustain(t,root,3,.107,'sine',0,.17)
    for(let i=1;i<5;i++){
      const pan=i%2?.65:-.65
      s.sustain(t+i*.043,hz(c[i]),3.24,.049,s.voices.cloud,pan,.32+i*.06,-4+i)
      if(!s.economy&&i<4)s.sustain(t+.08,hz(c[i]-12),3.05,.031,'triangle',-pan,.41,4+i)
    }
    if(race&&b%2===0)s.burst(t,2.4,.067,7300,870,.44,s.scoreFilter,.7,.053)
  }
  for(const [at,pitch,units] of skyLine[b]){
    if(n!==at)continue
    const f=hz(pitch)
    s.sustain(t,f,units*d+.36,.085,s.voices.cloud,-.16,.078,2)
    s.tone(t+.009,f*2,.84,.041,s.voices.glass,s.pulse,.29,0,.005,s.delayFeed)
    if(race&&high&&!s.economy)s.sustain(t+.031,f*.5,units*d+.13,.05,s.voices.reed,.27,.085,-6)
  }
  if(n%4===2||(race&&h>.35&&n%2===1)){
    const k=[1,3,4,2,3,1,2,4][n>>1]
    const note=hz(c[k]+(high?24:12))
    s.tone(t,note,1.42,n%2?.028:.052,'sine',s.pulse,n%4===2?.56:-.56,0,.016,s.delayFeed)
  }
  if(!race)return
  if(n===0||n===8||n===11&&h>.32||n===14&&h>.74){
    s.tone(t,111,.69,.39,'sine',s.scoreFilter,0,38,.009)
    s.tone(t,181,.33,.074,'triangle',s.scoreFilter,.22,78,.008)
    s.burst(t,.26,.12,1740,227,0,s.scoreFilter)
    s.duck(t,.21,.68)
  }
  if(n===4||n===12){
    s.burst(t,.54,.134,2750,870,-.18,s.scoreFilter)
    s.tone(t,209,.36,.13,'triangle',s.scoreFilter,.29,94,.009,s.delayFeed)
  }
  if(h>.52&&(n===3||n===6||n===13||n===15)){
    s.tone(t,hz(c[0]+12),.38,.11,'triangle',s.pulse,0,0,.025)
    s.burst(t,.135,.066,8400,2600,.38,s.pulse)
  }
}

// Lantern market — D major pentatonic. A picked melody answers a reed, with
// grace notes, alternating tremolo strokes, a small gong, wood block and drum.
const pentatonic=[57,59,62,64,66,69,71,74,76,78,81]
const lanternLine=[
  [2,-1,4,5,-1,6,5,-1,7,-1,-1,6,5,-1,4,-1],
  [3,-1,2,-1,0,1,2,-1,4,-1,5,-1,3,-1,-1,-1],
  [5,-1,6,-1,7,-1,9,8,7,-1,6,-1,5,-1,3,4],
  [2,-1,-1,1,2,-1,4,-1,3,-1,-1,-1,2,-1,-1,-1],
  [7,-1,9,7,-1,8,6,-1,5,-1,7,-1,4,-1,3,-1],
  [4,-1,5,-1,6,-1,5,4,3,-1,-1,2,0,-1,1,-1],
  [2,-1,7,-1,6,5,4,-1,3,-1,4,-1,5,6,8,-1],
  [7,-1,5,-1,4,-1,2,3,2,-1,-1,-1,0,-1,1,-1]
]
const lanternBass=[38,33,35,38,31,33,35,38]
function lantern(s,index,t,race){
  const n=index%16,b=Math.floor(index/16)%8,h=s.heat
  const p=lanternLine[b][n],root=lanternBass[b]
  const stroke=t+(n%2?.013:0)
  if(!s.string)s.string=silkString(s.ctx)
  if(p!==-1){
    const note=pentatonic[p],accent=n%4===0
    const pan=(b%2?-.27:.27)+(n%2?-.08:.08)
    const grace=accent&&p>=2&&(n===0||n===8)
    if(grace)s.pick(stroke,pentatonic[p-1],.1,-pan,.044)
    s.pick(stroke+(grace?.031:0),note,accent?.205:.155,pan,.84)
    if(race&&h>.49&&accent&&!s.economy){
      s.pick(stroke+.071,note,.088,-pan,.21)
      if(h>.76)s.pick(stroke+.126,note,.074,pan,.23)
    }
    if(n===0||n===8){
      s.sustain(stroke+.062,hz(note-12),1.19,.058,s.voices.reed,-pan,.107)
    }
  }
  if(n===0||n===8){
    s.tone(t,hz(root),1.69,.159,'triangle',s.pulse,0,0,.012)
    s.pick(t+.04,root+12,.096,-.31,1.04)
  }
  if(!n&&b%4===0){
    for(const [f,a] of [[423,.047],[621,.029],[962,.016],[1304,.012]]){
      s.tone(t,f,1.97,a,'sine',s.pulse,.31,f*.966,.018,s.delayFeed)
    }
  }
  if(n===4||n===12||race&&(n===7||n===14)){
    const high=n===7||n===14,f=high?823:621
    s.tone(stroke,f,.156,high?.077:.095,'sine',s.scoreFilter,-.44,f*.82,.002,s.delayFeed)
    s.burst(stroke,.067,.132,1900,630,-.41,s.scoreFilter,1.5)
  }
  if(!race)return
  if(n===0||n===6||n===10||n===8&&h>.36||n===15&&h>.72){
    s.tone(t,158,.53,.364,'sine',s.scoreFilter,0,45,.004)
    s.burst(t,.13,.116,1730,224,.12,s.scoreFilter)
    s.duck(t,.12,.71)
  }
  if(n%4===2||h>.68&&n%2===1)s.burst(stroke,.095,.06,7600,2760,.53,s.pulse,1.3)
  if(n===12)s.burst(t,.32,.17,3700,1210,.13,s.scoreFilter)
}

// Undertow — 164 4/7 BPM. Alternating breakbeats, swept bass and clipped echoes.
const undertowRoots=[28,28,31,26,28,35,33,26]
const undertowLine=[
  [64,71,76,74,67],[64,67,71,69,62],[67,74,79,76,71],[62,69,74,71,66],
  [64,71,76,79,78],[71,78,83,81,74],[69,76,79,76,72],[66,69,74,71,67]
]
function undertow(s,index,t,race){
  const n=index%16,b=Math.floor(index/16)%8,h=s.heat
  const root=undertowRoots[b],d=s.step
  if(n===0||n===6||n===10||n===14&&b%2===1){
    const f=hz(root+(n===6?7:n===14?12:0))
    const duration=d*(n===14?1.91:n===0?5.6:3.84)
    s.sustain(t,f,duration+.05,.184,'sine',0,.008)
    s.reese(t,f*2,duration,.075+.031*h)
  }
  const pos=(b%2?[0,3,5,10,14]:[0,2,6,9,12]).indexOf(n)
  if(pos>=0){
    const f=hz(undertowLine[b][pos])
    s.tone(t,f,.30,.086,s.voices.sonar,s.pulse,pos%2?.32:-.32,0,.004,s.delayFeed)
    if(!s.economy)s.tone(t+.018,f*.5,.26,.065,s.voices.edge,s.pulse,.07,0,.004,null,-8)
  }
  if(n===0||race&&(n===10||n===7&&b%2===1||n===14&&h>.66)){
    s.tone(t,168,.31,race?.41:.21,'sine',s.scoreFilter,0,38,.004)
    s.burst(t,.063,.108,3600,660,0,s.scoreFilter)
    s.duck(t,.133,.39)
  }
  if(n===4||n===12){
    const hit=race?.24:.11
    s.tone(t,240,.245,hit,'triangle',s.scoreFilter,-.12,129,.004)
    s.burst(t,.24,hit,3940,1300,.11,s.scoreFilter)
    if(race)s.burst(t+.014,.141,.116,7020,2020,-.24,s.scoreFilter)
  }
  if(!race)return
  if(n%2===0||h>.58){
    const open=n===2||n===10
    s.burst(t,open?.174:.069,open?.084:.044,9800,open?3750:6000,n%4===2?-.37:.4,s.pulse,1.07)
  }
  if(h>.53&&n%2===1&&!s.economy){
    const pitch=undertowLine[b][(n>>1)%5]+12
    s.tone(t,hz(pitch),.125,.036,s.voices.glass,s.pulse,n%4===1?-.63:.63,0,.003,s.delayFeed)
  }
  if(h>.69&&(n===11||n===15))s.burst(t,.085,.095,2400,1130,.27,s.scoreFilter)
  if(b%4===3&&n===8)s.burst(t,d*8,.119,170,6100,-.28,s.pulse,1.2,d*6.45)
}
export const scores={sky,lantern,undertow}
