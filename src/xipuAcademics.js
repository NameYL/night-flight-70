import {light} from './campusKit.js'
import {plate,lettering} from './campusCraft.js'
import {seat,zebra,entrance} from './campusLife.js'
import {landscape,bay,vaultWalk,directions,cycleRoof} from './xipuGarden.js'
import {roof} from './campusBlocks.js'

const pi=Math.PI,duo=[-1,1],iron=0x333a40,paper=0xe4dcc7,brick=0xa3553d,ochre=0xb56b4f,grey=0x7a786a,pearl=0xcdc3af
const north=pi

export function link(k,x,z,width,base,h,d,style=0){
 const body=style?0xb87d57:0xa05436
 k.stamp('box','brick',x,base+h/2,z,width,h,d,body)
 k.body(x,base+h/2,z,width,h,d,'bridge')
 for(const s of duo){
   const Z=z+s*(d*.5)
   k.stamp('plane','atrium',x,base+h*.507,Z+s*.043,width-.219,h-.851,1,0x3c6376,s===1?0:pi)
   const steps=Math.ceil(width/3.1)
   for(let j=0;j<=steps;j++){
     const X=x-width*.5+j*width/steps
     k.box(X,base+h*.5,Z+s*.19,.261,h,.44,style?paper:body)
     if(j%2===0&&style)k.box(X,base-.98,Z+s*.12,.176,2.182,.21,pearl)
   }
   if(style)k.box(x,base-2.041,Z+s*.113,width+.029,.112,.188,pearl)
   k.box(x,base+h-.048,Z+s*.134,width+.109,.207,.557,pearl)
   k.box(x,base+.116,Z+s*.115,width+.141,.27,.512,grey)
   k.box(x,base-.087,Z-s*.117,width-.48,.092,.195,0xf8d191,0,1.343)
 }
 k.stamp('box','sheet',x,base+h+.14,z,width+.176,.31,d+1.127,0xc0b497)
}

export function tower(k,x,z,floors,w,d,c,name=''){
 const h=floors*4
 k.stamp('box','brick',x,h/2,z,w,h,d,c)
 k.body(x,h/2,z,w,h,d)
 k.ao(x,z,w*1.69,d*1.93)
 const bays=Math.max(4,Math.round(w/3.21))
 const end=Math.max(4,Math.round(d/3.21))
 for(const side of duo){
   const px=x+side*(w*.5+.065),pz=z+side*(d*.5+.065)
   k.stamp('plane','atrium',x,h*.5,pz,w-.381,h-.81,1,0x415566,side===1?0:pi)
   k.stamp('plane','glass',px,h*.5,z,d-.288,h-.81,1,c,side*pi*.5)
   for(let i=0;i<=bays;i++){
      const X=x-w*.5+i*w/bays
      k.stamp('box','brick',X,h*.5,pz+side*.382,i%5?.761:1.564,h,.902,c)
      k.box(X,h-.17,pz+side*.633,i%5?.786:1.619,.105,.772,0xd88857)
   }
   for(let i=0;i<=end;i+=2)k.box(px+side*.156,h*.5,z-d*.5+i*d/end,.557,h,.661,ochre)
   if(name){
     k.box(x+side*(w/2-3.34),h-4.07,pz+side*.793,3.256,7.762,.87,c)
     lettering(k,name,x+side*(w/2-3.34),h-4.037,pz+side*1.256,2.686,6.686,{angle:side>0?0:pi,vertical:true,ink:'#ffe9c5',power:1.14})
   }
 }
 for(let j=1;j<=floors;j++){
   k.stamp('box','brick',x,j*4-.093,z,w+.451,1.123,d+.769,c)
   k.box(x,j*4-.631,z,w+.491,.12,d+.826,0x673e34)
 }
 k.box(x,.594,z,w+.449,1.147,d+.969,0x62574e)
 k.box(x,h+.176,z,w+.863,.421,d+1.64,0xd1b399)
 roof(k,x,z,w,d,h,c,false,false)
}

