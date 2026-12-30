import {Vector3} from 'three'
import {kiteTarget} from './kites.js'
import {followTrain} from './railRide.js'
import {save} from './pilots.js'

// A moving objective in the same clock domain as the kite mesh. Unlike a
// checkpoint, keeping up requires a sustained pass, not just flying through.
export function kiteTime(f){return f.time+(f.kiteOffset||0)}
export function followKite(f,dt){
 const p=f.p
 if(!f.free||Math.abs(p.x+528)>186||Math.abs(p.z+1343)>212||Math.abs(p.y-205)>90){
    f.kiteZone=false
    return false
 }
 const v=kiteTarget(kiteTime(f),f.kitePos??=new Vector3())
 const target=f.kitePin??={name:'红燕纸鸢',point:[0,0,0],id:'redbird'}
 v.toArray(target.point)
 const d=v.distanceTo(p)
 f.kiteZone=d<154
 f.kiteNear=d<=18
 if(f.kiteNear&&f.speed>3&&f.speed<28)f.kiteSeconds=Math.min(6,(f.kiteSeconds||0)+dt)
 return f.kiteSeconds>=6
}
export function excursion(g,dt){
 const {flight:f,log,ui}=g,b=log.book
 const reward=(id,label)=>{
    log.sync()
    if(b[id])return
    b[id]=true;b.xp+=90
    log.collect()
    g.sound.event('medal');g.controls.feedback('discover');ui.sync()
    ui.toast('解锁「'+label+'」光迹　'+(save('log',b)?'+90 XP':'仅本次有效'))
 }
 if(!b.transit&&followTrain(f,dt))reward('transit','西岭电轨')
 if(!b.swallow&&followKite(f,dt))reward('swallow','燕尾流苏')
}
