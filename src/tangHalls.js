import {pave,reserve} from './tangPaths.js'
import {stair,seat,bikes,square} from './campusLife.js'
import {light,ink,stone,paper,brick} from './campusKit.js'
import {wall,wood,windows,arc,backing,sash,passage,roof,gable,plaque,doubleDoor,column,faces,cream,base} from './tangArchitecture.js'
const pi=Math.PI,fire=0xab503b,maroon=0x783528,frame=0x47362f

// Alternating cream voussoirs above the five tall bays give the original
// paired lecture halls their characteristic rhythm.
function stripedHead(k,x,y,z,R,H){
 arc(k,x,y,z,R-.032,H-.027,.66,cream)
 arc(k,x,y,z+.29,R-.055,H-.052,.19,stone,true)
 for(let i=-5;i<=5;i++){
   const a=i*pi/11
   const X=R*1.023*Math.sin(a),Y=H*1.036*Math.cos(a)
   const roll=Math.atan2(-H*Math.sin(a),R*Math.cos(a))
   k.box(x+X,y+Y+.179,z+.32,.275,.49,.114,i===0?stone:fire,[0,0,roll])
 }
 arc(k,x,y+.09,z+.19,R*1.055,H*1.17,.35,paper,true)
}

function wing(k,x,mirror){
 const z=-18.8,w=12.84,d=45.62,h=12.4,front=z+d*.5,back=z-d*.5
 wall(k,x,h*.5,z,w,h,d,fire)
 k.body(x,h*.5,z,w,h,d)
 roof(k,x,z,w,d,h,4.63,fire)
 for(const s of faces){
   const X=x+s*(w*.5-.44)
   wall(k,X,6.17,front+.18,1.02,12.51,.59,0x9a4632)
   k.box(X,12.25,front+.19,1.24,.33,.85,cream)
   k.box(x+s*(w*.5+.11),11.85,z,.42,.52,d,stone)
   k.box(x+s*(w*.5+.17),12.26,z,.53,.23,d+.22,paper)
   if(s===mirror){
     for(let i=0;i<8;i++){
       const Z=front-2.9-i*5.64
       for(const row of [0,1]){
         const Y=row*5.2+1.16
         sash(k,x+s*(w*.5+.05),Y,Z,2.61,3.6,(i+row)%3===0,s*pi*.5)
         k.box(x+s*(w*.5+.18),Y-.07,Z,.58,.18,3.09,stone)
         k.box(x+s*(w*.5+.15),Y+3.68,Z,.41,.23,3.05,cream)
       }
       if(i<7)wall(k,x+s*(w*.5+.09),6,Z-2.82,.26,12,.48,maroon)
     }
     for(const dz of [-20,20])k.post(x+s*(w*.5+.23),6.08,z+dz,.097,12.14,base)
   }
   k.box(x+s*w*.25,h+2.53,front+.38,Math.hypot(w*.5,4.63)+.61,.37,.76,paper,[0,0,-s*.625])
   k.box(x+s*w*.25,h+2.15,front+.22,Math.hypot(w*.5,4.63)+.18,.15,.56,stone,[0,0,-s*.625])
   k.disc(X,12.57,front+.34,.94,.47,.98,stone,0,[pi*.5,0,0])
 }
 k.box(x,.41,z,w+.36,.95,d+.49,base)
 k.box(x,.96,z,w+.51,.17,d+.68,stone)
 k.box(x,5.75,front+.17,w-.95,.213,.45,stone)
 k.box(x,5.51,front+.13,w-.95,.13,.36,cream)
 // Round crest cap and a slender attic vent behind it.
 k.stamp('lunette','solid',x,17.04,front+.02,1.18,1.19,.98,cream)
 k.box(x,16.72,front+.16,2.69,.25,.76,paper)
 arc(k,x,17.04,front+.49,1.02,1,.18,stone)
 k.disc(x,15.29,front+.034,1.46,.19,1.46,0x392527,0,[pi*.5,0,0])
 k.disc(x,15.29,front+.117,1.16,.115,1.16,maroon,0,[pi*.5,0,0])
 for(let i=-2;i<=2;i++)k.box(x,15.29+i*.16,front+.191,.98-.091*Math.abs(i),.061,.08,stone)
 for(let i=-1;i<=1;i++){
   const X=x+i*3.31
   // Broad ground-floor apertures sit below a central pointed pediment
   // and two half-round sandstone fan lights.
   windows(k,X,1.21,front,2.31,3.24,i===0||mirror===i,fire,.72)
   if(i===0){
     gable(k,X,4.49,front+.24,3.07,1.02,.31,cream)
     for(const s of faces)k.box(X+s*.74,5.05,front+.39,1.92,.17,.24,paper,[0,0,-s*.58])
   }else{
     k.stamp('lunette','solid',X,4.43,front+.21,1.29,.82,.22,stone)
     k.stamp('lunette','solid',X,4.43,front+.29,1.07,.64,.18,cream)
     k.box(X,4.45,front+.37,2.94,.14,.28,paper)
     k.box(X,4.73,front+.41,.16,.63,.15,paper)
   }
   if(i===0){
     windows(k,x,6.06,front,2.88,5.54,true,fire,1.48)
     arc(k,X,11.6,front+.127,1.62,1.64,.44,cream)
     k.box(X,13.286,front+.23,.46,.54,.49,paper)
   }else{
     windows(k,x+i*3.03,6.16,front,1.46,4.62,mirror===i,fire,0)
     for(const a of faces){
       const xx=x+i*3.03+a*1.06
       k.box(xx,8.78,front+.2,.48,5.33,.61,cream)
       k.box(xx,11.38,front+.29,.71,.32,.69,stone)
     }
     k.box(x+i*3.03,11.87,front+.26,3.04,.66,.83,cream)
     k.box(x+i*3.03,12.23,front+.35,3.34,.16,.97,paper)
   }
 }
 // Sashes at the rear keep the building legible from the back straight.
 for(let i=-1;i<=1;i++)for(let j=0;j<2;j++){
   sash(k,x+i*3.4,1.3+j*5.17,back-.039,2.31,3.63,i===0||j===1,pi)
   k.box(x+i*3.4,1.21+j*5.17,back-.18,2.76,.2,.41,stone)
 }
 k.box(x,12.14,back-.12,w,.31,.38,stone)
 k.pool(x,5.57,17,11,light,.33)
 k.hedge(x,6.08,12.09,2.21,true)
 for(const i of [-1,1])k.box(x,.24,6.08+1.15*i,12.62,.52,.21,0x9b7961)
}
function balcony(k,x,X,z){
 const y=7.36
 sash(k,X,y,z+.06,4.91,3.76,Math.sin(X*.12)>.1)
 backing(k,X,10.02,z+.132,2.46,1.17,.103,fire)
 stripedHead(k,X,10.02,z+.27,2.43,1.17)
 for(let i=-1;i<=1;i++){
   const xx=X+i*1.19
   k.box(xx,8.62,z+.235,.097,3.21,.19,frame)
 }
 k.box(X,9.28,z+.21,4.9,.086,.16,frame)
 for(let j=0;j<11;j++)k.box(X+(j-5)*.44,6.95,z+.28,.14,.78,.18,cream)
 // A genuinely recessed loggia. Only the outer beams collide above.
 passage(k,X,4.88,z-.53,2.47,1.09,6.53,1.32,fire,7)
 stripedHead(k,X,4.88,z+.23,2.47,1.09)
 k.box(X,6.02,-.98,5.72,.31,5.88,0x906956)
 k.box(X,5.91,-.94,.88,.074,.61,0xffda8b,0,1.34)
 k.pool(X,1,6.91,8.21,light,.37,.89)
 if(Math.abs(X-x)>3.17)windows(k,X,1.16,-3.74,2.7,3.25,true,fire,.6)
 else doubleDoor(k,X,-3.74,.87,4.34,4.05)
}

