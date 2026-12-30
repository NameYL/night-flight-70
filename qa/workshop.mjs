// End-to-end course editor and URL round-trip. Use only the separate browser profile.
import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {parseRouteLink,packPlan} from '../src/blueprint.js'
import {routePilot} from './route-pilot.mjs'
const [dir='.tools/workshop',size='1440x900']=process.argv.slice(2)
const [width,height]=size.split('x').map(Number),touch=width<900
mkdirSync(dir,{recursive:true})
const {ctx,page}=await launch({width,height},{hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1,offline:true})
const base=pathToFileURL(resolve('game/NightFlight70.html')).href
const errors=[],checks=[]
const record=name=>{console.log('pass',name);checks.push(name)}
const observe=p=>{
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))})
}
observe(page)
const hit=(key,p=page)=>p.locator('[data-action="'+key+'"]:visible').first()[touch?'tap':'click']({timeout:5000})
const make=key=>hit('make-'+key)
const ready=()=>page.waitForFunction(()=>window.nf?.world?.cine?.frames>5)
const shot=async(id,p=page)=>{await p.waitForTimeout(360);await p.screenshot({path:dir+'/'+id+'.jpg',scale:'css',quality:92})}
const code=()=>page.evaluate(()=>nf.workshop.code)
const count=()=>page.evaluate(()=>nf.workshop.plan.points.length)
const edit=async()=>{
 const start=await page.evaluate(()=>{
    const w=nf.workshop
    const v=w.chart.project(w.current[0],w.current[2]),b=w.chart.canvas.getBoundingClientRect()
    return [v.x+b.x,v.y+b.y]
 })
 const [x,y]=start
 if(touch){
   const cdp=await ctx.newCDPSession(page)
   const set=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y])=>({x,y,id:101}))})
   await set('touchStart',[[x,y]])
   for(let j=1;j<6;j++)await set('touchMove',[[x+j,y]])
   await set('touchEnd',[])
   await cdp.detach()
 }else{
   await page.mouse.move(x,y);await page.mouse.down()
   await page.mouse.move(x+5,y,{steps:5})
   await page.mouse.up()
 }
}
try{
 await page.goto(base+'#qa');await ready();await page.evaluate(()=>localStorage.clear());await page.reload();await ready()
 await hit('daily');await make('list');await shot('library');await make('sample1')
 await shot('map')
 const original=await code()
 await edit();const edited=await code()
 assert.notEqual(edited,original)
 await make('undo');assert.equal(await code(),original)
 await make('redo');assert.equal(await code(),edited)
 await make('undo')
 await make('next');await make('add');assert.equal(await count(),17)
 await make('remove');assert.equal(await count(),16);assert.equal(await code(),original)
 await make('in');await make('out');await make('fit')
 await make('control');await make('control')
 for(let i=0;i<4;i++)await make('weather')
 assert.equal(await code(),original)
 record('Drag a gate, undo, redo, insert, remove, zoom and switch flight conditions')
 await page.locator('#gateHeight').evaluate(el=>{el.value=280;el.dispatchEvent(new InputEvent('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))})
 assert.equal(await page.locator('[data-action=make-race]').isDisabled(),true)
 await shot('warning');await make('undo')
 assert.equal(await code(),original)
 record('Detect an illegal route, stop saving and flying, undo to a usable state')
 await page.locator('#draftName').fill('锦江挑战 70')
 await page.locator('#draftName').blur()
 await make('save');await make('link')
 const url=await page.locator('#shareText').inputValue()
 const trip=parseRouteLink(new URL(url).hash)
 assert.equal(trip.plan.name,'锦江挑战 70')
 const data=await code()
 assert.equal(packPlan(trip.plan),data)
 await make('back');await make('exit')
 await make('saved0');assert.equal(await code(),data)
 await make('race')
 await page.waitForFunction(()=>nf.mode==='play')
 await shot('launch')
 await hit('pause');await make('resume')
 assert.equal(await code(),data)
 record('Save a route, load it from favourites and return to editing from pause')
 await page.addScriptTag({content:'window.pilot='+routePilot.toString()})
 const s=await page.evaluate(()=>{
   nf.settings.autoClip=false
   nf.workshop.action('race');nf.set('play')
   for(let t=0;t<8400;t++)nf.simulate(1/120,pilot(nf.flight))
   const f=nf.flight
   return {mode:nf.mode,races:nf.log.book.races,score:nf.summary.score,lap:f.lap,gates:f.passed,saved:nf.reward.saved,best:nf.workshop.best(nf.workshop.code),ticks:nf.tickCount}
 })
 assert.ok(s.mode==='result'&&s.races===0&&s.lap>0&&s.score>5000&&s.saved&&s.best===s.score&&s.ticks===8400)
 await shot('result');await hit('replay')
 await page.waitForFunction(()=>nf.mode==='replay')
 await shot('replay')
 assert.ok((await page.textContent('#clipLabel')).includes('锦江挑战 70'))
 await hit('skip');await make('link')
 const scored=await page.locator('#shareText').inputValue()
 assert.equal(parseRouteLink(new URL(scored).hash).score,s.score)
 await make('back');await make('resume')
 await page.reload();await ready()
 assert.equal(await page.evaluate(code=>nf.workshop.best(code),data),s.score)
 assert.equal(await page.evaluate(()=>nf.log.book.races),0)
 record('70 s simulated race, multi-lap PB, replay, score link, persistent storage isolated from official scores')
 const guest=await ctx.newPage();observe(guest)
 await guest.goto(base+new URL(scored).hash)
 await guest.waitForSelector('[data-screen=workshop]',{state:'attached',timeout:8000})
 await shot('invite',guest)
 assert.ok((await guest.textContent('#gateIssue')).includes(String(s.score)))
 await hit('make-race',guest)
 await guest.waitForSelector('[data-screen=play]',{state:'attached',timeout:7500})
 await guest.waitForTimeout(350)
 assert.ok((await guest.textContent('#mission')).includes(String(s.score)))
 assert.equal(await guest.evaluate(()=>!!window.nf),false)
 await guest.close()
 record('Another tab opens the invitation directly without QA access and races the same score')
 assert.deepEqual(errors,[])
}catch(e){
 errors.push(e.message)
 await shot('failed')
 throw e
}finally{
 writeFileSync(dir+'/test.json',JSON.stringify({size,checks,errors},null,2)+'\n')
 await ctx.close()
}
