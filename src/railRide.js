import {metroLine,getTrainZ} from './metro.js'
const {x,z,length,period,speed}=metroLine
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
// Use the same train phase as the scene, across pauses, after visiting the
// station, and while viewing a race. Rail position is never a scoring gate.
export function metroTime(f){
 return f.time+(f.metroOffset||0)
}
export function soundOfRail(p,yaw,clock,out){
 out.volume=0;out.run=0;out.pan=0;out.distance=Infinity
 if(Math.abs(p.x-x)>64||Math.abs(p.y-17)>54)return out
 for(let k=-3;k<=3;k++){
   const t=clock%period+k*period,at=getTrainZ(t)
   const dx=x-p.x,dz=at-p.z,r=dz-clamp(dz,-length*.5,length*.5)
   const distance=Math.hypot(dx,17.3-p.y,r)
   if(distance>out.distance)continue
   out.distance=distance
   out.volume=clamp((51-distance)/45,0,1)**2
   out.run=clamp((getTrainZ(t-.04)-getTrainZ(t+.04))/(speed*.08),0,1)
   out.pan=clamp((dx*Math.cos(yaw)-r*Math.sin(yaw))/Math.max(8,distance),-.91,.91)
 }
 return out
}
export function followTrain(f,dt){
 if(!f.free)return false
 const s=soundOfRail(f.p,f.yaw,metroTime(f),f.nearTrain??={})
 f.railZone=Math.abs(f.p.x-x)<15&&f.p.y>12&&f.p.y<32
 const alongside=f.railZone&&s.distance<12&&s.run>.23&&Math.abs(f.v.z+s.run*speed)<11&&f.v.z< -6
 if(alongside)f.railSeconds=Math.min(6,(f.railSeconds||0)+dt)
 return f.railSeconds>=6
}
