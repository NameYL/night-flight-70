import * as T from 'three'
import {blue,ink,light} from './campusKit.js'
import {seat,square} from './campusLife.js'
import {metal,bed,glass} from './eastBuildings.js'
const pi=Math.PI,tau=2*pi
const sides=[-1,1],steel=0x617784,bronze=0xaf8753,azure=0x1e64a2,rail=0x465568,cyan=0x80d8ff
const zc=-108
// Keep the library crossover clear of the descending high gate.
export const northDeck=-182
const point=(r,y,a)=>[r*Math.sin(a),y,zc+r*Math.cos(a)]

// Equally wide cuts through the outer ring lead into the four radials.
// There is no rail across the walking line, either here or at T-junctions.
function ring(k,A){
 const inner=24.6,outer=33,top=13.76,mid=28.8,cut=Math.asin(4.2/outer)
 const arc=(r0,r1,y0,y1,c,m=0,p=1)=>A.arc(0,zc,r0,r1,y0,y1,0,tau,c,m,p)
 arc(inner,outer,top,top,azure,7)
 arc(26.2,26.29,top+.026,top+.026,0xe6cd8c,0,.86)
 arc(inner,inner,top,12.89,0x4b7b9f,5)
 arc(inner,26.34,12.89,12.18,0x6e909e,5)
 arc(26.34,31.26,12.18,12.18,0x4a5660,5)
 arc(31.26,outer,12.18,12.89,0x6388a4,5)
 arc(outer,outer,12.89,top,0x447494,5)
 arc(inner-.03,inner-.03,12.85,13.04,cyan,0,1.64)
 arc(outer+.03,outer+.03,12.85,13.04,cyan,0,1.64)
 const balustrade=(r,start,end,n,side)=>{
   const edge=(r0,r1,y0,y1,c,m=5,p=1)=>A.arc(0,zc,r0,r1,y0,y1,start,end,c,m,p,n)
   edge(r,r,13.76,13.98,rail)
   edge(r,r,14.84,15.01,rail)
   edge(r,r-side*.24,15.01,15.01,0xb9b6a9)
   edge(r+.02*side,r+.02*side,14.93,15.01,0xffe2ab,0,1.13)
   edge(r-side*.25,r-side*.25,14.86,15.02,rail)
   edge(r-side*.39,r-side*.52,13.788,13.788,0xd2ecf6,0,.77)
   for(let j=0;j<n;j++){
     const a=start+(end-start)*j/n,b=start+(end-start)*(j+1)/n
     const arc=(a+b)*.5,L=(b-a)*r
     k.box(...point(r-.11*side,14.38,a),.085,1.17,.15,rail,a)
     glass(k,...point(r-.085*side,14.4,arc),L,.96,.064,arc)
     const dx=Math.abs(Math.sin(arc)),dz=Math.abs(Math.cos(arc))
     k.body(...point(r-.1*side,14.41,arc),L*dz+.15,1.24,L*dx+.15,'bridge')
     if(j%3===1){
       k.box(...point(r-.12*side,14.73,a),.13,.29,.21,0xffd69a,a,1.49)
       const dir=r>mid?-.13:.13
       k.box(...point(r+dir,13.53,a),.8,.11,.35,0x90c9db,a,1.63)
     }
   }
 }
 balustrade(inner,0,tau,64,-1)
 for(let i=0;i<4;i++)balustrade(outer,i*pi*.5+cut,(i+1)*pi*.5-cut,16,1)
 for(let i=0;i<64;i++){
   const a=i*tau/64
   // Split the physical deck from the rail. A pilot may skim half a
   // metre above the blue surface without hitting a phantom wall.
   const dx=Math.abs(Math.sin(a)),dz=Math.abs(Math.cos(a))
   for(const s of sides){
     const radius=mid+s*2.04,along=radius*tau/64
     k.body(...point(radius,12.98,a),4.16*dx+along*dz,1.57,4.16*dz+along*dx,'bridge')
   }
   metal(k,...point(mid,12.27,a),.18,.45,6.76,steel,a)
   if(i%2===1)k.box(...point(mid,12.01,a),.21,.13,4.1,0xffcf91,a,1.53)
   if(i%4===2){
     k.box(...point(28.79,top+.023,a),1.91,.015,.12,0xd3e6ea,a,.71)
     k.box(...point(27.58,top+.023,a),.16,.015,.47,0xd1abb6,a,.72)
   }
   if(i%8===4){
     // Splayed tubular columns carrying the edge beams. Leave the main
     // flight axis open between them at both street and deck height.
     const [x,,z]=point(29.1,0,a)
     k.post(x,3.95,z,.7,7.9,0xced2c4)
     k.post(x,.51,z,1.38,.98,steel)
     k.post(x,1.12,z,1.24,.26,0xffdd92,1.56)
     k.body(x,6.5,z,1.48,13,1.48)
     for(const s of sides){
       k.rod([x,6.13,z],point(29.1,12.26,a+s*.14),.46,0xcabfb0)
       k.rod([x,8.01,z],point(29.1+s*2.42,12.37,a),.33,steel)
     }
     k.pool(x,z,11,11,cyan,.65,.29)
     k.ao(x,z,14,15,.31)
   }
 }
}
// Guard, mullions, tactile strip, shaded fascia, cross beams, soffit
// lights. 'gap' selects the side with a central opening.
function walk(k,A,x,z,w,d,gap=0,H=13.76){
 const X=w>d,L=Math.max(w,d),half=Math.min(w,d)/2
 const at=(a,y,b=0)=>[x+(X?a:b),y,z+(X?b:a)]
 const bar=(a,b,y,len,h,depth,c,power=0)=>k.box(...at(a,y,b),X?len:depth,h,X?depth:len,c,0,power)
 k.block(x,H-.79,z,w,1.46,d,0x516f83,'bridge')
 // Continuous elastomer surface. The exact edges meet the steel fascia.
 const h=H+.035
 const p=(a,b)=>at(a,h,b)
 A.quad(p(-L/2,-half),p(L/2,-half),p(L/2,half),p(-L/2,half),azure,8,
   [-L/2,-half,L/2,-half,L/2,half,-L/2,half])
 k.box(x,H-.045,z,w-.026,.128,d-.026,0x2877b2)
 // The square at each crossing is open to the fork.
 for(const s of sides){
   bar(0,s*(half-.23),H-1.4,L,.31,.53,steel)
   bar(0,s*(half+.03),H-.83,L,.119,.14,cyan,1.54)
   bar(0,s*1.16,H-1.55,L,.11,.17,0xab906e)
   const splits=s===gap||gap===2?2:1
   for(let j=0;j<splits;j++){
     const len=splits===1?L:L*.5-4.23
     const mid=splits===1?0:(j?1:-1)*(L-len)*.5
     const b=s*(half-.08)
     k.body(...at(mid,H+.68,b),X?len:.14,1.29,X?.14:len,'bridge')
     bar(mid,b,H+.098,len,.21,.26,rail)
     bar(mid,b,H+1.21,len,.19,.29,rail)
     bar(mid,b+s*.04,H+1.33,len,.072,.19,0xffdfae,1.18)
     bar(mid,b-s*.4,H+.052,len,.022,.104,0xd9e8e2,.69)
     glass(k,...at(mid,H+.64,b),X?len:.096,.94,X?.096:len)
     const posts=Math.ceil(len/2.52)
     for(let i=0;i<=posts;i++){
       const t=mid+len*(i/posts-.5)
       bar(t,b,H+.69,.11,1.19,.2,rail)
       if(!(i%4))bar(t,b,H+.76,.16,.27,.29,0xffcc7c,1.24)
     }
   }
 }
 for(let j=1;j<L/3.32;j++){
   const a=j*3.32-L*.5
   bar(a,0,H-1.5,.27,.24,half*2-.52,0x95a4a2)
   if(!(j%2))bar(a,0,H-1.64,.19,.061,half*1.32,0xffdaa4,1.52)
   if(!(j%2)&&Math.abs(a)>4.18)bar(a,0,H+.051,2.66,.014,.11,0xc9dedc,.68)
 }
}
function access(k,A){
 walk(k,A,0,77,87.7,8.4)
 walk(k,A,0,-53,87.7,8.4,-1)
 // The outer radius at either guard is 32.73 m. Extend the centre
 // walkway to that tangent so that no daylight shows at the joint.
 walk(k,A,0,-66.28,8.4,18.22)
 walk(k,A,0,northDeck,86.2,8.4,1,13.98)
 const end=northDeck+4.18
 walk(k,A,0,(-140.595+end)/2,8.4,-140.595-end,0,13.98)
 A.quad([-4.2,13.79,-139.5],[4.2,13.79,-139.5],[4.2,14.02,-140.65],[-4.2,14.02,-140.65],0x3976aa,5)
 // Central arm meets the two raised entrances, integrated with their
 // bridge floors. No balconies or raised railings cover the ring exits.
 for(const s of sides){
   walk(k,A,s*42.72,-108,20.55,8.4)
   walk(k,A,s*57,-108,8.4,102,2)
   for(const a of sides){
     const Z=-108+a*21
     k.post(s*57,6.55,Z,.78,13.1,pearlGrey)
     k.body(s*57,6.61,Z,1.53,13.21,1.53)
     k.box(s*57,12.07,Z,8.1,.67,2.9,steel)
     k.pool(s*57,Z,14,15,blue,.51,.21)
   }
   // Two glass lifts facing the iris. Their narrow shafts leave walking
   // room along the upper passage and sheltered entrances at grade.
   const x=s*64.36
   k.block(x,8.32,-108,5.9,16.64,7.59,0x163349)
   k.stamp('plane','glass',x,8.36,-104.05,5.71,16.21,1,0x4a7391)
   k.box(x,16.93,-108,6.51,.43,8.06,pearlGrey)
   k.box(x,17.18,-108,5.96,.14,7.63,cyan,0,1.19)
   for(const a of sides){
     metal(k,x+a*2.81,8.23,-103.97,.27,16.48,.27,steel)
     k.box(x+a*2.39,8.3,-103.83,.14,16.55,.16,0xffc471,0,1.43)
   }
   k.box(x,4.57,-103.69,5.28,1.23,.27,ink)
   A.label('电梯',x,4.56,-103.48,5.1,1.03)
   k.box(x,4,-102.55,5.97,.2,3.16,steel)
   k.pool(x,-102.42,16,11,0xffdb96,.44,.16)
 }
 // Below each cross span an offset portal frames the flight line.
 for(const z of [77,-53,northDeck]){
   for(const s of sides){
     const x=23.74*s
     k.block(x,5.87,z,1.5,11.64,2.16,pearlGrey)
     k.box(x,.63,z,2.2,1.26,2.71,steel)
     k.box(x,11.76,z,6.72,.71,7.65,0x788389)
     for(const a of sides){
       k.rod([x,7.02,z+1.06*a],[x+6.33*s,12.28,z+3.11*a],.38,pearlGrey)
       k.rod([x,7.02,z+1.06*a],[x-6.33*s,12.28,z+3.11*a],.38,pearlGrey)
     }
     k.pool(x,z,12,16,0xffca91,.51,.25)
   }
 }
 for(const [z,name] of [[77,'西南交通大学'],[-53,'校园之心'],[northDeck,'空中田径场']]){
   const top=z===northDeck?13.98:13.76
   metal(k,0,top-.77,z+4.53,18.2,1.69,.34,0x133249)
   A.label(name,0,top-.77,z+4.81,10.91,1.61,0,0xffefcc)
   for(const s of sides){
     k.box(7.48*s,top-.8,z+4.74,2.1,.086,.08,0xffe3b5,0,1.23)
     k.box(7.48*s,top-.64,z+4.74,2.1,.049,.08,0xffe3b5,0,1.02)
   }
 }
}
const pearlGrey=0xcbd1cc

