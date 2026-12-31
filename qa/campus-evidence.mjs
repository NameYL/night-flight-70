// Publish to the project-local report directory only, never to docs/.
import {mkdirSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {campuses} from '../src/courses.js'
const stage='.tools/art22/',prior='.tools/local21/',report='reports/campus-art/'
const json=path=>JSON.parse(readFileSync(path,'utf8'))
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex')
const preserve=(src,dst)=>copyFileSync(src,report+dst)
for(const dir of ['iterations','checks','play'])mkdirSync(report+dir,{recursive:true})
for(const [source,name] of [
 ['before/xipu-grounds','00-xipu'],['craft1/emei-2','01-pond'],
 ['library2/xipu-4','02-library'],['dine1/xipu-6','03-dining'],
 ['school1/xipu-garden','04-garden'],['specials2/xipu-lobby','05-hall'],
 ['vale2/emei-rope','06-bridge'],['eastP2/east-net','07-track'],
 ['works2/tangshan-railsHigh','08-depot'],['rides/xipu-traffic','09-traffic'],
 ['bronze/xipu-light','10-entry']
])preserve(stage+source+'.jpg','iterations/'+name+'.jpg')
const html='game/NightFlight70.html'
for(const line of readFileSync(stage+'baseline/ready','utf8').trim().split('\n')){
 const [expected,path]=line.split('  ')
 if(path==='src/campusPlans.js')continue
 assert.equal(sha(path),expected,path)
}
if(process.argv.includes('--still'))process.exit(0)
const meta={build:sha(html),courses:[],checks:{}}
assert.ok(readFileSync(stage+'qa/scene-version.log','utf8').startsWith(meta.build))
const ordinary=json(prior+'race-real.json'),retina=json(prior+'retina/race-real.json')
const manual=json(prior+'manual.json')
for(const [i,c] of campuses.entries()){
 const a=ordinary[i],b=retina[i],m=manual[i]
 assert.ok(m.id===c.id&&m.spots.length===c.scenes.length)
 assert.equal(a.score,b.score)
 assert.equal(a.passed,b.passed)
 assert.deepEqual(a.buffer,[1280,768])
 assert.deepEqual(b.buffer,[1922,1248])
 for(const kind of ['flying','result']){
   const name=kind+'-'+c.id+'.jpg'
   preserve(prior+name,'play/'+name)
   preserve(prior+'retina/'+name,'play/retina-'+name)
 }
 for(const x of [a,b]){
   assert.equal(x.id,c.id)
   assert.equal(x.frames,1400)
   assert.ok(x.fps>0&&Math.abs(x.wallTime-70)<.3)
   assert.deepEqual([x.missed,x.crashes],[0,0])
   assert.ok(x.precise===x.passed&&x.passed>=19)
 }
 meta.courses.push({id:c.id,spots:m.spots.length,stop:m.stop,score:a.score,passed:a.passed,fps:[a.fps,b.fps],p95:[a.p95,b.p95],scale:[a.scale,b.scale]})
}
for(const [input,name] of [
 [prior+'race-real.json','race'],[prior+'retina/race-real.json','race-retina'],
 [prior+'manual.json','manual'],[prior+'resilience.json','recovery'],
 [prior+'sizes/layout.json','layouts'],['.tools/webkit/file/result.json','webkit'],
 [stage+'acoustics/check.json','sound'],[stage+'album/check.json','photos'],
 [stage+'visibility/results.json','visibility'],[stage+'lake-metrics.json','lake'],
 [stage+'film/take.json','film'],[stage+'film/check.json','decode'],
 [stage+'meal-key/trip.json','keyboard'],[stage+'meal-touch/trip.json','touch'],
 ...['untrimmed','finished','phone2','high2'].map(id=>[stage+'profiling/'+id+'.json',id])
]){
 const rows=json(input)
 if(rows.errors)assert.deepEqual(rows.errors,[])
 if(name==='layouts')assert.equal(rows.filter(r=>!r.issues.length).length,126)
 if(name==='photos')assert.equal(rows.visited,132)
 if(name==='visibility')assert.ok(rows.all.length===38&&rows.all.every(r=>!r.pixels&&!r.gl))
 if(rows.rows)assert.ok(rows.rows.length===7&&rows.rows.every(r=>!r.gl&&r.fps>1))
 if(['keyboard','touch'].includes(name)){
   assert.equal(rows.length,10)
   assert.ok(rows.every(r=>!r.miss&&!r.crashes&&!r.resets&&Math.abs(r.y-4.15)<.03))
   assert.ok(rows.at(-1).holding&&rows.at(-1).z>80)
 }
 preserve(input,'checks/'+name+'.json')
}
for(const folder of ['meal-key','meal-touch']){
 for(const place of ['atlas','approach','front','hall','stalls','exit','garden','court','crossing','arrival'])
   preserve(stage+folder+'/'+place+'.jpg','play/'+folder+'-'+place+'.jpg')
}
for(const [folder,name] of [['album','dining'],['album','contrast'],['albumWK','atlas'],['albumWK','play'],['deeplinks','dining']]){
 preserve(stage+folder+'/'+name+'.jpg','play/'+folder+'-'+name+'.jpg')
}
const sizes=json(prior+'sizes/layout.json')
meta.checks.sizes=sizes.length
meta.checks.frames=ordinary.concat(retina).reduce((s,r)=>s+r.draws,0)
meta.checks.views=json(stage+'visibility/results.json').all.length
meta.checks.gallery=json(report+'photos.json').length
meta.checks.images=0
for(const name of ['beforeExtra','final','sky-mist','sky-rain','sky-dusk','sky-clear']){
 const captures=json(stage+name+'/frames.json')
 assert.deepEqual(captures.errors,[])
 assert.ok(captures.reports.every(c=>!c.gl))
 meta.checks.images+=captures.reports.length
}
if(process.argv.includes('--rate')){
 const path=stage+'profiling/uncapped.json'
 const run=json(path)
 assert.equal(run.game,meta.build)
 assert.equal(run.ticks,8400)
 assert.ok(run.fps>0&&run.frames>0&&!run.gl&&!run.errors.length)
 assert.equal(run.score,ordinary[0].score)
 preserve(path,'checks/uncapped.json')
 meta.checks.throughput=run.fps
}
const zipped=readFileSync('本地试玩/SHA256SUMS.txt','utf8').trim().split('\n')
for(const line of zipped){
 const [hash,name]=line.split('  ')
 assert.equal(sha('本地试玩/'+name),hash)
}
meta.packages=zipped
for(const id of ['夜航70','NightFlight70'])assert.equal(sha(prior+'extracted/'+id+'/'+html),meta.build)
const film='本地试玩/夜航70-六食堂与四校区.mp4'
meta.film=sha(film);assert.equal(meta.film,sha(stage+'film/local-flight.mp4'))
writeFileSync(report+'checks/summary.json',JSON.stringify(meta,null,2)+'\n')
console.log(meta.checks)
