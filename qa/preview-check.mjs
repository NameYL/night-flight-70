// Decode the saved MP4 independently of the live WebGL renderer.
import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const campus=process.argv.includes('--campus')
const out=campus?'.tools/art22/film/':'.tools/local21/preview/'
const samples=campus?[1.5,5,7.2,9.5,11,13.9,17.1,19.4,22.6,26.96,29.3,32.4,35.6,39.2,43.8,46.1,49.5,54.7,58.9,62.6,65.5,68.5]:[1.5,5.25,8.15,12.35,17,20.9,28.7,33.9,38.4,42,46.3]
const take=JSON.parse(readFileSync(out+'take.json','utf8'))
process.env.NF_PROFILE='localPreviewCheck'
const {page,ctx}=await launch({width:800,height:450},{offline:true})
try{
 await page.setContent('<style>body{margin:0;background:#040810}video{width:800px;height:450px}</style><input type=file hidden><video playsinline preload="auto"></video>')
 await page.locator('input').setInputFiles(resolve(out+'local-flight.mp4'))
 const meta=await page.evaluate(async()=>{
    const video=document.querySelector('video')
    const file=document.querySelector('input').files[0]
    video.src=URL.createObjectURL(file)
    await new Promise((ok,no)=>{video.onloadeddata=ok;video.onerror=no})
    return [video.videoWidth,video.videoHeight,video.duration]
 })
 assert.deepEqual(meta.slice(0,2),[1600,900])
 assert.ok(Math.abs(meta[2]-take.total)<.6)
 await page.mouse.click(180,240)
 const tests=await page.evaluate(async samples=>{
   const v=document.querySelector('video'),ac=new AudioContext()
   const src=ac.createMediaElementSource(v),meter=ac.createAnalyser()
   src.connect(meter);meter.connect(ac.destination)
   await ac.resume()
   const a=new Float32Array(meter.fftSize)
   const canvas=document.createElement('canvas')
   canvas.width=80;canvas.height=45
   const c=canvas.getContext('2d',{willReadFrequently:true})
   const groups=[]
   for(const time of samples){
     v.currentTime=time;await new Promise(ok=>v.addEventListener('seeked',ok,{once:true}))
     await v.play()
     const steps=[]
     let peak=0,last=null
     for(let k=0;k<7;k++){
       await new Promise(ok=>setTimeout(ok,75))
       meter.getFloatTimeDomainData(a)
       peak=Math.max(peak,...a.map(Math.abs))
       c.drawImage(v,0,0,80,45)
       const d=c.getImageData(0,0,80,45).data
       let light=0,change=0
       for(let j=1;j<d.length;j+=4){
         light+=d[j]
         if(last)change+=Math.abs(d[j]-last[j])
       }
       last=d;steps.push([light/3600,change/3600])
     }
     v.pause()
     groups.push({time,peak,light:Math.min(...steps.map(a=>a[0])),motion:Math.max(...steps.map(a=>a[1]))})
   }
   await ac.close()
   return groups
 },samples)
 console.log(JSON.stringify({meta,tests}))
 for(const time of campus?samples:[1.5,5.3,7.9,9.1,12.35,17,20.9,28.7,33.9,38.4,42,46.3]){
   await page.evaluate(async t=>{
    const v=document.querySelector('video')
    v.currentTime=t
    await new Promise(resolve=>v.addEventListener('seeked',resolve,{once:true}))
   },time)
   await page.waitForTimeout(100)
   await page.screenshot({path:out+'frame-'+time+'.jpg',type:'jpeg',quality:90})
 }
 assert.ok(tests.every(t=>t.peak>.001&&t.light>6&&t.peak<=1.1))
 assert.ok(tests.filter(t=>t.motion>.6).length>=(campus?16:8))
 writeFileSync(out+'check.json',JSON.stringify({meta,tests},null,2))
}finally{await ctx.close()}
