import {launch} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const out='.tools/local21/'
mkdirSync(out,{recursive:true})
process.env.NF_PROFILE='campusView'
const {page,ctx}=await launch({width:1200,height:720})
const errors=[]
page.on('pageerror',e=>errors.push(String(e)))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))})
try{
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await page.waitForFunction(()=>window.nf)
 const list=process.argv.slice(2)
 for(const id of list.length?list:['xipu','emei','east','tangshan']){
   const data=await page.evaluate(id=>{
     const g=nf
     g.settings.course=id
     const c=g.course
     g.world.useMap(c);g.start('free',{course:id,weather:c.weather})
     g.action('hud')
     const f=g.flight,grid=g.world.grid
     const issues=[]
     for(const [tag,gates] of [['main',c.gates],['alt',c.gates.map((a,i)=>c.choices[i][1]||a)]]){
       for(let i=0;i<gates.length;i++){
         const a=gates[i].p,b=gates[(i+1)%gates.length].p
         let blocked=0
         for(let j=0;j<100;j++){
           const p=a.clone().lerp(b,j/100)
           if(grid.clear(p,1.65))continue
           if(!blocked++){
             const o=grid.nearby(p).find(o=>p.x>o.x0-1.65&&p.x<o.x1+1.65&&p.z>o.z0-1.65&&p.z<o.z1+1.65&&p.y>o.y0-1.65&&p.y<o.y1+1.65)
             issues.push([tag,i,p.toArray().map(Math.round),o?[o.x0,o.x1,o.y0,o.y1,o.z0,o.z1].map(Math.round):'floor'])
           }
         }
       }
     }
     const bad=c.scenes.filter(([,p])=>!grid.clear(f.p.clone().fromArray(p),1)).map(a=>a[0])
     return {id,bodies:g.world.campus.bodies,issues,bad,weather:c.weather,shots:[['home',...c.camera],...c.scenes]}
   },id)
   console.log(JSON.stringify({...data,shots:undefined}))
   for(let i=0;i<data.shots.length;i++){
     await page.evaluate(([idx,[,p,at,lens]])=>{
       const g=nf,f=g.flight
       f.station=idx===5
       f.p.fromArray(p);g.world.cam.position.copy(f.p);g.world.cam.lookAt(...at)
       f.yaw=Math.atan2(p[0]-at[0],p[2]-at[2])
       f.q.copy(g.world.cam.quaternion);f.stable=false;f.tilt=0;f.free=true
       f.v.set(0,0,0);g.settings.fov=lens||68
       g.set('pause');g.draw(0)
     },[i,data.shots[i]])
     await page.waitForTimeout(235)
     await page.screenshot({path:out+id+i+'.jpg',type:'jpeg',quality:91})
   }
   if(id==='emei'){
     for(const z of [-149,-91,-18]){
       await page.evaluate(z=>{
         const g=nf,f=g.flight
         f.p.set(-193,5.3,z);g.world.cam.position.copy(f.p);g.world.cam.lookAt(-193,5.28,3)
         f.q.copy(g.world.cam.quaternion);g.draw(0)
       },z)
       await page.screenshot({path:out+'bore'+z+'.jpg',type:'jpeg',quality:91})
     }
   }
   await page.evaluate(()=>{nf.action('menu');nf.world.useMap(null)})
 }
 assert.deepEqual(errors,[])
}finally{await ctx.close()}
