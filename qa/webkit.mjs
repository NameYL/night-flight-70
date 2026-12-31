// Run after installing the matching Playwright WebKit runtime. This checks
// macOS WebKit with touch emulation. It is not a test on iPhone hardware.
import {webkit} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const online=process.argv.includes('--pages')
const dir=resolve('.tools/webkit',online?'pages':'file')
mkdirSync(dir,{recursive:true})
process.env.TMPDIR=dir
const browser=await webkit.launch({headless:true,env:{...process.env,HOME:dir,TMPDIR:dir}})
const ctx=await browser.newContext({viewport:{width:393,height:852},hasTouch:true,isMobile:true,deviceScaleFactor:2,offline:!online,acceptDownloads:true})
const page=await ctx.newPage()
const url=(online?'https://nameyl.github.io/night-flight-70/':pathToFileURL(resolve('game/NightFlight70.html')).href)+'#qa'
const data={online,version:browser.version(),errors:[],checks:[]}
page.on('pageerror',e=>data.errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')data.errors.push(m.text().slice(0,500))})
const shot=async name=>{await page.waitForTimeout(450);await page.screenshot({path:dir+'/'+name+'.jpg',quality:91,scale:'css'})}
const tap=a=>page.locator('[data-action="'+a+'"]:visible').first().tap({timeout:5500})
const check=item=>{console.log('PASS',item);data.checks.push(item)}
page.setDefaultTimeout(16000)
try{
 await page.goto(url)
 await page.waitForFunction(()=>window.nf?.world?.cine?.frames>6)
 await tap('mute')
 await shot('portrait')
 await tap('hangar');await page.locator('[data-livery="7"]').tap();await tap('equip')
 assert.equal(await page.evaluate(()=>nf.settings.skin),'hotpot')
 await page.setViewportSize({width:852,height:393})
 await tap('free')
 assert.equal(await page.locator('.stick:visible').count(),2)
 await tap('cruise')
 await page.waitForFunction(()=>nf.flight.speed>21)
 // A real mouse press at the same point must still be allowed after touch.
 await tap('view')
 assert.equal(await page.evaluate(()=>nf.third),true)
 await page.locator('#pov').click()
 assert.equal(await page.evaluate(()=>nf.third),false)
 await tap('view')
 await shot('flight')
 assert.equal(await page.evaluate(()=>nf.cruise&&nf.third),true)
 check('Portrait hangar, touch, landscape resize, two visible sticks, cruise, camera, genuine mouse after touch')
 await page.waitForFunction(()=>nf.flight.time>7.3)
 await tap('pause');await tap('roamReplay');await tap('playPause')
 await tap('photo');await tap('film');await tap('grid')
 await shot('photo')
 await tap('exitphoto');await tap('skip')
 assert.equal(await page.evaluate(()=>nf.mode),'pause')
 await tap('menu')
 await tap('race');await page.waitForFunction(()=>nf.mode==='play')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>nf.flight.passed>0)
 await page.keyboard.up('w');await shot('gate')
 check('Free replay, pause, photography, race countdown and first gate')
 {
   await tap('pause');await tap('menu');await tap('atlas-open')
   for(let i=0;i<4;i++){
     await tap('atlas-pick'+i);await tap('atlas-point1');await shot('atlas-'+i)
     await tap('atlas-free')
     await page.waitForFunction(()=>nf.flight.stable&&nf.flight.holding&&nf.world.campus?.id===nf.flight.course.id)
     await shot('spot-'+i)
     await tap('pause');await tap('atlas-open')
   }
   await tap('atlas-exit')
   assert.ok(await page.evaluate(()=>nf.world.downtown.visible&&!nf.world.campus))
   check('Mode 2 hover at four campus sites, switching between campuses and returning downtown')
 }
 data.gl=await page.evaluate(()=>nf.world.cine.r.getContext().getError())
 assert.equal(data.gl,0)
 assert.deepEqual(data.errors,[])
}catch(e){
 console.log(data.errors);await shot('failed').catch(()=>{});throw e
}finally{
 writeFileSync(dir+'/result.json',JSON.stringify(data,null,2)+'\n')
 await browser.close()
}
