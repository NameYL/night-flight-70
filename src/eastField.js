import {stadium} from './campusDetails.js'
import {metal,glass,bed} from './eastBuildings.js'
import {light,blue} from './campusKit.js'
import {square} from './campusLife.js'

const Z=-360,F=19.15,grey=0xb5c5cb,cream=0xe4e0d1,stone=0x8995a1,navy=0x214763
const pi=Math.PI,sides=[-1,1]
function terrace(k,A,s){
 for(let j=0;j<5;j++){
   const x=s*(53.23+j*1.37),y=F+.35+j*.88
   k.box(x,y,Z,1.42,1.16,85.7,0x91a1ad)
   k.body(x,y+.41,Z,1.37,1.79,85.7)
   for(let n=-31;n<=31;n++){
     const z=Z+n*1.35
     if(!(n%11)){
       k.box(x-s*.32,y+.61,z,.69,.21,1.35,cream)
       k.box(x+s*.31,y+.76,z,.67,.43,1.35,cream)
       if(j===0)k.box(x-s*.81,y+.34,z,.4,.54,1.36,cream)
       continue
     }
     const alt=(j+Math.round((n+33)/4)+32)%5
     const color=alt<2?(s>0?0x007f9a:0x13599d):alt===2?0xc7c9bc:0x284865
     k.box(x,y+.65,z,.84,.21,1.21,color)
     k.box(x+s*.38,y+.97,z,.16,.73,1.21,color,[0,0,-s*.094])
   }
 }
 // Tubular cantilevers support a sail-shaped canopy. Profiled panels
 // share edge points to avoid cracks at the low approach to the field.
 const roof=(u,v)=>[s*(47.39+16.84*u),F+10.51-1.95*u+.69*Math.sin(v*pi)+1.12*Math.cos(v*pi)*Math.sin(u*pi),Z-46+92*v]
 const beam=(u,v,d=.47)=>{const p=roof(u,v);p[1]-=d;return p}
 for(let i=0;i<18;i++){
   const v=i/18,b=(i+1)/18
   for(let j=0;j<6;j++){
     const u=j/6,w=(j+1)/6
     A.quad(roof(u,v),roof(w,v),roof(w,b),roof(u,b),j===3?0x789cb9:0xbccad2,5)
     const plate=roof((u+w)*.5,(v+b)*.5)
     k.body(plate[0],plate[1]-.18,plate[2],16.84/6,.67,92/18)
   }
   for(const u of [0,1])A.quad(roof(u,v),roof(u,b),beam(u,b),beam(u,v),0xe7d9be,5)
   k.rod(beam(0,v,.32),beam(0,b,.32),.063,0xffdfaa,1.35)
   if(!(i%2)){
     const [x,y,z]=roof(.85,v)
     const mast=[61.8*s,F,z]
     const tip=[62.4*s,y+2.31,z]
     k.rod(mast,tip,.22,stone)
     k.body(62.01*s,(tip[1]+F)*.5,z,.62,tip[1]-F,.43)
     k.rod(tip,roof(0,v),.067,grey)
     k.rod([61.8*s,F+4.67,z],beam(.39,v),.17,grey)
     for(let j=0;j<5;j++)k.rod(beam(j/5,v),beam((j+1)/5,v),.19,grey)
     k.rod(beam(.17,v,.52),beam(.84,v,.52),.066,light,1.16)
     k.pool(54*s,z,17,12,0xffebb8,.37,F+.56)
   }
 }
 for(const v of [0,1]){
   for(let i=0;i<6;i++){
     const u=i/6,w=(i+1)/6
     A.quad(roof(u,v),roof(w,v),beam(w,v),beam(u,v),0x8998aa,5)
   }
 }
 k.body(s*61.8,F+2.32,Z,.69,4.64,86)
 k.box(61.8*s,F+2.32,Z,.66,4.64,86,navy)
 // Open field access at each stair, with flush luminous edge panels.
 for(let j=-3;j<3;j++){
   const z=Z+(j+.5)*14.85
   k.box(51.6*s,F+1.22,z,.28,1.3,12.6,navy)
   k.box(51.6*s,F+1.93,z,.46,.086,12.81,0xd8e4ec,0,.87)
   A.label(j%2?'SWJTU':'1896',51.4*s,F+1.24,z,6.64,1.16,-s*pi/2,j%2?0xc7ecff:0xffce77)
 }
 for(const a of sides){
   const x=48*s,z=Z+a*68.27
   for(let j=0;j<4;j++){
     const X=x+s*j*2.36
     metal(k,X,F+4.76,z,.16,9.58,.15,cream)
     const corner=F+9.4-j*.31
     const cloth=j%2?0x268acc:0xc9473d
     for(let i=0;i<4;i++){
       const top=u=>[X+.31*u,corner-.093*u,z+1.97*u]
       const base=u=>[X+.42*u,corner-1.15-.063*u,z+1.91*u]
       A.quad(top(i/4),base(i/4),base((i+1)/4),top((i+1)/4),cloth,5.32,
         [i/4,1,i/4,0,(i+1)/4,0,(i+1)/4,1])
     }
   }
 }
}
function scoreboard(k,A){
 const x=-6,z=-454
 k.block(x,F+10.37,z,34,8.66,1.22,0x172936)
 for(const s of sides){
   k.box(x,F+10.39+s*4.31,z,34.5,.21,1.36,cream)
   k.box(x,F+10.39+s*3.87,z+.69,33.47,.1,.12,0x5cdcff,0,1.48)
   k.box(x+s*16.83,F+10.4,z,.29,8.6,1.41,cream)
   k.block(x+s*11,F+3.28,z,1.07,6.56,1.45,0x637783)
   for(const p of sides){
     k.rod([x+s*11,F+.28,z-4.17],[x+s*(11+4.59*p),F+8.3,z],.17,steel)
     k.rod([x+s*11,F+2.13,z],[x+s*(11+4.59*p),F+6.1,z],.16,steel)
   }
 }
 for(let j=0;j<31;j++){
   const u=x-15.3+j*1.02
   k.box(u,F+7.81,z+.73,.66,.18+.38*Math.sin(j*.57)**2,.19,j%3?0x5796cd:0xff9d65,0,1.13)
 }
 A.label('西南交通大学',x,F+10.77,z+.85,27.8,5.18,0,0xfff0ce,'SWJTU   ATHLETICS')
}
const steel=0x536981
function undercroft(k,A){
 // Four sheltered sports blocks carry the deck and leave a continuous
 // columned arcade along the north-south axis.
 k.block(0,F-1.31,Z,131,2.62,200,0xced2c1,'bridge')
 square(k,0,Z,148,223,0x7b8990)
 k.road(0,Z,23,216,'path')
 for(const s of sides){
   k.box(65.29*s,F+.61,Z,.37,1.34,200,0x68828a)
   k.box(65.29*s,F+1.32,Z,.4,.16,200,0xedebd0)
   for(const a of sides){
     const z=Z+a*53
     const x=s*38.8
     k.block(x,6.62,z,28,13.21,78,0x3b4e5d)
     k.stamp('plane','glass',x-s*14.06,6.28,z,77,12.11,1,0x718584,-s*pi/2)
     k.stamp('plane','glass',x,6.28,z+a*39.06,27.2,12.11,1,0x718584,a<0?pi:0)
     k.box(x,13.96,z,31,2.98,79,0x8b9ba4)
     k.box(x,12.38,z,31.2,.18,79.2,0xffd3a0,0,1.22)
     k.pool(s*23,z,25,77,light,.49)
     bed(k,s*19,.1,z,2.1,44)
   }
   for(let j=0;j<9;j++){
     const z=Z-96+j*24
     for(const u of [21.62,58.72]){
       const x=u*s
       k.block(x,7.31,z,1.91,14.62,2.36,0x9ca7a5)
       k.box(x,1.38,z,2.26,2.74,2.73,0x575e64)
       for(const t of sides)k.rod([x,9.38,z],[x+t*5.78,16.05,z],.54,cream)
     }
     k.box(0,15.78,z,130.3,1.68,2.36,0x838b91)
     for(const x of [8.4,54.3])k.box(x*s,15.42,z+12,.22,.18,23.73,0xffdf9d,0,1.73)
     k.pool(14*s,z,24,21,0xffdd9f,.4)
   }
   for(const a of sides){
     // Enclosed end stair and glazed lift, with a footbridge to campus.
     const x=s*47.62,z=Z+a*104.5
     k.block(x,10.76,z,12,21.51,9,slate)
     k.stamp('plane','glass',x,10.7,z+4.61*a,11.47,20.77,1,0x354859,a<0?pi:0)
     k.box(x,21.5,z,12.91,.6,10.41,cream)
     k.box(x,21.07,z,12.51,.21,10.01,blue,0,1.2)
     for(const m of sides){
       k.box(x+5.33*m,10.44,z+4.76*a,.16,20.49,.22,0xffd58c,0,1.16)
       k.box(x+6.04*m,10.53,z,.34,20.99,9.22,cream)
     }
     if(a>0){
       k.block(x,13.14,-239.2,7,1.39,29,0x4b6f86,'bridge')
       for(const m of sides){
         glass(k,x+m*3.37,14.42,-239.2,.12,1.14,29)
         k.box(x+m*3.37,15.03,-239.2,.16,.11,29,0xffdfb6,0,1.2)
       }
     }
   }
   for(let j=0;j<32;j++){
     const x=65.3*s,z=Z-96+j*6.18
     k.box(x,F-2.13,z,.78,.49,5.96,navy)
     k.box(x,F-1.33,z,.84,1.05,5.96,0xb5c7cd)
     k.box(x,F-.57,z,.88,.13,6.04,cyan,0,1.23)
   }
 }
 for(const a of sides){
   k.box(0,F+1.02,Z+a*98.62,130,.14,.2,cream)
   glass(k,0,F+.63,Z+a*98.62,130,1.14,.12)
   k.box(0,F-1.37,Z+a*100.2,131,2.42,.42,0x526677)
   k.box(0,F-.43,Z+a*100.44,131,.11,.23,0x8be0ff,0,1.51)
   k.box(0,F-2.41,Z+a*100.44,131,.12,.23,0xffe0b4,0,1.37)
 }
 k.box(0,F-1.48,-259.28,25,2.32,.72,0x17436a)
 A.label('空中田径场',0,F-1.5,-258.85,15.3,2.35,0,0xd4f5ff)
}
const slate=0x42576b,cyan=0x78dbff

