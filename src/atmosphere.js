// One world clock, sampled at the fixed physics rate. Rainfall, wing drag,
// the sky dome, city glass, wet streets and sound all use the same weights.
const phases=['dusk','clear','rain','mist']
export const minutesPerDay=4
export function atmosphere(start,seconds,out={}){
 const duration=minutesPerDay*60/phases.length
 const time=Math.max(0,seconds)/duration,index=(Math.max(0,phases.indexOf(start))+Math.floor(time))%phases.length
 const from=phases[index],to=phases[(index+1)%phases.length]
 // 32 s of fixed light leaves time for a photo. A smooth cubic fade has
 // zero velocity at either end, including the wrap from dawn to sunset.
 const linear=Math.max(0,(time%1*duration-32)/(duration-32))
 const blend=linear*linear*(3-2*linear)
 out.clear=out.mist=out.rain=out.dusk=0
 out[from]=1-blend;out[to]=blend
 out.from=from;out.to=to;out.blend=blend
 out.weather=blend<.5?from:to
 return out
}
export function startClock(f,enabled){
 f.clock=enabled&&f.free?{start:f.time,weather:f.weather}:null
 f.sky=f.clock?atmosphere(f.weather,0):null
}
export function stepClock(f){
 if(!f.clock)return
 atmosphere(f.clock.weather,f.time-f.clock.start,f.sky)
 f.weather=f.sky.weather
}
