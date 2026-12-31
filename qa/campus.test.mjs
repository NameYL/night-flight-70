import assert from 'node:assert/strict'
import test from 'node:test'
import {Scene,FogExp2,Vector3} from 'three'
import {campusScene} from '../src/campusScene.js'
import {serviceLoops,wheelLevel} from '../src/xipuTraffic.js'
import {campuses} from '../src/courses.js'
import {CityGrid,Flight,STEP} from '../src/flight.js'
import {packGhost,unpackGhost,challengeLink} from '../src/ghost.js'
import {gears} from '../src/mode2.js'
import {tutor} from '../src/rivals.js'
import {report,hydrated,names} from '../src/pilots.js'

// Suppress only 2D texture painting in Node. The real meshes, collision
// envelopes, controller and routes are generated as they are in the game.
const canvasContext=new Proxy({},{get:(obj,key)=>obj[key]||(()=>canvasContext)})
globalThis.document={createElement:()=>({getContext:()=>canvasContext})}
for(const c of campuses){
 test(c.name+' · launch sites, clearance, 24 flight combinations and disposal',()=>{
    const scene=new Scene()
    scene.fog=new FogExp2()
    const grid=new CityGrid()
    const k=campusScene(scene,grid,c.id)
    assert.equal(c.scenes.length,6)
    assert.ok(k.bodies>160)
    const blocks=k.solids.filter(b=>b[6]==='building'&&b[4]>2.25&&Math.min(b[3],b[5])>1.8)
    for(const tree of k.solids.filter(t=>t[6]==='tree')){
      const conflict=blocks.find(b=>[0,1,2].every(j=>Math.abs(tree[j]-b[j])<(b[j+3]+tree[j+3])*.5-.17))
      assert.ok(!conflict,'tree in building '+[tree[0],tree[2]])
    }
    assert.ok(grid.clear(c.start,1.65))
    for(const [name,p] of c.scenes)assert.ok(grid.clear(new Vector3(...p),1.4),name)
    for(const takeCuts of [false,true]){
      const route=c.gates.map((g,i)=>takeCuts&&c.choices[i][1]||g)
      for(let i=0;i<route.length;i++){
        const from=route[i].p,to=route[(i+1)%route.length].p
        for(let n=0;n<100;n++)assert.ok(grid.clear(from.clone().lerp(to,n/100),1.65),c.id+' gate '+(i+1))
      }
      const pilot={speed:26,takeCuts,noise:0}
      for(const gear of gears)for(const weather of Object.keys(names)){
        const f=new Flight(grid,undefined,c.id)
        f.stable=true;f.gear=gear.id;f.weather=weather
        for(let n=0;n<30000&&f.passed<=route.length;n++){
          f.step(STEP,tutor(f,pilot))
          if(n===8399){
            const rec=hydrated(report(f,'classic'),c.id)
            assert.equal(rec?.course,c.id)
            assert.ok(rec.stable&&rec.score>0)
            if(!takeCuts&&gear.id==='normal'&&weather==='clear'){
              const file=packGhost(rec)
              assert.equal(unpackGhost(file).course,c.id)
              assert.equal(challengeLink(rec),'')
              assert.throws(()=>unpackGhost(JSON.stringify({...JSON.parse(file),layout:'old'})))
            }
          }
        }
        const label=[c.id,takeCuts,gear.id,weather].join(' ')
        assert.ok(f.cleanLap&&f.lap>=1&&f.passed===route.length+1,label)
        assert.deepEqual([f.crashes,f.missed,f.resets,f.secrets],[0,0,0,takeCuts?route.filter(g=>g.hidden).length:0],label)
      }
    }
    k.dispose()
    assert.equal(scene.children.length,0)
 })
}

