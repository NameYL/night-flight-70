// Offline image contact sheet for looking over every camera and variant.
import {launch} from './browser.mjs'
import {readdirSync, mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const dir='.tools/art22/',groups=process.argv.slice(2),cols=4
const out=dir+'sheets'
mkdirSync(out,{recursive:true})
const {ctx,page}=await launch({width:cols*312,height:900},{offline:true})
try{
 await page.goto(pathToFileURL(resolve('game/THREE-LICENSE.txt')).href)
 for(const group of groups){
   const [sub,prefix='']=group.split('/')
   if(!/^[a-zA-Z0-9_-]+$/.test(sub)||!/^[a-zA-Z0-9_-]*$/.test(prefix))throw Error('Unexpected subdirectory')
   const photos=readdirSync(dir+sub).filter(n=>n.startsWith(prefix)&&n.endsWith('.jpg')).sort()
   for(let i=0;i<photos.length;i+=24){
     const block=photos.slice(i,i+24)
     await page.setViewportSize({width:cols*312,height:Math.ceil(block.length/cols)*196})
     await page.setContent('<style>*{margin:0}body{background:#0c1118;color:white;display:grid;grid-template-columns:repeat('+cols+',1fr);font:14px/20px monospace}figure{width:310px;height:196px}img{width:310px;height:174px;object-fit:contain;display:block}</style>'+block.map(n=>'<figure><img src="'+pathToFileURL(resolve(dir+sub,n)).href+'">'+n+'</figure>').join(''))
     await page.evaluate(()=>Promise.all([...document.images].map(p=>p.decode())))
     await page.screenshot({path:out+'/'+sub+'-'+prefix+(i/24)+'.jpg',type:'jpeg',quality:89})
   }
 }
}finally{await ctx.close()}
