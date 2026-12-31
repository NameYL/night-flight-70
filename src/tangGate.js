import {light,stone,paper} from './campusKit.js'
import {arc,passage,wall,faces,cream,base,plaque,column} from './tangArchitecture.js'

const pi=Math.PI
const fired=0x9c4938,brick=0xaa543f,iron=0x242431,brass=0xae834c

// An open central pair and two smaller arched wickets. The S-scrolls
// are actual tubes. They can be read from either side of the portal.
function grilles(k,z){
 for(const s of faces){
   const x=5.93*s,mid=12.9*s
   k.body(x,3.42,z-4,.14,6.72,5.97)
   const crown=i=>6.44+1.02*(i/14)**2
   for(let i=0;i<=14;i++){
     const zz=z-1.2-i*.409,h=crown(i)
     k.post(x,h/2,zz,i%7===0?.088:.047,h,iron)
     k.stamp('pine','solid',x,h+.16,zz,.21,.55,.21,iron)
     if(i)k.rod([x,h-.27,zz],[x,crown(i-1)-.27,zz+.409],.071,iron)
     if(i%2===0){
       k.stamp('volute','solid',x,4.98+(i/14)**2,zz,1.28,1.49,1.14,brass,[0,pi*.5,0])
       k.stamp('volute','solid',x,.89,zz,1.11,.91,1.52,iron,[0,pi*.5,0])
     }
   }
   for(const h of [.37,1.44,4.11])k.box(x,h,z-4.06,.128,.127,5.86,iron)
   k.body(mid,2.6,z,4.9,5.2,.21)
   for(let i=-6;i<=6;i++){
     const dx=i*.393,h=3.67+2.44*Math.sqrt(1-(dx/2.54)**2)
     k.post(mid+dx,h/2,z,i===0?.096:.049,h,iron)
     if(i%2===0){
       k.stamp('volute','solid',mid+dx,1,z,1.35,1.13,1.16,iron)
       k.stamp('volute','solid',mid+dx,h-.81,z,1.28,1.4,1.18,iron)
     }
     k.stamp('pine','solid',mid+dx,.76,z,.21,.6,.21,brass)
   }
   for(const h of [.31,1.56,3.68])k.box(mid,h,z,5,.127,.21,iron)
   arc(k,mid,3.66,z,2.48,2.42,.21,iron,true)
   k.disc(mid,3.7,z,1.08,.26,1.08,brass,0,[pi*.5,0,0])
   k.disc(mid,3.7,z,.84,.28,.84,iron,0,[pi*.5,0,0])
   for(const d of faces)k.stamp('volute','solid',mid+1.05*d,3.39,z+.13,1.99,1.92,1.42,brass,[0,0,-pi/2])
 }
}

function pier(k,s,z){
 const x=s*8.35
 wall(k,x,8.9,z,4.38,17.8,3.27,fired)
 k.body(x,8.9,z,4.54,17.8,3.97)
 for(const [y,w,h,d,c] of [[.19,5.04,.43,4.94,base],[.52,4.84,.22,4.76,stone],
   [1.56,4.68,1.92,4.61,cream],[2.63,4.8,.19,4.78,paper],[2.81,4.95,.18,4.88,stone],
   [12.85,4.75,.25,4.83,stone],[13.09,4.98,.21,4.94,paper],[13.3,5.02,.19,5.04,stone],
   [16.57,4.78,.26,4.51,cream],[16.8,5.22,.26,4.86,stone],[17.05,5.63,.29,5.18,paper],
   [17.47,4.37,.61,3.82,stone],[17.89,3.77,.28,3.42,cream]]){
   k.box(x,y,z,w,h,d,c)
 }
 wall(k,x,14.96,z,4.42,3.2,4.23,brick)
 for(let i=0;i<9;i++){
   k.box(x,3.65+i*1.06,z,4.52,.085,3.43,0x713321)
 }
 for(const f of faces){
   const Z=z+f*2.31
   k.box(x,1.53,Z,3.65,1.39,.025,0xa48e76)
   k.box(x,1.51,Z+f*.029,3.48,1.2,.065,cream)
   for(const a of faces){
     const tx=x+a*1.01
     column(k,tx,z+f*1.72,2.82,10,.585,paper)
     k.pool(tx,Z+f*.91,6,9,light,.46)
   }
   // Shell crest and radial fluting on the paired pinnacles.
   k.disc(x,18,z+f*.91,2.37,1.39,2.37,cream,0,[pi*.5,0,0])
   arc(k,x,18,z+f*1.61,1.06,1.04,.092,base,true)
   for(let j=1;j<=7;j++){
     const a=j*pi/8
     k.rod([x,18,z+f*1.61],[x+.87*Math.cos(a),18+.87*Math.sin(a),z+f*1.61],.038,stone)
   }
   k.disc(x,18,z+f*1.67,.49,.13,.49,stone,0,[pi*.5,0,0])
   for(const a of faces)k.box(x+2.04*a,14.93,z+f*2.13,.13,2.97,.14,0xcc734d)
 }
}
function wicket(k,s,z){
 const x=s*12.9,edge=s*16.54
 passage(k,x,3.69,z,2.54,2.45,8.94,1.96,fired)
 wall(k,edge,4.54,z,2.25,9.08,2.48,brick)
 k.body(edge,4.54,z,2.25,9.08,2.48)
 k.box(edge,.63,z,2.52,1.32,2.91,stone)
 k.box(edge,1.32,z,2.59,.12,3.01,paper)
 for(let j=0;j<6;j++)wall(k,edge,1.97+j*1.09,z,2.39,1,2.63,j%2?fired:brick)
 for(const [y,w,h,d,c] of [[8.24,7.08,.28,2.57,stone],[8.48,7.4,.17,2.72,paper],
   [8.79,7.26,.56,2.36,cream],[9.18,7.31,.2,2.64,stone],[9.35,7.56,.18,2.74,paper]]){
   k.box(s*14.19,y,z,w,h,d,c)
 }
 for(const f of faces){
   const Z=z+f*1.037
   arc(k,x,3.69,Z,2.508,2.433,.27,0xc76b4f)
   for(let i=-6;i<=6;i++){
     const a=i*pi/14
     k.box(x+3.39*Math.sin(a),3.69+3.38*Math.cos(a),Z,.057,1.26,.108,0x5b3429,[0,0,-a])
   }
   k.box(x,6.81,Z+f*.13,.43,1,.16,0xc16d45)
   k.box(s*17.02,7.69,z+f*1.39,1.42,1.1,.45,stone)
   for(let j=-2;j<=2;j++)k.box(s*17.02+j*.196,7.66,z+f*1.643,.083,.72,.13,cream)
   if(f===1)k.disc(16.42*s,10.04,z,1.87,2.21,1.87,cream,0,[pi*.5,0,0])
   k.disc(16.42*s,10.04,z+f*1.12,1.27,.13,1.27,base,0,[pi*.5,0,0])
   k.disc(16.42*s,10.04,z+f*1.205,.83,.105,.83,cream,0,[pi*.5,0,0])
 }
 k.box(13.63*s,10.23,z,6.74,.23,2.29,cream,[0,0,-s*.247])
 for(let j=0;j<11;j++)k.box((10.61+j*.54)*s,9.49+(1-j*.09)*.69,z,.56,(1-j*.09)*1.38,2,0xc7a882)
}

