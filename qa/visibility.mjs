// Compare the actual final framebuffer to the uncropped view, including
// reflected text, water, close-up counters, train cars and oblique cameras.
import {launch} from './browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const out='.tools/art22/visibility/'
mkdirSync(out,{recursive:true})
process.env.NF_PROFILE='campus-cull-check'
const {page,ctx}=await launch({width:1088,height:612},{offline:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
try{
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await page.waitForFunction(()=>window.nf?.world?.cine?.frames>4)
 const extra={
  xipu:[['窗边',[151,4,-51],[162,5,-33]],['川味小炒',[182.37,2.91,-15.1],[183.71,3.245,-10.2]],
    ['水面',[36,3.4,-244],[-29,9,-174]],['对岸',[-68,13,-282],[-43,16,-162]],['广场',[29,24,81],[-90,3,20]],
    ['正门',[175,4.15,-69],[177,7,-41]],['八教',[177,4.15,19],[177,7,71]],['西岸',[-113,21,-225],[-34,8,-196]]],
  emei:[['索桥',[-96,30,-381],[-96,31,-414]],['湖面',[-56,7,-129],[-56,5,-178]]],
  east:[['校区全景',[116,88,-283],[0,0,-122]],['桥下',[0,7,-72],[0,9,-156]]],
  tangshan:[['列车',[198,4,4],[193,3,-14]],['西侧',[-86,6,19],[-82,5,-32]]]
 }
 const all=[]
 for(const [id,shots] of Object.entries(extra)){
   const result=await page.evaluate(([id,shots])=>{
     const g=nf,C=g.world.cine,gl=C.r.getContext()
     g.start('free',{course:id,stable:false,acro:false})
     const k=g.world.campus,f=g.flight,tiles=k.tiles,keep=tiles.cull
     g.set('pause')
     const results=[]
     function read(){
       g.draw(0)
       const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
       const raw=new Uint8Array(w*h*4)
       gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,raw)
       return {raw,calls:C.r.info.render.calls,triangles:C.r.info.render.triangles}
     }
     const collect=[...f.course.scenes,...shots]
     for(const [label,eye,aim] of collect){
       f.time=.035;f.station=true;f.p.fromArray(eye)
       C.cam.position.copy(f.p);C.cam.lookAt(...aim)
       f.yaw=Math.atan2(eye[0]-aim[0],eye[2]-aim[2])
       f.q.copy(C.cam.quaternion);f.stable=false;f.tilt=0;f.free=true
       g.settings.fov=68;g.world.cameraMode=null
       g.draw(0);g.draw(0)
       tiles.reset();tiles.cull=()=>{}
       const a=read()
       tiles.cull=keep
       const b=read()
       let count=0,max=0,total=0,lit=0
       for(let i=0;i<a.raw.length;i+=4){
         let delta=0
         for(let j=0;j<3;j++){
           const v=Math.abs(a.raw[i+j]-b.raw[i+j])
           delta=Math.max(delta,v);total+=v;lit+=a.raw[i+j]
         }
         if(delta>0)count++
         max=Math.max(max,delta)
       }
       results.push({id,label,pixels:count,max,mean:total*4/(3*a.raw.length),light:lit*4/(3*a.raw.length),calls:[a.calls,b.calls],triangles:[a.triangles,b.triangles],gl:gl.getError()})
     }
     g.action('menu')
     return results
   },[id,shots])
   all.push(...result)
 }
 const checks=await page.evaluate(async()=>{
   const g=nf,c=g.world.cine
   g.start('free',{course:'xipu',stable:true,acro:false})
   const f=g.flight,k=g.world.campus
   const wait=()=>new Promise(ok=>requestAnimationFrame(ok))
   const render=c.r.render.bind(c.r)
   let calls=0
   c.r.render=function(scene,cam){if(cam===c.planeCam)calls++;return render(scene,cam)}
   const probes=[]
   for(const i of [0,3,0,1,3]){
     const [name,eye,aim]=f.course.scenes[i]
     f.relocate({at:eye,yaw:Math.atan2(eye[0]-aim[0],eye[2]-aim[2]),gimbal:0})
     g.world.cameraMode=null;calls=0
     const start=c.frames
     await wait()
     const first=calls
     for(let n=0;n<24;n++)await wait()
     probes.push({name,first,mirrors:calls,frames:c.frames-start,hidden:k.probe.hidden,gl:c.r.getContext().getError()})
   }
   c.r.render=render
   g.action('menu')
   return probes
 })
 writeFileSync(out+'results.json',JSON.stringify({all,checks,errors},null,2))
 console.log(all.length,'pixel comparisons',all.filter(r=>r.pixels).slice(0,5))
 console.log(checks)
 assert.ok(all.every(x=>x.light>10&&x.mean<.002&&x.gl===0))
 assert.ok(checks.every(r=>r.gl===0&&r.first>0&&
    (r.name.includes('图书馆')?r.mirrors===r.frames:r.mirrors<r.frames*.65)))
 assert.deepEqual(errors,[])
}finally{await ctx.close()}
