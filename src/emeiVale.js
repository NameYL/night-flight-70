import {roof} from './emeiCraft.js'
import {rng,light} from './campusKit.js'
import {lettering,panel} from './campusCraft.js'
import {seat} from './campusLife.js'
const pi=Math.PI,sides=[-1,1],red=0x99402c,copper=0xbd7938,slate=0x4a4845,cream=0xe1d2b1
// An original, unscored continuation of the walk above the moon gate.
// The track stays clear at the altitude of the sightseeing start.
function suspension(k,m){
 const x=-96,first=-354.24,last=-424.83,n=38
 const Z=f=>first+(last-first)*f
 const floor=f=>26.322+1.403*f-2.581*Math.sin(pi*f)**2
 const cable=f=>floor(f)+1.591+5.878*(2*f-1)**2
 const wire=0x423937
 for(let i=0;i<n;i++){
   const a=i/n,b=(i+1)/n,y=(floor(a)+floor(b))*.5,z=(Z(a)+Z(b))*.5
   const angle=Math.atan2(floor(b)-floor(a),Z(a)-Z(b)),len=Math.hypot(Z(a)-Z(b),floor(b)-floor(a))
   k.stamp('box','wood',x,y-.142,z,5.618,.281,len+.019,0x885d40,[angle,0,0])
   k.body(x,y-.231,z,5.57,.53,len,'bridge')
   for(let j=0;j<4;j++){
      const f=(i+.5+j*.25-.375)/n
      k.box(x,floor(f)+.009,Z(f),5.57,.026,.043,slate,[angle,0,0])
   }
   for(const s of sides){
      const X=x+s*2.521
      k.box(X,y-.247,z,.37,.493,len+.028,wire,[angle,0,0])
      k.box(X,y+1.223,z,.167,.126,len+.054,red,[angle,0,0])
      for(const h of [.399,.813])k.box(X,y+h,z,.062,.055,len+.089,slate,[angle,0,0])
      k.post(X,floor(a)+.493,Z(a),.081,1.493,slate)
      k.body(X,y+.618,z,.189,1.336,len,'bridge')
      k.rod([X,cable(a),Z(a)],[X,cable(b),Z(b)],.117,wire)
      if(i%2===0){
        k.rod([X,floor(a)+1.193,Z(a)],[X,cable(a),Z(a)],.033,0xd4b183)
        k.body(X,(floor(a)+cable(a))*.5,Z(a),.142,cable(a)-floor(a),.142,'bridge')
      }
      if(i%4===2){
        k.post(X,floor(a)+1.385,Z(a),.183,.213,0xffc685,2.34)
        k.pool(X,Z(a),4.511,5.891,0xffac52,.588,floor(a)+.084)
      }
   }
 }
 for(const a of [0,1]){
   const z=Z(a),y=floor(a)
   for(const s of sides){
     const X=x+2.611*s
     k.block(X,y+3.3,z,.563,8.684,.644,red)
     k.box(X,y+7.732,z,.901,.341,1.34,slate)
     for(const Y of [.537,5.942,6.551,7.47])k.box(X,y+Y,z,.641,.15,.744,copper)
   }
   k.box(x,y+6.474,z,6.51,.52,.544,red)
   k.body(x,y+6.474,z,6.51,.52,.544,'bridge')
   k.box(x,y+6.113,z,6.43,.154,.699,copper)
 }
 const z=last-10.019,h=floor(1)
 k.stamp('box','pave',x,h-1.41,z,24.129,2.82,20.176,0xbba590)
 k.body(x,h-1.413,z,24.012,2.831,20.191,'bridge')
 for(const s of sides){
   for(const j of sides){
     const X=x+4.439*s,T=z+4.33*j
     k.post(X,h+3.549,T,.431,7.251,red)
     k.body(X,h+3.6,T,.811,7.132,.804)
     k.post(X,h+.441,T,.722,.941,slate)
     for(let u=0;u<4;u++)k.box(X,h+6.116+.242*u,T,1.45+.375*u,.23,1.397+u*.456,u%2?red:copper)
     const V=x+6.248*s,D=z+5.613*j
     k.post(V,h+5.897,D,.45,.921,0xff6a29,1.622)
     for(const delta of [-.52,.52])k.post(V,h+5.887+delta,D,.323,.16,copper)
     k.post(V,h+5.11,D,.102,.538,0xde9714)
     k.glows.push(V,h+5.89,D)
     k.pool(V,D,11,11,0xffb73c,.63,h+.157)
   }
   for(const n of [0,1,2,3,4,5,6,7,8,9]){
     const X=x+(4.54+n*.736)*s,T=z+9.848
     k.post(X,h+.632,T,.123,1.28,red)
     if(n%3===0)k.post(X,h+1.396,T,.188,.131,copper)
     k.box(X,h+1.232,T,.77,.174,.19,red)
     k.box(X,h+.642,T,.773,.103,.145,copper)
   }
   seat(k,x+7.541*s,z+6.29,1,h)
   k.box(x,h+6.547,z+s*4.31,12.56,.516,.47,red)
   k.box(x,h+6.262,z+s*4.31,12.39,.093,.51,copper)
   k.box(x+4.43*s,h+6.71,z,.503,.881,11.25,red)
   k.box(x+s*5.25,h-7.453,z,1.661,12.281,11.813,0x756459)
   k.body(x+s*5.25,h-7.453,z,1.661,12.281,11.813)
   k.rod([x+s*5.469,h-2,z+5.35],[x+s*5.469,h-8,z-4.63],.362,red)
 }
 k.box(x,h+6.377,z+4.619,4.77,1.458,.481,0x243c3d)
 lettering(k,'听风阁',x,h+6.347,z+4.929,4.323,1.527,{ink:'#ffe6a9',power:1.273})
 roof(k,m,x,z,h+7.642,17.35,15.132,2.615)
 k.body(x,h+7.104,z,15.982,1.57,14.539,'bridge')
 k.body(x,h+6.263,z+4.436,4.793,1.37,.707,'bridge')
 k.stamp('box','brick',x,h+9.119,z,8.41,3.78,7.211,0x703325)
 for(const side of sides){
   k.stamp('plane','glass',x,h+9.998,z+side*3.635,8.4,2.749,1,red,side<0?pi:0)
   for(let i=-4;i<=4;i++)k.box(x+i*.911,h+10,z+side*3.699,.121,2.449,.192,copper)
   k.box(x,h+9.311,z+side*3.803,9.129,.093,.084,light,0,1.743)
 }
 k.body(x,h+9.725,z,9.56,4.176,8.611)
 roof(k,m,x,z,h+11.356,13.88,10.69,2.452)
 k.body(x,h+12.387,z,6.364,2.771,4.176)
 // Buttresses key the terrace into the slope. Between them are the
 // slate-blue outcrops seen from under the span.
 const r=rng(17419)
 for(const side of sides){
   const X=x+side*11.887
   for(let i=0;i<=12;i++){
     const Z=z-9.723+1.626*i
     k.post(X,h+.584,Z,.112,1.234,red)
     if(i%3===0)k.post(X,h+1.318,Z,.202,.139,copper)
   }
   for(const y of [.514,1.163])k.box(X,h+y,z,.117,.159,19.715,red)
   for(let i=0;i<5;i++){
     const T=z-8.68+i*3.822
     k.block(X-side*.842,h-6.346,T,1.176,11.97,1.461,0x786752)
     k.box(X-side*.842,h-2.758,T,1.83,1.82,2.528,0x77604c)
     k.box(X-side*.842,h-5.227,T,1.258,5.683,1.591,0x786252)
     if(i%2)k.box(X-side*.842,h-4.323,T,1.34,7.707,1.462,slate)
   }
   if(side===1)for(const y of [-.34,-2.021,-2.627]){
      k.box(x,h+y,z,24.517,.226,20.422,0x937e61)
      k.box(x,h+y-.19,z,24.482,.125,20.39,0x514137)
   }
   for(let j=0;j<19;j++){
      const px=X+side*(1.26+r()*4.33),pz=z-13.186+r()*21.321
      const y=k.grid.ground({x:px,z:pz})
      const w=3.149+5*r(),size=Math.max(2,Math.min(12,h-y-.793))
      k.stamp('leaf','solid',px,y+.449*size,pz,w,size*1.33,5.961,j%3?0x605e59:0x706e63,[.23*r(),4.36*r(),.399*r()])
      k.body(px,y+.417*size,pz,.672*w,size*.834,3.86)
   }
   k.hedge(x+8.835*side,z-6.548,3.87,4.619,true,h)
   k.tree(x+8.848*side,z-6.397,side>0?7.823:8.911,side>0?'pink':'pine',h+.568)
   k.hedge(x+10.571*side,z+.471,1.981,6.567,false,h)
   k.tree(x+21.86*side,z-1.361,13.751,'pine',k.grid.ground({x:x+21.86*side,z:z-1.361}))
 }
 lettering(k,'山月归途',x,h+6.471,z+4.292,4.32,1.39,{angle:pi,ink:'#fdd79d'})
 for(let i=0;i<9;i++){
    const Z=z-10.168-i*.83
    const top=h+.137+i*.216
    k.block(x,top-4.1,Z,9.19,8.098,.861,0x847564)
    k.box(x,top-.064,Z,9.468,.135,.91,0xc7b7a5)
    for(const s of sides){
       const X=x+s*4.345
       k.post(X,top+.46,Z,.079,1.034,red)
       k.box(X,top+.969,Z,.146,.081,.904,red,[.255,0,0])
    }
 }
 // A narrow final stair fades into the climbing path above the valley.
 const z0=z-17.244
 let level=h+1.864
 for(let j=0;j<29;j++){
   const Z=z0-j*.633,Y=Math.max(level+.026,k.grid.ground({x,z:Z})+.146)
   const W=8.704-3.326*Math.min(1,j/9)
   k.block(x,Y-3.01,Z,W,5.975,.659,0x877862)
   k.box(x,Y-.059,Z,W+.28,.13,.686,0xaaa292)
   if(j%6===1)for(const s of sides){
     k.post(x+s*W*.419,Y+.441,Z,.23,.931,slate)
     k.post(x+s*W*.419,Y+.978,Z,.216,.114,0xffc778,1.3)
   }
   level=Y
 }
}

