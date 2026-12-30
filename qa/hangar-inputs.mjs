import {launch} from './browser.mjs'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const dir=process.argv[2]||'.tools/hangar-inputs'
mkdirSync(dir,{recursive:true})
const {ctx,page}=await launch({width:390,height:844},{deviceScaleFactor:2,hasTouch:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const tap=sel=>page.locator(sel).tap({timeout:3500})
const layout=async sel=>{
 const rectangles=await page.locator(sel).evaluateAll(nodes=>nodes.map(node=>{
   const {x,y,width:w,height:h}=node.getBoundingClientRect()
   return [node.id||node.innerText,x,y,w,h]
 }))
 for(const [i,[label,x,y,w,h]] of rectangles.entries()){
   assert(x>=-1&&x+w<=page.viewportSize().width+1&&y>=-1&&y+h<=page.viewportSize().height+1,label+' clipped')
   for(const [name,l,t,a,b] of rectangles.slice(i+1)){
     assert(x+w<=l+1||l+a<=x+1||y+h<=t+1||t+b<=y+1,label+' overlaps '+name+' @ '+JSON.stringify(page.viewportSize()))
   }
 }
}
try{
 await ctx.setOffline(true)
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await page.waitForFunction(()=>window.nf?.mode==='menu')
 for(const [width,height] of [[320,568],[375,667],[390,844],[768,1024],[844,390],[1024,768]]){
   await page.setViewportSize({width,height})
   await page.waitForTimeout(260)
   await layout('#home .toolbar button,#locker,#nav button,.place,#routeSwitch,#home footer button')
   await tap('#locker')
   await page.waitForTimeout(300)
   await layout('#hangar button,#bill>div:first-child')
   await tap('[data-livery="14"]')
   await tap('#showFx')
   assert.equal(await page.evaluate(()=>nf.ui.hangar.boost),true)
   if(width===390||width===844)await page.screenshot({path:dir+'/skin-touch-'+width+'.jpg',quality:93,scale:'css'})
   await tap('#leave')
   console.log('Touch PASS',width,height)
 }
 await page.evaluate(()=>{
   window.pad={mapping:'standard',id:'Test',index:0,connected:true,axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))}
   navigator.getGamepads=()=>[pad]
 })
 const press=button=>page.evaluate(async i=>{
    pad.buttons[i].pressed=true;await new Promise(requestAnimationFrame)
    pad.buttons[i].pressed=false;await new Promise(requestAnimationFrame)
 },button)
 await press(3)
 await page.waitForSelector('#hangar:visible',{timeout:2000})
 await tap('[data-series="3"]')
 await tap('[data-livery="12"]')
 await press(13)
 assert.equal(await page.evaluate(()=>nf.world.ship.skin.id),'nova')
 await press(14)
 assert.equal(await page.evaluate(()=>nf.world.ship.skin.id),'medusa')
 await press(0)
 assert.equal(await page.evaluate(()=>nf.settings.skin),'medusa')
 await press(3);await press(15);await press(1)
 assert.equal(await page.evaluate(()=>nf.world.ship.skin.id),'medusa')
 assert.deepEqual(errors,[])
 console.log('Gamepad PASS')
}finally{await ctx.close()}
