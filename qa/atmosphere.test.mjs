import {test} from 'node:test'
import assert from 'node:assert/strict'
import {atmosphere,startClock,stepClock} from '../src/atmosphere.js'
import {Flight,STEP,CityGrid} from '../src/flight.js'
const names=['dusk','clear','rain','mist']
test('Sky weights sum to one, are continuous and loop correctly for all starting presets',()=>{
 for(const start of names){
   let prev=atmosphere(start,0)
   assert.equal(prev[start],1)
   for(let t=0;t<=240;t+=.01){
     const sky=atmosphere(start,t)
     assert.equal(names.reduce((s,k)=>s+sky[k],0),1)
     for(const k of names)assert.ok(Math.abs(prev[k]-sky[k])<.001)
     prev=sky
   }
   assert.deepEqual(atmosphere(start,0),atmosphere(start,240))
 }
})
test('Races use fixed conditions. Enabling a cycle midway in free flight starts from the selected weather.',()=>{
 const f=new Flight(new CityGrid())
 f.weather='rain'
 startClock(f,true)
 assert.equal(f.clock,null)
 f.free=true
 f.time=41.3
 startClock(f,true)
 f.time+=46
 stepClock(f)
 assert.ok(Math.abs(f.sky.rain-.5)<1e-6&&Math.abs(f.sky.mist-.5)<1e-6)
 f.time+=14;stepClock(f)
 assert.equal(f.weather,'mist')
 startClock(f,false)
 f.time+=128;stepClock(f)
 assert.equal(f.weather,'mist')
 assert.equal(f.sky,null)
})
test('Dynamic rain affects thrust and wind like fixed rain when the sky is fully wet',()=>{
 const a=new Flight(new CityGrid()),b=new Flight(new CityGrid())
 for(const f of [a,b]){
   f.free=true;f.weather='rain'
   startClock(f,f===a)
   for(let i=0;i<240;i++)f.step(STEP,{forward:1,lift:0,side:0,turn:0,boost:false})
 }
 assert.ok(a.p.distanceTo(b.p)<1e-7)
})
