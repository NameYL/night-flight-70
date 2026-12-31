// Fly with ordinary keyboard / Chromium touch events. No direct edits to physics or checkpoints.
import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [dir='.tools/school',size='1440x900']=process.argv.slice(2)
const [width,height]=size.split('x').map(Number),touch=width<900
const {page,ctx}=await launch({width,height},{hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1,offline:true})
const cd=touch?await ctx.newCDPSession(page):null
const errors=[],checks=[]
mkdirSync(dir,{recursive:true})
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,550))})
const wait=t=>page.waitForTimeout(t)
const check=m=>{checks.push(m);console.log('pass',m)}
const select=selector=>page.locator(selector+':visible').first()[touch?'tap':'click']({timeout:4600})
const hit=id=>select('[data-action="'+id+'"]')
const ready=()=>page.waitForFunction(()=>window.nf?.world?.cine?.frames>6)
const shot=async id=>{await wait(220);await page.screenshot({path:dir+'/'+id+'.jpg',quality:93,scale:'css'})}
const state=(fn,t=8200)=>page.waitForFunction(fn,null,{timeout:t})
let contact
const steer=async(stick,key,dx,dy)=>{
 if(!touch){await page.keyboard.down(key);return}
 const r=await page.locator('[data-stick="'+stick+'"]').boundingBox()
 const x=r.x+r.width*(.5+.42*dx),y=r.y+r.height*(.5-.42*dy)
 await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[contact={id:8,x,y}]})
}
const off=async key=>{
 if(!touch){await page.keyboard.up(key);return}
 await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
}
const stick=touch?'left':'right',aux=touch?'right':'left'
try{
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await ready();await page.evaluate(()=>localStorage.clear());await page.reload();await ready()
 await hit('settings');await select('[data-tab="drive"]')
 if(touch)await select('[data-opt=leftHand]')
 for(const [k,v] of [['acroRate',85],['acroAngle',18]])await page.locator('[data-opt='+k+']').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))},v)
 await shot('tuning');await hit('back')
 await hit('control');await hit('acro')
 await hit('training');await shot('school')
 await hit('school-controls');await shot('manual');await hit('school-scoring');await shot('rules');await hit('back')
 await hit('school-basic')
 await state(()=>nf.flight.tutorial&&!nf.flight.acro)
 await steer(stick,'w',0,1)
 await shot('start')
 await state(()=>nf.flight.passed>=3,9350)
 // Keep the forward stick held. A boost request at neutral must hover.
 if(touch){
   const tapSecond=async selector=>{
     const b=await page.locator(selector).boundingBox()
     const tap={id:9,x:b.x+b.width*.5,y:b.y+b.height*.5}
     await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[contact,tap]})
     await wait(230)
     // In CDP the nonempty array of a touchEnd identifies the released fingers.
     await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[tap]})
     if(selector==='#nitro'){
       await state(()=>!nf.controls.nitro&&nf.controls.sample().forward>.95,1200)
     }
   }
   await tapSecond('#nitro')
   await tapSecond('[data-action=roll]')
 }else{
   await page.keyboard.down('Shift');await wait(270);await page.keyboard.up('Shift')
   await page.keyboard.press('r')
 }
 await state(()=>nf.mode==='training',3300);await off('w')
 await shot('learned')
 assert.deepEqual(await page.evaluate(()=>[nf.log.book.xp,nf.log.book.races]),[60,0])
 await hit('school-graduate')
 assert.deepEqual(await page.evaluate(()=>[nf.mode,nf.flight.course.id,nf.flight.acro,nf.settings.acro]),['count','classic',false,true])
 await hit('pause');await hit('menu')
 check('Basic course from pro settings, earned once, recommended race does not overwrite preferred handling')
 await hit('training');await hit('school-shortcut');await steer(stick,'w',0,1)
 await wait(2100);await shot('purple')
 await state(()=>nf.mode==='training',6500);await off('w')
 assert.equal(await page.evaluate(()=>nf.flight.secrets),2)
 assert.equal(await page.evaluate(()=>nf.flight.bridgeCount),1)
 check('Use left bank hidden route through bridge arch')
 await hit('school-menu');await hit('school-acro')
 await steer(aux,'Space',0,1)
 await state(()=>nf.school.phase===1);await off('Space')
 await steer(aux,'e',1,0)
 await state(()=>nf.school.phase===2);await off('e')
 await steer(stick,'w',0,1)
 await state(()=>nf.school.phase===3);await off('w')
 await steer(stick,'d',1,0);await wait(190);await shot('roll')
 await state(()=>nf.mode==='training');await off('d')
 await hit('school-menu');await shot('passed')
 const book=await page.evaluate(()=>nf.log.book)
 assert.ok(book.badges.includes('academy')&&book.races===0&&book.xp===180)
 check('Throttle, yaw, pitch and continuous body roll with custom Acro response')
 await hit('school-shortcut');await steer(stick,'w',0,1)
 await state(()=>nf.mode==='training');await off('w')
 assert.equal(await page.evaluate(()=>nf.log.book.xp),180)
 await hit('menu')
 await page.reload();await ready()
 assert.deepEqual(await page.evaluate(()=>[nf.log.book.learned,nf.settings.leftHand,nf.settings.acroRate,nf.settings.acroAngle]),[['basic','shortcut','acro'],touch,85,18])
 await hit('control');await hit('arcade');await hit('free')
 if(touch)await hit('cruise');else await page.keyboard.press('l')
 await state(()=>nf.cruise&&nf.flight.speed>26,4200);await shot('cruise')
 await steer(stick,'s',0,-1);await wait(280);await off('s')
 assert.equal(await page.evaluate(()=>nf.cruise),false)
 await hit('pause');await hit('school-controls');await hit('back');await hit('resume')
 assert.deepEqual(await page.evaluate(()=>[nf.mode,nf.cruise,nf.world.cine.r.getContext().getError()]),['play',false,0])
 check('Progress survives restart, replaying a lesson gives no extra XP, manual and cruise braking')
 assert.deepEqual(errors,[])
}catch(e){
 errors.push(e.message);await shot('failed').catch(()=>{})
 console.log(await page.evaluate(()=>({mode:nf.mode,phase:nf.school.phase,flight:[nf.flight.passed,nf.flight.secrets,nf.flight.stunts,nf.flight.time,nf.flight.speed,nf.flight.crashes],dialog:nf.ui.dialog,control:nf.controls.sample()})))
 throw e
}finally{
 writeFileSync(dir+'/test.json',JSON.stringify({size,checks,errors},null,2)+'\n')
 await ctx.close()
}
