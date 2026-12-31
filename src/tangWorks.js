import {rng,light,ink} from './campusKit.js'
import {oldMouths} from './campusHorizon.js'
import {arc,base,cream,faces,passage,roof,sash,wall,wood,plaque} from './tangArchitecture.js'
const pi=Math.PI,x=193,clay=0x863e2c,stone=0xb9a48d,coal=0x342f2c
// An arched brick tunnel looking back along the main line. The line
// extends beyond the portal until the terrain fully encloses the train.
function bore(k,z){
  const r=4.874,y=5.04
  passage(k,x,y,z,r,4.77,13.22,2.6,clay)
  arc(k,x,y,z+1.43,r,4.75,.65,cream)
  arc(k,x,y,z+1.511,5.586,5.448,.593,0x583932,true)
  k.box(x,10.647,z+1.652,1.068,.947,.46,stone)
  k.box(x,13.636,z,17.07,.74,3.58,cream)
  k.box(x,13.189,z,16.64,.27,3.41,base)
  plaque(k,'旧 线',x,11.858,z+1.403,5.08,1.452)
  for(const s of faces){
     const a=x+s*6.34
     wall(k,a,6.633,z,2.984,13.266,2.61,clay)
     k.body(a,6.615,z,3.023,13.26,2.67)
     k.box(a-s*1.202,2.54,z+1.51,.724,5.176,.448,cream)
     k.box(a,1.43,z+1.6,3.281,2.923,.481,base)
     k.box(a,5.02,z,3.456,.362,3.911,stone)
     k.box(a+s*1.201,6.69,z+1.31,.932,12.889,1.09,clay)
     for(let j=0;j<4;j++){
        const dx=x+s*(10.331+j*4.956),h=11.546-2.27*j
        wall(k,dx,h*.5,z-5.71,4.98,h,13.93,clay)
        k.body(dx,h*.5,z-5.71,4.98,h,13.93)
        k.box(dx,h+.219,z-5.714,5.151,.473,14.523,stone)
        k.box(dx,.641,z+1.411,5.06,1.287,.521,base)
        k.box(dx+s*2.14,h*.5,z+1.46,.57,h,.738,0x755844)
     }
     wall(k,a,5.12,z-12.57,2.879,10.24,24.23,0x382929)
     k.body(a,5.12,z-12.57,2.874,10.24,24.23)
     for(let n=0;n<4;n++){
        const Z=z-4.3*n-2.461
        arc(k,x,y,Z,r,4.841,.44,0x4d4443)
        k.post(x+4.18*s,4.93,Z,.216,.689,0xffcb72,1.69)
        k.pool(x+4.21*s,Z,5.6,7.18,light,.44)
     }
  }
  k.block(x,11.448,z-12,15.85,3.52,23.342,0x535051)
  k.block(x,5.138,z-17.225,10.21,10.276,.51,0x0d1321)
}
// An open repair hall with triangular trusses, a ridge lantern and
// timber carriage doors. Free flight follows the middle inspection bay.
function coachHouse(k,z){
 const start=z-58.1,mid=z-27.81
 k.block(x,5.051,z+12.01,13.641,10.198,23.82,0x603b31)
 k.box(x,10.276,z+12,14.411,.346,24.28,0x4c4a4a)
 k.stamp('box','earth',x,.004,mid-9,63.43,.163,84.7,0x8e795f)
 for(const i of [-1,0,1]){
   const X=x+i*15.27
   const h=i?8.283:11.632
   roof(k,X,mid,15.224,60.68,h,3.411,clay,false,i?0x69554d:0x475257)
   k.box(X,h+3.591,mid,2.57,1.216,53.26,0x4c4542)
   k.box(X,h+4.295,mid,3.167,.372,53.791,0x3c3837)
   k.body(X,h+3.84,mid,2.77,1.567,53.76)
   if(i){
     k.block(X,4.146,mid,15.173,8.291,60.647,clay)
     wall(k,X,4.158,start-.22,15.157,8.322,.451,clay)
     for(const s of faces){
       const Xd=X+s*2.02
       wood(k,Xd,3.061,start-.52,3.964,6.11,.219,0x546050)
       wood(k,Xd,3.061,start-.678,.188,6.931,.142,0x3a3a32,[0,0,-s*.51])
       sash(k,X+s*5.791,2.3,start-.521,1.973,3.394,s>0,pi)
       wood(k,X+s*5.79,2.199,start-.598,2.211,.208,.221,stone)
       k.box(X+s*1.06,.293,start-7.918,.139,.151,15.622,0x827467)
     }
     k.box(X,6.68,start-.739,8.852,.421,.557,base)
     for(let m=0;m<10;m++)wood(k,X,.131,start-m*1.5-.98,3.45,.175,.31)
   }else{
     k.block(X,5.78,z+1.103,15.21,11.64,2.31,0x241e1d)
     k.box(X,10.76,start,15.21,1.861,.893,clay)
     k.body(X,10.76,start,15.21,1.86,.92)
     plaque(k,'机 车 库',X,10.867,start-.643,8.114,1.65,pi)
     for(const side of faces){
       const u=X+side*6.161
       wall(k,u,5.361,start,2.698,10.684,.773,clay)
       wood(k,u,4.58,start-.495,2.236,9.132,.334,0x505b52)
       k.body(u,5.342,start,2.69,10.684,1.312)
     }
   }
   for(const s of faces){
     const a=X+s*7.019
     wall(k,a,h*.5,start,.937,h,.822,0x763622)
     k.box(a,h*.085,start-.412,1.107,h*.17,.361,stone)
     if(s===1)k.box(X,h-.28,start,15.4,.473,.927,cream)
     if(s<0)continue
     for(let n=-2;n<=2;n++)sash(k,X+n*1.21,h+.292,start-.123,.997,1.311,n%2===0,pi)
   }
 }
 for(let j=0;j<10;j++){
   const Z=start+1.711+j*5.981
   for(const s of faces){
     const u=x+s*7.02
     k.box(u,5.724,Z,.47,11.527,.49,0x2d3439)
     k.rod([u,6.69,Z],[x+3.62*s,10.421,Z],.149,0x383536)
     k.rod([u,11.281,Z],[x,13.761,Z],.112,0x443a39)
     k.box(u,9.957,Z,.29,1.021,5.99,0x9b512d)
     k.body(u,5.71,Z,.47,11.477,.49)
     k.post(x+s*4.79,9.697,Z,.29,.536,light,2.123)
     k.pool(x+s*4.428,Z,11,15,light,.793,.318)
     const outer=x+s*22.944
     wall(k,outer,4.118,Z,.68,8.238,5.99,clay)
     k.box(outer+s*.273,1.043,Z,.254,2.073,6.01,base)
     sash(k,outer+s*.394,2.731,Z,3.841,4.076,j%4!==1,s*pi/2)
     k.box(x+s*1.393,15.561,Z,.161,.76,4.98,0xffe5a8,0,.906)
   }
   k.box(x,10.506,Z,14.984,.438,.411,0x303338)
   k.body(x,10.57,Z,14.963,.53,.422,'bridge')
   for(let n=-3;n<=3;n++)k.rod([x+n*2,10.57,Z],[x+(n+.41)*2,11.661,Z],.113,0x45362b)
 }
 for(let j=0;j<3;j++){
   const X=151+j*5.28
   k.box(X,.591,start-8,4.91,1.182,14.413,0x383639)
   k.body(X,.691,start-8,4.891,1.488,14.331)
   for(const s of faces)wood(k,X+s*2.3,.753,start-8,.349,1.505,14.918)
   for(let i=0;i<36;i++)k.stamp('leaf','solid',X+Math.sin(i*53.97)*1.24,1.13+.143*Math.sin(i*3.87+j),start-14+i*.342,2.47,1.586,1.792,coal,i*3.18)
 }
 // Feed pipe and riveted tank with a conical cap.
 const X=218.71,Z=start-29
 k.disc(X,.474,Z,7.15,.946,7.15,base)
 for(let j=0;j<8;j++){
    const point=(a,y)=>[X+2.81*Math.cos(a*pi*.25),y,Z+2.81*Math.sin(a*pi*.25)]
    k.post(...point(j,6.111),.187,11.263,coal)
    k.rod(point(j,1.12),point(j+1,5.87),.068,base)
    k.rod(point(j+1,1.12),point(j,5.87),.068,base)
    k.rod(point(j,6.23),point(j+1,10.677),.076,base)
 }
 k.body(X,6,Z,5.921,12,5.911)
 k.disc(X,6.048,Z,6.354,.519,6.354,coal)
 k.disc(X,13.616,Z,8.662,5.927,8.662,0x65493c)
 k.body(X,13.716,Z,8.66,6.334,8.661)
 for(let j=0;j<5;j++)k.disc(X,11.01+j*1.32,Z,8.836,.197,8.836,coal)
 k.stamp('pine','metal',X,17.726,Z,10.13,2.84,10.13,0x3c4046)
 k.post(X,19.378,Z,.153,1.99,coal)
 k.post(X,20.45,Z,.219,.343,0xff612a,1.74)
 k.rod([X-4,11.92,Z],[X-4,3,Z],.26,coal)
 k.rod([X-4,3.22,Z],[x+4.273,3.22,Z],.273,coal)
 k.post(x+4.274,2.747,Z,.314,1.148,coal)
 k.post(x+4.274,3.216,Z,.451,.571,base)
 k.body(x+10.728,3.22,Z,12.911,.487,.472)
}
function verge(k,sign){
 const r=rng(sign>0?7211:9183),stop=sign>0?274:-547
 const rand=(a,b)=>a+(b-a)*r(),base=sign>0?225:-411
 for(const s of faces){
   for(let j=0;j<39;j++){
      const f=j/38,Z=base+(stop-base)*f
      const X=x+s*(9.97+r()*2.3)
      const h=.63+rand(.23,1.29)
      if(j%3===1){
        k.stamp('plane','grass',X,.51*h,Z,4.052,h,1,0x919342,[.038,pi*.54,.113,'YXZ'])
        k.stamp('plane','grass',X,.49*h,Z,3.321,h,1,0x697336,[-.033,-.852,-.091,'YXZ'])
      }
      k.post(x+s*7.281,.57,Z,.057,1.163,coal)
   }
   wood(k,x+s*7.254,.891,(base+stop)/2,.083,.102,Math.abs(stop-base),0x524735)
   if(sign<0){
     for(let n=0;n<5;n++){
       const z=-438-n*26.022
       k.tree(x+s*15.73,z,7.12+r()*4.27,n%3?'leaf':'gold')
       k.lamp(x+s*8.22,z,5,light,true)
     }
   }
   // Narrow late autumn field strips behind the coal stage.
   for(let j=0;j<4;j++){
      const X=x+s*(36.21+20.59*j)
      const z=sign>0?286.21:-563.21
      if(sign>0&&j===0)continue
      k.stamp('box','earth',X,-.016,z,19.78,.19,31.18,j%2?0x8d7139:0x8c8347)
      for(let n=0;n<8;n++){
        const Z=z-13.23+n*3.71
        k.box(X,.216,Z,19.26,.29,.951,j%2?0x98793c:0xb69445)
        for(let t=0;t<4;t++)k.stamp('plane','grass',X-7.16+t*4.764,.372,Z,6.95,.812,1,j%2?0xbed376:0xb6aa54,[.21,j*.04,-.04,'YXZ'])
      }
   }
 }
}
// The two shop tracks leave the main line as a smooth turnout. The
// stringers, sleepers and switch rods follow the same grade and curve.
function switches(k,z){
 for(const s of faces){
   const ramp=u=>[x+s*15.27*u*u*(3-2*u),z+46.1*u]
   for(let i=0;i<36;i++){
     const [X,Z]=ramp(i/36),[xx,zz]=ramp((i+1)/36)
     const a=Math.atan2(xx-X,zz-Z)
     if(i>7)wood(k,X,.168,Z,3.28,.164,.289,0x674837,a)
     for(const d of faces){
       if(i<3)continue
       const at=(X,Z,h)=>[X+Math.cos(a)*d*1.071,h,Z-Math.sin(a)*d*1.071]
       const h=u=>.401-u*.104
       k.path(at(X,Z,h(i/36)),at(xx,zz,h((i+1)/36)),.141,.139,0x70655d)
     }
   }
   for(let j=0;j<3;j++){
     const X=x+s*(10.88+j*1.96),Z=z+14-j*1.1
     k.box(X,.412,Z,1.08,.76,1.093,0x6e6251)
     k.box(X,1.031,Z,.081,1.39,.093,0x343334)
     k.disc(X,1.63,Z,.491,.091,.491,s<0?0xd45137:0x427960,0,[pi*.5,0,0])
   }
 }
}
function worksYard(k){
 const r=rng(18392)
 k.stamp('box','earth',239,-.019,260,7.11,.157,110.91,0x917e6d)
 k.stamp('box','pave',228.4,-.017,312.31,24.18,.178,6.01,0xb09b86)
 for(const X of [229.37,152]){
    const z=X>193?251.31:233.39
    wall(k,X,2.424,z,11.284,4.82,7.817,clay)
    k.body(X,2.424,z,11.284,4.82,7.88)
    roof(k,X,z,11.33,7.92,4.82,1.759,clay,true)
    for(const s of faces){
      for(let n=-1;n<=1;n++){
        if(n===0&&s===1)wood(k,X,1.721,z+3.986,1.789,3.32,.164)
        else sash(k,X+n*3.522,1.41,z+s*3.97,1.66,2.383,n%2===0,s>0?0:pi)
      }
      sash(k,X+s*5.706,1.372,z,4.41,2.31,true,s*pi/2)
      wood(k,X+s*3.69,2.285,z+4.27,1.891,.085,.106)
    }
    k.lamp(X-4,z+5.47,4.47,light,true)
    k.ao(X,z,22,21)
 }
 for(const s of faces){
   for(let j=0;j<9;j++){
     const Z=238+j*9.14
     if(s<0&&j>6)continue
     if(s>0&&j===8)continue
     const X=193+s*(s>0?51:28.88)
     k.tree(X,Z,6.53+3.828*r(),j%4===1?'gold':'leaf')
     if(j%3===0)k.lamp(X-s*2.115,Z,5.19,light,true)
   }
 }
 // Thickets run over the mouth of the cutting and down its flanks.
 for(const Z of oldMouths){
   const dir=Math.sign(Z)
   for(let j=0;j<179;j++){
     const X=x+r()*155-77.5
     const rz=dir>0?13:-1
     const z=Z+dir*(rz+68*r())
     if(Math.abs(X-x)<30&&(z-Z)*dir<38)continue
     const y=k.grid.ground({x:X,z}),h=4.3+r()*7.93
     const c=j%4===0?0xb07131:j%6===1?0x8e6039:0x5c6934
     k.stamp('bough','wood',X,y+h*.193,z,.384,h*.635,.401,base)
     for(let i=0;i<3;i++)k.stamp('plane','crown',X,y+h*.637,z,h*.878,h*.852,1,c,
        [i===2?-1.19:.24,j*.713+i*1.573,.12*i,'YXZ'],.974+.142*i)
   }
 }
}
export function oldWorks(k){
 switches(k,256.18)
 worksYard(k)
 bore(k,oldMouths[0])
 coachHouse(k,oldMouths[1])
 for(const s of faces)verge(k,s)
}
