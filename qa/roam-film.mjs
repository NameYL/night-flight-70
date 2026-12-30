// A rolling free-flight replay uses absolute time, unlike the race replay.
// Verify weather and that scrubbing and recording never alter the live flight.
import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
const [dir='.tools/roam-film',size='1440x900']=process.argv.slice(2)
const [width,height]=size.split('x').map(Number),touch=width<900
const {page,ctx}=await launch({width,height},{offline:true,hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1})
mkdirSync(dir,{recursive:true})
const errors=[],data={size,errors}
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
const hit=id=>page.locator('[data-action="'+id+'"]:visible').first()[touch?'tap':'click']({timeout:5500})
const shot=async id=>{await page.waitForTimeout(280);await page.screenshot({path:dir+'/'+id+'.jpg',quality:93,scale:'css'})}
const ready=()=>page.waitForFunction(()=>window.nf?.world?.cine?.frames>6)
try{
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await ready();await page.evaluate(()=>localStorage.clear());await page.reload();await ready()
 await hit('weather');await page.locator('[data-opt=timelapse]').check()
 await page.keyboard.press('Escape');await hit('free')
 data.live=await page.evaluate(()=>{
   const f=nf.flight
   while(f.time<138.13)nf.simulate(1/120,{forward:0,side:0,lift:0,turn:.04,boost:false})
   nf.pause();window.parked=f
   window.snapshot=()=>[nf.flight.time,nf.flight.weather,nf.flight.p.toArray(),nf.flight.q.toArray(),nf.flight.trail.length,nf.world.t,JSON.stringify(localStorage)]
   window.saved=snapshot()
   return {length:f.trail.length,time:f.time,weather:f.weather}
 })
 assert.equal(data.live.length,2400);assert.equal(data.live.weather,'mist')
 await shot('pause');await hit('roamReplay');await hit('playPause')
 data.span=await page.evaluate(()=>[nf.replay.from,nf.replay.to])
 assert.ok(Math.abs(data.span[1]-data.span[0]-70)<1e-6&&data.span[0]>68)
 await page.evaluate(()=>nf.studio.seek(106))
 await shot('weather')
 const mix=await page.evaluate(()=>[nf.flight.sky.rain,nf.world.cine.lightLevels[5]])
 assert.ok(Math.abs(mix[0]-.5)<1e-6&&Math.abs(mix[1]-.6)<1e-6)
 await hit('photo');await hit('film');await shot('photo');await hit('exitphoto')
 assert.equal(await page.evaluate(()=>nf.replay.t),106)
 await hit('fullReplay')
 assert.ok(Math.abs(await page.evaluate(()=>nf.replay.from)-data.span[1]+7)<1e-6)
 await hit('fullReplay')
 await page.evaluate(()=>nf.studio.seek(106))
 await hit('movie-open')
 await page.selectOption('#movie-segment','around')
 assert.deepEqual(await page.evaluate(()=>[nf.replay.from,nf.replay.to]),[102.5,109.5])
 await shot('export')
 await hit('movie-start')
 await page.waitForFunction(()=>document.querySelector('#moviePreview')?.readyState>=1,null,{timeout:14500})
 const dl=page.waitForEvent('download',{timeout:5000});await hit('movie-save')
 const download=await dl,path=dir+'/roam.'+download.suggestedFilename().split('.').pop()
 await download.saveAs(path)
 data.movie=await page.evaluate(async()=>{
    const v=document.getElementById('moviePreview')
    await v.play()
    await new Promise(resolve=>v.requestVideoFrameCallback(resolve))
    const c=document.createElement('canvas');c.width=32;c.height=32
    const context=c.getContext('2d');context.drawImage(v,0,0,32,32)
    const pixels=context.getImageData(0,0,32,32).data
    v.pause()
    return {width:v.videoWidth,height:v.videoHeight,duration:v.duration,light:pixels.filter((v,i)=>i%4===1).reduce((a,b)=>a+b)/1024}
 })
 data.movie.bytes=statSync(path).size
 assert.ok(data.movie.bytes>100000&&data.movie.light>6&&Math.abs(data.movie.duration-7)<.6)
 await hit('movie-cancel');assert.equal(await page.evaluate(()=>nf.replay.t),106)
 await hit('skip')
 assert.equal(await page.evaluate(()=>nf.mode==='pause'&&nf.flight===parked&&JSON.stringify(saved)===JSON.stringify(snapshot())),true)
 await hit('resume');await page.waitForFunction(()=>nf.flight.time>138.5)
 await page.keyboard.press('f');await hit('pause')
 assert.equal(await page.locator('[data-action=roamReplay]').count(),0)
 assert.equal(await page.evaluate(()=>nf.world.cine.r.getContext().getError()),0)
 assert.deepEqual(errors,[])
 console.log('PASS',data)
}catch(e){
 errors.push(e.message);await shot('failed').catch(()=>{});throw e
}finally{
 writeFileSync(dir+'/test.json',JSON.stringify(data,null,2)+'\n')
 await ctx.close()
}
