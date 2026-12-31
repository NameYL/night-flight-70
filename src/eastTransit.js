import * as T from 'three'
import {ink,light} from './campusKit.js'
import {seat,entrance,bikes,square} from './campusLife.js'
import {movingTrain} from './campusDetails.js'
import {metal,glass,bed} from './eastBuildings.js'
const pi=Math.PI,sides=[-1,1],railX=198,H=16.28,cream=0xd8ddda,steel=0x556570,navy=0x17334d,amber=0xffcd74

// The same timetable and five cars as in the base line. Windows, doors,
// bogies and traction equipment move in their own two small draw batches.
function fitOut(k){
 const old=k.batches
 k.batches=new Map()
 const trim=(...args)=>k.box(...args)
 for(let j=0;j<5;j++){
   const z=-22*j
   for(const s of sides){
     const x=1.997*s
     trim(x,3.69,z,.07,.18,21.45,0x1d3c56)
     trim(x,2.32,z,.07,.15,21.45,0x1d3c56)
     trim(x,1.62,z,.075,.12,21.45,0x24b6c8,0,.94)
     trim(x,1.13,z,.078,.21,21.45,0x496072)
     for(let i=-9;i<=9;i+=2.2){
       trim(x,2.96,z+i+.96,.06,1.36,.35,0x1d3c56)
       trim(x,3.35,z+i,.047,.054,1.89,0x6e929c)
     }
     for(let a=-1;a<=1;a++){
       const at=z-6.58*a-.19
       trim(x,2.25,at,.12,2.45,1.99,0x5485a2)
       for(const side of sides){
         trim(x+.065*s,2.32,at+.474*side,.048,2.41,.88,0xcbdade)
         trim(x+.091*s,2.92,at+.474*side,.044,1.07,.71,0x1f4b64)
       }
       trim(x,3.66,at,.14,.127,1.93,amber,0,1.36)
     }
     for(const v of sides){
       trim(1.36*s,.62,z+v*7.31,.47,.51,3.8,0x212834)
       trim(1.65*s,.72,z+v*7.31,.16,.42,2.11,0x484c55)
     }
   }
   for(const a of sides){
     trim(0,4.57,z+4.92*a,2.76,.26,6.62,0x779098)
     for(let m=0;m<7;m++)trim(0,4.75,z+(3.21+m*.46)*a,2.22,.17,.21,0x415563)
   }
   if(j===1||j===3){
     // The cambered bow touches the wire at 16.28 + 5.80 m.
     trim(0,4.57,z,2.38,.19,2.19,navy)
     for(const s of sides){
       trim(.57*s,4.91,z-.18,.119,.13,1.27,steel,[.42,0,0])
       trim(.57*s,5.46,z-.08,.093,.115,1.49,ink,[-.41,0,0])
       trim(.68*s,5.56,z+.61,.1,.41,.11,navy)
     }
     trim(0,5.71,z+.61,2.29,.14,.17,0xc69661)
   }
   if(j)trim(0,2.41,z+11,3.41,3.18,.57,0x35444a)
 }
 // Driver's cab fascia, anti-climbers and coupler.
 for(const s of sides){
   trim(s*1.82,2.1,11.88,.26,1.31,1.53,0x075bb8)
   trim(s*1.39,1.75,12.654,.94,.5,.06,navy)
   trim(s*1.27,1.69,12.738,.59,.29,.07,0xfffae0,0,2.44)
   trim(s*.76,3.21,12.55,.063,.86,.084,ink,[.48,0,-.67])
   trim(s*1.51,1.38,12.63,.74,.18,.18,0x2586cb)
 }
 trim(0,1.15,12.62,3.62,.41,.26,0x506575)
 trim(0,.89,12.47,1.21,.49,.88,0x273a43)
 trim(0,2.14,12.68,3.44,.18,.16,0x0c76b8)
 trim(0,4.12,12.81,2.91,.43,.13,0x172531)
 trim(0,4.28,12.09,3.78,.23,1.53,cream)
 for(const s of sides)trim(s*1.36,2.04,-98.82,.74,.19,.19,0xed3b22,0,2.61)
 for(const b of k.batches.values()){
   const mesh=new T.InstancedMesh(b.g,b.m,b.colors.length/3)
   mesh.instanceMatrix.array.set(b.transforms)
   mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(b.colors),3)
   k.train.add(mesh)
 }
 k.batches=old
 const name=k.sign('东部校区',0,4.14,12.92,2.42,.51,{base:'#0e1924',ink:'#ffb849',border:false,glow:1.34})
 k.train.add(name)
}
function station(k,A){
 const X=railX,S=-209
 k.block(X,14.89,S,19,2.31,107,0x7d929c,'bridge')
 k.block(X,9.7,S,15,8.08,99,0x597180,'bridge')
 k.ao(X,S,38,157)
 for(const s of sides){
   const x=X+7.64*s
   k.stamp('plane','glass',X+s*7.61,9.87,S,98.2,7.21,1,navy,s*pi*.5)
   k.box(X+s*8.02,6.13,S,.58,1.25,101,0xbdcaca)
   k.box(X+s*8.38,6.42,S,.17,.12,101,0xffd690,0,1.24)
   k.box(X+s*9.66,14.99,S,.5,1.67,107,0xdce1de)
   k.box(X+s*9.89,15.77,S,.29,.12,107,0xffcd71,0,1.54)
   k.block(X+6.21*s,16.45,S,6.59,.83,106,0xb8b8ac,'bridge')
   k.box(X+s*3.52,16.89,S,.16,.084,106,0xffce70)
   k.box(X+s*3.89,16.9,S,.11,.079,106,0x465863)
   k.box(X+s*9.24,17.33,S,.46,1.48,106,0x758993)
   glass(k,X+s*9.33,20.19,S,.13,4.71,106)
   for(let j=0;j<14;j++){
     const z=S-51+j*7.86
     metal(k,X+9.31*s,20.17,z,.13,7.86,.32,cream)
     metal(k,X+3.19*s,18.02,z,.11,2.31,.18,steel)
     if(j%2===0){
       k.box(x,17.3,z,1.1,.85,5.63,navy)
       k.box(x,17.73,z,1.19,.13,5.73,0xc2854c)
     }else{
       k.pool(x,z,11,13,light,.56,16.96)
       metal(k,x,20.68,z,.29,7.62,.35,steel)
       k.rod([x,21.84,z],[X+s*9.79,24.17,z+2.1],.13,cream)
       k.rod([x,21.84,z],[X+s*9.79,24.17,z-2.1],.13,cream)
     }
   }
   metal(k,X+9.36*s,22.44,S,.41,1.92,106,navy)
   k.box(X+s*9.67,23.33,S,.14,.18,106,0x71edff,0,1.44)
   for(const d of [-34,0,34]){
     A.label('东部校区',X+9.65*s,22.42,S+d,12.1,1.85,s*pi/2,0xf5ffff)
     for(const l of sides){
       k.box(X+9.6*s,22.49,S+d+7.07*l,.15,.28,2.86,0x5dd0f4,0,.74)
       k.box(X+9.61*s,22.04,S+d+7.07*l,.15,.073,2.84,0xffd36f,0,1.02)
     }
   }
 }
 // Curved tensile barrel with a longitudinal glass light-well.
 const p=(i,j)=>[X+11.04*i,27.41-i*i*3.24,S+j*54.41]
 for(let u=-6;u<6;u++){
   for(const v of sides){
     const a=p(u/6,v),b=p((u+1)/6,v)
     k.rod(a,b,.15,cream)
     k.rod([a[0],a[1]-.23,a[2]],[b[0],b[1]-.23,b[2]],.09,0xffe4b8,1.35)
   }
   for(let j=-6;j<6;j++){
     if(u!==-1&&u!==0){
       A.quad(p(u/6,j/6),p((u+1)/6,j/6),p((u+1)/6,(j+1)/6),p(u/6,(j+1)/6),j%2?0xbac9ca:0xe2e8ea,5)
     }
     if(!(u%2)){
       const a=p(u/6,j/6),b=p(u/6,(j+1)/6)
       metal(k,a[0],a[1],(a[2]+b[2])*.5,.2,.29,b[2]-a[2],steel)
     }
     if(u===0)metal(k,X,27.23,S+j*54.41/6,3.8,.34,.28,steel)
   }
 }
 glass(k,X,27.14,S,3.7,.21,108.8)
 for(const s of sides){
   for(let i=0;i<6;i++){
     const f=(i+.5)/6
     k.body(X+s*11.04*f,27.31-f*f*3.24,S,1.85,.58,108.9,'bridge')
   }
   for(const u of [5.8,10])k.box(X+s*u,27.21-3.24*(u/11.04)**2,S,.23,.17,105.51,0xffdd95,0,1.24)
 }
 // Entrance and a sheltered pedestrian connection to the research court.
 k.block(158,7.69,S,64.31,1.41,7.26,0x3c6483,'bridge')
 k.box(158,12.44,S,65.31,.37,8.1,cream)
 k.body(158,12.44,S,65.31,.37,8.1,'bridge')
 for(const s of sides){
   glass(k,158,10.19,S+3.55*s,64.31,4.02,.12)
   k.box(158,8.12,S+3.67*s,64,.11,.22,0xffd58c,0,1.56)
   for(let j=0;j<15;j++)metal(k,127+4.4*j,10.26,S+3.49*s,.23,4.34,.23,cream)
 }
 for(const x of [143,185]){
   k.block(x,3.47,S,1.46,6.74,5.82,steel)
   k.pool(x,S,16,22,light,.57,.2)
 }
 for(const x of [188.66,207.36]){
   const z=S+39
   k.block(x,7.66,z,7.71,15.39,14.63,0x668697)
   k.stamp('plane','glass',x,7.49,z+7.43,7.12,14.31,1,0x385472)
   k.box(x,15.69,z,8.36,.46,15.7,cream)
   k.box(x,4.16,z+8.16,8.55,.47,4.08,steel)
   k.box(x,3.9,z+9.93,8.61,.13,.14,0xffdd86,0,1.48)
   entrance(k,x,z+7.45,5.2,.12)
   k.pool(x,z+10.13,17,17,0xffdb99,.42)
 }
 square(k,198,-149.4,36.22,22.97,0x8b8d97)
 bikes(k,204,-146,9)
}
export function metro(k,A){
 movingTrain(k,railX,false)
 fitOut(k)
 station(k,A)
 const h=H
 for(const s of sides){
   const x=railX+5.57*s
   for(const [c,L] of [[-432.03,336.08],[-8,292],[260.83,244.52]]){
     k.box(x,h+.65,c,.16,.76,L,0xaab6ba)
     k.box(x,h+1.31,c,.12,.17,L,steel)
     k.box(x,h+.4,c,.56,.48,L,0x77858d)
     for(let i=1;i<L/4;i++)metal(k,x,h+.98,c-L/2+i*4,.15,.87,.105,steel)
   }
   k.box(railX+s*3.41,h+.08,-108.5,.41,.09,983,0xb9a789)
   k.box(railX+s*4.77,h+.09,-108.5,.16,.11,983,0xb8c2d3)
 }
 for(let z=-589;z<=375;z+=31){
   if(z< -155&&z> -265)continue
   const X=203.34
   metal(k,X,20.33,z,.19,8.06,.19,steel)
   metal(k,X-2.74,24.28,z,5.94,.17,.2,steel)
   k.rod([X,21.43,z],[X-2.79,24.27,z],.073,steel)
   k.box(X-2.64,24.08,z,4.2,.089,.12,0xb3e8ff,0,1.46)
   k.post(X-5.3,23.64,z,.12,1.13,navy)
   metal(k,X-5.32,22.62,z,.13,1.19,.16,0x6f6554)
   k.pool(X-4.55,z,10,17,0xc0dbed,.43,h+.43)
 }
 for(let n=0;n<2;n++)metal(k,198,22.08+n*1.14,-108.5,.085,.092,985,0x4a5360)
 for(let z=-589;z<378;z+=7.75)metal(k,198,22.66,z,.059,1.12,.059,steel)
 for(let i=-586;i<380;i+=38){
   if(i===-586)continue
   for(const s of sides){
     const X=railX+s*1.9
     k.rod([X,10.77,i],[railX+s*4.9,14.15,i],.57,0x949da4)
     k.box(X,4.81,i,.35,9.36,3.92,0x848992)
   }
 }
 // Street furniture at both platforms. The platform itself is outside
 // the low hidden line at x=188; under-rail arches stay navigable.
 for(const s of sides){
   const x=railX+s*7.75
   if(s<0)k.road(railX+s*10.73,-3,4.33,267,'path')
   for(let z=-125;z<124;z+=37){
     bed(k,x,.13,z,2.93,15.8)
     seat(k,x,z+9.45,1)
     k.lamp(x,z-9.33,4.4,amber)
     k.tree(x,z+13.96,6.17+(z+140)*.006,z%2?'leaf':'pink')
     if(z<75)k.tree(x,z+22.3,6.8,'leaf')
   }
 }
 commuters(k,A)
}

