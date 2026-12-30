// node qa/frame-budget.mjs   (after npm run build)
// Add --sync to force the alternative synchronized readback test.
// Offline throughput of the bundled game. This deliberately measures a
// batch of renders, not presentation cadence or end-to-end input latency.
import {chromium} from 'playwright-core'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {cpus,release} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {routePilot} from './route-pilot.mjs'

const root=resolve('.tools/budget'),syncOnly=process.argv.includes('--sync')
mkdirSync(root,{recursive:true})
const run=mkdtempSync(join(root,'run-'))
process.env.TMPDIR=run
// Pin one build for all four contexts, even if another job rebuilds the game.
const game=join(run,'NightFlight70.html'),source=readFileSync('game/NightFlight70.html')
writeFileSync(game,source)
const viewport={width:1440,height:900}
const plans=[
 {id:'retina',dpr:2,grade:'auto',scale:1},
 {id:'native',dpr:1,grade:'auto',scale:1},
 {id:'scaled',dpr:2,grade:'auto',scale:.62},
 {id:'low',dpr:2,grade:'low',scale:1}
]
const scenes=[
 {id:'river',name:'锦江廊桥',course:'classic',weather:'clear',gate:1},
 {id:'street',name:'锦绣灯市',course:'lantern',weather:'clear',gate:5},
 {id:'tunnel',name:'声波隧道',course:'lantern',weather:'clear',gate:28},
 {id:'rain',name:'逆流雨夜',course:'undertow',weather:'rain',gate:2},
 {id:'sky',name:'双塔云端',course:'sky',weather:'dusk',gate:14}
]
const timing={warmup:48,batches:24,frames:6,step:1/120}
const report={
 timestamp:new Date().toISOString(),syncOnly,gameSHA256:createHash('sha256').update(source).digest('hex'),
 device:{os:process.platform,version:process.platform==='darwin'?execFileSync('/usr/bin/sw_vers',['-productVersion'],{encoding:'utf8'}).trim():release(),
   chip:cpus()[0]?.model,arch:process.arch},viewport,timing,
 notes:[
   'At the start of each segment a virtual pilot flies the real race to the specified gate. No pose or score overrides.',
   'Each simulation step executes the game physics, draw and HUD at fixed 1/120 s dt. Auto scale is held fixed.',
   'GPU elapsed time spans the batch when the timer extension is usable. Disjoint, timed-out or zero results are excluded.',
   'The fallback wall time includes simulation, JS, HUD updates, GL submission, GPU work and one 1×1 RGBA readPixels per batch.',
   'GPU elapsed and fallback readback are independent tests. Their clocks differ. Never add or subtract these metrics.',
   'Numbers are ms per draw within a batch. No per-frame presentation, compositor, audio or input latency test. Not FPS.'
 ],profiles:[]
}
const round=x=>Math.round(x*1000)/1000
function distribution(values){
 const v=values.filter(Number.isFinite).sort((a,b)=>a-b),n=v.length
 if(!n)return null
 return {count:n,min:round(v[0]),mean:round(v.reduce((a,b)=>a+b,0)/n),
   median:round((v[Math.floor((n-1)/2)]+v[Math.floor(n/2)])/2),p95:round(v[Math.ceil(.95*n)-1]),
   max:round(v[n-1]),under8ms33:v.filter(x=>x<=1000/120).length,under16ms67:v.filter(x=>x<=1000/60).length}
}
function summarize(samples){
 const mean=key=>round(samples.reduce((sum,b)=>sum+b[key],0)/samples.length)
 const gpu=distribution(samples.map(b=>b.gpuMs)),wall=distribution(samples.map(b=>b.syncMs))
 return {gpu,wall,submission:distribution(samples.map(b=>b.submitMs)),meanCalls:mean('calls'),meanTriangles:mean('triangles'),
   validGPUFraction:round((gpu?.count||0)/samples.length)}
}

