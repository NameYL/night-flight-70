// Curved eaves, masonry arcs, and small planting details share one surface
// buffer. The silhouette and shade line stay continuous at roof corners.
import * as T from 'three'
import {shadowGLSL} from './campusLight.js'
import {ink,light,paper,stone} from './campusKit.js'
const pi=Math.PI, sin=Math.sin, cos=Math.cos
const bronze=0xba7c33,gilt=0xe3b360,blackwood=0x492d27,ash=0x413c38
const oxide=0xb74626
const shift=([x,y,z],dx,dy,dz)=>[x+dx,y+dy,z+dz]
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)

// The curved pieces share the campus light atlas. Keep plaster and slate
// matte while the top edges pick up a narrow wet-weather reflection.
function craftMaterial(k){
 return new T.ShaderMaterial({
   uniforms:k.rig.u,side:T.DoubleSide,vertexColors:true,
   vertexShader:`
   varying vec3 P, N, paint;
   void main(){
     P=position;
     N=normal;
     paint=color;
     gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }`,
   fragmentShader:`
   ${shadowGLSL}
   varying vec3 P, N, paint;
   void main(){
     vec3 eye=cameraPosition-P;
     float range=length(eye);
     vec3 view=eye/max(range,.0001);
     vec3 n=N/max(length(N),.001);
     if(dot(n,view)<0.)n=-n;
     float shade=shadowAt(P,n);
     vec4 lamp=field(P);
     vec2 uv=abs(n.y)>.63?P.xz:vec2(abs(n.z)>abs(n.x)?P.x:P.z,P.y);
     vec4 grain1=texture2D(grain,uv*.161);
     vec4 grain2=texture2D(grain,uv*.021);
     float detail=.69+.27*grain1.g+.18*grain1.r+.17*grain2.b;
     vec3 sky=irradiance(P,n,shade,lamp);
     vec3 col=paint*detail*(.86*sky+vec3(.085,.073,.061));
     vec3 mirror=reflect(-view,n);
     float facing=clamp(1.-dot(n,view),0.,1.);
     float glint=.024*max(0.,n.y)+(.11+.35*wet)*pow(facing,4.);
     col+=firmament(mirror)*glint*(.31+.69*shade);
     gl_FragColor=vec4(fogged(col,range),1.);
   }`
 })
}

export function relief(k){
 const points=[],colors=[],index=[],cache=new Map()
 function vertex(p,c,sh){
   let v=cache.get(c)
   if(!v){v=new T.Color(c);cache.set(c,v)}
   points.push(...p)
   colors.push(v.r*sh,v.g*sh,v.b*sh)
 }
 function tri(a,b,c,paint,sh=1){
   const i=points.length/3
   vertex(a,paint,sh);vertex(b,paint,sh);vertex(c,paint,sh)
   index.push(i,i+1,i+2)
 }
 function quad(a,b,c,d,paint,sh=1){
   const i=points.length/3
   vertex(a,paint,sh);vertex(b,paint,sh);vertex(c,paint,sh);vertex(d,paint,sh)
   index.push(i,i+1,i+2,i,i+2,i+3)
 }
 // Uncapped carpentry inside joints. Keep the verticals true on sloped rails.
 function beam(a,b,w,h,paint){
   const dx=b[0]-a[0],dz=b[2]-a[2],q=w*.5/(Math.hypot(dx,dz)||1)
   const corner=(p,s,t)=>shift(p,s*q*dz,t*h*.5,-s*q*dx)
   const p=[corner(a,-1,-1),corner(a,1,-1),corner(a,1,1),corner(a,-1,1)]
   const n=[corner(b,-1,-1),corner(b,1,-1),corner(b,1,1),corner(b,-1,1)]
   for(let j=0;j<4;j++)quad(p[j],p[(j+1)%4],n[(j+1)%4],n[j],paint,j===0?.65:1)
 }
 function finish(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(points,3))
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   g.setIndex(index);g.computeVertexNormals()
   const mesh=new T.Mesh(g,craftMaterial(k))
   mesh.name='峨眉 · 营造与花木'
   k.group.add(mesh)
 }
 return {quad,tri,beam,finish}
}

