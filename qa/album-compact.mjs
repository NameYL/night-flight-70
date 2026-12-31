// Package the offline album using WebP. Retain the 1600x900 screenshot
// dimensions, camera framing and the full quality originals in reports/.
import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root='reports/campus-art/',out=process.argv.includes('--site')?'docs/album/photos/':'.tools/art22/packed-shots/'
const keys=JSON.parse(readFileSync(root+'photos.json','utf8'))
mkdirSync(out,{recursive:true})
process.env.NF_PROFILE='albumCodec'
const {ctx,page}=await launch({width:640,height:360},{offline:true,args:['--disable-gpu','--disable-background-networking','--no-first-run','--disable-sync','--disable-component-update','--host-resolver-rules=MAP * ~NOTFOUND']})
const meta={},sha=bytes=>createHash('sha256').update(bytes).digest('hex')
let total=0
try{
 for(const key of keys){
   assert.match(key,/^[a-zA-Z0-9-]+\.jpg$/)
   const src=readFileSync(resolve(root,'photos',key))
   const data=await page.evaluate(async jpeg=>{
     const image=new Image()
     image.src='data:image/jpeg;base64,'+jpeg
     await image.decode()
     if(image.naturalWidth!==1600||image.naturalHeight!==900)throw Error('Unexpected image dimensions')
     const c=document.createElement('canvas')
     c.width=image.naturalWidth;c.height=image.naturalHeight
     c.getContext('2d',{alpha:false}).drawImage(image,0,0)
     return c.toDataURL('image/webp',.865)
   },src.toString('base64'))
   assert.ok(data.startsWith('data:image/webp;base64,'))
   const result=Buffer.from(data.split(',')[1],'base64')
   assert.equal(result.toString('ascii',8,12),'WEBP')
   total+=result.length
   meta[key]=[sha(src),sha(result)]
   writeFileSync(out+key.replace('.jpg','.webp'),result)
 }
 if(!process.argv.includes('--site'))writeFileSync(out+'hashes.json',JSON.stringify(meta))
 console.log(keys.length,'photos,',total,'bytes in transport format')
}finally{await ctx.close()}
