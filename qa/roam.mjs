// One continuous free flight, with manual fast travel and keyboard approaches.
// The rail chase is driven through a feedback controller at the stick input.
import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {places} from '../src/pilots.js'
import {getTrainZ} from '../src/metro.js'
import assert from 'node:assert/strict'
const dir=process.argv[2]||'.tools/roam'
mkdirSync(dir,{recursive:true})
const {page,ctx}=await launch({width:1440,height:900},{offline:true})
const flight=[],errors=[]
const hit=id=>page.locator('[data-action="'+id+'"]:visible').first().click({timeout:5800})
const shot=async key=>{await page.screenshot({path:dir+'/'+key+'.jpg',scale:'css',quality:92})}
const ready=()=>page.waitForFunction(()=>window.nf?.world?.cine?.frames>6)
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))})
try{
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await ready()
 await page.evaluate(()=>localStorage.clear());await page.reload();await ready()
 for(const loc of places){
   await hit('travel')
   assert.equal(await page.evaluate(()=>nf.desk.place.id),loc.id)
   if(['kites','watch','lamp','station'].includes(loc.id))await shot(loc.id+'Preview')
   await hit('desk-visit')
   await page.keyboard.down('w')
   await page.waitForFunction(id=>nf.log.book.stamps.includes(id),loc.id,{timeout:6900})
   await page.keyboard.up('w')
   const info=await page.evaluate(()=>({at:nf.flight.time,n:nf.log.book.stamps.length,crashes:nf.flight.crashes,resets:nf.flight.resets,place:nf.params.place.name,gl:nf.world.cine.r.getContext().getError()}))
   flight.push(info)
   console.log(info.place,info.n,'crashes',info.crashes,'resets',info.resets)
   assert.ok(!info.crashes&&!info.gl&&!info.resets)
   if(['show','dragon','pier','tunnel','metro','return','kites','watch','lamp','station'].includes(loc.id))await shot(loc.id)
   if(loc.id==='kites'){
     await page.evaluate(()=>{
       window.input=nf.controls.sample.bind(nf.controls)
       // Visual pursuit using the current target position. Fly like any
       // pilot with throttle, yaw, vertical and lateral inputs.
       const clamp=n=>Math.max(-1,Math.min(1,n))
       const wrap=n=>Math.atan2(Math.sin(n),Math.cos(n))
       nf.controls.sample=()=>{
         const f=nf.flight,p=f.p,a=f.kitePos
         if(!a)return input()
         const dx=a.x-p.x,dz=a.z-p.z,d=Math.hypot(dx,dz)
         const cs=Math.cos(f.yaw),sn=Math.sin(f.yaw)
         const diff=wrap(Math.atan2(-dx,-dz)-f.yaw)
         const speed=-cs*f.v.z-sn*f.v.x,side=cs*f.v.x-sn*f.v.z
         const wanted=Math.min(21,Math.max(0,(d-4)*.92))*Math.max(0,Math.cos(diff))
         return {forward:clamp(.0128*wanted*wanted/22+.081*(wanted-speed)),turn:-clamp(diff*2.23-.27*f.rate.y),lift:clamp((a.y-p.y-f.v.y*.19)*.14),side:clamp(((cs*dx-sn*dz)*.74-side)*.064)}
       }
     })
     await page.waitForFunction(()=>nf.flight.kiteSeconds>=2,null,{timeout:15500})
     await shot('bird')
     await page.waitForFunction(()=>nf.log.book.swallow,null,{timeout:17000})
     await shot('silk')
     await page.evaluate(()=>nf.controls.sample=input)
   }
   if(loc.id==='metro'){
     await page.addScriptTag({content:'const Z=-410,dwell=6,speed=26,max=Math.max;window.trainZ='+getTrainZ.toString()})
     await page.evaluate(()=>{
       window.input=nf.controls.sample.bind(nf.controls)
       nf.controls.sample=()=>{
         const f=nf.flight,t=f.time+f.metroOffset,s=window.trainZ(t)
         const speed=Math.min(32,Math.max(0,(s-window.trainZ(t+.1))*10+(f.p.z-s-2)*.63))
         const clamp=n=>Math.max(-1,Math.min(1,n))
         return {forward:clamp(speed*speed*.0128/22+(speed+f.v.z)*.079),lift:0,turn:0,side:clamp(((-396-f.p.x)*.38-f.v.x*.2)*.31)}
       }
     })
     await page.waitForFunction(()=>nf.flight.railSeconds>1,null,{timeout:17000})
     await hit('view');await page.waitForTimeout(690);await shot('parallel')
     await page.waitForFunction(()=>nf.log.book.transit,null,{timeout:13000})
     await shot('reward')
     await page.evaluate(()=>nf.controls.sample=input)
     await hit('view')
   }
 }
 await page.evaluate(()=>nf.action('menu'))
 await page.reload();await ready()
 const b=await page.evaluate(()=>nf.log.book)
 assert.equal(b.stamps.length,places.length)
 assert.ok(b.transit&&b.swallow&&['travel','collector','transit','swallow'].every(id=>b.badges.includes(id)))
 assert.equal(b.xp,places.length*40+180)
 await hit('career');await hit('log-places')
 await page.waitForTimeout(350);await shot('album')
 assert.deepEqual(errors,[])
 console.log('PASS',b.stamps.length,'stamps, rail & kite')
}catch(e){
 errors.push(e.message)
 console.log(await page.evaluate(()=>({mode:nf.mode,place:nf.pin?.id,p:nf.flight.p,t:nf.flight.time,n:nf.flight.railSeconds,stamp:nf.log.book.stamps})))
 await shot('failed');throw e
}finally{
 writeFileSync(dir+'/roam.json',JSON.stringify({flight,errors},null,2)+'\n')
 await ctx.close()
}
