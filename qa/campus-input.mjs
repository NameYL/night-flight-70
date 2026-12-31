// Fly a human-style line on each map using only keyboard events. No pilot,
// injected physics inputs, teleporting or test mode control of the drone.
import assert from 'node:assert/strict'
import {launch} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
const out='.tools/local21/'
mkdirSync(out,{recursive:true})
process.env.NF_PROFILE='campusKeyboard'
const {ctx,page}=await launch({width:1440,height:900},{offline:true})
const errors=[],rows=[]
const key=k=>page.keyboard.press(k)
const hit=s=>page.locator(s+':visible').first().click()
const mode=id=>page.waitForFunction(id=>nf.mode===id,id)
const hover=()=>page.waitForFunction(()=>nf.flight.holding)
const pos=()=>page.evaluate(()=>nf.flight.p.toArray())
const check=async()=>assert.deepEqual(await page.evaluate(()=>{
 const f=nf.flight
 return [f.stable,f.assisted,f.crashes,f.resets,f.missed]
}),[true,false,0,0,0])
page.setDefaultTimeout(12000)
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,256))})
try{
 const url=pathToFileURL(resolve('game/NightFlight70.html')).href
 await page.goto(url+'#qa')
 await page.waitForFunction(()=>window.nf?.mode==='menu')
 await page.evaluate(()=>localStorage.clear())
 await page.reload();await page.waitForFunction(()=>window.nf?.mode==='menu')
 await key('k');await mode('atlas')
 for(const id of ['xipu','emei','east','tangshan']){
   if(id!=='xipu')await key('ArrowRight')
   assert.equal(await page.evaluate(()=>nf.atlas.route.id),id)
   const spots=[]
   const count=await page.evaluate(()=>nf.atlas.route.scenes.length)
   for(let n=0;n<count;n++){
     await hit('[data-action=atlas-point'+n+']')
     await key('Enter')
     await mode('play');await hover()
     const actual=await page.evaluate(()=>[nf.flight.course.id,nf.flight.home.at,nf.flight.p.toArray(),nf.flight.gimbal])
     assert.deepEqual(actual[1],actual[2])
     assert.equal(actual[0],id)
     await check()
     spots.push(actual)
     if(n===4&&['east','tangshan'].includes(id)){
       await page.waitForFunction(()=>nf.flight.time>7.4)
       const before=await pos()
       await key('Escape');await mode('pause')
       await hit('[data-action=roamReplay]');await mode('replay')
       assert.ok(await page.evaluate(()=>nf.flight.station&&nf.world.campus.train&&nf.replay.rec.roam))
       await page.waitForFunction(()=>nf.replay.t>2)
       await key('Escape');await mode('pause')
       assert.deepEqual(await pos(),before)
       await key('Escape');await mode('play')
     }
     await key('m');await mode('atlas')
   }
   await key('Space');await mode('count')
   await page.keyboard.down('w')
   await page.waitForFunction(()=>nf.flight.passed>=1)
   await page.keyboard.up('w')
   const at=await pos()
   await hover()
   const held=await pos()
   const stop=Math.hypot(...held.map((x,i)=>x-at[i]))
   assert.ok(stop>=6&&stop<10,'Standard gear braking distance '+stop)
   assert.equal(held[1],at[1])
   await page.keyboard.down('e')
   await page.waitForFunction(()=>nf.flight.yaw<-.42)
   await page.keyboard.up('e')
   await hover()
   const turned=await pos()
   assert.ok(Math.hypot(...held.map((x,i)=>x-turned[i]))<.03)
   await page.keyboard.down('d')
   await page.waitForFunction(()=>nf.flight.speed>4)
   await page.keyboard.up('d')
   await hover();await check()
   assert.equal((await pos())[1],held[1])
   rows.push({id,spots,stop})
   console.log(id,count,'hovering starts; first gate, turn, strafe. Braking distance',stop.toFixed(2),'m')
   await key('Escape');await mode('pause')
   await hit('[data-action=atlas-open]');await mode('atlas')
 }
 assert.deepEqual(errors,[])
 writeFileSync(out+'manual.json',JSON.stringify(rows,null,2))
}finally{await ctx.close()}
