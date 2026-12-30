// Run without a DOM, GPU, network connection or a wall-clock timer.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Quaternion, Vector3 } from 'three'
import { CityGrid, Flight, STEP, gates, hidden, playback, scoreAt } from '../src/flight.js'

const neutral=Object.freeze({forward:0,turn:0,lift:0,side:0,boost:false})
function simulate(f,seconds,input={}){
  const controls={...neutral,...input}
  for(let i=0;i<Math.round(seconds/STEP);i++) f.step(STEP,controls)
  return f
}
function fresh(properties={}){
  const events=[]
  const f=new Flight(new CityGrid(),(...args)=>events.push(args))
  return Object.assign(f,{events},properties)
}
function close(actual,want,epsilon=1e-6){
  assert.ok(Math.abs(actual-want)<=epsilon,`expected ${want} ±${epsilon}, received ${actual}`)
}
function cross(f,g,{speed=30,height=0,reverse=false}={}){
  const dir=reverse?-1:1
  f.index=g.i
  f.prev.copy(g.p).addScaledVector(g.n,-.25*dir);f.prev.y+=height
  f.p.copy(g.p).addScaledVector(g.n,.25*dir);f.p.y+=height
  f.v.copy(g.n).multiplyScalar(speed*dir)
  f.gateStep()
  return f
}

test('Arcade accelerates, retains momentum when banking, brakes and levels',()=>{
  const f=simulate(fresh(),1,{forward:1})
  assert.ok(f.v.z < -15 && f.pitch < 0)
  const before=f.speed
  simulate(f,.1,{forward:1,turn:1})
  assert.ok(f.bank<0 && f.yaw<0 && f.v.z < -before*.8)
  simulate(f,.35,{forward:-1})
  assert.ok(f.speed<before*.65)
  simulate(f,2)
  close(f.pitch,0,.001);close(f.roll,0,.001)
})

test('Arcade opening line clears the first covered bridge with assist',()=>{
  const f=simulate(fresh(),7,{forward:1})
  assert.ok(f.passed>=3 && f.precise>=2)
  assert.equal(f.missed,0)
  assert.ok(f.marks.some(m=>m[2]==='bridge'))
  assert.equal(f.marks.reduce((total,m)=>total+m[1],0),f.score)
})

test('Rain changes both crosswind and aerodynamic drag',()=>{
  const dry=simulate(fresh(),7,{forward:1}),wet=simulate(fresh({weather:'rain'}),7,{forward:1})
  assert.ok(wet.p.z>dry.p.z && wet.speed<dry.speed)
  assert.ok(Math.abs(wet.p.x-dry.p.x)>.2)
})

test('Boost trades energy for acceleration, resets below threshold and regenerates',()=>{
  const f=simulate(fresh(),1,{forward:1,boost:true})
  assert.ok(f.speed>simulate(fresh(),1,{forward:1}).speed)
  assert.ok(f.energy>0 && f.energy<100)
  assert.equal(f.events.filter(e=>e[0]==='boost').length,1)
  f.energy=.01;simulate(f,STEP,{boost:true})
  assert.ok(!f.boost && f.energy>=0)
  simulate(f,2)
  assert.ok(f.energy>5 && f.energy<=100)
})

test('Roll consumes energy once, requires speed and cannot repeat mid-manoeuvre',()=>{
  const f=fresh();f.rollTrick(-1)
  const remaining=f.energy;assert.ok(remaining<100)
  f.rollTrick(1);assert.equal(f.energy,remaining)
  simulate(f,1);assert.equal(f.stunts,0)
  simulate(f,1,{forward:1});f.rollTrick()
  simulate(f,1,{forward:1});assert.equal(f.stunts,1)
  assert.equal(f.events.filter(e=>e[0]==='roll').length,1)
  f.energy=0;f.rollTrick();assert.equal(f.trick,0)
})

test('Acro neutral balances gravity, zero thrust falls and inversion reverses thrust',()=>{
  const hover=fresh({acro:true}),fall=fresh({acro:true}),inverted=fresh({acro:true})
  inverted.q.setFromAxisAngle(new Vector3(0,0,1),Math.PI)
  simulate(hover,.5);simulate(fall,.5,{lift:-1});simulate(inverted,.5)
  close(hover.p.y,8);assert.ok(fall.v.y < -4 && inverted.v.y < fall.v.y)
  assert.ok(new Vector3(0,1,0).applyQuaternion(inverted.q).y<-.99)
})

