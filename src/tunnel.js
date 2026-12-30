import * as T from 'three'

// A double-deck acoustic gallery on the east viaduct. The roof is the dividing
// wall between the high and low gate choices. All coordinates are in metres.
export function createTunnel(scene,box){
 const positions=[],indices=[],tints=[],types=[]
 const mid=-580,half=88,width=9.92
 const v=(x,y,z)=>[240+x,y,z]
 const color=new T.Color()
 function face(a,b,c,d,col,kind=0,strength=1){
   const offset=positions.length/3
   color.setHex(col).multiplyScalar(strength)
   for(const p of [a,b,c,d]){
     positions.push(...p);tints.push(color.r,color.g,color.b);types.push(kind)
   }
   indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3)
 }
 // Any beam in the cross section swept in Z, indexed into one GPU buffer.
 function rib(x0,y0,x1,y1,z,w,depth,col,type=0){
   const a=Math.atan2(y1-y0,x1-x0),dx=-Math.sin(a)*w*.5,dy=Math.cos(a)*w*.5
   const cross=dz=>[v(x0-dx,y0-dy,z+dz),v(x1-dx,y1-dy,z+dz),v(x1+dx,y1+dy,z+dz),v(x0+dx,y0+dy,z+dz)]
   const lo=cross(-depth*.5),hi=cross(depth*.5)
   face(...lo,col,type);face(...hi,col,type)
   for(let k=0;k<4;k++){
     const j=(k+1)%4
     face(lo[k],lo[j],hi[j],hi[k],col,type,type?1:[.62,.45,1.1,.35][k])
   }
 }
 const beam=(x,y,z,w,h,d,col,style)=>rib(x-w*.5,y,x+w*.5,y,z,h,d,col,style)
 const steel=0x3f506b,slate=0x182036,dark=0x10142b,azure=0x22dfed,fuchsia=0xff50aa,pearl=0xb3ebff
 const front=mid-half,back=mid+half
 beam(0,32.59,mid,21.6,.83,half*2,slate)
 box(240,32.47,mid,21.6,1.19,half*2,'bridge')
 for(const s of [-1,1]){
   const side=s*width
   box(240+side,23.82,mid,.89,16.4,half*2,'bridge')
   beam(side,23.96,mid,.42,16.4,half*2,0x112143,4)
   beam(side,17.7,mid,.65,2.4,half*2,slate)
   beam(s*9.54,18.8,mid,.11,.15,half*2,0x80f6ff,1)
   beam(s*9.54,17.14,mid,.12,.07,half*2,azure,1)
   beam(s*9.44,15.98,mid,.16,.13,half*2,pearl,1)
   beam(s*10.34,27.22,mid,.65,.84,half*2,slate)
   beam(s*10.69,27.4,mid,.11,.27,half*2,fuchsia,2)
   beam(s*10.45,20.32,mid,.99,.65,half*2,steel)
   beam(s*10.98,20.32,mid,.08,.09,half*2,azure,2)
   beam(s*8.4,33.17,mid,1.6,.31,half*2,steel)
   beam(s*8.4,33.37,mid,.32,.13,half*2,azure,2)
   beam(s*4.9,32,mid,.38,.18,half*2,pearl,1)
   beam(s*2.3,32.06,mid,.29,.14,half*2,0x21304c)
   beam(s*1.87,32.05,mid,.055,.2,half*2,0xff78cc,1)
 }
 // Dividers, folded roof girders, light guides and the protective rail.
 for(let k=0;k<=22;k++){
   const z=front+k*8
   const end=k===0||k===22,major=k%4===0||end
   const hue=major?fuchsia:azure
   const cross=(off,thick,depth,ink,type)=>{
     const top=31.82+off,edge=9.59+off
     rib(-7.18,top,7.18,top,z,thick,depth,ink,type)
     for(const s of [-1,1]){
       rib(s*edge,15.64,s*edge,29.4,z,thick,depth,ink,type)
       rib(s*edge,29.4,s*7.17,top,z,thick,depth,ink,type)
     }
   }
   cross(.13,.52,major?1.47:.92,steel,0)
   cross(-.13,.16,major?.77:.43,hue,2)
   beam(0,33.08,z,15.2,.16,.41,steel)
   for(const s of [-1,1]){
     beam(s*10.52,24.42,z,.63,17.2,major?2:1,slate)
     beam(s*10.85,24.55,z,.23,16.55,.34,hue,2)
     beam(s*10.36,32.68,z,1.42,1.51,major?2.21:1.42,steel)
     beam(s*8.44,33.5,z,1.88,.3,1.65,slate)
     beam(s*8.44,33.71,z,1.42,.12,.54,hue,2)
     if(k===22)continue
     for(let j=0;j<7;j++){
       const Z=z+1.32+j*.91
       beam(s*9.58,20.83,Z,.16,3.22,.24,hue,3)
       beam(s*9.57,28.53,Z,.19,1.31,.27,0xff77b7,3)
     }
     beam(s*4.35,32.06,z+4,1.42,.1,4.85,dark)
     beam(s*4.35,31.96,z+4,.56,.13,4.69,k%3===0?pearl:0x47587a,k%3===0?1:0)
     for(let i=0;i<3;i++){
       const zz=z+2.05+i*1.75
       const x=9.635*s
       for(const a of [-1,1])face(v(x,24.98,zz+.59),v(x,24.98+a*1.39,zz-.41),v(x,24.98+a*1.39,zz-.78),v(x,24.98,zz+.18),k%4===0?fuchsia:pearl,2)
     }
     // Stencilled arrows remain visible on the roof for the upper fork.
     for(let j=0;j<2;j++){
       const Z=z+4-j*1.26
       face(v(0,33.024,Z+1.7),v(2.8*s,33.024,Z),v(2.8*s,33.024,Z-.62),v(0,33.024,Z+1.08),hue,2)
     }
   }
 }
 const g=new T.BufferGeometry()
 g.setIndex(indices)
 const attr=(name,data,size)=>g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 attr('position',positions,3);attr('tint',tints,3);attr('kind',types,1)
 const uniforms={t:{value:0},mist:{value:scene.fog.color},fogD:{value:0},heat:{value:0}}
 const mesh=new T.Mesh(g,new T.ShaderMaterial({
   side:T.DoubleSide,uniforms,
   vertexShader:`attribute vec3 tint;attribute float kind;
    varying vec3 p,ink;varying float style;
    void main(){p=position;ink=tint;style=kind;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`
   varying vec3 p,ink;varying float style;
   uniform float t,fogD,heat;uniform vec3 mist;
   void main(){
     float z=p.z+668.;
     float d=length(cameraPosition-p);
     float a=sin(z*.132-t*3.14159);
     float pulse=pow(max(a,0.),5.);
     vec3 c=ink;
     vec3 neon=mix(vec3(.05,.37,.96),vec3(.89,.045,.36),.5+.5*sin(z*.046+t*.73));
     if(style<.5){
       float band=abs(fract(z*.125+.5)-.5)*8.;
       c+=neon*(.04+.38/(1.+band*band*2.3))*(.56+.44*pulse);
     }else if(style<1.5)c*=.62+.34*pulse;
     else if(style<2.5)c=mix(ink,neon,.32)*(.54+pulse*1.94+heat*.33);
     else if(style<3.5){
       float y=p.y<24.?p.y-19.22:29.18-p.y;
       float value=1.35+sin(z*1.41+t*2.4)*.55+sin(z*.48-t*4.)*.47+.47*a;
       if(p.y>24.)value*=.48;
       c=mix(ink,neon,.8)*(.032+1.03*step(y,value))*(.58+.42*step(.2,fract(y*4.)));
     }else{
       float strip=smoothstep(.04,.12,abs(fract(z+.5)-.5));
       c+=neon*(.05+.11*pulse)*(.54+.46*strip);
       c+=vec3(.12,.18,.35)*.45*pow(.5+.5*sin(p.y*1.6+z*.1),2.);
     }
     gl_FragColor=vec4(mix(c,mist,1.-exp(-d*d*fogD*fogD)),1.);
   }`
 }))
 mesh.name='声波隧道 · 双层赛道'
 scene.add(mesh)
 const spill=new T.Mesh(new T.PlaneGeometry(18.7,half*2).rotateX(-Math.PI/2),new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms,
   vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`
     uniform float t;
     varying vec2 st;
     void main(){
       float z=(1.-st.y)*22.,edge=abs(st.x-.5)*2.;
       float light=pow(edge,2.)*(.075+.125*pow(.5+.5*cos(z*6.283),4.));
       vec3 ink=mix(vec3(.05,.46,1.),vec3(1.,.09,.49),.5+.5*sin(z*.39+t*.73));
       gl_FragColor=vec4(ink,light);
     }`
 }))
 spill.position.set(240,15.51,mid)
 scene.add(spill)
 return {update(t,cam,boost){
   uniforms.t.value=t;uniforms.fogD.value=scene.fog.density;uniforms.heat.value=+boost
   const d=cam.position.distanceToSquared(spill.position)
   mesh.visible=d<900**2;spill.visible=d<226**2
 }}
}
