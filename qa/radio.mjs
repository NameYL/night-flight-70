import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [dir='.tools/radio',size='1440x900']=process.argv.slice(2)
const [width,height]=size.split('x').map(Number),touch=width<900
const {page,ctx}=await launch({width,height},{offline:true,hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1})
mkdirSync(dir,{recursive:true})
const errors=[],checks=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,660))})
const hit=id=>page.locator('[data-action="'+id+'"]:visible').first()[touch?'tap':'click']({timeout:5500})
const wait=t=>page.waitForTimeout(t)
const shot=async name=>{await wait(280);await page.screenshot({path:dir+'/'+name+'.jpg',quality:92,scale:'css'})}
const ready=()=>page.waitForFunction(()=>window.nf?.world?.cine?.frames>6)
const check=m=>{checks.push(m);console.log('pass',m)}
const act=k=>hit('radio-'+k)
const plugged=state=>page.evaluate(state=>window.online=state,state)
const set=async axes=>{await page.evaluate(a=>pad.axes=a,axes);await wait(180)}
const center=[.1,0,-.07,.03,0,0,.05,1]
const sample=()=>page.evaluate(()=>nf.controls.sample())
try{
 await page.addInitScript(()=>{
    window.online=false
    window.pad={index:0,mapping:'',id:'八通道测试遥控器 · <i>8 CH</i>',connected:true,axes:[.1,0,-.07,.03,0,0,.05,1],buttons:Array.from({length:16},()=>({pressed:false,value:0}))}
    navigator.getGamepads=()=>online?[pad]:[]
 })
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await ready();await page.evaluate(()=>localStorage.clear());await page.reload();await ready()
 await hit('settings');await page.locator('[data-tab=drive]').click();await act('open')
 await shot('connect');await plugged(true);await page.waitForSelector('#rc-channel3')
 assert.equal(await page.locator('#radioSource i').count(),0)
 await act('auto')
 const shuffled=[[6,-.79],[3,.86],[0,.89],[2,-.86]]
 for(const [axis,value] of shuffled){
    const a=[...center];a[axis]=value
    await set(a);await wait(90);await set(center);await wait(170)
 }
 const result=await page.evaluate(()=>nf.controls.radio.edit.map.map(v=>[v.axis,v.flip]))
 assert.deepEqual(result,[[6,true],[3,true],[0,false],[2,false]])
 await act('range');await act('range')
 assert.match(await page.textContent('#radioHint'),/未读到完整/)
 await act('range');await set(center.map(()=>-.74));await set(center.map(()=>.9));await set(center)
 await act('range');await shot('calibrated')
 await set([.9,0,-.74,.9,0,0,-.74,1])
 await shot('sticks')
 await act('save');await hit('back')
 assert.deepEqual(await sample(),{forward:1,turn:1,side:1,lift:1,boost:false})
 await set(center)
 check('Hot-plug, safe name, automatic mapping, inverted CH7 + CH4 and asymmetric endpoints')
 await hit('settings');await act('open')
 await page.selectOption('#rc-channel0','0')
 assert.equal(await page.inputValue('#rc-channel2'),'6')
 await act('default');await act('close');await hit('back')
 assert.ok(await page.evaluate(()=>nf.controls.radio.profile.map[0].axis===6))
 await page.reload();await ready();await plugged(true);await wait(200)
 assert.equal(await page.evaluate(()=>nf.controls.radio.profile.map[3].min),-.74)
 await hit('settings');await page.locator('[data-tab=drive]').click();await act('open')
 await page.locator('#rc-linear').click();await act('save');await hit('back')
 await hit('control');await hit('acro')
 await set([.1,0,-.07,-.74,0,0,.05,1]);await hit('free')
 assert.ok((await sample()).lift<-.9)
 await set([.1,0,-.07,.9,0,0,.05,1])
 assert.ok((await sample()).lift===1)
 await plugged(false)
 await page.waitForFunction(()=>nf.mode==='pause',null,{timeout:2600})
 check('Channel swap, cancel, reload persistence, linear throttle and disconnect pause')
 await hit('menu');await hit('settings');await act('open')
 await page.evaluate(()=>{pad.id='另一个控制器';pad.axes.fill(0);window.online=true})
 await wait(200);await shot('factory')
 assert.equal(await page.inputValue('#rc-channel0'),'0')
 assert.equal(await page.locator('#rc-linear').isChecked(),false)
 await page.keyboard.press('Escape')
 assert.equal(await page.evaluate(()=>nf.ui.tab),'drive')
 check('A different device starts with factory settings')
 assert.deepEqual(errors,[])
}catch(e){
 await shot('failed').catch(()=>{});errors.push(e.message);throw e
}finally{
 writeFileSync(dir+'/test.json',JSON.stringify({size,checks,errors},null,2)+'\n')
 await ctx.close()
}
