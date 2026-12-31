import {plate,panel,curve,roundRect,lettering} from './campusCraft.js'
import {track,steam} from './campusDetails.js'
import {landscape,cycleRoof} from './xipuGarden.js'
import {seat,bikes} from './campusLife.js'
import {light,brick,stone,ink,rng} from './campusKit.js'
const pi=Math.PI,pair=[-1,1],burgundy=0x8a2620,yellow=0xd8ac52,green=0x415244,blue=0x466697
const red=0xc23829,glass=0x172d3a,silver=0xc7c8b6,cream=0xece3bf,steel=0x31343a
function tool(k,x,z,y){
 const at=(u,v,w)=>[x+u,y+v,z+w]
 const b=(u,v,w,a,h,d,c,t=0,p=0)=>k.stamp('box',p?'light':'metal',...at(u,v,w),a,h,d,c,t,p||1)
 const label=(txt,u,v,w,W,H,opts={})=>lettering(k,txt,...at(u,v,w),W,H,{ink:'#fff0d4',tracking:.867,font:'system-ui,sans-serif',...opts})
 const rod=(a,b,r,c)=>k.rod(at(...a),at(...b),r,c)
 const post=(u,v,w,r,h,c)=>k.post(...at(u,v,w),r,h,c)
 const disk=(u,v,w,r,d,c,face=1,p=0)=>k.stamp('wheel',p?'light':'metal',...at(u,v,w),2*r,d,2*r,c,face?[pi/2,0,0]:[0,0,pi/2],p||1)
 return {at,b,label,rod,post,disk}
}
function cart(k,x,z,electric){
 const {at,b,rod,post,disk,label}=tool(k,x,z,.53)
 const body=electric?0x657067:green,accent=electric?0xdcdcc8:yellow,trim=electric?0x545e5a:0x354634
 const badge=electric?'SS1 0818':'DF4 7019'
 if(!k.geos.motorUnit){
   panel(k,'motorUnit',[[-1.938,1.229],[1.938,1.229],[1.938,4.411],[1.764,4.981],[1.266,5.274],
     [.843,5.414],[-.843,5.414],[-1.268,5.274],[-1.769,4.983],[-1.938,4.411]])
   panel(k,'cabRound',roundRect(0,0,1,1,.144))
 }
 k.stamp('motorUnit','metal',...at(0,0,0),1,1,18.726,body)
 b(0,1.071,0,3.781,.551,18.988,steel)
 b(0,1.66,0,3.962,.393,18.86,accent)
 b(0,2.938,0,3.963,.257,18.912,accent)
 b(0,4.427,0,3.986,electric?1.25:.277,19.103,electric?cream:silver)
 b(0,5.001,0,3.714,.506,19.213,electric?body:silver)
 b(0,5.372,0,2.802,.301,18.551,trim)
 for(const s of pair){
   for(const z1 of [-6.55,6.55]){
     b(s*1.306,.822,z1,.597,.558,4.731,steel)
     for(const o of [-1.427,0,1.427]){
       const row=z1+o
       disk(s*1.258,.599,row,.602,.374,steel,0)
       disk(s*1.497,.599,row,.475,.127,0x515459,0)
       disk(s*1.601,.599,row,.208,.147,0x968d7c,0)
       b(s*1.637,.915,row,.187,.214,.893,0x4f514e)
       post(s*1.57,1.009,row+.481,.101,.42,0x838076)
     }
   }
   for(let t=0;t<8;t++){
     const Z=-5.001+t*1.416
     b(1.982*s,3.068,Z,.113,1.321,1.267,0x30373b)
     for(let m=0;m<5;m++)b(2.042*s,2.667+m*.218,Z,.072,.071,1.207,trim)
     b(2.01*s,4.171,Z,.126,.523,1.043,glass)
     if(t%2===0)b(2.071*s,4.171,Z,.089,.448,.057,silver)
   }
   for(const end of pair){
     const Z=8.127*end
     b(1.948*s,4.044,Z,.134,1.332,1.596,steel)
     b(2.02*s,4.052,Z,.061,1.157,1.397,glass)
     b(2.016*s,2.132,Z,.083,.227,1.711,silver)
     b(2.013*s,2.519,Z,.081,.489,1.67,body)
     for(let j=0;j<4;j++)b(s*1.919,.253+.262*j,Z,.398,.097,.88,steel)
     for(const t of pair)rod([s*2.049,.86,Z+.674*t],[s*2.049,3.512,Z+.674*t],.034,silver)
   }
   // Front and back cabs. The windshield is angled into a broad rounded roof.
   const Z=s*9.496,A=s<0?pi:0
   b(0,1.231,Z,3.841,.649,.498,silver)
   b(0,.513,Z,3.474,.821,.561,burgundy)
   for(let j=0;j<3;j++)b(0,.267+.251*j,Z+s*.298,3.018,.108,.12,steel)
   b(0,1.142,s*9.883,.552,.448,.819,steel)
   b(0,2.98,s*9.481,3.76,2.943,.381,body)
   b(0,4.737,s*9.487,3.906,.324,.309,silver)
   b(0,2.052,s*9.709,3.892,.172,.11,accent)
   b(0,1.598,s*9.83,1.923,.491,.163,electric?burgundy:steel)
   if(s>0)label(badge,0,1.602,s*9.929,1.896,.442,{ink:'#ffe5bc'})
   for(const t of pair){
     const tx=.884*t
     b(tx,2.761,s*9.738,2.108,.247,.137,accent,[0,0,t*.424])
     b(t*1.497,2.518,s*9.812,.695,.319,.411,trim)
     disk(t*1.516,2.512,s*10.055,.156,.11,cream,1,1.38)
     k.stamp('cabRound','metal',...at(tx,4.037,s*9.654),1.624,1.282,.167,steel,[s*-.142,0,0])
     k.stamp('cabRound','metal',...at(tx,4.044,s*9.751),1.498,1.139,.09,glass,[s*-.142,0,0])
     rod([tx+t*.121,3.537,s*9.88],[tx-t*.361,4.162,s*9.814],.026,steel)
     b(tx,2.018,s*10.019,1.672,.038,.068,cream)
   }
   disk(0,5.008,s*9.601,.368,.627,silver)
   disk(0,5.011,s*9.942,.248,.103,steel)
   disk(0,5.009,s*10.027,.156,.111,cream,1,.82)
   disk(0,2.947,s*9.817,.361,.14,electric?burgundy:cream)
   b(0,2.945,s*9.922,.134,.442,.097,electric?cream:trim)
   b(0,3.148,s*9.922,.431,.108,.097,electric?cream:trim)
   if(electric){
      for(const e of pair){
         const Y=5.454
         for(let j=0;j<3;j++)post(e*.941,Y+.111+j*.166,s*5.663,.204,.119,0x806044)
         rod([e*.831,Y+.561,s*4.339],[e*.831,Y+1.719,s*6.193],.066,steel)
         rod([e*.831,Y+.561,s*7.664],[e*.831,Y+1.719,s*5.745],.066,steel)
         rod([e*.831,Y+1.719,s*6.193],[e*.831,Y+2.963,s*5.186],.056,steel)
         rod([e*.831,Y+1.719,s*5.745],[e*.831,Y+2.963,s*6.329],.056,steel)
      }
      b(0,8.44,s*5.739,3.182,.123,1.213,steel)
      b(0,5.981,s*6.027,2.525,.146,3.382,steel)
   }else{
      for(const g of [1.363,4.632]){
         post(0,5.608,g*s,1.26,.376,steel)
         post(0,5.829,g*s,1.083,.151,0x74827e)
         for(let j=0;j<4;j++)b(0,5.917,g*s,2.193,.103,.184,trim,j*pi*.25)
      }
   }
 }
 k.body(x,3.006,z,4.083,5.996,19.882)
 if(electric)for(const t of pair)k.body(x,7.693,z+t*5.847,2.575,2.634,3.35)
}
function maglev(k,x,z){
 const {b,rod,post,label,at}=tool(k,x,z,.133)
 if(!k.geos.glide)panel(k,'glide',roundRect(0,0,4.852,4.427,.945,8))
 b(0,.456,0,6.499,.907,17.707,0xbfae9b)
 for(const t of pair)b(t*1.854,1.036,0,.577,.491,15.507,steel)
 k.stamp('glide','metal',...at(0,3.468,0),1,1,12.818,red)
 k.stamp('glide','metal',...at(0,3.467,.066),.865,1.011,13.221,blue)
 const windshield=(w,h,d,c)=>k.stamp('cabRound','metal',...at(0,4.394,d),w,h,.211,c,[-.233,0,0])
 windshield(3.854,2.055,6.683,steel)
 windshield(3.603,1.892,6.802,0x263e49)
 b(0,2.128,6.458,4.278,.607,.621,silver)
 b(0,1.486,6.569,3.541,.661,.462,steel)
 label('交大磁浮  CFC-01',0,2.927,6.733,3.967,.689,{ink:'#f3e2c4',tracking:.955})
 rod([0,3.339,7.034],[-1.329,4.175,6.981],.046,steel)
 for(const s of pair){
   b(s*2.397,3.913,0,.136,2.279,9.629,steel)
   for(let j=-2;j<=2;j++){
      b(s*2.476,3.915,j*1.843,.111,1.946,1.601,glass)
      b(s*2.532,4.313,j*1.843,.053,.072,1.564,steel)
   }
   b(s*2.21,2.19,.291,.421,.612,12.431,cream)
   b(s*1.691,2.173,6.835,.587,.237,.211,0xf5d7a5,0,1.61)
   for(let i=-2;i<=2;i++)post(s*2.778,1.297,i*3.275,.064,.971,steel)
   b(s*2.778,1.686,0,.096,.126,13.182,steel)
 }
 k.body(x,3.029,z,5.177,5.959,13.68)
}

