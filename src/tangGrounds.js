import {pave,reserve} from './tangPaths.js'
import {seat,stair} from './campusLife.js'
import {ink,light,stone} from './campusKit.js'
import {wall,roof,windows,doubleDoor,faces,cream,base,plaque,passage,arc} from './tangArchitecture.js'

const pi=Math.PI,tau=2*pi
function lane(k,x,z,w,d,c=0xa18b71,priority=5){
 pave(k,x,z,w,d,c,priority)
}
function line(k,x,z,w,d,c,y=.078){
 k.box(x,y,z,w,.02,d,c)
}
function avenue(k){
 // The main gravel axis predates road lane markings. Each set of curb
 // returns stops before a crossing or the edge of the round courtyard.
 lane(k,0,46,24,327,0xad9984,40)
 for(const [a,b] of [[-104,-67],[-43,27],[35,51],[65,144],[158,205]]){
   for(const s of faces){
     const z=(a+b)/2
     k.box(11.83*s,.091,z,.34,.23,b-a,0xb2997d)
     line(k,10.96*s,z,.125,b-a,0x624733)
     line(k,10.58*s,z,.05,b-a,0x816046)
   }
 }
 for(const s of faces){
   lane(k,27*s,21,9.11,248,0xb7a38a,9)
   for(const z of [-92,-70,-39,-13,12,43,73,96,119,138,171,193]){
     const height=(z===171||z===193)?4.24:5.11
     k.lamp(11.3*s,z,height,light,true)
   }
   for(const [a,b] of [[-100,-63],[-44,24],[37,48],[69,138],[162,201]]){
     const n=Math.max(1,Math.round((b-a)/11.4))
     for(let i=0;i<n;i++){
       const z=a+(i+.43)*(b-a)/n
       k.tree(16.61*s,z,9.51+1.65*Math.sin(i*.721+z),i%4===0?'leaf':'gold')
       if(z<145)k.hedge(19.81*s,z,2.81,(b-a)/n-2.33,i%2===0)
     }
     if(a<145){
       k.box(21.21*s,.17,(a+b)/2,.25,.44,b-a,base)
       k.box(21.21*s,.43,(a+b)/2,.31,.14,b-a,stone)
     }
   }
   for(const z of [-76,-23,10,90,185]){
     k.box(14.93*s,.062,z,5.69,.064,3.72,0x967d68)
     seat(k,14.86*s,z-.13,z>0?-1:1)
   }
   for(let j=0;j<3;j++){
     k.hedge(s*15.64,161.1+j*13.51,3.31,8.34,true)
   }
 }
}

function crosswalks(k){
 lane(k,-46.5,58,431,13,0x806756,21)
 lane(k,-46.5,-110,431,14,0x806756,21)
 lane(k,-42,-55,311,7,0xa59880,20)
 lane(k,-9,-93,342,7,0x957861,20)
 lane(k,0,31,70,4.11,0x9a8368,20)
 lane(k,-2,132,307,7,0x978168,20)
 for(const s of faces){
   lane(k,s*111,-44,7.3,365)
   lane(k,s*65,-203,128,6.8)
   lane(k,s*139.58,33,6,119)
   for(let i=0;i<13;i++){
     const z=-195.52+i*26.2
     if(Math.abs(z+110)>9&&Math.abs(z-58)>9)k.lamp(s*115.67,z,4.56,light,true)
   }
   for(let j=0;j<5;j++){
     const x=s*(28.67+j*29.63)
     k.lamp(x,65.51,4.86,light,true)
     k.lamp(x,-102.06,4.54,light,true)
     k.lamp(x,-59.2,4.24,light,true)
   }
 }
 reserve(k,171,-44,13.4,531)
 reserve(k,-48.85,214,426.3,15)
 k.stamp('box','asphalt',171,.014,-44,13.4,.08,531,0x46474c)
 k.stamp('box','asphalt',-48.85,.014,214,426.3,.08,15,0x46474c)
 for(const [a,b] of [[-309,-117.3],[-102.8,51.2],[64.8,206.5]])k.box(164.44,.089,(a+b)/2,.34,.12,b-a,stone)
 for(const [a,b] of [[-262,-196.76],[-189.14,-12.1],[12.1,164.22]])k.box((a+b)/2,.089,206.68,b-a,.12,.34,stone)
 k.box(177.56,.089,-44,.34,.12,531,stone)
 k.box(-42.15,.089,221.34,439.7,.12,.34,stone)
 for(let i=-302;i<211;i+=9)line(k,171,i,.157,3.46,0xb39968)
 for(let i=-255;i<169;i+=9)line(k,i,214,3.44,.16,0xb39968)
 k.lights(171,-39,16,449,26,6,0xffb344,true)
 lane(k,-192.95,59,7.25,319)
 lane(k,-68,-283,8.12,163)
 lane(k,72,-283,9.16,155)
 lane(k,-3,-228,231,5)
 lane(k,-2,-269.62,129,8)
 lane(k,0,-315,9,27)
 lane(k,-8,-308.2,179,6.2)
}

