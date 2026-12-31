import * as T from 'three'
import {rng} from './campusKit.js'
const pi=Math.PI,quarter=pi/2
const metal=0x253644
// Share the bridge profile with xipuLake. The difference quotient gives
// a pitch for each wheelbase. Both ends follow the road, even at the crest.
export const bridgeHeight=(phase,rise)=>.032+rise*Math.max(0,Math.sin(pi*phase))**1.23
// The two outer ramps meet the existing civic streets. Use a cubic
// easement at the top and bottom so a car never snaps to bridge height.
const deckLevel=z=>{
 const t=Math.min(1,Math.max(0,Math.min(z+787,366-z)/143))
 return .055+11.183*t*t*(3-2*t)
}
export function expressway(k){
 for(const s of [-1,1]){
   const X=385.61*s
   for(let i=0;i<103;i++){
     const z0=-787+i*1153/103,z1=z0+1153/103
     const y0=deckLevel(z0),y1=deckLevel(z1),y=(y0+y1)*.5,z=(z0+z1)*.5
     const wave=[Math.atan2(y0-y1,z1-z0),0,0],d=Math.hypot(z1-z0,y1-y0)+.047
     const part=(x,H,w,h,c,p=0)=>k.box(x,y+H,z,w,h,d,c,wave,p)
     part(X,-1.054,9.756,1.437,0xa3a4a1)
     k.stamp('box','asphalt',X,y-.317,z,8.917,.621,d,0x596066,wave)
     // Short collision slices keep the tilted road clear of artificial steps.
     const pieces=Math.max(1,Math.ceil(Math.abs(y1-y0)/.191))
     for(let j=0;j<pieces;j++){
       const f=(j+.5)/pieces
       k.body(X,y0+f*(y1-y0)-.874,z0+(z1-z0)*f,9.74,1.779,(z1-z0)/pieces+.002,'bridge')
     }
     for(const side of [-1,1]){
       const t=X+side*4.539
       part(t,.273,.47,1.72,0xb3b4ad)
       part(t+side*.244,.441,.11,.15,0xfeb968,1.315)
       part(X+side*4.068,.022,.115,.014,0xc7cac3)
       part(X+side*.145,.021,.138,.014,0xd7b572)
       k.body(t,y+.44,z,.496,1.31,z1-z0,'bridge')
       if(i%4===1){
          k.box(t,y+1.213,z,.573,.212,.612,0xffc68d,0,1.88)
          if(y>1)k.pool(t,z,14.82,24.41,0xf5af5c,.37,y+.129)
       }
     }
     if(i%3===1&&y>2.15){
       const h=y-1.543
       k.block(X,h*.48,z,2.821,h,2.467,0x968f87)
       k.box(X,h-.394,z,6.83,1.28,2.772,0x9a9593,wave)
     }
   }
 }
}

export function wheelLevel(x,z){
 if(Math.abs(x)>378)return deckLevel(z)+.009
 const side=x>0,top=side?-323:-317,bottom=side?-182:-211
 if(z<top||z>bottom)return .061
 return bridgeHeight((z-top)/(bottom-top),side?6.877:5.63)+.033
}
// Rounded rectangles parameterized by arc length; at the tangents the
// position, heading and derivative match the adjoining straight road.
function track(width,n,s,turn,lane){
 const right=width+lane,left=-right,north=n-lane,south=s+lane
 const R=turn+lane,run=s-n-2*turn,across=(width-turn)*2
 const bend=R*quarter,half=run+across+2*bend,length=half*2
 function follow(u,out){
   u=(u%length+length)%length
   const first=u<half
   if(!first)u-=half
   let x,z,a
   if(u<run){
     x=right;z=south-R-u;a=pi
   }else if(u<run+bend){
     const t=(u-run)/R
     x=right-R+R*Math.cos(t);z=north+R-R*Math.sin(t);a=pi+t
   }else if(u<run+bend+across){
     x=right-R-(u-run-bend);z=north;a=pi+quarter
   }else{
     const t=(u-run-bend-across)/R
     x=left+R-R*Math.sin(t);z=north+R-R*Math.cos(t);a=pi+quarter+t
   }
   out.x=first?x:-x
   out.z=first?z:n+s-z
   out.a=a+(first?0:pi)+(lane<0?pi:0)
   return out
 }
 return {length,follow}
}

export function serviceLoops(s){
 return [track(236,-589.78,224,12.16,3.878*s),track(108,-80,91,9.688,3.263*s),track(385.61,-818.1,389.53,14.4,2.182*s)]
}