// Outdoor teaching models distinguish the two lecture courts at low
// altitude. The bridge is built from a pair of triangulated trusses.
function truss(k,x,z){
 const green=0x315048,gold=0xc8964c,beam=0x413536
 const member=(X,Y,Z,w,h,d,a=0,c=green)=>k.stamp('box','metal',X,Y,Z,w,h,d,c,[0,0,a])
 k.ao(x,z,12.43,5.78)
 k.box(x,.18,z,8.3,.21,2.77,base)
 for(const s of faces){
   const X=x+s*3.34,Z=z+s*.86
   wall(k,X,.64,z,.68,.86,2.16,maroon)
   k.box(X,1.07,z,.98,.17,2.33,stone)
   k.box(X,.37,z,1.11,.21,2.38,stone)
   k.body(X,.61,z,1.01,1.11,2.32)
   member(x,1.28,Z,7.6,.17,.16)
   member(x,2.57,Z,5.78,.11,.16)
   for(let i=-4;i<=4;i++){
     const X=x+.925*i,H=i%2===0?1.28:2.57
     member(X,H,Z,.26,.27,.18)
     k.post(X,H,Z+s*.098,.052,.052,gold,0,[pi*.5,0,0])
     if(Math.abs(i)<4&&i%2!==0){
       member(X,1.94,Z,.082,1.23,.085)
       if(s===1)member(X,2.57,z,.1,.11,1.76)
     }
     if(i<4)member(X+.4625,1.925,Z,1.59,.103,.109,i%2===0?.948:-.948)
   }
   member(x,1.51,z+.379*s,7.42,.08,.078,0,beam)
   for(let i=-1;i<=1;i++){
     k.rod([x+1.85*i-.925,2.57,Z],[x+1.85*i+.925,2.57,z-.86*s],.028,green)
   }
   k.body(x,1.94,Z,7.5,1.38,.134)
 }
 for(let i=-12;i<=12;i++)wood(k,x+.302*i,1.37,z,.151,.17,1.63,0x794326)
 k.body(x,1.34,z,7.5,.28,1.77)
 k.body(x,2.58,z,5.74,.11,1.76)
 member(x,.432,z+1.31,1.98,.376,.26,0,beam)
 member(x,.451,z+1.452,1.83,.25,.038,0,gold)
 k.sign('铁路桁架桥模型',x,.451,z+1.486,1.76,.217,{base:'#bf8c4c',ink:'#37251e',border:false,glow:.79})
}

