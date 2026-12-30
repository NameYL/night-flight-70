import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const test=process.argv[2]||'02-check',size=process.argv[3]?.split('x').map(Number)||[1440,900]
const dir=process.env.NF_REPORT_DIR||'reports'
mkdirSync(dir,{recursive:true})
const {ctx,page}=await launch({width:size[0],height:size[1]},(test.startsWith('05')||test.includes('retina'))?{deviceScaleFactor:2}:{})
const errors=[],stats=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const wait=n=>page.waitForTimeout(n),click=id=>page.locator('[data-action="'+id+'"]:visible').first().click({timeout:3500})
const key=k=>page.keyboard.press(k),mode=m=>page.waitForFunction(mode=>nf.mode===mode,m,{timeout:9000})
const snap=async tag=>{
 const state=await page.evaluate(()=>{let f=nf.flight;return [nf.mode,Math.round(f.time*100)/100,f.score,f.passed,f.crashes,f.p.toArray().map(n=>n.toFixed(1)),nf.fps,nf.world.cine.r.info.render.triangles]})
 console.log(tag,JSON.stringify(state))
 await page.screenshot({path:dir+'/'+test+'-'+tag+'.jpg',quality:94})
}
const bench=async (label,n=140)=>{
 const report=await page.evaluate(async n=>{
  const d=[],tri=[],calls=[],c=nf.world.cine,gl=c.r.getContext()
  let then=await new Promise(requestAnimationFrame)
  for(let i=0;i<n;i++){
    let now=await new Promise(requestAnimationFrame)
    d.push(now-then);then=now
    tri.push(c.r.info.render.triangles);calls.push(c.r.info.render.calls)
  }
  const avg=a=>a.reduce((s,v)=>s+v,0)/a.length,p=(x)=>+d[Math.floor(x*d.length)].toFixed(2)
  d.sort((a,b)=>a-b)
  return {renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight],quality:c.grade,scale:c.scale,weather:nf.settings.weather,n,fps:+(1000/avg(d)).toFixed(2),p50:p(.5),p95:p(.95),p99:p(.99),max:p(.9999),triangles:Math.round(avg(tri)),calls:Math.round(avg(calls)),audio:nf.sound.ctx?.state}
 },n)
 console.log(label,JSON.stringify(report));stats.push({label,...report})
}
try{
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await page.waitForFunction(()=>window.nf?.world?.cine?.frames>10,null,{timeout:10000})
 await wait(600)
 if(test.startsWith('02')){
   await snap('menu');await click('race');await mode('count');await wait(320);await snap('start')
   await page.keyboard.down('w');await mode('play');await wait(600)
   await bench('FPV',110);await snap('fpv');await key('v');await wait(380);await snap('third')
   await key('Escape');await mode('pause');await wait(300);await snap('pause')
   await page.keyboard.up('w');await click('settings');await wait(300);await snap('settings')
   await key('Escape');await click('photo');await wait(400);await snap('photo')
   const download=page.waitForEvent('download',{timeout:4500});await click('snap')
   const photo=await download;console.log('download',photo.suggestedFilename())
   await key('Escape');await click('resume');await wait(250);await key('Escape');await click('menu')
   await click('free');await mode('play');await wait(400);assert.equal(await page.evaluate(()=>nf.flight.free),true)
   await snap('free')
 }
 if(test.startsWith('03'))await (await import('./trial.mjs')).run({test,ctx,page,key,click,mode,wait,snap,bench,assert})
 if(test==='06-retina'){
   await ctx.setOffline(true)
   await page.evaluate(()=>{
     Object.assign(nf.settings,{weather:'clear',third:true,quality:'auto',acro:false,ghost:true})
     nf.apply()
   })
   await key('g');await page.locator('[data-livery="5"]').click();await click('equip')
   assert.equal(await page.evaluate(()=>nf.world.ship.skin.id),'phoenix')
   await (await import('./race.mjs')).run({test,ctx,page,key,click,mode,wait,snap,bench,assert})
 }
 if(test.startsWith('04'))await (await import('./race.mjs')).run({test,ctx,page,key,click,mode,wait,snap,bench,assert})
 if(test.startsWith('05'))await (await import('./release.mjs')).run({test,ctx,page,key,click,mode,wait,snap,bench,assert})
 if(errors.length)throw Error(errors.join('\n'))
 console.log('PASS',test)
}finally{
 writeFileSync(dir+'/'+test+'.json',JSON.stringify({test,viewport:size,stats,errors},null,2))
 await ctx.close()
}
