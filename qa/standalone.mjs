import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const dir=process.argv[2]||'.tools/standalone'
mkdirSync(dir,{recursive:true})
const {page,ctx}=await launch({width:844,height:390},{deviceScaleFactor:2,hasTouch:true})
const errors=[],external=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())})
try{
 await ctx.setOffline(true)
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href)
 await page.waitForSelector('#home:visible')
 await page.locator('[data-action=free]').tap()
 await page.waitForSelector('#touchReset:visible')
 await page.waitForTimeout(500)
 const buttons=await page.locator('#hud button:visible').evaluateAll(list=>list.map(e=>{let b=e.getBoundingClientRect();return [e.id||e.dataset.action,b.x,b.y,b.width,b.height]}))
 for(let i=0;i<buttons.length;i++)for(let j=i+1;j<buttons.length;j++){
  const [name,x,y,w,h]=buttons[i],[name2,l,t,a,b]=buttons[j]
  assert(x+w<=l||l+a<=x||y+h<=t||t+b<=y,name+' overlaps '+name2)
 }
 await page.screenshot({path:dir+'/final-touch.jpg',quality:95})
 await page.locator('#hud [data-action=pause]').tap()
 await page.locator('#card [data-action=photo]').tap()
 await page.waitForTimeout(300)
 await page.screenshot({path:dir+'/final-camera.jpg',quality:95})
 await page.locator('[data-action=exitphoto]').tap()
 await page.locator('#card [data-action=menu]').tap()
 await page.setViewportSize({width:1512,height:982})
 await page.waitForTimeout(750)
 await page.screenshot({path:dir+'/final-title.jpg',quality:94})
 assert.equal(external.length+errors.length,0)
 writeFileSync(dir+'/offline.json',JSON.stringify({offline:true,external,errors,buttons},null,2))
 console.log('Offline PASS',buttons)
}finally{await ctx.close()}