function boundary(k,s,z){
 for(let j=0;j<=9;j++){
   const px=s*(18.89+j*13.47)
   wall(k,px,1.57,z,1.62,3.27,1.28,brick)
   k.box(px,3.21,z,1.93,.23,1.61,stone)
   k.box(px,3.45,z,1.52,.23,1.29,cream)
   if(j===9)break
   const p=px+s*6.735
   k.body(p,1.19,z,13.47,2.4,.92)
   wall(k,p,1.11,z,12.07,2.24,.71,fired)
   k.box(p,.31,z,12,.58,.88,base)
   k.box(p,2.32,z,12.11,.21,1.04,stone)
   if(j<3){
     k.hedge(p,z+2,11.91,2.34,j===1)
     k.box(p,.24,z+3.22,11.86,.54,.31,base)
     k.box(p,.58,z+3.22,11.89,.16,.36,stone)
   }
 }
 k.lamp(s*19.72,z+4.53,5,light,true)
}
function apron(k,z){
 const center=z+14.37
 k.disc(0,.026,center,21.78,.088,20.58,0xb3a088)
 k.disc(0,.034,center,20.96,.09,19.74,0x806c5b)
 k.disc(0,.042,center,17.11,.093,16.31,0xa39683)
 for(let j=0;j<16;j++){
   const a=j*pi/8
   k.box(9.59*Math.sin(a),.083,center+9.07*Math.cos(a),.19,.025,1.87,0xd4ba90,a)
 }
 for(const s of faces){
   k.box(s*11.07,.076,z+2,.23,.037,43,0x614832)
   k.box(s*10.6,.076,z+2,.081,.036,43,0xb48351)
 }
}
export function ironGate(k,z){
 // Proportions taken from the archival straight-on view. The main opening
 // stays wider than the entire first racing ring.
 passage(k,0,6.39,z,6.18,5.41,17.07,2.26,fired,30)
 for(const [y,w,h,d,c] of [[12.91,12.67,.27,2.56,stone],[13.13,12.59,.13,2.44,paper],
   [16.08,13.01,.21,2.65,stone],[16.45,13.03,.52,2.51,fired],[16.81,13.17,.17,2.74,paper],
   [17.21,13.46,.51,3.14,cream],[17.78,11.54,.61,2.53,stone],[18.41,6.24,.66,2.39,stone]]){
   k.box(0,y,z,w,h,d,c)
 }
 for(const s of faces){
   pier(k,s,z);wicket(k,s,z);boundary(k,s,z)
   const Z=z+s*1.23
   arc(k,0,6.39,Z,6.116,5.342,.49,cream)
   arc(k,0,6.39,Z+s*.24,6.44,5.65,.15,stone,true)
   arc(k,0,6.39,Z,6.99,6.12,.34,paper,true)
   k.box(0,12.37,Z+s*.26,.89,1.24,.48,cream)
   k.box(0,12.47,Z+s*.53,.42,.91,.16,stone)
   k.box(0,14.61,Z,12.17,2.89,.71,0xb99e82)
   k.box(0,14.61,Z+s*.32,11.78,2.64,.49,paper)
   plaque(k,s===1?'交通大学唐山学校':'唐山铁道学院',0,14.61,Z+s*.67,11.11,2.17,s===1?0:pi,true)
   k.pool(s*4,z,18,14,light,.22)
 }
 grilles(k,z)
 apron(k,z)
 k.ao(0,z,48,11)
}
