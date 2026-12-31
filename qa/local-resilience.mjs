// Repeated campus changes, real WebGL context restoration, and 2.0 settings import.
import assert from 'node:assert/strict'
import {launch} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
const out='.tools/local21/'
mkdirSync(out,{recursive:true})
process.env.NF_PROFILE='localResilience'
const {page,ctx}=await launch({width:1152,height:720})
const logs=[],errors=[],sample=()=>page.evaluate(()=>{
 const w=nf.world,c=w.cine
 return {id:w.campus?.id||'city',...c.r.info.memory,programs:c.r.info.programs.length,
    children:c.scene.children.length,draws:c.frames,city:w.grid===w.cityGrid,water:c.water.visible}
})
page.setDefaultTimeout(16000)
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
const mode=a=>page.waitForFunction(v=>nf.mode===v,a)
const key=k=>page.keyboard.press(k)
const frames=async n=>{
 const start=await page.evaluate(()=>nf.world.cine.frames)
 await page.waitForFunction(([a,b])=>nf.world.cine.frames>=a+b,[start,n])
}
try{
 await ctx.setOffline(true)
 const path=pathToFileURL(resolve('game/NightFlight70.html')).href
 await page.goto(path+'#qa')
 await page.waitForFunction(()=>window.nf?.mode==='menu')
 await page.evaluate(()=>{
   localStorage.clear()
   localStorage.setItem('nf70.prefs',JSON.stringify({acro:true,acroRate:127,master:30,skin:'classic',weather:'rain',course:'sky'}))
   localStorage.setItem('nf70.keys',JSON.stringify({up:'KeyU'}))
 })
 await page.reload()
 await page.waitForFunction(()=>window.nf?.mode==='menu')
 assert.deepEqual(await page.evaluate(()=>{
   const s=nf.settings
   return [s.stable,s.acro,s.acroRate,s.master,s.weather,s.course,nf.keys.up,s.gear]
 }),[true,false,127,30,'rain','sky','KeyU','normal'])
 for(let round=0;round<8;round++){
   await key('k');await mode('atlas')
   if(round)await key('ArrowRight') // the previous selection was Tangshan
   for(let i=0;i<4;i++){
     if(i)await key('ArrowRight')
     await frames(6)
     const p=await sample()
     assert.equal(p.id,['xipu','emei','east','tangshan'][i])
     assert.equal(p.city,false)
     assert.equal(p.water,i<2)
     logs.push(p)
   }
   await key('Escape');await mode('menu');await frames(8)
   const city=await sample()
   logs.push(city);console.log('Round',round+1,city)
   assert.ok(city.city&&city.water)
 }
 const cities=logs.filter(l=>l.city).slice(2)
 for(const key of ['geometries','textures','children','programs']){
   const values=cities.map(l=>l[key])
   assert.ok(Math.max(...values)-Math.min(...values)<=2,key+' growth '+values)
 }
 await key('k');await mode('atlas');await key('ArrowRight');await key('ArrowRight');await key('ArrowUp');await key('Enter')
 await mode('play');await page.waitForFunction(()=>nf.flight.holding)
 const before=await page.evaluate(()=>[nf.flight.course.id,...nf.flight.p.toArray()])
 const t=Date.now()
 await page.evaluate(()=>{
   const ext=nf.world.cine.r.getContext().getExtension('WEBGL_lose_context')
   if(!ext)throw Error('WebGL recovery unsupported')
   ext.loseContext();setTimeout(()=>ext.restoreContext(),500)
 })
 await page.waitForFunction(()=>nf.gpuLost&&!document.getElementById('reconnecting').hidden)
 await mode('pause');await key('Escape')
 await page.waitForFunction(()=>!nf.gpuLost&&document.getElementById('reconnecting').hidden)
 await frames(10)
 assert.equal(await page.evaluate(()=>nf.mode),'pause')
 assert.deepEqual(await page.evaluate(()=>[nf.flight.course.id,...nf.flight.p.toArray()]),before)
 await key('Escape');await mode('play')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>nf.flight.speed>6)
 await page.keyboard.up('w')
 await page.waitForFunction(()=>nf.flight.holding)
 const after=await sample()
 assert.equal(after.id,'emei')
 await page.screenshot({path:out+'loss-recovered.jpg',type:'jpeg',quality:90})
 assert.deepEqual(errors,[])
 writeFileSync(out+'resilience.json',JSON.stringify({logs,after,errors},null,2))
 console.log('Restored, resumed and re-braked in',Date.now()-t,'ms.',after)
}finally{await ctx.close()}
