// A separate throughput check. Uncapping a headless renderer does not
// measure the display refresh rate or a physical panel's presentation time.
import {launch} from './browser.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const height=982,width=1512
const game=resolve(process.env.NF_HTML||'.tools/local21/extracted/夜航70/game/NightFlight70.html')
const checksum=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
assert.equal(checksum(game),checksum('game/NightFlight70.html'))
const out='.tools/art22/profiling/'
mkdirSync(out,{recursive:true})
process.env.NF_PROFILE='campusRate'
const {page,ctx}=await launch({width,height},{offline:true,deviceScaleFactor:2,throughput:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,280))})
try{
 await page.goto(pathToFileURL(game).href+'#qa')
 await page.waitForFunction(()=>window.nf?.mode==='menu')
 await page.evaluate(()=>{localStorage.clear();localStorage.setItem('nf70.prefs',JSON.stringify({fpsTarget:'120'}))})
 await page.reload()
 await page.waitForFunction(()=>window.nf?.mode==='menu')
 const hit=id=>page.locator('[data-action=atlas-'+id+']:visible').first().click()
 await hit('open')
 await hit('pick0')
 await hit('race')
 await page.waitForFunction(()=>nf.mode==='count')
 const data=await page.evaluate(async()=>{
    const g=nf,c=g.world.cine,gl=c.r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
    const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'
    const f=g.flight
    f.assisted=true
    const shot=()=>new Promise(r=>requestAnimationFrame(r))
    const tick=performance.now()
    let prior,first,draws=0
    const dt=[],chunks=[],scales=[],intervals=[]
    const pixel=new Uint8Array(4)
    const finish=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    while(g.mode==='count')await shot()
    if(g.mode!=='play')throw Error('Could not enter race')
    // Block only at the two measurement boundaries. Drain rendering work
    // already queued by the countdown before measuring the complete race.
    finish()
    const start=performance.now()
    first=c.frames;prior=start
    while(g.mode==='play'&&performance.now()-tick<92000){
      await shot()
      if(g.mode!=='play')break
      const current=performance.now(),elapsed=current-start
      const ms=current-prior;prior=current
      const i=Math.floor(elapsed/10000)
      if(!chunks[i])chunks[i]={first:elapsed,last:elapsed,frames:0,initial:c.frames}
      const b=chunks[i];b.last=elapsed;b.frames=c.frames-b.initial
      if(scales.at(-1)?.scale!==c.scale)scales.push({time:elapsed/1000,scale:c.scale,buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight]})
      dt.push(ms)
      draws=c.frames-first
    }
    finish()
    const wallTime=(performance.now()-start)/1000
    const sorted=dt.slice().sort((a,b)=>a-b),p=n=>sorted[Math.floor(n*sorted.length)]
    for(const window of chunks)if(window&&window.last-window.first>500)
      intervals.push({seconds:window.first/1000,fps:window.frames*1000/(window.last-window.first)})
    return {course:f.course.id,context:'Headless renderer throughput, no physical display measurement',gpu,
      target:g.settings.fpsTarget,quality:c.grade,weather:f.weather,score:f.score,passed:f.passed,
      missed:f.missed,crashes:f.crashes,trail:f.trail.length,ticks:g.tickCount,
      frames:draws,fps:draws/wallTime,wallTime,p50:p(.5),p95:p(.95),p99:p(.99),
      over17ms:dt.filter(n=>n>17).length,over34ms:dt.filter(n=>n>34).length,
      intervals,scales,gl:gl.getError()}
 })
 const report={...data,game:checksum(game),window:[width,height],ratio:2,errors}
 console.log(data.course,data.fps.toFixed(2),'frames/s',data.p95.toFixed(2),'p95 ms',data.wallTime.toFixed(2),'s',data.frames,'renders',data.scales.length,'scale stages')
 assert.equal(data.gl,0)
 assert.deepEqual(errors,[])
 assert.equal(data.target,'120')
 assert.deepEqual([data.course,data.ticks,data.trail,data.passed,data.score,data.crashes,data.missed],['xipu',8400,1400,20,26911,0,0])
 assert.ok(Math.abs(data.wallTime-70)<.5)
 assert.ok(data.scales.length>0)
 writeFileSync(out+'uncapped.json',JSON.stringify(report,null,2)+'\n')
}finally{await ctx.close()}
