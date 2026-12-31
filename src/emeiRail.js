import * as T from 'three'
import {ink,light,stone,rng} from './campusKit.js'
import {track} from './campusDetails.js'

const x=-193,pi=Math.PI
const concrete=0xa3947e,slate=0x514842,patina=0x556059
const z0=-135.5,z1=-2.5

// The old box-steps for the ceiling are retained as invisible collision
// envelopes. A continuous semicircular shell carries rows of bonded bricks,
// water streaks and pools of light from the individual arches.
function vaultBodies(k,z,r,d){
 const n=28
 for(let i=0;i<n;i++){
   const dx=((i+.5)/n*2-1)*r
   const h=5.3+Math.sqrt(r*r-dx*dx)
   k.body(x+dx,(h+13.8)*.5,z,r*2/n,13.8-h,d,'bridge')
 }
}
function lining(k){
 const canvas=document.createElement('canvas')
 const w=canvas.width=1024,h=canvas.height=512,c=canvas.getContext('2d')
 const random=rng(1945)
 c.fillStyle='#3f3733';c.fillRect(0,0,w,h)
 for(let j=0;j<24;j++)for(let i=-1;i<16;i++){
   const u=Math.round(w*(i+.5*(j%2))/16),v=Math.round(h*j/24)
   const base=Math.floor(random()*27+112)
   c.fillStyle='rgb('+base+','+(base-16)+','+(base-24)+')'
   c.fillRect(u+1,v+1,w/16-2,Math.round(h/24)-2)
   c.fillStyle='#fff4d72e';c.fillRect(u+1,v+1,w/16-2,1)
   c.fillStyle='#10070a38';c.fillRect(u+1,v+2,1,Math.round(h/24)-3)
 }
 for(let j=0;j<26300;j++){
   c.fillStyle=j%4?'#1816292d':'#ffffe82a'
   c.fillRect(random()*w,random()*h,.7+random()*2,random()*4.3)
 }
 const map=new T.CanvasTexture(canvas)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const geo=new T.BufferGeometry(),pos=[],uv=[],idx=[],color=[]
 const around=54,long=60
 for(let i=0;i<=long;i++)for(let j=0;j<=around;j++){
   const a=pi*j/around,z=z0+i*(z1-z0)/long
   pos.push(x+7.39*Math.cos(a),5.3+7.39*Math.sin(a),z)
   uv.push((z-z0)/8.8,pi*7.39*j/around/5.2)
   const cone=Math.cos(i*pi/6)**6
   const L=.42+.69*cone+.18*Math.cos(a*2)+.3*Math.exp(-Math.min(i,long-i)*.6)
   color.push(L,L*.84,L*.72)
   if(i<long&&j<around){
     const n=i*(around+1)+j
     idx.push(n,n+1,n+around+2,n,n+around+2,n+around+1)
   }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx)
 geo.computeVertexNormals()
 const sleeve=new T.Mesh(geo,new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide}))
 sleeve.name='试验隧道 · 砖砌拱顶'
 k.group.add(sleeve)
 vaultBodies(k,-69,7.37,133)
}
function pillarRing(k,m,z,outer){
 const n=36
 const at=(i,r,d=0)=>[x+Math.cos(i*pi/n)*r,5.3+Math.sin(i*pi/n)*r,z+d]
 const depth=outer?.62:.35
 for(let i=0;i<n;i++){
   const color=outer?(i===17||i===18?0xcdb590:i%2?0xa08c72:0x827562):i%2?0x706153:0x776353
   const r=outer?8.18:7.52,gap=.011
   const start=i+gap,end=i+1-gap
   for(const s of [-1,1]){
     const z1=s*depth
     m.quad(at(start,7.01,z1),at(end,7.01,z1),at(end,r,z1),at(start,r,z1),color)
     if(outer){
       m.quad(at(i,7.04,z1*.94),at(i+1,7.04,z1*.94),at(i+1,8.24,z1*.94),at(i,8.24,z1*.94),slate)
       m.quad(at(i,8.18,z1*.38),at(i+1,8.18,z1*.38),[at(i+1,8.18)[0],14.02,z+z1*.38],[at(i,8.18)[0],14.02,z+z1*.38],slate)
     }else m.quad(at(i,6.98,z1),at(i+1,6.98,z1),at(i+1,7.07,z1),at(i,7.07,z1),0x9c8f77)
   }
   m.quad(at(i,7.01,-depth),at(i+1,7.01,-depth),at(i+1,7.01,depth),at(i,7.01,depth),color,.71)
   // Night lights at each hoop have a short opaque housing.
   if(i>1&&i<n-2&&(outer||z<-130||i%9<6))k.rod(at(i,6.98,0),at(i+1,6.98,0),outer?.085:.051,outer?0xffce7d:0xffeabd,outer?2.19:1.56)
 }
 if(!outer)vaultBodies(k,z,7,.7)
 for(const sign of [-1,1]){
   k.box(x+sign*7.3,2.69,z,.59,5.46,1.99*depth,outer?concrete:0x918270)
   k.box(x+sign*7.25,5.29,z,.78,.34,depth*2.36,0xb89f7f)
   k.box(x+sign*7.19,.91,z,.86,1.78,depth*2.5,slate)
   if(!outer)for(let n=0;n<3;n++)
     k.box(x+sign*6.748,.53+n*.33,z,.05,.15,depth*2.41,n===1?ink:0xf5bd4c,0,n===1?0:1.04)
 }
 k.pool(x,z,15,18,light,.3,.46)
}
function approach(k,m,z,dir){
 const random=rng(dir>0?256:932)
 pillarRing(k,m,z,true)
 k.box(x,14.06,z,21.78,.68,2.34,0xa2947e)
 k.box(x,14.45,z,22.2,.21,2.73,0xd0c5ad)
 k.box(x,13.58,z+dir*.81,10.54,1.38,1.21,0x78644e)
 k.sign('铁路试验隧道',x,13.58,z+dir*1.47,10.31,1.23,{angle:dir<0?pi:0,glow:.72,base:'#252b2d',ink:'#f0ddad'})
 for(const s of [-1,1]){
   const X=x+s*9.03
   k.block(X,6.8,z,2.68,13.6,2.12,0x7c715f)
   k.box(x+7.68*s,2.62,z,.81,5.24,1.63,slate)
   k.box(X,1.17,z,3.27,2.41,2.75,slate)
   k.box(X,13.48,z,3.32,.49,2.56,concrete)
   for(let j=0;j<7;j++)k.box(X,2.61+j*1.56,z+dir,2.74,.069,.24,0x50483f)
   k.box(X,8.49,z+dir*1.14,1.61,1.28,.33,ink)
   k.box(X,8.49,z+dir*1.33,1.19,.57,.18,0xffd28b,0,2.23)
   k.box(X,9.03,z+dir*1.39,1.73,.16,.94,ink)
   k.pool(X,z+dir*2,12,16,light,.31,.22)
   k.glows.push(X,8.49,z+dir*1.58)
   const rim=t=>[x+s*(10.12+15.21*t),13.82*(1-t**1.43),z+dir*(.62+18.72*t)]
   for(let i=0;i<16;i++){
     const a=rim(i/16),b=rim((i+1)/16)
     m.quad(a,b,[b[0],-.24,b[2]],[a[0],-.24,a[2]],0x4c493e)
     m.beam(a,b,1.64,.49,concrete)
     k.body(a[0],a[1]*.5,a[2],1.44,a[1],1.42)
     // Ivy hangs over the cap in alternating thick and sparse patches.
     const drop=.69+2.24*Math.sin(i*.87)**4
     for(let j=0;j<5;j++)k.stamp('plane','crown',a[0]+random()*1.12-s*.89,a[1]-drop*.6+random()*1.28,a[2]+dir*(.63+random()*1.11),1.47+random(),drop+1.05+random()*1.62,1,j%3?0x326438:0x51814e,[.19,random()*.71,j*.06],1.21)
   }
   // Bonded granite courses follow the battered retaining walls. Sink the
   // joints into a real dark backing, keeping them visible at low incidence.
   const rocks=[0x847461,0x837664,0x948573,0x7e7a6a,0x887d65]
   const face=(t,y,depth)=>{
     const p=rim(t)
     return [p[0]-s*depth,Math.min(p[1],y),p[2]+dir*depth]
   }
   for(let j=0;j<17;j++){
     const y=j*.83
     for(let n=0;n<16;n++){
       const u=Math.max(0,(n-(j%2)*.5)/15),v=Math.min(1,u+(n===0&&j%2?.5:1)/15)-.0013
       if(v<=u||rim(u)[1]<y)continue
       const d=.13+random()*.076
       const A=face(u,y,d),B=face(v,y,d),C=face(v,y+.791,d),D=face(u,y+.791,d)
       m.quad(A,B,C,D,rocks[Math.floor(random()*rocks.length)],.7+.23*random())
       m.quad(C,D,face(u,y+.791,0),face(v,y+.791,0),0x9d9382)
     }
   }
   for(let i=0;i<4;i++){
     const X=x+s*(11.4+3.21*i),Z=z+dir*(6.15+4.12*i)
     k.stamp('leaf','solid',X,.25,Z,2.66,1.87,3.34,patina,[.23,i*.92,.32])
     for(let j=0;j<8;j++)k.stamp('plane','grass',X-s*random()*2.01,.63,Z+random()*2,1.5+random(),1.81,1,0x61904a,random()*pi)
   }
   for(let i=0;i<4;i++){
     const h=.231-.023*i
     k.stamp('box','pave',x+s*(3.65+i*1.57),-.053,z+dir*6,1.57,2*h,13.17,0x918575)
   }
 }
}

