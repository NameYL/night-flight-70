// node qa/endurance.mjs [rounds=12]   after npm run build
// This is a stress test, not a frame rate benchmark. Only a copy of the
// standalone HTML and a disposable offline profile in .tools/endurance are used.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {routePilot} from './route-pilot.mjs'

const rounds=Number(process.argv[2]||12),warmup=2
assert(Number.isInteger(rounds)&&rounds>=2&&rounds<=200)
const root=resolve('.tools/endurance')
mkdirSync(root,{recursive:true})
const dir=mkdtempSync(join(root,'run-')),file=join(dir,'NightFlight70.html')
process.env.TMPDIR=dir
const source=readFileSync('game/NightFlight70.html')
writeFileSync(file,source)
const issues=[],samples=[],recovery=[],messages=[],start=Date.now()
const report={sha256:createHash('sha256').update(source).digest('hex'),rounds,warmup,samples,recovery,issues,messages}
console.log('Offline run:',dir,report.sha256.slice(0,12))
const context=await chromium.launchPersistentContext(join(dir,'profile'),{
 executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
 headless:true,viewport:{width:1280,height:800},deviceScaleFactor:1,downloadsPath:dir,
 env:{...process.env,HOME:dir,TMPDIR:dir},
 args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[]),
   '--disable-crash-reporter','--disable-crashpad','--no-first-run','--disable-sync',
   '--disable-background-networking','--disable-component-update','--no-default-browser-check',
   '--disable-default-apps','--no-pings','--disable-domain-reliability','--mute-audio',
   '--host-resolver-rules=MAP * ~NOTFOUND']
})

// Count explicitly created and deleted GL objects per context generation.
// These counters are neither VRAM bytes nor proof of driver residency. A
// WeakSet avoids retaining handles and guards against duplicate deletes.
function instrument(){
 let alive,handles,created
 const reset=()=>{alive={};created={};handles=new WeakSet()}
 reset()
 addEventListener('webglcontextlost',e=>{if(e.target.id==='view')reset()},true)
 for(const type of ['Buffer','Texture','VertexArray','Program','Framebuffer','Renderbuffer']){
   const p=WebGL2RenderingContext.prototype,make=p['create'+type],drop=p['delete'+type]
   p['create'+type]=function(...args){
     const obj=make.apply(this,args)
     if(obj&&this.canvas.id==='view'){
       handles.add(obj);alive[type]=(alive[type]||0)+1;created[type]=(created[type]||0)+1
     }
     return obj
   }
   p['delete'+type]=function(obj){
     const val=drop.call(this,obj)
     if(handles.delete(obj))alive[type]--
     return val
   }
 }
 window.readObjects=()=>({alive:{...alive},created:{...created}})
}

