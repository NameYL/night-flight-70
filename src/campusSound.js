// Short, deterministic sound beds for places you can fly into. All samples
// are synthesized locally. Reuse the buffers, retire the sources when far away.
const clamp=x=>Math.max(0,Math.min(1,x))
const tau=2*Math.PI
const hz=24000
const table={
 xipu:[
   ['wok',182.62,2.65,-11.5,24,.21,0],
   ['bowl',171.38,2.48,-11.5,21,.245,2.32],
   ['bowl',182.1,2.2,-33.8,16,.194,.31],
   ['bowl',167.28,2.2,-25.8,15,.155,5.73]
 ],
 emei:[
   ['grove',-33,8,-136,65,.118,1.04],
   ['grove',-109,36,-356,71,.125,4.29],
   ['grove',-77,37,-410,58,.107,9.42]
 ],
 east:[
   ['water',10,.92,-108,44,.175,1.56],
   ['water',-10,.92,-108,44,.175,4.43]
 ],
 tangshan:[['grove',-23,6,-249,56,.103,7.22]]
}

export function soundBed(kind){
 let seed={wok:693,bowl:2263,water:771,grove:12354}[kind]
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const size={wok:6.51,bowl:9.27,water:7.34,grove:13.58}[kind]
 if(!size)throw Error('Unknown campus sound')
 const out=new Float32Array(Math.round(size*hz))
 // A ceramic tap has short, non-harmonic modes. The final partial
 // decays faster and the second strike transfers less energy.
 const tap=(start,hz0,volume,life)=>{
   const offset=Math.floor(start*hz)
   for(const [mult,amp,fall] of [[1,.76,1],[1.72,.45,.78],[2.62,.28,.54],[3.84,.093,.38]]){
     const step=tau*hz0*mult/hz,loss=Math.exp(-7/(life*hz*fall))
     let wave=amp*volume
     for(let j=0;j<life*hz&&offset+j<out.length;j++){
       out[offset+j]+=Math.sin(j*step)*wave
       wave*=loss
     }
   }
 }
 if(kind==='bowl'){
   for(let t=.22;t<size-.43;t+=.45+rand()*1.44){
     const f=831+rand()*923,v=.34+rand()*.24
     tap(t,f,v,.11+rand()*.23)
     if(rand()>.19)tap(t+.038+rand()*.09,f*(1.01+rand()*.12),v*.45,.092+rand()*.12)
     if(rand()>.63)tap(t+.176,f*.541,v*.42,.108)
   }
 }else if(kind==='grove'){
   // Alternating rising and falling bird calls, with rests between phrases.
   for(const t of [.53,3.14,7.87,10.66]){
     const base=1135+rand()*1170
     for(let i=0,n=2+Math.floor(rand()*3);i<n;i++){
       const length=Math.floor(hz*(.063+rand()*.103)),at=Math.round((t+i*.199)*hz)
       const f0=base*(1.17-.083*i),direction=i%2?-.21:.18
       let phase=0
       for(let j=0;j<length;j++){
         const u=j/length
         phase+=tau*f0*(1+direction*u+.11*Math.sin(3.14*u)+.02*Math.sin(15*u))/hz
         out[j+at]+=.45*Math.sin(u*Math.PI)**2*(Math.sin(phase)+.063*Math.sin(phase*2))
       }
     }
   }
 }else{
   const water=kind==='water'
   let low=0,high=0
   for(let j=0;j<out.length;j++){
     const v=2*rand()-1,t=j/hz
     low+=(v-low)*.15;high+=(v-high)*.78
     out[j]=(water?low*.395+(high-low)*.103:(v-high)*.42)*(.83+.12*Math.sin(t*3.2)+.059*Math.sin(t*8.62))
   }
   const drops=water?800:1490
   for(let i=0;i<drops;i++){
     const at=Math.floor(rand()*(out.length-1950)),n=Math.floor(water?312+rand()*1320:13+rand()*248)
     const a=.042+rand()**3*(water?.18:.41),f=tau*(516+rand()**2*3358)/hz
     let prev=0
     for(let j=0;j<n;j++){
       const u=j/n,g=1-u
       const s=water?Math.sin(j*f*(1+.133*u))*(.74+.22*rand()):rand()-.5
       out[j+at]+=a*g*g*(s-prev)
       prev=water?0:s
     }
   }
 }
 let peak=.001
 for(let j=0;j<out.length;j++){
   out[j]*=clamp(Math.min(j,out.length-1-j)/(hz*.025))
   peak=Math.max(peak,Math.abs(out[j]))
 }
 for(let j=0;j<out.length;j++)out[j]*=.89/peak
 return out
}

