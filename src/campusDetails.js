import {steamAxles,carriages,runningGear,chimney} from './tangLocomotion.js'
import * as T from 'three'
import {ink,stone,paper,light,blue,brick,green} from './campusKit.js'
const pi=Math.PI,tau=pi*2
export function steam(k,x,z,y=0,moving=false){
 k.geos.wheel||=new T.CylinderGeometry(.5,.5,1,18)
 const black=0x20242a,red=0xb53125,edge=0x57575a,steel=0xa6a29b,brass=0xd39a51
 const p=(a,b,c)=>[x+a,y+b,z+c]
 const box=(a,b,c,w,h,d,color,angle=0,power=0)=>k.stamp('box',power?'light':'metal',...p(a,b,c),w,h,d,color,angle,power||1)
 const can=(a,b,c,r,d,color,lit=0)=>k.disc(...p(a,b,c),2*r,d,2*r,color,lit,[pi/2,0,0])
 const post=(a,b,c,r,h,color)=>k.post(...p(a,b,c),r,h,color)
 const line=(a,b,r,c)=>k.rod(p(...a),p(...b),r,c)
 box(0,1.11,-.21,2.464,.496,14.889,black)
 box(0,1.901,-.196,3.692,.237,14.919,black)
 box(0,1.413,7.128,3.66,.76,.454,red)
 box(0,.951,7.577,.612,.441,.937,black)
 can(0,3.429,.923,1.403,11.31,black)
 for(let i=-3;i<=6;i+=1.314)can(0,3.429,i,1.464,.113,edge)
 can(0,3.429,6.536,1.494,.28,black)
 can(0,3.429,6.727,1.313,.172,edge)
 can(0,3.429,6.84,1.176,.135,black)
 can(0,3.429,6.937,.261,.142,steel)
 for(let j=0;j<16;j++){
   const a=pi*j/8,X=1.236*Math.cos(a),Y=3.43+1.236*Math.sin(a)
   box(X,Y,6.871,.216,.087,.127,steel,[0,0,a])
 }
 box(0,3.791,6.983,1.792,.492,.186,red)
 for(const s of [-1,1])box(0,3.79+s*.228,7.092,1.797,.028,.046,0xf3c68c)
 box(0,3.083,6.961,.131,.532,.108,edge)
 can(0,4.629,6.933,.316,.539,edge)
 can(0,4.629,7.215,.261,.056,black)
 can(0,4.629,7.247,.211,.068,0xffdfae,2.173)
 post(0,5.041,5.541,.667,.854,black)
 post(0,5.868,5.541,.553,1.382,black)
 post(0,6.42,5.541,.661,.232,edge)
 post(0,6.527,5.541,.45,.082,0x101316)
 for(const [Z,R,H] of [[2.953,.761,.681],[.721,.652,1.225],[-2.164,.689,.948]]){
   post(0,4.627+H*.5,Z,R,H,black)
   post(0,4.631+H,Z,R*1.092,.122,edge)
   post(0,4.753+H,Z,R*.799,.172,black)
 }
 post(.406,5.14,-.621,.084,.737,brass)
 post(.406,5.493,-.621,.174,.144,brass)
 box(0,3.59,-5.421,3.817,3.732,3.637,0x252a2a)
 for(let j=-2;j<=2;j++)box(.847*j,5.638-.057*j*j,-5.347,.91,.274,4.67,black,[0,0,-j*.132])
 for(const s of [-1,1]){
   const X=s*1.941
   box(X,4.212,-5.413,.118,1.817,2.323,edge)
   for(const d of [-1,1])box(X+s*.073,4.237,-5.41+.551*d,.062,1.61,.994,0x374d58)
   box(X+s*.083,2.701,-5.176,.079,.563,1.941,red)
   box(s*1.624,4.498,-3.555,.452,1.383,.119,0x3a474c)
   line([s*1.562,3.946,-3.561],[s*1.562,3.946,6.263],.039,steel)
   line([s*1.511,2.728,-3.544],[s*1.511,2.728,6.013],.097,black)
   line([s*1.441,3.136,-3.561],[s*1.441,3.136,5.963],.062,0x69645b)
   line([s*1.656,3.916,6.34],[s*1.656,1.84,7.413],.064,steel)
   for(let j=0;j<8;j++)line([s*1.331,3.932,-3+j*1.29],[s*1.63,3.932,-3+j*1.29],.047,edge)
   for(let j=0;j<5;j++){
      box(s*1.64,.34+j*.285,7.742-j*.184,.523,.074,.144,steel)
      box(s*1.863,.29+j*.301,-6.298,.529,.078,.694,edge)
   }
   box(1.851*s,1.911,.004,.136,.115,14.48,0xb0a088)

   // Four linked driving wheels with an eccentric crank; the leading
   // and trailing pairs use a smaller diameter and separate brake blocks.
   for(const [Z,r] of steamAxles){
     const W=(u,R,d,c)=>k.stamp('wheel','metal',...p(s*u,r,Z),2*R,d,2*R,c,[0,0,pi/2])
     W(1.174,r,.419,black)
     W(1.389,r*.931,.084,steel)
     W(1.431,r*.816,.044,red)
     W(1.474,r*.612,.086,0x482022)
     if(!moving)for(let j=0;j<7;j++)box(s*1.529,r,Z,.082,.086,1.41*r,red,[j*pi/7,0,0])
     W(1.563,.181,.16,edge)
     box(s*1.549,r+.171,Z+r*.967,.161,.491,.118,black)
     if(r>.91)W(1.68,.195,.173,0xb5a385)
   }
   can(s*1.402,1.547,4.862,.428,1.984,black)
   can(s*1.402,1.547,5.887,.361,.12,steel)
   if(!moving)box(s*1.766,.973,-.581,.114,.157,7.417,0xb9af9f)
   if(!moving)line([s*1.827,.973,.448],[s*1.827,1.574,4.147],.099,steel)
   can(s*1.497,1.454,7.424,.188,.195,edge)
   can(s*1.497,1.454,7.531,.124,.041,0xf79d69,1.4)
 }
 for(let j=-7;j<=7;j++)line([j*.217,.189,8.124],[j*.196,1.214,7.341],.049,j%2?red:0x85352c)
 box(0,.189,8.129,3.53,.164,.163,red)
}
export function track(k,x,z,length,y=0){
 k.stamp('box','asphalt',x,y+.1,z,4.8,.209,length,0x625853)
 for(let j=-1;j<=1;j+=2)k.box(x+j*1.1,y+.39,z,.17,.25,length,0xaeb8c2)
 for(let i=0;i<length;i+=1.48)k.stamp('box','wood',x,y+.219,z-length/2+i,3.6,.18,.36,0x623e34)
}
export function movingTrain(k,x,old){
 const h=old?.5:16.28
 if(old)track(k,x,-110,979)
 else{
   k.block(x,h-1,-80,11.7,1.89,1270,0x797b87,'bridge')
   for(let z=-548;z<380;z+=38){
     k.block(x,h*.5-1,z,3.72,h-1.9,3.61,0x949ba5)
     k.box(x,h-2.5,z,8.41,1.8,3.74,0x969fac)
   }
   for(const j of [-1,1])k.box(x+5.8*j,h-.3,-80,.17,.17,1270,blue,0,2.3)
   track(k,x,-80,1270,h)
 }
 const saved=k.batches
 k.batches=new Map()
 if(old){
   steam(k,0,0,0,true)
   carriages(k)
 }
 const c=0xb9cad7
 if(!old)for(let i=0;i<5;i++){
   const z=-i*22
   k.box(0,2.48,z,3.86,3.42,21.45,c)
   k.box(0,4.21,z,3.52,.54,21.33,0xe4f4ff)
   k.box(0,.72,z,3.1,.48,20.26,0x25262a)
   k.box(0,1.91,z,3.94,.23,21.45,0x1b85da,0,.81)
   for(const side of [-1,1])for(let j=-9;j<=9;j+=2.2)k.box(side*1.94,2.98,z+j,.09,1.17,1.76,0xb2eaff,0,1.5)
 }
 if(!old){
   k.box(0,2.08,11.52,3.75,2.8,2.2,0xc0d6ea)
   k.box(0,3.43,11.4,3.71,1.66,2.34,0x284057,[.51,0,0])
   for(const j of [-1,1])k.box(j*1.32,1.76,12.69,.74,.2,.19,0xffefd4,0,4)
 }
 const train=new T.Group()
 for(const b of k.batches.values()){
   const mesh=new T.InstancedMesh(b.g,b.m,b.colors.length/3)
   mesh.instanceMatrix.array.set(b.transforms);mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(b.colors),3)
   train.add(mesh)
 }
 k.batches=saved;k.group.add(train)
 train.position.set(x,h,0)
 const motion=old?runningGear(k,train):null
 const puff=old?chimney(k,train):null
 k.timetable=(t,cam,station)=>{
   const start=station?(old?-16:-119):(old?-222:-260)
   train.position.z=((t*(old?14:28)+632+start)%1190)-632
   if(old){
     const p=cam.position
     motion(t*14,!p||train.position.distanceToSquared(p)<186*186)
     puff(t)
   }
 }
 k.train=train
}
export {stadium} from './campusPitch.js'