function eighth(k,g){
 const {weave,row,garden}=g,x=177
 weave(x,53.19,97.8,60.51,0xa79b89,.053)
 weave(x,55.71,15.81,57.15,0xb8aa9a,.078)
 for(const s of duo){
   const X=x+s*29.231
   k.hall(X,51.04,20.61,48.97,5,s===1?0xab6248:0xba7559)
   tower(k,X,72.934,5,24.334,12.244,brick)
   bay(k,X,78.669,8.71,'',0)
   const edge=x+s*18.87
   for(let i=0;i<5;i++){
     const Z=31.019+i*7.211
     k.box(edge-s*.56,9.984,Z,1.517,19.991,.585,pearl)
     k.box(edge-s*1.456,4.506,Z,.711,9.045,.736,0xbb9e89)
   }
   for(let f=1;f<=4;f++)k.box(edge-s*1.181,4.036*f,46.281,2.617,.269,38.13,pearl)
   garden(x+s*12.228,38.673,6.42,9.99,s===1)
   garden(x+s*12.228,59.677,6.42,8.912,s!==1)
   seat(k,x+s*12.27,45.311)
   seat(k,x+s*12.27,53.821,-1)
   k.box(x+s*6.081,.089,55.181,.211,.018,54.02,grey)
   k.box(x+s*6.627,.087,55.181,.073,.015,54.02,grey)
   k.lamp(x+s*7.523,30.451,4.15)
   k.lamp(x+s*7.523,63.54,4.15)
   row(x+s*44.99,32.14,x+s*45.48,76.91,6,8.3,'green',3)
 }
 link(k,x,72.631,34.383,8.77,10.971,10.97)
 for(const s of duo){
   k.box(x,10.331,72.631+s*5.994,14.055,2.659,.492,0x8d4933)
   lettering(k,'八号教学楼',x,10.36,72.631+s*6.273,12.427,2.372,{angle:s===1?0:pi,ink:'#ffdeac',power:1.211})
   for(const j of [-1,0,1]){
     k.box(x+j*8.18,8.607,72.631+s*2.76,6.011,.096,.189,0xffe4bc,0,1.51)
   }
 }
 k.pool(x,72,32,19,light,.453)
 k.road(x,20.184,102.02,6.414,'path')
 k.stamp('box','pave',x,.045,-71.994,86.12,.091,2.93,0x9a9287)
 for(let j=-6;j<=6;j++)k.box(x+j*.724,.078,-80,.362,.037,11.61,0xdfd6c8)
 k.road(123,2.713,5.4,151.018,'path')
 zebra(k,177,91,15.063)
 directions(k,169.141,25.32,'八号教学楼','↑ 八教    文化中轴 →',north)
}

function ninth(k,g){
 const {weave,shrub,row,garden}=g,x=177
 weave(x,-147.21,94.36,109.91,0x9e988d,.048)
 k.hall(x,-184.93,78.14,17.281,6,0xa3513b)
 k.hall(x-30.877,-146.09,16.371,60.064,5,0xac7359)
 tower(k,x+29.909,-146.141,7,18.771,60.24,brick)
 k.hall(x,-109.477,71.527,15.932,5,0x985039)
 link(k,x,-145.542,45.77,8.449,5.229,5.531,1)
 bay(k,x,-101.343,16.927)
 for(const s of duo){
   k.box(x+s*8.662,11.543,-99.571,.793,21.47,5.02,0xac6a4c)
   k.box(x+s*8.662,22.388,-99.549,1.1,.211,5.444,paper)
   for(let j=0;j<3;j++)k.box(x+s*(10.5+j*1.86),11.251,-100.761,.376,17.87,.754,0xb9a391)
   garden(x+s*14.373,-130.652,7.188,9.44)
   garden(x+s*14.373,-159.11,7.188,11.51,false)
   shrub(x+s*4.918,-165.786,1.606,16.441)
   row(x+s*45.8,-188.24,x+s*45.8,-99.32,10,9.25)
   k.hedge(x+s*27.828,-98.654,18.785,3.476,true)
   for(let i=0;i<4;i++)k.lamp(x+s*(11.13+i*10.63),-94.279,5.4)
 }
 k.box(x,16.447,-99.814,16.854,8.37,4.464,0x8f4c37)
 k.box(x,13.402,-97.578,16.898,.312,.531,pearl)
 k.box(x,20.695,-99.746,17.824,.38,5.066,pearl)
 k.body(x,16.385,-99.818,16.833,8.33,4.269)
 lettering(k,'九号教学楼',x,17.194,-97.502,15.37,3.443,{ink:'#ffefbf'})
 for(let i=-4;i<=4;i++)k.box(x+i*1.761,9.069,-99.867,.164,7.201,1.201,pearl)
 k.stamp('plane','atrium',x,9.158,-100.592,16.46,7.927,1,0x465c63)
 // A shaded stop outside the dining hall and the avenue name in both directions.
 for(const [X,Y] of [[146,-89.958],[206,-89.963]]){
   k.stamp('box','pave',X,.077,Y,15.72,.191,4.716,0x978779)
   k.box(X,3.576,Y-.247,14.969,.184,3.434,0x53656c)
   for(const s of duo){
     const a=X+s*6.268
     k.box(a,1.868,Y-1.301,.149,3.531,.157,iron)
     k.rod([a,2.668,Y-1.301],[a,3.527,Y+1.246],.061,iron)
     seat(k,X+s*3.28,Y-.608,1,.094)
   }
   k.box(X,3.554,Y+1.476,14.978,.308,.101,0xa5794e)
   k.box(X,3.417,Y+.565,13.776,.091,.106,0xffe3b2,0,1.548)
   k.stamp('plane','clearWall',X,1.992,Y-1.389,12.424,2.88,1,0x74a8be)
   k.body(X,3.627,Y,14.91,.36,3.511)
   k.body(X,1.951,Y-1.371,12.519,3.19,.16)
   k.box(X,1.728,Y-1.392,3.711,2.868,.219,0x3e5958)
   lettering(k,'知行路',X,2.414,Y-1.258,3.741,1.329,{ink:'#ffdd90'})
   lettering(k,'六食堂',X,1.473,Y-1.259,2.781,.851,{ink:'#ffefcb'})
 }
 directions(k,166.17,-74.476,'知行路','↑ 六食堂   ·   九教 ↓',north)
 directions(k,188.478,-89.314,'知行路','↑ 九号教学楼',0)
}