function courtyard(k){
 const z=-55
 for(const [i,d] of [29.41,25.54,24.21,19,16.31,8.79,7.65].entries()){
   k.disc(0,.093+i*.015,z,d,.037,d,[0x7d604b,0xbca690,0xb09d85,0x856950,0xa69682,0x715441,0xb69c77][i])
 }
 for(let i=0;i<32;i++){
   const a=i*pi/16
   k.box(13.21*Math.sin(a),.121,z+13.21*Math.cos(a),i%4?.14:.32,.021,1.81,0xd0b696,a)
 }
 for(let i=0;i<3;i++){
   const width=2.74-.58*i
   k.box(0,.49+i*.53,z,width,.59,width,0x837970)
   k.box(0,.75+i*.53,z,width+.056,.084,width+.056,stone)
 }
 k.body(0,.97,z,2.65,1.78,2.65)
 k.post(0,3.32,z,.178,3.45,ink)
 k.body(0,3.41,z,.41,3.5,.41)
 for(const [Y,R] of [[1.89,.42],[2.11,.34],[2.24,.27],[4.48,.23],[4.74,.27]])k.post(0,Y,z,R,.15,0x443e3a)
 for(const side of faces){
   k.box(0,1.45,z+side*.8,.61,.59,.08,0x594b40)
   k.rod([0,4.2,z],[side*1.62,4.67,z],.081,ink)
   k.rod([0,4.65,z],[side*1.62,4.65,z],.071,ink)
   k.post(side*1.62,4.94,z,.25,.53,light,2.16)
   k.stamp('pine','solid',side*1.62,5.32,z,.78,.41,.78,ink)
   k.stamp('volute','solid',side*1.34,4.07,z,.89,1.12,1.15,ink)
 }
 k.post(0,5.31,z,.31,.68,light,2.15)
 k.stamp('pine','solid',0,5.88,z,.95,.5,.95,ink)
 k.pool(0,z,13,15,light,.44,.233)
}

function veranda(k,x,z,len){
 // A continuous sheltered crossing links the two old courtyard wings.
 const count=Math.max(3,Math.round(len/5.51)),step=len/count
 for(let i=0;i<=count;i++){
   const u=x-len*.5+step*i
   for(const j of faces){
     wall(k,u,2.06,z+j*1.76,.51,4.18,.55,0x924531)
     k.body(u,2.06,z+j*1.76,.49,4.15,.52)
     k.box(u,2.97,z+j*1.76,.72,.24,.71,cream)
     if(i===count)continue
     passage(k,u+step*.5,3.07,z+j*1.76,(step-.51)*.5,1.14,4.43,.49,0xa34734,5)
     arc(k,u+step*.5,3.07,z+j*1.76,(step-.52)*.5,1.12,.68,stone,true)
   }
   if(i<count&&i%2===0){
     k.post(u+step*.5,3.86,z,.22,.42,light,1.54)
     k.pool(u+step*.5,z,11,9,light,.45)
   }
 }
 k.box(x,4.45,z,len+.86,.33,4.81,stone)
 roof(k,x,z,len+.64,4.84,4.61,1.42,0x713922,true)
 lane(k,x,z,len+2,4.72,0x9e886e,19)
}
function courtyardGarden(k,x,z){
 // Split the long expanse behind the two lecture halls into a series of
 // paired parterres with diagonal walks and a carved stone centrepiece.
 const at=(i,r,y)=>[x+r*Math.sin(i*pi/16),y,z+r*Math.cos(i*pi/16)]
 k.disc(x,.028,z,14.7,.15,14.72,0xb6a18a)
 k.disc(x,.077,z,9.65,.083,9.65,0x82674d)
 k.disc(x,.26,z,8.41,.45,8.41,0x755137)
 k.disc(x,.54,z,8.66,.16,8.66,0xbca78d)
 k.disc(x,.61,z,7.24,.07,7.24,0x425e32)
 k.tree(x,z,8.86,'gold',.51)
 for(let i=0;i<32;i++){
   const a=tau*i/32
   k.stamp('plane','crown',x+2.82*Math.sin(a),.94,z+2.82*Math.cos(a),1.2,.89,1,i%3?0x497532:0xac6038,a)
 }
 for(let i=0;i<8;i++){
   const j=i*4+2
   k.path(at(j,7,.063),at(j,17,.063),1.79,.056,0xb29b7b)
 }
 for(const s of faces){
   k.hedge(x+s*31.31,z,2.75,17.86,s===1)
   k.tree(x+s*20,z-4.51,6.81,s===1?'pine':'leaf')
   k.tree(x+s*23,z+6.05,7.01,'leaf')
   seat(k,x+s*10.77,z+5.71,-1)
   k.lamp(x+s*15,z-1.21,4.19,light,true)
 }
}

