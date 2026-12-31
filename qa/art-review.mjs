// Art QA uses the same WebGL render target and grade as free flight, including water.
import {launch} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const tag=process.argv[2]||'latest', selection=process.argv.slice(3)
if(!/^[a-zA-Z0-9_-]+$/.test(tag))throw new Error('Invalid review folder')
const out='.tools/art22/'+tag+'/'
mkdirSync(out,{recursive:true})
process.env.NF_PROFILE||='artReviewPolish'
const width=Number(process.env.NF_WIDTH)||1280
const height=Number(process.env.NF_HEIGHT)||Math.round(width*9/16)
const phone=!!process.env.NF_TOUCH
const {page,ctx}=await launch({width,height},{hasTouch:phone,isMobile:phone,offline:true,deviceScaleFactor:phone?2:Number(process.env.NF_DPR)||1})
const errors=[]
page.on('pageerror',e=>errors.push(String(e)))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,2800))})
const courses={
 xipu:[
 ['grounds',[129,146,248],[-12,0,-99],63],
 ['open',[23,226,-162],[-2,0,-182],80],
 ['lakeair',[-152,122,-376],[45,0,-126],65],
 ['wing',[-82,13,-268],[-30,15,-170],54],
 ['entrance',[-18,5,-96],[0,10,-145],57],
 ['portal',[8.6,2.5,174],[0,10,153],67],
 ['behind',[-10,5,110],[0,10,154],52],
 ['lane',[-4,4,105],[2,4,-12],52],
 ['square',[20,2.6,1],[0,3.2,-17],61],
 ['library',[0,10,-233],[1,11,-170],59],
 ['stadium',[124,111,-553],[0,7,-380],64],
 ['gym',[58,28,-306],[85,12,-376],61],
 ['south',[-100,120,129],[47,9,-30],60],
 ['west',[262,111,-292],[180,0,-60],63],
 ['court',[233,39,-112],[179,8,-38],61],
 ['town',[-107,22,-45],[-210,14,-96],55]],
 emei:[['grounds',[106,137,165],[-20,16,-63],65],['waters',[-116,43,-72],[7,4,-179],63],
 ['bore',[-193,5.3,-91],[-193,5.28,3],76],['close',[-53,3.6,-148],[-64,5,-160],62]],
 east:[['grounds',[139,134,157],[0,0,-164],76],['loop',[50,35,-163],[0,9,-108],62],['low',[8,6,-80],[0,12,-125],73]],
 tangshan:[['grounds',[119,114,173],[-3,6,-103],73],['low',[9,4,160],[0,9,138],60],['rail',[180,14,22],[193,5,0],60]]
}
const reports=[]
try{
 const src=process.env.NF_HTML||'game/NightFlight70.html'
 await page.goto(pathToFileURL(resolve(src)).href+'#qa')
 await page.waitForFunction(()=>window.nf?.world?.cine?.frames>2)
 for(const [id,more] of Object.entries(courses)){
   const match=selection.filter(key=>key===id||key.startsWith(id+'-')||key.startsWith(id+'@'))
   if(selection.length&&!match.length)continue
   const basic=await page.evaluate(([id,quality,weather])=>{
     const g=nf
     g.settings.course=id
     const c=g.course
     g.world.useMap(c)
     g.start('free',{course:id,weather:weather||c.weather})
     if(quality){g.world.cine.grade=quality;g.world.cine.resize()}
     g.action('hud')
     return {id,weather:c.weather,shots:[['home',...c.camera],...c.scenes.map(([n,...a],i)=>[String(i+1),...a])]}
   },[id,process.env.NF_QUALITY,process.env.NF_WEATHER])
   const views=[...basic.shots,...more,...(JSON.parse(process.env.NF_SHOTS||'{}')[id]||[])]
   for(const [tag,p,at,lens] of views){
     const label=id+'-'+tag
     if(selection.length&&!match.includes(label)&&!match.includes(id)&&!(match.includes(id+'@')&&basic.shots.find(a=>a[0]===tag)))continue
     const data=await page.evaluate(([shot,p,at,lens,atTime,station])=>{
       const g=nf,f=g.flight,a=g.world.cine
       f.station=station||shot==='5';f.time=atTime
       f.p.fromArray(p);g.world.cam.position.copy(f.p);g.world.cam.lookAt(...at)
       f.yaw=Math.atan2(p[0]-at[0],p[2]-at[2])
       f.q.copy(g.world.cam.quaternion);f.stable=false;f.tilt=0;f.free=true
       f.v.set(0,0,0);g.settings.fov=lens||68
       g.set('pause');g.draw(0);g.draw(0)
       const info=a.r.info
       return {pos:p,target:at,grade:a.grade,width:a.buffer.width,height:a.buffer.height,calls:info.render.calls,triangles:info.render.triangles,memory:info.memory,gl:a.r.getContext().getError()}
     },[tag,p,at,lens,+(process.env.NF_TIME||0),!!process.env.NF_STATION])
     await page.waitForTimeout(tag==='home'?390:139)
     await page.screenshot({path:out+label+'.jpg',type:'jpeg',quality:96,scale:phone?'css':'device'})
     assert.equal(data.gl,0,label)
     reports.push({id:label,...data})
     if(errors.length)break
   }
   console.log(id,reports.length,'views',reports.at(-1)?.calls,'draw calls',reports.at(-1)?.triangles,'tris')
   if(errors.length)break
   await page.evaluate(()=>{nf.action('menu');nf.world.useMap(null)})
 }
 writeFileSync(out+'frames.json',JSON.stringify({reports,errors},null,2))
 assert.deepEqual(errors,[]);assert.ok(reports.length>0)
}finally{await ctx.close()}