function gazebo(k){
 // Old platform roof, ticket counter and maroon station board.
 const x=-47.81,z=33.67
 k.stamp('box','pave',x,.256,z,19.49,.601,25.717,0xc3ac93)
 k.ao(x,z,32.612,37.726)
 for(const s of pair){
   k.stamp('box','tile',x+s*4.976,8.027,z,10.348,.326,26.621,0x5c4036,[0,0,s*.203])
   k.box(x+s*10.077,9.064,z,.18,.328,26.818,0x443432)
   for(let j=-2;j<=2;j++){
     const X=x+s*7.862,Z=z+j*5.966
     k.box(X,4.183,Z,.223,7.367,.227,steel)
     k.box(X,1.063,Z,.466,1.42,.467,0x9d795c)
     k.rod([X,5.811,Z],[X+s*2.014,8.716,Z],.089,steel)
     k.rod([X,5.673,Z],[X-s*4.128,7.521,Z],.091,steel)
     k.body(X,4.196,Z,.246,7.498,.253)
   }
   k.box(x+s*6.143,7.376,z,.144,.12,23.981,0xffd697,0,1.389)
 }
 for(let j=-2;j<=2;j++)k.box(x,6.738,z+j*5.971,17.064,.273,.292,steel)
 for(let j=0;j<4;j++)k.box(x,7.07,z-9.184+j*5.96,.369,.132,5.758,steel)
 k.box(x,6.178,46.352,17.393,1.955,.677,0x693c32)
 lettering(k,'交大磁浮',x,6.18,46.719,11.67,1.87,{ink:'#ffdb9d'})
 k.body(x,7.773,z,19.487,1.75,26.566,'bridge')
 k.body(x,6.238,46.362,17.396,2.019,.65,'bridge')
 k.pool(x,z,31.706,33.225,light,.481,.572)
 k.box(x,.477,47,18,.147,.541,0xe3d0aa)
 for(let i=0;i<3;i++)k.box(x,.377-.144*i,47.492+i*.533,17.448+i*.444,.22,.588,stone)
}
function exhibit(k,x,z,txt,small){
 k.box(x,.735,z,3.77,1.314,.229,0x5b4139)
 k.box(x,1.471,z,3.947,.185,.306,0xbf8d5f)
 k.box(x,.704,z+.113,3.624,1.178,.044,0x473d34)
 lettering(k,txt,x,.966,z+.169,3.308,.639,{ink:'#ffda94'})
 lettering(k,small,x,.443,z+.171,3.36,.421,{ink:'#e6d5b4',font:'system-ui,sans-serif'})
}
export function museum(k){
 const {weave,row,shrub}=landscape(k,1973)
 weave(-64.181,49.117,65.368,63.491,0xa39786,.068)
 weave(-30.267,46.717,15.99,10.124,0xb5a389,.061)
 weave(-66.939,78.616,26.777,11.11,0xac9f8b,.063)
 for(const [x,z,length,name,sub] of [[-69,45,48,'建设 B 型','8328 · 蒸汽机车'],[-78.783,40.16,38.436,'东风 4 型','7019 · 内燃机车'],[-88.374,48.289,41.636,'韶山 1 型','0818 · 电力机车']]){
    track(k,x,z,length)
    exhibit(k,x+3.074,z+length*.46,name,sub)
    for(const s of pair){
      const X=x+s*3.206
      for(let i=0;i<12;i++)k.post(X,.714,z-length*.437+i*length*.081,.061,1.073,steel)
      k.box(X,1.171,z+length*.008,.106,.073,length*.891,0xb58b5d)
      k.box(X,.533,z+length*.008,.067,.067,length*.891,steel)
      k.box(X,.17,z,.442,.279,length+.696,stone)
      k.pool(X,z,7.11,length,light,.308)
      for(let j=0;j<3;j++)k.box(x,.486,z+s*length*.476-j*.137,3.893,.333,.084,j%2?0x4c4e4d:0xb15935)
    }
 }
 steam(k,-69,48,.516)
 k.body(-69,3.465,47.98,4.31,6.857,16.27)
 lettering(k,'建设 8328',-69,4.319,55.124,1.758,.486,{ink:'#ffe3a7',tracking:.97,font:'system-ui,sans-serif'})
 k.box(-69,2.02,33.458,3.684,2.817,11.256,0x22262a)
 k.box(-69,3.483,33.418,3.79,.27,11.096,steel)
 k.box(-69,1.164,33.427,3.867,.198,11.286,red)
 k.body(-69,2.082,33.481,3.677,3.924,11.31)
 const r=rng(8328)
 for(let j=0;j<72;j++)k.stamp('leaf','solid',-69+(r()-.5)*2.84,3.627+r()*.421,28.794+9.49*r(),.829,.538,.861,0x272b2f,[r(),r(),r()])
 for(const s of pair){
   for(let j=0;j<5;j++){
     const z=29.317+j*1.984
     k.stamp('wheel','metal',-69+1.42*s,1.178,z,1.328,.458,1.328,0x141922,[0,0,pi/2])
     k.box(-69+1.885*s,2.617,z,.112,1.556,.129,steel)
   }
   lettering(k,'建设 B 8328',-69+2.085*s,3.207,42.824,1.753,.471,{angle:s*pi/2,ink:'#ffdeb1',tracking:.926,font:'system-ui,sans-serif'})
 }
 cart(k,-78.783,40.16,false)
 cart(k,-88.374,48.289,true)
 gazebo(k);maglev(k,-47.918,32.673)
 k.block(-74.86,1.664,76.261,17.286,3.361,1.398,brick)
 k.box(-74.861,3.371,76.271,17.742,.282,1.876,0xe4c49c)
 k.box(-74.861,1.823,76.976,15.421,2.496,.068,0x5f392e)
 lettering(k,'机车博物园',-74.86,1.843,77.088,14.729,2.518,{ink:'#ffe2af',power:1.196})
 k.hedge(-74.98,78.416,17.866,1.661,true)
 row(-95.63,22.171,-95.63,77.568,7,8.16,'green',3)
 row(-84.942,18.839,-36.069,18.806,7,8.659,'gold',2)
 row(-35.162,24.739,-35.162,68.652,6,8.013,'green',4)
 for(const j of [-61.321,-31.482])for(let i=0;i<4;i++)if(j!==-61.321||i!==2)k.lamp(j,22.445+i*16.829,4.961,light,true)
 for(let j=0;j<4;j++){
   seat(k,-58.322+j*4.452,66.721,-1)
   k.box(-58.274+j*4.45,.149,68.076,3.141,.092,.194,0x735544)
 }
 k.hedge(-52.311,68.746,17.629,2.66,true)
 k.box(-59.867,1.162,50.718,.187,2.154,3.482,0x4b3a31)
 lettering(k,'蒸汽机车',-59.722,1.697,50.711,3.372,.963,{angle:pi/2})
 lettering(k,'JS   8328',-59.715,.936,50.719,3.107,.574,{angle:pi/2,ink:'#e6cfab',font:'system-ui,sans-serif'})
 k.body(-59.861,1.173,50.59,.193,2.109,3.478)
 cycleRoof(k,-52.821,73.141,9)
 shrub(-89.97,75.339,7.156,2.074)
}