// This function is serialized by Playwright into the game's own page.
async function measure({scene,plan,timing,forceSync}){
 const g=window.nf,c=g.world.cine,r=c.r,gl=r.getContext()
 const ext=!forceSync&&gl.getExtension('EXT_disjoint_timer_query_webgl2')
 const {step,warmup,batches,frames}=timing
 const pixel=new Uint8Array(4)
 const yieldFrame=()=>new Promise(requestAnimationFrame)
 const sync=()=>gl.readPixels(gl.drawingBufferWidth>>1,gl.drawingBufferHeight>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
 const check=()=>{
   if(gl.isContextLost())throw Error('Lost WebGL context')
   const error=gl.getError()
   if(error!==gl.NO_ERROR)throw Error('WebGL error '+error)
   if(gl.getParameter(gl.FRAMEBUFFER_BINDING)!==null)throw Error('Expected final pass in the default framebuffer')
 }
 const position=()=>{
   const f=g.flight
   return {time:f.time,gate:f.index,p:f.p.toArray(),speed:f.speed,tunnel:f.tunnel,altitude:f.altitude,crashes:f.crashes,
     course:f.course.id,weather:f.weather,score:f.score,camera:c.cam.position.toArray()}
 }
 g.settings.quality=plan.grade;c.grade=plan.grade;c.scale=plan.scale;c.resize()
 g.start('race',{course:scene.course,weather:scene.weather})
 g.set('play');g.ui.countdown('')
 const f=g.flight
 const drive=()=>g.simulate(step,window.routePilot(f,'main'))
 const draw=()=>{drive();g.draw(step);g.ui.hud()}
 while(f.index<scene.gate&&g.tickCount<8300)drive()
 if(f.index!==scene.gate||f.crashes)throw Error('Pilot missed '+scene.id+' gate '+scene.gate+' at '+f.time)
 for(let i=0;i<warmup;i++){
   draw()
   if(i%frames===frames-1){sync();await yieldFrame()}
 }
 check()
 const start=position(),samples=[]
 const dimensions={
   dpr:devicePixelRatio,viewport:[innerWidth,innerHeight],grade:c.grade,scale:c.scale,
   buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],mirror:[c.mirror.width,c.mirror.height],
   bloom:c.final.uniforms.glow.value>0,camera:g.third?'chase':'fpv'
 }
 for(let b=0;b<batches;b++){
   let calls=0,triangles=0,gpuMs=null
   const query=ext?gl.createQuery():null
   if(query){
     // Clear any disjoint flag from before this sample.
     gl.getParameter(ext.GPU_DISJOINT_EXT)
     gl.beginQuery(ext.TIME_ELAPSED_EXT,query)
   }
   const t0=performance.now()
   for(let i=0;i<frames;i++){
     draw()
     calls+=r.info.render.calls;triangles+=r.info.render.triangles
   }
   const t1=performance.now()
   if(query)gl.endQuery(ext.TIME_ELAPSED_EXT)
   if(query)gl.flush()
   else sync()
   const t2=performance.now()
   check()
   // Yield outside the measured interval. On Chromium availability cannot
   // change within the same JS task. Do not serialize GPU queries with a readback.
   await yieldFrame()
   if(query){
     for(let i=0;i<10&&!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE);i++)await yieldFrame()
     if(gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)&&!gl.getParameter(ext.GPU_DISJOINT_EXT)){
       const ns=gl.getQueryParameter(query,gl.QUERY_RESULT)
       if(ns>0&&Number.isFinite(ns))gpuMs=ns/1e6/frames
     }
     gl.deleteQuery(query)
   }
   samples.push({syncMs:query?null:(t2-t0)/frames,submitMs:(t1-t0)/frames,gpuMs,calls:calls/frames,triangles:triangles/frames})
 }
 const end=position()
 if(g.mode!=='play'||end.crashes!==0)throw Error('Unexpected flight state '+JSON.stringify(end))
 if(scene.id==='tunnel'&&Math.min(start.tunnel,end.tunnel)<.9)throw Error('Tunnel segment is out of bounds')
 if(scene.id==='sky'&&Math.min(start.altitude,end.altitude)<155)throw Error('Skyline segment is out of bounds')
 if(scene.weather==='rain'&&c.precipitation<.9)throw Error('Rain was not rendered')
 if(samples.some(b=>b.calls<2||b.triangles<1000||b.syncMs!==null&&b.syncMs<=0))throw Error('Empty render sample')
 return {start,end,dimensions,samples,lastReadPixel:[...pixel]}
}

