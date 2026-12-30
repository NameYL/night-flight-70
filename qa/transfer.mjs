import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {parseArchive} from '../src/archive.js'
import {launch} from './browser.mjs'
import assert from 'node:assert/strict'
const [dir='.tools/transfer',size='1440x900']=process.argv.slice(2)
const [width,height]=size.split('x').map(Number),touch=width<900
mkdirSync(dir,{recursive:true})
const {page,ctx}=await launch({width,height},{offline:true,hasTouch:touch,isMobile:touch})
const check=[],errors=[]
const watch=p=>{
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
}
const base=pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa'
const hit=id=>page.locator('[data-action="'+id+'"]:visible').first()[touch?'tap':'click']({timeout:4800})
const shot=async key=>{await page.waitForTimeout(390);await page.screenshot({path:dir+'/'+key+'.jpg',scale:'css',quality:94})}
const ready=p=>p.waitForFunction(()=>window.nf?.world?.cine?.frames>6)
const open=async()=>{await hit('career');await hit('log-transfer')}
const again=async()=>{await page.reload();await ready(page)}
const choose=async file=>{
 await page.locator('#careerFile').setInputFiles(file)
 await page.waitForFunction(()=>nf.ui.dialog==='transfer')
}
const bytes=dir+'/test.nfprofile'
watch(page)
try{
 await page.goto(base);await ready(page)
 await page.evaluate(()=>localStorage.clear());await again()
 const peer=await ctx.newPage();watch(peer);await peer.goto(base);await ready(peer)
 const finish=({fast})=>{
   nf.log.stamp(fast?'show':'dragon')
   const lap=nf.rivals.run(nf.course,'clear',fast?'falcon':'bamboo')
   nf.log.complete(lap);nf.ui.sync()
   return lap.score
 }
 const high=await page.evaluate(finish,{fast:true})
 const low=await peer.evaluate(finish,{fast:false})
 await peer.close();await again()
 const r=await page.evaluate(()=>({score:nf.record.score,stamps:nf.log.book.stamps,races:nf.log.book.races}))
 assert.ok(high>low&&r.score===high&&r.races===2&&r.stamps.length===2)
 check.push('Two loaded pages preserve the faster pilot and both stamps')
 await hit('daily');await hit('make-list');await hit('make-sample2');await hit('make-save');await hit('make-exit');await hit('back')
 await open();await shot('save')
 const event=page.waitForEvent('download')
 await hit('archive-out')
 await (await event).saveAs(bytes)
 const data=parseArchive(readFileSync(bytes,'utf8'))
 assert.equal(data.records.classic.score,high)
 assert.equal(data.routes.length,1)
 await page.evaluate(()=>{localStorage.clear();localStorage.setItem('nf70.log','{"medals":null}');localStorage.setItem('nf70.record','{"score":1200,"trail":[null]}')})
 await again();assert.equal(await page.evaluate(()=>nf.record),null)
 await page.evaluate(finish,{fast:false})
 await open();await choose(bytes);await shot('confirm')
 await hit('back');assert.equal(await page.evaluate(()=>nf.record.score),low)
 await choose(bytes);await hit('archive-apply')
 await again()
 const after=await page.evaluate(()=>({score:nf.record.score,races:nf.log.book.races,stamps:nf.log.book.stamps.length,plans:nf.workshop.codes.length,xp:nf.log.book.xp}))
 assert.deepEqual(after,{score:high,races:2,stamps:2,plans:1,xp:data.book.xp})
 check.push('Recover from malformed slots, preview, cancel and merge profile')
 await open();await choose(bytes);await hit('archive-apply')
 assert.equal(await page.evaluate(()=>nf.log.book.xp),after.xp)
 await hit('back');await hit('record');await hit('bestReplay')
 await page.waitForFunction(()=>nf.mode==='replay')
 await shot('restored')
 check.push('No XP duplication, restored PB plays a replay')
 assert.deepEqual(errors,[])
 console.log('PASS',size,check)
}catch(e){
 errors.push(e.message)
 await shot('failed')
 throw e
}finally{
 writeFileSync(dir+'/test.json',JSON.stringify({size,check,errors},null,2)+'\n')
 await ctx.close()
}
