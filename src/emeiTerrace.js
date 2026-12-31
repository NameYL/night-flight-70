import * as T from 'three'
import {ink,light,paper,rng} from './campusKit.js'
import {seat,bikes,entrance,square} from './campusLife.js'

const pi=Math.PI,green=0x266454,granite=0xb8b6a9
const X=-96,start=-244.5
const stepRise=.166,stepRun=.43
const runs=[18,18,17,18,17,18,17,18,17]
const totalRise=stepRise*runs.reduce((a,b)=>a+b,0)

// A lime-plastered wall with a real round aperture. The tile caps follow
// the hump in the wall. Narrow collision slabs preserve the opening.
function moonGate(k,m,x,y,z){
 const h=2.46,r=3.12,w=10.27
 const ridge=t=>5.36+1.86*Math.cos(Math.min(1,Math.abs(t)/6.92)*pi/2)**2
 const circle=t=>Math.sqrt(Math.max(0,r*r-t*t))
 const n=108
 for(let i=0;i<n;i++){
   const l=(i*2/n-1)*w,u=((i+1)*2/n-1)*w,v=(l+u)/2
   const at=(t,a,b)=>[x+t,y+a,z+b]
   const between=(a,b,side,paint)=>m.quad(at(l,a(l),side),at(u,a(u),side),at(u,b(u),side),at(l,b(l),side),paint)
   const upper=t=>h+circle(t),lower=t=>Math.max(0,h-circle(t))
   for(const s of [-1,1]){
     between(upper,ridge,s*.42,0xe4e1cf)
     between(()=>0,lower,s*.42,0xe5e3d8)
     between(()=>0,t=>Math.min(.49,lower(t)),s*.44,0x696c67)
     between(t=>ridge(t)-.47,t=>ridge(t)-.29,s*.46,0x788081)
     between(t=>ridge(t)-.19,ridge,s*.61,0x434b56)
   }
   for(const f of [upper,lower,ridge])
     m.quad(at(l,f(l),-.43),at(u,f(u),-.43),at(u,f(u),.43),at(l,f(l),.43),0x555f6a)
   m.beam(at(l,ridge(l),0),at(u,ridge(u),0),1.38,.22,0x333b49)
   m.beam(at(v,ridge(v)+.11,-.74),at(v,ridge(v)+.11,.74),.118,.12,0x646b72)
   if(i%3===1)for(const s of [-1,1])k.box(x+v,y+ridge(v)-.24,z+s*.57,.21,.19,.19,0x807b71)
   if(!(i%3)){
     const dx=l+(u-l)*1.5
     if(Math.abs(dx)>r)k.body(x+dx,y+ridge(dx)/2,z,.575,ridge(dx),.93)
     else{
       k.body(x+dx,y+(ridge(dx)+upper(dx))*.5,z,.575,ridge(dx)-upper(dx),.93)
       if(lower(dx)>.1)k.body(x+dx,y+lower(dx)*.5,z,.575,lower(dx),.93)
     }
   }
 }
 const a0=-Math.asin(h/r)
 const arc=(i,s,R)=>[x+R*Math.cos(a0+(pi-2*a0)*i/65),y+h+R*Math.sin(a0+(pi-2*a0)*i/65),z+s*.5]
 for(const s of [-1,1]){
   for(let j=0;j<65;j++)m.quad(arc(j,s,r-.051),arc(j+1,s,r-.051),arc(j+1,s,r+.25),arc(j,s,r+.25),0x555c61)
   for(const a of [-1,1]){
     k.box(x+a*2.3,y+.37,z+s*.51,.83,.74,.27,0x797d77)
     k.box(x+a*2.3,y+.36,z+s*.71,.45,.43,.15,0x454e54)
   }
   k.box(x,y+6.13,z+s*.49,2.61,.72,.2,0x666963)
   k.box(x,y+6.13,z+s*.59,2.35,.49,.079,0x414b4d)
   k.sign('一五八阶',x,y+6.13,z+s*.647,2.31,.46,{angle:s<0?pi:0,border:false,base:'#242d2b',ink:'#d2b893',glow:.72,font:'"Kaiti SC", STKaiti, KaiTi, serif'})
 }
 for(const s of [-1,1])k.box(x+w*s,y+2.62,z,.18,5.23,.9,0xe4e1cf)
 k.pool(x,z+2.29,13,8,light,.42,y+.12)
}

