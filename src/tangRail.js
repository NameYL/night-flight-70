// Railway edge of the historical reconstruction. The buildings, sidings
// and low goods platform compress a station into the existing flight area.
import {oldWorks} from './tangWorks.js'
import {pave,reserve} from './tangPaths.js'
import {grove} from './campusLife.js'
import {light,ink,stone,paper,rng} from './campusKit.js'
import {movingTrain} from './campusDetails.js'
import {faces,cream,base,wood,wall,tile,roof,windows,sash,doubleDoor} from './tangArchitecture.js'

const pi=Math.PI,steel=0x353d3e,steelWarm=0x6b4a3c,red=0xa3341e
const metal=(k,x,y,z,w,h,d,c=steel,rot=0)=>k.stamp('box','metal',x,y,z,w,h,d,c,rot)

function truck(k,x,z,c){
 k.ao(x,z,4.2,5.4,.691)
 wood(k,x,1.23,z,1.91,.21,3.11,0x975331)
 for(const s of faces){
   for(const j of faces)k.post(x+s*.91,.956,z+j*1.12,.34,.176,ink,0,[0,0,pi/2])
   metal(k,x+s*.78,1.64,z-1.54,.073,.81,.091)
 }
 metal(k,x,2.07,z-1.54,1.66,.081,.081)
 wood(k,x,1.74,z-.68,1.71,.81,1.35,c)
 wood(k,x+.12,1.83,z+.76,1.42,1.03,1.24,0x9e6842)
 wood(k,x,2.28,z-.66,1.16,.26,.72,0x442521)
 for(const j of faces){
   metal(k,x+j*.52,1.74,z-.68,.091,.824,1.374)
   metal(k,x+.12,1.86+.28*j,z+.76,1.46,.092,1.29)
 }
}

function semaphore(k,x,z,clear){
 k.box(x,.26,z,1.34,.68,1.26,base)
 k.post(x,3.74,z,.13,7.38,cream)
 k.post(x,1.43,z,.19,2.21,ink)
 k.body(x,3.79,z,.49,7.52,.56)
 for(let i=0;i<7;i++)k.post(x,2.69+.67*i,z,.144,.31,red)
 const a=clear?-.486:0
 const bar=(r,l,d,c)=>metal(k,x+r*Math.cos(a),6.52+r*Math.sin(a),z+.19,l,.48,d,c,[0,0,a])
 bar(1.46,3.2,.17,red);bar(2.28,.53,.195,cream)
 k.post(x-.31,6.61,z,.58,.54,steel,0,[pi*.5,0,0])
 k.post(x-.31,6.61,z,.32,.59,clear?0x65ff95:0xff3117,2.38,[pi*.5,0,0])
 for(let i=0;i<2;i++)metal(k,x-.22+.49*i,3.53,z-.3,.053,6.71,.052)
 for(let i=0;i<14;i++)metal(k,x,1.47+i*.39,z-.3,.52,.053,.041)
 k.pool(x,z,5,7,light,.16)
}

function shelter(k,x,z,n){
 // Paired triangular timber brackets cantilever over the waiting area.
 const len=(n-1)*6.42+4.1
 for(const s of faces){
   metal(k,x+s*2.31,6.47,z,4.91,.17,len,0x434646,[0,0,-s*.245])
   metal(k,x+s*4.68,5.93,z,.19,.27,len,steelWarm)
   for(let j=0;j<4;j++)metal(k,x+s*(.71+j*1.09),6.99-j*.269,z,.072,.13,len,0x69726c)
 }
 metal(k,x,7.17,z,.51,.16,len+.13,0x696a64)
 k.body(x,6.45,z,9.19,1.2,len,'bridge')
 for(let j=0;j<n;j++){
   const Z=z+6.42*(j-(n-1)/2)
   k.post(x,3.31,Z,.172,5.73,steel)
   k.post(x,1.19,Z,.31,1.17,steelWarm)
   k.body(x,3.31,Z,.38,5.73,.38)
   wood(k,x,5.78,Z,9.37,.33,.19)
   for(const s of faces){
     k.rod([x,3.57,Z],[x+s*3.19,5.74,Z],.114,steel)
     k.rod([x,7,Z],[x+s*4.66,5.76,Z],.132,steelWarm)
     metal(k,x+s*2.1,6.02,Z,.121,.48,.14)
   }
   k.post(x-3.36,5.48,Z,.056,.63,ink)
   k.post(x-3.36,5.13,Z,.271,.34,0xffc466,1.71)
   k.post(x-3.36,5.34,Z,.41,.09,steel)
   k.pool(x-3.36,Z,11,10,light,.36,.71)
   k.ao(x,Z,11,9,.69)
   if(j!==0){
     for(const s of faces){
       metal(k,x-.59,.96,Z-3.22+s*1.41,.56,.56,.11)
       metal(k,x-.33,1.43,Z-3.22+s*1.41,.087,1.14,.12)
     }
     for(let a=-1;a<=1;a++){
       wood(k,x-.57+a*.21,1.24,Z-3.22,.19,.132,3.63,0xa86032)
       wood(k,x-.339,1.69+a*.17,Z-3.22,.098,.144,3.63,0x915031)
     }
   }
 }
}

