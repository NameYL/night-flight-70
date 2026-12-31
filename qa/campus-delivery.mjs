// Cross-check the packaged release against independent offline player runs.
// Kept separate from the browser tests so this job can run with the GPU busy.
import {copyFileSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const dir='.tools/art22/',local='.tools/local21/',report='reports/campus-art/'
const checksDir=report+'checks/'
const json=name=>JSON.parse(readFileSync(name,'utf8'))
const hash=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
const save=(name,v)=>writeFileSync(checksDir+name+'.json',JSON.stringify(v,null,2)+'\n')
const log=id=>readFileSync(dir+'qa/'+id+'.log','utf8').trim()
mkdirSync(checksDir,{recursive:true})
mkdirSync(report+'play',{recursive:true})
const root='本地试玩/',html='game/NightFlight70.html',original=hash(html)
const manifest=json(report+'photos.json')
assert.equal(manifest.length,132)
assert.equal(new Set(manifest).size,132)
const audit={game:original,examples:[],bundles:[],screenshots:[],checks:{}}
for(const file of readdirSync(root+'示范航迹').filter(f=>f.endsWith('.nf70')).sort()){
 const sample=root+'示范航迹/'+file
 const {course,score,passed,trail,crashes,missed}=json(sample)
 assert.equal(trail.length,1400)
 assert.equal(crashes+missed,0)
 const fingerprint=hash(sample)
 for(const src of ['atlas-export','exportGhost'])for(const touch of ['','-touch']){
   const run=local+'ghost/'+course+'-'+src+touch+'.nf70'
   assert.equal(hash(run),fingerprint,run)
 }
 for(const side of ['夜航70','NightFlight70']){
   assert.equal(hash(local+'extracted/'+side+'/示范航迹/'+file),fingerprint)
 }
 audit.examples.push({file,course,score,passed,frames:trail.length,hash:fingerprint})
}
assert.equal(audit.examples.length,4)
for(const [side,id] of [['夜航70','zipMac'],['NightFlight70','zipWin']]){
 const root=local+'extracted/'+side+'/'
 assert.equal(hash(root+html),original)
 const result=json(dir+id+'/check.json')
 assert.deepEqual(result.errors,[])
 assert.equal(result.visited,manifest.length)
 assert.equal(result.sizes.length,11)
 assert.ok(result.sizes.every(v=>v.issues.length===0))
 for(const file of manifest){
   assert.match(file,/^[a-zA-Z0-9_-]+\.jpg$/)
   const pic=root+report+'photos/'+file.slice(0,-3)+'webp'
   assert.equal(readFileSync(pic).toString('ascii',8,12),'WEBP')
 }
 audit.bundles.push({folder:side,...result})
}
for(const key of ['macDusk','winRain','macKit']){
 const d=dir+'shutter/'+key+'/',run=json(d+'check.json')
 assert.deepEqual(run.errors,[])
 assert.deepEqual(run.requests,[])
 assert.equal(run.pictures.length,2)
 for(const pic of run.pictures){
   const p=d+pic.id+'.png'
   assert.equal(hash(p),pic.hash)
   assert.deepEqual([pic.width,pic.height],[1600,900])
   assert.ok(pic.contrast>9&&pic.mean>8&&pic.mean<243)
   copyFileSync(p,report+'play/'+key+'-'+pic.id+'.png')
 }
 audit.screenshots.push(run)
}
for(const label of ['portMac','portWin','portTouch']){
 const lines=log(label)
 assert.ok(lines.includes('PASS all four packaged .nf70')&&lines.includes('hangar, free flight, pause, race'))
 audit.checks[label]=lines.split('\n')
}
for(const label of ['ghostNew','ghostTouchNew']){
 const lines=log(label).split('\n').filter(line=>line.startsWith('PASS '))
 assert.equal(lines.length,4)
 audit.checks[label]=lines
}
assert.match(log('packWK'),/Game launch true WebKit true/)
audit.checks.packWK=log('packWK')
assert.match(log('links3'),/All 24 local views/)
audit.checks.deeplinks=log('links3')
const tests=log('unit-vis').split('\n').filter(line=>/^(✔|ℹ)/.test(line))
assert.ok(tests.some(line=>line.includes('pass 82'))&&tests.some(line=>line.includes('fail 0')))
assert.match(log('lanpy'),/Ran 5 tests[^]*OK$/)
save('tests',{javascript:tests,room:log('lanpy').split('\n')})
const film=json(dir+'film/take.json'),movie=json(dir+'film/check.json')
assert.ok(film.ended&&film.report.length===11&&film.report.every(x=>x.crashes===0&&!x.resets))
assert.equal(film.frames,film.report.reduce((sum,r)=>sum+r.frames,0))
assert.equal(movie.tests.length,22)
assert.ok(movie.tests.every(x=>x.peak>0&&x.light>0&&x.motion>0))
assert.deepEqual(movie.meta.slice(0,2),[1600,900])
assert.ok(Math.abs(movie.meta[2]-70)<.1)
const masks=json(dir+'visibility/results.json').checks
assert.ok(masks.length===5&&masks.every(x=>!x.gl&&x.first===1&&x.frames===25))
assert.ok(masks.every(x=>x.name.includes('犀湖')?x.mirrors===25:x.mirrors<10))
const sound=json(dir+'acoustics/check.json')
assert.ok(!sound.before&&!sound.after&&sound.inside.every(x=>x>0)&&sound.locations.length===3)
if(process.argv.includes('--room')){
 const room=log('roomNew')
 assert.match(room,/Race complete/)
 assert.match(room,/Rematch OK/)
 assert.match(room,/LAN: interrupted client, fresh round, host shutdown, solo save isolation OK/)
 assert.ok(!room.includes('http:'))
 audit.checks.twoPlayers=room.split('\n')
}
save('delivery',audit)
console.log('Verified four demo flights across 16 exports, two offline photo albums, six full-size photographic PNG exports, 11 video scenes, visibility and sound.')
