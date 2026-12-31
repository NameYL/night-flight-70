// Copy only the curated game screenshots into the self-contained local album.
import {campusPlans} from '../src/campusPlans.js'
import {readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const html=readFileSync('交大航线图册.html','utf8')
const data=JSON.parse(html.match(/id="catalogue">([\s\S]+?)<\/script>/)[1])
const set=new Map(),out='reports/campus-art/',base='.tools/art22/'
const index=dir=>JSON.parse(readFileSync(base+dir+'/frames.json','utf8')).reports
const shots=Object.fromEntries(['beforeExtra','final','sky-clear','sky-dusk','sky-rain','sky-mist'].map(k=>[k,index(k)]))
const queue=(id,key)=>{
 const [sky,slug]=key.includes('.')?key.split('.'):['',key]
 const folder=sky?'sky-'+sky:slug.startsWith('old')?'beforeExtra':'final'
 const stem=id+'-'+slug
 const source=shots[folder].find(a=>a.id===stem)
 assert.ok(source&&source.grade==='high'&&!source.gl,folder+'/'+stem)
 set.set((sky?sky+'-':'')+stem+'.jpg',folder+'/'+stem+'.jpg')
 return source
}
assert.equal(data.length,4)
for(let i=0;i<4;i++){
 const [id,,,,,,rows]=data[i],p=campusPlans[i]
 assert.equal(p.id,id)
 assert.deepEqual(rows.map(row=>row[0]),p.scenes.map(row=>row[0]))
 for(let j=0;j<6;j++){
   const current=queue(id,String(j+1)),past=queue(id,'old'+(j+1))
   for(const key of ['pos','target','width','height','grade'])assert.deepEqual(current[key],past[key])
   for(const view of rows[j][2].split('|'))queue(id,view.split(' ')[0])
 }
}
mkdirSync(out+'photos',{recursive:true})
for(const [dst,src] of set)copyFileSync(base+src,out+'photos/'+dst)
writeFileSync(out+'photos.json',JSON.stringify([...set.keys()].sort(),null,2)+'\n')
console.log('Curated album,',set.size,'photos including 24 matching pairs.')
