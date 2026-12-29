import {launch} from './browser.mjs'
import {build} from 'esbuild'
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const code=await build({stdin:{contents:`import {World} from './src/world.js';import {Flight} from './src/flight.js'
const w=window.w=new World(document.querySelector('canvas')),f=window.f=new Flight(w.grid)
let opts=window.opts={mode:'menu',fov:75,weather:'clear'}
function frame(){w.frame(1/60,f,opts);requestAnimationFrame(frame)}
frame()`,resolveDir:process.cwd()},bundle:true,write:false})
writeFileSync('qa/art.html','<style>body{margin:0}canvas{width:100vw;height:100vh}</style><canvas></canvas><script>'+code.outputFiles[0].text+'</script>')
const {ctx,page}=await launch()
try{
 await page.goto(pathToFileURL(resolve('qa/art.html')).href)
 await page.waitForTimeout(1400)
 for(const key of ['menu','play','close']){
   await page.evaluate(key=>{opts.mode=key==='menu'?'menu':'play';if(key==='close'){f.p.z=-28;f.index=2;opts.third=true}},key)
   await page.waitForTimeout(330)
   console.log(await page.evaluate(()=>[w.cine.frames,w.cine.r.info.render]))
   await page.screenshot({path:'reports/preview-'+key+'.jpg',quality:93})
 }
}finally{await ctx.close()}
