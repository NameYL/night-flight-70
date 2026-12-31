// Run against a ZIP extracted into .tools/夜航 70, or the published Pages site.
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,readdirSync} from 'node:fs'
const online=process.argv.includes('--pages')
const touch=process.argv.includes('--touch')
const win=process.platform==='win32'
// The hosted Windows VM draws WebGL in software. Keep the desktop layout,
// lower pixel count, and exercise keyboard controls as well as pointer input.
const software=!online&&!touch&&process.env.NF_SOFTWARE_GL==='1'
const mac=process.argv.includes('--mac')
const folder=mac?'夜航70':'NightFlight70'
const target=online?'https://nameyl.github.io/night-flight-70/':pathToFileURL(resolve(process.env.NF_PORTABLE_ROOT||'.tools/夜航 70',folder,'game/NightFlight70.html')).href
const tmp=resolve('.tools/tmp')
mkdirSync(tmp,{recursive:true})
process.env.TMPDIR=tmp
const args=['--no-first-run','--disable-sync','--disable-background-networking','--mute-audio']
if(!win)args.push('--enable-gpu','--use-angle=metal')
const browser=await chromium.launch({headless:true,channel:win?'msedge':'chrome',args,
  env:win?process.env:{...process.env,HOME:resolve('.tools')}})
try{
  const ctx=await browser.newContext({offline:!online,hasTouch:touch,isMobile:touch,
    viewport:touch?{width:844,height:390}:software?{width:960,height:540}:{width:1366,height:768},
    deviceScaleFactor: touch ? 2 : software ? 0.5 : 1})
  const page=await ctx.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,450))})
  page.setDefaultTimeout(software?120000:40000)
  const response=await page.goto(target,{waitUntil:'load'})
  if(online){
    assert.equal(response.status(),200)
    assert.ok((await response.body()).equals(readFileSync('docs/index.html')),'Production HTML differs from the tested build')
  }
  await page.waitForSelector('#home:visible')
  console.log('Menu loaded',await page.title(),browser.version())
  const hit=async sel=>{
    const target=page.locator(sel)
    if(touch)return target.tap()
    if(!software||sel==='#locker'||sel.includes('"skip"'))return target.click()
    await target.waitFor({state:'visible'})
    assert.ok(await target.isEnabled(),sel)
    await target.press('Enter')
  }
  await page.waitForSelector('#routeSwitch:visible')
  assert.equal(await page.locator('#nav [data-action=daily]').textContent().then(s=>s.trim()),'挑战中心')
  await hit('#locker')
  assert.equal(await page.locator('#airframes button').count(),16)
  await hit('[data-series="4"]')
  assert.equal(await page.locator('#airframes button').count(),4)
  await hit('[data-series="0"]')
  await hit('[data-livery="6"]')
  await hit('#mount')
  await hit('[data-action="free"]')
  await page.waitForSelector('#hud:visible')
  assert.equal(await page.locator('.stick:visible').count(),touch?2:0)
  if(touch){
    const point=async(sel,id,ratio=.5)=>{
      const {x,y,width,height}=await page.locator(sel).boundingBox()
      return {id,x:x+width/2,y:y+height*ratio}
    }
    const stick=await point('[data-stick="right"]',1,.14)
    const boost=await point('#nitro',2)
    const cdp=await ctx.newCDPSession(page)
    const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    await send('touchStart',[stick])
    await send('touchStart',[stick,boost])
    await page.waitForFunction(()=>parseInt(document.querySelector('#speed').textContent)>45&&parseInt(document.querySelector('#energy').textContent)<100)
    await page.screenshot({path:process.env.NF_PORTABLE_ROOT?resolve(process.env.NF_PORTABLE_ROOT,folder,'..','phone-flight.png'):'.tools/phone-flight.png'})
    await send('touchEnd',[])
  }else{
    await page.keyboard.down('w')
    await page.waitForFunction(()=>parseInt(document.querySelector('#speed').textContent)>45)
    await page.keyboard.up('w')
  }
  console.log('Flight speed (km/h)',await page.locator('#speed').textContent())
  await hit('#hud [data-action="pause"]')
  await hit('#card [data-action="menu"]')
  await hit('[data-action="race"]')
  await page.waitForSelector('body[data-screen="play"] #hud:visible')
  if(online){
    await page.waitForFunction(()=>!!navigator.serviceWorker?.controller)
    const keys=await page.evaluate(async()=>{
      const id=(await caches.keys()).find(k=>k.startsWith('nf70:'))
      return (await (await caches.open(id)).keys()).map(request=>new URL(request.url).pathname.split('/').pop()).sort()
    })
    assert.deepEqual(keys,['apple-touch-icon.png','index.html','manifest.webmanifest','nf70-192.png','nf70-512.png','nf70-maskable.png'])
    await ctx.setOffline(true)
    const cached=await page.reload({waitUntil:'load'})
    assert.ok(cached.fromServiceWorker())
    assert.ok((await cached.body()).equals(readFileSync('docs/index.html')))
    await page.waitForSelector('#home:visible')
    await hit('[data-action="free"]')
    await page.waitForSelector('body[data-screen="play"] #hud:visible')
    console.log('PASS offline relaunch from live Pages service worker with all six cached assets')
  }
  if(!online&&process.env.NF_PORTABLE_ROOT){
    const demo=resolve(process.env.NF_PORTABLE_ROOT,folder,'示范航迹')
    const samples=readdirSync(demo).filter(k=>k.endsWith('.nf70')).sort()
    assert.equal(samples.length,4)
    const action=name=>hit('[data-action="'+name+'"]:visible')
    await action('pause');await action('menu')
    for(const [i,file] of samples.entries()){
      console.log('Opening packaged replay',i+1,file)
      await action('career')
      await page.locator('#ghostFile').setInputFiles(resolve(demo,file))
      await page.waitForSelector('#card[data-kind="invite"]')
      assert.ok((await page.locator('#card .banner').textContent()).includes(['犀浦','峨眉','东部','唐山'][i]))
      await action('guestReplay');await page.waitForSelector('#replay:visible')
      await page.waitForTimeout(360)
      await page.waitForSelector('#replay [data-action="skip"]:visible')
      if(software&&i%2)await page.keyboard.press('Escape')
      else await action('skip')
      await page.waitForSelector('#card[data-kind="invite"]')
      console.log('PASS replay',i+1,'returned to invitation',software&&i%2?'Escape':'pointer')
      await hit('#card .close')
    }
    assert.ok(!await page.evaluate(()=>window.nf),'No QA-only runtime enabled for packaged users')
    console.log('PASS all four packaged .nf70 examples in an offline browser')
  }
  assert.deepEqual(errors,[])
  console.log('PASS',touch?'touch + simultaneous boost':'keyboard',online?'GitHub Pages':mac?'macOS ZIP':'Windows ZIP', 'hangar, free flight, pause, race')
}finally{await browser.close()}
