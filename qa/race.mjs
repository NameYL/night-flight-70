import {pilot} from './pilot.mjs'
import {writeFileSync} from 'node:fs'
export async function run({test,page,key,click,mode,wait,snap,bench,assert}){
 await page.addScriptTag({content:pilot.toString()})
 await page.evaluate(()=>{
   window.pad={index:0,id:'Test',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))}
   window.meter={intervals:[],draws:[],positions:[],next:0}
   let prev,rollTime=4
   const map=x=>x===0?0:Math.sign(x)*(.14+Math.abs(x)*.86)
   navigator.getGamepads=()=>{
     if(nf.mode!=='play')return []
     const f=nf.flight,g=pilot(f,true)
     const now=performance.now()
     if(prev)meter.intervals.push(now-prev)
     prev=now;meter.draws.push(nf.world.cine.r.info.render.triangles)
     if(f.time>=meter.next){
       meter.positions.push({t:+f.time.toFixed(2),gate:f.index,speed:+f.speed.toFixed(2),score:f.score,combo:f.combo,crashes:f.crashes,scale:nf.world.cine.scale})
       meter.next+=1
     }
     pad.axes=[g.side,-g.lift,g.turn,-g.forward].map(map)
     pad.buttons[7].pressed=g.boost
     pad.buttons[2].pressed=f.time>rollTime&&f.energy>20
     if(pad.buttons[2].pressed)rollTime=f.time+8
     return [pad]
   }
 })
 await page.evaluate(()=>{nf.record=null;localStorage.removeItem('nf70.record')})
 await click('race');await mode('play')
 const start=Date.now()
 const retina=test.includes('retina')
 for(const [time,label] of (retina?[[5,'bridge'],[11.8,'fire'],[50.6,'shortcut'],[63,'sprint']]:[[4.85,'branch'],[10,'river'],[15,'nine'],[24,'turn'],[32,'flyover'],[45,'street'],[49,'lowroute'],[61.9,'last']])){
   await page.waitForFunction(t=>nf.flight.time>=t,time,{timeout:49000})
   if(label==='river'||label==='street')await key('v')
   await snap(label)
 }
 await page.waitForFunction(()=>nf.mode==='replay'||nf.mode==='result',null,{timeout:15000})
 const duration=(Date.now()-start)*.001
 await wait(650);await snap('replay')
 const result=await page.evaluate(()=>{
   const f=nf.flight,summary={...nf.summary},d=meter.intervals
   delete summary.trail
   const avg=a=>a.reduce((s,x)=>s+x,0)/a.length
   const sorted=d.slice().sort((a,b)=>a-b)
   const pct=x=>+sorted[Math.floor(x*d.length)].toFixed(2)
   return {summary,resolution:[nf.world.cine.r.domElement.width,nf.world.cine.r.domElement.height],n:d.length,ticks:nf.tickCount,samples:f.trail.length,fps:+(1000/avg(d)).toFixed(2),p50:pct(.5),p95:pct(.95),p99:pct(.99),max:pct(.99999),over25:d.filter(x=>x>25).length,triangles:Math.round(avg(meter.draws)),seconds:meter.positions}
 })
 result.realSeconds=+duration.toFixed(2)
 writeFileSync((process.env.NF_REPORT_DIR||'reports')+'/'+test+'-full.json',JSON.stringify(result,null,2))
 console.log(JSON.stringify({...result,seconds:[],summary:{...result.summary,marks:[]}}))
 assert.equal(result.ticks,8400)
 assert.equal(result.samples,1400)
 assert.equal(result.summary.secrets>=1,true)
 await mode('result');await wait(350);await snap('result')
 await click('menu');await page.reload()
 await page.waitForFunction(()=>window.nf?.world?.cine?.frames>10)
 await click('record');await wait(350);await snap('record')
 await click('ghostRace');await mode('play');await page.keyboard.down('w')
 await wait(2100);await snap('ghost');await page.keyboard.up('w')
 assert.equal(await page.evaluate(()=>nf.world.shadow.root.visible),true)
}
