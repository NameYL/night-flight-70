import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const root='.tools/local21/'
mkdirSync(root,{recursive:true})
for(const touch of [false,true]){
 process.env.NF_PROFILE=touch?'m2touch':'m2test'
 const {page,ctx}=await launch(touch?{width:844,height:390}:{width:1366,height:768},{hasTouch:touch,isMobile:touch})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const shot=id=>page.screenshot({path:root+id+'.jpg',type:'jpeg',quality:92})
 const hit=sel=>page.locator(sel)[touch?'tap':'click']()
 const state=()=>page.evaluate(()=>{const f=nf.flight;return {yaw:f.yaw,x:f.p.x,y:f.p.y,z:f.p.z,s:f.speed,holding:f.holding,stable:f.stable,gear:f.gear,angle:nf.world.cam.rotation.z}})
 try{
   await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
   await page.waitForFunction(()=>window.nf?.mode==='menu')
   await page.evaluate(()=>{localStorage.clear()})
   await page.reload();await page.waitForFunction(()=>window.nf?.mode==='menu')
   await shot(touch?'home-mobile':'home')
   await hit('#control')
   await shot(touch?'control-mobile':'control')
   await hit('[data-action=stable]')
   await hit('#nav [data-action=free]')
   await page.waitForFunction(()=>nf.flight.holding)
   assert.equal((await state()).stable,true)
   if(touch){
     const contact=async (id,which,x,y)=>{
       const r=await page.locator('[data-stick='+which+']').boundingBox()
       return {id,x:r.x+r.width*(.5+.4*x),y:r.y+r.height*(.5-.4*y)}
     }
     const cdp=await ctx.newCDPSession(page)
     const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
     await shot('hover-touch')
     await hit('#gimbal');assert.equal(await page.evaluate(()=>nf.flight.gimbal),-Math.PI/2)
     await hit('#gimbal');assert.equal(await page.evaluate(()=>nf.flight.gimbal),0)
     const look={id:4,x:420,y:99}
     await send('touchStart',[look]);await send('touchMove',[{...look,x:481,y:228}])
     await send('touchEnd',[]);await page.waitForFunction(()=>nf.flight.gimbal<-.55)
     assert.ok((await state()).holding)
     assert.equal((await state()).yaw,0)
     await shot('touch-lookdown')
     await hit('#touchReset')
     assert.equal(await page.evaluate(()=>nf.flight.gimbal),0)
     const side=await contact(1,'right',1,0)
     await send('touchStart',[side]);await page.waitForFunction(()=>nf.flight.p.x>2)
     let s=await state();assert.ok(s.yaw===0&&s.x>1&&s.angle===0)
     await send('touchEnd',[]);await page.waitForFunction(()=>nf.flight.holding)
     const ref=await state()
     const yaw=await contact(2,'left',-.75,.5)
     await send('touchStart',[yaw]);await page.waitForFunction(()=>nf.flight.yaw>.43)
     s=await state();assert.ok(s.y>8.3&&Math.abs(s.x-ref.x)<.06)
     const fw=await contact(3,'right',0,.85)
     await send('touchStart',[yaw,fw]);await page.waitForFunction(()=>nf.flight.speed>7)
     await shot('mode2-touch')
     await send('touchEnd',[]);await page.waitForFunction(()=>nf.flight.holding)
     await hit('#gear');assert.equal((await state()).gear,'sport')
     await page.setViewportSize({width:390,height:844});await shot('hover-portrait')
   }else{
     await page.keyboard.press('i')
     assert.equal(await page.evaluate(()=>nf.flight.gimbal),-Math.PI/2)
     await page.keyboard.press('i')
     await page.mouse.move(687,376)
     await page.mouse.wheel(0,350)
     await page.waitForFunction(()=>nf.flight.gimbal<-.6)
     const tilt=await page.evaluate(()=>[nf.flight.gimbal,nf.flight.p.y,nf.world.cam.rotation.x])
     assert.ok(tilt[1]===8&&Math.abs(tilt[0]-tilt[2])<.001)
     await page.mouse.dblclick(687,376)
     assert.equal(await page.evaluate(()=>nf.flight.gimbal),0)
     await page.keyboard.down('d');await page.waitForFunction(()=>nf.flight.p.x>2)
     assert.equal((await state()).yaw,0)
     await page.keyboard.up('d');await page.waitForFunction(()=>nf.flight.holding)
     await page.keyboard.down('e');await page.waitForFunction(()=>nf.flight.yaw<-.3)
     await page.keyboard.up('e');await page.waitForFunction(()=>nf.flight.holding)
     await page.keyboard.press('n');assert.equal((await state()).gear,'sport')
     await page.keyboard.press('f');await page.keyboard.down('w')
     await page.waitForFunction(()=>nf.flight.speed>29);await shot('mode2-fast')
     await page.keyboard.up('w');await page.waitForFunction(()=>nf.flight.holding)
     await page.evaluate(()=>{
       let p={index:0,mapping:'standard',connected:true,buttons:[],axes:[1,-1,-1,1]}
       Object.defineProperty(navigator,'getGamepads',{value:()=>[p],configurable:true})
     })
     const sample=await page.evaluate(()=>nf.controls.sample())
     assert.deepEqual(sample,{turn:1,lift:1,side:-1,forward:-1,boost:false})
     await page.evaluate(()=>{
       const pad=navigator.getGamepads()[0]
       pad.axes=[0,0,1,1];pad.buttons[6]={value:.86,pressed:true}
     })
     await page.waitForFunction(()=>nf.flight.gimbal<-.34)
     assert.deepEqual(await page.evaluate(()=>nf.controls.sample()),{turn:0,lift:0,side:0,forward:0,boost:false})
     await page.evaluate(()=>{const p=navigator.getGamepads()[0];p.axes.fill(0);p.buttons[11]={pressed:true}})
     await page.waitForFunction(()=>nf.flight.gimbal===0)
     assert.equal((await state()).gear,'sport')
   }
   console.log(touch?'Touch':'Keyboard & pad',await state())
   assert.deepEqual(errors,[])
 }finally{await ctx.close()}
}