function siding(k){
 const x=181,z=-55,len=348
 k.box(x,.046,z,4.74,.16,len,0x605452)
 for(let i=0;i<len;i+=1.55)wood(k,x,.181,z-len/2+i,3.63,.19,.38,0x453730)
 for(const s of faces){
   const end=z+s*len/2
   metal(k,x+s*1.1,.352,z,.15,.23,len,0x9d978c)
   // Cubic turnout from the straight siding into the passenger line.
   const knot=(j,dx=0,y=.09)=>{
     const u=j/27
     return [x+12*u*u*(3-2*u)+dx,y,end+s*j*1.61]
   }
   for(let j=0;j<27;j++){
     k.path(knot(j),knot(j+1),4.61,.16,0x615555)
     wood(k,...knot(j,0,.21),3.59,.22,.36,0x493937,s*.374*Math.sin(pi*j/27))
     for(const dx of [-1.1,1.1])k.path(knot(j,dx,.36),knot(j+1,dx,.36),.165,.239,0x918c83)
   }
 }
 for(let j=0;j<4;j++){
   const Z=-82-j*12.51
   metal(k,x,1.38,Z,3.62,.48,11.94,steel)
   metal(k,x,2.34,Z,3.72,1.59,11.37,j%2?0x613926:0x604a35)
   for(const s of faces){
     for(let n=-4;n<=4;n++)metal(k,x+s*1.89,2.37,Z+1.36*n,.18,1.84,.15)
     for(const d of faces)k.post(x+s*1.29,.91,Z+d*4.76,.53,.6,ink,0,[0,0,pi*.5])
     metal(k,x+s*1.88,3.24,Z,.16,.08,11.93)
   }
   k.body(x,1.83,Z,3.93,3.31,11.93)
   // Broken anthracite silhouettes in the open gondolas.
   for(let t=-3;t<=3;t++)k.stamp('leaf','solid',x+.27*Math.sin(t),3.08,Z+1.44*t,3.63,1.52+.49*Math.sin(t+1),3.62,0x25242a,t)
   k.ao(x,Z,8.4,21,.21)
 }
}
function telegraph(k){
 for(let z=-433;z<307;z+=31){
   wood(k,187.89,3.28,z,.236,6.64,.236)
   wood(k,187.89,6.41,z,2.85,.171,.21)
   for(const dx of [-1.21,-.45,.45,1.21])k.post(187.89+dx,6.68,z,.091,.34,cream)
   if(z>276)continue
   for(const i of [-1,1]){
     const point=j=>[187.89+i*1.21,6.74-Math.sin(j*pi/4)*.73,z+j*7.75]
     for(let j=0;j<4;j++)k.rod(point(j),point(j+1),.018,0x433928)
   }
 }
}
function tower(k,x,z){
 for(const s of faces){
   for(const t of faces){
     const dx=s*3.28,dz=t*3.28
     k.box(x+dx,.64,z+dz,1.64,1.43,1.64,base)
     metal(k,x+dx,7.79,z+dz,.46,14.31,.46)
     k.body(x+dx,7.79,z+dz,.49,15,.49)
     for(let j=0;j<2;j++){
       k.rod([x+dx,1.5+j*6.53,z+dz],[x-dx,7.98+j*6.53,z+dz],.101,steel)
       k.rod([x+dx,1.5+j*6.53,z+dz],[x+dx,7.98+j*6.53,z-dz],.101,steel)
     }
   }
 }
 k.box(x,14.71,z,10.53,.48,10.53,steel)
 k.post(x,7.61,z,.59,14.48,steelWarm)
 k.disc(x,18.83,z,9.62,7.64,9.62,0xa1583b)
 for(let j=0;j<6;j++)k.disc(x,15.21+1.45*j,z,9.89,.18,9.89,steel)
 k.stamp('pine','solid',x,23.77,z,11.51,2.41,11.51,0x354648)
 k.post(x,24.81,z,.61,1.22,steel)
 k.body(x,18.87,z,9.75,8.92,9.75)
 for(const side of faces)metal(k,x+side*.61,10.82,z+5.33,.098,21.41,.098)
 for(let i=0;i<=30;i++)metal(k,x,.27+i*.69,z+5.38,1.27,.06,.09)
 k.ao(x,z,23,23)
}

function stationBuilding(k){
 const x=225.5,z=-8
 wall(k,x,4.83,z,15,9.72,75,0x975036)
 k.body(x,4.83,z,15,9.72,75)
 roof(k,x,z,15,75,9.72,3.81,0x975036,false,0x604134)
 for(const y of [1,4.87,9.5])k.box(x,y,z,15.39,y===1?1.13:.28,75.37,stone)
 for(const s of faces){
   for(let i=0;i<14;i++){
     const Z=z-34.07+i*5.23
     sash(k,x+s*7.54,1.61,Z,3.1,2.67,i%4===0,s*pi/2)
     sash(k,x+s*7.54,5.73,Z,2.61,2.81,i%3!==0,s*pi/2)
     k.box(x+s*7.69,1.57,Z,.39,.134,3.71,paper)
     k.box(x+s*7.69,5.61,Z,.39,.134,3.22,paper)
     wall(k,x+s*7.56,4.87,Z-2.48,.41,9.3,.48,0x874232)
   }
   windows(k,x+s*4.12,1.49,z+37.5,2.61,2.21,true,0x975036,.74)
 }
 for(let i=-1;i<=1;i++)windows(k,x+i*4.12,5.68,z+37.5,2.61,2.18,i===0,0x975036,.71)
 doubleDoor(k,x,z+37.51,.47,3.35,3.81)
 k.box(x,.21,z+38.22,5.54,.45,2.41,stone)
 k.ao(x,z,33,93)
}

