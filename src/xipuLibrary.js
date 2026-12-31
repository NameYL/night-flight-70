import {plate,lettering,windows} from './campusCraft.js'
import {rng,light} from './campusKit.js'
import {seat,bikes,entrance} from './campusLife.js'
const pi=Math.PI, duo=[-1,1],center=-242,lo=.249,hi=1.106,inner=71,outer=93
const satin=0xc5cbd1,rim=0xede5d6,flint=0x555958,slate=0x384959,bronze=0x926350,pearl=0xd4caba,ice=0xbec4c0,bronzed=0xaa7e5b,al=0xe0ded3,teal=0x3a6471
function on(a,r,y){return [r*Math.sin(a),y,center+r*Math.cos(a)]}
function band(k,name,ri,ro,a,b,n=30){
 const polar=(r,t)=>[r*Math.sin(t),r*Math.cos(t)]
 const arc=(r,t0,t1)=>Array.from({length:n+1},(_,i)=>polar(r,t0+(t1-t0)*i/n))
 return plate(k,name,[...arc(ri,a,b),...arc(ro,b,a)])
}
function arc(k,name,s,ri,ro,a,b,y,h,c,m='solid'){
 if(!k.geos[name])band(k,name,ri,ro,a,b)
 k.stamp(name,m,0,y,center,1,h,1,c,s<0?[0,0,pi]:0)
}
function wing(k,s){
 // Two concentric curtain walls are separated by actual floor plates.
 // The reading-room balconies project beyond the fins at the ends.
 const roof=24.35
 const rnd=rng(927+s)
 const span=hi-lo,steps=10,step=span/steps
 const emit=(g,m,a,r,y,w,h,d,c,p=1)=>k.stamp(g,m,...on(a,r,y),w,h,d,c,a,p)
 const box=(a,r,y,w,h,d,c,m='solid',p=1)=>emit('box',m,a,r,y,w,h,d,c,p)
 const strip=(name,ri,ro,y,h,c,m='solid',a=lo,b=hi)=>arc(k,name,s,ri,ro,a,b,y,h,c,m)
 strip('libPlinth',69.51,94.76,.414,.88,flint)
 strip('libCore',71.319,92.63,11.27,21.79,0x865c48)
 strip('libCornice',67.41,95.68,21.057,.44,rim)
 strip('libHeader',70.51,93.89,20.672,.411,slate)
 strip('libCrown',68.76,94.91,roof,.66,satin)
 strip('libShade',68.66,95.01,24.757,.185,rim)
 strip('libMembrane',69.21,94.32,24.911,.162,0x716e68,'sheet')
 strip('libVent',75.17,88.19,23.09,3.7,slate)
 strip('libDeck',64.43,71.58,.516,1.082,0x9e978b,'pave',.131,1.219)
 strip('libSeat',64.12,65.19,.99,.551,0xb9a895,'solid',.162,1.218)
 strip('libRail',64.073,64.19,2.184,.083,0xc69b70,'solid',.17,1.206)
 strip('libInset',69.17,70.56,20.749,.079,0xffd588,'light')
 for(let j=1;j<5;j++)strip('libSlabs',69.941,94.021,.715+4.009*j,.213,pearl)
 strip('libEndDecks',65.61,94.1,.906,.393,al,'solid',lo+step*7,hi)
 for(let j=1;j<6;j++)strip('libEndDecks',65.61,94.1,.913+4.009*j,.411,al,'solid',lo+step*7,hi)
 for(let i=0;i<steps;i++){
   const a=s*(lo+step*(i+.5))
   for(const r of [inner,outer]){
     const innerFace=r===inner,face=innerFace?-1:1
     const place=(y,w,h,d,c,m)=>box(a,r+.064*face,y,w,h,d,c,m)
     k.stamp('plane','atrium',...on(a,r,10.711),step*r*1.004,20.056,1,innerFace?0x477880:0x446877,innerFace?a+pi:a)
     for(let t=0;t<2;t++){
       const b=s*(lo+step*(i+.5*t))
       box(b,r+face*.154,10.981,.126,20.512,.258,flint,'metal')
       if(!t||innerFace&&i>6){
         box(b,r+face*(innerFace?1.517:.951),10.813,.54,20.021,.86,al)
         box(b,r+face*(innerFace?1.986:1.379),10.49,.122,19.6,.054,ice)
       }
       if(!t&&i%3===0){
         const p=on(b,r+face*2.19,1.139)
         k.pool(p[0],p[2],9,10,0xffbf70,.49,p[1])
       }
     }
     for(let f=0;f<5;f++){
       const y=.63+f*4.01
       place(y+2.921,r*step,.102,.156,al,'metal')
       if(f===1||f===4)place(y-.449,r*step,.29,.43,satin,'solid')
       if(rnd()<.21){
         // Copper sunscreen over selected bays.
         for(let h=0;h<8;h++)box(a,r+face*.341,y+.611+.364*h,step*r*.921,.117,.292,bronzed,'wood')
       }
     }
     const crownR=innerFace?74.41:89.02
     k.stamp('plane','atrium',...on(a,crownR,22.604),crownR*step,2.929,1,0x759497,innerFace?a+pi:a)
     box(a,innerFace?70.011:93.638,22.65,.369,2.88,.49,rim)
     if(i>=7&&innerFace){
       for(let j=0;j<5;j++){
          const y=1.12+j*4.009
          emit('plane','clearWall',a,65.981,y+.551,step*66.34,1.08,1,0xa0b7ca)
          box(a,65.892,y+1.114,step*66.39,.113,.127,0x6f7777,'metal')
          for(const t of duo)box(a+s*t*.019,65.863,y+.482,.121,1.21,.117,flint,'metal')
          if(rnd()<.64){
            box(a,66.717,y+.296,3.341,.611,.84,0x726253)
            box(a,66.707,y+.749,3.231,.46,.82,0x637e44)
            for(let h=-2;h<=2;h++)emit('plane','crown',a+h*.009,66.727,y+1.017,1.14,.95,1,h%2?0x689449:0x4e7243,1.241)
          }
       }
     }
   }
   for(let t=0;t<3;t++)box(a+s*(t-1)*.027,64.164,1.729,.064,.926,.092,flint,'metal')
   for(const r of [74.51,81.858,89.48]){
     for(const t of duo){
       const [x,y,z]=on(a+t*step/4,r,12.1)
       k.body(x,y,z,5.37,24.3,7.42)
     }
   }
   if(i%4===1){
      box(a,82,25.742,4.21,1.73,4.74,0x979191,'sheet')
      box(a,82,26.659,4.39,.156,4.914,0xc5bca8)
      for(let f=0;f<6;f++)box(a,79.573,25.19+.183*f,3.754,.085,.128,slate,'metal')
      k.body(...on(a,82,25.68),4.731,1.969,4.881)
   }
 }
 for(let j=0;j<4;j++)strip('libRoofRail',69.223,69.334,25.207+.19*j,.066,rim,'metal')
 for(let i=0;i<=20;i++)box(s*(lo+step*i*.5),69.297,25.368,.105,.962,.113,satin,'metal')
 // Lift towers have small, deliberately offset punched windows in a
 // porcelain rainscreen, a shaded glazed stair and a dark recessed joint.
 const a=s*1.154
 box(a,81.717,13.911,9.6,27.941,24.46,0xc3c9cd,'sheet')
 box(a,81.717,28.117,9.94,.534,24.762,al)
 box(a,81.717,28.391,9.48,.167,24.33,slate)
 box(a,69.186,13.71,9.606,27.4,.636,0xb4bcc1,'sheet')
 box(a,68.816,13.751,.241,27.46,.14,0x7e8180,'metal')
 for(const t of duo){
   const v=a+t*2.923/69.21
   box(v,69.122,13.75,.067,27.47,.153,0x88929b,'metal')
 }
 for(let i=0;i<9;i++){
    const r=70.61+i*2.76,u=a+s*5.016/r
    box(u,r,13.943,.098,27.61,.087,0x8d8f8c,'metal')
    if(i%3===0){
      box(u,r,i%2?6.97:18.476,.311,4.961,1.305,slate)
      box(u,r,(i%2?6.97:18.476)-.608,.39,.125,1.31,rim)
    }
 }
 for(const [t,y,w,d] of [[-2.14,5.7,.81,2.26],[2.69,11.47,1.61,1.08],[-1.326,16.91,.87,3.17],[1.914,22.776,1.46,1.26]]){
   const f=a+t/69
   box(f,68.834,y,w+.34,d+.34,.36,flint)
   box(f,68.63,y,w,d,.161,teal,'metal')
   box(f,68.491,y-.5*d,w+.23,.087,.416,rim)
 }
 for(let j=0;j<4;j++)k.body(...on(a,72.49+6.09*j,14.05),8.39,28.3,9.9)
}

