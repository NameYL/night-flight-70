// Regenerate the offline preview atlas from the same procedural meshes used in flight.
import {launch} from './browser.mjs'
import {build} from 'esbuild'
import {writeFileSync} from 'node:fs'
const job=await build({stdin:{resolveDir:process.cwd(),contents:`
 import * as T from 'three'
 import {createDrone} from './src/drone.js'
 import {skins} from './src/skins.js'
 window.generate=()=>{
   const w=320,h=256
   const atlas=document.createElement('canvas')
   atlas.width=w*4;atlas.height=h*Math.ceil(skins.length/4)
   const ctx=atlas.getContext('2d')
   const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
   r.setSize(w,h)
   const scene=new T.Scene()
   scene.add(new T.HemisphereLight(0xeef7ff,0xbfcaff,1.65))
   for(const [color,power,x,y,z] of [[0xfff3e9,2.3,-2,4,3],[0xbcd9ff,2.2,4,2,-3],[0xffd0ad,2.5,-2,1,-3]]){
     const key=new T.DirectionalLight(color,power)
     key.position.set(x,y,z);scene.add(key)
   }
   const camera=new T.OrthographicCamera(-.70,.70,.56,-.56,.1,10)
   camera.position.z=3
   const drone=createDrone()
   scene.add(drone.root)
   for(const s of skins){
     drone.equip(s.id)
     drone.update(.42,.015,.06,false)
     drone.root.rotation.set(s.index?.31:.43,s.id==='crane'?2.10:s.id==='koi'?2.26:2.53,-.06,'ZXY')
     drone.root.position.y=s.index?-.21:-.11
     r.render(scene,camera)
     ctx.drawImage(r.domElement,(s.index%4)*w,Math.floor(s.index/4)*h)
   }
   r.dispose()
   return atlas.toDataURL('image/webp',.94)
 }
`},bundle:true,format:'iife',write:false})
const {ctx,page}=await launch()
try{
  await ctx.setOffline(true)
  await page.addScriptTag({content:job.outputFiles[0].text})
  const data=await page.evaluate(()=>window.generate())
  if(!data.startsWith('data:image/webp;base64,'))throw Error('WebP encoding unavailable')
  writeFileSync('src/liveries.webp',Buffer.from(data.split(',')[1],'base64'))
}finally{await ctx.close()}