// Horizontal rings form contoured sills, a low nose and a curved
// greenhouse. Smooth only within each strip to keep the beltline sharp.
function shell(rows){
 const points=[],idx=[]
 function ring([y,w,b,f,r]){
    return [[w-r,y,f],[w,y,f-r],[w,y,b+r],[w-r,y,b],[-w+r,y,b],[-w,y,b+r],[-w,y,f-r],[-w+r,y,f]]
 }
 function quad(a,b,c,d){
    const n=points.length/3
    points.push(...a,...b,...c,...d)
    idx.push(n,n+1,n+2,n,n+2,n+3)
 }
 const mesh=rows.map(ring)
 for(let i=1;i<mesh.length;i++){
    const U=mesh[i],V=mesh[i-1]
    for(let j=0;j<8;j++){
       const j1=(j+1)%8
       quad(V[j],V[j1],U[j1],U[j])
    }
 }
 // Fans on the two caps.
 for(let side=0;side<2;side++){
    const r=side?mesh.at(-1):mesh[0].slice().reverse()
    const n=points.length/3
    for(const p of r)points.push(...p)
    for(let j=1;j<7;j++)idx.push(n,n+j,n+j+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setIndex(idx);g.computeVertexNormals();return g
}

// Vehicles are scenery, like the East campus metro. Eight draw batches
// carry the entire fleet. Their pose comes only from the flight clock.
export function xipuShuttles(k){
 const batches=new Map(),fleet=[],r=rng(200112)
 k.geos.auto=shell([
    [.249,.806,-2.157,2.214,.185],[.342,.944,-2.291,2.308,.204],
    [.699,.961,-2.35,2.35,.176],[.866,.953,-2.33,2.318,.188],
    [.981,.931,-2.315,1.908,.249],[1.063,.894,-2.04,1.286,.227]
 ])
 k.geos.cab=shell([
    [1.032,.898,-1.955,1.295,.182],[1.429,.781,-1.299,.547,.16],
    [1.51,.741,-1.152,.331,.173]
 ])
 k.geos.top=shell([[1.472,.779,-1.251,.433,.181],[1.545,.703,-1.13,.308,.137]])
 const palette=[0x314567,0xa43c2e,0x242839,0xeee6d9,0xabadaf,0x3a7783,0x6d737f,0xe1e3e7]
 function add(car,mat,x,y,z,w,h,d,c,glow=1,a=0,form='box'){
   const key=form+mat
   if(!batches.has(key))batches.set(key,{mat,form,paint:[]})
   const group=batches.get(key)
   const m=new T.Matrix4().makeScale(w,h,d)
   if(a){
      const rot=new T.Matrix4()
      if(form==='pole')rot.makeRotationZ(a)
      else rot.makeRotationX(a)
      m.premultiply(rot)
   }
   m.setPosition(x,y,z)
   car.parts.push({group,i:group.paint.length,m})
   group.paint.push(new T.Color(c).multiplyScalar(glow))
 }
 function vehicle(lane,start,v,bus){
   const car={lane,start,v,parts:[],axle:bus?2.59:1.398}
   const box=(x,y,z,w,h,d,c,a)=>add(car,'metal',x,y,z,w,h,d,c,1,a)
   const light=(x,y,z,w,h,d,c,g)=>add(car,'light',x,y,z,w,h,d,c,g)
   const wet=(x,y,z,w,h,c,g,mat='pool')=>add(car,mat,x,y,z,w,h,1,c,g,-quarter,'plane')
   const color=bus?0xeae4ce:palette[Math.floor(r()*palette.length)],width=bus?2.41:1.924,length=bus?8.47:4.69
   const wheel=bus?.476:.362
   box(0,.52,0,width-.141,.325,length-.11,0x252931)
   if(bus){
     box(0,.824,0,width,.69,length,color)
     box(0,1.16,0,width-.11,.14,length-.13,color)
     box(0,.584,4.232,.961,.196,.061,0x273038)
     box(0,.607,4.282,.512,.16,.047,0x528159)
     box(0,.61,-4.244,.614,.167,.048,0xc89c44)
     box(0,1.228,4.196,2.11,.111,.082,0x22877e)
     for(const s of [-1,1]){
        box(s*1.14,1.989,4.131,.064,1.162,.131,color)
        box(s*1.163,2.331,3.778,.417,.083,.381,metal)
        box(s*1.348,2.156,3.811,.187,.417,.146,metal)
        light(s*.92,1.51,-4.236,.134,.814,.083,0xff3c21,1.23)
     }
     box(0,1.828,0,2.359,1.35,length-.067,metal)
     box(0,2.672,0,2.417,.367,length+.12,color)
     box(0,2.913,-1.836,1.96,.224,1.854,0xbbbbb2)
     light(0,2.276,length*.5-.024,1.367,.23,.047,0xfbb458,.932)
     box(0,2.429,0,2.291,.098,length-.01,0x276659)
     for(const s of [-1,1]){
       box(s*1.192,1.186,0,.056,.416,length-.07,0x207b68)
       box(s*1.192,.76,0,.058,.342,length-.07,0x488f82)
       for(let j=-2;j<=2;j++){
         const Z=j*1.527
         light(s*1.187,2.021,Z,.037,.798,1.38,0xfece92,.483)
         box(s*1.211,1.715,Z+.251,.039,.374,.257,0x313644)
         box(s*1.217,1.993,Z+.246,.031,.247,.212,0x353947)
       }
       box(s*1.216,1.33,2.862,.039,2.089,.966,metal)
       light(s*1.247,1.827,2.862,.034,.977,.738,0xffd69b,.447)
       box(s*1.266,1.328,2.862,.034,2.068,.053,metal)
     }
   }else{
     add(car,'metal',0,0,0,1,1,1,color,1,0,'auto')
     add(car,'metal',0,0,0,1,1,1,0x273f50,1,0,'cab')
     add(car,'metal',0,0,0,1,1,1,color,1,0,'top')
     // Air intake, number plates, rear light band and side trim.
     box(0,.647,2.346,.994,.238,.036,0x17252e)
     box(0,.791,2.355,1.259,.059,.045,0x8b9695)
     box(0,.628,2.382,.438,.144,.034,0x235c86)
     box(0,.578,-2.35,.441,.176,.047,0x286d8d)
     light(0,.847,-2.344,1.32,.047,.041,0xe43229,1.47)
     for(const s of [-1,1]){
       box(s*.831,1.262,-.326,.102,.512,.134,0x192229)
       box(s*.828,1.228,-1.476,.114,.103,.93,color,-.503)
       box(s*.941,.388,0,.075,.099,1.962,0x27303a)
       box(s*.944,.915,-.862,.062,.057,.248,0x9c9b97)
       box(s*.944,.915,-.076,.062,.057,.248,0x969394)
       box(s*.972,1.138,.744,.294,.099,.152,color)
       light(s*.937,.794,1.954,.048,.068,.163,0xffb660,1.47)
       light(s*.896,.797,-2.068,.083,.135,.243,0xff2824,1.63)
     }
   }
   for(const s of [-1,1]){
     const W=s*(width*.5-.074)
     for(const a of [-1,1]){
       add(car,'metal',W,wheel,a*car.axle,2*wheel,.237,2*wheel,0x181c20,1,quarter,'pole')
       add(car,'metal',W+s*.122,wheel,a*car.axle,1.29*wheel,.056,1.29*wheel,0x9d9e99,1,quarter,'pole')
       light(s*width*(bus?.338:.319),.816,a*(length*.5+.004),bus?.493:.432,bus?.186:.116,.11,a===1?0xffe8c1:0xff3020,a===1?3.27:2.167)
     }
     wet(s*.691,.129,length*.5+3.268,3.321,9.55,0xffe1b2,.51)
   }
   wet(0,.107,-length*.52,width*1.48,2.969,0xf51e14,.293)
   wet(0,.081,0,width*2.319,length*1.681,0x020307,1.161,'shadow')
   fleet.push(car)
 }
 for(const s of [-1,1]){
   const [around,inner]=serviceLoops(s)
   for(let i=0;i<23;i++)vehicle(around,(i+.332*r()+.13)*around.length/23,s*(s>0?13.1:11.93),i%11===2)
   for(let j=0;j<6;j++)vehicle(inner,(j+.297*r()+.08)*inner.length/6,s*7.487,j%3===0)
 }
 for(const s of [-1,1]){
   const highway=serviceLoops(s)[2]
   for(let i=0;i<27;i++)vehicle(highway,(i+.318*r()+.119)*highway.length/27,s*(s>0?19.318:18.31),i%11===5)
 }
 for(const group of batches.values()){
    const o=group.mesh=new T.InstancedMesh(k.geos[group.form],k.materials[group.mat],group.paint.length)
    group.paint.forEach((p,i)=>o.setColorAt(i,p))
    o.name='犀浦校园车流 · '+group.mat+' / '+group.form
    o.userData.noBake=true;o.frustumCulled=false
    o.instanceMatrix.setUsage(T.DynamicDrawUsage)
    k.group.add(o)
 }
 const frame=new T.Matrix4(),temp=new T.Matrix4(),pose={}
 k.commute=t=>{
   for(const car of fleet){
      const {x,z,a}=car.lane.follow(car.start+car.v*t,pose)
      const delta=car.axle*Math.cos(a)
      const y0=wheelLevel(x,z-delta),y1=wheelLevel(x,z+delta)
      const pitch=Math.atan2(y0-y1,2*car.axle)
      frame.makeRotationY(a).multiply(temp.makeRotationX(pitch))
      frame.setPosition(x,.5*(y0+y1),z)
      for(const {group,i,m} of car.parts)group.mesh.setMatrixAt(i,temp.multiplyMatrices(frame,m))
   }
   for(const {mesh} of batches.values())mesh.instanceMatrix.needsUpdate=true
 }
 k.commute(0)
}
