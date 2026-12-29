import * as T from 'three'
import {Cinema} from './cinema.js'
import {Festival} from './festival.js'
import {Effects} from './effects.js'
import {createCity} from './city.js'
import {createRiver} from './river.js'
import {createDrone} from './drone.js'
import {CityGrid,playback} from './flight.js'
const V=T.Vector3,clamp=T.MathUtils.clamp
const a=new V(),b=new V(),c=new V(),q=new T.Quaternion(),ea=new T.Euler(0,0,0,'YXZ')
const zAxis=new V(0,0,1),xAxis=new V(1,0,0)
export class World{
  constructor(canvas){
    this.cine=new Cinema(canvas)
    const scene=this.cine.scene
    this.cam=this.cine.cam;this.t=0;this.grid=new CityGrid()
    this.city=createCity(scene,this.grid.box)
    this.river=createRiver(scene,this.grid.box)
    this.fx=new Effects(scene);this.festival=new Festival(scene)
    const halfFloat=this.cine.r.extensions.has('EXT_color_buffer_float')||this.cine.r.extensions.has('EXT_color_buffer_half_float')
    this.ship=createDrone(false,halfFloat);this.shadow=createDrone(true)
    scene.add(this.ship.root,this.shadow.root)
    const key=new T.DirectionalLight(0xffeddd,2.15);key.position.set(-2,4,3)
    const fill=new T.DirectionalLight(0xbdd9ff,2.1);fill.position.set(4,.2,-3)
    const edge=new T.DirectionalLight(0xffb252,3.2);edge.position.set(-2,1,-3)
    const studio=new T.Scene()
    studio.add(key,fill,edge,new T.HemisphereLight(0xd6e4ff,0x8891b7,1.22))
    this.hero={scene:studio,cam:new T.PerspectiveCamera(34,1,.05,12)}
    this.after=0
    this.movie={index:0,speed:0,boost:false,throttle:0,combo:0,v:new V()}
    this.wake=Array.from({length:2},(_,i)=>{
      const geom=new T.BufferGeometry()
      geom.setAttribute('position',new T.BufferAttribute(new Float32Array(18*3),3))
      geom.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:18},(_,j)=>new T.Color(0x25deff).multiplyScalar(1.6*(1-j/18)).toArray()).flat(),3))
      const line=new T.Line(geom,new T.LineBasicMaterial({transparent:true,blending:T.AdditiveBlending,vertexColors:true,opacity:.86,depthWrite:false}))
      line.frustumCulled=false;scene.add(line)
      return line
    })
  }
  home(bay){
    const t=this.t,cam=this.cam,hero=this.hero,ship=this.ship.root
    const wide=cam.aspect>1.12
    cam.fov=wide?54:65;cam.near=.24
    cam.position.set(-14+Math.sin(t*.11)*4,24+2*Math.sin(t*.17),89+6*Math.cos(t*.13))
    cam.lookAt(4,34,-140)
    cam.updateProjectionMatrix()
    if(ship.parent!==hero.scene)hero.scene.add(ship)
    this.shadow.root.visible=false;ship.visible=true
    const h=hero.cam;h.aspect=cam.aspect;h.updateProjectionMatrix()
    if(bay){
      const portrait=h.aspect<=1
      const z=(portrait?Math.max(5.58,2.81/h.aspect):Math.max(2.71,4.49/h.aspect))/bay.zoom
      h.setViewOffset(cam.aspect*1000,1000,portrait?0:-cam.aspect*203,portrait?284:62,cam.aspect*1000,1000)
      ship.rotation.set(bay.tilt+.024*Math.sin(t*1.23),bay.yaw+.072*Math.sin(t*.7),-.04+.026*Math.sin(t*.9),'ZXY')
      ship.position.set(0,.012*Math.sin(t*1.38)-(this.ship.skin.index?.222:.099),-z)
      return
    }
    if(h.view?.enabled)h.clearViewOffset()
    const dressed=this.ship.skin.index!==0
    const z=wide?Math.max(dressed?2.56:2.05,4.92/h.aspect):Math.max(2.98/h.aspect,dressed?4.3:3.4)
    ship.position.set(wide?z*.12*h.aspect:0,Math.sin(t*1.45)*.022+z*(wide?-.043:.048),-z)
    if(dressed)ship.position.y-=wide?.136:.105
    ship.rotation.set(.34+.047*Math.sin(t*.87),2.22+.103*Math.sin(t*.39),.14-.046*Math.cos(t*.79),'ZXY')
  }
  frame(dt,flight,opts){
    const {cine,cam,ship,shadow}=this
    const {mode,weather,third,ghost,photo,replay,record}=opts
    const bay=mode==='hangar'?opts.hangar:null,onMenu=mode==='menu'||!!bay,playing=mode==='play',view=mode==='photo',rewind=mode==='replay'
    if(!view&&mode!=='pause')this.t+=dt
    const t=this.t,root=ship.root
    let throttle=flight.throttle,boost=flight.boost,speed=flight.speed
    this.ghostSample=null
    this.wake.forEach(l=>l.visible=false)
    if(onMenu)this.home(bay)
    else{
      if(root.parent!==cine.scene)cine.scene.add(root)
      root.position.copy(flight.p);root.quaternion.copy(flight.q)
      if(rewind){
        const sample=playback(flight.trail,replay.t,root.position,root.quaternion)
        if(sample){
          speed=sample[8]*.1;throttle=clamp(.26+speed*.011,.26,1);boost=!!sample[11]
          this.movie.v.set(0,0,-speed).applyQuaternion(root.quaternion)
          Object.assign(this.movie,{speed,throttle,boost,index:sample[12]||0,score:sample[9],combo:sample[10]})
        }
      }
      this.after+=((boost?1:0)-this.after)*(1-Math.exp(-dt*5))
      const p=root.position,rot=root.quaternion
      cam.near=.105
      root.visible=view||rewind||!!third
      shadow.root.visible=false
      if(ghost&&record?.trail?.length&&playing&&!flight.free&&!flight.tutorial){
        const ghostMesh=shadow.root
        this.ghostSample=playback(record.trail,flight.time,ghostMesh.position,ghostMesh.quaternion)
        ghostMesh.visible=ghostMesh.position.distanceTo(p)>1.7
        shadow.update(t,dt,throttle,boost)
        const ghostDistance=ghostMesh.position.distanceTo(p)
        ghostMesh.scale.setScalar(Math.max(1,Math.min(2.5,ghostDistance*.043)))
        if(ghostMesh.visible&&ghostDistance<235){
          this.wake.forEach((line,j)=>{
            const attr=line.geometry.attributes.position
            line.visible=true
            let n=0
            for(;n<18;n++){
              const frame=record.trail[Math.floor(flight.time*20)-n]
              if(!frame)break
              a.fromArray(frame,1)
              if(a.distanceToSquared(ghostMesh.position)>(n+1)*(n+1)*18)break
              b.set(j?.38:-.38,0,.25).applyQuaternion(q.fromArray(frame,4)).add(a)
              attr.setXYZ(n,b.x,b.y,b.z)
            }
            line.geometry.setDrawRange(0,n);attr.needsUpdate=true
          })
        }
      }
      if(view){
        cam.fov=photo.fov
        cam.position.setFromSphericalCoords(photo.distance,photo.polar,photo.angle).add(p)
        a.copy(cam.position).sub(p)
        for(let i=1;i<=24;i++){
          c.copy(a).multiplyScalar(i/24).add(p)
          if(!this.grid.clear(c,.13)){cam.position.copy(a).multiplyScalar((i-1)/24).add(p);break}
        }
        if(cam.position.distanceToSquared(p)<.51)root.visible=false
        cam.position.y=Math.max(cam.position.y,.2)
        cam.lookAt(p)
      }else{
        const angle=ea.setFromQuaternion(rot,'YXZ')
        cam.fov=clamp(72+(cam.aspect<1.1?10:0)+Math.min(speed*.11,6)+this.after*9+(opts.fov-75),45,115)
        if(rewind||third){
          const yaw=angle.y
          const chase=q.setFromEuler(ea.set(clamp(angle.x*.15,-.3,.3),yaw,clamp(angle.z*.12,-.22,.22),'YXZ'))
          if(rewind){
            const u=(replay.t-replay.from)/(replay.to-replay.from)
            a.set(Math.sin(u*Math.PI*2)*2.9,1.1+Math.cos(u*Math.PI*2)*.38,3.6)
            cam.fov=56
          }else a.set(0,1.18,2.31+this.after*.32)
          a.applyQuaternion(chase)
          cam.position.copy(a).add(p)
          for(let i=1;i<=7;i++){
            c.copy(a).multiplyScalar(i/7).add(p)
            if(!this.grid.clear(c,.15)){cam.position.copy(a).multiplyScalar((i-1)/7).add(p);break}
          }
          if(cam.position.distanceToSquared(p)<.55)root.visible=false
          cam.lookAt(b.set(0,rewind?.21:.62,rewind?-1.1:-3.65).applyQuaternion(chase).add(p))
          cam.rotateZ(clamp(angle.z*.12,-.21,.21))
        }else{
          cam.position.copy(p)
          cam.quaternion.copy(rot)
          if(!flight.acro)cam.rotateX(-flight.pitch*.86)
          else cam.rotateX(.17)
        }
        if(flight.hit>0&&playing){
          cam.rotateZ(flight.hit*.04*Math.sin(t*98))
          cam.rotateX(flight.hit*.045*Math.cos(t*75))
        }
      }
      cam.updateProjectionMatrix()
    }
    this.city.update(t,dt,cam,weather);this.river.update(t,dt,cam,weather)
    ship.update(t,view||mode==='pause'?0:dt,onMenu?(bay?.boost?1:.085):throttle,onMenu?!!bay?.boost:boost)
    this.fx.update(t,dt,cam,rewind?this.movie:flight,!onMenu&&!view&&!flight.free&&mode!=='result',weather)
    this.festival.update(t,flight,(playing||view)&&weather!=='rain'&&weather!=='mist')
    cine.draw(t,{hangar:!!bay,tint:ship.skin.index?ship.skin.glow:0x249bff,hero:onMenu?this.hero:null,impact:playing?flight.hit:0,flash:playing?flight.flash:0,boost:playing?this.after:0,
      motion:opts.motion&&playing?Math.max(0,(speed-36)*.007)+this.after*.62:0,exposure:view?photo.exposure:1,glow:onMenu?.59:.49})
  }
}