// Each roof is lofted between a short ridge and a wider, upswept eave.
// One convex roll per course rather than an array of staggered flat slabs.
export function roof(k,m,x,z,y,w,d,rise,hex=false){
 const n=hex?6:4
 const pigment=hex?0xb9631c:0x45413d
 const tile=hex?0xe89525:0x776648
 const edge=i=>{
   if(hex)return [sin((i+.5)*pi/3)*w/2,cos((i+.5)*pi/3)*w/2]
   return [[-w/2,d/2],[w/2,d/2],[w/2,-d/2],[-w/2,-d/2]][i%4]
 }
 const ridge=hex?0:(w-d)*.49
 for(let side=0;side<n;side++){
   const a=edge(side),b=edge(side+1)
   function at(u,s,h=0){
     const ox=a[0]+(b[0]-a[0])*u,oz=a[1]+(b[1]-a[1])*u
     const dx=(1-u)*Math.sign(a[0])+u*Math.sign(b[0])
     const corner=(hex?Math.abs(2*u-1):Math.abs(2*ox/w))**(hex?3.3:6)
     const sweep=(hex?1.01:Math.min(.84,w*.052))*corner*(hex?s*(.58*s+.42):.58*s*s+.42)
     return [x+dx*ridge*(1-s)+ox*s,y+rise*(1-s)**2+sweep+h,z+oz*s]
   }
   const width=Math.hypot(a[0]-b[0],a[1]-b[1])
   const cols=Math.ceil(width/(hex?.32:.34)),rows=hex?7:4
   // Close the haunches under the gabled cap as well as the front and back.
   for(let i=0;i<cols;i++){
     const u=i/cols,v=(i+1)/cols
     for(let j=0;j<rows;j++){
       const s=j/rows,t=(j+1)/rows
       const a0=at(u,s),a1=at(u,t),b0=at(v,s),b1=at(v,t)
       const h0=at((u+v)/2,s,.081),h1=at((u+v)/2,t,.081)
       m.quad(a0,h0,h1,a1,pigment,.78+.04*(i%4))
       m.quad(h0,b0,b1,h1,tile,1+.03*(j%2))
     }
     const p=at(u,1),q=at(v,1)
     m.quad(p,q,at(v,1,-.23),at(u,1,-.23),hex?bronze:ash)
     m.beam(at(u,1,-.16),at(v,1,-.16),.15,.074,gilt)
     m.beam(at(u,1,-.31),at(v,1,-.31),.23,.16,hex?oxide:blackwood)
     const p0=at(u,1,-.36),p1=at(v,1,-.36)
     m.tri(p0,p1,[x,y-.49,z],blackwood)
     if(i%2===0)m.beam(at(u,1,-.4),[x+(p[0]-x)*.48,y-.54,z+(p[2]-z)*.48],.105,.14,hex?0xd76e38:0x886146)
   }
   for(let i=0;i<9;i++)m.beam(at(0,i/9,.1),at(0,(i+1)/9,.1),.21,.21,gilt)
   const corner=at(0,1,.21),o=at(0,.93,.15)
   const tip=shift(corner,(corner[0]-o[0])*.68,.43,(corner[2]-o[2])*.68)
   m.beam(o,tip,.19,.23,bronze)
   if(hex)k.post(corner[0],corner[1]+.22,corner[2],.092,.58,gilt)
 }
 if(!hex){
   // A short ridge with paired spiral terminals.
   k.box(x,y+rise+.16,z,ridge*2+.42,.24,.47,bronze)
   for(const s of [-1,1]){
     const curl=i=>{
       const a=i*pi*.113,r=.48-i*.016
       return [x+s*(ridge+r*sin(a)),y+rise+.58-r*cos(a),z]
     }
     for(let i=0;i<18;i++)k.rod(curl(i),curl(i+1),.088,0x9d4b30)
   }
 }
}

const title={ink:'#160f0b',base:'#e4dbc9',glow:.54,border:false,font:'"Kaiti SC", STKaiti, KaiTi, "Songti SC", serif'}
function bracket(k,x,y,z,material=blackwood){
 for(let j=0;j<3;j++){
   k.box(x,y+j*.19,z,.40+j*.3,.2,.64+j*.38,material)
   k.box(x,y+j*.19-.071,z,.43+j*.3,.05,.67+j*.38,gilt)
 }
 k.box(x,y+.48,z,.33,.22,1.8,material)
}

