import {ink,light} from './campusKit.js'
import {entrance,seat,bikes,square} from './campusLife.js'
const pi=Math.PI,pearl=0xd8dcdb,slate=0x3a5368,greyPipe=0x899ba8,brass=0xbe9158,steel=0x637f94
const sides=[-1,1]
export function metal(k,x,y,z,w,h,d,c,angle=0){
 k.stamp('box',k.materials.metal?'metal':'solid',x,y,z,w,h,d,c,angle)
}
export function glass(k,x,y,z,w,h,d,angle=0,c=0x6eb3cd){
 k.stamp('box','eastGlass',x,y,z,w,h,d,c,angle)
}
const foliage=[0x4f854a,0x759343,0x3a7251]
// A planter always comes with a seat edge or a drainage lip, whether
// it is planted on top of a teaching wing or along the lower promenade.
export function bed(k,x,y,z,w,d,bloom=0){
 const L=Math.max(w,d),along=w>d
 k.box(x,y+.31,z,w,.6,d,0x798993)
 k.box(x,y+.6,z,w+.21,.115,d+.21,0xc9bfab)
 k.box(x,y+.7,z,w-.15,.16,d-.15,0x365830)
 for(let j=0;j<L/1.48;j++){
   const t=j*1.48+.65-L*.5,shift=Math.sin(j*3.3)*.52
   const xx=x+(along?t:shift),zz=z+(along?shift:t)
   const tint=foliage[j%3]
   k.stamp('plane','crown',xx,y+1.13,zz,2.81,1.65,1,tint,[.66,j*.83,.19,'YXZ'],1.25)
   k.stamp('plane','crown',xx,y+1.19,zz,2.55,2.23,1,foliage[(j+1)%3],[-1.37,j*.46,.31,'YXZ'],1.26)
   if(bloom)for(const a of sides){
     k.stamp('plane','crown',xx+a*.45,y+1.63,zz-.19,.77,.62,1,a<0?bloom:0xe2bf57,[.28,j*.33,.1,'YXZ'],1.63)
   }
 }
}
function deck(k,x,y,z,w,d){
 k.box(x,y-.24,z,w,.48,d,pearl)
 k.box(x,y+.045,z,w-.49,.09,d-.49,0x6d8173)
 for(const s of sides){
   k.box(x+s*(w*.5-.18),y+.33,z,.34,.68,d,0xb5c1c6)
   k.box(x,y+.33,z+s*(d*.5-.18),w,.68,.34,0xb5c1c6)
   k.box(x,y-.58,z+s*d*.5,w,.11,.22,0xffdeb5,0,1.21)
   k.box(x+s*w*.5,y-.58,z,.22,.11,d,0xffdeb5,0,1.21)
 }
}
function pavilion(k,x,z,w,d,h,c,y=0,spacing=5.7,trim=pearl){
 k.block(x,y+h*.5,z,w,h,d,c)
 if(!y)k.ao(x,z,w*1.51,d*1.69)
 for(const s of sides){
   k.stamp('plane',trim===pearl?'atrium':'glass',x,y+h*.5,z+s*(d*.5+.04),w-.24,h-.27,1,c,s<0?pi:0)
   k.stamp('plane',spacing<4?'atrium':'glass',x+s*(w*.5+.04),y+h*.5,z,d-.24,h-.27,1,c,s*pi/2)
   for(const a of [true,false]){
     const L=a?w:d
     const n=Math.round(L/spacing)
     for(let i=0;i<=n;i++){
       const q=L*(i/n-.5)
       const xx=a?x+q:x+s*(w*.5+.26),zz=a?z+s*(d*.5+.26):z+q
       const thick=trim===brass?.66:.54
       metal(k,xx,y+h*.5,zz,a?.28:thick,h+.13,a?thick:.28,trim)
     }
   }
 }
 for(let i=8;i<h-1;i+=8)metal(k,x,y+i,z,w+.86,trim===pearl?.27:.34,d+.86,trim)
 k.box(x,y+h-.14,z,w+.88,.32,d+.88,pearl)
 k.box(x,y+.25,z,w+.39,.48,d+.39,slate)
 return y+h
}
// Corner towers set back above planted transfer floors. Each floor group
// has a different external rhythm to the east and west elevations.
function tower(k,x,z,w,d,base,levels,n,r){
 const facade=[0x293f59,0x5d6b76,0x345666,0x5c6b7b][n%4]
 const trim=[pearl,0xc89f6c,0xe2cab0,steel][n%4]
 let y=base
 const tiers=levels>12?[6,5,levels-11]:[Math.floor(levels*.62),Math.ceil(levels*.38)]
 let cx=x,cz=z
 for(let j=0;j<tiers.length;j++){
   const h=tiers[j]*4
   const H=pavilion(k,cx,cz,w,d,h,facade,y,3.7,trim)
   const edge=n%2===0?1:-1
   for(const s of sides){
     const cX=cx+s*(w*.5-.95)
     metal(k,cX,y+h*.5,cz+edge*(d*.5+.3),1.62,h,.78,pearl)
     if(j<2)k.box(cX+.58*s,y+h*.5,cz+edge*(d*.5+.75),.081,h-.38,.15,0xffdb9d,0,1.1)
     const off=n%2?1:-1
     if(n===1||n===2||n===4||n===5){
       // Recessed balconies and guards on the residential elevations.
       const X=cx+s*(w*.5+.61),Z=cz+off*d*.18
       for(let f=1;f<tiers[j];f++){
         k.box(X,y+4*f,Z,1.34,.21,d*.52,pearl)
         glass(k,X+.56*s,y+4*f+.57,Z,.11,1.1,d*.52)
         metal(k,X+.58*s,y+4*f+1.08,Z,.097,.069,d*.52,brass)
       }
       for(let b=-2;b<=2;b++)metal(k,X,y+h*.5,Z+d*b*.13,1.3,h,.14,trim)
     }
   }
   if(j<tiers.length-1){
     const margin=n%2?5.2:6.3
     const dir=n%2?1:-1
     k.box(cx,H+.13,cz,w+1.4,.38,d+1.56,pearl)
     const tz=cz+dir*(d-margin)*.5
     k.box(cx,H-.45,cz+dir*(d*.5+.43),w,.16,.33,light,0,1.39)
     bed(k,cx,H+.28,tz,w*.71,margin*.42)
     for(const side of [-1,0,1])k.tree(cx+side*w*.264,tz,3.19+r()*1.31,'leaf',H+.91)
     k.box(cx,H+.8,tz+dir*margin*.49,w+.33,1.32,.15,0xa7c3c6)
     d-=margin;cz-=dir*margin*.5
     if(j){
       cx+=n%2?1.93:-1.93
       w-=4
     }
   }
   y=H+.26
 }
 const H=y+.58
 deck(k,cx,H,cz,w+1.03,d+1.04)
 // Compact screened plant rooms, rooftop vents and aviation markers.
 const cooling=n%3===0
 k.box(cx,H+1.63,cz,w*.58,3.27,d*.45,slate)
 const height=cooling?5.08:4.13
 k.body(cx,H+height*.5,cz,w*.58,height,d*.45)
 if(cooling){
   // Dry coolers and maintenance aisle on the research towers.
   const radius=Math.min(w*.093,d*.087)
   for(const side of sides)for(const loc of sides){
     const X=cx+w*.133*side,Z=cz+d*.112*loc
     k.post(X,H+3.94,Z,radius,1.41,0x9cabb2)
     k.post(X,H+4.71,Z,radius*.94,.18,pearl)
     k.post(X,H+4.83,Z,radius*.82,.14,0x243143)
     for(let j=0;j<5;j++){
       const a=pi*j*.4
       k.box(X+.42*radius*Math.sin(a),H+4.93,Z+.42*radius*Math.cos(a),radius*.26,.064,radius*.69,steel,a+.22)
     }
     k.post(X,H+5.01,Z,radius*.21,.23,greyPipe)
     k.post(cx+side*w*.24,H+3.62,Z,.21,.84,brass)
     metal(k,cx+side*w*.196,H+4.08,Z,w*.105,.36,.36,brass)
   }
   for(const side of sides){
     const X=cx+side*w*.048
     metal(k,X,H+4.32,cz,.086,.12,d*.431,pearl)
     for(let j=-2;j<=2;j++)metal(k,X,H+3.81,cz+j*d*.1,.099,1.07,.099,pearl)
   }
 }else for(let j=-1;j<=1;j++){
   const x=cx+w*.176*j
   metal(k,x,H+3.49,cz,w*.163,.19,d*.42,steel)
   for(let m=-1;m<=1;m++){
     const z=cz+d*.131*m
     metal(k,x,H+3.77,z,w*.159,.16,d*.123,0x174065,[.049,0,0])
     metal(k,x,H+3.865,z,.048,.058,d*.123,greyPipe,[.049,0,0])
     metal(k,x,H+3.865,z,w*.158,.056,.048,0x627990)
   }
 }
 // Condenser return duct, paired valve risers and a short service mast.
 const px=cx-w*.364
 metal(k,px,H+.59,cz,1.34,.86,d*.57,greyPipe)
 for(const s of sides){
   metal(k,px+1.31,H+.56,cz+s*d*.18,3.03,.84,1.09,greyPipe)
   k.post(px,H+1.06,cz+s*d*.27,.34,1.96,steel)
 }
 if(n%2===0){
   metal(k,cx+w*.29,H+3.55,cz,.12,7.03,.12,pearl)
   k.box(cx+w*.29,H+6.92,cz,.19,.23,.19,0xff3c21,0,2.73)
 }
 for(let i=0;i<7;i++)metal(k,cx,H+.28+i*.48,cz,w*.59,.15,d*.49,steel)
 for(let i=0;i<4;i++){
   const X=cx+Math.min(w*.18,6.8)*(2*i/3-1)
   k.box(X,H+.78,cz+d*.34,2.86,1.47,2.69,0x9caeb5)
   k.post(X,H+1.56,cz+d*.34,1.11,.15,ink)
 }
 for(const s of sides){
   const X=cx+s*w*.43,Z=cz+s*d*.43
   k.post(X,H+.75,Z,.063,1.5,slate)
   k.post(X,H+1.48,Z,.13,.23,0xff4319,3.2)
 }
}
// Open pedestrian court. A long academic bridge projects above the
// classrooms and cafes. Its zone underneath is deliberately flyable.
function teaching(k,A,s,r){
 const x=s*83
 const grey=s<0?0xc5b49c:0xb9c6cc,clay=s<0?0x927155:0x81929d
 const level=s<0?19.5:16.7
 const dept=s<0?'教学中心':'实验中心',en=s<0?'C    TEACHING':'D   LABORATORIES'
 const blocks=[
   // x, z, width, depth, height, pilotis
   [108,124,43,66,16,0],[62,145,49,23,16,0],[62,94,49,24,level,0],
   [48,119.8,20,27.2,level-5,5],[108,34,43,64,16,0],
   [64,54,45,24,level+3,0],[63,13,47,21,16,0],[52,32.4,22,17.6,11,5]
 ]
 for(let i=0;i<blocks.length;i++){
   const [X,z,w,d,h,y]=blocks[i]
   const top=pavilion(k,X*s,z,w,d,h,i%3?grey:clay,y,6.2,i%3?pearl:0xd29d69)
   if(y){
     for(const sign of sides)for(const dx of sides){
       const u=X*s+dx*(w/2-1.6),v=z+sign*(d/2-1.9)
       k.post(u,y/2,v,.37,y,0xcccfc5)
       k.body(u,y/2,v,.6,y,.6)
       k.pool(u,v,12,12,0xffcb8b,.35)
     }
     k.box(X*s,y,z,w+.94,.6,d+1.2,0x664631)
     for(let j=0;j<4;j++)k.box(X*s,y-.34,z+(j-1.5)*3.31,w*.94,.12,.16,light,0,1.47)
   }
   deck(k,X*s,top+.42,z,w+1,d+.69)
   if(i===0||i===4)continue
   const shade=i%2?0x669451:0x4f7044
   k.box(X*s,top+.54,z,w*.85,.21,d*.68,shade)
   for(let j=0;j<3;j++)k.tree(X*s+(j-1)*w*.32,z-3.9+r()*5,3.83+r()*2.48,'leaf',top+.59)
   if(i===1||i===5){
     for(let b=-3;b<=3;b++){
       const xx=s*(X+b*5.36)
       metal(k,xx,top+1.65,z+7.08,.15,2.7,.14,0xb09a7c)
     }
     for(let b=0;b<6;b++)metal(k,X*s,top+3.06,z+4.69+b*.57,36,.13,.33,0xbcb9af)
   }
 }
 tower(k,105*s,128,32,43,16.4,s<0?13:17,s<0?4:5,r)
 tower(k,107*s,31,35,49,16.4,s<0?17:11,s<0?3:6,r)
 for(const z of [120,33]){
   square(k,72*s,z,42,24,0x8f8d88)
   k.disc(s*72,.29,z,13,.52,13,0xcabd9f)
   k.disc(s*72,.56,z,12,.23,12,0x416341)
   k.tree(s*72,z,10.2,z>50?'pink':'leaf',.53)
   for(const a of sides){
     seat(k,72*s,z+a*7.62,-a)
     k.pool(72*s,z+a*5.1,17,11,light,.43)
   }
 }
 for(const z of [157,66,24]){
   const cx=(z===24?78:61)*s
   if(z!==24)square(k,cx,z+5.31,61,10.9,0x9fa6ad)
   entrance(k,cx,z+.38,z===24?8:12,.13)
   metal(k,cx,4.28,z+1.9,16,.26,4.58,0x8295ab)
   k.box(cx,4.13,z+4.21,16,.093,.13,0xffe0ac,0,2)
 }
 A.label(s<0?'学生二餐厅':'学生一餐厅',63*s,10.51,157.63,21,4.21,0,0xfff2d5,'STUDENT DINING')
 metal(k,63*s,10.51,157.37,22,4.55,.28,0x193451)
 A.label(dept,s*36.9,11.74,125.6,17.82,3.54,-s*pi/2,0xfff2d5,en)
 metal(k,s*37.28,11.74,125.6,.56,3.96,18.22,0x193451)
 k.road(x,74.2,105,10,'path')
 bikes(k,84*s-4,70.6,7)
 bikes(k,102*s,162,5)
 // Low, lit lengths of timber canopy frame each of the street corners.
 for(const z of [145,90,48,13]){
   const x=s*(z===145||z===90?35.4:38.1)
   k.box(x,4.58,z,6,.5,17,0x90734d)
   k.box(x-s*2.92,4.34,z,.14,.11,17,0xffaf58,0,1.34)
   for(const a of sides)k.post(x-s*1.98,2.25,z+a*6.96,.19,4.51,slate)
   k.pool(x-s*1.22,z,11,23,light,.49)
 }
}