function setup(){
 const g=nf,r=g.world.cine.r,gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
 const gpu=ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
 const check=(ok,why)=>{if(!ok)throw new Error(why+' (mode '+g.mode+')')}
 // Supply an isolated championship result in memory to exercise the award scene.
 g.cup.state={v:1,tier:1,results:Array.from({length:4},()=>[48000,33000,28000,20000])}
 const errors=[]
 const frame=(mode,dt=1/60)=>{
   check(mode===g.mode,'Expected '+mode)
   g.draw(dt)
   check(r.info.render.calls>0,'No draw calls')
   const error=gl.getError()
   if(error&&errors.length<20)errors.push({mode,error,frame:g.world.cine.frames})
 }
 const measure=()=>({
   ...r.info.memory,programs:r.info.programs.length,
   ...window.readObjects(),calls:r.info.render.calls,triangles:r.info.render.triangles,
   frame:g.world.cine.frames,scale:g.world.cine.scale,grade:g.world.cine.grade,
   size:[gl.drawingBufferWidth,gl.drawingBufferHeight],mode:g.mode,skin:g.world.ship.skin.id
 })
 const action=id=>g.action(id)
 const replay=()=>{
   // A physically simulated 70 s rival lap, without writing any player record.
   g.record=g.rivals.run(g.course,g.settings.weather,'carp')
   action('bestReplay');action('playPause');g.studio.seek(31.25);action('shot')
   check(g.replay?.paused&&g.replay.rec.trail.length>=1300,'Replay fixture')
   frame('replay')
 }
 const choose=i=>{action('courses');g.desk.select(i);frame('courses')}
 const twoFrames=async()=>{for(let i=0;i<2;i++)await new Promise(requestAnimationFrame)}
 window.test={measure,twoFrames,frame,errors}
 window.test.cycle=async()=>{
   const trace={},names=new Set(),h=g.ui.hangar
   frame('menu')
   action('hangar');h.fx(true)
   for(let i=0;i<20;i++){
     if(i===16)h.category(4)
     h.preview(i);frame('hangar');names.add(g.world.ship.skin.id)
     trace['skin'+i]=measure()
     if(i%5===4)await new Promise(requestAnimationFrame)
   }
   check(names.size===20,'Incomplete skin set')
   g.back();frame('menu');trace.home=measure()
   for(let i=0;i<4;i++){
     choose(i)
     const id=g.desk.course.id
     action('desk-inspect');g.desk.aim([1,28,14,2][i]);frame('courses')
     action('desk-practice');frame('play')
     check(g.flight.practice&&g.flight.course.id===id,'Wrong practice route')
     for(let j=0;j<400;j++){
       g.simulate(1/120,window.routePilot(g.flight))
       if(j%40===39){g.ui.hud();frame('play')}
     }
     const before=g.flight.time
     action('slower');action('rewind');action('view');frame('play')
     check(g.flight.time<before&&g.practiceSpeed<1,'Practice actions')
     action('photo');action('grid');action('film');frame('photo')
     action('resetLens');action('exitphoto');action('pause');frame('pause')
     action('resume');frame('play');action('menu');frame('menu')
     replay();action('photo');frame('photo');action('exitphoto')
     action('shot');g.studio.seek(62.5);frame('replay')
     trace[id]=measure()
     action('skip');g.back();frame('menu')
     await new Promise(requestAnimationFrame)
   }
   choose(0);action('desk-save');frame('menu')
   for(let i=0;i<8;i++){
     action('make-sample'+i);frame('workshop')
     g.workshop.pick(1);g.workshop.nudge(0,1);frame('workshop')
     action('make-undo');action('make-switch');frame('workshop')
     check(!g.ui.dialog&&g.workshop.code===g.workshop.original,'Draft not reset')
     trace['draft'+i]=measure()
     g.back();g.back();frame('menu')
   }
   action('cup-present');frame('ceremony');frame('ceremony')
   trace.award=measure()
   g.back();g.back();frame('menu');await twoFrames()
   check(!g.ui.dialog,'Menu still has a modal')
   return trace
 }
 window.test.enter=mode=>{
   if(mode==='play'){choose(1);action('desk-practice');action('view')}
   if(mode==='hangar'){action('hangar');g.ui.hangar.category(4);g.ui.hangar.preview(19);g.ui.hangar.fx(true)}
   if(mode==='replay'){replay();action('playPause')}
   if(mode==='photo'){replay();action('photo')}
   if(mode==='ceremony')action('cup-present')
   if(mode==='workshop'){action('make-sample3');action('make-switch')}
   frame(mode)
 }
 window.test.leave=mode=>{
   if(mode==='play')action('menu')
   if(mode==='photo')action('exitphoto')
   if(mode==='photo'||mode==='replay'){action('skip');g.back()}
   if(mode==='hangar')g.back()
   if(mode==='ceremony'||mode==='workshop'){g.back();g.back()}
   frame('menu')
 }
 return {gpu,version:gl.getParameter(gl.VERSION),chrome:navigator.userAgent,initial:measure()}
}

// Downsample only the actual WebGL image, excluding HTML labels and toasts.
function picture(){
 const {test,nf:g}=window
 test.frame(g.mode,0);test.frame(g.mode,0)
 const c=document.createElement('canvas')
 c.width=96;c.height=60
 const ctx=c.getContext('2d')
 ctx.drawImage(document.getElementById('view'),0,0,c.width,c.height)
 const data=ctx.getImageData(0,0,c.width,c.height).data
 let sum=0,sum2=0
 const rgb=[]
 for(let i=0;i<data.length;i+=4){
   const x=(data[i]+2*data[i+1]+data[i+2])/4
   sum+=x;sum2+=x*x;rgb.push(data[i],data[i+1],data[i+2])
 }
 const mean=sum*4/data.length
 return {rgb,stats:{...test.measure(),mean,deviation:Math.sqrt(sum2*4/data.length-mean*mean)}}
}

