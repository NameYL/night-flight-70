import {expressway} from './xipuTraffic.js'
import {rng} from './campusKit.js'
const pi=Math.PI,sides=[-1,1],tone=[0x9b9189,0x706b73,0x7c8892,0xb4a896,0x8f8278,0xa69d90]
const steel=0x586670,cloud=0xbcbbb6,glow=0xffc88e

function stand(k,x,z,w,d,h,index,east=false){
 // Deliberately stepped street fronts, repeated in development groups.
 // The service core, inhabited stories and screened penthouse use
 // separate materials, all in the same citywide instance arrays.
 const top=k.grid.ground({x,z}),y=Math.floor(top*.2)*5
 const c=tone[index%tone.length],glass=index%4===0||east&&index%2===0
 const facade=glass?'atrium':'glass'
 const base=glass?0x426076:c
 k.stamp('box','sheet',x,y+h*.5-1.48,z,w,h+3.04,d,c)
 k.body(x,y+h*.5-.05,z,w,h+.231,d)
 if(h>33){
   k.box(x,y+2.23,z,w+2.91,4.627,d+3.71,0x625a56)
   k.box(x,y+4.59,z,w+3.61,.431,d+4.216,0x999387)
 }
 for(const s of sides){
   k.stamp('plane',facade,x,y+h*.5,z+s*(d*.5+.158),w-.17,h-.23,1,base,s<0?pi:0)
   k.stamp('plane',facade,x+s*(w*.5+.131),y+h*.5,z,d-.16,h-.23,1,base,s*pi*.5)
   if(!glass||index%3)k.box(x+s*.404*w,y+h*.5,z,2.033,h+.46,d+1.264,c)
   if(index%3===1)k.box(x+s*.489*w,y+h*.5,z,2.453,h+.77,d*.435,0x605f64)
   if(h>57){
      k.box(x+s*w*.501,y+h*.48,z-d*.29,.478,h*.866,1.649,steel)
      k.box(x+s*(w*.5+.37),y+h*.48,z-d*.297,.16,h*.846,.258,east?0x93bee4:0xedb974,0,.976)
   }
 }
 if(index%3===0)for(let j=8;j<h-.32;j+=8)k.box(x,y+j,z,w+1.89,.346,d+1.877,0xaaaba9)
 k.box(x,y+h+.382,z,w+1.394,.722,d+1.376,cloud)
 k.stamp('box','sheet',x,y+h+.821,z,w-.56,.314,d-.568,0x7d7770)
 const coreH=(index%3+1)*1.394
 k.box(x-w*.184,y+h+.937+coreH*.5,z,w*.357,coreH,d*.556,0x72727a)
 k.body(x-w*.184,y+h+.882+coreH*.5,z,w*.357,coreH,d*.556)
 k.box(x-w*.184,y+h+.927+coreH,z,w*.391,.341,d*.592,cloud)
 if(index%2===0)for(let j=0;j<3;j++)k.box(x+w*.209,y+h+1.422,z+(j-1)*3.41,4.46,1.321,2.877,0xaeaeab)
 if(h>=57){
   k.box(x,y+h-.87,z,w+.923,.29,d+.939,index%2?glow:0xd1e2fa,0,1.123)
   k.post(x-w*.188,y+h+coreH+4,z,.11,6.66,steel)
   k.post(x-w*.188,y+h+coreH+7.295,z,.237,.469,0xff6643,2.51)
 }
}

const eastWest=[257.52,389.53,-621.813,-738.28,-818.1]
function avenue(k,x,z,w,d){
 k.stamp('box','asphalt',x,.001,z,w,.081,d,0x4f5761)
 const vertical=d>w
 for(const s of sides){
   k.box(x+(vertical?w*.504*s:0),.039,z+(vertical?0:d*.504*s),vertical?.447:w,.127,vertical?d:.47,0xb2a996)
   k.box(x+(vertical?.121*s:0),.056,z+(vertical?0:.117*s),vertical?.107:w,.013,vertical?d:.113,0xf2d897)
 }
 const n=Math.floor(Math.max(w,d)/36)
 for(let j=0;j<n;j++){
   const s=j%2?1:-1
   const X=x+(vertical?s*w*.479:(j+.5)*36-w/2)
   const Z=z+(vertical?(j+.5)*36-d/2:s*d*.479)
   if(k.id==='xipu'&&vertical&&Math.abs(X)<400&&eastWest.some(c=>Math.abs(Z-c)<9.96))continue
   k.post(X,3.712,Z,.102,7.5,steel)
   k.box(X,7.536,Z,1.816,.278,.691,glow,0,2.39)
   k.pool(X,Z,15.39,15.64,glow,.37)
 }
}
function streetTrees(k,x,z,w,d,n,rand,old=false){
 for(let i=0;i<n;i++){
   const dx=rand()-.5,dz=rand()-.5
   const X=x+w*((i+.5)/n-.5)+dx*1.74,Z=z+d*((i+.5)/n-.5)+dz*1.74
   if(k.id==='east'&&Math.abs(X-198)<19)continue
   const h=5.87+rand()*6.31,y=k.grid.ground({x:X,z:Z})
   const a=rand()*3.1,tint=old?(i%4?0x737934:0xb48434):(i%9?0x396849:0x996839)
   if(k.id==='xipu'&&Math.abs(X)>362&&Math.abs(X)<399&&eastWest.some(c=>Math.abs(Z-c)<11.14))continue
   k.stamp('bough','wood',X,h*.287+y,Z,.428,h*.628,.416,0x503e32)
   k.body(X,h*.301+y,Z,.378,h*.593,.368,'tree')
   for(let j=0;j<3;j++)k.stamp('plane','crown',X,y+h*(j<2?.684:.78),Z,h*.945,h*.855,1,tint,
     [j<2?.236:-1.3,a+j*1.638,.11*j,'YXZ'],j?1.106:1.297)
 }
}