// A physical doorway closes the cut in each public facade. These are
// glazed lift/foyer landings; the two moving avatars stay on the decks.
function vestibule(k,A,x,z,angle,H,letter){
 const sin=Math.sin(angle),cos=Math.cos(angle)
 const P=(u,y,d)=>[x+u*cos+d*sin,H+y,z+d*cos-u*sin]
 const face=(u,y,d,w,h,L,c,em=0)=>k.box(...P(u,y,d),w,h,L,c,angle,em)
 const body=(u,y,d,w,h,L)=>k.body(...P(u,y,d),Math.abs(sin)>.5?L:w,h,Math.abs(sin)>.5?w:L)
 face(0,2.3,-.8,9.3,4.53,2.48,0x1f405a)
 body(0,2.27,-.8,9.32,4.53,2.15)
 face(0,-.25,.42,9.86,.52,3.36,steel)
 face(0,4.47,1.02,10.16,.48,4.92,0xaaa79d)
 face(0,4.27,3.49,9.81,.16,.17,0xffda98,1.38)
 body(0,4.43,1.2,10.01,.41,4.6)
 for(const s of sides){
   face(4.45*s,2.12,1.24,.61,4.37,2.93,0x91a1a1)
   face(4.37*s,2.09,2.78,.34,4.27,.19,bronze)
   face(4.17*s,2.1,2.79,.089,3.99,.21,0xffca94,1.29)
   // Recessed returns are aligned to each bridge's outer guard bands.
   face(3.03*s,1.92,.48,2.01,3.58,.12,0x4c6974)
   face(1.025*s,1.6,.59,1.87,2.96,.13,0x314e5a)
   face(1.025*s,2.25,.69,1.7,1.27,.097,0x8c877d,1.02)
   face(2.04*s,1.79,.64,.12,3.51,.18,0xd8c4aa)
   face(.23*s,1.41,.86,.078,.93,.13,pearlGrey)
   face(3.85*s,2.07,1.21,.19,4.09,1.93,bronze)
 }
 for(let j=-5;j<=5;j++){
   if(Math.abs(j)>2)face(j*.66,2.11,.56,.044,2.93,.09,0xb2b297)
   face(j*.81,4.21,1.68,.076,.12,2.66,bronze)
 }
 face(0,3.63,.9,7.89,.81,.71,0x223743)
 face(0,3.17,.85,3.93,.11,.09,0xffd698,1.49)
 A.label(letter,...P(0,3.62,1.32),3.49,.72,angle)
}
function portals(k,A){
 for(const s of sides){
   // Stair cores join the two academic wings over the service lane.
   const x=s*47.21,z=76.26
   k.block(x,9.8,z,9.88,19.6,11.96,0x4a6279)
   k.box(x,19.83,z,10.56,.47,12.53,pearlGrey)
   for(const q of sides){
     k.stamp('plane','atrium',x,9.69,z+q*6.03,9.15,18.82,1,0x507188,q<0?pi:0)
     k.box(x+s*5.01,8.34,z+q*3.58,.19,15.98,.23,0xf2bf72,0,.89)
   }
   k.stamp('plane','atrium',x-s*4.99,6.11,z,11.31,11.87,1,0x507188,-s*pi*.5)
   k.box(x-s*5.12,12.03,z,.29,.21,12.51,light,0,.94)
   vestibule(k,A,s*42.01,77,-s*pi*.5,13.76,s<0?'C':'D')
   vestibule(k,A,s*36.37,-53,-s*pi*.5,13.76,s<0?'B':'E')
   vestibule(k,A,s<0?-36.91:34.93,northDeck,-s*pi*.5,13.98,s<0?'A':'F')
   vestibule(k,A,s*57,-72.68,pi,13.76,s<0?'B':'E')
   vestibule(k,A,s*57,s<0?-155.27:-151.88,0,13.76,s<0?'A':'F')
   // Lift motor and headhouse are visible above the second storey.
   k.box(s*64.36,17.88,-108,4.55,1.29,4.11,0x253f56)
   k.box(s*61.32,15.41,-108,.32,3.13,4.66,0x9fabae)
   for(const t of sides){
     k.box(s*61.1,15.17,-108+t*1.01,.18,2.74,1.94,0x1f405a)
     k.box(s*61,15.42,-108+t*1.13,.05,.82,.34,0xcab47e,0,1.01)
   }
   k.box(s*61.21,17.08,-108,1.46,.19,6.44,pearlGrey)
 }
}


