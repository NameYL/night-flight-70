import {gearFor} from './mode2.js'
import {Flight,STEP} from './flight.js'
import {report} from './pilots.js'

export const pilots=[
 {id:'bamboo',name:'青竹',level:'新锐',skin:'panda',speed:19,noise:.68,accent:0x7cf5b4,period:10,desc:'沿主线巡航，练习稳住高度和连续穿环。'},
 {id:'carp',name:'锦鲤',level:'精英',skin:'koi',speed:32,noise:.44,accent:0xffaa55,period:6,desc:'急弯前收油，在直道用特技拉开分差。'},
 {id:'falcon',name:'夜隼',level:'王牌',skin:'nova',speed:56,noise:0,accent:0xfe728e,period:2,desc:'直道超频，优先选择隐藏线。留意桥洞前的变向。'}
]
// League fields are deterministic simulated runs. A tighter pace and racing
// line make each division faster, never a hidden multiplier or rubber band.
const opponents=[
 [[12,.89,15,false],[15,.79,12,false],[18,.68,10,false]],
 [[20,.58,8,false],[23,.52,8,false],[27,.46,6,false]],
 [[30,.4,6,false],[39,.24,4,false],[56,0,2,true]]
]
export const byPilot=id=>pilots.find(r=>r.id===id)
const demo={speed:31,noise:0,period:2}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const clip=a=>Math.max(-1,Math.min(a,1))

// Reactive flight controller. Simulate a normal Arcade drone, with the same
// collision resolution, gravity, wind, energy budget and points as the player.
// The demonstration uses the centre line and slower inputs, with no boosting.
export function tutor(f,pilot=demo){
 const c=f.course,idx=f.index
 const branch=(pilot.takeCuts??(pilot.id==='falcon'))||(f.splitLocked&&f.checkpoint.hidden)
 const choose=n=>c.choices[n][branch?1:0]||c.gates[n]
 const a=choose(idx),b=choose((idx+1)%c.gates.length),p=f.p,v=f.v
 const deviation=pilot.noise*a.r
 const sway=deviation*Math.sin(2.17*idx+.463)
 const dx=a.p.x-p.x-a.n.z*sway,dz=a.p.z-p.z+a.n.x*sway
 const dy=a.p.y-p.y+deviation*.34*Math.cos(3.71*idx)
 const range=Math.hypot(dx,dz)
 const after=Math.atan2(a.p.x-b.p.x,a.p.z-b.p.z)
 const heading=Math.atan2(-dx,-dz)
 const speed=f.speed,yaw=f.yaw
 const error=wrap(heading-yaw)
 const bend=Math.max(Math.abs(wrap(after-heading)),Math.abs(a.turn))
 const margin=Math.min(19,speed*.65)
 const early=Math.min(.94,Math.max(0,(margin-range)/Math.max(11,margin)))
 const aim=wrap(heading+early*wrap(after-heading)-yaw)
 const turn=-clip(aim*3.72-.31*f.rate.y)
 const cos=Math.cos(yaw),sin=Math.sin(yaw)
 const lateral=clip(((dx-v.x*.22)*cos-(dz-v.z*.22)*sin)*.15+Math.sin(wrap(yaw-after))*early*.74)
 const lift=clip((dy-v.y*.161)*.164)
 if(f.stable){
   // Use the same velocity and yaw controller as the player. Brake before
   // the tightest curves; aim the nose through a turn while strafing.
   const theta=Math.atan2(dx,-dz)
   const delta=theta+yaw
   const gear=gearFor(f.gear)
   const pace=Math.min(gear.speed,26,12+range*.68,Math.max(11,26-bend*9))
   return {forward:Math.cos(delta)*pace/gear.speed,side:Math.sin(delta)*pace/gear.speed,turn:range<1?0:turn,
     lift:clip(dy*pace/(Math.max(4,range)*gear.vertical)),boost:false}
 }
 const hard=bend>.71||Math.abs(error)>.47
 const target=Math.min(pilot.speed,bend>1.06?23:bend>.71?31:pilot.speed)
 const boost=pilot.speed>48&&Math.abs(error)<.15&&!hard&&f.energy>33
 const drag=f.drag*(f.weather==='rain'?1.12:1)
 const cruise=target*target*drag/22
 const forward=pilot.speed>48?(hard&&speed>target?.27:1):Math.max(.056,clip(cruise+(target-speed)*.062))
 return {forward,side:range<.95?0:lateral,turn:range<.95?0:turn,lift:range<.95?0:lift,boost}
}

export class Rivals{
 constructor(grid){this.grid=grid;this.cache=new Map()}
 run(course,weather,id,tier=null){
   const base=byPilot(id)
   let pilot=base
   if(base&&tier!==null){
     const [speed,noise,period,takeCuts]=opponents[tier][pilots.indexOf(base)]
     pilot={...base,speed,noise,period,takeCuts}
   }
   if(!pilot)return null
   const key=[course.id,weather,id,tier].join('/')
   if(this.cache.has(key))return this.cache.get(key)
   const f=new Flight(this.grid,undefined,course.id)
   f.weather=weather
   let current,trick=5.5
   for(let n=0;n<8400;n++){
     if(n%pilot.period===0)current=tutor(f,pilot)
     if(pilot.speed>25&&f.time>trick&&f.energy>24&&Math.abs(current.turn)<.33){
       f.rollTrick(1,trick%2<1?'roll':'flip')
       trick+=pilot.speed>48?9:18
     }
     f.step(STEP,current)
   }
   const lap=report(f,pilot.skin)
   lap.rival=pilot
   if(this.cache.size>=6)this.cache.delete(this.cache.keys().next().value)
   this.cache.set(key,lap)
   return lap
 }
}
