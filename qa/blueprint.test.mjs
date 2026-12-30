import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Flight,CityGrid,STEP} from '../src/flight.js'
import {tutor} from '../src/rivals.js'
import {blueprints,climates,compilePlan,copyPlan,packPlan,unpackPlan,parseRouteLink,routeLink,cleanName} from '../src/blueprint.js'
test('The eight route templates have compact, lossless, bounded invitation links',()=>{
 assert.equal(blueprints.length,8)
 for(const plan of blueprints){
   assert.deepEqual(unpackPlan(packPlan(plan)),plan)
   const u=new URL(routeLink(plan,8214))
   assert.ok(u.href.length<=725)
   assert.deepEqual(parseRouteLink(u.hash),{plan,score:8214})
 }
})
test('All workshop circuits are closed and flyable through 32 conditions on clear ground',()=>{
 const grid=new CityGrid()
 for(const plan of blueprints)for(const w of climates){
   const {course,problems,rims}=compilePlan(plan,grid)
   assert.equal(problems.size,0)
   assert.equal(rims.size,0)
   const f=new Flight(grid,undefined,'workshop',course)
   f.weather=w
   for(let j=0;j<20000&&f.lap<1;j++)f.step(STEP,tutor(f))
   assert.ok(f.cleanLap&&f.passed===plan.points.length)
 }
})
test('Course validation checks the middle of the closing leg and invalid corners',()=>{
 const plan=copyPlan(blueprints[0]),grid=new CityGrid()
 const first=plan.points[0],last=plan.points.at(-1)
 const mid=first.map((v,j)=>(v+last[j])/2)
 grid.box(mid[0],mid[1],mid[2],1,2,2)
 assert.ok(compilePlan(plan,grid).problems.has(0))
 plan.points[3]=plan.points[4].slice()
 const next=compilePlan(plan,grid)
 assert.ok(next.problems.has(4))
 assert.ok(next.course.gates.every(g=>g.n.toArray().every(Number.isFinite)))
})
test('Names, coordinates, lengths and malformed fragments cannot escape the bounded route format',()=>{
 const plan=copyPlan(blueprints[0])
 plan.name='<a href=\'\'>夜航 猫</a>'
 const safe=unpackPlan(packPlan(plan))
 assert.ok(!/[<>="']/.test(safe.name))
 assert.equal(cleanName('>\u200B\n'), '我的航线')
 const code=packPlan(plan)
 for(const fragment of ['#run/'+code+'/99999999','#run/'+code+'?wow','#run/'+code.slice(1),'#run/'+code+'/2/3','#run/'+('_'.repeat(755))]){
   assert.equal(parseRouteLink(fragment),null)
 }
 for(const value of [NaN,Infinity,.123,-99999,665,32000]){
   plan.points[3][0]=value
   assert.throws(()=>packPlan(plan))
 }
 assert.throws(()=>packPlan({...blueprints[0],points:[]}))
 assert.throws(()=>packPlan({...blueprints[0],weather:'__proto__'}))
})