function stationBoard(k){
 const x=206.71,z=-20.04
 for(const j of faces){
   wood(k,x+j*3.77,2.74,z,.261,4.57,.27)
   k.box(x+j*3.77,1.01,z,.51,.93,.5,base)
 }
 wood(k,x,3.79,z,7.61,2.47,.27)
 k.sign('唐 山',x,4.13,z+.16,7.24,1.59,{base:'#ede2b6',ink:'#282f2f',border:false,glow:.76})
 k.sign('TANGSHAN',x,3.03,z+.16,7.24,.59,{base:'#393126',ink:'#dac394',border:false,glow:.94,font:'Georgia,serif'})
 tile(k,x,5.14,z,8.34,.22,.98,0x534438)
 k.ao(x,z,12.62,4.55,.71)
}

function industries(k){
 const r=rng(1921)
 for(const [x,z,w,d,h] of [[275,121,54,66,2],[275,45,65,41,1],[294,-26,85,42,2],
   [283,-145,64,51,2],[280,-219,70,47,2],[287,-315,76,49,1],[278,-411,89,31,2]]){
   k.hall(x,z,w,d,h,0x865043,'old')
   if(d<47)continue
   k.post(x+5,25,z+d*.5,2.83,50,0x914731)
   for(let i=0;i<4;i++)k.post(x+5,49.02-i*3.8,z+d*.5,2.94,2.41,stone)
 }
 // Clerestory roofs along the carriage sheds.
 for(let i=0;i<4;i++){
   const x=254.31+i*18.17,z=-81
   wall(k,x,4.11,z,17.95,8.23,49,0x7a4532)
   k.body(x,4.11,z,17.95,8.23,49)
   roof(k,x,z,17.94,48.92,8.23,3.54,0x895043,false,0x604137)
   metal(k,x,3.61,z+24.62,9.1,7.17,.27,steel)
   for(let j=-2;j<=2;j++)sash(k,x+j*1.43,4.53,z+24.78,1.34,1.84,i===1)
   for(let j=-3;j<=3;j++)sash(k,x-9.02,2.14,z+j*6.64,3.59,4.53,r()>.61,-pi/2)
   for(let j=-3;j<=3;j++)metal(k,x,11.72,z+j*6.44,2.53,1,3.64)
 }
}

export function railway(k){
 movingTrain(k,193,true)
 siding(k)
 telegraph(k)
 semaphore(k,184.55,4.21,true)
 semaphore(k,198.23,-66.81,false)
 semaphore(k,184.29,84.42,false)
 tower(k,152,-73)
 k.box(193,.006,-110,9.1,.12,970,0x6d6354)
 k.box(207.51,.26,-6,19.53,.75,108,0x806e5d)
 k.box(198.86,.66,-6,.25,.048,108,0xffdb92)
 k.box(198.11,.62,-6,.76,.16,108,stone)
 for(let n=0;n<11;n++){
   const Z=-55+n*9.96
   k.box(207.79,.655,Z,18.43,.029,.096,0x5f5348)
   k.box(197.78,.39,Z,1.56,.74,.62,base)
   if(n%2===0)k.rod([198.28,.64,Z-.5],[197.55,.18,Z-.5],.089,steel)
 }
 for(let j=0;j<4;j++){
   k.box(207.51,.44-j*.12,48.45+j*.57,19.51,.25,.61,stone)
   k.box(207.51,.44-j*.12,-60.45-j*.57,19.51,.25,.61,stone)
 }
 reserve(k,239,-87,9.2,584)
 k.road(239,-87,9.2,584)
 pave(k,217.31,58,36.79,6.5)
 pave(k,221,-110,35,7)
 pave(k,205.35,53,8.96,11.02)
 pave(k,218.31,-86.7,7,53.24)
 pave(k,213.61,-64,12.86,7.51)
 stationBuilding(k)
 stationBoard(k)
 truck(k,205.51,-10.38,0x6c462c)
 truck(k,204.11,-7.11,0x495844)
 shelter(k,209,-42.79,5)
 shelter(k,209,30.44,5)
 for(const Z of [-17.43,4.82,12.31])k.lamp(215.82,Z,5.65,light,true)
 grove(k,207,181,11,10.83,'gold',8)
 grove(k,207,-78,15,12.48,'gold',8)
 grove(k,231,192,14,10.41,'leaf',9)
 grove(k,231,-75,19,9.75,'leaf',9)
 industries(k)
 oldWorks(k)
}