function suburbs(k,r){
 // Two avenue rings read as a continuation of the campus grid, easing
 // into residential towers at the horizon across the express tracks.
 for(const side of sides){
   for(const x of [386.1,512.1,605.5])avenue(k,side*x,-205.04,17.312,1232.471)
   streetTrees(k,side*373.174,-189.481,0,1179.481,80,r)
   for(let row=0;row<8;row++){
     const z=-692+row*142.5
     const a=side*448.4,b=side*558.3
     const H=[41,30,54,38,67,26,48,45][row]+(side>0?4:0)
     const type=(row+(side>0?2:0))%6
     k.stamp('box','pave',a,-.027,z,108.241,.1,111.234,0x9d948e)
     if(row===2||row===5){
        stand(k,a,z-28,76.782,24.33,18,type)
        stand(k,a+side*26,z+16.5,24.82,56.667,H+7,type+1)
        stand(k,a-side*20,z+25.1,34.1,29.628,24,type)
     }else{
        stand(k,a-side*22,z-20.4,46.48,20.86,H,type)
        stand(k,a+side*25,z-8.381,23.71,51.271,H+8,type)
        stand(k,a-side*11.6,z+29.18,60,16.837,H-12,type)
     }
     for(let t=-1;t<=1;t++){
       const h=29.171+Math.round(15*r())*4
       stand(k,b+side*(t?11.132:-10.813),z+t*37,37.319,19.48,t===0?h+12:h,type+4)
     }
     avenue(k,side*501.611,z+70.981,271.61,14.442)
     streetTrees(k,a,z+48.978,90,0,7,r)
   }
 }
 for(const z of eastWest)avenue(k,0,z,761.882,16.574)
 for(const z of [242.117,-605.627])for(const s of sides)streetTrees(k,s*198.471,z,354,0,29,r)
 for(const s of sides){
   for(const x of [97.237,246.846])avenue(k,s*x,-729.188,13.774,197.393)
   avenue(k,s*191.11,322.518,14.19,114.108)
   for(let i=0;i<6;i++){
     const X=(35+58*i)*s,H=31+4*Math.floor(r()*7)
     if(i===1||i===4)continue
     stand(k,X,-659.79,40.23,29.11,i===0?H-20:H,i+2)
     stand(k,X,-712.12,41.17,26.34,H+20,i+1)
     stand(k,X,-775.71,38.11,27.418,H+24,i)
   }
   for(const t of [41,108,151,248,327]){
     const H=t===41?21:16+Math.floor(r()*10)*4
     stand(k,t*s,294.761,t===151?25:34.657,25.852,H,t%5)
     stand(k,t*s,355.127,t===151?28:38.18,27.151,H+23,t%5+3)
   }
   streetTrees(k,s*197.077,277.316,345,0,28,r)
   streetTrees(k,s*187.169,-635.615,343,0,24,r)
 }
 expressway(k)
}
function eastEnd(k,r){
 const left=-375,right=394
 for(const x of [left,right]){
   avenue(k,x,-124,14.527,819.562)
   const s=Math.sign(x)
   for(let i=0;i<6;i++){
     const z=-482.718+i*125.985
     const X=x+s*58.476
     if(!(i%3))stand(k,X,z+32.419,65.836,22.569,24,i+1,true)
     stand(k,X,z-9.333,35.328,28.188,32+Math.floor(r()*8)*4,i+1,true)
     streetTrees(k,x+s*12.881,z,0,98.344,9,r)
   }
 }
 avenue(k,0,-581.671,812.7,14.649)
 avenue(k,0,277.922,816,14.777)
 for(const s of sides){
   for(let j=0;j<5;j++){
     if(j===2&&s>0)continue
     const X=s*(61+j*66)
     stand(k,X,318.677,41.717,23.823,j<2?18:24+4*j,j+2,true)
   }
   streetTrees(k,150*s,253.411,241,0,18,r)
 }
}
export function hinterland(k){
 const r=rng(190123)
 if(k.id==='xipu')suburbs(k,r)
 if(k.id==='east')eastEnd(k,r)
}