// Narrow runways and sand pits fill the residual strips between the
// regulation pitch and the inner rail, outside the active running lanes.
function jump(k){
 for(const s of sides){
   const x=s>0?33:-31.64,w=s>0?3.58:2.38
   const pit=Z+39*s
   k.box(x,F+.36,Z,w,.13,69,0x96523d)
   k.box(x,F+.36,pit,w+.29,.13,9.33,0x563c2d)
   k.box(x,F+.44,pit,w-.21,.12,8.96,0xc8a774)
   for(const edge of sides)k.box(x+edge*w*.421,F+.44,Z,.102,.036,69,0xf9eee0)
   k.box(x,F+.45,Z+s*32,w*.81,.05,.46,cream)
   k.box(x,F+.45,Z+s*32.36,w*.81,.04,.16,0xf96d3e)
   for(let j=0;j<20;j++){
     const z=Z+s*(34.48+j*.44)
     k.box(x+s*(w*.5+.36),F+.42,z,j%4?.29:.61,.058,.121,cream)
   }
 }
 for(const s of sides){
   const x=-35,z=Z+s*13
   k.box(x,F+.49,z,2.26,.32,11.35,navy)
   const body=s>0?0xc4452a:0x2675a8
   for(let j=0;j<8;j++){
     k.box(x,F+.97,z+(j-3.5)*1.32,.86,.37,1.07,body)
     k.box(x-.35,F+1.41,z+(j-3.5)*1.32,.27,.97,1.07,body,[0,0,.19])
   }
   for(const a of [-1,0,1]){
     metal(k,x-1.16,F+1.41,z+a*5.42,.13,2.11,.16,grey)
     k.rod([x-1.16,F+2.41,z+a*5.42],[x+.46,F+3.08,z+a*5.42],.074,cream)
   }
   glass(k,x-1.07,F+1.6,z,.16,2.04,11.02)
   k.box(x-.38,F+2.77,z,1.79,.13,11.16,0x7993a0,[0,0,.38])
   k.box(x+.86,F+3.08,z,.93,.19,11.16,cream)
   k.box(x+1.34,F+2.98,z,.13,.31,11.13,body)
   k.body(x,F+1.7,z,2.28,2.81,10.84)
 }
 // Low mobile barriers and rolled jump mats at the two ends.
 for(const s of sides){
   const x=s*12,z=Z+68*s
   k.box(x,F+.63,z,7.71,.71,4.44,0x164c81)
   k.box(x,F+1.08,z,7.88,.28,4.48,0x3980a2)
   for(const q of sides){
     metal(k,x+q*3.12,F+1.65,z-1.7*s,.13,2.86,.13,cream)
     k.box(x+q*3.12,F+.58,z-1.7*s,.89,.17,1.49,0x8f554b)
   }
   k.box(x,F+2.79,z-1.7*s,6.41,.071,.083,0xf5c861)
   k.body(x,F+.87,z,7.82,.87,4.32)
 }
}