// An east-west pair of low fan jets leaves the centre clear at drone
// height. Positions are evaluated in the shader, avoiding CPU writes.
function fountain(k,A){
 square(k,0,zc,66.11,66.02,0x67777b)
 const disk=(r,y,h,c)=>k.disc(0,y,zc,r*2,h,r*2,c)
 disk(22.8,.13,.16,0x929d9a)
 disk(21.9,.23,.15,0x778991)
 disk(17.3,.36,.12,0x324d5e)
 for(const [r,y,col,p] of [[14.05,.465,0x8edbea,.88],[17.19,.45,0xe3ab6c,1.15],[21.64,.33,0x96cbea,.66]]){
   A.arc(0,zc,r,r+.1,y,y,0,tau,col,0,p)
 }
 // Avoid degenerate centre normals by closing against a small hub.
 A.arc(0,zc,.09,14,.433,.433,0,tau,ink,4)
 for(let i=0;i<80;i++){
   const a=i*tau/80,long=i%5===0
   k.box(...point(18.84,.321,a),long?.27:.08,.027,long?2.54:1.31,long?0xd3bc96:0x47576c,a,long?.75:0)
   if(long){
     k.post(...point(16.03,.463,a),.21,.08,0xffda94,1.74)
     k.pool(16.03*Math.sin(a),zc+16.03*Math.cos(a),3.6,3.6,0xffd39b,.34,.53)
   }
 }
 const dots=[]
 for(const s of sides)for(let j=-6;j<=6;j++){
   const a=s*pi/2+j*.136
   k.post(...point(12.9,.474,a),.16,.106,0x87deff,1.62)
   for(let n=0;n<44;n++)dots.push(a,n/44,2.3-.18*Math.abs(j))
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(dots,3))
 g.boundingSphere=new T.Sphere(new T.Vector3(0,1,zc),18)
 const t={value:0}
 const m=new T.ShaderMaterial({
   uniforms:{t},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`uniform float t;varying float amount;
   void main(){
     float a=position.x;
     float u=fract(position.y+t*.68+sin(a*6.));
     float h=4.*u*(1.-u)*position.z*(.8+.2*cos(t*2.3+7.*a));
     float r=12.9-3.91*u;
     vec3 p=vec3(r*sin(a),h+.44,-108.+r*cos(a));
     p+=vec3(sin(u*36.+a),0.,cos(u*32.-a))*.069*u;
     vec4 v=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*v;
     gl_PointSize=clamp(97./max(1.,-v.z),1.2,7.);
     amount=(1.-smoothstep(56.,146.,length(v.xyz)))*(.29+.34*u);
   }`,
   fragmentShader:`varying float amount;void main(){
     float d=distance(gl_PointCoord,vec2(.5));
     gl_FragColor=vec4(.41,.74,1.,amount*(1.-smoothstep(.03,.51,d)));
   }`
 })
 k.dynamic.push(time=>{t.value=time})
 k.group.add(new T.Points(g,m))
}

