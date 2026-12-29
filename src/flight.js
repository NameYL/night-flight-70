import {Vector3 as V,Quaternion as Q,Euler,MathUtils} from 'three'
const {clamp,lerp}=MathUtils
const PI=Math.PI, TAU=PI*2, up=new V(0,1,0)
const b=new V(),a=new V(),normal=new V(),fwd=new V(),thrust=new V(),spin=new Q(),axis=new V(),angles=new Euler(0,0,0,'YXZ')
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const approach=(x,y,s,dt)=>lerp(x,y,1-Math.exp(-s*dt))
const angleOf=v=>Math.atan2(-v.x,-v.z)
export const STEP=1/120
export const ground=p=>Math.abs(p.x)>51.7?3:0
export const formats={gate:'穿环',perfect:'精准穿环',low:'超低空',skim:'擦楼',bridge:'破风穿桥',roll:'横滚',flip:'筋斗',secret:'隐秘航道'}
export const route=[
 [0,8,71,8],[0,8,-6,7.4],[0,7,-95,5.6],[7,8,-167,7.1],
 [22,11,-247,7.2],[9,9,-320,7],[-16,6,-391,5.8],[-12,6,-452,5.6],
 [0,7,-520,5.4],[13,9,-607,7.5],[28,14,-683,7.4],[13,12,-755,7.8],
 [-14,8,-822,6.8],[-21,6,-890,5.7],[0,7,-970,6.1],[8,10,-1040,7.4],
 [1,12,-1107,8],[-24,12,-1157,8],[-67,12,-1175,8],[-146,10,-1175,7],
 [-240,8,-1175,4.6],[-295,11,-1175,6],[-320,17,-1143,6],[-320,27,-1083,6.8],
 [-316,38,-990,6],[-324,31,-905,6],[-315,21,-815,5.9],[-324,13,-725,5.9],
 [-317,16,-635,6.1],[-320,26,-545,6.6],[-316,35,-455,6.2],[-323,45,-365,6.6],
 [-317,34,-275,6.5],[-324,22,-185,6.2],[-316,14,-95,6.4],[-320,11,-5,6.8],
 [-320,12,85,6.8],[-312,15,157,6.5],[-275,18,175,6.7],[-228,27,175,7],
 [-155,25,175,7.5],[-78,17,175,7],[-31,11,166,7],[-5,8,128,7]
]
const bypass=[[1,-23,7,-14,5.5],[2,-33,5.3,-95,4],[7,21,6,-451,5.5],[8,29,4.7,-520,3.5],[13,23,7,-888,5.5],[14,38,6,-970,5.1],[30,-324,10,-455,4],[31,-317,9,-365,3.65],[32,-324,11,-275,4]]
export const gates=route.map(([x,y,z,r],i)=>({p:new V(x,y,z),r,i,hidden:false,bridge:[2,8,14,20].includes(i)}))
for(const g of gates){
 const prev=gates[(g.i+gates.length-1)%gates.length],next=gates[(g.i+1)%gates.length]
 g.n=new V().subVectors(next.p,prev.p).setY(0).normalize()
 if(g.bridge)g.n.set(g.i===20?-1:0,0,g.i===20?0:-1)
 if(g.i===0)g.n.set(0,0,-1)
}
export const hidden=bypass.map(([i,x,y,z,r])=>({i,p:new V(x,y,z),r,n:new V(0,0,i>20?1:-1),hidden:true,bridge:gates[i].bridge}))
export const allGates=[...gates,...hidden]
const choices=gates.map(g=>[g,...hidden.filter(h=>h.i===g.i)])
// Spatial hash for narrow-phase sphere vs architectural envelopes. Positions are metres.
export class CityGrid{
  cells=new Map()
  box=(x,y,z,w,h,d,kind='building')=>{
    const obj={x0:x-w*.5,x1:x+w*.5,y0:y-h*.5,y1:y+h*.5,z0:z-d*.5,z1:z+d*.5,kind}
    for(let i=Math.floor((obj.x0-5)/32);i<=Math.floor((obj.x1+5)/32);i++){
      for(let j=Math.floor((obj.z0-5)/32);j<=Math.floor((obj.z1+5)/32);j++){
        const id=i*1024+j
        if(!this.cells.has(id))this.cells.set(id,[])
        this.cells.get(id).push(obj)
      }
    }
  }
  nearby(p){return this.cells.get(Math.floor(p.x/32)*1024+Math.floor(p.z/32))||[]}
  clear(p,r=.6){
    if(p.y<ground(p)+r)return false
    return !this.nearby(p).some(o=>p.x>o.x0-r&&p.x<o.x1+r&&p.z>o.z0-r&&p.z<o.z1+r&&p.y>o.y0-r&&p.y<o.y1+r)
  }
}
export class Flight{
  constructor(grid,emit=()=>{}){
    this.grid=grid
    this.emit=emit
    this.p=new V(0,8,120)
    this.prev=this.p.clone()
    this.v=new V()
    this.q=new Q()
    this.rate=new V()
    this.time=0;this.mass=.84;this.energy=100;this.throttle=.24
    this.boost=false;this.yaw=0;this.pitch=0;this.roll=0;this.bank=0;this.tilt=0;this.heading=0
    this.trick=0;this.spins=[0,0];this.drag=.0128;this.grace=0;this.hit=0;this.flash=0
    this.combo=0;this.maxCombo=0;this.timer=0;this.score=0;this.passed=0;this.precise=0;this.stunts=0;this.secrets=0;this.crashes=0
    this.low=0;this.skim=0;this.index=0;this.lap=0;this.missed=0;this.trail=[];this.marks=[];this.lastSample=-1;this.checkpoint=null
    this.acro=false;this.free=false;this.tutorial=false;this.assist=true;this.weather='clear';this.sprint=false
  }
  get target(){return gates[this.index]}
  get guidance(){
    const options=choices[this.index]
    if(options.length===1)return this.target
    const secret=options[1]
    if(this.checkpoint?.hidden&&[2,8,14,31,32].includes(this.index))return secret
    if(this.index===31&&this.checkpoint?.i===30)return this.target
    return secret.p.distanceTo(this.p)+1.5<this.target.p.distanceTo(this.p)?secret:this.target
  }
  get speed(){return this.v.length()}
  get mult(){return (1+Math.min(this.combo,15)*.2)*(this.sprint?2:1)}
  add(type,base,chain=true,pan=0){
    if(this.free)return
    const delta=Math.round(base*this.mult*(this.acro?1.3:1))
    if(chain){this.combo++;this.maxCombo=Math.max(this.combo,this.maxCombo);this.timer=4.3}
    this.score+=delta
    this.marks.push([this.time,delta,type,this.combo,this.index])
    if(this.marks.length>450)this.marks.shift()
    this.emit(type,delta,pan)
  }
  respawn(){
    const c=this.free?null:this.checkpoint
    this.index=c?(c.i+1)%gates.length:0
    this.p.copy(c?c.p:new V(0,8,120));this.v.set(0,0,0)
    this.yaw=c?angleOf(a.subVectors(this.guidance.p,this.p)):0
    this.pitch=this.roll=this.bank=this.tilt=this.trick=0;this.rate.set(0,0,0);this.q.setFromAxisAngle(up,this.yaw)
    this.combo=this.timer=0;this.spins=[0,0];this.grace=.6;this.prev.copy(this.p)
    this.emit('reset')
  }
  rollTrick(dir=1){
    if(this.trick||this.acro||this.hit>.5||this.energy<12)return
    this.trick=STEP;this.trickDir=dir;this.energy-=12
  }
  step(dt,input){
    this.time+=dt
    const t=this.time,p=this.p,v=this.v,q=this.q,rate=this.rate,speed=v.length()
    this.prev.copy(p)
    this.grace=Math.max(0,this.grace-dt);this.hit=Math.max(0,this.hit-dt*2.4);this.flash=Math.max(0,this.flash-dt*2.7)
    if(this.timer>0&&(this.timer-=dt)<=0)this.combo=0
    if(!this.sprint&&t>=60-1e-8&&!this.free&&!this.tutorial){this.sprint=true;this.emit('warning')}
    const {forward,turn,lift,side,boost}=input
    const burning=boost&&this.energy>(this.boost?.02:5)
    if(burning&&!this.boost)this.emit('boost')
    this.boost=burning
    this.energy=clamp(this.energy+(burning?-24:4.5)*dt,0,100)
    const rain=this.weather==='rain',gust=rain?3.7:this.weather==='mist'?1.35:.55
    thrust.set(gust*(Math.sin(.93*t+p.z*.01)+Math.sin(2.7*t)*.23),-9.81*this.mass,gust*Math.cos(1.24*t+p.x*.01))
    if(!this.acro){
      const auto=!this.free&&this.assist&&forward>0&&!turn&&!side
      const dest=this.guidance.p,vec=a.subVectors(dest,p),range=vec.length()
      const offset=wrap(angleOf(vec)-this.yaw)
      const help=auto&&range<110&&Math.abs(offset)<.28&&range>4
      const yawRate=-turn*(1.9-clamp(speed*.008,0,.49))+(help?clamp(offset*2,-.26,.26):0)
      rate.y=approach(rate.y,yawRate,8,dt)
      this.yaw=wrap(this.yaw+rate.y*dt)
      this.bank=approach(this.bank,-turn*.57-side*.31,5,dt)
      this.tilt=approach(this.tilt,-forward*.25-lift*.09-(burning?.12:0),4.8,dt)
      let twist=0
      if(this.trick){
        const u=Math.min(1,this.trick/.86)
        twist=-TAU*u*u*(3-2*u)*this.trickDir
        this.trick+=dt
        if(u>=1){
          this.trick=0;twist=0
          if(speed>12&&this.grace<=0){this.stunts++;this.add('roll',p.y-ground(p)<4?300:175)}
        }
      }
      this.roll=this.bank+twist;this.pitch=this.tilt
      q.setFromEuler(angles.set(this.pitch,this.yaw,this.roll,'YXZ'))
      fwd.set(-Math.sin(this.yaw),0,-Math.cos(this.yaw))
      b.set(-fwd.z,0,fwd.x)
      const lateral=v.dot(b),front=v.dot(fwd)
      const power=forward<0&&front>0?-36:forward<0?-11:forward*22
      thrust.addScaledVector(fwd,power+(burning?27:0)-(!forward&&!burning?front*1.2:0))
      thrust.addScaledVector(b,clamp(side*33-lateral*3.4,-57,57))
      const altitudeAssist=help&&!lift?clamp((dest.y-p.y)*1.1,-3.6,3.6):0
      thrust.y+=this.mass*(9.81+clamp((lift*15+altitudeAssist-v.y)*5.5,-32,32))
    }else{
      // Body-frame rate controller: limited motor torque and angular inertia, no attitude lock.
      const rates=[-forward*4.95,-side*3.75,-turn*6.3],inertia=[.011,.018,.009]
      for(let j=0;j<3;j++){
        const w=rate.getComponent(j),torque=clamp((rates[j]-w)*inertia[j]*13,-.56,.56)
        rate.setComponent(j,w+torque/inertia[j]*dt)
      }
      const spinRate=rate.length()
      if(spinRate>1e-5)q.multiply(spin.setFromAxisAngle(axis.copy(rate).divideScalar(spinRate),spinRate*dt)).normalize()
      angles.setFromQuaternion(q,'YXZ');this.roll=angles.z;this.pitch=angles.x;this.yaw=angles.y
      const force=clamp(9.81*this.mass+lift*(lift>0?26:9)+(burning?19:0),0,55)
      thrust.addScaledVector(a.copy(up).applyQuaternion(q),force)
      this.throttle=approach(this.throttle,force/44,13,dt)
      for(let j=0;j<2;j++){
        const w=j===0?rate.z:rate.x
        this.spins[j]=Math.abs(w)<.25?this.spins[j]*Math.exp(-dt*3):this.spins[j]+w*dt
        if(Math.abs(this.spins[j])>TAU-.08){
          if(speed>6&&!this.grace){this.add(j?'flip':'roll',j?440:350);this.stunts++}
          this.spins[j]=0
        }
      }
    }
    if(!this.acro)this.throttle=approach(this.throttle,Math.min(1,.24+thrust.length()/68),9,dt)
    thrust.addScaledVector(v,-speed*this.drag*(rain?1.12:1))
    v.addScaledVector(thrust,dt/this.mass).clampLength(0,78)
    p.addScaledVector(v,dt)
    this.collide(dt)
    if(!this.free)this.gateStep()
    if(t-this.lastSample>=.05-1e-6){
      this.lastSample=t
      this.trail.push([+t.toFixed(3),...p.toArray().map(k=>+k.toFixed(3)),...q.toArray().map(k=>+k.toFixed(4)),Math.round(speed*10),this.score,this.combo,this.boost?1:0,this.index])
      if(this.free||this.tutorial){if(this.trail.length>2400)this.trail.shift()}
    }
  }
  collide(dt){
    const p=this.p,v=this.v,floor=ground(p),r=.39
    let impact=0,min=6
    if(p.y<floor+r){
      if(floor>0&&p.y<floor-.1&&Math.abs(this.prev.x)<=51.7){p.x=Math.sign(p.x)*51.4;impact=Math.abs(v.x);v.x*=-.32}
      else{p.y=floor+r;impact=-v.y;v.y=Math.abs(v.y)*.24;v.x*=.91;v.z*=.91}
    }
    for(const o of this.grid.nearby(p)){
      if(p.x<o.x0-4||p.x>o.x1+4||p.z<o.z0-4||p.z>o.z1+4||p.y<o.y0-4||p.y>o.y1+4)continue
      b.set(clamp(p.x,o.x0,o.x1),clamp(p.y,o.y0,o.y1),clamp(p.z,o.z0,o.z1))
      normal.subVectors(p,b)
      let d=normal.length()
      if(o.kind==='building')min=Math.min(min,d)
      if(d>=r)continue
      if(d<1e-7){
        normal.set(Math.sign(this.prev.x-clamp(this.prev.x,o.x0,o.x1)),Math.sign(this.prev.y-clamp(this.prev.y,o.y0,o.y1)),Math.sign(this.prev.z-clamp(this.prev.z,o.z0,o.z1)))
        if(!normal.lengthSq()){this.respawn();return}
        d=-.25
      }
      normal.normalize();p.addScaledVector(normal,r-d+.005)
      const s=Math.max(0,-v.dot(normal))
      v.addScaledVector(normal,1.24*s).multiplyScalar(.83)
      impact=Math.max(impact,s)
    }
    if(impact>2&&this.grace===0){
      this.hit=1;this.combo=this.timer=0;this.grace=.7;this.crashes++;this.trick=0;this.spins=[0,0]
      this.energy=Math.max(0,this.energy-10)
      this.emit('crash',0,clamp(normal.x,-1,1))
    }
    if(p.y>340||Math.abs(p.x)>660||p.z>465||p.z< -1550){this.respawn();return}
    if(this.free)return
    const fast=this.speed>19&&!this.grace
    this.low=fast&&p.y-floor<2.75&&p.y-floor>.5?this.low+dt:0
    this.skim=fast&&min<2.5&&min>.4?this.skim+dt:0
    if(this.low>.44){this.add('low',30,false);this.low=0}
    if(this.skim>.36){this.add('skim',58,false);this.skim=0}
  }
  gateStep(){
    const p=this.p,base=this.target
    for(const g of choices[this.index]){
      if(this.index===31&&this.checkpoint?.i===30&&g.hidden!==this.checkpoint.hidden)continue
      const start=a.subVectors(this.prev,g.p).dot(g.n),end=a.subVectors(p,g.p).dot(g.n)
      if(start>=0||end<0)continue
      const d=b.lerpVectors(this.prev,p,-start/(end-start)).distanceTo(g.p)
      if(d>g.r-.13)continue
      const precise=d<g.r*.32,s=this.speed
      this.passed++;this.precise+=+precise;this.secrets+=+g.hidden
      this.add(g.hidden?'secret':precise?'perfect':'gate',Math.round((g.hidden?520:precise?300:140)*(1+Math.min(s/90,.8))),true,clamp((g.p.x-p.x)*.18,-1,1))
      if(g.bridge&&s>23)this.add('bridge',Math.round(120+s*4))
      this.energy=Math.min(100,this.energy+(precise?10:6));this.flash=1
      this.checkpoint=g;this.advance();return
    }
    if(a.subVectors(p,base.p).dot(base.n)>17||p.distanceTo(gates[(this.index+1)%gates.length].p)<14){
      this.missed++;this.combo=this.timer=0;this.emit('miss');this.advance()
    }
  }
  advance(){
    if(++this.index===gates.length){this.index=0;this.lap++}
  }
}
export function playback(samples,t,p,q){
  if(!samples?.length)return
  let lo=0,hi=samples.length-1
  if(t>=samples[hi][0]){p.fromArray(samples[hi],1);q.fromArray(samples[hi],4).normalize();return samples[hi]}
  while(hi-lo>1){const mid=(lo+hi)>>1;if(samples[mid][0]<=t)lo=mid;else hi=mid}
  const a=samples[lo],b=samples[hi],u=clamp((t-a[0])/Math.max(.0001,b[0]-a[0]),0,1)
  p.fromArray(a,1);axis.fromArray(b,1)
  if(p.distanceToSquared(axis)<36)p.lerp(axis,u)
  q.fromArray(a,4).slerp(spin.fromArray(b,4),u).normalize()
  return a
}
