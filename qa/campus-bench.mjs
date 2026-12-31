// Consistent offline camera tour for A/B profiling. Running in free flight
// keeps the full rendering path active, with no screenshot readbacks.
import {launch} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const label=process.argv[2]||'fresh',mobile=process.argv.includes('--touch'),retina=process.argv.includes('--retina')
assert.match(label,/^[a-z0-9_-]+$/i)
const out='.tools/art22/profiling'
mkdirSync(out,{recursive:true})
process.env.NF_PROFILE='bench_'+label
const size=retina?{width:1512,height:982}:mobile?{width:844,height:390}:{width:1280,height:768}
const {page,ctx}=await launch(size,{offline:true,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile||retina?2:1})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||m.text().includes('unknown order'))errors.push(m.text().slice(0,420))})
const path=[
 ['xipu','dining',[177,4.15,-88],[177,4.15,-5]],
 ['xipu','sweep',[0,8,198],[0,8,100]],
 ['xipu','lake',[45,13,-269],[0,11,-171]],
 ['xipu','high',[104,126,89],[-66,4,-280]],
 ['emei','lake',[-19,11,-209],[-54,4,-117]],
 ['east','arrival',[22,9,202],[0,8,45]],
 ['tangshan','towers',[23,9,171],[8,7,11]]
]
try{
 await page.goto(pathToFileURL(resolve(process.env.NF_HTML||'game/NightFlight70.html')).href+'#qa')
 await page.waitForFunction(()=>window.nf?.mode==='menu')
 await page.evaluate(()=>localStorage.clear());await page.reload()
 await page.waitForFunction(()=>window.nf?.mode==='menu')
 const gpu=await page.evaluate(()=>{
    const gl=nf.world.cine.r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
    return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unreported',ua:navigator.userAgent}
 })
 const rows=[]
 for(const shot of path){
   const report=await page.evaluate(async([shot,ms])=>{
     const [id,name,position,target]=shot,g=nf
     const t0=performance.now()
     if(g.mode!=='play'||g.flight.course.id!==id){
       if(g.mode==='play')g.action('menu')
       g.settings.course=id
       g.start('free',{course:id,weather:g.course.weather})
     }
     const initMs=performance.now()-t0
     const f=g.flight,cine=g.world.cine
     f.p.fromArray(position);f.v.set(0,0,0)
     f.yaw=Math.atan2(position[0]-target[0],position[2]-target[2])
     f.stable=true; f.settled=false
     g.third=false;g.world.cameraMode=null
     const rest=()=>new Promise(r=>requestAnimationFrame(r))
     await rest();const first=performance.now()-t0
     let t=await rest()
     const warm=t+1075
     while(t<warm)t=await rest()
     const start=t,frame=cine.frames,a=[],b=[],agg=[],calls=[];let reused=0
     let old=frame,then=t
     while(t<start+ms){
       const last=t;t=await rest()
       a.push(t-last)
       if(cine.frames!==old){
          if(g.world.campus?.probe?.age>0&&g.world.campus?.probe?.age<6)reused++
          b.push(t-then);then=t;old=cine.frames
          agg.push(cine.r.info.render.triangles);calls.push(cine.r.info.render.calls)
       }
     }
     const p=(A,k)=>A.sort((a,b)=>a-b)[Math.min(A.length-1,Math.floor(A.length*k))]
     return {id,name,reused,meanCalls:calls.reduce((a,b)=>a+b,0)/calls.length,meanTriangles:agg.reduce((a,b)=>a+b,0)/agg.length,initMs,first,elapsed:t-start,measurements:a.length,draws:cine.frames-frame,hz:1000*a.length/(t-start),fps:1000*(cine.frames-frame)/(t-start),p50:p(b,.5),p95:p(b,.95),p99:p(b,.99),max:p(b,1),
       triangles:p(agg,.5),calls:p(calls,.5),buffer:[cine.buffer.width,cine.buffer.height],grade:cine.grade,scale:cine.scale,end:f.p.toArray(),camera:g.world.cam.position.toArray(),gl:cine.r.getContext().getError()}
   },[shot,+(process.env.NF_WINDOW||4400)])
   rows.push(report)
   console.log(report.id,report.name,report.reused,'saved',report.fps.toFixed(1),'FPS, P95',report.p95?.toFixed(1),'ms',report.triangles,report.calls,'calls',report.buffer,report.grade,report.scale)
   writeFileSync(out+'/'+label+'.json',JSON.stringify({label,...size,...gpu,rows,errors},null,2))
   assert.equal(report.gl,0);assert.deepEqual(errors,[])
 }
}finally{await ctx.close()}
