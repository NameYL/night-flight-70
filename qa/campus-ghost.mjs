// Export from actual game results, reset the isolated browser profile, then
// use the file picker as a second pilot. Runs entirely offline.
import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFileSync,mkdirSync} from 'node:fs'
import {unpackGhost} from '../src/ghost.js'
import assert from 'node:assert/strict'
const out='.tools/local21/ghost/'
mkdirSync(out,{recursive:true})
const touch=process.argv.includes('--touch')
process.env.NF_PROFILE=touch?'ghostCampusM':'ghostCampusK'
const {ctx,page}=await launch(touch?{width:844,height:390}:{width:1366,height:768},{hasTouch:touch,isMobile:touch,offline:true})
const hit=k=>page.locator('[data-action="'+k+'"]:visible').first()[touch?'tap':'click']()
const mode=m=>page.waitForFunction(v=>window.nf?.mode===v,m)
const dialog=m=>page.waitForFunction(v=>window.nf?.ui.dialog===v,m)
const clear=async()=>{
 await page.evaluate(()=>localStorage.clear())
 await page.reload();await mode('menu')
}
const shot=async name=>{await page.waitForTimeout(320);return page.screenshot({type:'jpeg',quality:90,path:out+name+(touch?'-touch':'')+'.jpg'})}
const save=async(action,id)=>{
 const event=page.waitForEvent('download')
 await hit(action)
 const dl=await event
 assert.match(dl.suggestedFilename(),/^NF70-[a-z]+-\d+\.nf70$/)
 const path=out+id+'-'+action+(touch?'-touch':'')+'.nf70'
 await dl.saveAs(path)
 const raw=readFileSync(path,'utf8')
 const parsed=unpackGhost(raw)
 assert.equal(parsed.course,id)
 assert.ok(parsed.stable&&parsed.score&&parsed.trail.length===1400)
 for(const key of ['book','xp','records','prefs','token'])assert.ok(!Object.hasOwn(JSON.parse(raw),key))
 return [path,parsed.score]
}
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,220))})
page.setDefaultTimeout(13000)
try{
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await mode('menu')
 for(let i=0;i<4;i++){
   const id=['xipu','emei','east','tangshan'][i]
   await clear()
   await hit('atlas-open');await hit('atlas-pick'+i)
   await hit('atlas-race');await mode('count')
   await page.evaluate(()=>{
     nf.flight.assisted=true;nf.count=0;nf.set('play')
     for(let n=0;n<701&&nf.mode==='play';n++)nf.simulate(.1,{turn:0,lift:0,forward:0,side:0,boost:false})
   })
   if(await page.evaluate(()=>nf.mode==='replay'))await hit('skip')
   await mode('result')
   await hit('share');await dialog('share');await shot('share-'+id)
   assert.equal(await page.locator('[data-action=copyLink]').count(),0)
   const [file,score]=await save('exportGhost',id)
   await hit('back');await hit('atlas-open');await mode('atlas')
   const [pb,score2]=await save('atlas-export',id)
   assert.equal(score,score2)
   assert.deepEqual(JSON.parse(readFileSync(pb,'utf8')),JSON.parse(readFileSync(file,'utf8')))
   await clear()
   await hit(i%2?'net-join':'career')
   const event=page.waitForEvent('filechooser')
   await hit('importGhost')
   await (await event).setFiles(pb)
   await dialog('invite');await shot('invite-'+id)
   await hit('guestReplay');await mode('replay')
   assert.deepEqual(await page.evaluate(()=>[nf.world.campus.id,nf.replay.rec.score,nf.flight.course.id,nf.flight.stable]),[id,score,id,true])
   await page.waitForFunction(()=>nf.replay.t>.23)
   await hit('skip');await mode('menu');await dialog('invite')
   assert.equal(await page.evaluate(()=>nf.world.campus),null)
   await hit('duel');await mode('play')
   assert.deepEqual(await page.evaluate(()=>[nf.flight.course.id,nf.rival.score,nf.rival===nf.guest,nf.flight.stable,nf.world.campus.id]),[id,score,true,true,id])
   await page.waitForFunction(()=>nf.world.ghostScore>0)
   assert.ok(await page.evaluate(id=>!localStorage.getItem('nf70.campus.'+id)&&nf.log.book.races===0,id))
   await shot('duel-'+id)
   await hit('pause');await hit('menu');await mode('menu')
   console.log('PASS',id,score,'personal best export, guest import, replay, live ghost, clean profile')
 }
 assert.deepEqual(errors,[])
}finally{await ctx.close()}
