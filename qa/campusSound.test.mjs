import test from 'node:test'
import assert from 'node:assert/strict'
import {placeSounds,soundBed} from '../src/campusSound.js'
import {Quaternion,Vector3} from 'three'
test('校园声源 · 循环接缝、静音、可重复性和峰值',()=>{
 for(const name of ['wok','bowl','water','grove']){
   const a=soundBed(name)
   assert.ok(a.length>144000)
   assert.equal(Math.abs(a[0]),0)
   assert.equal(Math.abs(a.at(-1)),0)
   assert.deepEqual(soundBed(name),a)
   let peak=0,sum=0,count=0
   for(const v of a){peak=Math.max(peak,Math.abs(v));sum+=v*v;if(Math.abs(v)>.01)count++}
   const rms=Math.sqrt(sum/a.length)
   assert.ok(peak<.91&&peak>.78&&rms>.026&&rms<.23&&count>5000)
 }
})
test('校园声源 · 按真实镜头向右投影，切换地点、离开大厅或暂停时收声',()=>{
 const cam={position:new Vector3(177,4.15,-13),quaternion:new Quaternion()}
 const sample=(id,playing=true)=>{
   const found=[]
   const room=placeSounds(id,cam,playing,([name],gain,pan)=>found.push({name,gain,pan}))
   return {found,room}
 }
 const {found,room}=sample('xipu')
 const wok=found.find(v=>v.name==='wok')
 assert.ok(wok.pan>.6&&wok.gain>.1&&room===1)
 assert.ok(found.some(v=>v.name==='bowl'&&v.pan<-.45))
 cam.quaternion.setFromAxisAngle(new Vector3(0,1,0),Math.PI)
 const other=sample('xipu').found.find(v=>v.name==='wok')
 assert.ok(Math.abs(wok.pan+other.pan)<1e-5&&wok.gain===other.gain)
 assert.deepEqual(sample('xipu',false),{found:[],room:0})
 cam.position.set(177,4.15,20)
 assert.deepEqual(sample('xipu'),{found:[],room:0})
 cam.position.set(177,17,-13)
 assert.equal(sample('xipu').room,0)
 for(const [id,x,y,z,kind] of [['emei',-96,30,-343,'grove'],['tangshan',-13,6,-249,'grove'],['east',0,6,-108,'water']]){
   cam.position.set(x,y,z)
   assert.ok(sample(id).found.some(v=>v.name===kind&&v.gain>.025))
   assert.deepEqual(sample(undefined),{found:[],room:0})
 }
})