export function eastGate(k,m){
 const z=142
 const sand=0xd0c5a9,basalt=0x736354
 // The columns are grooved stone shafts with flared feet. Keep the central
 // flying aperture and first gate at their existing positions.
 for(const s of [-1,1]){
   for(const a of [7.94,15.3]){
     const h=a>8?13.15:16.82,x=a*s
     k.block(x,h/2,z,1.7,h,2.72,0xc4b697)
     k.box(x,.57,z,2.73,1.14,3.41,basalt)
     for(const [y,w,d,t,c] of [[.2,2.95,3.72,.41,0x9c8f78],[1.16,2.68,3.52,.21,stone],[1.94,2.29,3.15,1.4,0xab9474],[2.67,2.46,3.36,.24,paper],[2.87,2.14,3.11,.16,bronze],[3.71,1.86,2.91,.11,basalt],[h-.65,2.21,3.1,.34,sand],[h-.39,2.48,3.41,.24,stone]])
       k.box(x,y,z,w,t,d,c)
     for(const face of [-1,1]){
       const height=h-4,zz=z+face*1.38
       k.box(x,3.06+height/2,zz,1.44,height,.086,sand)
       for(const side of [-1,1]){
         k.box(x+.71*side,3.06+height/2,zz+.066*face,.088,height,.12,0x9b906e)
         k.box(x+.53*side,3.06+height/2,zz+.048*face,.035,height,.046,stone)
       }
       // Carved lozenge detailing near each plinth.
       for(const [w,c,b] of [[.98,basalt,0],[.77,gilt,.064],[.54,bronze,.12],[.29,0xd8b46a,.16]])
         k.box(x,2.87,zz+face*(.175+b),w,w,.09,c,[0,0,pi/4])
       k.pool(x,zz+face*1.1,4.2,5.7,0xffba56,.62,.21)
       for(const dir of [-1,1])bracket(k,x+dir*.41,h-.19,z+face*1.16)
     }
     k.body(x,1.35,z,2.48,2.7,3.3)
   }
   const x=s*11.62
   k.block(x,10.43,z,5.84,5.62,1.33,0xe3dbcb,'bridge')
   for(const y of [7.53,12.91]){
     k.box(x,y,z,5.91,.37,1.92,0x765737)
     k.box(x,y+.115,z,5.92,.092,2.06,gilt)
   }
   for(const face of [-1,1]){
     k.stamp('box','sheet',x,10.34,z+face*.687,5.27,5.01,.089,0xeeeada)
     for(const dir of [-1,1])k.box(x+dir*2.67,10.33,z+face*.721,.14,5.31,.13,0x796348)
     k.box(x,12.57,z+face*1.07,5.54,.21,.57,blackwood)
     for(let i=-2;i<=2;i++)k.box(x+1.08*i,12.44,z+face*1.18,.51,.071,.14,0xffdc9d,0,1.31)
   }
   for(let j=-4;j<=4;j++){
     k.box(x+j*.62,7.32,z,.35,.32,1.49,sand)
     if(!(j%2))bracket(k,x+j*.62,12.53,z)
   }
   roof(k,m,x,z,13.47,9.46,4.51,1.12)
   k.body(x,13.55,z,8.5,1.72,3.74,'bridge')
   k.lamp(17.7*s,z+1.5,4.4,light,true)
   // Extend the wall out to a small sloping gatehouse on each side.
   k.block(s*36,1.06,z,40,2.15,.69,0xc0bba3)
   k.box(s*36,2.21,z,40,.22,.98,ash)
   for(let j=0;j<7;j++)k.box(s*(17+j*6.38),1.3,z,.92,2.6,1.04,0x9d917d)
   k.hedge(s*35,z+1.29,28,2.36,true)
   k.ao(s*8,z,13,13,.18)
   // Lane bollards open on the flight side.
   for(const d of [-1,1])for(let i=0;i<5;i++){
     const x=s*(6.67-.06*i),zz=z+d*(3.67+i*1.85)
     k.post(x,.62,zz,.145,1.05,ink)
     k.post(x,1.01,zz,.157,.11,0xffd075,1.05)
   }
 }
 k.block(0,13.85,z,14.38,5.92,1.9,sand,'bridge')
 k.box(0,10.89,z,14.54,.42,2.61,basalt)
 k.box(0,16.66,z,14.54,.46,2.58,blackwood)
 for(const face of [-1,1]){
   for(const s of [-1,1])k.box(6.95*s,13.83,z+face*1.01,.24,5.57,.36,blackwood)
   k.sign(face>0?'西南交通大学':'峨眉校区',0,13.79,z+face*.993,13.82,5.38,{...title,angle:face>0?0:pi})
   k.box(0,16.66,z+face*1.25,13.51,.24,.77,blackwood)
   for(let i=-3;i<=3;i++)k.box(i*2.03,16.51,z+face*1.45,.74,.055,.19,0xffde98,0,1.04)
   for(const y of [11.18,16.39])k.box(0,y,z+face*1.06,14.05,.17,.13,bronze)
   for(let j=-9;j<=9;j++){
     k.box(j*.74,10.71,z+face*1.22,.39,.27,.18,0xbb9257)
     if(!(j%2))bracket(k,j*.74,16.27,z+face*1.12)
   }
 }
 k.box(0,17.83,z,15.35,2.17,2.74,0xc4b9a4)
 k.box(0,18.38,z,16.41,.15,3.35,bronze)
 k.body(0,18.46,z,16.79,3.33,3.73,'bridge')
 roof(k,m,0,z,17.29,20.31,5.76,1.26)
 roof(k,m,0,z,19.07,17.83,4.88,1.25)
 k.body(0,20.11,z,14.71,.76,1.84,'bridge')
}

