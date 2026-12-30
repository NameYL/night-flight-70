// 4 minutes of simulation time. Tick the real physics in batches for regression.
import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir=process.argv[2]||'.tools/cycle'
mkdirSync(dir,{recursive:true})
const {page,ctx}=await launch({width:1440,height:900},{deviceScaleFactor:1,offline:true})
const errors=[],rows=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))})
const hit=id=>page.locator('[data-action="'+id+'"]:visible').first().click({timeout:4500})
try{
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await page.waitForFunction(()=>window.nf?.world?.cine?.frames>5)
 await page.evaluate(()=>{localStorage.clear();Object.assign(nf.settings,{weather:'dusk',course:'classic',acro:false,skin:'classic',timelapse:false,third:false});nf.apply()})
 await hit('weather');await page.locator('[data-opt=timelapse]').check()
 await page.keyboard.press('Escape')
 await hit('free')
 await page.waitForFunction(()=>!!nf.flight.sky)
 await page.evaluate(()=>{nf.loop=()=>{}})
 for(const sec of [1,46,61,106,121,166,181,226,241]){
   const s=await page.evaluate(t=>{
     const f=nf.flight
     while(f.time<t)nf.simulate(1/120,{forward:0,side:0,lift:0,turn:0,boost:false})
     for(let n=0;n<9;n++){nf.draw(1/60);nf.ui.hud()}
     const c=nf.world.cine,w=c.lightLevels
     return {t,sky:f.sky,position:f.p.toArray(),weather:f.weather,light:w[4],wet:w[5],fog:w[6],glass:c.final.uniforms.wetGlass.value,error:c.r.getContext().getError()}
   },sec)
   rows.push(s)
   await page.screenshot({path:dir+'/'+sec+'.jpg',scale:'css',quality:94})
   assert.equal(s.error,0)
   assert.ok(Math.abs(s.wet-s.sky.rain-.2*s.sky.mist)<1e-6)
   assert.ok(Math.abs(s.light-s.sky.dusk-.48*s.sky.mist)<1e-6)
   assert.ok(s.position.every(Number.isFinite))
 }
 assert.deepEqual(rows.filter((_,i)=>!(i%2)).map(s=>s.weather),['dusk','clear','rain','mist','dusk'])
 await hit('pause');await hit('weather');await hit('weather-clear');await hit('resume')
 assert.deepEqual(await page.evaluate(()=>[nf.flight.sky,nf.weather]),[null,'clear'])
 await hit('pause');await hit('menu')
 await hit('race')
 assert.equal(await page.evaluate(()=>!!nf.flight.clock),false)
 assert.deepEqual(errors,[])
 console.log('PASS',rows.length,'snapshots, 4 min 1 s simulated')
}catch(e){
 errors.push(e.message)
 throw e
}finally{
 writeFileSync(dir+'/cycle.json',JSON.stringify({rows,errors},null,2)+'\n')
 await ctx.close()
}