// Side courts are visible when banking north of the stadium. Paint and
// arcs sit on the slab rather than sharing its depth. Hoop supports,
// bleachers and raised lights read from the lower campus lane as well.
function courts(k,A){
 const white=0xe9f3da,field=0x266965,clay=0xa15335
 const stripe=(x,z,w,d)=>k.box(x,.208,z,w,.029,d,white,0,.74)
 const ring=(x,z,r,a=0,b=2*pi)=>A.arc(x,z,r-.05,r+.05,.226,.226,a,b,white,0,.74)
 square(k,113,-341.64,45.7,82,0x8a9089)
 for(const x of [102.92,123.21])for(const z of [-360.2,-323.5]){
   k.box(x,.104,z,19.6,.088,34.6,field)
   k.box(x,.153,z,15,.063,28,clay)
   stripe(x,z,15.13,.102)
   ring(x,z,1.82)
   for(const s of sides){
     const rim=z+s*12.3
     stripe(x,z+s*14,15.04,.106)
     stripe(x+s*7.49,z,.104,28)
     k.box(x,.175,z+s*11.07,4.83,.044,5.81,0x277b7c)
     stripe(x,z+s*8.15,4.92,.108)
     for(const q of sides)stripe(x+q*2.44,z+s*11.05,.111,5.86)
     ring(x,z+s*8.15,1.79)
     const start=s===1?pi*.5:-pi*.5
     ring(x,rim,6.76,start,start+pi)
     for(const q of sides)stripe(x+q*6.75,z+s*13.16,.103,1.75)
     const back=z+s*15
     metal(k,x,1.54,back,.27,2.82,.32,navy)
     k.box(x,.65,back,.78,1.12,.77,0x284878)
     k.rod([x,2.69,back],[x,3.7,rim+s*.51],.103,navy)
     k.body(x,1.71,back,.43,3.04,.42)
     glass(k,x,3.7,rim+s*.47,2.06,1.23,.11,0xcbebf8)
     for(const q of sides){
       k.box(x,3.7+q*.62,rim+s*.46,2.11,.065,.148,cream)
       k.box(x+q*1.01,3.69,rim+s*.46,.066,1.28,.154,cream)
     }
     k.stamp('tire','light',x,3.21,rim,1.1,1.1,1.06,0xf77333,[pi*.5,0,0],1.02)
     for(let i=0;i<8;i++){
       const a=i*pi*.25
       k.rod([x+.34*Math.sin(a),3.18,rim+.34*Math.cos(a)],[x+.21*Math.sin(a),2.83,rim+.21*Math.cos(a)],.014,cream)
     }
   }
 }
 for(const s of sides){
   const x=113+s*21.1
   for(let j=0;j<4;j++){
     const z=-376+j*23.27
     k.post(x,4.32,z,.125,8.64,steel)
     k.body(x,4.4,z,.34,8.8,.34)
     k.box(x,8.71,z,.45,.73,2.35,navy)
     k.box(x-s*.26,8.61,z,.13,.51,2.17,0xffefc9,0,2.13)
     k.pool(x-s*8.81,z,27,30,0xffe1ac,.64,.248)
   }
 }
 k.road(114,-298,66,5,'path')
 k.road(115,-386,67,5,'path')
}

export function airfield(k,A){
 undercroft(k,A)
 stadium(k,0,Z,F)
 k.body(0,F+.17,Z,101,.42,187,'bridge')
 for(const s of sides)terrace(k,A,s)
 scoreboard(k,A)
 jump(k)
 courts(k,A)
}
