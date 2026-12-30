import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3} from 'three'
import {skins,skinById} from '../src/skins.js'
import {createDrone} from '../src/drone.js'

test('20 unique liveries, four medal rewards and a safe fallback for old saves',()=>{
  for(const key of ['id','name','en']) assert.equal(new Set(skins.map(s=>s[key])).size,20)
  assert.deepEqual([0,1,2,3,4].map(g=>skins.filter(s=>s.group===g).length),[1,5,5,5,4])
  assert.equal(skinById('old-save').id,'classic')
  assert.equal(skinById(undefined).id,'classic')
})
test('Every attachment animates within bounds and is released when replaced',()=>{
  const ship=createDrone()
  let previous=new Set()
  for(const s of [...skins.slice(1),skins[0]]){
    ship.equip(s.id)
    assert.equal(previous.size,0)
    const pod=ship.root.getObjectByName(s.id)
    assert.ok(pod)
    const seen=new Set()
    for(let i=0;i<24;i++){
      ship.update(i*.24,1/60,.3+i*.03,i>=12)
      pod.updateMatrixWorld(true)
      pod.traverse(o=>{
        assert.ok(o.matrixWorld.elements.every(Number.isFinite))
        if(o.geometry)seen.add(o.geometry)
      })
      if(!s.index)continue
      const b=new Box3().setFromObject(pod,true)
      assert.ok(b.min.y>.15&&b.max.y<1.1&&b.max.y>.35&&b.min.x>-.62&&b.max.x<.62,s.name+JSON.stringify(b))
    }
    for(const geo of seen){
      assert.ok(geo.attributes.position.array.every(Number.isFinite))
      geo.addEventListener('dispose',()=>previous.delete(geo))
    }
    if(s.index)assert.ok(seen.size>=3)
    previous=seen
  }
  assert.equal(ship.skin.id,'classic')
})