function embankment(k){
 const random=rng(1834),shape=new T.PlaneGeometry(83,134,54,72).rotateX(-pi*.5)
 const p=shape.attributes.position,colors=[]
 const extra=dx=>T.MathUtils.smoothstep(Math.abs(dx),8,24)*17.34
 function hill(dx,z){
   const side=1-T.MathUtils.smoothstep(Math.abs(dx),16,41.5)
   const ramp=extra(dx),front=67+ramp-Math.abs(z+69)
   if(front<0)return 0
   const taper=Math.abs(dx)<11?1:T.MathUtils.smoothstep(front,0,Math.min(ramp,13)+.01)
   const crown=3.1+1.3*Math.sin(z*.12+dx*.047)+.78*Math.cos(dx*.39)
   return (14.44+crown*T.MathUtils.smoothstep(67-Math.abs(z+69),1.21,13.5))*side*taper
 }
 for(let i=0;i<p.count;i++){
   const dx=p.getX(i),z=-69+p.getZ(i)/67*(67+extra(dx)),h=hill(dx,z)
   p.setXYZ(i,x+dx,h-.079,z)
   const c=new T.Color(0x3a602f).multiplyScalar(.86+random()*.37)
   colors.push(c.r,c.g,c.b)
 }
 shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 shape.computeVertexNormals()
 k.group.add(new T.Mesh(shape,k.materials.hillside))
 const original=k.grid.ground
 k.grid.ground=p=>{
   const dx=Math.abs(p.x-x)
   if(dx<8||dx>41.5||Math.abs(p.z+69)>85)return original(p)
   return Math.max(original(p),hill(dx,p.z))
 }
 for(let i=0;i<22;i++){
   const z=-132+i*6,h=hill(0,z)
   k.body(x,(h+13.7)/2,z,16,h-13.7,6.4,'bridge')
 }
 const rooted=[]
 for(const s of [-1,1])for(let i=0;i<81;i++){
   const dx=s*(4+random()*35),z=-131+random()*122
   const h=hill(dx,z)
   const treeH=random()*10+5
   if(h<.56||rooted.some(([a,b])=>Math.hypot(dx-a,z-b)<2.24))continue
   rooted.push([dx,z])
   k.tree(x+dx,z,treeH,i%13===0?'pink':i%4?'pine':'leaf',h-.71)
 }
}

