// Diagnostic only. In a private WebGL context, check whether any actual
// lake fragment would survive the opaque depth pass at each low viewpoint.
import {launch} from './browser.mjs'
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
process.env.NF_PROFILE='lakeProbe'
const {page,ctx}=await launch({width:1280,height:768},{offline:true})
try{
 await page.goto(pathToFileURL(resolve(process.env.NF_HTML||'.tools/art22/measure-before/game.html')).href+'#qa')
 await page.waitForFunction(()=>window.nf?.world?.cine?.frames>2)
 const result=await page.evaluate(async()=>{
   const g=nf,a=g.world.cine,w=a.water,gl=a.r.getContext()
   const type=gl.ANY_SAMPLES_PASSED
   let active=null,queue=[],log=[],id=0
   const consume=()=>{
     while(queue.length&&gl.getQueryParameter(queue[0].q,gl.QUERY_RESULT_AVAILABLE)){
       const {n,q}=queue.shift()
       const show=gl.getQueryParameter(q,gl.QUERY_RESULT)
       gl.deleteQuery(q)
       if(n===id)log.push(+show)
     }
   }
   w.renderOrder=6
   w.onBeforeRender=()=>{
     consume();active=gl.createQuery()
     gl.beginQuery(type,active)
   }
   w.onAfterRender=()=>{
     gl.endQuery(type)
     queue.push({n:id,q:active})
     active=null
   }
   const wait=()=>new Promise(r=>requestAnimationFrame(r)),data=[]
   for(const map of ['xipu','emei']){
     g.start('free',{course:map,stable:true,acro:false,weather:'dusk'})
     const f=g.flight
     const rows=[...f.course.scenes]
     if(map==='xipu')rows.push(['正门低飞',[0,8,198],[0,8,-80]],['饭堂内',[177,4.15,-32],[177,4.15,-5]],['广场',[0,3,12],[0,3,-44]],['湖边',[45,13,-269],[0,11,-171]],['高空',[104,126,89],[-66,4,-280]])
     for(const [name,p,at] of rows){
       const yaw=Math.atan2(p[0]-at[0],p[2]-at[2])
       f.relocate({at:p,yaw,gimbal:0})
       g.world.cameraMode=null
       id++;log=[]
       for(let n=0;n<16;n++)await wait()
       consume()
       data.push({name,map,box:g.world.campus.waterInFrame(g.world.cam),shown:log.reduce((a,b)=>a+b,0),tested:log.length,calls:a.r.info.render.calls,gl:gl.getError()})
     }
     g.action('menu')
   }
   return data
 })
 writeFileSync('.tools/art22/lake-metrics.json',JSON.stringify(result,null,2))
 for(const s of result)console.log(s.name,s.box,s.shown+'/'+s.tested,s.calls)
 assert.ok(result.every(r=>r.gl===0))
}finally{await ctx.close()}