function landing(k,s){
 // A pair of stone screens continues the tangent line of the curved bays.
 const p=[[6.82,68.834],[17.499,68.834],[23.68,91.1],[21.558,105.05],[6.82,105.05]]
 if(!k.geos.libraryCore)plate(k,'libraryCore',p)
 k.stamp('libraryCore','brick',0,11.704,center,1,23.582,1,0xaa6a4e,s<0?[0,0,pi]:0)
 k.body(s*11.87,11.43,-155,10.23,23.54,35.88)
 k.body(s*18.884,11.81,-150.31,5.54,23.91,25.97)
 k.stamp('box','sheet',s*13.87,12.573,-172.993,7.749,22.584,.91,0xab7557)
 for(const j of [1.37,5.21,9.15,12.98,16.98,20.728]){
   k.box(s*14.063,j,-173.558,7.37,.168,.273,rim)
 }
 for(const j of [9.668,17.617]){
   k.box(s*j,11.784,-173.933,.678,23.31,1.43,al)
   k.box(s*j,11.793,-174.705,.179,23.09,.156,ice)
 }
 k.box(s*12.298,10.126,-174.21,.911,11.232,.74,satin)
 for(const j of [2.703,18.987,22.588]){
    k.stamp('plane','atrium',s*13.719,j,-173.536,6.375,3.111,1,0x465d65,pi)
 }
 // Recessed stacks flank the breezeway. Keep a 12 m clear centreline all
 // the way from the public steps out to the lake terrace.
 k.stamp('plane','atrium',s*6.791,9.191,-155.99,34.455,8.581,1,0x446267,-s*pi/2)
 for(let i=0;i<=8;i++){
   const z=-138.129-i*4.239
   k.box(s*6.436,9.345,z,.657,9.178,.497,ice)
   k.stamp('box','metal',s*6.067,9.345,z,.114,9.178,.18,0xbebcad)
 }
 for(let i=0;i<5;i++){
    const z=-141-i*7.12
    k.box(s*6.536,9.289,z,.537,.281,6.889,0x665e55)
    k.box(s*5.78,12.896,z,.741,.243,6.557,0xbd8f5e)
    k.box(s*5.774,12.707,z,.467,.054,6.359,0xffd593,0,1.76)
    if(i===2||i===0){
       k.box(s*5.481,5.46,z,1.198,1.007,2.691,0x846e55)
       for(let n=0;n<5;n++)k.stamp('plane','crown',s*5.444,6.317,z+n*.474-.934,1.733,1.137,1,0x688954,[.233,n*.83,-.09],1.31)
    }else{
       k.box(s*5.391,5.433,z,1.231,.22,5.145,0xaf7654)
       for(const t of duo)k.box(s*5.462,5.189,z+t*1.904,.912,.429,.42,slate)
    }
 }
 // Entrance colonnade and the front wing.
 k.box(s*14.332,12.051,-141.66,15.191,24.02,12.46,pearl)
 k.body(s*14.337,11.88,-141.65,15.222,24.28,12.564)
 k.stamp('plane','atrium',s*14.228,10.74,-135.391,13.868,20.11,1,0x3b6268)
 for(let j=0;j<=4;j++)k.box(s*(7.193+j*3.545),11.192,-135.034,.477,21.79,.77,al)
 for(let j=1;j<=5;j++)k.box(s*14.16,.667+j*4.01,-134.773,14.794,.299,1.82,rim)
 for(const x of [7.768,15.572,21.92]){
    k.disc(s*x,11.94,-131.741,1.15,18.06,1.15,rim)
    k.post(s*x,3.05,-131.741,.75,4.122,0xaaa69e)
    k.body(s*x,10.619,-131.741,1.28,20.71,1.29)
    k.pool(s*x,-129,7,10,light,.57)
 }
}

