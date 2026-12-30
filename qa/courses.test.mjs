import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V} from 'three'
import {CityGrid,Flight,STEP} from '../src/flight.js'
import {courses,courseById,courseArea} from '../src/courses.js'
import {Logbook,dailyFlight,stampDate,report,medalOf,places} from '../src/pilots.js'
import {packGhost,unpackGhost,challengeLink,challengeFrom,bestMoment} from '../src/ghost.js'
import {routePilot} from './route-pilot.mjs'

const state=new Map()
globalThis.localStorage={getItem:key=>state.get(key)??null,setItem:(key,val)=>state.set(key,val)}
const grid=new CityGrid()
function simulate(f,t,branch='main',lap=false){
 let input
 for(let i=0;i<t*120;i++){
   if(i%2===0)input=routePilot(f,branch)
   f.step(STEP,input)
   if(lap&&f.lap>0)break
 }
 return f
}
function routeRun(c,weather,branch){
 const f=new Flight(grid,undefined,c.id)
 f.weather=weather
 return simulate(f,80,branch,true)
}
test('All gates have a nonzero aperture, forward plane and attainable next segment',()=>{
 assert.equal(courses.length,4)
 for(const c of courses){
   assert.ok(c.gates.length>=40&&c.length>2700&&c.splits.length===4)
   for(const g of c.allGates){
     assert.ok(g.r>=3&&g.r<=12&&Math.abs(g.n.length()-1)<.00001)
     assert.ok(courseArea(c.id,g.i));assert.ok(c.choices[g.i].includes(g))
     const next=c.choices[(g.i+1)%c.gates.length]
     for(const h of next){
       if(c.locked.has(h.i)&&h.hidden!==g.hidden)continue
       const d=h.p.clone().sub(g.p)
       assert.ok(d.dot(g.n)>5&&d.dot(h.n)>5,'backwards segment, '+c.id+' #'+g.i)
     }
   }
 }
})
for(const c of courses)test(c.name+' · Eight complete laps on main and optional lines across all weathers',()=>{
 for(const h of ['main','purple'])for(const w of ['clear','rain','mist','dusk']){
   const f=routeRun(c,w,h)
   const desc=[c.id,h,w].join(' ')
   assert.equal(f.passed,c.gates.length,desc)
   assert.equal(f.missed+f.crashes,0,desc)
   assert.equal(f.secrets,h==='main'?0:c.hidden.length,desc)
   assert.ok(f.cleanLap&&f.lap===1)
   assert.ok(f.distance>2600&&f.peak>46)
   assert.deepEqual(f.splits.map(s=>s.index),c.splits)
   assert.equal(f.score,f.marks.reduce((n,row)=>n+row[1],0))
 }
})
test('Practice restores energy, time, body, combo, split and telemetry consistently',()=>{
 const f=new Flight(grid,undefined,'sky')
 f.practice=true
 f.practiceAt(8)
 assert.equal(f.index,8)
 simulate(f,8)
 const expected={p:f.p.clone(),q:f.q.clone(),time:f.time,energy:f.energy,passed:f.passed,combo:f.combo,score:f.score}
 simulate(f,3)
 assert.ok(f.rewind())
 for(const k of ['time','passed','combo','energy','score'])assert.ok(Math.abs(f[k]-expected[k])<1e-6,k)
 assert.ok(f.p.distanceTo(expected.p)<1e-6);assert.ok(f.q.angleTo(expected.q)<1e-6)
 assert.ok(f.trail.at(-1)[0]<=f.time+.001&&f.marks.at(-1)[0]<=f.time+.001)
 simulate(f,67);assert.equal(f.sprint,false)
 assert.ok(f.trail.length<=2400&&f.history.length<=95)
 f.practice=false;assert.equal(f.rewind(),false)
})
test('Inverted gates earn a distinct award, resets break the precision chain',()=>{
 const f=new Flight(grid)
 f.q.setFromAxisAngle(new V(0,0,1),Math.PI)
 for(let i=0;i<3;i++){
  const g=f.target
  f.prev.copy(g.p).addScaledVector(g.n,-.12);f.p.copy(g.p).addScaledVector(g.n,.12)
  f.v.copy(g.n).multiplyScalar(24)
  f.gateStep()
 }
 assert.equal(f.inverted,3);assert.equal(f.bestStreak,3)
 assert.equal(f.marks.filter(m=>m[2]==='thread').length,1)
 f.respawn();assert.equal(f.streak+f.combo,0)
})
test('Free travel, stamp reward and resets cannot farm progression or move a ranked pilot',()=>{
 state.clear()
 const log=new Logbook(),f=new Flight(grid)
 for(const place of places){
   f.relocate(place);assert.deepEqual(f.p.toArray(),[0,8,120])
   f.free=true;f.relocate(place);assert.deepEqual(f.p.toArray(),place.at)
   f.p.setScalar(0);f.respawn();assert.deepEqual(f.p.toArray(),place.at)
   assert.ok(log.stamp(place.id));assert.equal(log.stamp(place.id),undefined)
   f.free=false;f.respawn()
 }
 assert.equal(log.book.xp,40*places.length);assert.ok(log.book.badges.includes('collector'));assert.ok(log.book.badges.includes('travel'));assert.ok(log.stamp('missing')===undefined)
})
test('Daily rotates at midnight UTC+8 and grants XP once per day',()=>{
 state.clear()
 const time=Date.UTC(2026,11,30,15,59,59,999)
 assert.equal(stampDate(time),'2026-12-30');assert.equal(stampDate(time+1),'2026-12-31')
 const challenge=dailyFlight(time),run=report(simulate(new Flight(grid,undefined,challenge.course.id),70),'classic')
 run[challenge.metric]=Math.max(run[challenge.metric],challenge.amount)
 const log=new Logbook()
 assert.ok(log.complete(run,challenge).firstDaily)
 assert.equal(log.complete(run,challenge).firstDaily,false)
 assert.equal(new Logbook().book.days,1)
 const next=dailyFlight(time+1)
 run[next.metric]=Math.max(run[next.metric],next.amount)
 assert.equal(log.complete(run,next).firstDaily,true)
 assert.equal(log.complete(run,challenge).firstDaily,false)
 assert.equal(log.book.days,2)
 assert.equal(log.book.daily.date,next.date)
})
test('Legacy PB stays intact, tracks persist independently and empty runs do not replace a PB',()=>{
 state.clear()
 const rec=report(simulate(new Flight(grid),70),'panda')
 delete rec.course;delete rec.medal;delete rec.peak;delete rec.splits
 rec.trail=rec.trail.map(s=>s.slice(0,13))
 const raw=JSON.stringify(rec);state.set('nf70.record',raw)
 const log=new Logbook()
 assert.equal(log.records.classic.medal,medalOf(courseById('classic'),rec.score))
 assert.equal(log.records.classic.skin,'panda');assert.ok(log.records.classic.peak>40)
 assert.equal(log.complete(report(new Flight(grid),'hotpot')).best,false)
 for(const c of courses.slice(1))assert.ok(log.complete(report(simulate(new Flight(grid,undefined,c.id),70),'koi')).best)
 assert.equal(state.get('nf70.record'),raw)
 const again=new Logbook()
 assert.ok(courses.every(c=>again.records[c.id].course===c.id&&again.records[c.id].score>0))
 assert.ok(again.book.badges.includes('king'))
 assert.ok(unpackGhost(packGhost(log.records.classic)))
})
test('Ghost files round-trip all four courses and reject malformed telemetry and executable markup',()=>{
 for(const c of courses){
   const r=report(simulate(new Flight(grid,undefined,c.id),70,'purple'),'classic')
   const raw=packGhost(r),guest=unpackGhost(raw)
   assert.equal(JSON.stringify(guest.trail)===JSON.stringify(r.trail),true)
   assert.equal(guest.score,r.score);assert.equal(guest.skin,'classic')
   assert.ok(bestMoment(guest.marks)>=0&&bestMoment(guest.marks)<=63)
   assert.equal(challengeFrom(new URL(challengeLink(guest)).hash).score,r.score)
   for(const alter of [s=>s.trail.pop(),s=>s.trail[0][1]=1e54,s=>s.trail[99][0]=0,s=>s.marks[0][2]='<b>',s=>s.skin='__proto__',s=>s.course='bad',s=>s.score=-1]){
     const v=JSON.parse(raw);alter(v)
     assert.throws(()=>unpackGhost(JSON.stringify(v)))
   }
 }
 assert.equal(challengeFrom('#fly/sky/dusk/acro/99&test'),undefined)
 assert.equal(challengeFrom('#fly/classic/toString/acro/99'),undefined)
})