test('Acro limited torque ramps angular rates and stick release preserves bank',()=>{
  const f=fresh({acro:true});f.p.y=50
  simulate(f,STEP,{turn:1});const initial=Math.abs(f.rate.z)
  simulate(f,.17,{turn:1})
  assert.ok(initial>0 && initial<Math.abs(f.rate.z))
  simulate(f,1)
  assert.ok(Math.abs(f.rate.z)<.001 && Math.abs(f.roll)>.6)
  close(f.q.length(),1)
})

test('Acro logs a complete roll and pitch flip on their corresponding axes',()=>{
  for(const [control,kind] of [['turn','roll'],['forward','flip']]){
    const f=fresh({acro:true});f.p.y=100;f.v.z=-14
    f.rollTrick();assert.equal(f.trick,0)
    simulate(f,1.42,{[control]:1})
    assert.equal(f.stunts,1);assert.equal(f.marks[0][2],kind)
    close(f.q.length(),1)
  }
})

test('Only forward crossings inside the aperture count, with higher reward near centre',()=>{
  const gate=gates[0]
  const fast=cross(fresh(),gate),slow=cross(fresh(),gate,{speed:12})
  const edge=cross(fresh(),gate,{height:.8*gate.r})
  assert.equal(fast.precise,1);assert.equal(edge.precise,0);assert.equal(edge.passed,1)
  assert.ok(fast.score>slow.score && fast.score>edge.score)
  assert.equal(cross(fresh(),gate,{reverse:true}).score,0)
  assert.equal(cross(fresh(),gate,{height:gate.r+.1}).score,0)
  fast.gateStep();assert.equal(fast.passed,1)
})

test('Every hidden route can be entered without premature main-gate skip',()=>{
  assert.ok(hidden.length>0)
  for(const g of hidden){
    const f=fresh({index:g.i})
    f.p.copy(g.p).addScaledVector(g.n,-30);f.v.copy(g.n).multiplyScalar(30)
    for(let i=0;i<122 && f.index===g.i;i++){
      f.prev.copy(f.p);f.p.addScaledVector(f.v,STEP);f.gateStep()
    }
    assert.equal(f.secrets,1,`hidden gate at z=${g.p.z} skipped before entry`)
    assert.equal(f.missed,0);assert.equal(f.checkpoint,g)
    assert.ok(f.score>cross(fresh(),gates[g.i]).score)
  }
})

test('A fast bridge crossing earns its own event while a slow one does not',()=>{
  const g=gates.find(g=>g.bridge)
  const fast=cross(fresh(),g,{speed:35}),slow=cross(fresh(),g,{speed:15})
  assert.deepEqual(fast.marks.map(m=>m[2]),['perfect','bridge'])
  assert.deepEqual(slow.marks.map(m=>m[2]),['perfect'])
})

test('Full circuit advances sequentially, wraps and limits the multiplier',()=>{
  const f=fresh()
  for(const g of gates){
    assert.equal(f.target,g);cross(f,g)
  }
  assert.equal(f.passed,gates.length);assert.equal(f.lap,1);assert.equal(f.target,gates[0])
  assert.equal(f.mult,4);assert.ok(f.maxCombo>=gates.length)
})

test('Expired and missed chains reset their multiplier without destroying score',()=>{
  const f=cross(fresh(),gates[0]),score=f.score
  f.v.set(0,0,0);simulate(f,4.5)
  assert.equal(f.combo,0);assert.equal(f.mult,1);assert.equal(f.score,score)
  f.add('roll',100);f.p.copy(f.target.p).addScaledVector(f.target.n,22)
  f.prev.copy(f.p);f.gateStep()
  assert.equal(f.missed,1);assert.equal(f.combo,0)
})

test('Last ten seconds start at tick 7200, double points and warn exactly once',()=>{
  const f=fresh()
  simulate(f,60-STEP);assert.equal(f.sprint,false)
  const base=f.mult;simulate(f,STEP)
  assert.equal(f.sprint,true);assert.equal(f.mult,base*2)
  simulate(f,10);assert.equal(f.events.filter(e=>e[0]==='warning').length,1)
  assert.equal(simulate(fresh({free:true}),70).sprint,false)
  assert.equal(simulate(fresh({tutorial:true}),70).sprint,false)
})