test('犀浦 · 食堂、八号楼与图书馆双向实飞，全部速度和天气',()=>{
  const scene=new Scene(),grid=new CityGrid()
  scene.fog=new FogExp2()
  const k=campusScene(scene,grid,'xipu')
  try{
    for(const [x,y,z,end,span] of [[177,4.15,-88,81,1.21],[177,4.15,91,-90,1.21],[0,8,-100,-218,3],[0,8,-222,-100,3]]){
      const direction=Math.sign(end-z)
      for(let i=0;i<=900;i++){
        assert.ok(grid.clear(new Vector3(x,y,z+(end-z)*i/900),span),'clearance '+[x,y,i])
      }
      for(const gear of gears)for(const weather of Object.keys(names)){
        const f=new Flight(grid,undefined,'xipu')
        f.stable=true;f.free=true;f.gear=gear.id;f.weather=weather;f.p.set(x,y,z);f.yaw=direction<0?0:Math.PI
        for(let n=0;n<4200&&direction*(end-f.p.z)>0;n++)f.step(STEP,{forward:1,side:0,lift:0,turn:0,boost:false})
        assert.ok(direction*(f.p.z-end)>=0,'destination '+[x,z,weather,gear.id])
        assert.deepEqual([f.crashes,f.resets],[0,0])
        assert.ok(Math.abs(f.p.y-y)<.03)
      }
    }
    const at=(x,y,z)=>grid.clear(new Vector3(x,y,z),.15)
    assert.ok(!at(177,1.03,-12)&&!at(177,7.11,-26)&&!at(177,13.37,-11))
    assert.ok(!at(185,13.1,.34)&&at(199,13.1,.34),'tapered, rounded roof')
    assert.ok(!at(177,5.84,-43.56)&&!at(177,5.9,3.08),'both lintels')
    assert.ok(!at(167.3,3.62,-10.92)&&at(177,3.62,-10.92),'aisle between counters')
    const {parcel,canopy}=k.rig.u,uv=parcel.value,{data,width}=canopy.value.image
    const roof=(x,z)=>data[Math.floor(z+uv.y)*width+Math.floor(x+uv.x)]*.5
    assert.ok(roof(177,-30)>=13&&roof(177,-60)===0&&roof(0,-160)>20)
  }finally{k.dispose()}
})

test('唐院 · 列车位置与轮组在倒带后保持一致',()=>{
  const scene=new Scene(),grid=new CityGrid()
  scene.fog=new FogExp2()
  const k=campusScene(scene,grid,'tangshan')
  try{
    const cam={position:new Vector3(195,4,-12)}
    const sample=t=>{
      k.timetable(t,cam,true)
      const m=k.train.children.find(o=>o.isInstancedMesh&&o.count===106)
      assert.ok(m&&m.visible)
      return [k.train.position.z,...m.instanceMatrix.array.slice(0,m.count*16)]
    }
    const a=sample(.91),b=sample(1.01)
    assert.ok(Math.abs(b[0]-a[0]-1.4)<.0001)
    assert.notDeepEqual(a.slice(1),b.slice(1))
    k.timetable(45,cam,false)
    assert.deepEqual(a,sample(.91))
  }finally{k.dispose()}
})

test('峨眉 · 月亮门、索桥和听风阁无辅助双向飞行',()=>{
  const scene=new Scene(),grid=new CityGrid()
  scene.fog=new FogExp2()
  const k=campusScene(scene,grid,'emei')
  try{
    assert.ok(!grid.clear(new Vector3(-92.25,30,-343),.18))
    for(let i=0;i<=960;i++)assert.ok(grid.clear(new Vector3(-96,30,-325-117*i/960),1.48))
    for(const [z,end] of [[-325,-442],[-442,-322]])for(const gear of gears)for(const weather of Object.keys(names)){
       const f=new Flight(grid,undefined,'emei')
       f.stable=true;f.free=true;f.gear=gear.id;f.weather=weather;f.p.set(-96,30,z);f.yaw=z<end?Math.PI:0
       for(let n=0;n<4200&&(end-z)*(end-f.p.z)>0;n++)f.step(STEP,{forward:1,side:0,lift:0,turn:0,boost:false})
       assert.ok((end-z)*(f.p.z-end)>=0)
       assert.deepEqual([f.crashes,f.resets],[0,0])
    }
  }finally{k.dispose()}
})

