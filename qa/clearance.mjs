// Verify routes and resets against collision envelopes from the packaged game.
// Includes the 69.96–70.00s interval after the final 20Hz ghost sample.
import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {courses} from '../src/courses.js'
import {Flight,CityGrid,STEP} from '../src/flight.js'
import {blueprints,compilePlan,packPlan,unpackPlan} from '../src/blueprint.js'
import {tutor} from '../src/rivals.js'
import {routePilot} from './route-pilot.mjs'

const dir=process.argv[2]||'.tools/clearance'
mkdirSync(dir,{recursive:true})
const {page,ctx}=await launch({width:1366,height:768},{offline:true})
const report={laps:[],templates:[],checkpoints:0,errors:[]}
page.on('pageerror',e=>report.errors.push(e.message))
try{
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await page.waitForFunction(()=>window.nf?.world?.cine?.frames>4)
 const boxes=await page.evaluate(()=>Array.from(new Set([...nf.world.grid.cells.values()].flat())))
 report.boxes=boxes.length
 const grid=new CityGrid()
 for(const o of boxes)grid.box((o.x0+o.x1)/2,(o.y0+o.y1)/2,(o.z0+o.z1)/2,o.x1-o.x0,o.y1-o.y0,o.z1-o.z0,o.kind)
 assert.ok(boxes.length>4000)
 await page.addScriptTag({content:'window.pilot='+routePilot.toString()})
 report.lastEvent=await page.evaluate(()=>{
    nf.settings.autoClip=false;nf.start('race',{course:'classic',weather:'clear',acro:false})
    nf.set('play')
    for(let n=0;n<8400;n++)nf.simulate(1/120,n<67?{forward:0,side:0,turn:0,lift:0,boost:false}:pilot(nf.flight))
    const {score,trail,marks}=nf.summary
    nf.action('replay');nf.action('playPause');nf.studio.seek(70);nf.draw(0)
    return {time:marks.at(-1)[0],last:trail.at(-1)[9],score,replay:nf.world.movie.score,ui:Number(document.querySelector('#playbackScore').textContent)}
 })
 console.log(report.lastEvent)
 assert.ok(report.lastEvent.last<report.lastEvent.score)
 assert.equal(report.lastEvent.score,report.lastEvent.ui)
 assert.equal(report.lastEvent.score,report.lastEvent.replay)
 await page.screenshot({path:dir+'/finish.jpg',quality:90})
 for(const c of courses){
   for(const gate of c.allGates){
     const f=new Flight(grid,undefined,c.id)
     f.checkpoint=gate;f.respawn()
     for(let i=0;i<576&&!f.passed;i++)f.step(STEP,routePilot(f,gate.hidden?'purple':'main'))
     assert.ok(f.passed>0,c.id+' checkpoint '+gate.i)
     report.checkpoints++
   }
   for(const lane of ['main','purple'])for(const weather of ['clear','rain','mist','dusk']){
     const f=new Flight(grid,undefined,c.id)
     f.weather=weather
     for(let i=0;i<16800&&!f.lap;i++)f.step(STEP,routePilot(f,lane))
     const result={id:c.id,lane,weather,passed:f.passed,crashes:f.crashes,missed:f.missed,hidden:f.secrets}
     report.laps.push(result)
     assert.equal(f.passed,c.gates.length,JSON.stringify(result))
     assert.equal(f.missed+f.crashes,0,JSON.stringify(result))
   }
 }
 for(const plan of blueprints){
   const {course,problems}=compilePlan(unpackPlan(packPlan(plan)),grid)
   const f=new Flight(grid,undefined,course.id,course)
   f.weather=plan.weather
   for(let i=0;i<22000&&!f.lap;i++)f.step(STEP,tutor(f))
   const result={name:plan.name,passed:f.passed,missed:f.missed,crashes:f.crashes,errors:[...problems.values()]}
   report.templates.push(result)
   assert.equal(f.passed,plan.points.length,JSON.stringify(result))
   assert.equal(f.crashes+f.missed+problems.size,0,JSON.stringify(result))
 }
 assert.deepEqual(report.errors,[])
 console.log('PASS',report.boxes,'boxes',report.checkpoints,'resets',report.laps.length,'laps',report.templates.length,'templates')
}catch(e){
 report.errors.push(e.message);throw e
}finally{
 writeFileSync(dir+'/report.json',JSON.stringify(report,null,2)+'\n')
 await ctx.close()
}