function terrace(k){
 // Concrete deck carried on a visible grid of piles. The projecting slab
 // wraps around the pilasters, keeping openings underneath above the water.
 plate(k,'waterGallery',[[-12,-171.65],[-12,-181.1],[-9.081,-184.07],[-2,-185.73],[9.15,-184.27],[12,-181.51],[12,-171.65]])
 k.stamp('waterGallery','pave',0,4.487,0,1,.781,1,pearl)
 k.body(0,4.483,-178.068,22.984,.78,12.736,'bridge')
 for(const x of [-8.89,-3.82,3.82,8.89])for(const z of [-175.041,-182.01]){
   k.post(x,2,z,.586,4.2,0xaaab9f)
   k.post(x,3.721,z,.742,.881,0x827973)
   k.body(x,2,z,1.12,4.135,1.12)
 }
 const p=[[-11.69,-173.998],[-11.69,-180.98],[-8.89,-183.77],[-2,-185.34],[8.96,-183.86],[11.68,-181.37],[11.68,-174.015]]
 for(let i=1;i<p.length;i++){
   const a=p[i-1],b=p[i],L=Math.hypot(b[0]-a[0],b[1]-a[1])
   for(const y of [5.086,5.435,5.96])k.path([a[0],y,a[1]],[b[0],y,b[1]],.09,y===5.96?.104:.044,y===5.96?0x95755f:slate)
   for(let t=0;t<L;t+=1.242){
     k.post(a[0]+(b[0]-a[0])*t/L,5.385,a[1]+(b[1]-a[1])*t/L,.043,1.14,flint)
   }
   k.path([a[0],4.312,a[1]],[b[0],4.312,b[1]],.728,.123,0xffd393,1.277)
 }
 for(const s of duo){
   k.box(s*8.36,9.42,-171.23,3.298,9.646,3.749,pearl)
   k.post(s*6.09,9.25,-173.468,.314,9.18,rim)
   k.post(s*6.137,9.21,-179.161,.314,9.09,rim)
   for(const z of [-174.212,-180.068])k.body(s*6.128,9.323,z,.622,9.028,1.51)
   k.box(s*8.409,5.198,-178.496,1.31,.64,5.517,flint)
   for(let n=0;n<5;n++){
     const z=-180.441+n
     k.stamp('plane','crown',8.412*s,5.836,z,1.789,1.25,1,0x5e853b,[-.415,n*5.07,0,'YXZ'],1.27)
   }
   seat(k,s*4.06,-177.191,-1,4.86)
 }
 for(let j=0;j<12;j++)k.box(0,14.051,-175.23-j*.479,13,.317,.218,0x89664d)
 k.box(0,13.814,-177.618,13.45,.46,6.693,al)
 k.body(0,13.88,-177.664,13.51,.78,6.672,'bridge')
 k.box(0,14.017,-173.776,19.769,.845,1.684,rim)
 k.box(0,17.073,-173.606,19.793,.499,1.517,pearl)
 k.stamp('plane','atrium',0,15.563,-173.099,18.917,2.937,1,0x486777,pi)
 k.stamp('plane','atrium',0,19.017,-173.031,18.917,3.213,1,0x394d62,pi)
 for(let j=-2;j<=2;j++)k.box(j*3.17,17.432,-173.426,.298,6.014,.43,satin)
 k.box(0,20.948,-172.17,36.332,.452,4.817,al)
 k.box(0,22.691,-173.923,19.031,2.571,1.734,bronze)
 lettering(k,'西南交通大学图书馆',0,22.651,-174.852,16.04,1.938,{angle:pi,power:1.19,ink:'#ffe9bc'})
 k.box(0,24.341,-172.762,37.58,.71,4.741,al)
}