const slateDark=0x363d40
function path(k,x1,z1,x2,z2,w=4.56,h=.072){
 const x=(x1+x2)*.5,z=(z1+z2)*.5
 const d=Math.hypot(x2-x1,z2-z1),a=Math.atan2(x2-x1,z2-z1)
 k.stamp('box','pave',x,h-.13,z,w,.26,d+1.34,0xb0a190,a)
 for(const s of sides)k.box(x+s*Math.cos(a)*.497*w,h,z-s*Math.sin(a)*.497*w,.134,.151,d+1,0x887661,a)
}
function courtHouse(k,x,z,w,d,floors,c,green=false){
 const h=floors*3.887,slope=Math.atan2(2.814,d/2)
 k.stamp('box','brick',x,h*.5,z,w,h,d,c)
 k.body(x,h*.5,z,w,h,d)
 k.ao(x,z,w*1.53,d*2.47)
 for(const s of sides){
    const X=x+s*(w*.5+.035),Z=z+s*(d*.5+.033)
    k.stamp('plane','glass',x,h*.5,Z,w-.56,h-.22,1,c,s<0?pi:0)
    k.stamp('plane','glass',X,h*.5,z,d-.49,h-.21,1,c,s*pi/2)
    k.stamp('box','tile',x,h+1.436,z+s*d*.25,w+1.79,.296,Math.hypot(d*.5,2.814)+1.66,green?0x44675c:slateDark,[s*slope,0,0])
    k.box(x,h-.201,Z,w+1.513,.31,1.892,cream)
    if(!k.geos.teaGable)panel(k,'teaGable',[[-.5,0],[.5,0],[0,1]])
    if(s===1)k.stamp('teaGable','brick',x,h-.039,z,d,2.8,w+.076,c,pi*.5)
    for(let j=0;j<2;j++)k.box(X,h*.5,z+(j-.5)*(d-1.719),.307,h,.433,cream)
    for(let j=0;j<floors;j++)k.box(x,3.887*(j+1)-.269,Z,w+.361,.179,.349,0xc6bba8)
 }
 k.box(x,h+2.884,z,w+2.26,.117,.482,slate)
 k.body(x,h+.698,z,w,1.435,d*.751)
 k.body(x,h+2.06,z,w,1.344,d*.32)
 const Z=z+.5*d
 k.box(x,2.137,Z+1.461,w+.681,.224,3.132,0x795339,[.15,0,0])
 k.box(x,1.396,Z+.119,3.366,2.676,.218,0x452f24)
 k.box(x,.186,Z+1.361,w+.341,.386,3.173,0x9b8f7b)
 const count=Math.floor(w/4.143)
 for(let j=0;j<=count;j++){
    const X=x+w*((j+.5)/(count+1)-.5)
    if(Math.abs(X-x)<1.549)continue
    k.box(X,1.413,Z+2.738,.283,2.279,.271,0x6f4635)
    k.box(X,.456,Z+2.738,.453,.335,.486,slate)
    if(j%2===1){
       k.post(X,1.722,Z+2.984,.224,.387,0xffad62,1.432)
       k.pool(X,Z+4.127,7,7,light,.412)
    }
 }
}
function village(k,r){
 // Staggered lanes and courts on the flat shoulder above the stadium.
 k.road(132.61,-236,79.66,13.014)
 k.road(172.398,-279.436,11.769,99.772)
 k.road(122.412,-329.313,308.198,9.102)
 k.road(272.371,-112.871,9.739,432.147)
 k.lights(131.65,-236,76.322,13.217,27.83,5.31,0xffca84,true)
 k.lights(172.398,-279.036,12.293,87.623,19.142,5.31,0xffca84,true)
 k.lights(118.818,-329.313,292.41,10.111,31.75,5.31,0xffca84,true)
 for(const [x,z,w,d,n,c] of [[98,-294,42,16,4,0xbeae95],[112,-266,57,12,3,0xc3b59d],[151,-299,20,13,3,0xaf7157],[221,-294,67,16,4,0xc2a07e],[212,-258,34,16,2,0x914635],[-236,-317,51,14,3,0xb69169],[-241,-284,45,14,2,0xd0b59a]]){
   courtHouse(k,x,z,w,d,n,c,n>=4)
   path(k,x-w*.5-4,z+d*.5+6.72,x+w*.5+3.06,z+d*.5+6.72,4.11)
   k.lamp(x-w*.5+2.23,z+d*.5+8.861,5.185,light,true)
 }
 for(const x of [68,134,186,259,-269,-204]){
   path(k,x,-325,x,x<0?-237:-243,4.41,.063)
 }
 path(k,-277,-247,-222,-242,6.1)
 path(k,-268,-336,-205,-337,6.31)
 path(k,263,-244,186,-244,5.832)
 path(k,247,-245,247,-278,5.493)
 path(k,261,-221,261,65,4.78)
 path(k,120,-12,165,-12)
 path(k,141,62,262,62,7.154)
 path(k,256,203,255,62,5.99)
 path(k,-246,120,-188,120,5.543)
 path(k,-216,211,-216,121,5.172)
 path(k,-271,190,-216,190,5.671)
 path(k,-266,6,-266,189,4.321)
 for(const [x,z,w,d,n,c] of [[-247,151,32,11,2,0xd2bd9d],[-244,174,33,10,2,0xb99378],
   [-222,86,23,14,3,0xb36952],[246,95,11,28,3,0xc2a382],[129,163,37,13,3,0xc2ab88],[72,156,39,11,2,0xecdfbe]]){
    courtHouse(k,x,z,w,d,n,c,n===2)
 }
 path(k,-264,162,-218,162,5.7)
 path(k,38,177,151,177,5.449)
 path(k,45,177,45,120)
 path(k,40,116,151,116,5.772)
 path(k,-173,149,-45,149,6.102)
 path(k,-76,178,-77,149,5.314)
 // A low hillside road joins the gate approach. A tea plot is planted
 // outside the wall instead of a line of towers, specific to this valley.
 k.road(0,213.73,544.35,10.526)
 k.road(272.399,161.31,9.722,96.993)
 k.road(-271.489,195.662,9.694,35.72)
 k.lights(0,214,506,10.458,32,5.731,0xffc776,true)
 for(const x of [-141,-58,60,150])k.road(x,200.474,5.52,20.32,'path')
 for(let j=0;j<=6;j++){
   const z=-314.5+j*10.17
   k.lamp(267.09,z,4.371,0xffb97a,true)
 }
}
function tea(k,r,x,z,rows,length){
 // Follow the actual collision surface for each section. The rows
 // curve around a knoll below the forest boundary.
 for(let row=0;row<rows;row++){
   const cx=x+(row%2===0?.43:-.4)
   const n=Math.floor(length/4.801)
   const p=f=>{
      const X=cx+(f-.5)*length
      const Z=z+row*3.302+5.32*Math.sin(X*.051+.051*row)+1.21*Math.cos(.13*X)
      return [X,k.grid.ground({x:X,z:Z}),Z]
   }
   for(let j=0;j<n;j++){
      const a=p(j/n),b=p((j+1)/n)
      const X=(a[0]+b[0])*.5,Y=(a[1]+b[1])*.5,Z=(a[2]+b[2])*.5
      const l=Math.hypot(b[0]-a[0],b[2]-a[2])
      const angle=Math.atan2(a[2]-b[2],b[0]-a[0]),slope=Math.atan2(b[1]-a[1],l)
      k.stamp('box','lawn',X,Y+.327,Z,l+.79,.989,1.534,row%2===0?0x597a3c:0x4d6e2a,[0,angle,slope,'YXZ'])
      for(let a=-1;a<=1;a++){
         const off=l*.328*a
         k.stamp('plane','crown',X+Math.cos(angle)*off,Y+.788+off*slope,Z-Math.sin(angle)*off,3.35,2.447,1,
           j%2?0x7b9a4d:0x59853e,[-1.029,angle,.21*r(),'YXZ'],1.26)
      }
   }
 }
}
function groves(k,r){
 // Keep the image dense around the perimeter and airy along training
 // lines. There is no per-frame work here and the low-detail trees are
 // split into normal distance and frustum batches.
 const row=(x,z,dx,dz,N)=>{
   for(let j=0;j<N;j++){
     const X=x+dx*j+(r()-.5)*2.46,Z=z+dz*j+(r()-.5)*2.12
     const H=7.671+6.2*r()
     const blocked=k.grid.nearby({x:X,z:Z}).some(o=>X>o.x0-2.61&&X<o.x1+2.61&&Z>o.z0-2.61&&Z<o.z1+2.61)
     if(blocked||Math.abs(X+193)<11||Math.abs(X)<31)continue
     if(j%7===1){k.tree(X,Z,.82*H,j%3?'pink':'leaf');continue}
     const a=r()*3.141,tint=j%4?0x376047:0x537b4d
     k.body(X,H*.264,Z,.393,H*.554,.385,'tree')
     k.stamp('bough','wood',X,.297*H,Z,.42,.632*H,.38,0x543c2f)
     for(let i=0;i<3;i++)k.stamp('plane','fir',X,H*.523,Z,H*.68,H,1,tint,[.071,a+i*1.04,.055,'YXZ'],1.34)
     k.stamp('plane','crown',X,H*.648,Z,.65*H,.586*H,1,tint,[-1.214,a,.141,'YXZ'],1.13)
   }
 }
 row(-269,202,8.448,0,61)
 row(-268,225,9.85,0,57)
 row(-181,175,9.52,0,12)
 row(-160,154,10.24,0,11)
 row(-116,105,9.764,0,8)
 row(93,122,8.92,0,16)
 row(103,-82,.13,9.53,14)
 row(65,-260,0,-8.468,11)
 row(96,-342,9.673,0,18)
 row(86,-318,8.974,.052,20)
 row(182,-299,0,8.54,10)
 row(143,-201,0,7.83,20)
 row(255,-228,0,8.04,26)
 row(283,-349,0,8.12,68)
 row(-286,-340,0,8.13,68)
 row(-269,-342,8.1,0,14)
 row(-232,-226,0,8.16,34)
 row(209,-220,8.52,0,6)
}

export function valley(k,m){
 suspension(k,m)
 const r=rng(1987)
 village(k,r)
 groves(k,r)
 tea(k,r,-126,232,7,146)
 tea(k,r,104,234,8,112)
 tea(k,r,145,-376,8,141)
 tea(k,r,83,-339,3,78)
 tea(k,r,-98,125,5,119)
}