// 158 full-width treads. Six short landings separate the nine flights,
// while the two large resting terraces sit a third and two thirds up.
export function climbingWalk(k,m){
 const random=rng(1972),segments=[]
 let z=start,level=0
 for(let j=0;j<runs.length;j++){
   const length=stepRun*runs[j],next=z-length,top=level+stepRise*runs[j]
   segments.push([z,next,level,top])
   for(let step=0;step<runs[j];step++){
     const h=level+stepRise*(step+1),pz=z-stepRun*(step+.5)
     k.box(X,h-.156,pz,4.53,.31,stepRun+.012,step%2?0xb1aea1:0xb9b7ac)
     k.box(X,h-.031,pz+stepRun*.5,4.08,.056,.044,0xded5bb)
     if(step%3===0)for(const sign of [-1,1]){
       k.box(X+sign*2.09,h+.58,pz,.055,1.21,.054,green)
       k.box(X+sign*2.18,h+.017,pz,.17,.052,.27,0x4b5653)
     }
   }
   const rest=j===2||j===5
   const gap=rest?5.63:1.54
   for(const sign of [-1,1]){
     const xx=X+sign*2.09
     for(const h of [.21,1.09]){
       m.beam([xx,level+h,z],[xx,top+h,next],.099,.091,green)
       if(!rest)m.beam([xx,top+h,next],[xx,top+h,next-gap],.099,.087,green)
     }
     m.beam([xx+sign*.31,level+.07,z],[xx+sign*.31,top+.07,next],.29,.31,0x857b6c)
     k.box(xx,top+.6,next,.09,1.21,.087,green)
     k.box(xx,top+.57,next-gap,.081,1.16,.087,green)
     if(sign<0||rest){
       const px=xx+sign*.48
       k.post(px,level+2.32,z,.069,4.67,green)
       k.post(px,level+4.68,z,.65,.17,green)
       k.post(px,level+4.569,z,.56,.087,0xffe6a5,2.47)
       k.glows.push(px,level+4.57,z)
       k.pool(px-sign*1.86,z+.52,7,4,light,.44,level+.2)
     }
   }
   k.box(X,top-.18,next-gap/2,rest?10.46:4.71,.36,gap+.022,granite)
   if(rest)for(const s of [-1,1]){
     seat(k,X+3.39*s,next-gap*.67,1,top)
     k.box(X+5.21*s,top+.18,next-gap/2,.27,.35,gap,green)
   }
   segments.push([next,next-gap,top,top])
   z=next-gap;level=top
 }
 // A continuous spur of the hillside wraps the staircase and the crest.
 // Sample the identical grade for collisions so low flight follows the steps.
 const crest=z
 function height(x,z){
   const distance=Math.abs(x-X)
   if(z>start||z<crest-125||distance>105)return 0
   let h=totalRise
   if(z>crest){
     const [a,b,c,d]=segments.find(([a,b])=>z<=a&&z>=b)
     h=c+(d-c)*(a-z)/(a-b)
   }
   const width=6.03+98*T.MathUtils.smoothstep(-z,295,367)
   const shoulder=T.MathUtils.smoothstep(distance,5.5,14.4)*T.MathUtils.smoothstep(Math.abs(crest-z),16,29)
   const slope=T.MathUtils.smoothstep(width-distance,.09,Math.max(.67,.47*(width-4.76)))
   const rock=2.41+Math.sin(x*.22+z*.14)+.77*Math.sin(x*.08-z*.34)
   const forest=1-T.MathUtils.smoothstep(crest-z,22,123)
   return Math.max(0,h*forest*slope+rock*slope*shoulder*forest)
 }
 const geo=new T.PlaneGeometry(210,start-crest+125,84,114).rotateX(-pi*.5)
 const pos=geo.attributes.position,tints=[]
 for(let i=0;i<pos.count;i++){
   const t=pos.getX(i)/105,dx=105*Math.sign(t)*Math.abs(t)**1.68
   const px=X+dx,pz=pos.getZ(i)+(start+crest-125)/2
   const h=height(px,pz)
   pos.setXYZ(i,px,h-.19,pz)
   const c=new T.Color(Math.abs(dx)<2.49?0x707063:0x416438).multiplyScalar(.83+random()*.39)
   tints.push(c.r,c.g,c.b)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 const keep=[]
 const all=geo.index.array
 for(let j=0;j<all.length;j+=3){
   const a=all[j],b=all[j+1],c=all[j+2]
   if(Math.max(pos.getY(a),pos.getY(b),pos.getY(c))>-.17)keep.push(a,b,c)
 }
 geo.setIndex(keep)
 geo.computeVertexNormals()
 const hill=new T.Mesh(geo,k.materials.hillside)
 hill.name='峨眉 · 一五八阶'
 k.group.add(hill)
 const original=k.grid.ground
 k.grid.ground=p=>Math.max(original(p),height(p.x,p.z))
 k.box(X,level-.14,z-8.76,27.4,.48,17.59,granite)
 moonGate(k,m,X,level+.1,z-8.54)
 for(const s of [-1,1]){
   for(let i=0;i<12;i++){
     const px=X+s*(4.17+random()*.26+Math.max(i-6,0)*1.35),pz=start-4.3-i*7.19
     if(i===2||i===6||i===10)continue
     k.tree(px,pz,5.42+random()*1.59,i%3===1?'pine':'leaf',height(px,pz)-.43)
   }
   for(let j=0;j<31;j++){
     const pz=crest-36+random()*63
     const px=X+s*(16+random()*40)
     const h=height(px,pz)
     if(h<2.06||k.solids.some(b=>b[6]==='tree'&&Math.hypot(px-b[0],pz-b[2])<2.5))continue
     k.tree(px,pz,8+random()*9,j%7?'pine':'pink',h-.44)
   }
   // Continue the promenade through the moon door, with a framed view of
   // blossom and low rocks instead of a bare rear edge.
   k.tree(X+s*5.14,z-19.7,s===1?9.4:10.2,s===1?'pink':'leaf',level-.35)
   for(let j=0;j<8;j++){
     const q=X+s*(2.94+random()*5.5),v=z-18.85-random()*4.35
     k.stamp('leaf','solid',q,level+.32,v,1.59+random(),1.23+random(),1.42+random(),j%2?0x607464:0x847d6b,[.2,j*.72,.17])
   }
   for(let i=0;i<117;i++){
     const pz=start-1-i*.72
     const px=X+s*(2.95+random()*1.24)
     const h=height(px,pz)
     if(h<1.04||segments.some(([a,b,h,j])=>h===j&&a-b>4&&pz<a&&pz>b))continue
     k.stamp('plane','grass',px,h+.36,pz,1.63+random(),1.23,1,i%4?0x698935:0x517e38,.79+random()*1.48)
   }
   seat(k,X+s*7,z-4,1,level+.1)
   k.hedge(X+7.39*s,z-7.24,5.44,1.63,true,level+.12)
   k.post(X+11.75*s,level+2.36,z-2.76,.084,4.61,green)
   k.post(X+11.75*s,level+4.67,z-2.76,.52,.24,green)
   k.post(X+11.75*s,level+4.537,z-2.76,.45,.07,0xffdd82,2.14)
   k.pool(X+11.75*s,z-2.76,9,9,light,.67,level+.16)
   k.box(X+s*12.93,level+.72,z-8.76,.31,1.22,17.61,0x826d56)
   k.box(X+s*14.16,level-.83,z-8.76,2.45,1.98,17.61,0x485243)
   k.box(X+s*3.29,.81,start,.43,1.59,1.13,0x82786c)
 }
 k.box(X,level-.24,z-20.06,5.32,.66,6.49,granite)
 k.box(X+3.37,1.42,start+.59,2.08,1.47,.46,0x6c655a)
 k.sign('一五八阶',X+3.37,1.46,start+.84,1.96,1.24,{base:'#645950',ink:'#ffd89c',glow:.94,border:false})
 k.box(X,.044,start+.98,10.3,.15,2.43,granite)
}

// One open air gallery per level. Recessed shade, service louvres and the
// occasional towel or flower box differentiate occupied dormitories.
export function dormitories(k){
 const random=rng(1977)
 k.road(-65,-236,316,13)
 for(let i=0;i<3;i++){
   const x=-135+i*78,z=-272-i*6,F=z+10
   const trim=[0x697869,0x956751,0x596e70][i]
   k.hall(x,z,65,20,6,[0xaba693,0xc0af99,0xb3b49f][i])
   for(let j=0;j<6;j++){
     const y=j*4+.09
     if(j>0){
       k.block(x,y,F+1.05,65,.29,2.44,paper,'bridge')
       k.body(x,y+.53,F+2.03,64,1.1,.19)
       k.box(x,y-.11,F+2.24,65,.18,.16,trim)
       for(let u=0;u<16;u++){
         const X=x+(u-7.5)*4
         if(Math.abs(X-x)<4)continue
         k.box(X,y+.44,F+2.03,4,.68,.19,0xddd8c6)
         for(let n=0;n<3;n++)k.box(X+(n-1)*1.33,y+.84,F+2.04,.056,.74,.056,trim)
         k.box(X,y+1.18,F+2.04,4,.085,.091,trim)
         k.box(X,y+3.37,F+1.89,4,.067,.085,ink)
         const occupied=random()
         if(occupied>.68){
           const material=[0x5084a5,0xcecabd,0xc9874f,0x655371,0xc85152][(u+3*j+i)%5]
           k.box(X-.45,y+2.69,F+1.89,.88,1.34,.04,material)
           k.box(X-.45,y+2.13,F+1.91,.86,.068,.072,paper)
           k.box(X+.54,y+2.78,F+1.89,.66,1.23,.05,0x999ea8)
         }else if(occupied>.44){
           k.box(X,y+.95,F+2.16,1.41,.41,.37,0x885346)
           k.stamp('plane','crown',X,y+1.33,F+2.24,1.58,.83,1,u%3?0x568348:0xda6053)
         }
       }
     }
     for(const s of [-1,1]){
       k.box(x+s*32.87,y+1.8,z,1.05,1.32,4.72,0xb6b3aa)
       for(let n=0;n<5;n++)k.box(x+s*33.432,y+1.32+n*.24,z,.11,.109,4.36,0x465358)
     }
   }
   for(let j=-8;j<=8;j++){
     k.box(x+j*4,12.15,F+2.07,.28,24.31,.48,0xe0d2bc)
     k.body(x+j*4,12,F+2,.32,24,.43)
   }
   k.block(x,24.25,F+1.16,65.52,.44,3.15,0xe5d5be,'bridge')
   k.block(x,12.32,F+1.21,8.23,24.64,2.59,trim)
   k.stamp('plane','glass',x,10.76,F+2.52,6.93,12.88,1,trim)
   k.box(x,19.97,F+2.63,7.48,3.17,.28,0x434943)
   k.sign('大板'+(i+1)+'舍',x,19.94,F+2.79,7.12,2.79,{base:'#343f42',ink:'#f3eace',glow:.96})
   k.box(x,24.81,F+1.46,8.91,.38,3.59,paper)
   k.block(x,4.11,F+3.43,10.52,.58,4.28,paper,'bridge')
   for(const s of [-1,1])k.box(x+4.62*s,2.07,F+4.73,.42,4.08,.45,trim)
   square(k,x,F+8.59,64.68,13.41)
   k.road(x,-253-i*3,6.31,20+i*6,'path')
   entrance(k,x,F+2.64,7.48,.22)
   for(const s of [-1,1]){
     k.hedge(x+19*s,F+13.21,24,2.8,s===-1)
     for(let n=0;n<4;n++){
       const dx=s*(8.3+7.2*n)
       const depth=n%2?11.82:12.46
       k.box(x+dx,.13,F+depth,3.61,.24,3.62,trim)
       k.tree(x+dx,F+depth,8.31+random()*4.14,n===1?'pink':'leaf')
     }
   }
   bikes(k,x-24,F+5.81,8)
   seat(k,x+15,F+9.41)
   k.lights(x,F+15,56,4,17,4.41,light,true)
 }
}
