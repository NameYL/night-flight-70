import * as T from 'three'

// Short local exhaust plumes. Always stay behind the aft motors and never cover the FPV lens.
export function ribbons(root){
  const n=22, count=4, pos=new T.BufferAttribute(new Float32Array(count*(n+1)*6),3)
  const colors=new T.BufferAttribute(new Float32Array(pos.array.length),3),indices=[]
  const geo=new T.BufferGeometry()
  for(let j=0;j<count;j++)for(let i=0;i<n;i++){
    const k=2*(j*(n+1)+i)
    indices.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  geo.setIndex(indices);geo.setAttribute('position',pos);geo.setAttribute('color',colors)
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,
    side:T.DoubleSide,forceSinglePass:true,depthWrite:false})
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false;mesh.visible=false;root.add(mesh)
  let active=false,style=0,airframe,custom
  const tint=new T.Color()
  function set(s){
    airframe=s
    if(custom?.mode)s={...s,glow:custom.glow,trim:custom.trim}
    active=s.index!==0||!!custom?.mode;style=s.group
    for(let j=0;j<count;j++)for(let i=0;i<=n;i++){
      const k=2*(j*(n+1)+i)
      tint.setHex(j<2?s.glow:s.trim).multiplyScalar((j<2?3.8:2.2)*(1-i/n)**1.35)
      for(let a=0;a<2;a++)colors.setXYZ(k+a,tint.r,tint.g,tint.b)
    }
    colors.needsUpdate=true
  }
  function update(t,power,boost){
    mesh.visible=active&&(power>.23||boost)
    if(!mesh.visible)return
    const amount=boost?1:Math.max(0,power-.23)*.78
    mat.opacity=.9*amount
    for(let j=0;j<count;j++)for(let i=0;i<=n;i++){
      const k=2*(j*(n+1)+i),u=i/n,side=j%2?1:-1
      const wave=u*(style===1?10:style===2?16:24)-t*(style===3?24:10)+(j>=2?Math.PI:0)
      const amp=(j<2?.023:.048)*Math.sin(u*2.3)
      const x=side*(.363+u*.056+amp*Math.sin(wave)),y=-.028+amp*Math.cos(wave)-u*.058
      const z=.29+u*(.18+1.04*amount),r=(j<2?.024:.012)*(1-u)*(.6+amount*.65)
      pos.setXYZ(k,x-r,y-r*.67,z);pos.setXYZ(k+1,x+r,y+r*.67,z)
    }
    pos.needsUpdate=true
  }
  return {set,update,accent(spec){if(custom!==spec){custom=spec;if(airframe)set(airframe)}}}
}
