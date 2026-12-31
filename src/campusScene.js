import * as T from 'three'
import {Kit} from './campusKit.js'
import {xipu} from './campusXipu.js'
import {emei} from './campusEmei.js'
import {east} from './campusEast.js'
import {tangshan} from './campusTang.js'

import {hinterland} from './campusOutskirts.js'
import {ridges} from './campusHorizon.js'

function flecks(k){
 // Amber leaves in the old courtyard; pale petals in the mountain mist.
 const a=new Float32Array(3*740),tang=k.id==='tangshan',mei=k.id==='emei'
 for(let i=0;i<a.length;i+=3){
   a[i]=k.rng()*145-71;a[i+1]=k.rng()*51;a[i+2]=k.rng()*400-230
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(a,3))
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{canopy:k.rig.u.canopy,parcel:k.rig.u.parcel,t:{value:0},ink:{value:new T.Color(tang?0xf7ae56:mei?0xffdcc2:0xffd579)}},
 vertexShader:`uniform sampler2D canopy;uniform vec4 parcel;uniform float t;varying float a;
 void main(){
  float y=mod(position.y-t*(.64+.48*sin(position.x)),51.);
  vec3 p=vec3(position.x+sin(position.y+t*.55)*2.,y,position.z+cos(position.y+t*.71)*.94);
  vec4 v=modelViewMatrix*vec4(p,1.);
  a=smoothstep(.0,2.,y)*(1.-smoothstep(41.,92.,length(v.xyz)))*(.38+.26*sin(t*2.+position.y));
  a*=step(texture2D(canopy,(p.xz+parcel.xy)*parcel.zw).r*127.5,y);
  gl_Position=projectionMatrix*v;gl_PointSize=clamp(61./max(1.,-v.z),1.7,8.);
 }`,fragmentShader:`varying float a;uniform vec3 ink;
 void main(){float d=distance(gl_PointCoord,vec2(.5));gl_FragColor=vec4(ink*2.,a*(1.-smoothstep(.15,.5,d)));}`})
 k.group.add(new T.Points(geo,m))
 k.dynamic.push(t=>m.uniforms.t.value=t)
}
export function campusScene(scene,grid,id){
 const k=new Kit(scene,grid,id,({xipu:1896,tangshan:1958,emei:1972,east:2025})[id])
 k.floor()
 const forest=ridges(k)
 ;({xipu,emei,east,tangshan})[id](k)
 forest()
 hinterland(k)
 if(id!=='east')flecks(k)
 const key=new T.DirectionalLight(id==='tangshan'?0xffd49b:0xffdec3,1.17)
 key.position.set(-.44,.77,.52);k.group.add(key)
 return k.finish()
}
