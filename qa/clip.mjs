import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
import {routePilot} from './route-pilot.mjs'
const [dir='.tools/clip',size='1440x900',ratio='wide',res='720',segment='short',camera='director',weather='dusk',course='lantern']=process.argv.slice(2)
const [width,height]=size.split('x').map(Number),touch=width<900
const {page,ctx}=await launch({width,height},{offline:true,hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1})
mkdirSync(dir,{recursive:true})
const errors=[],steps=[]
let data={}
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,660))})
const hit=id=>page.locator('[data-action="'+id+'"]:visible').first()[touch?'tap':'click']({timeout:5500})
const wait=t=>page.waitForTimeout(t)
const shot=async name=>{await wait(270);await page.screenshot({path:dir+'/'+name+'.jpg',scale:'css',quality:93})}
const ready=()=>page.waitForFunction(()=>window.nf?.world?.cine?.frames>6)
const check=label=>{steps.push(label);console.log('pass',label)}
const state=()=>page.evaluate(()=>['full','camera','paused','rate','t','from','to'].map(k=>nf.replay[k]))
const action=id=>hit('movie-'+id)
const select=(k,v)=>page.selectOption('#movie-'+k,v)
try{
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await ready();await page.evaluate(()=>localStorage.clear());await page.reload();await ready()
 await page.addScriptTag({content:'window.pilot='+routePilot.toString()})
 await hit('race')
 await page.evaluate(([course,weather])=>{
    nf.settings.autoClip=false;nf.settings.course=course
    nf.settings.skin='koi';nf.settings.stream='glacier'
    nf.start('race',{course,weather})
    nf.set('play')
    if(nf.flight.course.campus)nf.flight.assisted=true
    for(let j=0;j<8400;j++)nf.simulate(1/120,nf.flight.assisted?{turn:0,side:0,forward:0,lift:0,boost:false}:pilot(nf.flight,'purple'))
 },[course,weather])
 await hit('replay');await hit('playPause')
 await page.evaluate(()=>nf.studio.seek(8.4))
 const original=await state()
 await shot('player')
 await action('open');await select('segment','around');await select('camera','side')
 await select('ratio','square');await select('overlay','none')
 await action('start');await wait(570)
 const first=await page.evaluate(()=>{
   const s=nf.clipRoom.session
   if(!s)return {error:document.querySelector('#toast').textContent}
   window.first=s.stream
   return {audio:s.stream.getAudioTracks().length,frames:s.frames,type:s.type}
 })
 console.log('first recording',first)
 assert.equal(first.audio,1)
 await page.keyboard.press('Escape')
 assert.deepEqual(await state(),original)
 assert.equal(await page.evaluate(()=>first.getTracks().every(t=>t.readyState==='ended')&&!nf.clipRoom.blob),true)
 check('Cancel, stop all media tracks, restore previous time, lens and pause state')
 await action('open')
 await select('ratio',ratio);await select('res',res);await select('segment',segment);await select('camera',camera)
 if(process.argv.includes('--silent'))await select('audio','silent')
 if(['xipu','east','emei','tangshan'].includes(course)){
   const drawn=await page.evaluate(()=>{
     const labels=[]
     const ctx=nf.clipRoom.ctx,fill=ctx.fillText
     ctx.fillText=function(value,...args){labels.push(value);return fill.call(this,value,...args)}
     nf.clipRoom.panel()
     ctx.fillText=fill
     return labels
   })
   assert.ok(drawn.some(label=>label.startsWith(({tangshan:'唐 山',emei:'峨 眉'})[course]||'成 都')),JSON.stringify(drawn))
   check('Correct campus and city caption')
 }
 await shot('editor');await action('start')
 await wait(1000)
 const progress=await page.evaluate(()=>{
    const s=nf.clipRoom.session
    if(!s)return {error:document.querySelector('#toast').textContent}
    return {type:s.type,seconds:s.duration,audio:s.stream.getAudioTracks().length,frames:s.frames,width:nf.clipRoom.canvas.width,height:nf.clipRoom.canvas.height}
 })
 console.log(progress)
 assert.ok(progress.frames>7)
 await shot('export')
 await page.waitForSelector('#moviePreview',{timeout:progress.seconds*1000+6400})
 await page.waitForFunction(()=>document.querySelector('#moviePreview').readyState>=1,null,{timeout:4500})
 const dl=page.waitForEvent('download',{timeout:6000});await action('save')
 const downloaded=await dl,file=dir+'/flight.'+downloaded.suggestedFilename().split('.').pop()
 await downloaded.saveAs(file)
 assert.ok(statSync(file).size>150000)
 const result=await page.evaluate(async()=>{
   const v=document.getElementById('moviePreview')
   const c=document.createElement('canvas');c.width=64;c.height=36
   const ctx=c.getContext('2d',{willReadFrequently:true})
   const audio=nf.sound.ctx,probe=audio.createAnalyser()
   const source=audio.createMediaElementSource(v)
   source.connect(probe);probe.connect(audio.destination)
   const wave=new Float32Array(probe.fftSize)
   const levels=[],visual=[]
   let before=null
   await v.play()
   for(let i=0;i<14;i++){
     await new Promise(r=>setTimeout(r,108))
     probe.getFloatTimeDomainData(wave)
     levels.push(Math.max(...wave.map(Math.abs)))
     ctx.drawImage(v,0,0,64,36)
     const pixels=ctx.getImageData(0,0,64,36).data
     let light=0,motion=0
     for(let k=0;k<pixels.length;k+=4){light+=pixels[k+1];if(before)motion+=Math.abs(pixels[k+1]-before[k+1])}
     visual.push([Math.round(light/(64*36)),Math.round(motion/(64*36))])
     before=pixels
   }
   v.pause();source.disconnect();probe.disconnect()
   return {duration:v.duration,width:v.videoWidth,height:v.videoHeight,decoded:v.getVideoPlaybackQuality().totalVideoFrames,dropped:v.getVideoPlaybackQuality().droppedVideoFrames,peak:Math.max(...levels),light:Math.min(...visual.map(x=>x[0])),motion:Math.max(...visual.map(x=>x[1])),time:v.currentTime,gl:nf.world.cine.r.getContext().getError()}
 })
 data={...progress,...result,bytes:statSync(file).size}
 console.log('decoded',data)
 await shot('preview')
 assert.equal(result.gl,0)
 assert.deepEqual([result.width,result.height],[progress.width,progress.height])
 assert.ok(result.duration>=progress.seconds-.55&&result.duration<progress.seconds+.7)
 assert.ok(result.motion>4&&result.light>6&&result.time>1)
 assert.ok(progress.audio?result.peak>.001:result.peak===0)
 check('Real downloaded video contains moving pictures, correct resolution and requested sound')
 await action('redo');await action('cancel');assert.deepEqual(await state(),original)
 await hit('skip');await hit('share');await action('share')
 assert.equal(await page.evaluate(()=>nf.ui.dialog),'movie')
 await action('cancel');await hit('skip')
 assert.equal(await page.evaluate(()=>nf.mode),'result')
 check('Re-edit and return. Direct entry from results sharing.')
 assert.deepEqual(errors,[])
}catch(e){
 errors.push(e.message);await shot('failed');throw e
}finally{
 writeFileSync(dir+'/test.json',JSON.stringify({size,ratio,steps,data,errors},null,2)+'\n')
 await ctx.close()
}