export function promenade(k,A,r){
 ring(k,A)
 access(k,A)
 portals(k,A)
 fountain(k,A)
 for(const s of sides){
   // Gardens between the recital hall and the library are offset from
   // the great circle. The avenue passes through separate tree rooms.
   k.road(s*107,zc,137,6.9,'path')
   k.road(s*53,zc,9,81,'path')
   k.road(s*102,zc,7,81,'path')
   k.road(s*135,zc,6,82,'path')
   for(const m of sides){
     const z=zc+m*19.6
     for(let i=0;i<4;i++){
       const x=s*(78+14*i)
       const X=x+s*Math.cos(i*1.59)*2.31,Z=z+m*3.11*Math.cos(i*2.73)
       k.disc(X,.39,Z,13,.74,12,0x959b8f)
       k.disc(X,.81,Z,12.6,.25,11.5,0x44704b)
       k.tree(X,Z,8.17+r()*4.32,i===2?'pink':'leaf',.75)
       k.lamp(X,Z-m*6.77,4.1,light)
       seat(k,X,Z-m*7.6,-m)
     }
     for(const i of [0,1]){
       const x=s*(40+i*8)
       k.tree(x,z+Math.cos(i*1.55)*m*6,8.2+r()*2.41,i?'leaf':'pink')
       k.pool(x,z,17,15,light,.35,.16)
     }
     bed(k,s*43,.12,zc+m*6,13,3,0xeda053)
   }
   // Linear sunshade to the east and the west. Small rain gardens
   // provide a planted backdrop when viewed through the lower arcade.
   for(const m of sides){
     const z=zc+m*8.3
     for(let i=0;i<9;i++){
       const x=s*(73+i*6.91)
       k.post(x,2.17,z,.12,4.36,steel)
       if(i<8)k.box(x+s*3.48,4.17,z,7,.36,.28,bronze)
       if(i%2===0)k.box(x,4.11,z-m*1.61,.21,.28,4.6,bronze)
     }
   }
   for(let i=0;i<8;i++){
     const x=s*(76.4+6.91*i)
     k.box(x,4.56,zc,6.76,.25,16.8,0x7f98a3)
     glass(k,x,4.71,zc,6.13,.16,14.5)
     k.box(x,4.33,zc,.13,.11,14.71,0xffdc9a,0,1.37)
     if(i%2)k.pool(x,zc,23,22,0xffdc9a,.42,.18)
   }
   k.body(s*100.7,4.52,zc,55.6,.48,16.72,'bridge')
 }
}