function railGarden(k){
 // The experimental line ends by the signal box and a small platform.
 const random=rng(1957)
 k.hall(x-28,-192,28,16,2,0xbb866d)
 for(let i=0;i<5;i++)k.box(x-40+i*6,4.4,-183.72,.61,8.81,1.21,0xd4c6ad)
 k.box(x-28,3.32,-181.8,29,.27,5.04,stone)
 k.sign('信号楼',x-28,6.41,-183.21,7.2,2.11,{base:'#7e493b',ink:'#ffdfa8',glow:.68})
 for(const s of [-1,1]){
   k.box(x+s*5.91,.1,-178,6.39,.24,73.32,0x887d74)
   k.box(x+s*3.08,.24,-178,.16,.033,73.32,0xf8ca58)
   k.box(x+s*4.61,.1,62,3.73,.25,117.81,0x8a826f)
   for(let j=0;j<7;j++){
     const z=-141-9*j
     k.post(x+4.51*s,.99,z,.087,1.71,ink)
     k.post(x+4.51*s,1.94,z,.17,.18,light,1.67)
     for(const h of [1.22,.67])k.box(x+4.51*s,h,z-4.51,.09,.086,9.16,0x947451)
   }
   for(let i=0;i<19;i++){
     const z=-159-i*6.41
     if((s<0&&z<-176&&z>-204)||Math.abs(z+236)<8.73)continue
     const offset=s>0&&z<-250?15.1:s>0&&z<-177?23.11:10.73
     k.tree(x+s*(offset+random()*2.86),z,7+random()*4.41,i%3?'pine':'leaf')
   }
   for(let i=0;i<7;i++)k.lamp(x+s*6.71,22+i*15,5.21)
 }
 for(const z of [-154.8,18,112]){
   const X=x+(z>0?4:-5.75)
   k.post(X,3.04,z,.129,6.08,0x949488)
   k.box(X,5.23,z,1.04,2.92,.41,ink)
   for(let i=0;i<3;i++){
     k.disc(X,6.1-i*.84,z,.64,.53,.64,i===2?0x4fefa8:0x383437,i===2?1.85:0,[pi*.5,0,0])
     k.box(X,6.51-i*.84,z,.93,.095,.92,ink)
   }
 }
 for(const s of [-1,1])k.post(x+s*3.92-11,1.83,-172,.12,3.67,0xf2edda)
 k.box(x-11,2.53,-172,8.16,2.29,.18,0xf5e9da)
 k.sign('峨 眉',x-11,2.56,-172.12,7.96,2.02,{base:'#edeee4',ink:'#142130',angle:pi,glow:.65})
 k.box(x-17.69,.11,-177,18,.25,8.61,0x918d82)
 for(const z of [-302.62,156.41]){
   for(const s of [-1,1])k.rod([x+s*1.12,.41,z-2],[x+s*1.12,1.37,z],.16,ink)
   k.box(x,1.39,z,3.66,.46,.41,0xb64127)
 }
}