function entrancePlaza(k){
 k.stamp('box','pave',0,.016,-113.616,94,.14,46.72,0xb2a190)
 for(const s of duo){
   k.box(s*11.764,.094,-104.941,.275,.026,25.38,0x5a5556)
   k.box(s*12.391,.094,-104.941,.076,.026,25.38,0x5a5556)
   k.box(s*31.637,.093,-107.144,22.012,.025,.21,0x76615e)
   k.box(s*31.939,.094,-108.061,22.608,.025,.071,0x76615e)
   k.hedge(s*31.757,-130.692,12.531,5.72)
   k.hedge(s*34.052,-99.961,20.83,2.39,true)
   for(let i=0;i<4;i++){
     const x=s*(24.614+5.77*i)
     seat(k,x,-98.242)
     if(i%2===1)k.lamp(x,-107.33,6.217)
   }
   k.tree(s*39.363,-123.344,11.281)
   k.tree(s*44.527,-128.962,9.3,'gold')
   k.tree(s*34.462,-127.66,9.7,'gold')
   k.lamp(s*15.213,-114.032,5.87)
   k.lamp(s*22.634,-120.429,6.53)
   // These two monuments are set back so the centre of the landing
   // remains reachable even on a very shallow approach.
   k.box(s*26.94,1.317,-122.651,3.835,2.59,1.18,0x665344)
   lettering(k,s===1?'图书馆':'自习室',s*26.94,1.621,-122.015,3.492,1.31,{ink:'#f6d592'})
   k.body(s*26.94,1.343,-122.631,3.71,2.594,1.206)
   for(let j=0;j<6;j++){
     k.box(s*9.863,.114,-94.487-j*3.834,2.27,.048,.181,0xa5876b)
   }
 }
 bikes(k,26,-113.751,11);bikes(k,-36,-113.751,9)
 for(let j=0;j<28;j++){
   const h=4.882-j*.171,z=-131.904+j*.49
   k.box(0,h*.5,z,32.604+j*.259,h,.531,j%2?0xae9f90:0xb8a899)
   k.box(0,h-.057,z+.27,32.591+j*.259,.052,.045,0xe0c9ad)
   if(j%7===0)k.box(0,h-.118,z+.287,32.52+j*.259,.033,.044,0xffd59a,0,1.3)
   if(j%2===0)k.body(0,(h-.046)*.5,z+.24,32.6+j*.259,h-.046,.943)
   if(j%4===0)for(const x of [-13,-5.31,5.31,13])k.post(x,h+.486,z,.052,1.041,slate)
 }
 for(const x of [-13,-5.31,5.31,13])k.rod([x,5.921,-132.341],[x,1.09,-118.431],.065,0x806757)
 for(const s of duo)entrance(k,s*17.392,-135.101,6.778,4.893)
}