function readingRoom(k,A,x,z,w,d,h){
 k.block(x,h*.5,z,w,h,d,0x79533e)
 const add=(px,pz,dx,dz)=>{
   const L=Math.hypot(dx,dz)
   const H=Math.round(h/4.15)*4.15
   A.quad([px,0,pz],[px+dx,0,pz+dz],[px+dx,h,pz+dz],[px,h,pz],pearl,6,[0,0,L,0,L,H,0,H])
   const n=Math.max(4,Math.round(L/3.46))
   for(let j=0;j<=n;j++){
     const u=px+dx*j/n,v=pz+dz*j/n
     metal(k,u,h*.5,v,.174,h,.174,0xbcb8b3)
   }
 }
 for(const a of sides){
   add(x-w/2,z+(d/2+.08)*a,w,0)
   add(x+(w/2+.08)*a,z-d/2,0,d)
 }
 k.ao(x,z,w*1.4,d*1.4)
}
function library(k,A,r){
 const x=-84,z=-194
 // Wrapped silver blades fold up above a two-storey reading gallery at
 // the street corner. Sheared lower edge presents the open book facade.
 readingRoom(k,A,x,z,80,63,20.8)
 A.cladding({x,z,width:92,depth:75,radius:6.8,top:21.31,kind:1,tint:0xd6e6eb,
   base:(u,v)=>4.98+9.5*(u/92+v/75+.84)*.55,
   wave:(d,u,v)=>.69*Math.cos(d*14*Math.PI)+.38*Math.sin(u*.061+v*.044+d*4.7),folds:28})
 for(const s of sides){
   k.box(x+s*41.7,21.34,z,5,.27,64,pearl)
   k.box(x,21.34,z+s*32.7,83,.27,4,pearl)
 }
 deck(k,x,21.53,z,86,69)
 k.box(x,21.65,z,80,.17,63,0x527b4c)
 // Two outdoor reading terraces, overlooking both skywalks.
 k.box(-68,21.73,z,8,.16,62,0x978675)
 k.box(x,21.74,-177,80,.16,6,0x978675)
 k.box(-56,21.75,-193,14,.15,19,0x899398)
 tower(k,-99.7,-202,33.6,37.2,21.8,15,0,r)
 for(const s of sides){
   bed(k,-55.8+s*5.56,21.84,-193,2.5,18,0xcc5346)
   for(let j=0;j<4;j++){
     const Z=-201+j*5.42
     metal(k,-55.8+s*4.91,24,Z,.19,4.26,.19,brass)
   }
 }
 for(let j=0;j<20;j++)metal(k,-55.8,26.19,-202.3+j*.93,13,.17,.48,0xaf865d)
 k.box(-55.8,25.97,-193.2,.15,.12,18.1,light,0,1.44)
 for(let j=0;j<9;j++)k.tree(-119+j*8.4,-166+r()*2,3.81+r()*2.91,j%4?'leaf':'pink',21.76)
 for(let j=0;j<6;j++)k.tree(-47.7,-214+j*9.5,4.88+r()*1.86,'leaf',21.76)
 for(const a of sides){
   seat(k,-62.1,-193+a*6,-a,21.88)
   k.pool(-54.5,-193+a*6.3,18,13,light,.52,21.94)
 }
 // A stepped forecourt, a south porch and a reading bench.
 square(k,-84,-152.14,92,21,0xb5a998)
 square(k,-39,-198.8,13.5,72.4,0xa39f94)
 k.box(-84,.35,-158,58,.69,10.2,0xaeacaa)
 for(let j=0;j<4;j++){
   k.box(-84,.67-j*.16,-152.8+j*.56,62+j*.67,.18,.61,0xd6cdb9)
   k.box(-84,.73-j*.16,-152.5+j*.56,62+j*.67,.04,.056,light,0,1.22)
 }
 for(let i=0;i<11;i++){
   const X=-123.1+7.8*i
   k.post(X,4.84,-158.6,.31,9.74,0xdfd2b8)
   k.box(X,7.94,-156.6,8,.18,1.1,0xd4bb82)
   k.pool(X,-157.8,17,21,0xffc76a,.46,.82)
 }
 for(let i=0;i<9;i++){
   const Z=-221.51+i*6.9
   k.post(-40.52,5.44,Z,.34,10.9,pearl)
   k.pool(-40.4,Z,12,11,0xffc987,.63)
 }
 entrance(k,-84,-162.12,22,.77)
 k.box(-84,6.08,-157.75,33.21,.53,11.3,0xb5a285)
 k.box(-84,5.88,-151.97,33,.15,.18,0xffd794,0,1.67)
 // Individual large-scale lettering on a bronze mounting plate.
 metal(k,-80,14.48,-155.37,27.4,5.32,.46,0x27445a)
 A.label('智慧图书馆',-80,14.51,-155,25.34,5.03,0,0xfff4dc,'A    LIBRARY')
 metal(k,-36.52,16.72,-208.8,.77,4.13,20.88,0x21384a)
 A.label('图书馆',-36.03,16.73,-208.8,20.03,4.01,pi*.5,0xffefd7,'SWJTU   LIBRARY')
 // A set of fan-like reading fins makes a transition from the public
 // stairs to the glass gallery at the south-east corner.
 for(let j=0;j<8;j++){
   const z=-165.8-j*2.42
   const x=-40.91+1.54*Math.sin(j*.44)
   const h=12.97-.34*j
   metal(k,x,h*.5,z,5.27,h,.22,j%2?brass:0xaf9269,.36+j*.041)
   k.box(x+2.18,h*.5,z-.96,.13,h,.17,0xffe2a1,0,.86)
   metal(k,-37.82+j*.01,h,z,3.44,.37,2.46,steel)
   k.box(-36.13,h-.22,z,.13,.096,2.41,0xffc993,0,1.38)
 }
 for(const q of [-172,-207]){
   bed(k,-34,.1,q,2.13,9.44,0xe15c36)
   seat(k,-33,q-6.7,1)
 }
 for(const j of [-1,0,1]){
   const x=-54.17+5.13*j
   k.box(x,3.39,-156.74,4.63,.39,3.61,brass)
   k.post(x,1.79,-157.51,.17,3.14,ink)
   k.box(x,3.23,-154.94,4.62,.14,.19,light,0,1.28)
   seat(k,x,-155.62)
 }
 for(const s of sides){
   bed(k,-84+29*s,.12,-148,23,3.08,0xce7067)
   seat(k,-84+s*29,-145.53)
 }
 bikes(k,-118,-144.1,7)
}
// B and E share a monolithic envelope under a residential tower but
// differ in section, shell and front plaza. B folds over the foyer.
// E is etched with small points of light and dips toward a colonnade.
function culture(k,A,s,r){
 const hall=s<0,cx=s*68,cz=-38,top=hall?23.5:21.5
 const W=59,D=66
 k.block(cx,top*.5,cz,W-13,top,D-13,0x355a72)
 for(const a of sides){
   k.stamp('plane','atrium',cx,6.1,cz+a*(D*.5-6.41),W-13,11.9,1,slate,a<0?pi:0)
   k.stamp('plane','atrium',cx+a*(W*.5-6.41),6.1,cz,D-13,11.9,1,slate,a*pi*.5)
 }
 const off=hall?2.14:0
 A.cladding({x:cx,z:cz,width:W,depth:D,radius:hall?7:10,top,kind:hall?3:2,
   tint:hall?0xe4ece9:0xadcce7,folds:4,
   base:(u,v)=>hall?7.78+1.41*Math.sin(v*.079+u*.071)+u*.049:5.3+5.78*Math.exp(-(((v-6)/13)**2)),
   wave:(t,u,v)=>off*(t-.28)+1.03*Math.sin(v*.069+u*.055+t*.65)})
 deck(k,cx,top+.04,cz,W-6,D-7)
 k.box(cx,top+.21,cz,W-11,.31,D-11,0x83919c)
 for(let j=-2;j<=2;j++){
   const x=cx+5.6*j
   k.box(x,top+.67,cz,5.21,.72,33,0x526475)
   for(const a of sides){
     const z=cz+8.24*a
     glass(k,x,top+1.11,z,4.98,.23,15.9,0,0xb1cccc)
     metal(k,x,top+1.03,z,.071,.16,16.12,pearl)
   }
 }
 for(let j=-2;j<=2;j++)for(const a of sides)
   k.tree(cx+6.24*j,cz+23.28*a,3.63+r()*2.91,'leaf',top+.33)
 for(let i=0;i<7;i++){
   const z=cz-25+i*8.21
   const x=cx-26.43*s
   k.rod([x,0,z],[x+s*.61,10.61,z+1.94],.34,pearl)
   k.rod([x,0,z],[x-s*.5,10.11,z-2.01],.27,pearl)
   k.pool(x-s,z,16,12,0xffba6f,.45)
 }
 square(k,s*39,cz,16,71,0x797d87)
 for(let i=-1;i<2;i++){
   const z=cz+14.6*i
   if(i!==-1)bed(k,s*34,.1,z,2.6,9.23,hall?0xdc5457:0xffffd8)
 }
 const title=hall?'学生会堂':'体育中心',en=hall?'B    AUDITORIUM':'E    SPORTS CENTRE'
 const tx=cx-31.85*s
 metal(k,tx,15.92,cz+8,.62,3.82,19.91,0x1f3e57)
 A.label(title,tx-s*.43,15.95,cz+8,19,3.74,-s*pi/2,0xfff9e3,en)
 // The high wing behind the civic volume is deliberately narrower.
 k.box(113*s,.34,cz,34,.68,69,0xbac4cb)
 pavilion(k,s*113,cz,32,61,16,0x5c696b,0,5.9,pearl)
 deck(k,s*113,16.31,cz,33,62)
 tower(k,s*113,cz+6,25,32,16.6,hall?12:16,hall?2:1,r)
 for(let j=-2;j<=2;j++)k.tree(s*113+j*5.7,-63,4.21+r()*1.66,'leaf',16.39)
}
function research(k,A,r){
 const tone=0x547686
 // An F-shaped arrangement of smaller service blocks surrounds a
 // separate courtyard and addresses the subway interchange to the east.
 const units=[
   [49,-175,27,45,16],[90,-165,55,25,12],[110,-202,38,44,17],
   [75.55,-218,28.16,15,16],[49,-211,23,26,21]
 ]
 for(let i=0;i<units.length;i++){
   const [x,z,w,d,h]=units[i]
   pavilion(k,x,z,w,d,h,tone,0,i===1?3.34:5.9,i===0?brass:pearl)
   deck(k,x,h+.21,z,w+1,d+1)
   if(i===2)continue
   k.box(x,h+.37,z,w*.84,.19,d*.76,0x50754b)
   for(const s of sides){
     k.tree(x+s*w*.31,z-d*.24,3.88+r()*2.77,'leaf',h+.47)
     k.tree(x+s*w*.31,z+d*.24,3.78+r()*2.11,'leaf',h+.47)
   }
   for(let j=0;j<4;j++){
     const zz=z+1.74*j-3
     k.box(x,h+.83,zz,w*.4,.34,1.64,0x263f4f,[.22,0,0])
     for(const a of sides)k.box(x+a*w*.19,h+.57,zz,.19,.51,.42,steel)
   }
 }
 tower(k,109,-204,33,38,17.4,12,7,r)
 const tint=0x26445d
 metal(k,43.91,11.68,-151.81,14.6,3.88,.44,tint)
 A.label('科研楼',43.91,11.71,-151.47,14.14,3.34,0,0xfff9de,'F    RESEARCH')
 entrance(k,50,-151.95,12,.13)
 k.box(50,4.17,-150.9,16.7,.32,4.15,pearl)
 k.box(50,3.93,-148.8,16.7,.11,.13,0xffe9d6,0,1.6)
 square(k,83,-145,94,15,0x9e9c98)
 square(k,77,-194,28,32,0x988e89)
 k.disc(77,.56,-195,16,.76,16,pearl)
 k.disc(77,.97,-195,15.3,.25,15.3,0x496944)
 k.tree(77,-195,12.81,'pink',1.04)
 k.lights(77,-194,19,27,14,3.7,light)
 bed(k,82,.12,-144,42,4.32,0xcc6354)
 bikes(k,107,-142,7)
}
export function buildings(k,A,r){
 for(const s of sides){
   teaching(k,A,s,r)
   culture(k,A,s,r)
 }
 library(k,A,r)
 research(k,A,r)
}
