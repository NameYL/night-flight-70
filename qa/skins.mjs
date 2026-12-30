import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const dir=process.argv[2]||'.tools/skins'
mkdirSync(dir,{recursive:true})
const {ctx,page}=await launch({width:1512,height:982},{deviceScaleFactor:1.5})
const errors=[],external=[],stats={}
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())})
const wait=ms=>page.waitForTimeout(ms)
const click=a=>page.locator('[data-action="'+a+'"]:visible').first().click()
const choose=i=>page.locator('[data-livery="'+i+'"]').click()
const key=k=>page.keyboard.press(k)
const shot=async name=>{
  await wait(350)
  await page.screenshot({path:dir+'/skin-'+name+'.jpg',quality:93,scale:'css'})
}
const mode=m=>page.waitForFunction(m=>window.nf?.mode===m,m,{timeout:10000})
const equipped=()=>page.evaluate(()=>nf.world.ship.skin.id)
const fps=async (name,n=125)=>{
 stats[name]=await page.evaluate(async n=>{
   const times=[]
   for(let i=0;i<n;i++)times.push(await new Promise(requestAnimationFrame))
   const dt=times.slice(1).map((v,i)=>v-times[i]).sort((a,b)=>a-b)
   const c=nf.world.cine
   const gl=c.r.getContext()
   return {fps:+(1000*(n-1)/(times.at(-1)-times[0])).toFixed(1),p95:+dt[Math.floor(dt.length*.95)].toFixed(2),
     size:[c.r.domElement.width,c.r.domElement.height],calls:c.r.info.render.calls,triangles:c.r.info.render.triangles,
     ...c.r.info.memory,renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||gl.RENDERER)}
 },n)
 console.log(name,stats[name])
}
try{
 await ctx.setOffline(true)
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await mode('menu')
 await page.evaluate(()=>{Object.assign(nf.settings,{skin:'classic',weather:'clear',third:false,quality:'auto',acro:false});nf.apply()})
 await wait(850)
 await shot('menu')
 await click('hangar')
 await mode('hangar')
 assert.equal(await page.locator('[data-livery]').count(),16)
 for(let i=0;i<16;i++){
   await choose(i)
   assert.equal(await page.evaluate(()=>nf.world.ship.skin.index),i)
   if(i===5)await shot('firebird')
   if(i===6)await shot('panda')
   if(i===7)await shot('hotpot')
   if(i===11)await shot('void')
   if(i===14)await shot('jelly')
 }
 await key('Escape')
 assert.equal(await equipped(),'classic')
 await key('g')
 await key('ArrowRight')
 await key('ArrowDown')
 assert.equal(await equipped(),'phoenix')
 await key('Space')
 await shot('boost')
 await key('Enter')
 await mode('menu')
 await page.reload()
 await mode('menu')
 assert.equal(await equipped(),'phoenix')
 await wait(800);await shot('wings')
 await key('g')
 await page.locator('[data-series="2"]').click()
 assert.equal(await page.locator('[data-livery]').count(),5)
 await choose(8)
 await page.mouse.move(1020,386);await page.mouse.down();await page.mouse.move(1090,395);await page.mouse.up()
 await shot('duck')
 await click('equip')
 await click('free');await key('v');await mode('play')
 await page.keyboard.down('w');await wait(700);await page.keyboard.down('Shift')
 await wait(270);await shot('flight')
 await fps('duckChase')
 await page.keyboard.up('w');await page.keyboard.up('Shift')
 await key('p');await mode('photo');await shot('photo')
 await key('Escape');await key('Escape');await click('menu')
 await key('g');await choose(14)
 await fps('medusaStudio')
 await page.setViewportSize({width:390,height:844});await shot('portrait')
 await page.setViewportSize({width:844,height:390});await shot('landscape')
 await key('Escape')
 await page.setViewportSize({width:390,height:844});await shot('phoneMenu')
 await page.setViewportSize({width:1512,height:982})
 await key('g')
 for(let cycle=0;cycle<2;cycle++){
   for(let i=0;i<16;i++)await page.evaluate(async i=>{
     nf.ui.hangar.preview(i)
     await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame)
   },i)
   stats['cycle'+cycle]=await page.evaluate(()=>({...nf.world.cine.r.info.memory}))
 }
 assert.deepEqual(stats.cycle0,stats.cycle1)
 await click('equip');await click('race');await page.keyboard.down('w')
 await mode('play');await wait(300)
 await fps('novaFpv')
 await key('v');await shot('race');await fps('novaChase')
 await page.keyboard.up('w')
 await page.evaluate(()=>{nf.tickCount=8398;nf.flight.time=69.99})
 await mode('replay');assert.equal(await equipped(),'nova')
 await key('Enter');await mode('result');await click('menu')
 await key('g');await choose(0);await click('equip')
 await page.evaluate(()=>{nf.studio.watch(nf.summary,'record',true)})
 assert.equal(await equipped(),'nova')
 await key('Escape')
 assert.equal(await equipped(),'classic')
 assert.equal(errors.length+external.length,0,JSON.stringify({errors,external}))
 writeFileSync(dir+'/skin-bench.json',JSON.stringify({viewport:[1512,982],deviceScaleFactor:1.5,offline:true,errors,external,stats},null,2)+'\n')
 console.log('Hangar PASS',stats.cycle1)
}finally{await ctx.close()}
