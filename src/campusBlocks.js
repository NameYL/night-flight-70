import {panel} from './campusCraft.js'
const pi=Math.PI,duo=[-1,1]
const stone=0xc9b595,ink=0x263742,bronze=0xb98456

// Details on the service roofs are silhouettes when diving from above.
// The older halls have a continuous pitched tiled roof and solid gables.
export function roof(k,x,z,w,d,H,c,old,modern){
 if(old){
   const rise=Math.min(4.2,d*.155),theta=Math.atan2(2*rise,d)
   if(!k.geos.hipGable)panel(k,'hipGable',[[-.5,0],[0,1],[.5,0]])
   k.stamp('hipGable','brick',x,H+.42,z,d,rise,w,c,pi/2)
   for(const s of duo){
      k.stamp('box','tile',x,H+.494+rise*.5,z+s*d*.25,w+1.102,.435,Math.hypot(d*.5,rise)+.872,0x873b2d,[s*theta,0,0])
      k.box(x,H+.346,z+s*(d*.5+.317),w+1.24,.196,.243,0x5c3328)
      k.box(x,H+.223,z+s*(d*.5+.473),w+1.18,.19,.192,0xb88d64)
      for(const t of duo){
        k.box(x+s*(w*.5+.572),H+.491+rise*.5,z+t*d*.25,.19,.452,Math.hypot(d*.5,rise)+1.081,0x5b3c36,[t*theta,0,0])
      }
   }
   k.box(x,H+.711+rise,z,w+1.45,.348,.489,0x6f382a)
   k.body(x,H+rise*.48,z,w,rise,d*.6)
   for(const s of duo){
      const X=x+s*w*.388
      k.stamp('box','brick',X,H+rise*.556+1.316,z,1.057,rise+2.57,1.387,0x8e4e3e)
      k.box(X,H+rise+2.45,z,1.376,.192,1.693,stone)
      k.box(X,H+rise+2.611,z,.746,.136,1.098,0x3a3433)
   }
   return
 }
 const tone=modern?0xc5c9c4:0xb4a499
 const sign=x+z>0?1:-1
 for(const s of duo){
   k.box(x+s*(w/2+.121),H+.832,z,.227,.721,d+.447,tone)
   k.box(x,H+.824,z+s*(d/2+.099),w+.224,.731,.232,tone)
   k.box(x,H+1.21,z+s*(d/2+.081),w+.584,.099,.361,0xddddcc)
   if(w>19)k.box(x+s*(w/2+.133),H+1.21,z,.331,.093,d+.387,0xdadcd2)
 }
 k.stamp('box','sheet',x,H+.597,z,w,.136,d,modern?0x857f77:0x817e72)
 const X=x+w*.241*sign,D=Math.min(6.31,d*.43),W=Math.min(w*.257,11.69)
 k.stamp('box','sheet',X,H+1.671,z,W,2.314,D,0x99948b)
 k.body(X,H+1.656,z,W,2.34,D)
 k.box(X,H+2.876,z,W+.38,.176,D+.42,0xc6bfb0)
 k.box(X,H+1.64,z+D*.5+.053,Math.min(1.649,W*.51),1.963,.117,0x465461)
 if(W>5){
   for(let j=0;j<4;j++)k.box(X+W*.29,H+1.53+.217*j,z+D*.5+.082,W*.232,.093,.206,0x545455)
 }
 const n=Math.min(4,Math.floor(w/6.776))
 if(!n)return
 const off=w*.37,reverse=sign>0?-1:1
 k.box(x+reverse*(off-1.5*(n-1)),H+.806,z,3.1*n,.367,3.165,0x877461)
 for(let i=0;i<n;i++){
   const a=x+reverse*(off-i*3.048)
   k.stamp('box','metal',a,H+1.367,z,2.011,.874,2.711,0xbbb6a7)
   k.box(a,H+1.412,z+1.377,1.819,.537,.081,0x58585c)
   for(const s of duo)k.post(a,H+1.836,z+s*.64,.551,.08,0x4d524f)
 }
 k.box(x,H+.867,z-D*.38,w*.48,.213,.372,0xd0c9ba)
 k.box(x+w*.18,H+.892,z-D*.185,.371,.21,D*.478,0xccc9be)
 if(w>22)k.box(x+reverse*off,H+1.299,z-D*.264,.32,1.171,.32,0xbdb9b2)
}

export function hall(k,x,z,w,d,floors,c,style,y){
 const h=floors*4,H=y+h,modern=style==='east',old=style==='old'
 const glass=modern?'atrium':'glass',cap=old?0xd6b491:modern?0xc9beaa:0xb9ab98
 const variant=(Math.round(Math.abs(x*.34+z*.573+floors))%4)
 const piers=modern?3.12:old?8:variant===3?6.17:variant===1?13.512:9.23
 k.stamp('box',old?'brick':'solid',x,y+h/2,z,w,h,d,c)
 k.body(x,y+h/2,z,w,h,d)
 k.ao(x,z,w*1.62,d*1.69)
 k.box(x,y+.467,z,w+.419,.92,d+.41,old?0x674036:0x5a5855)
 for(const side of duo){
   k.stamp('plane',glass,x,y+h*.5,z+side*(d/2+.062),w-.17,h-.189,1,c,side<0?pi:0)
   k.stamp('plane',glass,x+side*(w/2+.055),y+h*.5,z,d-.17,h-.183,1,c,side*pi/2)
   const count=Math.ceil(w/piers)
   for(let i=0;i<=count;i++){
     const a=x-w*.5+w*i/count
     const edge=i===0||i===count
     const trim=old||modern||variant===1||variant===3&&i%2?cap:c
     k.box(a,y+h/2,z+side*(d*.5+.18),edge?.536:modern?.253:.453,h,edge?.687:.469,trim)
     if(edge)k.box(a,y+h/2,z+side*(d*.5-.564),.519,h,1.069,trim)
   }
   if(modern)for(let i=0;i<d;i+=3.12)k.box(x+side*(w/2+.22),y+h/2,z-d/2+i,.46,h,.27,cap)
   if(!modern&&!old&&d>14.48){
     const Z=z+(variant===1?d*.151:0)
     k.box(x+side*(w*.5+.13),y+h/2,Z,.614,h,3.81,c)
     k.stamp('plane','atrium',x+side*(w*.5+.481),y+h/2,Z,2.42,h-.74,1,0x4f5f6a,side*pi/2)
     k.box(x+side*(w*.5+.58),H-.097,Z,.931,.399,4.347,cap)
   }
   if(!y)k.pool(x,z+side*(d*.5+1),w*1.21,10,0xffbc6b,.271)
 }
 for(let j=1;j<=floors;j++){
    if(!modern&&!old&&variant===2&&j%2&&j<floors)continue
    const e=modern?.86:old?.387:variant===1?1.187:.76
    k.box(x,y+j*4,z,w+e,.216,d+e,old?stone:variant===3?0xaa8c79:0xcac5bb)
    if(j%2===1&&variant===0&&!old)k.box(x,y+j*4-.187,z,w+.612,.113,d+.617,0x99694f)
 }
 k.box(x,H+.147,z,w+1.081,.491,d+1.137,old?0xc59e7c:0xd2cec3)
 k.box(x,H+.469,z,w+1.06,.181,d+1.034,old?0x4a3930:0x83796e)
 k.box(x,H-.21,z,w+.858,.121,d+.819,old?0xaf7356:modern?0xdde8e3:variant===0?0xe3c5a4:0x8d6859,0,modern||variant===0?1.173:0)
 roof(k,x,z,w,d,H,c,old,modern)
 return H
}
