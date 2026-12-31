import * as T from 'three'
import {rng,light,ink} from './campusKit.js'
import {pavilion} from './emeiCraft.js'
import {seat} from './campusLife.js'

const pi=Math.PI,tau=2*pi
const granite=0xc3b7a2,dark=0x6e645d
const add=(p,y)=>[p[0],p[1]+y,p[2]]
const span=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])

function handrail(k,m,a,b,cap=false){
 const length=span(a,b)
 m.beam(add(a,.91),add(b,.91),.21,.15,granite)
 m.beam(add(a,.22),add(b,.22),.23,.15,0x938b79)
 k.box(a[0],a[1]+.57,a[2],.28,1.14,.28,granite)
 k.box(a[0],a[1]+1.11,a[2],.38,.11,.38,0xcdbc9e)
 if(cap){
   k.box(a[0],a[1]+1.35,a[2],.32,.37,.32,0xffd391,1.12,1.97)
   k.box(a[0],a[1]+1.59,a[2],.49,.12,.49,ink)
   k.pool(a[0],a[2],7,7,light,.43,a[1]+.046)
   k.glows.push(a[0],a[1]+1.35,a[2])
 }
 const n=Math.max(2,Math.ceil(length/.96))
 for(let i=1;i<n;i++){
   const t=i/n
   k.box(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+.56,a[2]+(b[2]-a[2])*t,.15,.61,.15,0xa69c88)
 }
}
// The photographer stands on a landing. Beyond it, the bridge rises
// over one reflection arch and lands on the northern bank.
function bridges(k,m){
 const length=34.8,steps=24
 const level=t=>1.49+1.81*Math.sin(pi*Math.max(0,(t-.207)/.793))-.74*Math.pow(t,4)
 const rail=(s,t)=>[-61+s*1.7,level(t),-166.6-t*length]
 for(let i=0;i<steps;i++){
   const t=i/steps,u=(i+1)/steps
   const a=rail(-1,t),b=rail(1,t),c=rail(1,u),d=rail(-1,u)
   m.quad(a,b,c,d,i%2?granite:0xcdc2aa)
   m.beam([-61,a[1]-.26,a[2]],[-61,c[1]-.26,c[2]],3.34,.48,dark)
   k.body(-61,(a[1]+c[1])/2-.24,(a[2]+c[2])/2,3.43,.5,length/steps+.03,'bridge')
   for(const s of [-1,1]){
     const p=rail(s,t),q=rail(s,u)
     handrail(k,m,p,q,i%6===0)
     const strip=(p)=>[p[0]+s*.037,p[1]-.24,p[2]]
     k.rod(strip(p),strip(q),.045,light,1.51)
     const arch=t=>-.25+2.48*Math.sqrt(Math.max(0,1-((t-.59)/.37)**2))
     m.quad(add(p,-.24),add(q,-.24),[q[0],arch(u),q[2]],[p[0],arch(t),p[2]],0x98836c,i%2?.89:1)
     if(s===1)m.quad([a[0],arch(t),a[2]],[b[0],arch(t),b[2]],[c[0],arch(u),c[2]],[d[0],arch(u),d[2]],dark)
   }
 }
 for(let i=0;i<4;i++)k.box(-61,.65-i*.165,-201.59-.42*i,3.85,.19,.5,granite)
 for(const z of [-170.38,-174.2,-200.2])k.block(-61,.4,z,3.53,1.31,.88,0x948577,'bridge')
 // The main causeway keeps a level lane for walkers. Short masonry windows
 // and a string of low lamps leave an open view of both lakes.
 k.block(15,.96,-146,8,.72,98,0xa69d87,'bridge')
 for(const s of [-1,1]){
   const X=15+3.9*s
   for(let i=0;i<24;i++){
     const z=-195+98*i/24,q=z+98/24
     handrail(k,m,[X,1.32,z],[X,1.32,q],i%3===0)
     if(i%3===1)k.box(X,1.36,z+2.03,.4,.12,4.07,0xe1d3bc)
     k.box(X-.77*s,1.328,z+2.04,.14,.024,4.05,dark)
   }
   k.box(X,.99,-146,.16,.09,98,light,0,1.21)
   for(let i=0;i<8;i++){
     k.box(15,.6-i*.087,-146+s*(49+i*.58),8.22,1.21-i*.154,.7,granite)
   }
 }
 for(let i=0;i<=8;i++)k.box(15,.37,-194.7+i*12.2,7.76,1.09,.93,dark)
}

