// Capture from the game's production WebGL pipeline. No downloaded art assets.
import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {courses} from '../src/courses.js'
import {places} from '../src/pilots.js'
const {ctx,page}=await launch({width:1280,height:640})
try{
 await ctx.setOffline(true)
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await page.waitForFunction(()=>window.nf?.world?.cine?.frames>10)
 const output=await page.evaluate(({courses,places})=>{
   const w=nf.world,scene=w.cine
   nf.loop=()=>{}
   const width=512,height=256
   const strip=document.createElement('canvas');strip.width=width*4;strip.height=height*Math.ceil((courses.length+places.length)/4)
   const ctx=strip.getContext('2d')
   ctx.imageSmoothingQuality='high'
   const camera=scene.cam
   for(const [n,spot] of [...courses,...places].entries()){
     const weather=spot.weather||(spot.id==='watch'?'rain':spot.id==='sunset'?'dusk':'clear')
     scene.setWeather(weather)
     w.t=({show:2.64,watch:1,lamp:3.6,station:2.88,kites:1.31})[spot.id]??8.5
     const flight=nf.flight;flight.free=true;flight.time=0
     const desk={course:spot,place:n>=4?spot:null,gate:0,v:flight.v,index:0,sceneAt:w.t-11}
     w.frame(0,flight,{mode:n>=4?'travel':'courses',weather,desk})
     camera.clearViewOffset()
     if(n<4)w.skyline(spot,0)
     if(spot.id==='metro')camera.rotation.set(.002,.274,0,'YXZ')
     if(spot.id==='pier')camera.lookAt(46,4.5,-4)
     if(spot.id==='return')camera.rotateX(-.224)
     if(spot.id==='market')camera.rotation.set(.062,0,0)
     if(spot.id==='cloud'||spot.id==='sunset')camera.rotateX(-.268)
     if(spot.id==='show')camera.rotation.set(.104,0,0)
     if(spot.id==='nine')camera.rotation.set(.019,0,0)
     if(spot.id==='twin')camera.rotation.set(.155,0,0)
     if(spot.id==='undertow')camera.position.set(0,19,-1076)
     scene.draw(w.t,{glow:.55})
     ctx.drawImage(scene.r.domElement,(n%4)*width,Math.floor(n/4)*height,width,height)
   }
   return strip.toDataURL('image/webp',.86)
 },{courses:courses.map(({id,camera,weather})=>({id,camera,weather})),places})
 writeFileSync('src/cityCards.webp',Buffer.from(output.split(',')[1],'base64'))
}finally{await ctx.close()}
