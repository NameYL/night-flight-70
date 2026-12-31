import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Logbook,cleanBook,hydrated} from '../src/pilots.js'
import {Rivals} from '../src/rivals.js'
import {CityGrid} from '../src/flight.js'
import {courses,campuses} from '../src/courses.js'
import {Flight,STEP} from '../src/flight.js'
import {tutor} from '../src/rivals.js'
import {report} from '../src/pilots.js'
const disk=new Map()
Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v)},configurable:true})
const rival=new Rivals(new CityGrid())
const high=rival.run(courses[0],'clear','falcon'),low=rival.run(courses[0],'clear','bamboo')
test('Two tabs: a later low score cannot remove a higher score, stamps, rewards or flight totals',()=>{
 disk.clear()
 const a=new Logbook(),b=new Logbook()
 a.stamp('anshun');a.complete(high)
 const previous=a.book.xp
 assert.equal(b.stamp('anshun'),undefined)
 const change=b.complete(low)
 assert.equal(change.best,false)
 const c=new Logbook()
 assert.equal(c.records.classic.score,high.score)
 assert.deepEqual(c.book.stamps,['anshun'])
 assert.equal(c.book.races,2)
 assert.equal(c.book.xp,previous+change.xp)
 assert.deepEqual(c.book.history.map(h=>h.score),[low.score,high.score])
 assert.equal(c.book.medals.classic,4)
})
test('An invalid slot never prevents startup, and other course slots and badges survive',()=>{
 disk.clear()
 disk.set('nf70.log',JSON.stringify({xp:-1,medals:null,history:[null],badges:['first','unknown'],cupBests:42,titles:'1'}))
 disk.set('nf70.record',JSON.stringify({score:1200,trail:[null]}))
 disk.set('nf70.record.lantern',JSON.stringify(rival.run(courses[1],'clear','carp')))
 const log=new Logbook()
 assert.equal(log.records.classic,null)
 assert.ok(log.records.lantern.score>1000)
 assert.equal(log.book.xp,0)
 assert.deepEqual(log.book.badges,['first'])
 for(const bad of [null,[],17,'<svg>',{stamps:[null],xp:{},titles:[{}],medals:'x',daily:12,history:[[],{}]}]){
   assert.deepEqual(cleanBook(bad),cleanBook(null))
 }
 for(const rec of [{...high,marks:[['x']]},{...high,trail:Array(1400).fill(null)},{...high,marks:[[0,1,'<a>',2,0]]}])assert.equal(hydrated(rec,'classic'),null)
})

import {applyArchive,makeArchive,parseArchive,profileLimit} from '../src/archive.js'
import {packPlan,blueprints} from '../src/blueprint.js'
const fixture=()=>({log:new Logbook(),workshop:{codes:[],scores:[]}})
test('Career import merges higher scores, workshop files, stamps, unlocks and counters just once',()=>{
 disk.clear()
 const a=fixture(),code=packPlan(blueprints[1])
 a.log.stamp('dragon')
 a.log.complete(high)
 a.workshop.codes=[code];a.workshop.scores=[[code,31250]]
 const src=parseArchive(makeArchive(a))
 disk.clear()
 const b=fixture(),next=packPlan(blueprints[2])
 b.log.stamp('show');b.log.complete(low)
 b.workshop.codes=[next];b.workshop.scores=[[code,32610]]
 assert.ok(applyArchive(b,src))
 assert.deepEqual(b.workshop.codes,[next,code])
 assert.deepEqual(b.workshop.scores,[[code,32610]])
 assert.equal(b.log.records.classic.score,high.score)
 assert.deepEqual(b.log.book.stamps,['show','dragon'])
 const current=makeArchive(b)
 assert.ok(applyArchive(b,src))
 assert.equal(makeArchive(b),current)
 assert.equal(new Logbook().book.xp,a.log.book.xp)
})
test('All eight PBs survive a local round trip without awarding city trophies for campus flights',()=>{
 disk.clear()
 const atlas=()=>({records:{},best(c){return this.records[c.id]}})
 const g={...fixture(),atlas:atlas()}
 for(const c of campuses){
   const f=new Flight(new CityGrid(),undefined,c.id)
   f.stable=true
   for(let step=0;step<8400;step++)f.step(STEP,tutor(f))
   g.atlas.records[c.id]=report(f,'classic')
 }
 for(const c of courses)g.log.complete(rival.run(c,'clear','carp'))
 const payload=makeArchive(g)
 assert.ok(payload.length<profileLimit)
 const backup=parseArchive(payload)
 assert.equal(Object.keys(backup.records).length,8)
 const broken=JSON.parse(payload)
 broken.records.emei.course='sky'
 assert.throws(()=>parseArchive(JSON.stringify(broken)))
 disk.clear()
 const game={...fixture(),atlas:atlas()}
 assert.ok(applyArchive(game,backup))
 for(const c of campuses){
   const item=JSON.parse(disk.get('nf70.campus.'+c.id))
   assert.equal(game.atlas.records[c.id].score,item.score)
   assert.ok(item.stable&&item.trail.length===1400)
   assert.equal(game.log.records[c.id],undefined)
   assert.equal(game.log.book.medals[c.id],undefined)
 }
 assert.equal(game.log.book.races,4)
 assert.equal(Object.keys(parseArchive(makeArchive(game)).records).length,8)
})
test('Unknown archives, damaged trajectories and malformed user routes are refused before writing',()=>{
 disk.clear()
 const g=fixture()
 g.log.complete(high)
 const raw=makeArchive(g)
 assert.throws(()=>parseArchive(' '.repeat(profileLimit+1)))
 for(const fn of [s=>s.version=6,s=>s.records.classic.trail.pop(),s=>s.routes=['wrong'],s=>s.scores=[['x',NaN]]]){
   const a=JSON.parse(raw);fn(a)
   assert.throws(()=>parseArchive(JSON.stringify(a)))
   assert.equal(makeArchive(g),raw)
 }
})
test('A quota error restores the old slots without altering in-memory records',()=>{
 disk.clear()
 const a=fixture();a.log.complete(high)
 const src=parseArchive(makeArchive(a))
 disk.clear()
 const b=fixture();b.log.complete(low)
 const before=Array.from(disk.entries())
 globalThis.localStorage.setItem=(k,v)=>{if(k==='nf70.localRuns')throw Error('Quota');disk.set(k,v)}
 globalThis.localStorage.removeItem=k=>disk.delete(k)
 try{
   assert.equal(applyArchive(b,src),false)
   assert.equal(b.log.records.classic.score,low.score)
   assert.deepEqual(Array.from(disk.entries()),before)
 }finally{globalThis.localStorage.setItem=(k,v)=>disk.set(k,v)}
})
