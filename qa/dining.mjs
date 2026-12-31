// Start from the real atlas. Send one forward command through both doors
// without any simulated pilot assistance, position edits, or clock changes.
import {launch} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const phone=process.argv.includes('--touch')
const out='.tools/art22/'+(phone?'meal-touch':'meal-key')+'/'
mkdirSync(out,{recursive:true})
process.env.NF_PROFILE=phone?'mealMobile':'mealKeyboard'
const {page,ctx}=await launch(phone?{width:852,height:393}:{width:1440,height:900},{hasTouch:phone,isMobile:phone,offline:true})
const errors=[]
page.setDefaultTimeout(18000)
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const click=s=>phone?page.locator(s+':visible').first().tap():page.locator(s+':visible').first().click()
const photo=id=>page.screenshot({path:out+id+'.jpg',quality:94,type:'jpeg',scale:'css'})
const mode=m=>page.waitForFunction(m=>window.nf?.mode===m,m)
try{
 await page.goto(pathToFileURL(resolve(process.env.NF_HTML||'game/NightFlight70.html')).href+'#qa')
 await page.waitForFunction(()=>window.nf?.mode==='menu')
 await page.evaluate(()=>localStorage.clear());await page.reload()
 await mode('menu')
 if(phone)await click('[data-action=atlas-open]')
 else await page.keyboard.press('k')
 await mode('atlas')
 await click('[data-action=atlas-pick0]')
 await click('[data-action=atlas-point5]')
 assert.equal(await page.evaluate(()=>nf.atlas.spot?.[0]),'六食堂')
 await page.waitForTimeout(460);await photo('atlas')
 await click('[data-action=atlas-free]')
 await mode('play');await page.waitForFunction(()=>nf.flight.holding)
 // Change speed using the actual controls. Standard gear is intentionally also tested.
 if(!phone){
  await page.keyboard.press('n')
  await page.keyboard.press('n')
  await page.waitForFunction(()=>nf.flight.gear==='cine')
 }
 const log=[]
 const state=()=>page.evaluate(()=>{
  const f=nf.flight
  return {pos:f.p.toArray(),y:f.p.y,z:f.p.z,time:f.time,gear:f.gear,miss:f.missed,crashes:f.crashes,resets:f.resets,speed:f.speed,stable:f.stable,holding:f.holding}
 })
 await page.waitForTimeout(710);await photo('approach')
 const start=await state();assert.ok(start.holding&&start.stable)
 log.push(start)
 const cdp=await ctx.newCDPSession(page)
 const right=await page.locator('[data-stick=right]').boundingBox()
 if(phone)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:2,x:right.x+right.width*.5,y:right.y+right.height*.046}]})
 else await page.keyboard.down('w')
 for(const [z,id] of [[-60,'front'],[-40,'hall'],[-19,'stalls'],[4,'exit'],[18,'garden'],[39,'court'],[62,'crossing'],[79,'south']]){
   await page.waitForFunction(z=>nf.flight.p.z>=z,z)
   log.push(await state());await photo(id)
 }
 if(phone)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 else await page.keyboard.up('w')
 await page.waitForFunction(()=>nf.flight.holding)
 log.push(await state());await photo('arrival')
 for(const row of log){
   assert.ok(row.stable)
   assert.deepEqual([row.crashes,row.resets,row.miss],[0,0,0])
   assert.ok(Math.abs(row.y-start.y)<.025)
 }
 assert.ok(log.at(-1).z>80)
 assert.deepEqual(errors,[])
 console.log(phone?'Touch':'Keyboard',start.gear,log.length,'checkpoints; past the teaching gallery',log.at(-1).pos,'OK')
 writeFileSync(out+'trip.json',JSON.stringify(log,null,2))
}finally{await ctx.close()}
