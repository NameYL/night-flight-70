import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const touch=process.argv.includes('--touch'),long=process.argv.includes('--realtime')
const retina=process.argv.includes('--retina')
const out='.tools/local21/'+(retina?'retina/':'')
mkdirSync(out,{recursive:true})
process.env.NF_PROFILE=(retina?'retina':'campus')+(long?'Long':touch?'Touch':'Main')
const {page,ctx}=await launch(touch?{width:844,height:390}:retina?{width:1512,height:982}:{width:1280,height:768},{hasTouch:touch,isMobile:touch,deviceScaleFactor:retina?2:1})
const errors=[],records=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
page.setDefaultTimeout(12000)
const shot=name=>page.screenshot({path:out+name+(touch?'-touch':'')+'.jpg',quality:92,type:'jpeg'})
const hit=sel=>page.locator(sel)[touch?'tap':'click']()
const act=a=>hit('[data-action="atlas-'+a+'"]:visible')
const mode=m=>page.waitForFunction(m=>nf.mode===m,m)
try{
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await page.waitForFunction(()=>window.nf?.mode==='menu')
 await page.evaluate(()=>localStorage.clear())
 await page.reload()
 await page.waitForFunction(()=>window.nf?.mode==='menu')
 await page.waitForTimeout(700)
 await shot('menu-21')
 await act('open');await mode('atlas')
 for(let i=0;i<4;i++){
   await act('pick'+i)
   const id=await page.evaluate(()=>nf.atlas.route.id)
   await page.waitForTimeout(350)
   await shot('atlas-'+id)
   if(touch){
     await page.setViewportSize({width:390,height:844})
     await page.waitForTimeout(250);await shot('atlas-tall-'+id)
     await page.setViewportSize({width:844,height:390})
   }
   await act('point'+(i+1))
   await act('free');await mode('play')
   await page.waitForFunction(()=>nf.flight.holding)
   await shot('free-'+id)
   assert.ok(await page.evaluate(()=>nf.world.campus?.id===nf.flight.course.id&&nf.flight.free&&nf.flight.home&&nf.flight.stable))
   await hit('#hud [data-action=pause]')
   await hit('#card [data-action=photo]');await mode('photo')
   await hit('#photo [data-action=exitphoto]')
   await hit('#card [data-action=atlas-open]');await mode('atlas')
   await act('race');await mode('count')
   if(long){
     await page.evaluate(()=>{
       nf.flight.assisted=true
       window.measures=[];window.drawCounts=[]
       const meter=t=>{if(nf.mode==='play'){measures.push(t);drawCounts.push(nf.world.cine.frames)}if(['play','count'].includes(nf.mode))requestAnimationFrame(meter)}
       requestAnimationFrame(meter)
     })
     await page.waitForFunction(()=>nf.flight.time>8)
     await shot('flying-'+id)
     await page.waitForFunction(()=>nf.flight.time>=70,null,{timeout:96000})
   }else{
     await page.evaluate(()=>{
       nf.flight.assisted=true
       nf.count=0;nf.set('play')
       for(let j=0;j<700&&nf.mode==='play';j++)nf.simulate(.1,{turn:0,side:0,forward:0,lift:0,boost:false})
       if(nf.mode==='play')nf.simulate(1/120,{turn:0,side:0,forward:0,lift:0,boost:false})
     })
   }
   const detail=await page.evaluate(()=>{
     const f=nf.flight,m=window.measures,ms=m?.slice(1).map((t,i)=>t-m[i]).sort((a,b)=>a-b)
     return {id:f.course.id,score:f.score,passed:f.passed,crashes:f.crashes,missed:f.missed,precise:f.precise,frames:f.trail.length,weather:f.weather,bodies:nf.world.campus.bodies,
       buffer:[nf.world.cine.r.domElement.width,nf.world.cine.r.domElement.height],memory:{...nf.world.cine.r.info.memory},quality:nf.world.cine.grade,scale:nf.world.cine.scale,
       draws:m?drawCounts.at(-1)-drawCounts[0]:null,
       fps:m?1000*(drawCounts.at(-1)-drawCounts[0])/(m.at(-1)-m[0]):null,p95:ms?ms[Math.floor(ms.length*.95)]:null,p99:ms?ms[Math.floor(ms.length*.99)]:null,wallTime:m?(m.at(-1)-m[0])/1000:null}
   })
   console.log(detail)
   records.push(detail)
   if(await page.evaluate(()=>nf.mode==='replay'))await hit('#replay [data-action=skip]')
   await mode('result');await page.waitForTimeout(300);await shot('result-'+id)
   await act('open');await mode('atlas')
   await act('watch');await mode('replay')
   assert.equal(await page.evaluate(()=>nf.flight.course.id),id)
   await hit('#replay [data-action=skip]');await mode('atlas')
   await act('race');await page.waitForFunction(()=>nf.rival?.trail?.length===1400)
   await hit('#hud [data-action=pause]');await act('open')
 }
 await act('exit');await mode('menu')
 await hit('#nav [data-action=free]');await mode('play')
 assert.ok(await page.evaluate(()=>nf.world.downtown.visible&&nf.world.grid===nf.world.cityGrid&&!nf.world.campus&&nf.world.cine.water.visible))
 await shot('return-city')
 assert.deepEqual(errors,[])
 writeFileSync(out+'race'+(long?'-real':touch?'-touch':'')+'.json',JSON.stringify(records,null,2))
 assert.ok(records.every(r=>r.passed>16&&!r.missed&&!r.crashes&&r.frames===1400))
}finally{await ctx.close()}
