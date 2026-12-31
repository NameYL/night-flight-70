// Meter the isolated spatial bed in the actual local game. No device input.
import assert from 'node:assert/strict'
import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {writeFileSync,mkdirSync} from 'node:fs'

const out='.tools/art22/acoustics/'
mkdirSync(out,{recursive:true})
process.env.NF_PROFILE='campusSpatialAudio'
const {page,ctx}=await launch({width:1280,height:768},{offline:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const open=()=>page.locator('#atlas [data-action=atlas-free]').click()
const click=a=>page.locator('[data-action='+a+']:visible').first().click()
const quiet=async()=>page.waitForFunction(()=>nf.sound.sites.nodes.size===0)
const state=()=>page.evaluate(()=>({
 id:nf.world.campus?.id||'city',
 nodes:[...nf.sound.sites.nodes].map(([[n],v])=>[n,v.gain.gain.value,v.p.pan.value]),
 cache:nf.sound.sites.cache.size
}))
try{
 await page.goto(pathToFileURL(resolve(process.env.NF_HTML||'game/NightFlight70.html')).href+'#qa')
 await page.waitForFunction(()=>window.nf?.mode==='menu')
 await page.evaluate(()=>localStorage.clear());await page.reload()
 await page.waitForFunction(()=>window.nf?.mode==='menu')
 await page.keyboard.press('k')
 await page.waitForFunction(()=>nf.mode==='atlas'&&nf.sound.ctx?.state==='running')
 await click('atlas-pick0')
 await click('atlas-point5')
 await open()
 await page.waitForFunction(()=>nf.flight.holding)
 await page.evaluate(()=>{
   const sound=nf.sound,c=sound.ctx,split=c.createChannelSplitter(2),mute=c.createGain()
   sound.sites.bus.connect(split)
   mute.gain.value=0;mute.connect(c.destination)
   const a=[0,1].map(ch=>{
     const meter=c.createAnalyser()
     meter.fftSize=1024
     split.connect(meter,ch);meter.connect(mute)
     const buf=new Float32Array(meter.fftSize)
     return ()=>{
       meter.getFloatTimeDomainData(buf)
       let sum=0;for(const x of buf)sum+=x*x
       return Math.sqrt(sum/buf.length)
     }
   })
   window.campusLog=[]
   window.recordLocal=true
   const tick=()=>{
     const f=nf.flight
     const pans=[...sound.sites.nodes].map(([[n,x],v])=>[n,x,v.gain.gain.value,v.p.pan.value])
     campusLog.push({t:f.time,z:f.p.z,levels:a.map(m=>m()),pans})
     if(window.recordLocal)requestAnimationFrame(tick)
   }
   tick()
 })
 await page.waitForTimeout(335)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>nf.flight.p.z>=79)
 await page.keyboard.up('w')
 await page.waitForFunction(()=>nf.flight.holding)
 await quiet()
 const rows=await page.evaluate(()=>{window.recordLocal=false;return campusLog})
 assert.equal(await page.evaluate(()=>nf.flight.crashes),0)
 const portion=(a,b)=>rows.filter(r=>r.z>=a&&r.z<b)
 const peak=region=>Math.max(...region.flatMap(r=>r.levels))
 const inside=portion(-40,-2),pans=portion(-14,-8).flatMap(r=>r.pans)
 const max=[0,1].map(i=>Math.max(...inside.map(r=>r.levels[i])))
 const results={frames:rows.length,before:peak(portion(-99,-60)),inside:max,after:peak(portion(50,110)),locations:[]}
 assert.ok(max.every(v=>v>.002&&v<.45))
 assert.ok(results.before<.00001&&results.after<.00001)
 assert.ok(pans.some(([n,x,v,p])=>n==='wok'&&v>.12&&p<-.46))
 assert.ok(pans.some(([n,x,v,p])=>n==='bowl'&&x===171.38&&v>.12&&p>.46))
 for(const [i,kind] of [[1,'grove'],[2,'water'],[3,'grove']]){
   await page.keyboard.press('m');await click('atlas-pick'+i);await click('atlas-point5')
   await open()
   await page.waitForFunction(()=>nf.flight.holding)
   await page.waitForTimeout(355)
   const active=await state()
   assert.ok(active.nodes.some(([name,g])=>name===kind&&g>.001))
   results.locations.push(active)
   await page.keyboard.press('Escape')
   await quiet()
   await page.keyboard.press('Escape')
   await page.waitForFunction(()=>nf.mode==='play')
   await page.waitForFunction(()=>nf.sound.sites.nodes.size>0)
 }
 await page.keyboard.press('m')
 await click('atlas-exit')
 await quiet()
 assert.equal((await state()).id,'city')
 assert.equal((await state()).cache,4)
 assert.deepEqual(errors,[])
 writeFileSync(out+'check.json',JSON.stringify(results,null,2))
 writeFileSync(out+'meter.json',JSON.stringify(rows))
 console.log('Canteen, stereo',max,'exterior',results.before,results.after)
 console.log('Locations',results.locations.map(c=>c.id),'pause, resume and city return passed')
}finally{await ctx.close()}
