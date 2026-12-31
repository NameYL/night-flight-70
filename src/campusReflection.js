import * as T from 'three'

// A projected lake can be completely hidden by the library. Ask the GPU
// about the normal opaque water draw, after static surfaces wrote depth.
// Never wait on a result or read pixels back during gameplay.
export class LakeVisibility{
 constructor(){
   this.last=new T.Vector3()
   this.turn=new T.Quaternion()
   this.projection=new T.Matrix4()
   this.pending=[]
   this.free=[]
   this.onRestore=()=>{
     this.pending.length=this.free.length=0
     this.active=null;this.hidden=0;this.age=10;this.serial=0
   }
   this.onRestore()
 }
 bind(r,water){
   const gl=this.gl=r.getContext()
   this.water=water
   this.order=water.renderOrder
   this.before=water.onBeforeRender;this.after=water.onAfterRender
   const type=this.type=gl.ANY_SAMPLES_PASSED
   this.capable=!!type&&typeof gl.createQuery==='function'
   if(!this.capable)return
   gl.canvas.addEventListener('webglcontextrestored',this.onRestore)
   water.onBeforeRender=()=>{
     if(!this.enabled||this.pending.length>=4||gl.isContextLost())return
     this.active=this.free.pop()||gl.createQuery()
     if(this.active)gl.beginQuery(type,this.active)
   }
   water.onAfterRender=()=>{
     if(!this.active)return
     gl.endQuery(type)
     this.pending.push({query:this.active,serial:this.serial})
     this.active=null
   }
 }
 dispose(){
   const gl=this.gl
   if(!gl||!this.capable)return
   gl.canvas.removeEventListener('webglcontextrestored',this.onRestore)
   this.water.onBeforeRender=this.before
   this.water.onAfterRender=this.after
   this.water.renderOrder=this.order
   if(!gl.isContextLost()){
     for(const item of this.pending)gl.deleteQuery(item.query)
     for(const query of this.free)gl.deleteQuery(query)
   }
   this.onRestore()
 }
 refresh(cine,inFrame,flying,photo){
   if(!this.gl)this.bind(cine.r,cine.water)
   const {water,gl}=this
   const cam=cine.cam
   const valid=this.capable&&inFrame&&flying&&!photo&&!cine.split&&cine.grade==='auto'&&
      water.geometry.boundingBox.distanceToPoint(cam.position)>28&&!gl.isContextLost()
   this.enabled=!!valid
   water.renderOrder=valid?6:this.order
   if(!valid){
     this.hidden=0;this.age=10;this.serial++
     return true
   }
   while(this.pending.length){
     const {query,serial}=this.pending[0]
     if(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))break
     const visible=gl.getQueryParameter(query,gl.QUERY_RESULT)
     this.pending.shift();this.free.push(query)
     if(serial===this.serial)this.hidden=visible?0:this.hidden+1
   }
   // Only reuse a world-projected reflection after three consecutive misses.
   // Update on cuts, lens and buffer changes, rapid rolls and approaching
   // the shore. Cap reuse at four frames with no visible water.
   const jump=this.last.distanceToSquared(cam.position)>2.89||
     Math.abs(this.turn.dot(cam.quaternion))<.99991||
     !this.projection.equals(cam.projectionMatrix)||
     this.w!==cine.mirror.width||this.h!==cine.mirror.height
   if(jump){
     this.hidden=0
     this.serial++
   }
   if(this.hidden>=3&&!jump&&this.age<4){
     this.age++
     return false
   }
   this.w=cine.mirror.width;this.h=cine.mirror.height
   this.last.copy(cam.position);this.turn.copy(cam.quaternion)
   this.projection.copy(cam.projectionMatrix)
   this.age=0
   return true
 }
}
