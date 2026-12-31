import * as T from 'three'

// Sort large instance arrays once, while the map is being constructed.
// Each tile keeps a prefix for major objects, then for medium and local
// details. Only the active prefix changes in flight; nothing is re-uploaded.
const near=new Set(['pin','tire','wheel','branch'])
const shafts=new Set(['pole','peg','bough'])
const cutoffs=[0,410,232,126]
const distTo=(position,b)=>{
 const dx=Math.max(0,b.min.x-position.x,position.x-b.max.x)
 const dy=Math.max(0,b.min.y-position.y,position.y-b.max.y)
 const dz=Math.max(0,b.min.z-position.z,position.z-b.max.z)
 return Math.sqrt(dx*dx+dy*dy+dz*dz)
}
function rank(form,mat,size){
 const [a,b,c]=size
 const largest=Math.max(a,b,c),middle=Math.max(Math.min(a,b),Math.min(Math.max(a,b),c))
 if(mat==='light'&&form!=='pole')return 0
 if(near.has(form)){
    if(form==='branch')return largest>3.1?1:2
    if(form==='pin')return largest>3.09?1:largest>=1?2:3
    return 2
 }
 if(shafts.has(form)){
   if(form==='bough')return 0
   if(middle>=1.2||largest>3.06)return 0
   if(middle>.698)return 1
   if(largest>1.16)return 1
   return largest>.434?2:3
 }
 if(form==='box'){
   if(largest>5.9||middle>1.745)return 0
   if(largest>2.71||middle>.516)return 1
   if(largest>1.16||middle>.193)return 2
   return 3
 }
 return 0
}
function sizes(m,i){
 return [0,4,8].map(j=>Math.hypot(m[i+j],m[i+j+1],m[i+j+2]))
}
function create(k,b,n){
   const mesh=new T.InstancedMesh(b.g,b.m,n)
   mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3)
   mesh.userData.staticTile=true
   k.group.add(mesh)
   return mesh
}
export function finishCampusInstances(k){
 const lod=[]
 for(const [key,b] of k.batches){
   const [form,material]=key.split('-'),N=b.colors.length/3
   const use=near.has(form)||shafts.has(form)||form==='box'
   const vegetation=form==='tuft'||form==='plane'&&['fir','crown','weeping','shadow','pool'].includes(material)
   if(N<(use?465:vegetation?2900:200000)){
     const mesh=create(k,b,N)
     mesh.instanceMatrix.array.set(b.transforms);mesh.instanceColor.array.set(b.colors)
     mesh.computeBoundingSphere()
     continue
   }
   const cells=new Map(),m=b.transforms
   const tile=vegetation?359:form==='box'&&N>=4400?164:N>1950?207:316
   for(let j=0;j<N;j++){
      const t=j*16,x=m[t+12],z=m[t+14],region=Math.floor(x/tile+.5)*100+Math.floor(z/tile+.29)
      const index=vegetation?0:rank(form,material,sizes(m,t))
      let r=cells.get(region)
      if(!r)cells.set(region,r=[[],[],[],[]])
      r[index].push(j)
   }
   for(const ranges of cells.values()){
     const count=ranges.reduce((n,a)=>a.length+n,0),mesh=create(k,b,count)
     const matrix=mesh.instanceMatrix.array,color=mesh.instanceColor.array
     const until=[]
     let i=0
     for(const group of ranges){
       for(const id of group){
         for(let c=0;c<16;c++)matrix[16*i+c]=m[16*id+c]
         for(let c=0;c<3;c++)color[3*i+c]=b.colors[3*id+c]
         i++
       }
       until.push(i)
     }
     mesh.computeBoundingSphere()
     if(until[0]<count){
       mesh.computeBoundingBox()
       lod.push({mesh,until})
     }
   }
 }
 k.batches.clear()
 // Large, shallow city tiles have a very loose bounding sphere. Use
 // their boxes for both viewpoints. Include clearance for wind animation.
 const boxes=[],signs=[]
 for(const mesh of k.group.children){
   if(mesh.userData.staticTile){
     if(!mesh.boundingBox)mesh.computeBoundingBox()
     boxes.push({mesh,bounds:mesh.boundingBox.clone().expandByScalar(.28)})
   }else if(mesh.userData.campusSign&&mesh.material.side===T.FrontSide){
     const normal=new T.Vector3(0,0,1).applyQuaternion(mesh.quaternion)
     signs.push({mesh,normal,d:normal.dot(mesh.position)})
   }
 }
 const frustum=new T.Frustum(),matrix=new T.Matrix4()
 return {
    reset(){
       for(const {mesh,until} of lod)mesh.count=until[3]
       for(const {mesh} of boxes)mesh.visible=true
       for(const {mesh} of signs)mesh.visible=true
    },
    cull(camera){
       matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
       frustum.setFromProjectionMatrix(matrix)
       for(const {mesh,bounds} of boxes)mesh.visible=mesh.count>0&&frustum.intersectsBox(bounds)
       for(const {mesh,normal,d} of signs)mesh.visible=normal.dot(camera.position)>=d-.02
    },
    update(camera){
       const scale=Math.max(.35,Math.min(1.23,Math.tan((camera.fov||70)*Math.PI/360)*1.359))
       for(const {mesh,until} of lod){
          const d=distTo(camera.position,mesh.boundingBox)*scale
          const tier=d>cutoffs[1]?0:d>cutoffs[2]?1:d>cutoffs[3]?2:3
          mesh.count=until[tier]
       }
    }
 }
}
