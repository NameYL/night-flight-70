import {velocityMode} from './mode2.js'
import {stepClock} from './atmosphere.js'
import {courseById} from './courses.js'
import {Vector3 as V,Quaternion as Q,Euler,MathUtils} from 'three'
const {clamp,lerp}=MathUtils
const PI=Math.PI, TAU=PI*2, up=new V(0,1,0)
const b=new V(),a=new V(),normal=new V(),fwd=new V(),thrust=new V(),spin=new Q(),axis=new V(),angles=new Euler(0,0,0,'YXZ')
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const approach=(x,y,s,dt)=>lerp(x,y,1-Math.exp(-s*dt))
const angleOf=v=>Math.atan2(-v.x,-v.z)
export const STEP=1/120
export const ground=p=>Math.abs(p.x)>51.7?3:0
export const formats={gate:'穿环',perfect:'精准穿环',low:'超低空',skim:'擦楼',bridge:'破风穿桥',roll:'横滚',flip:'筋斗',secret:'隐秘航道',inverted:'倒飞穿环',thread:'三连靶心'}
export {route,gates,hidden,allGates} from './courses.js'

// Spatial hash for narrow-phase sphere vs architectural envelopes. Positions are metres.
export class CityGrid{
  ground=ground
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
    if(p.y<this.ground(p)+r)return false
    return !this.nearby(p).some(o=>p.x>o.x0-r&&p.x<o.x1+r&&p.z>o.z0-r&&p.z<o.z1+r&&p.y>o.y0-r&&p.y<o.y1+r)
  }
}
export class Flight{
  constructor(grid,emit=()=>{},courseId,custom=null){
    this.course=custom||courseById(courseId)
    this.grid=grid
    this.emit=emit
    this.p=this.course.start.clone()
    this.prev=this.p.clone()
    this.v=new V()
    this.q=new Q().setFromAxisAngle(up,this.course.yaw)
    this.rate=new V()
    this.time=0;this.mass=.84;this.energy=100;this.throttle=.24
    this.boost=false;this.yaw=this.course.yaw;this.pitch=0;this.roll=0;this.bank=0;this.tilt=0;this.heading=0
    this.trick=0;this.spins=[0,0];this.drag=.0128;this.grace=0;this.hit=0;this.flash=0
    this.combo=0;this.maxCombo=0;this.timer=0;this.score=0;this.passed=0;this.precise=0;this.stunts=0;this.secrets=0;this.crashes=0
    this.low=0;this.skim=0;this.index=0;this.lap=0;this.missed=0;this.trail=[];this.marks=[];this.lastSample=-1;this.checkpoint=null
    this.rateScale=1;this.camTilt=10;this.acro=false;this.stable=false;this.gear='normal';this.holding=false;this.gimbal=0;this.free=false;this.tutorial=false;this.practice=false;this.assist=true;this.weather='clear';this.sprint=false
    this.distance=0;this.peak=0;this.altitude=this.p.y-grid.ground(this.p);this.proximity=0;this.tunnel=0
    this.splits=[];this.lastGate=null;this.streak=0;this.bestStreak=0;this.bridgeCount=0;this.inverted=0
    this.cleanLap=false;this.lowTime=0;this.skimTime=0;this.resets=0;this.trickAxis='roll';this.home=null
    // One opening trick. Each gate refreshes the scoring window, so
    // spinning in place or resetting cannot sustain a competitive combo.
    this.styleUntil=4.3;this.tricksLeft=1
    this.history=[];this.lastHistory=-1;this.startIndex=0;this.assisted=false
  }
  get unlimited(){return this.free||this.tutorial||this.practice}
  get target(){return this.course.gates[this.index]}
  get options(){return this.course.choices[this.index]}
  get splitLocked(){return this.course.locked.has(this.index)&&this.checkpoint?.i===this.index-1}
  get guidance(){
    const options=this.options
    if(options.length===1)return this.target
    const secret=options[1]
    if(this.splitLocked)return this.checkpoint.hidden?secret:this.target
    if(this.preferSecret)return secret
    if(this.checkpoint?.hidden&&this.checkpoint.i===this.index-1)return secret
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
  // Practice uses a separate, bounded, 10 Hz rollback buffer. No state from
  // this mode ever contributes to a competitive record.
  remember(){
    const state={}
    for(const key of Object.keys(this)){
      if(['p','v','q','rate','prev','spins','splits','assisted'].includes(key))continue
      if(typeof this[key]!=='object'&&typeof this[key]!=='function')state[key]=this[key]
    }
    const {p,v,q,rate,prev,spins,splits,checkpoint,lastGate}=this
    this.history.push({...state,p:p.clone(),v:v.clone(),q:q.clone(),rate:rate.clone(),prev:prev.clone(),
      spins:[...spins],splits:[...splits],checkpoint,lastGate})
    if(this.history.length>95)this.history.shift()
    this.lastHistory=this.time
  }
  rewind(seconds=3){
    if(!this.practice||this.history.length<2)return false
    let j=this.history.length-1
    while(j>0&&this.history[j].time>this.time-seconds+1e-6)j--
    Object.assign(this,this.history[j]);this.history.length=j
    while(this.trail.length&&this.trail.at(-1)[0]>this.time+.0005)this.trail.pop()
    while(this.marks.length&&this.marks.at(-1)[0]>this.time)this.marks.pop()
    this.lastHistory=-1;this.emit('rewind');return true
  }
  practiceAt(index){
    if(!this.practice)return
    this.startIndex=clamp(Math.round(index)||0,0,this.course.gates.length-1)
    this.checkpoint=this.course.gates[this.startIndex-1]||null
    this.respawn(true)
    this.history.length=0;this.remember()
  }
  relocate(home){
    if(!this.free)return
    this.home=home
    this.respawn(true);this.trail.length=0
  }
  respawn(silent=false){
    if(this.free)this.trail.length=0
    const c=this.free?null:this.checkpoint
    this.index=c?(c.i+1)%this.course.gates.length:0
    this.p.copy(c?c.p:this.course.start);this.v.set(0,0,0)
    this.yaw=c?angleOf(a.subVectors(this.guidance.p,this.p)):this.course.yaw
    if(this.free&&this.home){this.p.fromArray(this.home.at);this.yaw=this.home.yaw}
    this.gimbal=this.home?.gimbal||0;this.pitch=this.roll=this.bank=this.tilt=this.trick=0;this.rate.set(0,0,0);this.q.setFromAxisAngle(up,this.yaw)
    this.styleUntil=-1;this.combo=this.timer=0;this.spins=[0,0];this.grace=.6;this.prev.copy(this.p)
    this.holding=false;this.streak=0;this.low=this.skim=this.hit=this.flash=0;this.lastGate=null;this.boost=false
    if(!silent){this.resets++;this.emit('reset')}
  }
  awardTrick(type,base){
    if(!this.unlimited){
      if(!this.tricksLeft||this.time>this.styleUntil)return
      this.tricksLeft--
    }
    this.stunts++;this.add(type,base)
  }
  rollTrick(dir=1,axis='roll'){
    if(this.trick||this.acro||this.hit>.5||this.energy<12)return
    this.trickAxis=axis;this.trick=STEP;this.trickDir=dir;this.energy-=12
  }
  step(dt,input){
    this.time+=dt
    if(this.clock)stepClock(this)
    const t=this.time,p=this.p,v=this.v,q=this.q,rate=this.rate,speed=v.length()
    this.prev.copy(p)
    this.grace=Math.max(0,this.grace-dt);this.hit=Math.max(0,this.hit-dt*2.4);this.flash=Math.max(0,this.flash-dt*2.7)
    if(this.timer>0&&(this.timer-=dt)<=0)this.combo=this.streak=0
    if(!this.sprint&&t>=60-1e-8&&!this.unlimited){this.sprint=true;this.emit('warning')}
    const {forward,turn,lift,side,boost}=input
    const burning=boost&&(!this.stable||!!(forward||side))&&this.energy>(this.boost?.02:5)
    if(burning&&!this.boost)this.emit('boost')
    this.boost=burning
    this.energy=clamp(this.energy+(burning?-24:4.5)*dt,0,100)
    const rain=this.sky?.rain??Number(this.weather==='rain'),mist=this.sky?.mist??Number(this.weather==='mist'),gust=.55+rain*3.15+mist*.8
    thrust.set(gust*(Math.sin(.93*t+p.z*.01)+Math.sin(2.7*t)*.23),-9.81*this.mass,gust*Math.cos(1.24*t+p.x*.01))
    const drag=speed*this.drag*(1+rain*.12)
    if(!this.acro){
      if(this.stable)velocityMode(this,dt,input,thrust,drag,this.grid.ground(p))
      else{
        const auto=!this.free&&this.assist&&forward>0&&!turn&&!side
        const dest=this.guidance.p,vec=a.subVectors(dest,p),range=vec.length()
        const offset=wrap(angleOf(vec)-this.yaw)
        const help=auto&&range<110&&Math.abs(offset)<.28&&range>4
        const yawRate=-turn*(1.9-clamp(speed*.008,0,.49))+(help?clamp(offset*2,-.26,.26):0)
        rate.y=approach(rate.y,yawRate,8,dt)
        this.yaw=wrap(this.yaw+rate.y*dt)
        this.bank=approach(this.bank,-turn*.57-side*.31,5,dt)
        this.tilt=approach(this.tilt,-forward*.25-lift*.09-(burning?.12:0),4.8,dt)
        thrust.y+=this.mass*(9.81+clamp((lift*15+(help&&!lift?clamp((dest.y-p.y)*1.1,-3.6,3.6):0)-v.y)*5.5,-32,32))
        fwd.set(-Math.sin(this.yaw),0,-Math.cos(this.yaw))
        b.set(-fwd.z,0,fwd.x)
        const lateral=v.dot(b),front=v.dot(fwd)
        const power=forward*(forward<0?(front>0?36:11):22)
        // Let a thumb leave the throttle to tap a trick. Keep aerodynamic
        // drag and deliberate braking, ease off the automatic hover brake.
        const brake=this.trick?.16:1.2
        // A barely deflected brake stick must not apply full reverse thrust.
        const coasting=!burning&&forward<=0?1+forward:0
        thrust.addScaledVector(fwd,power+(burning?27:0)-front*brake*coasting)
        thrust.addScaledVector(b,clamp(side*33-lateral*3.4,-57,57))
      }
      let twist=0
      if(this.trick){
        const u=Math.min(1,this.trick/.86)
        twist=-TAU*u*u*(3-2*u)*this.trickDir
        this.trick+=dt
        if(u>=1){
          this.trick=0;twist=0
          if(speed>12&&this.grace<=0){this.awardTrick(this.trickAxis,(p.y-this.grid.ground(p)<4?300:175)+(this.trickAxis==='flip'?25:0))}
        }
      }
      this.roll=this.bank+(this.trickAxis==='roll'?twist:0);this.pitch=this.tilt+(this.trickAxis==='flip'?twist:0)
      q.setFromEuler(angles.set(this.pitch,this.yaw,this.roll,'YXZ'))
    }else{
      // Body-frame rate controller: limited motor torque and angular inertia, no attitude lock.
      const rates=[-forward*4.95,-side*3.75,-turn*6.3],inertia=[.011,.018,.009]
      for(let j=0;j<3;j++){
        const w=rate.getComponent(j),torque=clamp((rates[j]*this.rateScale-w)*inertia[j]*13,-.56,.56)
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
          if(speed>6&&!this.grace)this.awardTrick(j?'flip':'roll',j?440:350)
          // A diagonal body rotation is a single maneuver.
          this.spins[0]=this.spins[1]=0;break
        }
      }
    }
    if(!this.acro)this.throttle=approach(this.throttle,Math.min(1,.24+thrust.length()/68),9,dt)
    thrust.addScaledVector(v,-drag)
    v.addScaledVector(thrust,dt/this.mass).clampLength(0,78)
    p.addScaledVector(v,dt)
    this.collide(dt)
    const stepDistance=p.distanceTo(this.prev)
    if(stepDistance<1)this.distance+=stepDistance
    this.peak=Math.max(this.peak,speed)
    this.altitude=Math.max(0,p.y-this.grid.ground(p))
    if(!this.free&&!this.orientationOnly)this.gateStep()
    if(t-this.lastSample>=.05-1e-6){
      this.lastSample=t
      this.trail.push([+t.toFixed(3),...p.toArray().map(k=>+k.toFixed(3)),...q.toArray().map(k=>+k.toFixed(4)),Math.round(speed*10),this.score,this.combo,this.boost?1:0,this.index,this.checkpoint?.hidden?1:0,this.checkpoint?.i??-1,Math.round(this.energy),+(this.stable?this.gimbal:this.tilt).toFixed(3)])
      if(this.unlimited&&this.trail.length>2400)this.trail.shift()
    }
    if(this.practice&&t-this.lastHistory>=.1-1e-6)this.remember()
  }
  collide(dt){
    const p=this.p,v=this.v,floor=this.grid.ground(p),r=.39
    let impact=0,min=6,near=6
    if(p.y<floor+r){
      if(this.grid.ground===ground&&floor>0&&p.y<floor-.1&&Math.abs(this.prev.x)<=51.7){p.x=Math.sign(p.x)*51.4;impact=Math.abs(v.x);v.x*=-.32}
      else{p.y=floor+r;impact=-v.y;v.y=Math.abs(v.y)*.24;v.x*=.91;v.z*=.91}
    }
    for(const o of this.grid.nearby(p)){
      if(p.x<o.x0-4||p.x>o.x1+4||p.z<o.z0-4||p.z>o.z1+4||p.y<o.y0-4||p.y>o.y1+4)continue
      b.set(clamp(p.x,o.x0,o.x1),clamp(p.y,o.y0,o.y1),clamp(p.z,o.z0,o.z1))
      normal.subVectors(p,b)
      let d=normal.length()
      near=Math.min(near,d)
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
      this.styleUntil=-1;this.hit=1;this.combo=this.timer=0;this.grace=.7;this.streak=0;this.crashes++;this.trick=0;this.spins=[0,0]
      this.energy=Math.max(0,this.energy-10)
      this.emit('crash',0,clamp(normal.x,-1,1))
    }
    if(p.y>340||Math.abs(p.x)>660||p.z>465||p.z< -1550){this.respawn();return}
    this.proximity=approach(this.proximity,clamp(1-near*.24,0,1),20,dt)
    const under=this.course.campus?this.grid.nearby(p).some(o=>o.kind==='bridge'&&p.y<o.y0&&p.x>o.x0&&p.x<o.x1&&p.z>o.z0&&p.z<o.z1):(Math.abs(p.x-240)<10&&p.y<33&&p.y>15&&p.z< -476&&p.z> -690)||
      (Math.abs(p.x)<50&&p.y<13&&(Math.abs(p.z+95)<12||Math.abs(p.z+520)<9||Math.abs(p.z+970)<10))||
      (Math.abs(p.x-80)<12&&p.y<14&&(Math.abs(p.z+536)<10||Math.abs(p.z+986)<10))
    this.tunnel=approach(this.tunnel,under?1:0,under?14:4.6,dt)
    if(this.free)return
    const fast=this.speed>19&&!this.grace&&(this.unlimited||this.time<=this.styleUntil)
    this.low=fast&&p.y-floor<2.75&&p.y-floor>.5?this.low+dt:0
    this.skim=fast&&min<2.5&&min>.4?this.skim+dt:0
    if(this.low>0)this.lowTime+=dt
    if(this.skim>0)this.skimTime+=dt
    if(this.low>.44){this.add('low',30,false);this.low=0}
    if(this.skim>.36){this.add('skim',58,false);this.skim=0}
  }
  gateStep(){
    const p=this.p,gates=this.course.gates
    for(const g of this.options){
      if(this.splitLocked&&g.hidden!==this.checkpoint.hidden)continue
      const start=a.subVectors(this.prev,g.p).dot(g.n),end=a.subVectors(p,g.p).dot(g.n)
      if(start>=0||end<0)continue
      const d=b.lerpVectors(this.prev,p,-start/(end-start)).distanceTo(g.p)
      if(d>g.r-.13)continue
      const precise=d<g.r*.32,s=this.speed
      this.styleUntil=this.time+4.3;this.tricksLeft=2
      this.passed++;this.precise+=+precise;this.secrets+=+g.hidden
      this.add(g.hidden?'secret':precise?'perfect':'gate',Math.round((g.hidden?520:precise?300:140)*(1+Math.min(s/90,.8))),true,clamp((g.p.x-p.x)*.18,-1,1))
      this.streak=precise?this.streak+1:0
      this.bestStreak=Math.max(this.bestStreak,this.streak)
      this.lastGate={d,dx:b.x-g.p.x,dy:b.y-g.p.y,dz:b.z-g.p.z,precise,r:g.r,at:this.time}
      if(g.bridge&&s>23){this.bridgeCount++;this.add('bridge',Math.round(120+s*4))}
      if(s>12&&!this.grace&&a.copy(up).applyQuaternion(this.q).y<-.5){
        this.inverted++;this.add('inverted',410,false)
      }
      if(this.streak&&!(this.streak%3))this.add('thread',155,false)
      if(this.course.splits.includes(g.i)&&this.lap===0&&!this.splits.some(item=>item.index===g.i)){
        this.splits.push({index:g.i,time:+this.time.toFixed(3),score:this.score})
        this.emit('split')
      }
      this.energy=Math.min(100,this.energy+(precise?10:6));this.flash=1
      this.checkpoint=g;this.advance();return
    }
    const guide=this.guidance
    if(a.subVectors(p,guide.p).dot(guide.n)>17||p.distanceTo(gates[(this.index+1)%gates.length].p)<14){
      this.styleUntil=-1;this.missed++;this.combo=this.timer=this.streak=0;this.emit('miss');this.advance()
    }
  }
  advance(){
    if(++this.index===this.course.gates.length){this.index=0;if(this.lap===0&&!this.missed)this.cleanLap=true;this.lap++}
  }
}
// Preserve the v1/v2 1400-row format. The last sample is at 69.958 s,
 // but physics and score events continue all the way through tick 8400.
export function scoreAt(rec,t,row){
  if(!rec||rec.roam)return row?.[9]||0
  if(t>=70-1e-7)return rec.score
  const marks=rec.marks
  let score=row[9],lo=0,hi=marks?.length||0
  if(!hi)return score
  while(lo<hi){
    const mid=(lo+hi)>>1
    if(marks[mid][0]<=row[0]+.0005)lo=mid+1
    else hi=mid
  }
  while(lo<marks.length&&marks[lo][0]<=t+1e-7)score+=marks[lo++][1]
  return Math.min(score,rec.score)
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
