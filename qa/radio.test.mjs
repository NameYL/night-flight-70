import {test} from 'node:test'
import assert from 'node:assert/strict'
import {defaultRadio,validRadio,radioAxes,rawThrottle} from '../src/radio.js'
import {dimensions,interval} from '../src/clipRoom.js'

test('Four distinct bound channels and usable travel on both sides of neutral are required',()=>{
 const p=defaultRadio()
 assert.ok(validRadio(p))
 for(const v of [null,false,{},[],{map:[null,null,null,null]},{...p,linear:1},{...p,map:[...p.map,p.map[0]]}])assert.equal(validRadio(v),false)
 p.map[1].axis=0
 assert.ok(!validRadio(p))
 p.map[1].axis=7
 assert.ok(validRadio(p,8)&&!validRadio(p,5))
 p.map[1].mid=1
 assert.ok(!validRadio(p))
 p.map[1].mid=NaN
 assert.ok(!validRadio(p))
})
test('Calibrated transmitter exposes the ordinary signed gamepad axis convention',()=>{
 const p=defaultRadio()
 Object.assign(p.map[0],{axis:4,flip:true,min:-.8,mid:.1,max:.7})
 for(const [v,want] of [[.1,0],[.4,-.5],[-.35,.5],[-1,1],[1,-1]]){
    const axes=radioAxes([0,.6,.7,.8,v],p)
    assert.ok(Math.abs(axes[0]-want)<1e-6)
    assert.deepEqual(axes.slice(1),[.6,.7,.8])
 }
})
test('Acro linear throttle has the same force limits, monotonic at all 201 samples',()=>{
 const weight=9.81*.84
 for(let i=-100;i<=100;i++){
    const y=rawThrottle(i/100,weight)
    const thrust=weight+y*(y>0?26:9)
    assert.ok(Math.abs(thrust-((i+100)/200)*(weight+26))<1e-6)
 }
})
test('Clip limits stay inside the full recording at both endpoints',()=>{
 assert.deepEqual(dimensions('tall',1080),[1080,1920])
 assert.deepEqual(dimensions('wide',720),[1280,720])
 assert.deepEqual(dimensions('square',720),[720,720])
 const r={t:0,peak:63}
 assert.deepEqual(interval(r,'race'),[0,70])
 assert.deepEqual(interval(r,'short'),[63,70])
 assert.deepEqual(interval(r,'extended'),[55,70])
 assert.deepEqual(interval(r,'around'),[0,7])
 r.t=34
 assert.deepEqual(interval(r,'around'),[30.5,37.5])
})