function survey(k,x,z){
 const brass=0xb68137,bronze=0x4e4033,red=0xb13a27
 k.ao(x,z,5.31,4.8)
 // Three oak tripod legs and instrument case with a leather handle.
 for(let i=0;i<3;i++){
   const a=i*pi*2/3+.44
   const dx=Math.sin(a),dz=Math.cos(a)
   for(const t of [-.06,.06])k.rod([x+.14*dx+t*dz,1.48,z+.14*dz-t*dx],[x+.63*dx,.41,z+.63*dz],.046,0x965e2c)
   k.rod([x+.44*dx,.87,z+.44*dz],[x+.78*dx,.09,z+.78*dz],.049,bronze)
 }
 k.post(x,1.47,z,.241,.142,bronze)
 k.post(x,1.56,z,.164,.046,brass)
 for(const s of faces){
   k.box(x,1.776,z+.14*s,.159,.36,.064,brass)
   k.post(x,1.84,z+.18*s,.093,.112,bronze,0,[pi/2,0,0])
 }
 k.post(x,1.934,z,.099,.66,bronze,0,[0,0,pi/2])
 k.post(x-.26,1.934,z,.138,.134,brass,0,[0,0,pi/2])
 k.post(x-.326,1.934,z,.098,.027,0x154056,0,[0,0,pi/2])
 k.post(x+.36,1.934,z,.078,.136,brass,0,[0,0,pi/2])
 k.body(x,1.05,z,.56,1.94,.53)
 wood(k,x+1.27,.359,z+.32,.79,.57,.49,0x7b4524)
 for(const s of faces){
   k.box(x+1.27+s*.234,.359,z+.32,.058,.584,.503,bronze)
   k.box(x+1.27+s*.131,.697,z+.32,.046,.104,.056,brass)
 }
 wood(k,x+1.27,.76,z+.32,.31,.057,.07)
 for(const s of faces){
   const X=x+3.81*s
   k.box(X,.134,z,.56,.121,.59,base)
   for(let i=0;i<12;i++)wood(k,X,.29+i*.193,z,.111,.198,.11,i%2?red:paper)
 }
}