export function pavilion(k,m){
 const x=-64,z=-160
 const xy=(i,r,h)=>[x+r*sin((i+.5)*pi/3),h,z+r*cos((i+.5)*pi/3)]
 k.disc(x,.52,z,20.6,1.41,18.2,0x566443)
 k.disc(x,1.09,z,14.33,.72,13.52,0x9e917d)
 k.disc(x,1.58,z,11.81,.42,11.81,0xceb598)
 k.body(x,.61,z,13,1.38,12.45,'bridge')
 k.ao(x,z,16,14,1.82)
 k.pool(x,z,10,10,0xffb755,.72,1.845)
 for(let i=0;i<6;i++){
   const [xx,,zz]=xy(i,4.16,0)
   const A=(h,r=4.16)=>xy(i,r,h),B=(h,r=4.16)=>xy(i+1,r,h)
   k.post(xx,4.27,zz,.255,5.02,oxide)
   k.body(xx,4.27,zz,.49,5.03,.49)
   k.post(xx,2.07,zz,.41,.7,ash)
   k.post(xx,2.42,zz,.37,.17,bronze)
   k.post(xx,6.34,zz,.42,.43,0x73281a)
   for(const h of [5.65,6.37,6.7])m.beam(A(h),B(h),.3,.25,oxide)
   for(const h of [5.79,6.48])m.beam(A(h),B(h),.33,.056,gilt)
   for(let j=1;j<=11;j++){
     const [x1,y1,z1]=mix(A(6.04),B(6.04),j/12)
     k.box(x1,y1,z1,.087,.63,.087,0x952c15)
   }
   if(i!==2&&i!==3){
     m.beam(A(2.97),B(2.97),.24,.21,oxide)
     m.beam(A(2.18,3.85),B(2.18,3.85),.73,.19,0x933a1e)
     for(let j=1;j<=9;j++){
       const [x1,y1,z1]=mix(A(2.61),B(2.61),j/10)
       k.box(x1,y1,z1,.105,.78,.105,0x852c1a)
     }
   }
   m.beam(A(6.7,5.5),A(6.7,2.8),.33,.25,blackwood)
   k.rod(A(5.53),A(6.77,5.4),.127,oxide)
   const [tx,,tz]=A(0,4.97)
   k.post(tx,5.97,tz,.23,.54,0xff9347,1.41)
   for(const h of [5.66,6.28])k.post(tx,h,tz,.22,.1,0x5e3828)
   k.post(tx,6.43,tz,.047,.32,bronze)
   k.post(tx,5.47,tz,.04,.27,0xe69d3b)
   k.glows.push(tx,5.97,tz)
 }
 k.disc(x,6.89,z,8.71,.36,8.71,oxide)
 roof(k,m,x,z,7.32,12.82,12.82,3.52,true)
 k.body(x,7,z,10.8,1.17,10.8)
 k.body(x,8.29,z,6.31,1.73,6.31)
 k.body(x,9.61,z,3.03,1.42,3.03)
 for(const [h,r,v] of [[10.85,.59,.34],[11.11,.41,.36],[11.49,.27,.45],[11.88,.12,.62]])k.post(x,h,z,r,v,gilt)
 k.stamp('pine','solid',x,12.34,z,.32,.75,.32,bronze)
}