test('犀浦 · 内环、外环、城市高架双向扫掠与回放定位',()=>{
  const scene=new Scene(),grid=new CityGrid()
  scene.fog=new FogExp2()
  const k=campusScene(scene,grid,'xipu')
  try{
    const fleet=k.group.children.filter(o=>o.name.startsWith('犀浦校园车流'))
    assert.equal(fleet.length,8)
    const pose=t=>{
      k.commute(t)
      return fleet.map(o=>o.instanceMatrix.array.slice())
    }
    const first=pose(8.703)
    first.forEach(m=>assert.ok(m.every(Number.isFinite)))
    assert.notDeepEqual(first,pose(31.971))
    assert.deepEqual(first,pose(8.703))
    for(const s of [-1,1])for(const road of serviceLoops(s)){
      const before=road.follow(-.005,{}),after=road.follow(.005,{})
      assert.ok(Math.hypot(before.x-after.x,before.z-after.z)<.011)
      let previous
      for(let t=0;t<=road.length;t+=.25){
        const {x,z,a}=road.follow(t,{})
        const dz=Math.cos(a),dx=Math.sin(a)
        const y=(wheelLevel(x,z+dz*2.59)+wheelLevel(x,z-dz*2.59))*.5
        if(previous){
          assert.ok(Math.hypot(x-previous.x,z-previous.z)<=.25001)
          assert.ok(Math.abs(y-previous.y)<.055)
          assert.ok(Math.cos(a-previous.a)>.9991)
        }
        previous={x,y,z,a}
        for(const offset of [-4.23,0,4.23]){
          const p={x:x+dx*offset,z:z+dz*offset}
          for(const b of grid.nearby(p)){
            if(b.kind==='bridge'&&b.x1-b.x0>9&&b.y1<y+1.48)continue // Road deck itself, including the gradient under both axles
            if(p.x<b.x0-1.28||p.x>b.x1+1.28||p.z<b.z0-1.28||p.z>b.z1+1.28)continue
            assert.ok(y+3.08<b.y0||y+.35>b.y1,'校车与 '+b.kind+' 重叠 '+[x,y,z])
          }
        }
      }
    }
  }finally{k.dispose()}
})

// A facade detail must stop the aircraft while the deliberately open
// centre route and both sides of the curved window remain navigable.
test('犀浦 · 雨棚、吊灯、窗墙、台阶和后门立柱的实际碰撞',()=>{
 const scene=new Scene(),grid=new CityGrid()
 scene.fog=new FogExp2()
 const k=campusScene(scene,grid,'xipu')
 try{
   for(const [x,y,z,dir,threshold] of [
     [177,6.18,-61,1,-47.3], [179.76,4.12,-4,1,.95],
     [180.21,3.91,15,-1,6.2], [181.93,4.97,-41.8,1,-39],
     [182.63,3.48,-62,1,-43.45], [177,.88,-58,1,-51.6]
   ]){
     const f=new Flight(grid,undefined,'xipu')
     f.free=f.stable=true
     f.p.set(x,y,z);f.yaw=dir>0?Math.PI:0
     for(let i=0;i<305&&!f.crashes;i++)f.step(STEP,{forward:1,side:0,lift:0,turn:0,boost:false})
     assert.equal(f.crashes,1,'impact at '+[x,y,z])
     assert.ok((threshold-f.p.z)*dir>=0&&Math.abs(f.p.z-threshold)<1.45)
     assert.equal(f.resets,0)
   }
   for(const sign of [-1,1])for(const [height,curve] of [[4.03,7.61],[9.01,9.17]]){
     for(let i=0;i<=180;i++){
       const a=.126+1.862*i/180
       for(const offset of [-1.21,0,1.21]){
         const r=curve+offset
         const p=new Vector3(177-sign*(26+r*Math.sin(a)),height,-35-r*Math.cos(a))
         assert.equal(grid.clear(p,.39),offset!==0,'sweep '+[sign,height,a,offset])
       }
     }
   }
 }finally{k.dispose()}
})