function avenueBuildings(k,s){
 const X=69*s
 k.hall(X,103.81,64,20.71,2,0x98503a,'old')
 k.hall(133*s,102.6,37,25.3,3,0x994124,'old')
 // A stepped frontispiece and stoop over the capacious paired doors.
 const x=133*s,z=117.24
 wall(k,x,6.41,z,13.81,12.87,5.4,0xa64632)
 k.body(x,6.41,z,13.81,12.87,5.4)
 roof(k,x,z,13.77,5.41,12.86,4.17,0xa64632)
 for(let j=-1;j<=1;j++){
   windows(k,x+3.52*j,5.4,z+2.71,1.89,2.38,j===0,0xa64632,.65)
   windows(k,x+3.52*j,9.33,z+2.71,1.89,2.07,j!==0,0xa64632,.67)
 }
 for(const j of faces)k.box(x+6.51*j,6.48,z+2.76,.56,12.94,.63,cream)
 doubleDoor(k,x,z+2.79,.71,4,3.35)
 k.box(x,.36,z+3.68,12.8,.76,2.44,stone)
 stair(k,x,z+5.09,9.11,4)
 k.box(x,4.16,z+3.66,12.72,.31,2.31,cream)
 plaque(k,s===1?'东楼':'西楼',x,4.61,z+4.95,4.27,1.27)
 lane(k,x,127,24,9.34,0x96836e)
 for(const j of faces){
   k.hedge(x+j*12.5,z+2.34,10,3.01,true)
   k.tree(x+j*15.76,z+5.51,8.42,'pine')
 }
 veranda(k,s*68.76,82,54.71)
 lane(k,X,88,7.86,43.3)
 lane(k,X,123.11,7.92,17.21)
 for(let i=0;i<7;i++){
   k.tree(s*(39.21+i*10.37),140.89,7.74+i*.27,i%3===0?'gold':'leaf')
   if(i!==3)k.hedge(s*(39.21+i*10.37),126.71,8.73,2.81,i===2)
 }
 k.tree(s*148.87,79.58,10.63,'leaf')
 k.hall(s*133,-29.1,30.4,49.95,2,0x7a4938,'old')
 k.hall(76.1*s,-322,63,21.3,2,0x94503e,'old')
 k.hall(121.3*s,-292.4,21.74,48.5,2,0xaa4f35,'old')
 k.hall(76.2*s,-353.31,51,17.3,3,0x994a35,'old')
 lane(k,97.36*s,-304,7.11,57.4)
 lane(k,89*s,-273,102.6,7.3)
 lane(k,75.28*s,-338.41,65.21,6.5)
 for(let i=0;i<8;i++){
   if(i===0&&s<0)continue
   k.tree((31.26+i*9.61)*s,-287.17,6.7+i%4,i%3===1?'gold':'pine')
 }
 for(let j=0;j<9;j++){
   const z=42.31-j*12.24
   if(Math.abs(z+55)<7)continue
   k.tree(s*104.1,z,6.25+(j%3),j%3===0?'gold':'leaf')
 }
 for(let i=0;i<6;i++)k.tree(s*34.9,91.41-i*13.19,6.91+(i%3),i%2?'pine':'leaf')
}
function schoolEast(k){
 k.hall(128,-178,36,19,2,0x874b36,'old')
 k.hall(105.23,-234.47,48,22,3,0xad5945,'old')
 lane(k,117,-211,95,6.3)
 lane(k,105.3,-189,5.06,48)
 k.hedge(129.21,-148.11,36,2.54,true)
 for(let i=0;i<5;i++){
   k.tree(109.54+i*10.12,-161.29,8+i%3,i%2?'gold':'leaf')
   k.tree(112.74+i*9.27,-151.97,5.41+i%2,'gold')
 }
 k.hedge(90,-125,23.23,3.22,true)
 k.hedge(50,-125,21.24,3.16)
 for(let j=0;j<7;j++)k.tree(115+j*6.96,-124.31,6.52+j%2,j%2?'leaf':'gold')
 for(let i=0;i<4;i++){
   const x=40+i*19.63
   k.lamp(x,-132,4.13,light,true)
   k.lamp(x,-211.33,4.13,light,true)
 }
 k.hall(135,21.31,36.18,19,1,0x8b5944,'old')
 lane(k,140,35.63,58.5,6.31)
 k.hedge(134.15,41.11,27.05,2.42,true)
}

export function grounds(k){
 avenue(k)
 crosswalks(k)
 courtyard(k)
 for(const s of faces){
   courtyardGarden(k,s*67.36,-76.45)
   avenueBuildings(k,s)
 }
 schoolEast(k)
}