const issues=[]
async function runProfile(plan,forceSync=syncOnly){
 const dir=join(run,plan.id+(forceSync?'-sync':''))
 mkdirSync(dir,{recursive:true})
 const context=await chromium.launchPersistentContext(join(dir,'profile'),{
   executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
   headless:true,viewport,deviceScaleFactor:plan.dpr,downloadsPath:dir,
   env:{...process.env,HOME:dir,TMPDIR:dir},
   args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[]),
     '--disable-crash-reporter','--disable-crashpad','--no-first-run','--disable-sync',
     '--disable-background-networking','--disable-component-update','--no-default-browser-check',
     '--disable-default-apps','--no-pings','--disable-domain-reliability','--mute-audio','--host-resolver-rules=MAP * ~NOTFOUND']
 })
 try{
   await context.setOffline(true)
   const page=context.pages()[0]||await context.newPage()
   page.on('pageerror',error=>issues.push(error.message))
   page.on('request',req=>{if(/^https?:/.test(req.url()))issues.push('Unexpected network request')})
   await page.goto(pathToFileURL(game).href+'#qa')
   await page.waitForFunction(()=>window.nf?.mode==='menu')
   await page.addScriptTag({content:'window.routePilot='+routePilot.toString()})
   const info=await page.evaluate(()=>{
     nf.loop=()=>{}
     const gl=nf.world.cine.r.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
     return {renderer:gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER),
       vendor:gl.getParameter(debug?debug.UNMASKED_VENDOR_WEBGL:gl.VENDOR),webgl:gl.getParameter(gl.VERSION),
       timerQuery:!!gl.getExtension('EXT_disjoint_timer_query_webgl2'),threads:navigator.hardwareConcurrency,
       browser:navigator.userAgent}
   })
   if(!report.device.renderer)Object.assign(report.device,info)
   assert.equal(info.renderer,report.device.renderer)
   assert(!/SwiftShader|llvmpipe|software rasterizer/i.test(info.renderer),'Software rendering detected. Refusing to report a GPU budget.')
   const method=info.timerQuery&&!forceSync?'GPU timer':'readPixels'
   console.log(plan.id,info.renderer,method)
   const rows=[]
   for(const scene of scenes){
     const row=await page.evaluate(measure,{scene,plan,timing,forceSync})
     const {dimensions:d}=row
     assert.equal(d.dpr,plan.dpr);assert.equal(d.scale,plan.scale);assert.equal(d.grade,plan.grade)
     assert.deepEqual(d.viewport,[viewport.width,viewport.height])
     assert.equal(row.start.course,scene.course);assert.equal(row.start.weather,scene.weather)
     assert.deepEqual(issues,[])
     const summary=summarize(row.samples)
     if(method==='GPU timer'&&summary.validGPUFraction<.9){
       console.warn(plan.id,'Too few valid time queries. Retrying this profile with readback.')
       return false
     }
     rows.push({...scene,...row,summary})
     console.log(scene.name,d.buffer.join('×'),summary.meanCalls.toFixed(0),'calls',summary.meanTriangles.toFixed(0),'tris',
       'p50/p95',(summary.gpu||summary.wall).median,(summary.gpu||summary.wall).p95)
     if(plan.id==='retina')await page.screenshot({path:join(run,scene.id+'.jpg'),quality:88,scale:'css'})
   }
   const profile={...plan,method,rows,summary:summarize(rows.flatMap(s=>s.samples))}
   report.profiles.push(profile)
   writeFileSync(join(run,'result.json'),JSON.stringify(report,null,2)+'\n')
   return true
 }finally{await context.close()}
}
for(const plan of plans)if(!await runProfile(plan))await runProfile(plan,true)
assert.deepEqual(issues,[])
// Compare actual simulation positions, independent of wall time or GPU speed.
for(const profile of report.profiles){
 for(const [i,row] of profile.rows.entries()){
   const ref=report.profiles[0].rows[i]
   assert.deepEqual(row.start.p,ref.start.p);assert.deepEqual(row.end.p,ref.end.p)
 }
}
const lines=[
 '# 夜航 70 · 离线渲染耗时',
 '',
 report.device.chip+' · '+report.device.renderer+' · '+report.device.browser,
 '',
 '窗口 1440×900，自动画质固定缩放比例。每场景先预热 48 帧，随后 24 批，每批连续渲染 6 帧。单位为批内每帧平均毫秒，P95 为这些批均值的第 95 百分位。各场景同权。',
 '',
 '每帧按领航输入执行 1/120 秒物理步进、三维渲染与 HUD 更新。GPU timer 统计浏览器扩展报告的批内 GPU 耗时，仅保留有效查询。readPixels 为独立备用测法，每批同步读取一次像素，计入 CPU、GPU 和同步开销。两者不能相加或相减。',
 '',
 '120 Hz 单帧预算为 8.33 毫秒，60 Hz 为 16.67 毫秒。测试跳过逐帧呈现、浏览器合成、真实输入与音频，无法证明屏幕刷新率或整机游戏帧率。',
 '',
 '| 配置 | 场景 | 内部分辨率 | 绘制次数 | 三角形 | 测法 | 有效批次 | 均值 | 中位 | P95 |',
 '|---|---|---|---:|---:|---:|---:|---:|---:|---:|'
]
for(const plan of report.profiles){
 const label='DPR '+plan.dpr+' · '+plan.grade+' × '+plan.scale
 for(const row of [...plan.rows,{name:'五场景',summary:plan.summary,dimensions:plan.rows[0].dimensions}]){
   const s=row.summary
   lines.push('| '+[label,row.name,row.dimensions.buffer.join('×'),Math.round(s.meanCalls),Math.round(s.meanTriangles),
     plan.method,(s.gpu||s.wall).count,(s.gpu||s.wall).mean,(s.gpu||s.wall).median,(s.gpu||s.wall).p95].join(' | ')+' |')
 }
 console.log(plan.id,'combined',JSON.stringify(plan.summary))
}
const prefix=syncOnly?'sync-':''
for(const location of [run,root]){
 writeFileSync(join(location,prefix+'result.json'),JSON.stringify(report,null,2)+'\n')
 writeFileSync(join(location,prefix+'summary.md'),lines.join('\n')+'\n')
}
console.log('Saved .tools/budget/'+prefix+'result.json and .tools/budget/'+prefix+'summary.md')