function fieldwork(k,x){
 if(x<0)truss(k,x+21.2,17.06)
 else survey(k,x+22.5,16.7)
 // A quiet compass rose set into the paving, its north tick facing
 // the library. Keep the approach to the loggia unobstructed.
 const z=17.86
 k.disc(x,.085,z,11.69,.017,11.69,0x776153)
 k.disc(x,.094,z,11.29,.018,11.29,0xb39a7b)
 k.disc(x,.101,z,9.79,.018,9.79,0x897361)
 for(let i=0;i<32;i++){
   const a=i*pi/16,s=Math.sin(a),c=Math.cos(a)
   k.box(x+5.23*s,.107,z+5.23*c,i%4?.106:.233,.021,i%4?.363:.711,base,a)
   if(i%4)continue
   const r=i%8?2.86:4.37
   k.stamp('pediment','solid',x,.121,z,1.11,r,.019,i%8?0x6a5546:0xbca389,[pi/2,a,0,'YXZ'])
 }
 k.disc(x,.133,z,2.31,.026,2.31,0x574337)
 k.disc(x,.149,z,1.82,.022,1.82,0xd1ad75)
}

export function lectures(k,x,name){
 const front=2.24,w=28.67
 wall(k,x,5.81,-22.58,w,11.62,37.67,fire)
 k.body(x,5.81,-22.58,w,11.62,37.67)
 wall(k,x,8.94,-.75,w,5.76,5.98,fire)
 k.body(x,8.96,-.75,w,5.74,5.98,'bridge')
 roof(k,x,-19.62,29.6,43.72,11.62,4.68,fire,true,0x9e4328)
 k.ao(x,-15,82,70)
 for(const s of faces)wing(k,x+s*20.61,s)
 for(let i=0;i<6;i++){
   const X=x-14.24+i*5.696
   for(const s of faces)column(k,X+s*.225,front-.05,.85,4.05,.178)
   k.body(X,2.69,front,.8,4.24,.52)
   k.box(X,5.52,front-.54,.89,1.38,1.31,fire)
   k.box(X,8.96,front+.13,.61,5.14,.49,cream)
   k.box(X,7.04,front+.24,.78,.17,.59,stone)
   if(i<5)balcony(k,x,X+2.848,front)
 }
 for(const y of [6.48,7.33,11.64])k.box(x,y,front+.2,w,.19,.61,cream)
 k.box(x,.39,-.55,w,.86,6.89,0xc39c76)
 k.body(x,.39,-.55,w,.86,6.89)
 stair(k,x,3.14,21)
 reserve(k,x,16,65,25)
 square(k,x,16,65,25,0x9d9381)
 plaque(k,name,x,6.862,front+.674,6.15,1.63)
 for(let i=-3;i<=3;i++){
   sash(k,x+i*3.72,2.61,-41.46,2.41,6.94,i%3===1,pi)
   k.box(x+i*3.72,2.51,-41.56,2.92,.19,.49,cream)
 }
 for(const s of faces){
   seat(k,x+s*15,10)
   k.lamp(x+s*14,15,4.36,light,true)
   k.hedge(x+s*22.24,26,17.31,2.62,s===1)
   k.box(x+s*22.24,.24,24.59,17.87,.43,.25,base)
   k.tree(x+s*29.11,11,8.65,'leaf')
   k.tree(x+s*20.37,43,7.71,'gold')
   pave(k,x+s*20.58,31,45.28,4.23)
 }
 pave(k,x,42,7.9,31.4)
 bikes(k,x-21.18,18,6,true)
 fieldwork(k,x)
}

