import {test} from 'node:test'
import assert from 'node:assert/strict'
import {validSeason,stageResult,standings,Cup,rounds} from '../src/cup.js'
import {CityGrid} from '../src/flight.js'
import {Rivals,pilots} from '../src/rivals.js'

const store=new Map()
Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},configurable:true})
test('Local cup saves validate complete rows, version and bounds',()=>{
 const ok={v:1,tier:2,results:[[1,2,3,4]]}
 assert.ok(validSeason(ok))
 for(const bad of [null,{},{...ok,v:0},{...ok,tier:3},{...ok,results:[[-1,0,0,0]]},{...ok,results:[[13,2,'',4]]},{...ok,results:Array(5).fill([1,2,3,4])}]){
    assert.ok(!validSeason(bad))
 }
})
test('Race points, dead heats and aggregate score tie break are consistent',()=>{
 assert.deepEqual(stageResult([5,5,6,3]),{rank:2,points:7})
 const table=standings([[301,301,400,0],[520,520,302,0]])
 assert.deepEqual(table.map(s=>[s.rank,s.points,s.score]),[[1,17,821],[1,17,821],[3,14,702],[4,4,0]])
 const second=standings([[3000,3005,0,0],[3002,3000,1,2]])
 assert.equal(second[0].points,second[1].points)
 assert.equal(second[0].i,1)
})
test('Simulate the 36 cup opponents on all four event presets, no artificial points or crashes',()=>{
 const team=new Rivals(new CityGrid())
 for(const {course,weather} of rounds){
   let prior=0
   for(let t=0;t<3;t++)for(const p of pilots){
     const run=team.run(course,weather,p.id,t)
     assert.equal(run.crashes,0)
     assert.equal(run.missed,0)
     assert.equal(run.trail.length,1400)
     assert.equal(run.score,run.marks.reduce((n,m)=>n+m[1],0))
     assert.ok(run.score>prior)
     prior=run.score
   }
 }
})
test('A cup trophy and XP bonus are awarded once per group, with best points retained',()=>{
 const g={log:{book:{xp:0}}}
 const cup=new Cup(g)
 cup.people=[{score:100},{score:200},{score:300}]
 for(const score of [500,400]){
   cup.state.results=[]
   for(const [stage,{course}] of rounds.entries()){
     const n=cup.complete({score,course:course.id},stage)
     assert.equal(n.rank,1)
     assert.equal(n.total,(stage+1)*10)
     assert.throws(()=>cup.complete({score,course:course.id},stage))
   }
   assert.equal(g.log.book.xp,180)
   assert.equal(g.log.book.cupBests[0].score,2000)
 }
 assert.equal(g.log.book.cupFinishes,2)
 assert.deepEqual(g.log.book.titles,[0])
})

test('A stage in a stale tab cannot replace later standings from another tab',()=>{
 store.clear()
 const a=new Cup({log:{book:{xp:0}}}),b=new Cup({log:{book:{xp:0}}})
 for(const cup of [a,b]){cup.people=[{score:10},{score:20},{score:30}];cup.started=cup.saved}
 a.complete({course:'classic',score:500},0)
 const stale=b.complete({course:'classic',score:100},0)
 assert.equal(stale.conflict,true)
 assert.equal(b.entry.score,500)
 assert.equal(new Cup({}).entry.score,500)
})
