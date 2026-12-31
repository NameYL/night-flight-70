import {campusScene} from './campusScene.js'
import {createStreetLife} from './streetLife.js'
import {createKites} from './kites.js'
import {kiteTime} from './skyRide.js'
import * as T from 'three'
import {createStream,streamFor} from './streams.js'
import {podium} from './podium.js'
import {createMetro} from './metro.js'
import {metroTime,soundOfRail} from './railRide.js'
import {createSpray} from './skimming.js'
import {Cinema} from './cinema.js'
import {Festival} from './festival.js'
import {Effects} from './effects.js'
import {createCity} from './city.js'
import {createRiver} from './river.js'
import {createDrone} from './drone.js'
import {CityGrid,playback,ground,scoreAt} from './flight.js'
import {createLanternQuarter} from './lanternQuarter.js'
import {createSkyShow} from './skyShow.js'
import {createTeahouse} from './teahouse.js'
import {createTunnel} from './tunnel.js'
import {createHorizon} from './horizon.js'
import {courses} from './courses.js'
const V=T.Vector3,clamp=T.MathUtils.clamp
const a=new V(),b=new V(),c=new V(),q=new T.Quaternion(),ea=new T.Euler(0,0,0,'YXZ')
const path=new V(),previous=new V(),q0=new T.Quaternion(),dir=new V()
export class World{
  constructor(canvas){
    this.cine=new Cinema(canvas)
    const scene=this.cine.scene
    this.cam=this.cine.cam;this.t=0;this.grid=new CityGrid()
    this.cityGrid=this.grid;this.riverSurface=this.cine.water.geometry
    const base=scene.children.length
    this.city=createCity(scene,this.grid.box)
    this.river=createRiver(scene,this.grid.box)
    this.metro=createMetro(scene,this.grid.box)
    // The atlas keyboard shortcut can unlock audio before the first city frame.
    this.railSound={volume:0,run:0,pan:0,steam:false}
    this.horizon=createHorizon(scene)
    this.lantern=createLanternQuarter(scene,this.grid.box)
    this.teahouse=createTeahouse(scene,this.grid.box)
    this.tunnel=createTunnel(scene,this.grid.box)
    this.show=createSkyShow(scene)
    this.kites=createKites(scene)
    const district=this.downtown=new T.Group()
    district.add(...scene.children.slice(base))
    scene.add(district)
    this.pedestrians=createStreetLife(scene)
    this.streams=createStream(scene)
    this.spray=createSpray(scene,this.cine.water)
    this.fx=new Effects(scene);this.festival=new Festival(scene)
    const halfFloat=this.cine.r.extensions.has('EXT_color_buffer_float')||this.cine.r.extensions.has('EXT_color_buffer_half_float')
    this.cabin=new T.PointLight(0xeef2ff,0,4.9,1.74)
    scene.add(this.cabin)
    this.ship=createDrone(false,halfFloat);this.shadow=createDrone(true)
    scene.add(this.ship.root,this.shadow.root)
    this.pack=[createDrone(true),createDrone(true)]
    for(const member of this.pack){scene.add(member.root);member.root.visible=false}
    const key=new T.DirectionalLight(0xffeddd,2.15);key.position.set(-2,4,3)
    const fill=new T.DirectionalLight(0xbdd9ff,2.1);fill.position.set(4,.2,-3)
    const edge=new T.DirectionalLight(0xffb252,3.2);edge.position.set(-2,1,-3)
    const studio=new T.Scene()
    studio.add(key,fill,edge,new T.HemisphereLight(0xd6e4ff,0x8891b7,1.22))
    this.hero={scene:studio,cam:new T.PerspectiveCamera(34,1,.05,12)}
    this.after=0;this.shotTime=0;this.head=0
    this.movie={index:0,speed:0,boost:false,throttle:0,combo:0,v:new V()}
    this.wake=Array.from({length:2},(_,i)=>{
      const geom=new T.BufferGeometry()
      geom.setAttribute('position',new T.BufferAttribute(new Float32Array(18*3),3))
      geom.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:18},(_,j)=>new T.Color(0xffffff).multiplyScalar(1.6*(1-j/18)).toArray()).flat(),3))
      const line=new T.Line(geom,new T.LineBasicMaterial({transparent:true,blending:T.AdditiveBlending,vertexColors:true,opacity:.86,depthWrite:false}))
      line.frustumCulled=false;scene.add(line)
      return line
    })
  }
  useMap(course){
    const id=course?.campus?course.id:null
    if((this.campus?.id||null)===id)return
    const {water,scene}=this.cine
    this.campus?.dispose()
    this.downtown.visible=!id
    this.pedestrians.setCampus(id)
    this.grid=id?new CityGrid():this.cityGrid
    this.campus=id?campusScene(scene,this.grid,id):null
    const storm=this.fx.rain.material.uniforms
    storm.canopy.value=this.campus?.rig.u.canopy.value??null
    if(id)storm.parcel.value.copy(this.campus.rig.u.parcel.value)
    else storm.parcel.value.set(0,0,0,0)
    this.cine.sky.material.uniforms.relief.value=id==='tangshan'?.17:id==='east'?.57:1
    water.visible=!id||!!this.campus.water
    water.geometry=this.campus?.water||this.riverSurface
    water.position.z=id?0:-500
    this.after=0;this.cameraMode=null;this.fx.reset()
    this.cine.meterTime=null
  }
  skyline(course= courses[0],t=this.t){
    const cam=this.cam,wide=cam.aspect>1.12
    const [from,at,lens]=course.camera
    cam.fov=lens+(wide?0:11);cam.near=.24
    const narrow=course.id==='lantern'
    cam.position.fromArray(from)
    cam.position.x+=Math.sin(t*.11)*(narrow?1.3:4)
    cam.position.y+=Math.sin(t*.17)*(narrow?1:2)
    cam.position.z+=6*Math.cos(t*.13)
    cam.lookAt(...at);cam.updateProjectionMatrix()
  }
  home(bay,course){
    const t=this.t,cam=this.cam,hero=this.hero,ship=this.ship.root
    const wide=cam.aspect>1.12
    this.skyline(course)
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

  preview(desk){
    const {cam}=this,t=this.t,c=desk.course
    if(c.custom){
      const gate=c.gates[desk.gate],from=desk.gate?c.gates[desk.gate-1].p:c.start
      const d=from.distanceTo(gate.p)
      cam.position.lerpVectors(gate.p,from,Math.min(1,(gate.r*4.8+Math.sin(t*.5)*.9)/Math.max(d,1)))
      if(d<.01)cam.position.z+=20
      cam.fov=clamp(T.MathUtils.radToDeg(2*Math.atan2(gate.r*(cam.aspect<.85?4.5:3.8),Math.max(1,d&&cam.position.distanceTo(gate.p)))),68,108)
      cam.lookAt(gate.p)
    }else if(desk.place){
      const point=desk.place
      cam.position.fromArray(point.point);if(point.id==='show'&&cam.aspect<1)cam.position.z=-760
      cam.position.y+=.62*Math.sin(t*.84)
      cam.fov=cam.aspect>1?69:82
      cam.rotation.set(.071+.022*Math.sin(t*.33),point.yaw+.11*Math.sin(t*.23),0,'YXZ')
      if(point.id==='metro'){cam.fov=cam.aspect>1?58:74;cam.rotation.set(.008,.226+.051*Math.sin(t*.5),0,'YXZ')}
      if(point.id==='kites'){
         if(cam.aspect<1)cam.position.set(-483,218,-1155)
         cam.rotation.set(.071,.096,0,'YXZ')
      }
      if(point.id==='return')cam.rotateX(-.246)
      if(point.id==='watch'||point.id==='lamp'||point.id==='station'){
        const [x,y,z]=point.point
        cam.position.y=y-1
        if(point.id==='watch'){cam.lookAt(52.8,4.2,5.88);cam.fov=51}
        if(point.id==='lamp'){cam.lookAt(x+1.18,3.94,z+5.68);cam.fov=53}
        if(point.id==='station'){cam.lookAt(x-.6,16.88,z-4.34);cam.fov=55}
      }
      if(point.id==='pier')cam.lookAt(46.2,4.15,-4.6)
    }else if(desk.gate===0&&!desk.inspect){
      this.skyline(c)
      return
    }else{
      const n=desk.gate,from=n?c.gates[n-1].p:c.start,to=c.gates[n].p
      cam.position.lerpVectors(from,to,.25+.16*Math.sin(t*.34))
      cam.position.y+=1.1+.6*Math.cos(t*.74)
      cam.fov=cam.aspect>1?68:82
      cam.lookAt(to)
    }
    cam.near=.14;cam.updateProjectionMatrix()
  }
  // Traverse a camera arm so the airframe stays in front of walls during
  // close passes. The last valid point is refined before placing the lens.
  place(p,arm){
    const cam=this.cam,length=arm.length()
    const steps=Math.max(6,Math.ceil(length/.44))
    for(let i=1;i<=steps;i++){
      c.copy(arm).multiplyScalar(i/steps).add(p)
      if(this.grid.clear(c,.16))continue
      let lo=(i-1)/steps,hi=i/steps
      for(let j=0;j<4;j++){
        const u=(lo+hi)*.5
        if(this.grid.clear(c.copy(arm).multiplyScalar(u).add(p),.16))lo=u
        else hi=u
      }
      arm.multiplyScalar(lo);break
    }
    cam.position.copy(arm).add(p)
    cam.position.y=Math.max(cam.position.y,.2)
    if(cam.position.distanceToSquared(p)<.55)this.ship.root.visible=false
  }
  playback(flight,replay,p,rot){
    const m=this.movie,rows=flight.trail
    const row=playback(rows,replay.t,p,rot)
    if(!row)return
    const speed=row[8]*.1,track=flight.course
    playback(rows,replay.t+.08,path,q0)
    playback(rows,replay.t-.08,previous,q0)
    m.v.subVectors(path,previous)
    if(m.v.lengthSq()>19*19||m.v.lengthSq()<.0001)m.v.set(0,0,-1).applyQuaternion(rot)
    m.v.setLength(speed)
    const index=row[12]||0,checkpoint=row[14]>=0?track.choices[row[14]]?.[row[13]]:null
    const yaw=flight.stable?ea.setFromQuaternion(rot,'YXZ').y:Math.abs(m.v.x)+Math.abs(m.v.z)>.2?Math.atan2(-m.v.x,-m.v.z):ea.setFromQuaternion(rot,'YXZ').y
    Object.assign(m,{course:track,checkpoint,altitude:p.y-this.grid.ground(p),speed,throttle:clamp(.26+speed*.011,.26,1),
      boost:!!row[11],p,tilt:row[16]??-speed*.005,yaw,index,score:scoreAt(replay.rec,replay.t,row),combo:row[10]})
  }
  ghost(dt,flight,record,enabled){
    const {shadow}=this,mesh=shadow.root
    this.ghostSample=null;mesh.visible=false;this.wake.forEach(l=>l.visible=false)
    if(!enabled||!record?.trail?.length||flight.unlimited||flight.time>70)return
    const sample=playback(record.trail,flight.time-(record.live ? .112 : 0),mesh.position,mesh.quaternion)
    this.ghostSample=sample;this.ghostScore=record.live?record.score:scoreAt(record,flight.time,sample)
    const color=record.rival?.accent||0x41dcff
    if(this.ghostColor!==color){
      this.ghostColor=color;shadow.tint(color)
      for(const trail of this.wake)trail.material.color.setHex(color)
    }
    const distance=mesh.position.distanceTo(flight.p)
    const fade=T.MathUtils.smoothstep(distance,4,12)*(1-T.MathUtils.smoothstep(distance,205,270))
    mesh.visible=fade>.01
    if(!mesh.visible)return
    shadow.update(this.t,fade)
    mesh.scale.setScalar(clamp(distance*.043,1,2.5))
    this.wake.forEach((line,j)=>{
      const attr=line.geometry.attributes.position
      line.visible=true;line.material.opacity=.86*fade
      let n=0
      for(;n<18;n++){
        const frame=record.trail[(record.live?record.trail.length-1:Math.floor(flight.time*20))-n]
        if(!frame)break
        a.fromArray(frame,1)
        if(a.distanceToSquared(mesh.position)>(n+1)*(n+1)*18)break
        b.set(j?.38:-.38,0,.25).applyQuaternion(q.fromArray(frame,4)).add(a)
        attr.setXYZ(n,b.x,b.y,b.z)
      }
      line.geometry.setDrawRange(0,n);attr.needsUpdate=true
    })
  }
  lens(state,flight,opts,playing,rewind,view,dt){
    const {cam,ship}=this,root=ship.root,p=root.position,rot=root.quaternion
    const {photo,replay}=opts
    cam.near=.105
    if(view){
      cam.fov=photo.fov
      a.setFromSphericalCoords(photo.distance,photo.polar,photo.angle)
      root.visible=!photo.hideDrone
      this.place(p,a)
      cam.lookAt(p);cam.rotateZ(photo.roll||0)
      cam.updateProjectionMatrix()
      return
    }
    const angles=ea.setFromQuaternion(rot,'YXZ'),bank=angles.z
    let shot=rewind?replay.camera||'director':opts.third?'chase':'fpv'
    if(shot==='director'){
      const t=replay.t-replay.from
      shot=replay.to-replay.from<=8?(t<3.65?'orbit':'chase'):['orbit','chase','fpv','chase','side'][Math.floor(t/5)%5]
    }
    root.visible=shot!=='fpv'
    const reduced=opts.gentle
    const wide=flight.stable?this.after*3:Math.min(state.speed*.11,6)+this.after*9
    cam.fov=clamp(72+(cam.aspect<1.1?10:0)+(reduced?0:wide)+(opts.fov-75),45,115)
    if(shot==='fpv'){
      cam.position.copy(p);cam.quaternion.copy(rot)
      if(flight.stable)cam.rotation.set(rewind?state.tilt:flight.gimbal,rewind?state.yaw:flight.yaw,0,'YXZ')
      else if(!flight.acro)cam.rotateX(-state.tilt*.86)
      else cam.rotateX(T.MathUtils.degToRad(flight.camTilt??10))
    }else{
      // Keep the chase pilot upright, including during a full pitch flip.
      let yaw=state.yaw
      if(flight.acro&&state.speed>8&&state.v.x*state.v.x+state.v.z*state.v.z>21)yaw=Math.atan2(-state.v.x,-state.v.z)
      const moving=playing||rewind
      if(moving&&this.cameraMode===shot&&dt>0&&!rewind)this.head+=Math.atan2(Math.sin(yaw-this.head),Math.cos(yaw-this.head))*(1-Math.exp(-dt*17))
      else this.head=yaw
      this.cameraMode=shot
      const chase=q.setFromEuler(ea.set(0,this.head,0,'YXZ'))
      if(shot==='orbit'){
        const turn=(replay.t-replay.from)*.88
        a.set(Math.sin(turn)*3.55,1.17+Math.cos(turn)*.51,2.25+1.31*Math.cos(turn))
        cam.fov=52
      }else if(shot==='side'){
        a.set(4.45,.96,1.5);cam.fov=45
      }else a.set(0,1.18,2.31+this.after*.32)
      a.applyQuaternion(chase)
      this.place(p,a)
      const near=shot!=='chase'
      cam.lookAt(b.set(0,near?.15:.62,near?-.68:-3.65).applyQuaternion(chase).add(p))
      if(!reduced&&!flight.stable)cam.rotateZ((rewind||flight.acro?Math.sin(bank):flight.bank)*.13)
    }
    if(flight.hit>0&&playing&&!reduced){
      cam.rotateZ(flight.hit*.04*Math.sin(this.t*98))
      cam.rotateX(flight.hit*.045*Math.cos(this.t*75))
    }
    cam.updateProjectionMatrix()
  }
  frame(dt,flight,opts){
    const {cine,cam,ship}=this
    const {mode,weather,photo,replay,desk}=opts
    const bay=mode==='hangar'?opts.hangar:null,onMenu=mode==='menu'||!!bay||!!opts.award,playing=mode==='play',view=mode==='photo'
    const rewind=mode==='replay'||view&&opts.replayPhoto
    const atlas=mode==='atlas'
    const editing=mode==='workshop',browsing=atlas||editing||mode==='courses'||mode==='travel'
    if(view||mode==='pause'||rewind&&replay.paused)dt=0
    const roaming=rewind&&replay.rec?.roam
    if(!opts.second&&!roaming)this.t+=dt
    const t=roaming?replay.rec.worldAt+replay.t:this.t,root=ship.root,state=rewind?this.movie:flight
    this.ghost(dt,flight,opts.record,opts.ghost&&playing)
    for(let i=0;i<this.pack.length;i++){
      const member=this.pack[i],obj=member.root
      const lap=opts.pack?.[i]
      obj.visible=false
      if(!playing||!opts.ghost||!lap)continue
      playback(lap.trail,flight.time,obj.position,obj.quaternion)
      const distance=obj.position.distanceTo(flight.p)
      if(distance<6||distance>188)continue
      const fade=T.MathUtils.smoothstep(distance,6,17)*(1-T.MathUtils.smoothstep(distance,132,188))
      obj.visible=true;obj.scale.setScalar(clamp(distance*.04,1,2.45))
      member.tint(lap.rival.accent)
      member.update(t,.84*fade)
    }
    if(cam.view?.enabled)cam.clearViewOffset()
    if(this.podium&&!opts.award)this.podium.hide()
    if(opts.award){
      root.visible=false
      this.skyline(courses[0],t*.65)
      this.podium??=podium(this.hero)
      this.podium.draw(t-this.ceremonyAt,opts.award,cam.aspect,opts.gentle)
    }else if(onMenu)this.home(bay,opts.course)
    else if(atlas){
      root.visible=false
      const {route,spot}=opts.atlas
      const [from,at,lens]=spot?[spot[1],spot[2],cam.aspect>1?63:77]:route.camera
      cam.position.fromArray(from)
      cam.position.x+=Math.sin(t*.18)*1.14;cam.position.y+=.67*Math.cos(t*.21)
      cam.near=.13;cam.fov=lens+(cam.aspect<1?16:0)
      cam.lookAt(...at)
      const width=cam.aspect*1000
      cam.setViewOffset(width,1000,cam.aspect>1.12?-width*.155:0,cam.aspect>1.12?0:173,width,1000)
      cam.updateProjectionMatrix()
    }
    else if(browsing){
      root.visible=false
      this.preview(desk)
      const width=1000*cam.aspect,compact=cam.aspect<=1.1
      if(editing)cam.setViewOffset(width,1000,cam.aspect<1.12?0:-width*.224,cam.aspect<1.12?84:innerHeight<621?175:142,width,1000)
      else cam.setViewOffset(width,1000,compact?0:-width*.147,compact?189:61,width,1000)
    }else{
      if(root.parent!==cine.scene)cine.scene.add(root)
      root.position.copy(flight.p);root.quaternion.copy(flight.q)
      if(rewind)this.playback(flight,replay,root.position,root.quaternion)
      this.after+=((state.boost?1:0)-this.after)*(1-Math.exp(-dt*5))
      this.lens(state,flight,opts,playing,rewind,view,dt)
    }
    this.cabin.intensity=0
    if(!browsing&&!onMenu&&root.visible){
      this.cabin.intensity=view?5.8:4.4
      this.cabin.position.subVectors(cam.position,root.position).normalize().multiplyScalar(1.26).add(root.position)
      this.cabin.position.y+=1.24
    }
    const {boost,speed,throttle}=state
    const sights=flight.free&&['play','pause','photo','replay'].includes(mode)||mode==='travel'
    const sky=sights&&!browsing?flight.sky:null
    if(sky)cine.mixWeather(sky)
    if(this.campus){
      const k=this.campus
      // Use the same railway timetable in a race, when spectating and in
      // a recording. Frame a train at the railway viewpoints on arrival.
      const atStation=atlas?opts.atlas.point===4:flight.free&&flight.station
      const railTime=atlas?(atStation?(t-opts.atlas.pickedAt)*.24:t):rewind?replay.t:flight.time
      k.rig.prepare(cine)
      k.update(t,cam,sky,weather,cine.campusDensity(t))
      this.railSound.volume=0;this.railSound.run=0;this.railSound.pan=0;this.railSound.steam=false
      k.commute?.(railTime)
      if(k.train){
        k.timetable(railTime,cam,atStation)
        const dx=k.train.position.x-cam.position.x,dz=k.train.position.z-46-cam.position.z
        const along=dz-clamp(dz,-62,62)
        const dist=Math.hypot(dx,k.train.position.y-cam.position.y,along)
        this.railSound.volume=clamp(1-dist/72,0,1)**2;this.railSound.run=.81
        this.railSound.pan=clamp((dx*Math.cos(cam.rotation.y)-along*Math.sin(cam.rotation.y))/Math.max(10,dist),-.9,.9)
        this.railSound.steam=k.id==='tangshan'
      }
    }else{
    this.city.update(t,dt,cam,weather,sky);this.river.update(t,dt,cam,weather,sky)
    const trainTime=browsing&&desk.place?.id==='metro'?t-(desk.sceneAt||0)-8:
      onMenu||browsing?t:rewind&&!roaming?replay.t:metroTime(flight)
    this.metro.update(trainTime,dt,cam,weather,sky,cine.grade)
    this.railSound.steam=false
    soundOfRail(cam.position,cam.rotation.y,trainTime,this.railSound)
    this.teahouse.update(t,dt,cam,weather,sky)
    this.horizon.update(t,dt,cam,weather,cine.grade,sky)
    this.lantern.update(t,dt,cam,weather,sky);this.tunnel.update(t,cam,boost)
    this.show.update(t,dt,cam,weather,sights,sky)
    this.kites.update(sights&&!browsing?kiteTime(flight):t,dt,cam,weather,sky,cine.grade)
    }
    this.pedestrians.update(this.campus&&!atlas?(rewind?replay.t:flight.time):t,dt,cam,weather,sky,cine.grade)
    const stream=bay?bay.stream:rewind?replay.rec?.stream:opts.stream
    ship.accent(streamFor(stream))
    this.streams.update(stream,t,rewind?replay.t:flight.time,root,cam,flight.trail,speed,boost,!onMenu&&!browsing&&(!view||!photo.hideDrone))
    if(opts.second&&!this.secondSpray)this.secondSpray=createSpray(cine.scene,cine.water)
    const waterFX=opts.second?this.secondSpray:this.spray
    const inactive=opts.second?this.spray:this.secondSpray
    if(inactive)inactive.update(0,0,cam,null,false)
    waterFX.update(rewind?replay.t:flight.time,dt,cam,state,!this.campus&&!onMenu&&!browsing&&(!view||!photo.hideDrone),cine.grade,weather,sky)
    if(!browsing)ship.update(t,dt,onMenu?(bay?.boost?1:.085):throttle,onMenu?!!bay?.boost:boost)
    const aim=atlas?flight:browsing?desk:state
    const hoops=atlas?false:browsing?!!desk.inspect:!onMenu&&!view&&!flight.free&&!flight.orientationOnly&&mode!=='result'
    this.fx.update(t,opts.second?0:dt,cam,aim,hoops,weather,playing&&(opts.routeLine||flight.tutorial),sky)
    this.festival.update(t,flight,!this.campus&&(playing||view)&&weather!=='rain'&&weather!=='mist'&&!(sights&&cam.position.z<-660&&cam.position.y>105))
    const softened=opts.gentle
    cine.draw(t,{campusView:this.campus,cover:this.campus?state.tunnel:0,campus:!!this.campus,lakeInView:this.campus?.waterInFrame(cam),reflect:cine.water.visible,hangar:!!bay||!!opts.award,tint:opts.award?0xffad35:ship.skin.index?ship.skin.glow:0x249bff,hero:onMenu?this.hero:null,impact:playing?flight.hit*(softened?.28:1):0,
      flash:playing&&!softened?flight.flash:0,boost:playing&&!softened?this.after:0,
      motion:opts.motion&&playing&&!softened?Math.max(0,(speed-36)*.007)+this.after*.62:0,exposure:view?photo.exposure:1,glow:onMenu?.59:.49,
      gentle:softened,photo:view?photo:null,weather,flying:playing||mode==='count'||(rewind&&!view),speed,focal:cam.position.distanceTo(root.position)})
  }
}