test('Low-altitude and near-wall awards require sustained fast movement',()=>{
  const f=fresh();f.p.y=1.3;f.grid.box(2,5,105,2,10,60)
  simulate(f,.6);assert.equal(f.score,0)
  f.v.z=-28;simulate(f,.6,{forward:1})
  assert.ok(f.events.some(e=>e[0]==='low') && f.events.some(e=>e[0]==='skim'))
  assert.equal(f.combo,0);assert.equal(f.crashes,0)
})

test('Spatial hash spans negative cells, honors clearance radius and matches the riverbank',()=>{
  const grid=new CityGrid()
  grid.box(-32,10,-32,6,12,6,'bridge')
  assert.equal(grid.nearby(new Vector3(-33,4,-33))[0].kind,'bridge')
  assert.equal(grid.clear(new Vector3(-28.7,10,-32),.4),false)
  assert.equal(grid.clear(new Vector3(-28.7,10,-32),.2),true)
  assert.equal(grid.clear(new Vector3(-60,2,0)),false)
  assert.equal(grid.clear(new Vector3(0,2,0)),true)
})

test('Thin walls stop a high-speed impact; grace prevents chained penalties',()=>{
  const f=fresh({combo:4,timer:3})
  f.grid.box(0,8,119.4,20,12,.1)
  f.v.z=-75;simulate(f,STEP,{forward:1})
  assert.ok(f.p.z>119.45 && f.v.z>0)
  assert.equal(f.combo,0);assert.equal(f.crashes,1);assert.ok(f.energy<100)
  f.v.z=-36;simulate(f,STEP,{forward:1})
  assert.equal(f.crashes,1)
})

test('Ground contact rebounds, then leaving bounds respawns at the saved gate',()=>{
  const f=cross(fresh(),gates[0])
  f.p.y=.41;f.v.y=-15;simulate(f,STEP)
  assert.ok(f.p.y>.3 && f.v.y>=0);assert.equal(f.crashes,1)
  f.p.x=700;simulate(f,STEP)
  assert.ok(f.p.equals(gates[0].p));assert.equal(f.speed,0);assert.equal(f.combo,0)
  assert.equal(f.target,gates[1])
})

test('Ghost interpolates positions and normalized orientation without mutating samples',()=>{
  const data=[[0,0,0,0,0,0,0,1,100,0,0,0],[.05,1,2,3,0,1,0,0,120,100,1,1]]
  const original=structuredClone(data),p=new Vector3(),q=new Quaternion()
  playback(data,.025,p,q)
  assert.deepEqual(p.toArray(),[.5,1,1.5]);close(q.y,Math.SQRT1_2);close(q.length(),1)
  assert.deepEqual(data,original)
  assert.equal(playback([],1,p,q),undefined)
})

test('Ghost does not fly across a respawn discontinuity and clamps at the last frame',()=>{
  const data=[[0,0,8,0,0,0,0,1,300,0,0,0],[.05,180,8,0,0,0,0,1,0,400,2,0]]
  const p=new Vector3(),q=new Quaternion()
  playback(data,.025,p,q);assert.equal(p.x,0)
  for(const t of [.05,2]){
    const end=playback(data,t,p,q)
    assert.equal(end[9],400);assert.equal(p.x,180)
  }
})

test('Telemetry samples at 20 Hz are repeatable across 70 seconds, free flight stays bounded',()=>{
  const f=simulate(fresh(),70),again=simulate(fresh(),70)
  assert.equal(f.trail.length,1400);assert.deepEqual(f.trail,again.trail)
  const free=simulate(fresh({free:true}),126)
  assert.ok(free.trail.length<=2400 && free.trail.at(-1)[0]>125)
})

test('A full Acro race with mixed inputs keeps finite transforms, speed, energy and scores',()=>{
  const f=fresh({acro:true,weather:'rain'});f.p.y=35
  for(let i=0;i<70/STEP;i++){
    const t=i*STEP
    f.step(STEP,{forward:Math.cos(t*.5),turn:Math.sin(t*1.3),side:Math.sin(t),lift:Math.cos(t*.32),boost:t%5<1})
    assert.ok(Number.isFinite(f.p.lengthSq()) && f.speed<=78.00001)
    assert.ok(f.energy>=0 && f.energy<=100 && Number.isSafeInteger(f.score))
    close(f.q.length(),1)
  }
})