// No renderer recreation, reload or manual game state recovery in the test.
async function interrupt(){
 const g=window.nf,gl=g.world.cine.r.getContext(),ext=gl.getExtension('WEBGL_lose_context')
 if(!ext)throw new Error('WEBGL_lose_context unavailable')
 const event=type=>new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(new Error('No '+type+' event')),10000)
   gl.canvas.addEventListener(type,()=>{clearTimeout(timer);resolve()},{once:true})
 })
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 const t=performance.now(),lost=event('webglcontextlost')
 ext.loseContext();await lost
 const state={mode:g.mode,lost:gl.isContextLost(),time:g.flight.time,playhead:g.replay?.t}
 const overlay=()=>document.getElementById('reconnecting')?.getClientRects().length>0
 state.overlay=overlay()
 // Exercise the real keyboard handler while the renderer is unavailable.
 await wait(100)
 for(const type of ['keydown','keyup'])document.body.dispatchEvent(
   new KeyboardEvent(type,{key:'Escape',code:'Escape',bubbles:true,cancelable:true}))
 state.modeAfterEscape=g.mode
 await wait(250)
 state.timeDuring=g.flight.time;state.playheadDuring=g.replay?.t
 const restored=event('webglcontextrestored')
 ext.restoreContext();await restored
 state.recoveredMs=performance.now()-t
 state.isLostAfter=gl.isContextLost();state.overlayAfter=overlay()
 const frame=g.world.cine.frames,until=performance.now()+4000
 await wait(450)
 while(g.world.cine.frames-frame<2&&performance.now()<until)await wait(100)
 state.framesAfter=g.world.cine.frames-frame
 state.modeAfter=g.mode;state.timeAfter=g.flight.time;state.playheadAfter=g.replay?.t
 return state
}