function dormitory(k,x,z){
 const red=0xac5840
 wall(k,x,6.51,z,56,13.02,26,red)
 k.body(x,6.51,z,56,13.02,26)
 roof(k,x,z,56,26,13,4.59,red,true,0xa74930)
 k.ao(x,z,81,57)
 // Flat-topped sash windows, pale string courses and a deep white
 // balcony distinguish the dormitory from the arched lecture-hall bays.
 const front=z+13
 for(const h of [.61,1.33,4.95,12.31,12.88])k.box(x,h,z,56.51,h<1?1.23:.24,26.49,cream)
 for(const s of faces){
   const X=x+s*22
   k.hall(X,z-23,12,20,3,brick,'old')
   for(let i=0;i<5;i++){
     for(let row=0;row<3;row++){
       const xx=x+s*(9.39+i*3.73),y=1.73+row*3.67
       windows(k,xx,y,front,1.94,2.28,Math.sin(923*xx+row*62.1)>.21,red,0)
       sash(k,x+s*28.04,y,z-9.7+4.82*i,2.16,2.28,row===i,s*pi*.5)
       k.box(x+s*28.15,y-.04,z-9.7+4.82*i,.41,.19,2.61,stone)
     }
   }
   k.post(x+s*25.99,6,front+.18,.123,12.28,0x71503f)
   k.post(x+s*18.41,15.42,z,.61,5.63,maroon)
   k.post(x+s*18.41,18.24,z,.76,.26,base)
 }
 for(let i=-3;i<=3;i++)for(let j=0;j<3;j++)sash(k,x+i*3.93,1.73+j*3.67,z-13.04,2,2.29,(i+j)%3===1,pi)
 wall(k,x,6.72,z+14.11,14.7,13.44,4.28,0x9b4a33)
 k.body(x,6.72,z+14.11,14.7,13.44,4.28)
 roof(k,x,z+9.61,14.7,13.29,13.44,3.28,red,false)
 const face=z+16.25
 gable(k,x,13.44,face+.18,14.72,3.32,.43,cream)
 gable(k,x,13.72,face+.39,11.56,2.62,.33,0xc8b394)
 for(const s of faces){
   k.box(x+s*3.68,15.31,face+.36,8.64,.27,.89,paper,[0,0,-s*.423])
   k.box(x+s*7.14,6.68,face+.17,.46,13.41,.64,cream)
 }
 for(const y of [4.21,8.12,12.93,13.33])k.box(x,y,face+.21,15.21,.23,.68,cream)
 for(let j=-1;j<=1;j++){
   windows(k,x+j*3.03,5.37,face,1.97,2.04,j!==0,red,j===0?.87:0)
   windows(k,x+j*3.03,9.11,face,1.86,2.59,j===0,red,0)
 }
 for(const s of faces)for(const j of [1.58,4.52])column(k,x+j*s,face+.28,4.71,3.21,.193,cream)
 doubleDoor(k,x,face+.17,.84,4.57,3.08)
 k.block(x,4.05,z+18.56,13,.52,5.24,paper,'bridge')
 for(const s of faces){
   k.box(x+s*5.23,2.16,z+20.65,.86,3.72,1.08,cream)
   k.body(x+s*5.23,2.16,z+20.65,.86,3.72,1.08)
   k.box(x+s*5.96,4.61,z+18.56,.57,.98,5.24,cream)
 }
 k.box(x,4.64,z+20.99,12.68,1.04,.47,cream)
 k.box(x,5.15,z+21.04,12.85,.14,.59,stone)
 plaque(k,'眷诚斋',x,4.57,z+21.39,5.8,1.31)
 k.box(x,.4,z+18.82,13,.84,5.45,stone)
 stair(k,x,z+21.82,13)
}
export function residence(k){
 const x=71,z=-177
 dormitory(k,x,z)
 reserve(k,x,z+29,57,23)
 square(k,x,z+29,57,23,0xa29682)
 pave(k,x,-126.31,9,20.85)
 bikes(k,x-25.44,-149,8,true)
 for(const side of faces){
   k.hedge(x+side*18.16,z+17.77,16,3.13,true)
   k.box(x+side*18.16,.24,z+19.37,16.42,.48,.33,base)
   seat(k,x+side*12.72,z+22)
   k.lamp(x+side*9.37,z+26,5.45,light,true)
   k.tree(x+side*25,z+17.71,6.62,'pine')
   k.tree(x+side*25.72,z+36.7,6.47,side===1?'gold':'leaf')
 }
}

