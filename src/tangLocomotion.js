import * as T from 'three'
import {lettering} from './campusCraft.js'
import {rng} from './campusKit.js'
const pi=Math.PI,sides=[-1,1],cream=0xf2dec5,rust=0x6e4634,iron=0x2e3233,steel=0x7b8080
export const steamAxles=[[-6.03,.731],[-3.941,.996],[-1.719,.996],[.514,.996],[2.735,.996],[4.943,.702],[6.217,.57]]

export function carriages(k){
 const random=rng(1958)
 for(let j=0;j<20;j++)k.stamp('plane','shadow',0,-.141,4.27-6.53*j,7.541,15.333,1,0x171213,[-pi*.5,0,0],.94)
 const panel=(x,y,z,w,h,d,c,angle=0)=>k.stamp('box','metal',x,y,z,w,h,d,c,angle)
 const lamp=(x,y,z,w,h,d,c,power)=>k.box(x,y,z,w,h,d,c,0,power)
 function truck(z){
   panel(0,.632,z,2.68,.617,3.845,iron)
   for(const s of sides){
     panel(s*1.425,.683,z,.247,.381,3.76,steel)
     for(const j of sides){
       for(const [pos,r,w,c] of [[1.173,.483,.351,iron],[1.361,.414,.071,steel],[1.395,.321,.032,0x47464a],[1.557,.132,.149,iron]]){
         k.stamp('wheel','metal',s*pos,.488,z+j*1.274,r*2,w,r*2,c,[0,0,pi*.5])
       }
       panel(s*1.56,.714,z+j*1.27,.178,.369,.343,0x515253)
     }
     for(let n=0;n<4;n++)panel(1.48*s,.428+n*.072,z,.28,.044,.76,iron)
   }
 }
 function under(z,d){
   panel(0,.998,z,3.494,.316,d,iron)
   for(const a of sides)truck(z+a*(.5*d-2.318))
   panel(0,.952,z+d*.5+.38,.671,.376,1.092,iron)
   for(const s of sides){
     panel(1.676*s,.913,z,.192,.247,d,rust)
     panel(s*.819,.722,z,1.21,.722,d*.416,0x292c2b)
   }
 }
 // Overlapping flanges and hand irons tie the bunker to the cab.
 under(-12.323,8.556)
 panel(0,2.249,-12.215,3.53,2.448,8.087,0x282c32)
 for(const s of sides){
   panel(1.69*s,3.569,-12.098,.12,.721,8.261,iron)
   for(let i=0;i<9;i++)panel(1.783*s,2.476,-15.973+i*.958,.093,2.078,.091,0x434244)
   for(const y of [1.431,3.398])panel(s*1.79,y,-12.241,.101,.094,8.191,0x86695a)
   panel(1.828*s,2.317,-12.293,.084,.618,2.17,0x912921)
   for(let n=0;n<5;n++)panel(1.874*s,2.34,-12.951+n*.31,.019,.245,.14,cream)
 }
 for(let i=0;i<117;i++){
   const dx=(random()-.5)*2.821,dz=(random()-.5)*7.805
   k.stamp('leaf','solid',dx,3.599+.32*(1-dx*dx*.46)+.341*random(),-12.186+dz,.618+random()*.41,.58,.967,random()<.6?0x292c32:0x14161d,[random(),random(),random()])
 }
 for(let i=0;i<5;i++){
   const z=-27.887-22*i,green=i%2?0x304638:0x374b3f
   under(z,21.307)
   panel(0,2.551,z,3.694,2.881,21.338,green)
   // A shallow barrel roof, with rain gutters and vents on the ridge.
   for(let j=-3;j<=3;j++){
      const a=j*.171
      panel(3.373*Math.sin(a),1.04+3.372*Math.cos(a),z,.629,.173,21.449,0x787469,[0,0,-a])
   }
   for(let j=-3;j<=3;j++){
      panel(0,4.539,z+2.83*j,.813,.173,.974,steel)
      panel(0,4.673,z+2.83*j,.92,.13,1.032,0xada28c)
   }
   for(const s of sides){
     for(const h of [1.943,2.165,3.83])panel(s*1.859,h,z,.064,h<2?.068:.099,21.277,0xc79c58)
     panel(s*1.921,3.991,z,.109,.09,21.354,0x423837)
     for(const a of sides){
       const Z=z+a*9.818
       panel(1.861*s,2.357,Z,.053,2.331,1.14,0x263933)
       lamp(1.902*s,2.99,Z,.042,.839,.671,0xffdda5,.653)
       for(let j=0;j<3;j++)panel(1.893*s,.582+j*.207,Z,.309,.071,1.179,iron)
       panel(1.962*s,1.886,Z-a*.558,.061,1.161,.066,steel)
     }
     for(let j=-5;j<=5;j++){
       const Z=z+1.633*j,c=0xffd596
       panel(s*1.858,2.952,Z,.111,1.316,1.361,0x252a2b)
       const l=1.066*random()+.248
       lamp(s*1.919,2.954,Z,.041,1.136,1.19,c,l)
       panel(s*1.948,3.219,Z,.053,.063,1.223,steel)
       panel(s*1.955,2.364,Z,.071,.083,1.317,cream)
       if(random()<.581){
         const dx=(random()-.5)*.649
         panel(s*1.957,2.551,Z+dx,.034,.28,.381,0x423b3b)
         k.stamp('leaf','solid',s*1.97,2.774,Z+dx,.098,.328,.291,0x3e3537)
       }
       if(random()<.31)panel(s*1.936,3.268,Z,.064,.561,1.134,0xb49a78)
     }
     if(i===4)lamp(s*1.421,1.827,z-10.712,.243,.22,.11,0xff3214,2.926)
   }
   if(i)panel(0,2.496,z+11,2.411,2.973,1.135,0x312c2c)
 }
}