function save(){
 report.durationSeconds=(Date.now()-start)/1000
 writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2))
}
const mib=n=>+(n/1048576).toFixed(2)
try{
 await context.setOffline(true)
 const page=context.pages()[0]||await context.newPage()
 page.on('pageerror',e=>{if(issues.length<30)issues.push(e.message)})
 page.on('request',q=>{if(/^https?:/.test(q.url()))issues.push('Unexpected network request')})
 page.on('console',m=>{
   if(!['warning','error'].includes(m.type()))return
   const msg=m.text().slice(0,300)
   if(!messages.includes(msg)&&messages.length<30)messages.push(msg)
   if(issues.length<30&&(m.type()==='error'||/INVALID_(ENUM|VALUE|OPERATION|FRAMEBUFFER_OPERATION)/.test(msg))&&!issues.includes(msg))issues.push(msg)
 })
 await page.addInitScript(instrument)
 await page.goto(pathToFileURL(file).href+'#qa')
 await (await page.waitForFunction(()=>window.nf?.mode==='menu')).dispose()
 await page.addScriptTag({content:'window.routePilot='+routePilot.toString()})
 const session=await context.newCDPSession(page)
 report.machine=await page.evaluate(setup)
 console.log(report.machine.gpu)
 if(process.platform==='darwin')assert.match(report.machine.gpu,/Metal/i)
 assert.doesNotMatch(report.machine.gpu,/swiftshader|llvmpipe/i)
 const sample=async label=>{
   const trace=await page.evaluate(()=>window.test.cycle())
   await session.send('HeapProfiler.collectGarbage')
   const heap=await session.send('Runtime.getHeapUsage')
   const dom=await session.send('Memory.getDOMCounters')
   const end=await page.evaluate(()=>window.test.measure())
   const record={label,heap,dom,end,trace}
   samples.push(record);save()
   console.log(label,'V8 MiB',mib(heap.usedSize),'backing MiB',mib(heap.backingStorageSize),
     'geometry/texture/program',end.geometries,end.textures,end.programs,
     'GL buffers/VAOs',end.alive.Buffer,end.alive.VertexArray)
   return record
 }
 for(let n=1;n<=warmup;n++)await sample('warmup-'+n)
 for(let n=1;n<=rounds;n++)await sample('round-'+n)
 const first=samples[warmup],last=samples.at(-1)
 const difference=(a,b)=>Object.fromEntries(Object.keys(a).map(k=>[k,b[k]-a[k]]))
 report.delta={
   heap:difference(first.heap,last.heap),dom:difference(first.dom,last.dom),
   three:difference(...[first,last].map(({end:{geometries,textures,programs}})=>({geometries,textures,programs}))),
   alive:difference(first.end.alive,last.end.alive)
 }
 console.log('Steady-state delta',report.delta)
 for(const mode of ['play','hangar','replay','photo','workshop','ceremony']){
   await page.evaluate(m=>window.test.enter(m),mode)
   await page.waitForTimeout(450)
   await page.screenshot({path:join(dir,mode+'-before.png')})
   const before=await page.evaluate(picture)
   const state=await page.evaluate(interrupt)
   await page.screenshot({path:join(dir,mode+'-after.png')})
   const after=await page.evaluate(picture)
   const mae=after.rgb.reduce((s,x,i)=>s+Math.abs(x-before.rgb[i]),0)/after.rgb.length
   const item={mode,before:before.stats,after:after.stats,state,mae}
   recovery.push(item);save()
   console.log('Restore',mode,'frames',state.framesAfter,'pixel MAE',mae.toFixed(2),'luma σ',after.stats.deviation.toFixed(2))
   const expected=mode==='play'?'pause':mode
   const headOK=mode==='replay'?state.playheadAfter>state.playhead:state.playheadAfter===state.playhead
   if(!state.lost||state.isLostAfter||!state.overlay||state.overlayAfter||state.framesAfter<2||
     state.mode!==expected||state.modeAfterEscape!==expected||state.modeAfter!==expected||
     state.time!==state.timeDuring||state.time!==state.timeAfter||state.playhead!==state.playheadDuring||!headOK)
     issues.push('Unexpected state after context loss in '+mode)
   // Only the paused photographic composition is pixel-stable.
   if(after.stats.deviation<5||before.stats.skin!==after.stats.skin||(mode==='photo'&&mae>2))
     issues.push('Visual change after context loss in '+mode)
   if(mode==='play'){
     await page.evaluate(()=>nf.action('resume'))
     await page.waitForTimeout(250)
     if(!await page.evaluate(t=>nf.mode==='play'&&nf.flight.time>t,state.time))issues.push('Flight did not resume')
   }
   await page.evaluate(m=>window.test.leave(m),mode)
 }
 // Repopulate lazy GPU caches, then compare against the original warm state.
 await sample('rewarm')
 const restored=await sample('restored')
 const delta=report.delta
 report.restoredDelta={
   heap:difference(last.heap,restored.heap),dom:difference(last.dom,restored.dom),
   alive:difference(last.end.alive,restored.end.alive)
 }
 if(delta.dom.jsEventListeners>5||delta.dom.nodes>100)issues.push('Retained DOM growth')
 if(delta.heap.usedSize>8*1048576||delta.heap.backingStorageSize>4*1048576)issues.push('Retained heap growth')
 if(report.restoredDelta.heap.usedSize>5*1048576||report.restoredDelta.heap.backingStorageSize>4*1048576)
   issues.push('Retained growth after context restore')
 if(Object.values(delta.three).some(n=>Math.abs(n)>4)||Object.values(delta.alive).some(n=>Math.abs(n)>12))
   issues.push('GL resource growth at rest')
 for(const key of ['geometries','textures','programs']){
   if(Math.abs(restored.end[key]-last.end[key])>5)issues.push('Post-restore count changed: '+key)
 }
 report.glErrors=await page.evaluate(()=>window.test.errors)
 if(report.glErrors.length)issues.push('WebGL API errors')
 assert.deepEqual(issues,[])
 report.passed=true
 console.log('PASS',dir)
}catch(e){
 report.passed=false;report.failure=e.message
 throw e
}finally{
 save()
 await context.close()
}
