import {ink,paper,light,stone} from './campusKit.js'
const pi=Math.PI

export function seat(k,x,z,side=1,h=0){
  k.ao(x,z,4.85,2.17,h+.12)
  for(const end of [-1,1]){
    k.box(x+1.24*end,h+.37,z,.14,.65,.44,ink)
    k.box(x+1.24*end,h+.86,z-.34*side,.1,.72,.1,ink)
  }
  for(let i=-1;i<=1;i++){
    k.box(x,h+.66,z+i*.22,3.2,.1,.19,0x9b512e)
    k.box(x,h+1.05+i*.16,z-.36*side,3.2,.13,.09,0xb77142)
  }
}
// Parked bikes are real spokes, tyres and triangulated frames. All use
// the geometry batches shared by the map, independent of bike count.
export function bikes(k,x,z,n=5,vintage=false){
 for(let i=0;i<n;i++){
   const X=x+i*1.07
   const y=.1,shift=.25*Math.sin(i*66),Z=z+shift
   const c=vintage?0x394135:[0xecbb28,0x337290,0xf6a441,0xb44334,0x203857][i%5]
   k.ao(X,Z,1.32,3.24)
   for(const j of [-1,1]){
     k.stamp('tire','solid',X,y+.33,Z+j*.59,1,1,1,0x1a2435,pi/2)
     for(let s=0;s<4;s++){
       const a=s*pi*.25,r=.28
       k.rod([X,y+.33+Math.sin(a)*r,Z+j*.59+Math.cos(a)*r],[X,y+.33-Math.sin(a)*r,Z+j*.59-Math.cos(a)*r],.009,0x9fa0a2)
     }
   }
   const rod=(a,b,d=.031,mat=c)=>k.rod([X,a[0]+y,a[1]+Z],[X,b[0]+y,b[1]+Z],d,mat)
   rod([.33,-.59],[.27,0]);rod([.33,-.59],[.8,-.2])
   rod([.27,0],[.81,-.2]);rod([.27,0],[.82,.39]);rod([.81,-.2],[.7,.41])
   rod([.33,.59],[1.04,.33]);rod([.72,-.18],[.97,-.22],.024,ink)
   k.box(X,y+.99,Z-.24,.18,.08,.29,ink)
   k.box(X,y+1.07,Z+.34,.62,.055,.07,ink)
   if(!vintage)k.box(X,y+.81,Z+.61,.42,.26,.34,c)
 }
}
export function grove(k,x,z,amount,gap,style='leaf',height=8){
 for(let i=0;i<amount;i++)k.tree(x+(k.rng()-.5)*1.53,z-i*gap,height+k.rng()*3,style)
}
export function stair(k,x,z,width,steps=5){
 for(let i=0;i<steps;i++){
   const h=(steps-i)*.16
   k.box(x,h*.5,z+i*.58,width+i*.48,h,.66,i%2?0xbeb197:0xc7baa2)
   k.box(x,h,z+i*.58+.3,width+i*.48,.03,.035,stone)
 }
 k.body(x,steps*.04,z+steps*.17,width,steps*.08,steps*.42)
}
export function entrance(k,x,z,w=10,base=.8){
 k.box(x,base+1.62,z,w,3.27,.27,0x202e40)
 for(const j of [-1,0,1]){
   const X=x+j*w*.31
   for(const side of [-1,1]){
     k.box(X+side*w*.071,base+1.27,z+.17,w*.126,2.37,.12,0x274b6a)
     k.box(X+side*.17,base+1.28,z+.29,.055,.65,.09,paper)
     k.box(X+side*w*.149,base+1.42,z+.23,.14,2.95,.19,0x969397)
   }
   k.box(X,base+2.85,z+.18,w*.274,.45,.12,light,0,1.64)
   k.pool(X,z+1.77,8,7,light,.68,base+.05)
 }
}
export function square(k,x,z,w,d,c=0x9d9893){
 k.box(x,.018,z,w,.108,d,c)
 for(const side of [-1,1]){
   k.box(x+side*(w/2-.8),.081,z,.26,.035,d,0x55505a)
   k.box(x,.084,z+side*(d/2-.8),w,.033,.26,0x55505a)
 }
}
export function zebra(k,x,z,w=12){
 for(let i=0;i<11;i++)k.box(x+(i-5)*w*.09,.104,z,w*.049,.015,3.3,0xd9d8d0)
}
