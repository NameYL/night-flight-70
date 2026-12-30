// Render all trophy aircraft and earn their medals through the physics and
// scoring path. Turns advance synchronously for this persistence regression.
import {launch} from './browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {courses} from '../src/courses.js'
import {skins} from '../src/skins.js'
import {routePilot} from './route-pilot.mjs'
const [dir='.tools/cups',size='1440x900']=process.argv.slice(2)
const [width,height]=size.split('x').map(Number)
const mobile=width<900
mkdirSync(dir,{recursive:true})
const {ctx,page}=await launch({width,height},{deviceScaleFactor:mobile?2:1,hasTouch:mobile,isMobile:mobile,offline:true})
const hit=sel=>page.locator(sel+':visible').first()[mobile?'tap':'click']({timeout:4200})
const action=id=>hit('[data-action="'+id+'"]')
const shot=async key=>{
 await page.waitForTimeout(490)
 await page.screenshot({path:dir+'/'+key+'.jpg',scale:'css',quality:94})
}
const ready=()=>page.waitForFunction(()=>window.nf?.world?.cine?.frames>5)
const errors=[],totals=[]
page.on('pageerror',m=>errors.push(m.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,700))})
try{
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await ready()
 await page.evaluate(()=>localStorage.clear())
 await page.reload();await ready()
 await action('hangar');await hit('[data-series="4"]')
 for(const s of skins.slice(16)){
    const c=courses[s.index-16]
    await hit('[data-livery="'+s.index+'"]')
    assert.equal(await page.locator('#mount').textContent(),'体验飞行')
    if(!await page.evaluate(()=>nf.ui.hangar.boost))await action('fx')
    await shot(s.id)
    await action('equip')
    await page.waitForFunction(()=>nf.mode==='play')
    assert.deepEqual(await page.evaluate(()=>[nf.settings.skin,nf.flight.free,nf.third,nf.world.ship.skin.id,nf.flight.course.id]),['classic',true,true,s.id,c.id])
    await action('pause');await action('restart')
    assert.equal(await page.evaluate(()=>nf.world.ship.skin.id),s.id)
    await action('pause');await action('menu')
    assert.deepEqual(await page.evaluate(()=>[nf.world.ship.skin.id,nf.log.book.races]),['classic',0])
    await action('hangar');await hit('[data-series="4"]')
 }
 await action('back')
 await page.addScriptTag({content:'window.pilot='+routePilot.toString()})
 for(const [i,c] of courses.entries()){
   const summary=await page.evaluate(({course,weather})=>{
     Object.assign(nf.settings,{course,weather,autoClip:false,mute:true})
     nf.apply()
     nf.start('race');nf.set('play')
     for(let t=0;t<8400;t++)nf.simulate(1/120,pilot(nf.flight,'purple'))
     return {score:nf.summary.score,skin:nf.reward.trophy?.id,medal:nf.summary.medal,ticks:nf.tickCount,saved:nf.reward.saved}
   },{course:c.id,weather:c.weather})
   totals.push(summary)
   assert.ok(summary.saved&&summary.ticks===8400&&summary.score>=c.medals[0]&&summary.medal>0)
   assert.equal(summary.skin,skins[16+i].id)
   if(!i)await shot('awarded')
   await action('menu')
 }
 await page.reload();await ready()
 await action('hangar');await hit('[data-series="4"]')
 assert.equal(await page.locator('#airframes .locked').count(),0)
 await hit('[data-livery="19"]')
 await action('equip');await page.reload();await ready()
 assert.deepEqual(await page.evaluate(()=>[nf.settings.skin,nf.world.ship.skin.id,nf.log.book.races]),['otter','otter',4])
 await action('hangar')
 assert.equal(await page.locator('[data-series="4"]').getAttribute('aria-pressed'),'true')
 await shot('trophies')
 assert.equal(await page.evaluate(()=>nf.world.cine.r.getContext().getError()),0)
 assert.deepEqual(errors,[])
 console.log('PASS',size,totals)
}catch(e){
 errors.push(e.message)
 await shot('failed')
 throw e
}finally{
 writeFileSync(dir+'/test.json',JSON.stringify({size,totals,errors},null,2)+'\n')
 await ctx.close()
}