// A commuter loop uses the rail clock. Replays, the pause screen and the
// ground traffic therefore all see the same vehicles in the same places.
// Decorative, like the moving train; never added to the collision hash.
function commuters(k,A){
 const X=196,r=22.2,north=-420,south=205.8,straight=south-north
 const curve=pi*r,length=2*(straight+curve)
 for(const z of [north,south]){
   const start=z===north?pi*.5:-pi*.5
   for(const [lo,hi,y,c] of [[-4.12,4.12,.101,0x3a4247],[-4.1,-3.92,.146,0xc8c5b2],[3.92,4.1,.146,0xc8c5b2]]){
     A.arc(X,z,r+lo,r+hi,y,y,start,start+pi,c,5)
   }
 }
 const cars=[],draws=new Map()
 function part(car,key,geo,mat,x,y,z,width,height,depth,tint,gain=1,onFloor=false){
   if(!draws.has(key))draws.set(key,{geo,mat,instances:[]})
   const draw=draws.get(key)
   const m=new T.Matrix4().makeScale(width,height,depth)
   if(onFloor)m.premultiply(new T.Matrix4().makeRotationX(-pi/2))
   m.setPosition(x,y,z)
   const i=draw.instances.length
   draw.instances.push(new T.Color(tint).multiplyScalar(gain))
   car.parts.push({draw,m,i})
 }
 const colors=[0xf0efea,0x365473,0xba4332,0xc5d1ce,0x307792,0xe7e4cc,0x232f42]
 for(let j=0;j<14;j++){
   const van=j===3||j===10
   const car={start:(j+.22*Math.sin(j*8.91))*length/14,parts:[]}
   const box=(x,y,z,w,h,d,c,g)=>part(car,g?'lamp':'metal',k.geos.box,g?k.materials.light:k.materials.metal,x,y,z,w,h,d,c,g||1)
   const pad=(x,y,z,w,d,c,strength,key='glow')=>part(car,key,k.geos.plane,key==='shade'?k.materials.shadow:k.materials.pool,x,y,z,w,d,1,c,strength,true)
   const shade=van?0x2186a8:colors[j%colors.length],L=van?8.67:4.6,W=van?2.54:2.04,H=van?3.01:1.58
   box(0,.75,0,W,1.01,L,shade)
   box(0,H*.5+.43,-.13,W-.16,H-.82,van?L-.38:L*.68,0x223944)
   box(0,H+.05,-.18,W-.24,.17,van?L-.27:L*.58,shade)
   for(const s of sides){
     for(const a of sides){
       box(s*(W*.5-.09),.43,a*L*.318,.31,.71,.78,0x1a232f)
       box(s*W*.32,.81,a*(L*.5+.03),.46,.17,.13,a>0?0xffeabd:0xff3627,a>0?2.8:2.15)
     }
     pad(.88*s,.26,L*.5+3,3.22,8.6,0xffe5b7,.42)
     if(van)for(let p=-2;p<3;p++)box(s*1.2,2,p*1.61,.08,1.07,1.41,0xffd69b,.69)
   }
   pad(0,.19,-L*.5,.76+W,2.9,0xf33617,.24)
   pad(0,.23,0,W*2.49,L*1.78,0x02050a,1,'shade')
   cars.push(car)
 }
 for(const draw of draws.values()){
   const mesh=new T.InstancedMesh(draw.geo,draw.mat,draw.instances.length)
   draw.instances.forEach((v,i)=>mesh.setColorAt(i,v))
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.frustumCulled=false
   mesh.userData.noBake=true
   k.group.add(mesh);draw.mesh=mesh
 }
 const frame=new T.Matrix4(),tmp=new T.Matrix4()
 function move(t){
   for(const car of cars){
     const u=((t*12.8+car.start)%length+length)%length
     let x,z,a
     if(u<straight){x=X-r;z=south-u;a=pi}
     else if(u<straight+curve){
       const turn=(u-straight)/r
       x=X-r*Math.cos(turn);z=north-r*Math.sin(turn);a=pi-turn
     }else if(u<2*straight+curve){x=X+r;z=north+u-straight-curve;a=0}
     else{
       const turn=(u-2*straight-curve)/r
       x=X+r*Math.cos(turn);z=south+r*Math.sin(turn);a=-turn
     }
     frame.makeRotationY(a);frame.setPosition(x,.073,z)
     for(const {m,i,draw} of car.parts)draw.mesh.setMatrixAt(i,tmp.multiplyMatrices(frame,m))
   }
   for(const draw of draws.values())draw.mesh.instanceMatrix.needsUpdate=true
 }
 const train=k.timetable
 k.timetable=(t,cam,station)=>{train(t,cam,station);move(t)}
 move(0)
}