// The stereo axis is the camera's actual right vector, including roll.
// Range attenuation is continuous through the two doors of the hall.
export function placeSounds(id,camera,play,visit){
 const layout=table[id]
 if(!play||!layout||!camera)return 0
 const p=camera.position,q=camera.quaternion
 const rx=1-2*(q.y*q.y+q.z*q.z),ry=2*(q.x*q.y+q.z*q.w),rz=2*(q.x*q.z-q.w*q.y)
 const side=Math.abs(p.x-177),edge=Math.min((p.z+47)*.145,(7-p.z)*.145,
   (34-clamp((p.z+36)/40)*20-side)*.32,(8.14-p.y)*.6)
 const room=id==='xipu'?clamp(edge):0
 for(const source of layout){
   const [kind,x,y,z,range,level]=source
   const dx=x-p.x,dy=y-p.y,dz=z-p.z
   const d2=dx*dx+dy*dy+dz*dz
   if(d2>=range*range)continue
   const d=Math.sqrt(d2),near=clamp((range-d)/(range*.82))
   const vol=level*near*near*(id==='xipu'?.049+.951*room:1)
   const pan=.83*(rx*dx+ry*dy+rz*dz)/Math.max(3,d)
   if(vol>.00023)visit(source,vol,pan)
 }
 return room
}

export class CampusSound{
 constructor(sound){
   this.sound=sound
   this.cache=new Map()
   this.nodes=new Map()
   this.bus=sound.gain(1)
   this.bus.connect(sound.city)
   this.visit=this.visit.bind(this)
 }
 // Decode on the map change, never on the first low pass at speed.
 prepare(id){
   if(this.layout===id)return
   this.layout=id
   for(const [kind] of table[id]||[]){
     if(this.cache.has(kind))continue
     const data=soundBed(kind),sample=this.sound.ctx.createBuffer(1,data.length,hz)
     sample.copyToChannel(data,0)
     this.cache.set(kind,sample)
   }
 }
 visit(key,volume,pan){
   let node=this.nodes.get(key)
   const s=this.sound,c=s.ctx,t=c.currentTime
   if(!node){
     const [kind,,,,,,offset]=key

     const source=c.createBufferSource(),gain=s.gain(0),p=s.pan(pan)
     source.buffer=this.cache.get(kind);source.loop=true
     source.connect(gain);gain.connect(p);p.connect(this.bus)
     source.start(t,(offset+t)%source.buffer.duration)
     node={source,gain,p}
     this.nodes.set(key,node)
   }
   node.gain.gain.setTargetAtTime(volume,t,.058)
   node.p.pan.setTargetAtTime(pan,t,.044)
   node.present=true
   node.until=t+.47
 }
 update(id,camera,play){
   this.prepare(id)
   const t=this.sound.ctx.currentTime
   for(const v of this.nodes.values())v.present=false
   const room=placeSounds(id,camera,play,this.visit)
   for(const [key,v] of this.nodes){
     if(v.present)continue
     if(t<v.until)v.gain.gain.setTargetAtTime(0,t,.04)
     else{
       v.source.stop()
       v.source.disconnect();v.gain.disconnect();v.p.disconnect()
       this.nodes.delete(key)
     }
   }
   return room
 }
}
