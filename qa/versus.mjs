// Local multiplayer: simultaneous physical key/touch inputs, two synthetic
// standard gamepads, real flight integrators and the production WebGL pipeline.
import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {routePilot} from './route-pilot.mjs'
const [dir='.tools/versus',size='1440x900']=process.argv.slice(2)
const [width,height]=size.split('x').map(Number),touch=width<900,real=process.argv.includes('--full')
const {page,ctx}=await launch({width,height},{offline:true,hasTouch:touch,isMobile:touch,deviceScaleFactor:touch||real?2:1})
const errors=[],checks=[]
let race,measure
mkdirSync(dir,{recursive:true})
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,660))})
const hit=id=>page.locator('[data-action="'+id+'"]:visible').first()[touch?'tap':'click']({timeout:5000})
const act=id=>hit('vs-'+id)
const wait=t=>page.waitForTimeout(t)
const shot=async id=>{await wait(360);await page.screenshot({path:dir+'/'+id+'.jpg',quality:92,scale:'css'})}
const when=(fn,timeout=6400)=>page.waitForFunction(fn,null,{timeout})
const check=m=>{checks.push(m);console.log('pass',m)}
const release=async()=>{
 if(!touch){await page.keyboard.up('w');await page.keyboard.up('ArrowUp');await page.keyboard.up('ShiftRight');return}
 await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
}
const cd=touch?await ctx.newCDPSession(page):null
try{
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await when(()=>window.nf?.world?.cine?.frames>4)
 await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await page.reload();await when(()=>window.nf?.world?.cine?.frames>5)
 await hit('daily');await act('lobby');await act('pick1');await act('pick0')
 await act('view1');await shot('lobby')
 await act('start');await when(()=>nf.mode==='count')
 await shot('count')
 await when(()=>nf.mode==='play')
 if(touch){
   const position=async (selector,id,fraction)=>{
     const b=await page.locator(selector).boundingBox()
     return {x:b.x+b.width*.5,y:b.y+b.height*fraction,id}
   }
   const a=await position('[data-duo="0"][data-press="1"]',11,.07),b=await position('[data-duo="1"][data-press="1"]',12,.07)
   const gas=await position('[data-duo="1"][data-press="boost"]',13,.5)
   for(const touchPoints of [[a],[a,b],[a,b,gas]])await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints})
 }else{
   await page.keyboard.down('w');await page.keyboard.down('ArrowUp');await page.keyboard.down('ShiftRight')
 }
 await when(()=>nf.duo.pair[0].speed>24&&nf.duo.pair[1].speed>38)
 await shot('flight')
 assert.equal(await page.evaluate(()=>{
    const a=document.getElementById('bothPause').getBoundingClientRect()
    return [...document.querySelectorAll('.duoRight,.duoLeft strong,.duoSpeed,.duoCharge')].some(el=>{
      const b=el.getBoundingClientRect()
      return b.right>a.left&&a.right>b.left&&a.top<b.bottom&&b.top<a.bottom
    })
 }),false,'the clock should not cover score or player labels')
 const physical=await page.evaluate(()=>nf.duo.pair.map(f=>({speed:f.speed,boost:f.boost,energy:f.energy})))
 assert.ok(!physical[0].boost&&physical[1].boost&&physical[0].energy>physical[1].energy&&physical[0].speed<physical[1].speed)
 await release()
 await page.locator('#bothPause')[touch?'tap':'click']()
 await when(()=>nf.mode==='pause')
 await shot('pause')
 const frozen=await page.evaluate(()=>nf.duo.pair.map(f=>f.time))
 await wait(260)
 assert.deepEqual(await page.evaluate(()=>nf.duo.pair.map(f=>f.time)),frozen)
 await act('resume')
 await page.keyboard.press('u')
 assert.deepEqual(await page.evaluate(()=>nf.duo.pair.map(f=>f.resets)),[0,1])
 await page.keyboard.press('v');await page.keyboard.press('p')
 assert.deepEqual(await page.evaluate(()=>nf.duo.cameras.map(c=>c.third)),[true,false])
 check('Both pilots accelerate at once, isolated boost, views and reset, pause freezes both')
 await page.setViewportSize({width:height,height:width})
 await shot('rotate')
 assert.equal(await page.evaluate(()=>nf.world.cine.rows),height>width?1:2)
 await page.setViewportSize({width,height});await wait(180)
 await page.evaluate(()=>{
   const pad=index=>({connected:true,index,mapping:'standard',id:'virtual gamepad '+index,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))})
   window.controllers=[pad(0),pad(1)]
   window.ports=[null,controllers[1]]
   navigator.getGamepads=()=>ports
 })
 await when(()=>nf.duo.ports[1]===1)
 // Holding Menu after plugging in mid-race must leave both players paused.
 await page.evaluate(()=>{controllers[1].buttons[9].pressed=true})
 await wait(310)
 assert.equal(await page.evaluate(()=>nf.mode),'pause','Menu must pause exactly once after hot-plug')
 await page.evaluate(()=>{controllers[1].buttons[9].pressed=false})
 await wait(120)
 await page.evaluate(()=>{controllers[1].buttons[9].pressed=true})
 await wait(310)
 assert.equal(await page.evaluate(()=>nf.mode),'play','Second Menu press resumes')
 await page.evaluate(()=>{controllers[1].buttons[9].pressed=false})
 check('Held Menu after mid-game hot-plug, release and press to resume')
 await page.evaluate(()=>{controllers[1].axes[3]=-1;controllers[1].buttons[7].pressed=true;ports=controllers})
 await when(()=>nf.duo.ports[0]===0&&nf.duo.pair[1].boost)
 await page.evaluate(()=>{ports=[controllers[0]]})
 await when(()=>nf.mode==='pause')
 await page.evaluate(()=>{controllers[1].buttons[7].pressed=false;ports=controllers})
 await act('again')
 assert.deepEqual(await page.evaluate(()=>nf.duo.ports),[0,1])
 check('Orientation, one / two pads, unplug pause and two-controller restart')
 await page.addScriptTag({content:'window.pilot='+routePilot.toString()})
 await page.evaluate(full=>{
    window.timing=[];let prev
    const control=()=>{
       const now=performance.now()
       if(prev)timing.push(now-prev);prev=now;window.viewportSize=[nf.world.cine.buffer.width,nf.world.cine.buffer.height]
       nf.duo.pair.forEach((f,j)=>{
          const v=pilot(f,j?'purple':'main')
          const pad=controllers[j]
          pad.axes=(f.stable?[v.turn,-v.lift,v.side,-v.forward]:[v.side,-v.lift,v.turn,-v.forward]).map(v=>v===0?0:Math.sign(v)*(.14+Math.abs(v)*.86))
          pad.buttons[7].pressed=v.boost;pad.buttons[7].value=+v.boost
       })
    }
    navigator.getGamepads=()=>{if(nf.mode==='play')control();return controllers}
    if(!full){
       nf.set('play')
       for(let i=0;i<8400;i++){
         nf.duo.sample();nf.duo.step(1/120)
       }
    }
 },real)
 if(real){
   for(const [i,t] of [4,13,26,39,55,65].entries()){
     await page.waitForFunction(t=>nf.flight.time>=t,t,{timeout:28000})
     await shot('leg'+(i+1))
   }
   await when(()=>nf.mode==='vsResult',13000)
   measure=await page.evaluate(()=>{
      const arr=timing.slice(1).sort((a,b)=>a-b)
      return {samples:arr.length,avgFPS:1000*arr.length/arr.reduce((a,b)=>a+b,0),p95:arr[Math.floor(arr.length*.95)],max:arr.at(-1),size:window.viewportSize}
   })
 }
 await when(()=>nf.mode==='vsResult',13000)
 await shot('result')
 race=await page.evaluate(()=>({
    ticks:nf.duo.ticks,n:nf.log.book.races,wins:nf.duo.wins,winner:nf.duo.winner,split:nf.world.cine.split,
    pair:nf.duo.results.map(r=>({frames:r.trail.length,score:r.score,passes:r.passed,crashes:r.crashes,misses:r.missed})),
    gl:nf.world.cine.r.getContext().getError()
 }))
 console.log({race,measure},race.pair)
 assert.ok(!race.split&&race.ticks===8400&&race.n===0&&race.gl===0)
 assert.ok(race.pair.every(p=>p.frames===1400&&p.score>10000&&p.passes>20))
 assert.equal(race.wins[race.winner],1)
 await act('replay1');await when(()=>nf.mode==='replay')
 await shot('replay')
 await hit('skip');await when(()=>nf.mode==='vsResult')
 await act('again');await when(()=>nf.mode==='count')
 await page.keyboard.press('Escape');await act('exit')
 await when(()=>nf.mode==='menu')
 await page.evaluate(()=>{navigator.getGamepads=()=>[]})
 await hit('free');await shot('after')
 assert.deepEqual(await page.evaluate(()=>[nf.duo.active,nf.world.cine.split,nf.log.book.races,nf.world.cine.r.getContext().getError()]),[false,false,0,0])
 check('Two complete trials, round win, full-screen replay, rematch and return to single pilot')
 assert.deepEqual(errors,[])
}catch(e){
 await shot('failed').catch(()=>{});errors.push(e.message)
 console.log(await page.evaluate(()=>({mode:nf.mode,dialog:nf.ui.dialog,t:nf.duo.ticks,inputs:nf.duo.inputs,ports:nf.duo.ports})).catch(()=>null))
 throw e
}finally{
 writeFileSync(dir+'/test.json',JSON.stringify({size,real,checks,measure,race,errors},null,2)+'\n')
 await ctx.close()
}
