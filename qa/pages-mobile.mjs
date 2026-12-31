// Public single-player entry. Uses visible controls with an isolated mobile
// profile. --seed before a release and --upgrade afterwards test the old cache.
import {chromium,webkit} from 'playwright-core'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const has=k=>process.argv.includes('--'+k)
const wk=has('webkit'),seed=has('seed'),upgrade=has('upgrade')
const base='https://nameyl.github.io/night-flight-70/'
const dir=resolve('.tools/v210/live',wk?'webkit':seed||upgrade?'upgrade':'touch')
mkdirSync(dir,{recursive:true})
process.env.TMPDIR=dir
const env={...process.env,HOME:dir,TMPDIR:dir}
const opts={hasTouch:true,isMobile:true,viewport:{width:393,height:852},deviceScaleFactor:2}
const browser=wk?await webkit.launch({headless:true,env}):null
const ctx=wk?await browser.newContext(opts):await chromium.launchPersistentContext(dir+'/profile',{
  ...opts,channel:'chrome',env,headless:true,args:['--no-first-run','--disable-sync','--enable-gpu','--use-angle=metal','--disable-background-networking','--mute-audio']})
const p=ctx.pages()[0]||await ctx.newPage()
p.setDefaultTimeout(45000)
p.setDefaultNavigationTimeout(70000)
const errors=[],network=[],log=[],snap=async name=>{
  await p.waitForTimeout(350)
  await p.screenshot({path:dir+'/'+name+'.jpg',scale:'css',type:'jpeg',quality:93})
}
p.on('pageerror',err=>errors.push(err.message))
p.on('request',r=>{if(r.url().startsWith('https:'))network.push(r.url())})
const tap=a=>p.locator('[data-action="'+a+'"]:visible').first().tap()
const hold=()=>p.waitForFunction(()=>document.querySelector('#gear')?.innerText.includes('悬停'))
const digest=data=>createHash('sha256').update(data).digest('hex')
const html=readFileSync(seed?'.tools/v210/previous/index.html':'docs/index.html')
const expected=digest(html)
const check=message=>{console.log('PASS',message);log.push(message)}
const cache=async()=>{
 await p.waitForFunction(()=>!!navigator.serviceWorker?.controller)
 await p.waitForFunction(async expected=>{
  // A freshly installed cache can exist before its worker controls the page.
  // Wait for takeover before cutting the network for the first offline launch.
  const reg=await navigator.serviceWorker.getRegistration()
  if(!reg||reg.installing||reg.waiting||reg.active?.state!=='activated'||
     navigator.serviceWorker.controller!==reg.active)return false
  const entries=(await caches.keys()).filter(s=>s.startsWith('nf70:/night-flight-70/:'))
  if(entries.length!==1)return false
  const c=await caches.open(entries[0]),r=await c.match('./index.html')
  if(!r||(await c.keys()).length!==6)return false
  const bytes=await crypto.subtle.digest('SHA-256',await r.arrayBuffer())
  return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')===expected
 },expected,{polling:350})
}
const chosen=async()=>{
 const t=p.locator('#atlas .atlasStops [aria-pressed=true]')
 await t.waitFor()
 assert.equal(await t.textContent(),'六食堂')
}
try{
 await ctx.setOffline(false)
 const entry=seed||upgrade?base:base+'#campus/xipu/6'
 const response=await p.goto(entry,{waitUntil:'load'})
 assert.equal(response.status(),200)
 console.log('Response',response.status(),await p.title(),'through worker',response.fromServiceWorker())
 if(!wk)assert.equal(digest(await response.body()),expected)
 if(seed||upgrade){
   await p.locator('#home:visible').waitFor()
   if(seed){
     await cache()
     await p.evaluate(()=>localStorage.setItem('releaseTestMarker','2.0'))
     await snap('old')
     check('Old public build installed in isolated mobile profile')
   }else{
     assert.ok(response.fromServiceWorker())
     assert.equal(await p.evaluate(()=>localStorage.getItem('releaseTestMarker')),'2.0')
     await p.locator('[data-action=atlas-open]:visible').waitFor()
     await cache()
     await tap('atlas-open');await tap('atlas-pick0');await tap('atlas-point5')
     await chosen();await tap('atlas-free');await hold()
     check('2.0 player received new HTML and offline cache, local data kept')
     await ctx.setOffline(true)
     const offline=await p.goto(base+'index.html#campus/xipu/6')
     assert.ok(offline.fromServiceWorker())
     await chosen();await tap('atlas-free');await hold();await snap('offline')
     check('Offline cold navigation from upgraded cache and new dining flight')
   }
 }else{
   await chosen()
   assert.ok((await p.title()).includes('v2.1.0'))
   assert.equal(await p.evaluate(()=>window.nf),undefined)
   assert.ok(!network.some(u=>u.includes('/album/')))
   await snap('select')
   await p.setViewportSize({width:852,height:393})
   await tap('atlas-free');await hold()
   assert.equal(await p.locator('.stick:visible').count(),2)
   await snap('takeoff')
   if(!wk){
     const session=await ctx.newCDPSession(p)
     const box=await p.locator('[data-stick=right]').boundingBox()
     await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:2,x:box.x+box.width*.5,y:box.y+box.height*.046}]})
     await p.waitForFunction(()=>parseInt(document.querySelector('#speed').textContent)>80)
     await p.waitForTimeout(1580);await snap('hall')
     await p.waitForTimeout(4200)
     await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
     await hold();await snap('arrive')
   }else{
     await tap('cruise')
     await p.waitForFunction(()=>parseInt(document.querySelector('#speed').textContent)>75)
     await p.waitForTimeout(1800);await snap('hall')
     await tap('cruise');await hold()
   }
   await tap('view');await snap('third')
   await tap('pause');await tap('menu')
   await p.locator('#home:visible').waitFor()
   check('Mobile portrait deep link, landscape flight, accelerate, brake, camera, pause and menu')
   const album=await p.goto(base+'album/')
   assert.equal(album.status(),200)
   await p.locator('#fly').waitFor()
   await p.waitForFunction(()=>[...document.images].some(i=>i.naturalWidth===1600))
   await snap('album')
   await p.locator('#fly').tap();await chosen()
   await tap('atlas-race')
   await p.waitForSelector('body[data-screen=play] #hud:visible')
   await tap('cruise')
   await p.waitForFunction(()=>parseInt(document.querySelector('#speed').textContent)>60)
   await snap('race')
   check('Published photo album links to Xipu. Race starts after countdown.')
 }
 assert.deepEqual(errors,[])
 writeFileSync(dir+'/'+(seed?'seed':'checks')+'.json',JSON.stringify({expected,log,errors,network:network.length},null,2))
}catch(error){console.error(errors);await snap('error').catch(()=>{});throw error}
finally{await ctx.close();await browser?.close()}
