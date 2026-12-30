import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {routePilot} from './route-pilot.mjs'

const [dir='.tools/championship',size='1440x900']=process.argv.slice(2)
const [width,height]=size.split('x').map(Number),touch=width<900
const {page,ctx}=await launch({width,height},{offline:true,hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1})
mkdirSync(dir,{recursive:true})
const errors=[],rounds=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,660))})
const hit=id=>page.locator('[data-action="'+id+'"]:visible').first()[touch?'tap':'click']({timeout:5500})
const wait=t=>page.waitForTimeout(t)
const shot=async name=>{await wait(415);await page.screenshot({path:dir+'/'+name+'.jpg',scale:'css',quality:93})}
const ready=async()=>{
 await page.waitForFunction(()=>window.nf?.world?.cine?.frames>7)
 await page.addScriptTag({content:'window.pilot='+routePilot.toString()})
}
const league=async()=>{await hit('daily');await hit('league')}
try{
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await ready();await page.evaluate(()=>localStorage.clear())
 await page.reload();await ready()
 await league();await hit('cup-tier2');await hit('cup-tier1')
 await shot('sign')
 await hit('cup-go')
 await page.waitForFunction(()=>nf.mode==='play')
 await wait(1610);await shot('ghosts')
 assert.ok(await page.evaluate(()=>nf.world.pack.every(d=>d.root.visible)))
 await hit('pause');await hit('restart')
 for(let i=0;i<4;i++){
   assert.equal(await page.evaluate(()=>nf.mode),'count')
   const record=await page.evaluate(()=>{
      nf.settings.autoClip=false;nf.set('play')
      for(let j=0;j<8400;j++)nf.simulate(1/120,pilot(nf.flight,'purple'))
      const f=nf.flight
      return {weather:f.weather,stage:f.course.name,passed:f.passed,score:f.score,rank:nf.cup.entry.rank,n:nf.cup.n,tier:nf.cup.tier,standing:nf.reward.cup,stored:nf.reward.saved,gl:nf.world.cine.r.getContext().getError()}
   })
   console.log(record.stage,record.score,record.rank,record.standing.points)
   rounds.push(record)
   assert.ok(record.rank===1&&record.n===i+1&&record.standing.total===(i+1)*10&&record.tier===1&&record.stored&&!record.gl)
   if(!i){
     await shot('first')
     await hit('cup-table');await shot('table')
     await hit('cup-new');await page.keyboard.press('Escape')
     assert.equal(await page.evaluate(()=>nf.cup.n),1)
     await page.reload();await ready();await league()
     assert.deepEqual(await page.evaluate(()=>[nf.cup.n,nf.cup.tier]),[1,1])
   }
   if(i<3)await hit('cup-go')
 }
 await shot('finish')
 await hit('cup-table')
 await page.waitForFunction(()=>nf.mode==='ceremony');await wait(1310)
 await shot('award')
 const poster=page.waitForEvent('download',{timeout:8000})
 await hit('cupPicture')
 await (await poster).saveAs(dir+'/poster.png')
 await hit('cup-standings');await shot('champion')
 const data=await page.evaluate(()=>nf.log.book)
 assert.equal(data.races,4)
 assert.equal(data.cupFinishes,1)
 assert.deepEqual(data.titles,[1])
 assert.ok(data.badges.includes('crowned'))
 await page.reload();await ready();await league();await hit('cup-new')
 assert.equal(await page.evaluate(()=>nf.cup.n),0)
 await hit('back');await hit('hangar');await hit('streams');await hit('stream-royal')
 await shot('royal')
 await hit('equip')
 await page.reload();await ready()
 assert.equal(await page.evaluate(()=>nf.settings.stream),'royal')
 assert.deepEqual(errors,[])
 console.log('PASS cup standings, restart, season resume, crown and persistent trail',size)
}catch(e){
 errors.push(e.message);await shot('failed');throw e
}finally{
 writeFileSync(dir+'/test.json',JSON.stringify({size,errors,rounds},null,2)+'\n')
 await ctx.close()
}