// The library is an interpretation of the historic campus. A recessed
// portico terminates the approach axis. The paired reading-room windows
// retain mullions and stone arches at all viewing distances.
function clock(k,x,y,z){
 k.disc(x,y,z,2.44,.27,2.44,frame,0,[pi/2,0,0])
 k.disc(x,y,z+.15,2.19,.18,2.19,0xc69d5e,0,[pi/2,0,0])
 k.disc(x,y,z+.257,1.97,.108,1.97,0xffe8a1,1.04,[pi/2,0,0])
 for(let i=0;i<12;i++){
   const a=i*pi/6
   k.box(x+.858*Math.sin(a),y+.858*Math.cos(a),z+.32,i%3?.051:.081,i%3?.155:.232,.05,ink,[0,0,-a])
 }
 k.rod([x,y,z+.355],[x-.47,y+.36,z+.355],.057,frame)
 k.rod([x,y,z+.36],[x+.64,y+.51,z+.36],.037,frame)
 k.post(x,y,z+.366,.076,.09,maroon,0,[pi*.5,0,0])
}
export function library(k){
 const x=0,z=-175,front=-161,c=0x9c4934
 wall(k,x,6.21,z,69.4,12.42,28,c)
 k.body(x,6.21,z,69.4,12.42,28)
 roof(k,x,z,69.4,28,12.42,4.21,c,true)
 k.ao(x,z,114,63)
 for(const h of [.67,1.46,6.7,11.95,12.35])k.box(0,h,z,70,h<1?1.39:.22,28.6,h<1?base:cream)
 // Side reading rooms, corner pilasters and the chimneys on the ridge.
 for(const s of faces){
   for(let j=0;j<5;j++){
     const xx=s*(15.71+j*3.91)
     for(const row of [0,1]){
       windows(k,xx,1.92+row*5.19,front,2.41,3.2,(j+row+(s===1?1:0))%3!==0,c,1.19)
       sash(k,s*34.74,1.92+row*5.19,z-10.73+j*5.34,2.54,3.9,j===1||j===4,s*pi/2)
       k.box(s*34.89,1.82+row*5.19,z-10.73+j*5.34,.49,.16,2.96,stone)
     }
     if(j%2===0){
       wall(k,xx+s*1.88,6.71,front+.2,.68,10.31,.58,fire)
       k.box(xx+s*1.88,11.77,front+.32,.91,.27,.69,paper)
     }
   }
   for(const i of [17,30]){
     wall(k,s*i,16.46,z+.82,1.39,4.81,1.83,c)
     k.box(s*i,18.78,z+.82,1.65,.34,2.17,stone)
     for(const j of faces)k.post(s*i,19.23,z+.82+j*.46,.337,.68,maroon)
   }
   k.hedge(24.8*s,-157,17.9,3.04,true)
   k.box(24.8*s,.2,-155.37,18.31,.54,.26,base)
   k.lamp(18.7*s,-148,5.72,light,true)
   k.pool(s*19.87,-158.7,19,9.58,light,.42)
 }
 for(let i=-7;i<=7;i++)for(const row of [0,1]){
   sash(k,i*4.55,1.92+row*5.19,z-14.05,2.81,3.79,(row+i)%2===1,pi)
   k.box(i*4.55,1.87+row*5.19,z-14.18,3.22,.18,.44,stone)
 }
 const Z=-151.56
 // Six columns, leaving the entrance free instead of placing a support
 // on the centreline. Capital profile and dentil frieze cast real shadows.
 for(let i=-2.5;i<=2.5;i++){
   const xx=i*4.61
   column(k,xx,Z,1.33,10.71,.628,cream)
   k.body(xx,6.68,Z,1.39,10.71,1.39)
 }
 wall(k,0,5.98,-159.33,25,11.96,4.34,c)
 k.body(0,5.98,-159.33,25,11.96,4.34)
 for(let i=-2;i<=2;i++){
   const xx=i*4.61
   windows(k,xx,7.08,-157.16,3.28,2.42,Math.abs(i)===1,c,1.38)
   if(Math.abs(i)>1)windows(k,xx,1.93,-157.16,2.88,3.43,true,c,.88)
   else doubleDoor(k,xx,-157.07,1.35,3.82,4.41)
   k.box(xx,11.67,Z-1.43,1.08,.12,.63,0xffda95,0,1.42)
   k.pool(xx,Z-2.2,9.13,12,light,.51,1.43)
 }
 const mid=-155.67
 wall(k,0,13.32,mid,26.78,2.89,12.48,fire)
 k.body(0,13.32,mid,26.78,2.89,12.48,'bridge')
 for(const y of [12.04,12.46,14.42,14.95])k.box(0,y,mid,27.41,.39,13.29,y===14.95?paper:stone)
 for(let i=-20;i<=20;i++)k.box(i*.642,14.68,Z+2.581,.31,.36,.52,cream)
 plaque(k,'图 书 馆',0,13.42,Z+2.33,10.91,1.77)
 roof(k,0,-158.37,27.56,18.44,15.11,5.19,c)
 gable(k,0,15.09,-149.14,27.43,5.39,.51,cream)
 gable(k,0,15.63,-148.87,22.05,4.28,.36,0x994839)
 for(const s of faces){
   k.box(s*6.78,17.96,-149.12,15.44,.49,.86,paper,[0,0,-s*.371])
   k.box(s*5.61,17.82,-148.831,12.31,.21,.49,stone,[0,0,-s*.373])
   for(let j=0;j<6;j++)k.box(s*(2.06+1.05*j),16.16,-148.59,.33,.72-j*.078,.24,stone)
 }
 clock(k,0,17.31,-148.61)
 k.box(0,.67,-154.11,27.65,1.37,10.97,0xb9a786)
 k.body(0,.67,-154.11,27.65,1.37,10.97)
 stair(k,0,-148.51,26,8)
 reserve(k,0,-132.45,62,31)
 square(k,0,-132.45,62,31,0xa69782)
 for(const s of faces){
   k.hedge(22.12*s,-130,6.53,21.54,true)
   k.box(18.65*s,.23,-130,.29,.52,21.79,base)
   pave(k,46.64*s,-135.72,51.25,6)
   k.tree(s*27.42,-146,9.2,'gold')
   k.tree(s*29.82,-123.31,8.4,'leaf')
   for(let i=0;i<4;i++)k.box(s*(13.1+.47*i),.095,-132.45,i===0?.27:.12,.034,21.02,i%2?0xb98e64:base)
   seat(k,s*15.06,-142.18)
 }
}