// Floating leaves are shallow, notched cups, scattered in related colonies.
// Water lilies get one taller whorl of real petals and a warm centre.
function lilies(m,x,z,count,rnd){
 const sector=tau/9
 for(let j=0;j<count;j++){
   const d=1.63*Math.sqrt(j),t=j*2.399+rtc(rnd,.16)
   const cx=x+d*Math.sin(t),cz=z+.71*d*Math.cos(t)
   const r=.31+rnd()*.57,spin=tau*rnd(),color=[0x517838,0x527e4a,0x36714b,0x7c9147][j%4]
   const edge=i=>{
     const a=spin+i*sector
     return [cx+r*Math.cos(a),.085+.087*r+.048*Math.sin(a*3)+.025*Math.sin(i+spin),cz+r*.89*Math.sin(a)]
   }
   for(let i=0;i<8;i++)m.tri([cx,.056,cz],edge(i),edge(i+1),color,.77+.31*rnd())
   if(j%7)continue
   for(let i=0;i<12;i++){
     const a=i*2.399,r=.39-i*.019
     const dx=r*Math.cos(a),dz=r*Math.sin(a),h=.38+i*.016
     const base=[cx,.11,cz],tip=[cx+dx,h,cz+dz]
     const mid=[cx+.84*dx,.24,cz+.84*dz]
     const tint=i%3?0xfcb4ae:0xf9d4c7
     for(const s of [-1,1]){
       const b=[cx+.59*dx+.28*s*dz,.24,cz+.59*dz-.28*s*dx]
       m.tri(base,b,mid,0xcc5b7b)
       m.tri(mid,b,tip,tint,1.24)
     }
   }
 }
}
const rtc=(r,a)=>(r()-.5)*a

function shore(k,m,x,z,rx,rz,angle,phase,rnd){
 k.lake(x,z,rx,rz,angle,phase)
 const c=Math.cos(angle),s=Math.sin(angle)
 const rim=(i,offset=0,y=.19)=>{
    const a=i*tau/112,f=1+.031*Math.sin(5*a+phase)+.036*Math.cos(3*a-phase)
    const dx=Math.sin(a)*(rx*f+offset),dz=Math.cos(a)*(rz*f+offset)
    return [x+c*dx-s*dz,y,z+s*dx+c*dz]
 }
 for(let i=0;i<112;i++){
   const a=rim(i,.79),b=rim(i+1,.79)
   // Cut the stone work on both sides of the footbridge.
   if(Math.abs(a[0]-15)<5.7||Math.abs(b[0]-15)<5.7)continue
   const left=rim(i,4.81),right=rim(i+1,4.81)
   m.quad(a,b,right,left,i%2?0xab9980:0xa99987)
   m.quad(left,right,add(right,-.45),add(left,-.45),dark)
   m.beam(left,right,.33,.19,0xc1ac8e)
   if(i%4===1)m.beam(a,left,.13,.016,0x8d7965)
   const dock=x<0&&i>=50&&i<=53
   const bank=x<0?(i>=99||i<9||i>=32&&i<=48||i>=61&&i<=75):(i>=87||i<24||i>37&&i<62)
   if(bank&&!dock)handrail(k,m,add(a,.11),add(b,.11),i%7===0)
   if(!dock&&i%3===1){
     for(let j=0;j<4;j++){
       const [X,,Z]=rim(i+rnd()*1.83,-.37-rnd()*1.44)
       const size=.62+rnd()*1.57
       k.stamp('leaf','solid',X,.03,Z,size,size*(.59+rnd()*.3),size*.83,[0x6c6a5e,0x6c7267,0x938a77,0x63716a][j],[rnd(),rnd(),rnd()])
     }
   }
   if(dock||!(i%3===0||i%11===1))continue
   const [X,,Z]=rim(i,8.1+rnd()*3.77)
   if(Math.abs(X-15)<11||Math.abs(X+61)<6&&Z< -179||Math.abs(X+18)<9&&Z>-136
     ||X<-145||Math.abs(X+12)<12&&Z>-130||X>124&&Z>-153||X>120&&Z< -166)continue
   const kind=i%9===0?'willow':i%5===0?'pink':'leaf'
   k.tree(X,Z,kind==='willow'?12+rnd()*3:7+rnd()*4.71,kind)
 }
 for(const i of x<0?[2,5,9,17,33,42,47,55,63,69,77,89,103,110]:[3,8,12,20,25,30,36,47,59,66,77,94,101,106]){
   const [X,,Z]=rim(i,-10-rnd()*6)
   if(Math.abs(X-15)>11&&!(Math.abs(X+61)<11&&Z< -151))lilies(m,X,Z,9+Math.floor(rnd()*11),rnd)
 }
}

export function minghu(k,m){
 const rnd=rng(1965)
 shore(k,m,-71,-151,85,41,-.29,.7,rnd)
 shore(k,m,70,-150,57,46,-.26,2,rnd)
 bridges(k,m)
 pavilion(k,m)
 egrets(k)
 k.tree(-70.55,-161.13,10.36,'pink',1.27)
 // Stone revetment and a planted apron soften the island, without blocking
 // the low line across the water between the hidden race gates.
 for(let i=0;i<51;i++){
   const a=i*tau/51,x=-64+9.81*Math.sin(a),z=-160+8.6*Math.cos(a)
   if(z< -165&&Math.abs(x+61)<2.3)continue
   const size=1.01+rnd()*.81
   k.stamp('leaf','solid',x,.42,z,size*1.66,size*1.36,size*1.61,i%3?0x727461:0x857868,[rnd(),rnd(),rnd()])
   for(let j=0;j<3;j++){
     const xx=x+rtc(rnd,1.42),zz=z+rtc(rnd,1.42)
     k.stamp('plane','crown',xx,1.25,zz,1.84,1.41,1,j?0x4b773b:i%3?0xdb4161:0xffadbd,rnd()*pi,1.19)
   }
 }
 for(let i=0;i<5;i++)lilies(m,-97+i*14,-144+Math.sin(i*1.4)*4,12,rnd)
 for(const [x,z] of [[-37,-206],[-79,-201],[60,-204],[104,-102]])seat(k,x,z)
}

