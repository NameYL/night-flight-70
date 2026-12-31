// Exercise real local album links without exposing the QA interface in
// the normal boot path. Continue through free flight and the return menu.
import {campuses} from '../src/courses.js'
import {launch} from './browser.mjs'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const out='.tools/art22/deeplinks/'
mkdirSync(out,{recursive:true})
process.env.NF_PROFILE='artLinks'
const {page,ctx}=await launch({width:1392,height:856},{offline:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const url=pathToFileURL(resolve(process.env.NF_HTML||'game/NightFlight70.html')).href
const shot=name=>page.screenshot({path:out+name+'.jpg',type:'jpeg',quality:94})
const look=async id=>{
  await page.waitForTimeout(395)
  if(id)await shot(id)
}
page.setDefaultTimeout(12500)
try{
 await page.goto(url)
 await page.locator('[data-action=atlas-open]:visible').first().waitFor()
 await page.evaluate(()=>localStorage.clear())
 await page.goto(url+'#campus/xipu/6')
 await page.reload()
 const spot=page.locator('#atlas .atlasStops [aria-pressed=true]')
 await spot.waitFor()
 assert.equal(await spot.textContent(),'六食堂')
 await look('dining')
 await page.locator('[data-action=atlas-free]').click()
 await page.locator('#hud [data-action=pause]:visible').first().waitFor()
 await look('in-game')
 await page.goto(url+'#campus/emei/1')
 assert.equal(await page.locator('#atlas:visible').count(),0,'A running flight must continue')
 await page.keyboard.press('Escape')
 await page.locator('#card [data-action=atlas-open]:visible').first().click()
 await page.locator('[data-action=atlas-exit]:visible').click()
 await page.locator('[data-action=atlas-open]:visible').first().waitFor()
 for(const campus of campuses)for(let i=5;i>=0;i--){
   const id=campus.id+'-'+(i+1)
   await page.goto(url+'#campus/'+campus.id+'/'+(i+1))
   await spot.waitFor()
   assert.equal(await spot.textContent(),campus.scenes[i][0])
   assert.equal(await page.locator('#atlas h1').textContent(),campus.name)
   assert.equal(await page.evaluate(()=>window.nf),undefined)
   if(i===5)await look(id)
   await page.locator('[data-action=atlas-exit]:visible').click()
   await page.locator('[data-action=atlas-open]:visible').first().waitFor()
 }
 for(const bad of ['xipu/8','xipu/0','xipu/1/','test/4','xipu/1?param']){
   await page.goto(url+'#campus/'+bad)
   await page.waitForTimeout(110)
   assert.equal(await page.locator('#atlas:visible').count(),0)
 }
 assert.deepEqual(errors,[])
 console.log('All 24 local views opened, dining flight and exit passed, five invalid links ignored.')
}finally{await ctx.close()}
