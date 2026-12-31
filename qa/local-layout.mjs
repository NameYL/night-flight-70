// Check real button geometry and hit testing. Small phones, tall foldables,
// tablets and narrow notebook windows in both orientations.
import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const out='.tools/local21/sizes/'
mkdirSync(out,{recursive:true})
process.env.NF_PROFILE='size21'
const {page,ctx}=await launch({width:390,height:844},{hasTouch:true,isMobile:true,offline:true})
const errors=[],cases=[]
page.on('pageerror',e=>errors.push(e.message))
const sizes=[[320,568],[360,640],[375,667],[390,844],[430,932],[568,320],[640,360],[667,375],[844,390],[932,430],[768,1024],[1024,768],[900,825],[1080,720],[720,390],[600,375],[800,600],[812,375]]
try{
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await page.waitForFunction(()=>window.nf?.world?.cine?.frames>4)
 await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForFunction(()=>window.nf?.mode==='menu')
 for(const mode of ['menu','atlas0','atlas1','atlas2','atlas3','free','swapped']){
   if(mode.startsWith('atlas'))await page.evaluate(mode=>{
      if(nf.mode==='menu')nf.action('atlas-open')
      nf.action('atlas-pick'+mode.at(-1))
      // PB button present in the compact layout.
      nf.atlas.personal={score:93872};nf.atlas.render()
   },mode)
   if(mode==='free')await page.evaluate(()=>nf.atlas.launch('free'))
   if(mode==='swapped')await page.evaluate(()=>{nf.settings.leftHand=true;nf.ui.hud()})
   const selector=mode==='menu'?'#home button':mode.startsWith('atlas')?'#atlas button':'#hud button,#touch .stick'
   for(const [width,height] of sizes){
     await page.setViewportSize({width,height});await page.waitForTimeout(109)
     const issues=await page.evaluate(selector=>{
       const elements=Array.from(document.querySelectorAll(selector)).filter(el=>!!el.getClientRects().length)
       const name=el=>el.id||el.dataset.stick||el.dataset.action||el.className
       const found=[]
       for(let i=0;i<elements.length;i++){
         const el=elements[i],r=el.getBoundingClientRect()
         const t=document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5)
         if(!t||!el.contains(t))found.push([name(el),'blocked by',t&&name(t)])
         if(r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)found.push([name(el),'clipped'])
         for(const other of elements.slice(i+1)){
           const b=other.getBoundingClientRect()
           if(Math.min(r.right,b.right)-Math.max(r.left,b.left)>4&&Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>4)found.push([name(el),name(other),'overlap'])
         }
       }
       return found
     },selector)
     cases.push({mode,width,height,issues})
     if(issues.length)console.log(mode,width,height,JSON.stringify(issues))
     if(issues.length||[320,390,568,844,1024].includes(width)){
       await page.screenshot({path:out+mode+width+'.jpg',quality:86,scale:'css'})
     }
   }
 }
 writeFileSync(out+'layout.json',JSON.stringify(cases,null,2))
 console.log(cases.length,'layouts checked')
 assert.deepEqual(errors,[])
 assert.ok(cases.every(c=>c.issues.length===0))
}finally{await ctx.close()}
