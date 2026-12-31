import {LakeVisibility} from './campusReflection.js'
import {finishCampusInstances} from './campusBatches.js'
import {streetLamp,roadDetails} from './campusStreet.js'
import {hall as campusHall} from './campusBlocks.js'
import {leaves,canopyGeometry} from './campusTrees.js'
import * as T from 'three'
import {lightRig} from './campusLight.js'
import {campusSurfaces} from './campusSurface.js'
const pi=Math.PI, tau=pi*2, up=new T.Vector3(0,1,0)
const xz=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-pi/2)
const temp=new T.Object3D(),color=new T.Color(),d=new T.Vector3()
export const ink=0x223047,stone=0xd9bd98,paper=0xffe5c0,light=0xffbf60,blue=0x6fe9ff,brick=0x974f38,green=0x265c42
export function rng(seed=9121){
 return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
}
function surface(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 draw(canvas.getContext('2d'),w,h)
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
function spots(){
 return surface(128,128,c=>{
   const g=c.createRadialGradient(64,64,0,64,64,64)
   for(const [r,a] of [[0,1],[.24,.59],[.57,.23],[.81,.067],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')')
   c.fillStyle=g;c.fillRect(0,0,128,128)
 })
}
export class Kit{
 constructor(scene,grid,id,seed=129){
   this.group=new T.Group();this.group.name='校园 / '+id
   this.rng=rng(seed);this.grid=grid;this.scene=scene;this.id=id
   this.batches=new Map();this.dynamic=[];this.glows=[]
   const spot=spots()
   this.rig=lightRig(this)
   const surfaces=campusSurfaces(this,this.rig)
   const light=new T.MeshBasicMaterial()
   this.windows=surfaces.glass
   const pool=new T.MeshBasicMaterial({map:spot,blending:T.AdditiveBlending,transparent:true,depthWrite:false})
   const shadow=new T.MeshBasicMaterial({map:spot,transparent:true,opacity:.39,depthWrite:false})
   this.geos={pin:new T.CylinderGeometry(.5,.5,1,5,1,true),peg:new T.CylinderGeometry(.5,.5,1,7),branch:new T.CylinderGeometry(.21,.55,1,5,1,true),bough:new T.CylinderGeometry(.35,.55,1,8),box:new T.BoxGeometry(),pole:new T.CylinderGeometry(.5,.5,1,10),disc:new T.CylinderGeometry(.5,.5,1,48),
     tire:new T.TorusGeometry(.32,.029,4,16),leaf:new T.IcosahedronGeometry(.55,0),pine:new T.ConeGeometry(.5,1,8),plane:new T.PlaneGeometry(),tuft:canopyGeometry()}
   this.materials={...surfaces,crown:leaves(this.rig,'crown'),fir:leaves(this.rig,'fir'),weeping:leaves(this.rig,'weeping'),grass:leaves(this.rig,'grass'),light,pool,shadow}
   this.spot=spot
   this.solids=[];this.streets=[]
   this.bodies=0
 }
 stamp(form,mat,x,y,z,w,h,d,c,rotation=0,power=1){
   if(form==='plane'&&mat==='crown'){form='tuft';d=Math.min(w,h)}
   const key=form+'-'+mat
   if(!this.batches.has(key))this.batches.set(key,{g:this.geos[form],m:this.materials[mat],transforms:[],colors:[]})
   const b=this.batches.get(key)
   temp.position.set(x,y,z);temp.scale.set(w,h,d)
   if(typeof rotation==='number')temp.rotation.set(0,rotation,0,'XYZ')
   else if(rotation.isQuaternion)temp.quaternion.copy(rotation)
   else if(Array.isArray(rotation))temp.rotation.set(rotation[0],rotation[1],rotation[2],rotation[3]||'XYZ')
   else throw new TypeError('Invalid orientation for '+key+' at '+[x,y,z].join(','))
   temp.updateMatrix()
   b.transforms.push(...temp.matrix.elements)
   color.set(c).multiplyScalar(power)
   b.colors.push(color.r,color.g,color.b)
 }
 box(x,y,z,w,h,d,c,rot=0,lit=0){
   this.stamp('box',lit?'light':'solid',x,y,z,w,h,d,c,rot,lit||1)
 }
 body(x,y,z,w,h,d,kind='building'){
   this.grid.box(x,y,z,w,h,d,kind);this.bodies++
   this.solids.push([x,y,z,w,h,d,kind])
 }
 block(x,y,z,w,h,d,c,kind='building'){
   this.box(x,y,z,w,h,d,c)
   this.body(x,y,z,w,h,d,kind)
 }
 post(x,y,z,r,h,c,lit=0,angle=0){
   this.stamp(r<.081&&h>r*2?'pin':r<.215?'peg':'pole',lit?'light':'solid',x,y,z,2*r,h,2*r,c,angle,lit||1)
 }
 disc(x,y,z,w,h,d,c,lit=0,rotation=0){
   this.stamp('disc',lit?'light':'solid',x,y,z,w,h,d,c,rotation,lit||1)
 }
 branch(a,b,r){
   d.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
   const l=d.length()
   if(l<.001)return
   this.stamp('branch','wood',(b[0]+a[0])/2,(b[1]+a[1])/2,(b[2]+a[2])/2,2*r,l,2*r,0x563d32,temp.quaternion.setFromUnitVectors(up,d.normalize()))
 }
 rod(a,b,r,c,lit=0){
   d.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
   const l=d.length()
   if(l<.001)return
   this.post((b[0]+a[0])/2,(b[1]+a[1])/2,(b[2]+a[2])/2,r,l,c,lit,temp.quaternion.setFromUnitVectors(up,d.normalize()))
 }
 // Thin strips create continuous lines on paths, eaves and bridges.
 path(a,b,w,h,c,lit=0){
   const dx=b[0]-a[0],dz=b[2]-a[2]
   this.box(a[0]+dx*.5,(a[1]+b[1])*.5,a[2]+dz*.5,w,h,Math.hypot(dx,dz)+.04,c,Math.atan2(dx,dz),lit)
 }
 pool(x,z,w,d,c=light,level=.94,y=.14){
   if(y<4)this.spots.push([x,z,w,d,c,Math.min(level*1.19,1.7)])
   this.stamp('plane','pool',x,y,z,w,d,1,c,xz,level*(y<4?.14:.42))
 }
 ao(x,z,w,d,y=.1){
   if(y<3)this.spots.push([x,z,w,d,null,.87])
   this.stamp('plane','shadow',x,y,z,w,d,1,0x01040b,xz,.61)
 }
 sign(text,x,y,z,w,h,options={}){
   const {ink='#fff2ca',base='#142337',angle=0,glow=1.25,vertical=false,border=true,font='Songti SC, SimSun, serif'}=options
   const canvas=surface(vertical?Math.max(96,Math.round(768*w/h)):1024,vertical?768:Math.max(96,Math.round(1024*h/w)),(ctx,W,H)=>{
     ctx.fillStyle=base;ctx.fillRect(0,0,W,H)
     ctx.fillStyle=ctx.strokeStyle=ink;ctx.lineWidth=3
     if(border)ctx.strokeRect(7,7,W-14,H-14)
     const chars=Array.from(text),gap=(vertical?H:W)*.88/chars.length
     ctx.font='bold '+Math.floor(Math.min(gap*.95,(vertical?W:H)*.77))+'px '+font
     ctx.textAlign='center';ctx.textBaseline='middle'
     chars.forEach((c,i)=>ctx.fillText(c,vertical?W*.5:W*.06+gap*(i+.5),vertical?H*.06+gap*(i+.5):H*.53))
   })
   const m=new T.MeshBasicMaterial({map:canvas,color:new T.Color().setScalar(glow)})
   const mesh=new T.Mesh(new T.PlaneGeometry(w,h),m)
   mesh.userData.campusSign=true
   mesh.position.set(x,y,z);mesh.rotation.y=angle;this.group.add(mesh)
   return mesh
 }
 lamp(x,z,h=6,c=light,vintage=false){
   streetLamp(this,x,z,h,c,vintage)
 }
 tree(x,z,h=8,style='leaf',y=0){
   const random=this.rng,pine=style==='pine',willow=style==='willow'
   const r=h*(pine?.23:willow?.39:.355)
   this.ao(x,z,r*3.39,r*3.5,.12+y)
   const spin=x*.416+z*1.27
   this.stamp('bough','wood',x,y+h*.271,z,h*.045,h*.592,h*.045,0x644738,spin)
   if(pine){
     const offset=random(),alt=random(),width=random()
     for(let n=0;n<4;n++){
       const tilt=n%2?.116:-.089
       this.stamp('plane','fir',x,y+h*.532,z,r*(2.45+width*.42),h*(.97+alt*.08),1,
         n%2?0x387048:0x649045,[tilt,offset*4.8+pi*n/4,.027,'YXZ'],1.)
     }
     // Horizontal fans prevent edge-on fir trees in a nadir photograph.
     for(let n=0;n<4;n++)this.stamp('plane','crown',x,y+h*(.34+n*.168),z,r*(2.12-.49*n),r*(2.19-.45*n),1,
       n%2?0x33684a:0x48744a,[-1.24+.31*(n%2),offset*4.3+n*2.39,.37,'YXZ'],1.025)
   }else{
     const shades=style==='pink'?[0xb65368,0xd9798d,0xe99793,0xf8b7b1,0xffb2b8]:
       style==='gold'?[0x9e471b,0xd2791c,0xeaa637,0xf2be39,0xf8bf3f]:
       willow?[0x4e782c,0x7d9a36,0x72a04d,0x86ab31,0x99b451]:
       [0x1f4a36,0x386741,0x4e8146,0x699344,0x82a441]
     for(let j=0;j<5;j++){
       const a=j*1.57+random()*.62,t=j===4?0:.625
       const xx=x+r*t*Math.cos(a),zz=z+r*t*Math.sin(a)
       const yy=y+h*(j===4?.886:.607+random()*.15)
       const end=[xx,yy,zz]
       const bend=[x+(xx-x)*.68,y+h*(.396+.041*j),z+(zz-z)*.68]
       if(j<4){
         this.branch([x,y+h*(.237+.042*j),z],bend,h*.014)
         this.branch(bend,end,h*.0088)
       }
       const twist=random()*6,value=.84+random()*.27
       this.stamp('plane','crown',xx,yy,zz,r*1.77,r*1.75,1,shades[j],[-pi*.45,twist,0,'YXZ'],value*.92)
       for(let n=0;n<3;n++){
         const ry=twist+pi*n/3
         this.stamp('plane','crown',xx,yy,zz,r*1.96,r*(willow?1.11:1.74),1,shades[j],
          [n===1?.66:-.31,ry,.18*n,'YXZ'],value*1.34)
       }
     }
     if(willow)for(let j=0;j<15;j++){
       const a=pi*2*j/15+spin
       const len=(.4+.17*Math.sin(spin+j*36))*h
       this.stamp('plane','weeping',x+Math.sin(a)*r*.95,y+h*.689-len/2,z+Math.cos(a)*r*.95,r*.98,len,1,
         shades[1+j%3],[.144,a,0,'YXZ'],1.43)
     }
   }
   this.body(x,y+h*.31,z,h*.062,h*.6,h*.062,'tree')
 }
 hedge(x,z,w,d,flowers=false,y=0){
   const horizontal=w>d
   const count=Math.ceil((w+d)*.9)
   this.ao(x,z,w*1.38,d*1.75,y+.12)
   this.box(x,y+.194,z,w,.39,d,0x574b40)
   this.stamp('box','lawn',x,y+.581,z,Math.max(.18,w-.24),.498,Math.max(.18,d-.24),0x405731)
   const line=horizontal?w:d
   const depth=horizontal?d:w
   for(const s of [-1,1]){
     this.box(x+(horizontal?0:s*depth*.49),y+.205,z+(horizontal?s*depth*.49:0),horizontal?w:.12,.41,horizontal?.12:d,0xa69980)
   }
   for(let i=0;i<count;i++){
     const r0=this.rng(),r1=this.rng(),spin=this.rng()*pi
     const u=line*((i+.45+r0*.21)/count-.5),v=(r1-.5)*depth*.29
     const xx=x+(horizontal?u:v),zz=z+(horizontal?v:u),ang=horizontal?0:pi*.5
     const size=Math.min(3.1,depth*1.49)
     for(let n=0;n<2;n++){
       const L=Math.min(size*.34,depth*.32)*(n?1:-1)
       const X=xx+(horizontal?0:L),Z=zz+(horizontal?L:0)
       this.stamp('plane','crown',X,y+.713+r1*.172,Z,1.81,1.163,1,n?0x4d752d:0x3c752f,[-.23,ang+spin*.157,0,'YXZ'],1.29)
       if(flowers){
         for(let t=0;t<3;t++){
           const side=(t-1)*.33,fl=t===2?0xe7c547:i%8<5?0xe4372c:0xff924a
           const fx=X+(horizontal?side:0),fz=Z+(horizontal?0:side)
           this.stamp('plane','crown',fx,y+1.17+r1*.13,fz,.54,.44,1,fl,[-.46,ang+spin*.49,0,'YXZ'],1.72)
         }
       }
     }
     this.stamp('plane','crown',xx,y+.982,zz,2.32,size,1,i%2?0x508234:0x6b8e36,[-1.47,ang+.139*spin,.07,'YXZ'],1.17)
   }
 }
 road(x,z,w,d,style='asphalt'){
   const path=style==='path',across=w>d
   this.stamp('box',path?'pave':'asphalt',x,(path?.005:.026)+(across?0:.009),z,w,.055,d,path?0xa39b91:0x4e5862)
   this.streets.push({x,z,w,d,path})
 }
 lights(x,z,w,d,step=18,h=5,c=light,vintage=false){
   const across=w>d
   for(const side of [-1,1])for(let i=6;i<Math.max(w,d);i+=step){
     this.lamp(x+(across?i-w/2:side*w*.5),z+(across?side*d*.5:i-d/2),h,c,vintage)
   }
 }
 // A building has a structural core, glazed bays, floor plates, parapets
 // and a service roof. Windows are drawn in the same pass as the brick.
 hall(x,z,w,d,floors,c=stone,style='school',y=0){
   return campusHall(this,x,z,w,d,floors,c,style,y)
 }
 // Build the two illuminated lake basins with the same planar reflection
 // pass as the Jinjiang scene. The collision plane stays at water level.
 lake(x,z,rx,rz,angle=0,phase=0){
   const c=Math.cos(angle),s=Math.sin(angle),n=112
   let prev
   for(let i=0;i<=n;i++){
     const u=i/n*tau,j=1+.031*Math.sin(5*u+phase)+.036*Math.cos(3*u-phase),dx=Math.sin(u)*rx*j,dz=Math.cos(u)*rz*j
     const p=[x+c*dx-s*dz,.24,z+s*dx+c*dz]
     if(prev){
       this.path(prev,p,1.65,.48,0x928372)
       this.path([prev[0],.484,prev[2]],[p[0],.484,p[2]],1.13,.102,0xbca78c)
       this.lakeVertices.push(x,0,z,prev[0],0,prev[2],p[0],0,p[2])
     }
     if(!(i%11))this.pool(p[0],p[2],8,8,light,.19)
     prev=p
   }
 }
 lakeVertices=[]
 floor(){
   this.stamp('plane','lawn',0,-.162,-520,3400,3600,1,this.id==='tangshan'?0x908145:0x4a7240,xz)
   // Maintain the place of the original grass paint in the layout random stream.
   for(let n=0;n<75000;n++)this.rng()
 }
 finish(){
   this.roadPlan=this.streets.slice()
   roadDetails(this)
   this.rig.finish()
   this.tiles=finishCampusInstances(this)
   const glowGeo=new T.BufferGeometry()
   glowGeo.setAttribute('position',new T.Float32BufferAttribute(this.glows,3))
   const glow=new T.Points(glowGeo,new T.PointsMaterial({color:0xffb95c,size:5.7,opacity:.72,map:this.spot,depthWrite:false,blending:T.AdditiveBlending,transparent:true}))
   this.group.add(glow)
   const water=this.lakeVertices.length?new T.BufferGeometry():null
   if(water){
     water.setAttribute('position',new T.Float32BufferAttribute(this.lakeVertices,3));water.computeBoundingSphere()
   }
   this.scene.add(this.group)
   this.water=water
   if(water){this.probe=new LakeVisibility();water.computeBoundingBox();this.frustum=new T.Frustum();this.view=new T.Matrix4()}
   return this
 }
 waterInFrame(cam){
   if(!this.water)return false
   cam.updateMatrixWorld()
   this.view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
   return this.frustum.setFromProjectionMatrix(this.view).intersectsBox(this.water.boundingBox)
 }
 update(t,cam,sky,weather,density){
   this.tiles.update(cam)
   this.rig.update(t,weather,sky)
   if(density!==undefined)this.rig.u.air.value=density
   for(const fn of this.dynamic)fn(t,cam)
 }
 dispose(){
   this.group.removeFromParent()
   this.probe?.dispose()
   this.rig.dispose()
   const items=new Set(Object.values(this.geos))
   for(const m of Object.values(this.materials))items.add(m)
   this.group.traverse(obj=>{
     if(obj.isInstancedMesh)obj.dispose()
     if(obj.geometry)items.add(obj.geometry)
     if(obj.material)items.add(obj.material)
   })
   for(const item of items){item.map?.dispose();item.dispose()}
   this.water?.dispose()
 }
}