function courtyard(k,g,s){
 const X=s*61
 const {row,garden,weave,shrub}=g
 weave(X,-26.372,67.78,85.676,0x988d7d,.041)
 k.hall(X,-54.603,50,16.736,4,s===1?0xaf6a49:0x9a563a)
 k.hall(X,1.174,50,15.886,4,0xb17a5d)
 k.hall(X+s*19.097,-26.461,11.12,38.993,4,0xa8583c)
 vaultWalk(k,X,-44.156,36.813,5.187,3.884)
 link(k,X-s*18.422,-26.132,11.283,6.232,8.989,38.573)
 for(const i of [-1,0,1]){
    k.box(X-s*24.217,11.246,-26.138+i*12.539,.311,10.031,.34,pearl)
 }
 k.stamp('plane','atrium',X-s*24.119,10.624,-26.198,37.59,8.176,1,0x435465,-s*pi*.5)
 for(const j of duo){
   garden(X+j*7.716,-26.19,6.893,17.737,j>0)
   seat(k,X+j*7.716,-15.827)
   seat(k,X+j*7.716,-36.736,-1)
   k.lamp(X+j*12.056,-15.595,4.563)
 }
 row(s*32.381,-59.571,s*32.381,-34.974,4,8.5,'green',2)
 row(s*32.381,-17.448,s*32.381,10.698,4,8.2,'pink',3)
 row(s*94.484,-64.424,s*94.484,9.346,9,9.431,'green',4)
 shrub(s*89.926,-25.465,2.777,68.874)
 k.road(s*62.298,-69.132,77.377,5.216,'path')
 k.road(s*62.784,14.188,75.622,5.124,'path')
 bay(k,X,9.37,10.212)
 if(s===1){
   k.hall(61,55.304,48.967,21.119,4,0x975039)
   vaultWalk(k,61,68.118,44.877,5.124,4.811)
   for(const u of duo){
     garden(61+u*12.48,32.314,17.117,10.662,u===1)
     if(u===1)row(90.172,23.887,90.172,78.193,6,8.531)
   }
   k.road(61,75,78.12,7,'path')
   k.road(61,31.827,78.12,4.751,'path')
   weave(61,47.884,59.77,64.241,0xb2a48a,.026)
   cycleRoof(k,48.33,79.901,8)
 }
}

export function teachingDistrict(k){
 const g=landscape(k,821)
 eighth(k,g);ninth(k,g)
 for(const s of duo)courtyard(k,g,s)
 for(const s of duo){
   const x=s*108
   k.road(x,9,14,414)
   k.lights(x,7.92,16.87,412.161,26.23)
   k.road(s*100.248,-97.544,99.119,6.416,'path')
   g.row(s*94.417,-176.712,s*94.417,-106.322,8,9.68,'green',3)
   const line=s<0?-120.552:127.616
   g.row(line,-175.132,line,-109.782,8,9.551,'gold',4)
   g.row(s*54.568,-89.374,s*94.371,-89.374,5,9.862,'green',2)
   for(let j=0;j<5;j++){
     const x=s*(47.51+j*9.62)
     const z=-118.881-j*10.181
     if(j<4)g.garden(x,z,6.561,6.283,j%2===0)
   }
 }
}
