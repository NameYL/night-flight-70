// Real-time 70 s races. The pilot only supplies controller inputs.
// node qa/season.mjs [.tools/test-dir] [all|classic|lantern|sky|undertow] [1440x900] [1] [main|purple]
import {launch} from './browser.mjs'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {courses} from '../src/courses.js'
import {routePilot} from './route-pilot.mjs'

const [dir='.tools/season',filter='all',size='1440x900',dpr='1',lane='purple',quality='auto']=process.argv.slice(2)
const [width,height]=size.split('x').map(Number)
mkdirSync(dir,{recursive:true})
const {page,ctx}=await launch({width,height},{deviceScaleFactor:+dpr,offline:true,hasTouch:width<900,isMobile:width<900})
const wait=t=>page.waitForTimeout(t)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
const data={size,dpr:+dpr,lane,quality,game:process.env.NF_FILE||'game/NightFlight70.html',runs:[],errors}
const hit=id=>page.locator('[data-action="'+id+'"]:visible').first().click({timeout:4000})
const when=mode=>page.waitForFunction(m=>nf.mode===m,mode,{timeout:20000})
const save=()=>writeFileSync(dir+'/season.json',JSON.stringify(data,null,2))
try{
 await page.goto(pathToFileURL(resolve(data.game)).href+'#qa')
 await page.waitForFunction(()=>window.nf?.world?.cine?.frames>12,null,{timeout:20000})
 await page.evaluate(({quality})=>{
    localStorage.clear()
    nf.log=new nf.log.constructor()
    Object.assign(nf.settings,{course:'classic',weather:'clear',skin:'classic',quality,third:false,assist:true,acro:false,autoClip:true,expo:0,deadzone:.14,mute:false})
    nf.apply(false)
 },{quality})
 await page.addScriptTag({content:'window.pilot='+routePilot.toString()})
 data.browser=ctx.browser()?.version()||await page.evaluate(()=>navigator.userAgent)
 data.renderer=await page.evaluate(()=>{
   const gl=nf.world.cine.r.getContext()
   return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
 })
 const outfits=['classic','phoenix','crane','volt']
 const snapshots=[[3.78,12.7,32,61.9],[4.45,9.3,38.24,64.5],[3.01,17.75,41.4,65],[3.35,13.45,23,66]]
 for(const [j,c] of courses.entries()){
   if(filter!=='all'&&!filter.split(',').includes(c.id))continue
   console.log('Starting',c.id,c.weather,size,quality,lane)
   const shot=key=>page.screenshot({path:dir+'/'+c.id+'-'+key+'.jpg',quality:92,scale:'css'})
   await page.evaluate(({skin,lane})=>{
     nf.settings.skin=skin;nf.apply()
     const pad={mapping:'standard',id:'virtual sticks',connected:true,index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
     let rollTime=6,prev=null
     const stick=x=>x===0?0:Math.sign(x)*(.14+Math.abs(x)*.86)
     window.stats={intervals:[],calls:[],tri:[],next:0,sections:[],first:0,last:0}
     navigator.getGamepads=()=>{
       if(nf.mode!=='play')return []
       const g=nf,f=g.flight,c=g.world.cine,s=window.stats,p=window.pilot(f,lane),now=performance.now()
       if(!prev)s.first=now
       else s.intervals.push(now-prev)
       s.last=prev=now
       s.calls.push(c.r.info.render.calls);s.tri.push(c.r.info.render.triangles)
       if(f.time>=s.next){
         s.sections.push({time:+f.time.toFixed(2),gate:f.index+1,passed:f.passed,kmh:Math.round(f.speed*3.6),score:f.score,combo:f.combo,hits:f.crashes,width:c.buffer.width,height:c.buffer.height})
         s.next+=5
       }
       pad.axes=[p.side,-p.lift,p.turn,-p.forward].map(stick)
       pad.buttons[7].pressed=p.boost;pad.buttons[7].value=+p.boost
       pad.buttons[2].pressed=f.time>=rollTime&&f.energy>23
       if(pad.buttons[2].pressed)rollTime=f.time+11
       return [pad]
     }
   },{skin:outfits[j],lane})
   await hit('courses');await hit('desk-pick'+j);await hit('desk-race')
   await when('count');await when('play')
   for(const [k,t] of snapshots[j].entries()){
     await page.waitForFunction(t=>nf.flight.time>=t,t,{timeout:45000})
     if(k===1||k===2)await page.keyboard.press('v')
     await shot(k+1)
   }
   await when('replay');await wait(510);await shot('replay')
   const report=await page.evaluate(()=>{
     const s=window.stats,g=nf
     const number=x=>+x.toFixed(3)
     const mean=arr=>arr.reduce((a,b)=>a+b,0)/arr.length
     const d=s.intervals.slice().sort((a,b)=>a-b)
     const pct=p=>number(d[Math.floor(p*d.length)])
     const {trail,marks,...race}=g.summary
     return {race,ticks:g.tickCount,samples:trail.length,events:marks.length,realSeconds:number((s.last-s.first)/1000),fps:number(1000/mean(d)),
       frames:d.length,p50:pct(.5),p95:pct(.95),p99:pct(.99),max:number(d.at(-1)),over25:d.filter(t=>t>25).length,over50:d.filter(t=>t>50).length,
       draws:Math.round(mean(s.calls)),triangles:Math.round(mean(s.tri)),sections:s.sections,gl:g.world.cine.r.getContext().getError(),
       audio:g.sound.ctx?.state,track:g.sound.track}
   })
   data.runs.push(report);save()
   console.log(c.id,JSON.stringify({...report,sections:undefined,race:undefined}),report.race.score,report.race.passed,'rings',report.race.crashes,'hits',report.race.missed,'misses')
   assert.equal(report.gl,0);assert.equal(report.samples,1400);assert.equal(report.ticks,8400)
   assert.equal(report.race.course,c.id);assert.equal(report.track,c.id)
   assert.equal(report.race.weather,c.weather)
   await when('result');await wait(350);await shot('result');await hit('menu');await when('menu')
 }
 assert.equal(data.runs.length>0,true)
 assert.deepEqual(errors,[])
 console.log('Finished',dir)
}finally{save();await ctx.close()}