// A pair of little egrets banks above the western lake. Their long legs trail
// straight back and the curved neck folds in. Both wings have separate elbow
// and wrist angles so the outer primaries lag the downstroke.
function egrets(k){
 const parts=[],tints=[],indices=[]
 const chalk=0xfff7dd,grey=0xafaeb0,coal=0x252837
 function vertex(x,y,z,color,wing=0){
   parts.push([x,y,z,wing])
   const c=new T.Color(color)
   tints.push(c.r,c.g,c.b)
   return parts.length-1
 }
 const tri=(a,b,c)=>indices.push(a,b,c)
 const patch=(a,b,c,d)=>indices.push(a,b,c,a,c,d)
 let prev
 // Cross sections from tail to bill. Forward is +z, +x is the right wing.
 for(const [z,y,r,col] of [[-.44,.027,.032,grey],[-.19,0,.107,chalk],[.087,.021,.147,chalk],[.251,.051,.099,chalk],[.187,.137,.066,chalk],[.224,.191,.052,chalk],[.316,.212,.074,chalk],[.389,.21,.036,coal],[.61,.18,.004,coal]]){
   const ring=[]
   for(let i=0;i<6;i++)ring.push(vertex(Math.cos(i*pi/3)*r,y+Math.sin(i*pi/3)*r,z,col))
   if(prev)for(let i=0;i<6;i++)patch(prev[i],prev[(i+1)%6],ring[(i+1)%6],ring[i])
   prev=ring
 }
 for(const s of [-1,1]){
   patch(vertex(.031*s,-.057,-.197,coal),vertex(.052*s,-.068,-.18,coal),vertex(.077*s,-.08,-.724,0xd3a737),vertex(.06*s,-.082,-.731,0xe8b22c))
   const point=(x,z,weight,color=chalk)=>vertex(s*x,0,z,color,weight)
   const a=point(.05,.127,0),b=point(.066,-.196,0),c=point(.4,.23,.4),d=point(.377,-.217,.38,grey)
   const e=point(.698,.108,.69),f=point(.594,-.193,.59,grey)
   patch(a,c,d,b);patch(c,e,f,d)
   const fan=[e]
   for(let i=0;i<6;i++){
     const t=i/5
     const x=.974-.275*t*t
     fan.push(point(x,.059-.332*t,x,i%2?0xdfd8c4:0xeee8d7))
   }
   for(let j=1;j<fan.length;j++)tri(f,fan[j-1],fan[j])
 }
 const g=new T.BufferGeometry()
 const coords=new T.BufferAttribute(new Float32Array(parts.length*6),3)
 coords.setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',coords)
 g.setAttribute('color',new T.Float32BufferAttribute([...tints,...tints],3))
 g.setIndex([...indices,...indices.map(i=>i+parts.length)])
 g.boundingSphere=new T.Sphere(new T.Vector3(-70,5,-151),44)
 const flock=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 flock.userData.noBake=true
 flock.name='明湖 · 白鹭'
 k.group.add(flock)
 function move(t){
   for(let i=0;i<2;i++){
     const a=.99+t*.243-i*.133
     const x=-70+(36-i*3.42)*Math.cos(a),z=-151+(21-i*2.64)*Math.sin(a)
     const y=5.35-2.27*Math.sin(a)+.43*Math.cos(a*3+i)
     const heading=Math.atan2(-36*Math.sin(a),21*Math.cos(a))
     const phase=t*13.86+i*1.69,stroke=.13+.86*T.MathUtils.smoothstep(Math.sin(t*1.03+i*.38),-.77,.04)
     const roll=.21+.087*Math.sin(a)
     const flap=.13+stroke*.66*Math.sin(phase),tip=.12+stroke*.84*Math.sin(phase-.89)
     const dx=Math.cos(heading),dz=Math.sin(heading),sr=Math.sin(roll),cr=Math.cos(roll)
     const sf=Math.sin(flap),cf=Math.cos(flap),st=Math.sin(tip),ct=Math.cos(tip)
     for(let j=0;j<parts.length;j++){
       const [px,py,pz,w]=parts[j]
       const inner=Math.min(w,.43),outer=w-inner
       const X=w?Math.sign(px)*(inner*cf+outer*ct):px
       const Y=py+inner*sf+outer*st
       const side=X*cr-Y*sr
       coords.setXYZ(i*parts.length+j,x+side*dx+pz*dz,y+X*sr+Y*cr,z+pz*dx-side*dz)
     }
   }
   const {dawn,dusk,wet}=k.rig.u
   const luminosity=.41+.45*dawn.value+.37*dusk.value-.13*wet.value
   flock.material.color.setScalar(luminosity)
   coords.needsUpdate=true
 }
 move(0)
 k.dynamic.push(move)
}
