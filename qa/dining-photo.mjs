// Exercise the same shortcut, camera controls, PNG download and brake/restore
// that a player gets, without enabling the developer runtime.
import {launch} from './browser.mjs'
import {webkit} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const wk=process.argv.includes('--webkit'),rain=process.argv.includes('--rain')
const stage=wk?'macKit':rain?'winRain':'macDusk'
const folder=rain?'NightFlight70':'夜航70'
const root=resolve('.tools/local21/extracted',folder)
const out=resolve('.tools/art22/shutter',stage)
mkdirSync(out,{recursive:true})
const viewport={width:1600,height:900}
process.env.NF_PROFILE='shutter_'+stage
const browser=wk?await webkit.launch({headless:true,downloadsPath:out,env:{...process.env,HOME:out,TMPDIR:out}}):null
const settings={viewport,offline:true,deviceScaleFactor:1,acceptDownloads:true}
const ctx=browser?await browser.newContext(settings):(await launch(viewport,settings)).ctx
const page=ctx.pages()[0]||await ctx.newPage()
const errors=[],requests=[],pictures=[]
const url=pathToFileURL(resolve(root,'从六食堂起飞.html')).href
const act=id=>page.locator('[data-action="'+id+'"]:visible').first().click()
const gear=()=>page.locator('#gear').textContent()
const waitHold=()=>page.waitForFunction(()=>document.querySelector('#gear').innerText.includes('悬停'))
page.setDefaultTimeout(12000)
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.message))
page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
try{
 await page.goto(url,{waitUntil:'commit'}).catch(e=>{if(!/abort/i.test(e.message))throw e})
 const spot=page.locator('#atlas .atlasStops [aria-pressed=true]')
 await spot.waitFor()
 assert.equal(await spot.textContent(),'六食堂')
 assert.equal(await page.evaluate(()=>window.nf),undefined)
 if(rain){
   for(let i=0;i<4;i++){
     if((await page.locator('[data-action=atlas-weather]').textContent()).includes('雨'))break
     await act('atlas-weather')
   }
 }
 const weather=await page.locator('[data-action=atlas-weather]').textContent()
 if(rain)assert.ok(weather.includes('雨'))
 await act('atlas-free')
 await waitHold()
 for(let j=0;j<3&&!(await gear()).includes('柔和');j++){
   const last=await gear()
   await act('gear')
   await page.waitForFunction(t=>document.querySelector('#gear').textContent!==t,last)
 }
 assert.ok((await gear()).includes('柔和'))
 const leg=async ms=>{
   await page.keyboard.down('w')
   await page.waitForFunction(()=>Number(document.querySelector('#speed').innerText)>30)
   await page.waitForTimeout(ms)
   await page.keyboard.up('w')
   await waitHold()
 }
 const orbit=async(dx,dy)=>{
   await page.mouse.move(720,420);await page.mouse.down()
   await page.mouse.move(720+dx,420+dy,{steps:14});await page.mouse.up()
 }
 const capture=async id=>{
   const grab=page.waitForEvent('download')
   await act('snap')
   const file=await grab
   assert.match(file.suggestedFilename(),/^夜航70-[0-9]+\.png$/)
   const target=out+'/'+id+'.png'
   await file.saveAs(target)
   const bits=readFileSync(target)
   assert.equal(bits.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
   const [width,height]=[bits.readUint32BE(16),bits.readUint32BE(20)]
   assert.ok(width>=1400&&height>=780&&bits.length>80000)
   const stats=await page.evaluate(async d=>{
     const i=new Image()
     i.src='data:image/png;base64,'+d
     await i.decode()
     const c=document.createElement('canvas')
     c.width=96;c.height=54
     const ctx=c.getContext('2d')
     ctx.drawImage(i,0,0,c.width,c.height)
     const bytes=ctx.getImageData(0,0,c.width,c.height).data
     let sum=0,power=0
     for(let n=0;n<bytes.length;n+=4){
       const v=(bytes[n]+bytes[n+1]+bytes[n+2])/3
       sum+=v;power+=v*v
     }
     const mean=sum/(bytes.length/4)
     return {mean,contrast:Math.sqrt(power/(bytes.length/4)-mean*mean)}
   },bits.toString('base64'))
   assert.ok(stats.mean>8&&stats.mean<243&&stats.contrast>9)
   const row={id,width,height,...stats,bytes:bits.length,hash:createHash('sha256').update(bits).digest('hex')}
   console.log(id,width,height,Math.round(stats.mean),Math.round(stats.contrast),bits.length)
   pictures.push(row)
 }
 await leg(2340)
 await page.keyboard.press('p')
 await page.locator('#photo').waitFor()
 await act('grid')
 await act('hideDrone')
 await orbit(315,-51)
 await capture('entrance')
 await act('exitphoto')
 await waitHold()
 await leg(2530)
 await page.keyboard.press('p')
 await page.locator('#photo').waitFor()
 await orbit(315,-28)
 await capture('hall')
 await act('exitphoto')
 await waitHold()
 assert.notEqual(pictures[0].hash,pictures[1].hash)
 await page.keyboard.press('f')
 await page.waitForTimeout(750)
 await waitHold()
 await page.keyboard.press('m')
 await page.locator('#atlas').waitFor()
 assert.deepEqual(errors,[])
 assert.deepEqual(requests,[])
 writeFileSync(out+'/check.json',JSON.stringify({stage,folder,weather,pictures,errors,requests},null,2))
 console.log(stage,weather,'offline, resumed and returned to atlas')
}finally{
 await ctx.close();await browser?.close()
}
