import {railMouths} from './campusHorizon.js'
import {bikes,seat} from './campusLife.js'
import {rng} from './campusKit.js'
const sides=[-1,1],pi=Math.PI,warm=0xffd594,cool=0x82deff,
      ink=0x293949,stone=0xa8b5b8,navy=0x27495b,panel=0x1e3857
// A lit cut-and-cover mouth, stepped retaining walls and short concrete
// liner at each end hide the timetable wrap inside the mountain.
function tunnel(k,A,Z){
 const s=Math.sign(Z),x=198,at=t=>Z+s*t
 const rail=16.28
 k.block(x,7.16,at(12),15.2,14.5,24.02,0x676f70)
 k.block(x,26.38,at(15.53),17.28,2.17,32.25,stone)
 k.box(x,27.547,at(15.53),16.73,.25,32.1,0x538051)
 k.block(x,20.46,at(15.5),13.6,11.58,.51,0x101622)
 for(const sign of sides){
    const a=x+sign*7.39
    k.block(a,20.19,at(15.52),2.28,12.41,31.21,0x586879)
    for(let i=0;i<4;i++){
       const h=24.87-3.75*i
       k.block(x+sign*(11.68+i*6.08),h*.5,at(10.37),6.12,h,19.28,0x758387)
       k.box(x+sign*(11.68+i*6.08),h+.22,at(10.37),6.34,.61,19.53,stone)
       k.box(x+sign*(11.68+i*6.08),h*.5,at(.52),.47,h,.82,0x899ba2)
       k.box(x+sign*(9.85+i*6.08),h-.19,at(.61),2.29,.244,.71,warm,0,1.32)
    }
    k.box(a,20.55,at(-.16),2.18,11,.43,stone)
    k.box(a+.14*sign,20.63,at(-.41),.71,9.19,.26,ink)
    k.box(a+.14*sign,20.63,at(-.57),.18,8.66,.15,cool,0,2.13)
    k.box(x+sign*5.97,20.59,at(6.18),.22,8.8,13.56,ink)
    k.box(x+sign*4.73,24.04,at(6.44),3.87,1.64,13.86,ink,[0,0,-sign*.77])
    for(let j=0;j<4;j++){
      const z=at(j*3.99)
      k.box(x+sign*5.81,19.44,z,.29,4.82,.265,cool,0,j===0?2.88:1.367)
      k.box(x+sign*4.579,23.15,z,3.51,.205,.265,cool,[0,0,-sign*.81],1.74)
      k.pool(x+sign*3.2,z,4.11,8.69,cool,.41,rail+.32)
    }
    for(let n=0;n<6;n++){
      const t=3.21+n*3.94,pair=sign*(n+.92)
      k.stamp('plane','crown',x+pair*1.27,28.089,at(t),4.53,3.61,1,n%2?0x658156:0x406749,[.6,.24*n,0])
    }
 }
 k.box(x,26.507,at(-.74),13.57,2.722,.47,navy)
 A.label(s<0?'北岭隧道':'南岭隧道',x,26.52,at(-1.07),9.87,2.19,s<0?0:pi,0xffe4b2)
 k.box(x,27.979,at(-.52),17.811,.34,1.63,stone)
 k.box(x,27.819,at(-1.375),17.69,.117,.13,warm,0,2.48)
 k.box(x,14.62,at(-.092),17,.74,.43,stone)
 k.box(x,24.379,at(5.97),7.61,1.87,13.22,ink)
}
// Small groups of trees follow the real terrain beneath each trunk.
// One upright pair, an angled crown and a shoulder branch are enough
// to keep the edge green without a full signature tree at every point.
function gardens(k,A){
 const rnd=rng(199617)
 const bush=(x,z,h,bright=false,woods=false)=>{
   const y=k.grid.ground({x,z}),a=rnd()*3.14
   const c=bright?0xbb7c39:woods?0x3f6743:0x587a41
   k.stamp('bough','wood',x,y+h*.238,z,h*.043,h*.639,h*.04,0x4c3b2d)
   if(h>4.75)k.body(x,y+h*.24,z,h*.04,h*.61,h*.04,'tree')
   k.stamp('plane','crown',x,y+h*.704,z,h*.977,h*.961,1,c,[.156,a,-.162,'YXZ'],1.081)
   k.stamp('plane','crown',x,y+h*.688,z,h*.989,h*.948,1,c,[-.29,a+1.53,.22,'YXZ'],.927)
   k.stamp('plane','crown',x,y+h*.772,z,h*.976,h*.922,1,c,[-1.353,a,.252,'YXZ'],1.312)
   k.stamp('plane','crown',x+Math.cos(a)*h*.208,y+h*.544,z-Math.sin(a)*h*.208,h*.712,h*.581,1,c,[.596,a,.549,'YXZ'],.857)
 }
 for(const Z of railMouths){
   const dir=Math.sign(Z)
   for(const s of sides){
     for(let j=0;j<127;j++){
       const x=198+s*(35.4+103*rnd()),z=Z+(rnd()*91-1.47)*dir
       bush(x,z,3+rnd()*9,j%13===1,true)
     }
     for(let j=0;j<27;j++)
       bush(198+s*(9.98+22*rnd()),Z-dir*(3.85+rnd()*4.31),2.12+rnd()*5.02,j%8===5,true)
   }
 }
 // A pedestrian continuation on the other side of the zebra crossing.
 // Birch paths, two canopies and a small, low garden with seating.
 const patch=(x,z,w,d)=>k.stamp('box','pave',x,.013,z,w,.084,d,0xb7b4a6)
 patch(0,246.49,17.64,48.56)
 patch(0,230.63,520,8.817)
 patch(0,263.7,682,5.84)
 patch(0,291.28,682,6.07)
 for(const s of sides){
   const x=67*s
   patch(x,244,34,21)
   shelter(k,x,242.81,4,4.96)
   bikes(k,x-10.21,247.74,15)
   for(let u=-2;u<=2;u++){
     const X=x+u*5.21
     if(u%2)seat(k,X,238.55,-1)
     else k.stamp('box','sheet',X,.32,238.04,3.53,.45,1.673,navy)
   }
   for(let j=0;j<16;j++){
     const p=16.3+j*9.346
     if(p>=46&&p<86)continue
     k.tree(p*s,242.17,5.66+rnd()*3.7,j%5===3?'pink':'leaf')
     if(j%3===0)k.lamp(p*s,236.22,5.42,warm)
     if(j%2)seat(k,p*s,235.63,-1)
     k.hedge(p*s,247,7.98,1.35,j<=4)
   }
   for(let j=0;j<36;j++){
     const X=(18+j*9.03)*s
     if(X>185&&X<209)continue
     bush(X,295.79,6.83+rnd()*3.1,j%8===3)
     if(j>21)bush(X,253.3,7.51+rnd()*4.2,j%6===4)
   }
   for(let j=0;j<5;j++){
      const X=s*(61+j*66)
      if(j===2&&s>0)continue
      patch(X,299.51,36.11,15.46)
      const p=X-4.27*s
      k.stamp('box','metal',p,4.16,305.33,14.76,.429,5.21,stone)
      k.box(p,3.911,302.719,14.59,.19,.151,warm,0,1.967)
      for(const q of sides){
         k.post(p+6.959*q,2.21,303.42,.187,4.371,ink)
         k.stamp('box','metal',p+1.47*q,1.56,306.46,2.81,3,1.03,0x405965)
      }
      k.body(p,3.99,305.33,14.76,.436,5.21,'bridge')
      k.pool(p,302.63,18,12,warm,.63)
   }
 }
 // A pair of narrow, curved bands guide the pedestrian eye along the
 // stone inset. The central 12 metres are unobstructed at flight level.
 for(const s of sides){
   for(const t of sides){
     const a=s<0?pi:0
     const start=a+(t<0?.37:-1.19)
     const end=a+(t<0?1.19:-.37)
     A.arc(0,246.11,11.62,17.16,.133,.133,start,end,0xbdb2a1,5)
     A.arc(0,246.11,14.52,16.81,.59,.59,start,end,0x567442,5)
     A.arc(0,246.11,14.52,14.52,.59,.09,start,end,0xb79d72,5)
     A.arc(0,246.11,14.41,14.53,.59,.59,start,end,0xffd38b,0,1.58)
   }
   for(let j=0;j<5;j++){
      const z=228.34+j*9.446
      k.box(s*6.27,.083,z,.162,.042,8.52,0x274553)
      k.box(s*6.67,.105,z,.085,.04,3.72,warm,0,1.413)
   }
 }
 // The road behind the sports field ties its service doors and the
 // long east and west cycleways into the perimeter boulevard.
 k.road(0,-477.1,532,13)
 k.road(-155,-464,17,26.16)
 k.road(222,-464,17,26.16)
 k.road(0,-533,19,99.66)
 patch(0,-492,411.22,5.52)
 patch(0,-560.81,608.15,6.26)
 for(const s of sides){
   for(let j=0;j<26;j++){
     const x=(18.63+j*10.33)*s
     if(Math.abs(x-198)<13.31)continue
     bush(x,-567.391,5.816+rnd()*4.57,j%9===1,true)
     if(j<14){
       bush(x,-487.49,6.24+rnd()*3.53,j%8===2)
       if(j%3===0)k.lamp(x,-496.215,6.51,cool)
     }
   }
   for(let j=0;j<3;j++){
     const x=s*(51+j*51)
     patch(x,-502.914,30.66,17.942)
     patch(x+s*20.221,-524.89,4.11,67.62)
     k.stamp('box','metal',x,1.531,-501.19,11.17,3.06,.91,navy)
     for(let i=-2;i<3;i++)k.box(x+i*1.8,1.49,-500.68,1.57,2.615,.11,0x65949c)
     k.box(x,3.177,-501.19,13.571,.261,3.88,stone)
     k.box(x,3.067,-499.187,12.49,.193,.16,warm,0,1.243)
     k.body(x,1.63,-501.19,11.19,3.24,.94)
     k.pool(x,-499.28,17,12,warm,.53)
   }
 }
}
// Steel Y frames carry staggered photovoltaic panels. Light bars illuminate
// the low-level bike bays without baking the panels into the stands.
function shelter(k,x,z,bays,y){
 const w=bays*6.31
 for(let i=0;i<=bays;i++){
    const X=x-w*.5+i*6.31
    k.stamp('box','metal',X,(y-.34)*.5,z,.311,y-.34,.381,ink)
    k.body(X,y*.47,z,.338,y*.948,.417)
    for(const s of sides){
      k.rod([X,y-1.94,z],[X,y-.317,z+s*3.39],.143,stone)
      k.rod([X,y-.391,z],[X,y-.227,z+s*3.75],.126,ink)
    }
    if(i===bays)continue
    const px=X+3.155
    for(const s of sides){
      k.box(px,y-.49,z+s*3.44,6.15,.12,.19,warm,0,1.75)
      for(let j=-2;j<=2;j++){
        const Xp=px+j*1.224
        k.stamp('box','metal',Xp,y-.114,z+s*1.79,1.212,.195,3.526,stone,[-s*.09,0,0])
        k.stamp('box','metal',Xp,y+.013,z+s*1.79,1.154,.074,3.466,panel,[-s*.09,0,0])
      }
    }
    k.pool(px,z,13.43,12.41,warm,.59)
 }
 k.body(x,y-.07,z,w,.53,7.22,'bridge')
}
// Courts are dimensioned independently of the stadium slab. Service
// boxes, doubles alleys, tape, centre notch and lit net posts are all 3D.
function tennis(k){
 const mint=0x216867,clay=0x2d6280
 function court(x,z){
   const line=(x,z,w,d)=>k.box(x,.187,z,w,.023,d,0xd2eee2,0,.829)
   k.box(x,.081,z,18.37,.087,35.79,mint)
   k.box(x,.136,z,11.06,.047,23.88,clay)
   line(x,z,.087,12.79)
   k.body(x,.73,z,12.863,1.16,.043)
   for(const s of sides){
      line(x,z+s*6.4,8.31,.089)
      line(x,z+s*11.89,11.06,.105)
      line(x+s*4.115,z,.099,23.88)
      line(x+s*5.485,z,.096,23.88)
      line(x,z+s*11.71,.089,.34)
      k.post(x+s*6.397,.766,z,.058,1.228,stone)
      k.rod([x+s*6.397,1.342,z],[x,1.102,z],.032,0xeaf2fc)
      for(let j=0;j<7;j++)k.rod([x+s*6.397,.292+j*.151,z],[x,.275+j*.13,z],.021,navy)
      for(let i=0;i<=32;i++)k.box(x+s*i*.197,.66+i*.003,z,.021,.916+i*.004,.016,navy)
   }
 }
 for(const [x,z,pairs] of [[-112.71,-351.36,4],[112.62,-428.14,2]]){
   const len=pairs*37.751
   k.stamp('box','pave',x,.009,z,44.09,.071,len+3.39,0xb6ac98)
   for(let j=0;j<pairs;j++){
     const Z=z-len*.5+(j+.5)*37.751
     for(const s of sides){
       const X=x+20.641*s
       court(x+s*9.573,Z)
       k.post(X,4.632,Z,.135,9.194,navy)
       k.box(X,9.25,Z,.811,.41,2.43,stone)
       k.box(X-.42*s,9.071,Z,.38,.294,2.18,0xe1f8ff,[0,0,-s*.476],2.02)
       k.pool(X-9*s,Z,27,38,0xf3edd1,.847,.212)
       k.body(X,4.73,Z,.303,9.44,.293)
       for(let i=0;i<2;i++){
         const FZ=Z+(i?14.573:-14.573)
         k.post(X,1.173,FZ,.103,2.38,navy)
         k.box(X,2.29,FZ, .093,.093,8.63,stone)
         k.body(X,.802,FZ,.12,1.58,8.61)
         k.box(X,.753,FZ,.083,1.368,8.61,0x294c4a)
       }
     }
     if(j+1!==pairs)k.road(x,Z+18.872,64,1.71,'path')
   }
   for(const s of sides)k.body(x,.948,z+s*(len*.5+.24),40.39,1.89,.133)
   for(const s of sides)for(let i=-5;i<=5;i++){
     const v=z+s*(len*.5+.24),X=x+i*3.67
     k.post(X,1.297,v,.093,2.62,navy)
     k.box(X,2.57,v,3.698,.113,.106,stone)
     k.box(X,.93,v,3.67,1.758,.116,0x346055)
   }
   const U=z+len*.5+(x<0?8:9.3)
   k.stamp('box','pave',x,.009,U,41,.073,10.01,0x958d7e)
   shelter(k,x,U,5,4.05)
   for(const i of [-2,-1,0,1,2])seat(k,x+6.306*i,U-1.27,-1)
 }
 const x=-111.876,z=-449
 k.stamp('box','pave',x,.008,z,44.92,.067,34.28,0x9b9a91)
 for(const s of sides){
   shelter(k,x,z+9.52*s,6,4.94)
   for(const off of [-12.27,1.25])bikes(k,x+off,z+10.74*s,9)
   for(let i=-5;i<=5;i++){
     const X=x+i*3.41
     k.box(X,.371,z+9.52*s,.273,.646,.283,ink)
     k.box(X,.611,z+9.52*s,.281,.09,.296,cool,0,1.34)
   }
 }
}

export function eastGardens(k,A){
 for(const z of railMouths)tunnel(k,A,z)
 gardens(k,A)
 tennis(k)
}
