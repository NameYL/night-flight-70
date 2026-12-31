// Offline photo book and desktop shortcuts. Run --check-only to limit
// browser activity to the album itself, --webkit for the touch/WebKit path.
import {launch} from './browser.mjs'
import {webkit} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {campusPlans} from '../src/campusPlans.js'

const isWK=process.argv.includes('--webkit')
const only=process.argv.includes('--check-only')
const quick=process.argv.includes('--quick')
const root=process.env.NF_PACKAGE||'.'
const label=process.env.NF_TAG||'album'
assert.match(label,/^[a-zA-Z0-9_-]+$/)
const out=resolve('.tools/art22',label)
const profile=resolve('.tools/art22',label+'-profile')
mkdirSync(out,{recursive:true});mkdirSync(profile,{recursive:true})
const viewport={width:1440,height:900}
const opts={viewport,hasTouch:isWK,isMobile:isWK,offline:true,deviceScaleFactor:1}
process.env.NF_PROFILE='albumProbe'
process.env.TMPDIR=profile
if(only)opts.args=['--disable-gpu','--disable-background-networking','--no-first-run','--disable-sync','--disable-component-update','--no-pings','--host-resolver-rules=MAP * ~NOTFOUND','--mute-audio']
const browser=isWK?await webkit.launch({headless:true,env:{...process.env,HOME:profile,TMPDIR:profile}}):null
const ctx=browser?await browser.newContext(opts):(await launch(viewport,opts)).ctx
const page=ctx.pages()[0]||await ctx.newPage(),errors=[],visited=new Set(),sizes=[]
page.setDefaultTimeout(15000)
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const open=n=>pathToFileURL(resolve(root,n)).href
const game=open('game/NightFlight70.html'),album=open('交大航线图册.html')
const go=async(sel,n=0)=>page.locator(sel).nth(n)[isWK?'tap':'click']()
const look=async name=>{
  await page.evaluate(async()=>Promise.all([...document.images].filter(i=>i.src).map(i=>i.decode())))
  await page.waitForTimeout(127)
  await page.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:94,scale:'css'})
}
try{
 await page.goto(album)
 await page.locator('#fly').waitFor()
 const current=()=>page.locator('#spot').textContent()
 assert.equal(await current(),'六食堂')
 await look('dining')
 const fit=async(w,h)=>{
   await page.setViewportSize({width:w,height:h});await page.waitForTimeout(110)
   const issues=await page.evaluate(()=>{
     const result=[]
     if(document.documentElement.scrollWidth>innerWidth+1)result.push('width')
     for(const el of document.querySelectorAll('button,a,.thumb span,h1')){
       if(!el.getClientRects().length)continue
       const r=el.getBoundingClientRect()
       if(r.left< -1||r.right>innerWidth+1||r.width<=0||r.height<=0)result.push(el.textContent)
       if(el.matches('.thumb span')&&r.width>el.parentElement.offsetWidth+1)result.push('text '+el.textContent)
     }
     return result
   })
   sizes.push({w,h,issues})
   if(issues.length||[320,390,844,1280,1024].includes(w))await look('size-'+w)
 }
 if(!quick){
   for(const [w,h] of [[320,568],[360,640],[390,844],[430,932],[568,320],[667,375],[844,390],[768,1024],[1024,768],[1280,720],[1440,900]])await fit(w,h)
   await page.mouse.move(4,4)
   await go('#topbar .compare')
   assert.equal(await page.locator('#range').isVisible(),true)
   const r=await page.locator('#range').boundingBox()
   await page.mouse.move(r.x+r.width*.46,r.y+r.height/2)
   await page.mouse.down()
   await page.mouse.move(r.x+r.width*.69,r.y+r.height/2,{steps:9})
   await page.mouse.up()
   assert.ok(Math.abs((await page.locator('#range').inputValue())-69)<=2)
   await page.locator('#range').press('ArrowLeft')
   await look('contrast')
   await go('#zoom');await look('large')
   await page.keyboard.press('Escape')
   assert.equal(await page.locator('#zoom').isVisible(),true)
   await page.keyboard.press('c')
   assert.equal(await page.locator('#range').isVisible(),false)
   await page.keyboard.press('ArrowDown')
   assert.equal(await current(),'南门')
   await page.keyboard.press('ArrowUp')
   assert.equal(await current(),'六食堂')
   for(let i=0;i<4;i++){
     await go('#tabs button',i)
     const campus=campusPlans[i]
     for(let j=0;j<6;j++){
        await go('#stops button',j)
        const title=campus.scenes[j][0]
        assert.equal(await current(),title)
        assert.equal(await page.locator('#fly').evaluate(a=>a.href),game+'#campus/'+campus.id+'/'+(j+1))
        const n=await page.locator('#frames button').count()
        const test=(split=false)=>page.evaluate(async split=>{
          const imgs=split?[document.querySelector('#now'),document.querySelector('#old')]:[document.querySelector('#now')]
          return Promise.all(imgs.map(async a=>{await a.decode();return [a.getAttribute('src'),a.naturalWidth,a.naturalHeight]}))
        },split)
        const collect=rows=>{for(const [src,w,h] of rows){assert.deepEqual([w,h],[1600,900]);visited.add(src)}}
        // Programmatic clicks exercise every thumbnail without motion waits.
        for(let p=0;p<n;p++){
          await page.locator('#frames button').nth(p).evaluate(b=>b.click())
          collect(await test())
        }
        await go('#topbar .compare')
        collect(await test(true))
        await go('#topbar .compare')
        if(j===5)await look(campus.id)
     }
   }
   assert.ok(visited.size>=125)
 }
 await page.goto(album+'#xipu/6/3')
 await page.waitForFunction(()=>document.querySelector('#shot')?.textContent==='入口')
 await page.reload();await page.locator('#shot').waitFor()
 assert.equal(await page.locator('#shot').textContent(),'入口')
 if(!only){
   if(isWK)await page.setViewportSize({width:390,height:844})
   await go('#fly')
   const selected=page.locator('#atlas .atlasStops [aria-pressed=true]')
   await selected.waitFor()
   assert.equal(await selected.textContent(),'六食堂')
   await page.waitForTimeout(620)
   await look('atlas')
   await go('[data-action=atlas-free]')
   await page.locator('#hud [data-action=pause]:visible').first().waitFor()
   await page.goto(open('从六食堂起飞.html'),{waitUntil:'commit'}).catch(e=>{if(!/abort/i.test(e.message))throw e})
   await selected.waitFor()
   assert.equal(await selected.textContent(),'六食堂')
   assert.equal(await page.evaluate(()=>window.nf),undefined)
   await go('[data-action=atlas-free]')
   await page.locator('#hud [data-action=pause]:visible').first().waitFor()
   await page.waitForTimeout(540)
   await look('play')
 }
 writeFileSync(out+'/check.json',JSON.stringify({visited:visited.size,errors,sizes},null,2))
 console.log('Photos',visited.size,'Layouts',sizes.length,'Game launch',!only,'WebKit',isWK)
 assert.deepEqual(errors,[])
 assert.deepEqual(sizes.flatMap(x=>x.issues),[])
}finally{await ctx.close();await browser?.close()}