test('An inverted dive into the river cannot teleport a drone to the bank',()=>{
  const f=fresh({acro:true});f.p.set(0,.4,120);f.v.y=-69
  f.q.setFromAxisAngle(new Vector3(0,0,1),Math.PI)
  simulate(f,STEP,{lift:-1})
  assert.ok(Math.abs(f.p.x)<.1 && f.p.y>0 && f.v.y>=0)
  assert.equal(f.crashes,1)
})

test('An exact intermediate ghost timestamp picks the new checkpoint and score',()=>{
  const frames=[
    [0,0,8,0,0,0,0,1,300,0,0,0],
    [.05,180,8,0,0,0,0,1,0,400,2,0],
    [.1,181,8,0,0,0,0,1,10,420,2,0]
  ]
  const p=new Vector3(),q=new Quaternion()
  const sample=playback(frames,.05,p,q)
  assert.equal(sample[9],400);assert.equal(p.x,180)
})

test('Scenic flight ignores virtual gates, combo and automatic heading correction',()=>{
  const guided=simulate(fresh({free:true}),15,{forward:1})
  const raw=simulate(fresh({free:true,assist:false}),15,{forward:1})
  close(guided.p.distanceTo(raw.p),0)
  assert.equal(guided.passed+guided.missed+guided.score+guided.combo,0)
})

test('Respawn after multiple misses reacquires the gate immediately following the checkpoint',()=>{
 const f=fresh();cross(f,gates[4]);f.index=11
 const before=f.score
 f.respawn()
 assert.equal(f.index,5);assert.equal(f.score,before)
 close(f.p.distanceTo(gates[4].p),0);assert.ok(f.target.p.distanceTo(f.p)<90)
})

test('Timed Acro cannot farm gold by spinning off course or repeatedly respawning',()=>{
 for(const scale of [1,1.6]){
   const f=new Flight(new CityGrid(),undefined,'sky')
   Object.assign(f,{acro:true,rateScale:scale,weather:'dusk'})
   for(let i=0;i<7;i++){
     simulate(f,10,{forward:1,turn:1,side:1,lift:1,boost:true})
     f.respawn()
   }
   assert.equal(f.passed,0);assert.ok(f.stunts<=1);assert.ok(f.score<6000)
 }
})
test('Trick credit refreshes on a gate only, expires and cancels after an impact or miss',()=>{
 const f=fresh(),trick=()=>f.awardTrick('roll',350)
 trick();trick();assert.equal(f.stunts,1)
 cross(f,gates[0]);trick();trick();trick();assert.equal(f.stunts,3)
 f.time+=4.31;trick();assert.equal(f.stunts,3)
 cross(f,gates[1]);f.respawn();trick();assert.equal(f.stunts,3)
 cross(f,gates[2]);f.p.copy(f.target.p).addScaledVector(f.target.n,24)
 f.prev.copy(f.p);f.gateStep();trick();assert.equal(f.stunts,3)
 cross(f,gates[4]);f.grace=0;f.p.set(0,.12,0);f.v.y=-6
 f.collide(STEP);trick();assert.equal(f.stunts,3)
 cross(f,gates[5]);trick();assert.equal(f.stunts,4)
})

test('Partial analogue reverse is progressive and a light brake does not disable drag',()=>{
 const reverse=amount=>simulate(fresh(),2,{forward:-amount}).speed
 assert.ok(reverse(.02)<1&&reverse(.5)>reverse(.02)&&reverse(.5)<reverse(1))
 const stop=amount=>{
   const f=fresh();f.v.z=-20
   return simulate(f,.25,{forward:-amount}).speed
 }
 assert.ok(stop(.02)<stop(0)&&stop(1)<stop(.02))
})
test('Late events after the last sample appear in playback without changing old ghost data',()=>{
 const row=[69.958,0,0,0,0,0,0,1,50,100,1]
 const rec={score:420,marks:[[69.958333,100],[69.966667,120],[69.99999,200]]}
 assert.equal(scoreAt(rec,69.96,row),100)
 assert.equal(scoreAt(rec,69.98,row),220)
 assert.equal(scoreAt(rec,70,row),420)
 assert.equal(scoreAt({...rec,marks:[]},70,row),420)
 assert.equal(row[9],100)
})