export function library(k){
 windows(k)
 for(const s of duo){wing(k,s);landing(k,s)}
 k.stamp('box','pave',0,2.465,-151.839,43.386,4.816,39.96,0xb9ab96)
 k.body(0,2.455,-151.81,43.41,4.811,40.01)
 k.box(0,18.981,-154.412,14.16,11.228,37.242,flint)
 k.body(0,18.924,-154.405,14.173,11.12,37.671,'bridge')
 for(let n=0;n<23;n++){
   const z=-135.56-n*1.65
   k.stamp('box','wood',0,13.186,z,13.67,.33,.398,0xba966b)
   if(n%3===1){
      k.box(0,12.961,z,8.43,.072,.131,0xffefbb,0,1.87)
      k.pool(0,z,13.173,9.33,0xffda94,.58,4.897)
   }
 }
 for(const x of [-4.264,-3.861,3.861,4.264])k.box(x,4.882,-152.103,.099,.022,39.392,0x77695b)
 k.box(0,21.391,-142.921,45.671,.644,26.681,rim)
 k.box(0,22.991,-139.72,43.872,3.086,11.763,0xb18568)
 k.box(0,24.407,-143.726,46.107,.858,22.821,rim)
 k.box(0,24.522,-157.801,36.821,.763,29.982,rim)
 k.box(0,24.917,-155.691,33.801,.214,28.83,0x6e7579)
 k.body(0,23.064,-143.718,45.47,3.722,24.3)
 k.box(0,14.034,-135.317,14.17,1.29,1.885,pearl)
 k.stamp('plane','atrium',0,17.752,-135.76,13.154,6.28,1,0x446878)
 k.box(0,22.797,-131.321,26.02,2.883,4.476,0x604540)
 lettering(k,'图书馆',0,22.876,-129.011,13.811,2.824,{ink:'#ffe5ae',shine:'#fff5db',tracking:.79,power:1.32})
 k.box(0,24.375,-131.918,26.589,.448,6.602,al)
 k.body(0,22.987,-131.865,26.441,3.396,6.343,'bridge')
 k.box(0,20.997,-129.552,45.61,.201,.252,0xffd995,0,1.48)
 // A welcoming lettering strip floats high over the broad staircase.
 for(const s of duo)k.box(s*6.793,17.98,-131.592,.21,6.29,.271,0x4f5256)
 k.box(0,14.694,-131.466,14.302,1.331,.77,bronze)
 k.body(0,14.666,-131.476,14.34,1.36,.813,'bridge')
 lettering(k,'西南交通大学',0,14.719,-131.036,11.333,1.284,{ink:'#ffe2af',power:1.13})
 terrace(k)
 entrancePlaza(k)
 k.ao(0,-149,80,69)
}
