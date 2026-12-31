import test from 'node:test'
import assert from 'node:assert/strict'
import {CityGrid,Flight,STEP} from '../src/flight.js'
import {gears,cycleFlight} from '../src/mode2.js'
import {tutor} from '../src/rivals.js'
import {courses} from '../src/courses.js'
import {report,hydrated} from '../src/pilots.js'
import {packGhost,unpackGhost} from '../src/ghost.js'
const zero={turn:0,forward:0,lift:0,side:0,boost:false}
function drone(){
 const f=new Flight(new CityGrid())
 f.stable=f.free=true
 return f
}
function run(f,time,cmd={}){
 for(let i=0;i<Math.round(time/STEP);i++)f.step(STEP,{...zero,...cmd})
}
test('Mode 2 locks position and altitude in every climate, including while yawing',()=>{
 for(const weather of ['clear','dusk','mist','rain']){
   const f=drone(),p=f.p.clone()
   f.weather=weather;run(f,30)
   run(f,.95,{turn:1});run(f,3)
   assert.ok(f.holding&&f.p.distanceTo(p)<1e-6&&f.yaw< -1.45&&f.rate.length()<1e-5)
   run(f,2,{forward:.55})
   assert.ok(f.v.x>13&&Math.abs(f.v.z)<2&&f.p.y===p.y)
 }
})
test('Mode 2 responds proportionally in both directions, yaw is not tied to strafe',()=>{
 for(const axis of ['side','forward','lift']){
   for(const sign of [-1,1]){
     const f=drone();f.p.y=45
     run(f,2,{[axis]:.4*sign})
     const speed=axis==='lift'?8:26
     const actual=axis==='lift'?f.v.y:axis==='side'?f.v.x:-f.v.z
     assert.ok(Math.abs(actual-speed*.4*sign)<.11)
     assert.equal(f.yaw,0)
     if(axis!=='lift')assert.equal(f.p.y,45)
     run(f,2)
     const p=f.p.clone();run(f,20)
     assert.ok(f.p.distanceTo(p)<.0001)
   }
 }
})
test('Three speed profiles cap diagonals, stop predictably, and cannot boost from neutral',()=>{
 for(const gear of gears){
   const f=drone();f.gear=gear.id
   run(f,1,{boost:true})
   assert.ok(!f.boost&&f.energy===100&&f.holding)
   run(f,4,{forward:1,side:1})
   assert.ok(Math.abs(f.speed-gear.speed)<.11)
   const x=f.p.clone()
   run(f,1.6)
   assert.ok(f.speed<.01&&f.p.distanceTo(x)<gear.speed**2/(2*gear.brake)+.6)
 }
})
test('Soft descent does not bounce or silently cross a wall',()=>{
 const f=drone()
 run(f,5,{lift:-1});assert.ok(f.p.y>=.7&&f.p.y<.74&&!f.crashes)
 f.grid.box(0,5,95,35,12,2)
 run(f,2,{forward:1});assert.ok(f.p.z>=96&&f.crashes)
 run(f,2);assert.ok(f.holding)
})
test('Flight selectors keep the three control schemes distinct',()=>{
 const mode={acro:false,stable:true}
 cycleFlight(mode);assert.deepEqual(mode,{acro:true,stable:false})
 cycleFlight(mode);assert.deepEqual(mode,{acro:false,stable:false})
 cycleFlight(mode);assert.deepEqual(mode,{acro:false,stable:true})
})
test('Teaching line and ghost files preserve Mode 2 without changing legacy records',()=>{
 for(const course of courses){
   const f=new Flight(new CityGrid(),undefined,course.id);f.stable=true
   for(let i=0;i<8400;i++)f.step(STEP,tutor(f))
   assert.ok(f.passed>=19&&!f.missed&&!f.crashes)
   const rec=report(f,'classic')
   assert.equal(unpackGhost(packGhost(rec)).stable,true)
   delete rec.stable
   assert.equal(hydrated(rec,course.id).stable,false)
 }
})