// For a journey towards +Z, rotation about +X cancels forward velocity
// at the rail. Both sets of rods are driven from the same travelled length,
// quartered left and right. Replay scrubbing does not integrate any motion.
export function runningGear(k,train){
 const badge=(text,x,y,z,w,h,angle=0)=>{
    const obj=lettering(k,text,x,y,z,w,h,{angle,ink:'#fff1c6',power:.981,tracking:.74})
    train.add(obj)
 }
 badge('唐院号',0,3.79,7.161,1.689,.459)
 for(const s of sides)badge('1 9 5 8',2.102*s,2.729,-5.183,1.905,.533,pi*.5*s)
 const gears=new T.InstancedMesh(k.geos.box,k.materials.metal,128)
 const pins=new T.InstancedMesh(k.geos.pole,k.materials.metal,14)
 const temp=new T.Object3D(),color=new T.Color()
 for(const m of [gears,pins]){
    m.frustumCulled=false;m.userData.noBake=true
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    train.add(m)
 }
 const add=(m,x,y,z,sx,sy,sz,angle,c)=>{
   temp.position.set(x,y,z)
   temp.rotation.set(angle,0,m===pins?pi/2:0)
   temp.scale.set(sx,sy,sz)
   temp.updateMatrix()
   m.setMatrixAt(m.count,temp.matrix)
   if(initial)m.setColorAt(m.count,color.set(c))
   m.count++
 }
 let initial=true
 function spin(distance,near){
   gears.visible=pins.visible=near
   if(!near)return
   gears.count=pins.count=0
   for(const s of sides){
     for(const [z,r] of steamAxles){
       const angle=distance/r+(s<0?pi/2:0)
       for(let j=0;j<7;j++)add(gears,s*1.529,r,z,.079,.082,1.43*r,angle+j*pi/7,0xb33226)
     }
     const phase=distance/.996+(s<0?pi/2:0)
     const Y=.996+.412*Math.cos(phase),Z=.412*Math.sin(phase)
     add(gears,1.766*s,Y,Z-.592,.12,.171,7.032,0,0xb1a391)
     for(let i=1;i<=4;i++)add(pins,1.748*s,Y,Z+steamAxles[i][0],.342,.344,.342,0,0x89694b)
     // The piston pin slides along a horizontal guide. Solve the fixed
     // length connecting rod from its vertical offset at the driving pin.
     const z=.514+Z,h=1.507,L=3.624,dz=Math.sqrt(L*L-(h-Y)**2)
     add(gears,1.913*s,(h+Y)*.5,z+.5*dz,.112,.182,L,Math.atan2(Y-h,dz),0xc2bbb0)
     add(gears,1.797*s,h,z+dz,.286,.294,.329,0,steel)
     add(gears,1.77*s,h,(z+dz+5.154)*.5,.119,.122,5.154-z-dz,0,0xb0a9a2)
     add(pins,1.929*s,Y,z,.344,.243,.344,0,iron)
     add(pins,1.939*s,h,z+dz,.167,.184,.167,0,rust)
   }
   gears.instanceMatrix.needsUpdate=pins.instanceMatrix.needsUpdate=true
   initial=false
 }
 spin(0,true)
 return spin
}
export function chimney(k,train){
 const uniforms={grain:k.rig.u.grain,dawn:k.rig.u.dawn,dusk:k.rig.u.dusk,wet:k.rig.u.wet,phase:{value:0},mist:k.rig.u.mist,air:k.rig.u.air}
 const material=new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`
    uniform float phase;
    varying vec2 st;
    varying float age,seed,range;
    void main(){
      seed=float(gl_InstanceID);
      age=fract((seed+phase*11.73)/37.);
      float w=age;
      float rise=16.5*w-4.91*w*w;
      vec3 v=vec3((1.61+1.79*sin(seed*5.72))*w,
      6.57+rise+w*2.17*cos(seed*1.47),5.51-36.*w+3.21*w*sin(seed*2.55));
      float size=1.65+15.8*pow(age,.795);
      float z=(modelMatrix*vec4(v,1.)).z;
      size*=smoothstep(-584.,-575.,z)*(1.-smoothstep(310.,324.,z));
      vec4 center=modelViewMatrix*vec4(v,1.);
      range=length(center.xyz);
      gl_Position=projectionMatrix*(center+vec4(position.xy*size,0.,0.));
      st=uv;
    }`,fragmentShader:`
    varying vec2 st;
    varying float age,seed,range;
    uniform sampler2D grain;
    uniform vec3 mist;
    uniform float air,dusk,dawn,wet;
    void main(){
       vec2 p=st-.5;
       float n=texture2D(grain,p*.164+vec2(seed*.067+age*.19,seed*.662)).g;
       float f=texture2D(grain,p*.527+vec2(seed*.799,age*.11)).b;
       float m=length(p)+.243*(n-.5)+.14*(f-.5);
       float fade=(1.-smoothstep(.28,.497,m))*(1.-smoothstep(.364,1.,age));
       vec3 soot=vec3(.067,.069,.08)*(.261+.73*dusk+.62*dawn);
       vec3 steam=(vec3(.329,.397,.526)+vec3(.714,.591,.389)*dusk)*(.78-.24*wet);
       vec3 col=mix(soot,steam,(.34+.66*smoothstep(.02,.364,age))*(.59+.68*n));
       float a=.514*fade*(.3+.85*f)*exp(-range*range*air*air);
       gl_FragColor=vec4(col,a);
    }`
 })
 const plume=new T.InstancedMesh(k.geos.plane,material,37)
 plume.frustumCulled=false;plume.userData.noBake=true
 train.add(plume)
 return t=>uniforms.phase.value=t
}