export function trialLine(k,m){
 k.stamp('box','earth',x,.006,-73,5.83,.168,468,0x695d50)
 track(k,x,-73,468)
 k.box(x,.04,-69,14.28,.18,137,0x444555)
 for(const s of [-1,1]){
   k.box(x+4.91*s,.22,-69,4.24,.26,134,0x766f62)
   k.box(x+2.76*s,.35,-69,.13,.043,134,0xefd3a6)
   for(let j=0;j<24;j++)k.box(x+4.9*s,.36,-132+j*5.64,3.56,.03,.071,ink)
   k.block(x+9.7*s,6.91,-69,4.67,13.82,133,0x4d4746)
   for(const h of [.68,1.04,2.16,3.94])k.box(x+7.07*s,h,-69,.091,.11,134,0x544b3f)
   for(const h of [2.9,3.17,3.44])k.box(x+7.11*s,h,-69,.11,.079,134,0x39322d)
   k.box(x+6.94*s,3.54,-69,.128,.071,134,0xffce7f,0,1.56)
   k.box(x+6.96*s,.63,-69,.14,.077,134,0xa9daff,0,1.56)
 }
 lining(k)
 for(let i=1;i<=9;i++)pillarRing(k,m,z0+i*13.3,false)
 embankment(k)
 approach(k,m,z0-.48,-1);approach(k,m,z1+.48,1)
 railGarden(k)
}
