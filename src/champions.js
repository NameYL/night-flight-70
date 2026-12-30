import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const championRows=[
  ['opera',4,'锦江变脸','MASK SHIFT','长翎一点，超频时青、赤、碧三张脸谱轮番亮相。',0xea1837,0x15204b,0xff486a,0xfbb44d],
  ['loong',4,'灯龙闹春','LANTERN DANCE','一双红灯随风摇，龙须绕着祥云起舞。',0xff7c18,0x961639,0xffb432,0x23c7ae],
  ['stratus',4,'云端翼城','CLOUD ARC','把双塔夜景折进机翼，超频时展开玻璃天际线。',0xcedeef,0x233a89,0x66f5ff,0x4788fc],
  ['otter',4,'浪尖水獭','RIVER RIDER','抱紧冲浪板，跟着小水獭冲出锦江的浪花。',0x16d5cd,0x144e79,0x59edff,0xff7743]
]

// Dimensions in mm, relative to the top of the battery. Rigid details share a
// mesh per finish and joint. No textures, materials or timers outlive the kit.
const {PI,sin,cos,pow}=Math, TAU=PI*2, V=THREE.Vector3
const sides=[-1,1],ink=0x141226,navy=0x182653,ivory=0xfff5d8,white=0xffffff
const red=0xd41131,orange=0xff7428,gold=0xf2a439,amber=0xffde81,jade=0x1cc9ad
const cyan=0x46efff,blue=0x2064d8,silver=0xc2d6ea,slate=0x354367
const flat=[0,0,0],up=[PI/2,0,0]
const v=p=>new V(...p)
const shine=(c,power)=>new THREE.Color(c).multiplyScalar(power)
const blink=t=>1-.96*pow(Math.max(0,cos(t*1.96+.62)),160)

function workshop(root){
  const batches=new Map()
  const mats={
    matte:new THREE.MeshPhongMaterial({vertexColors:true,shininess:18,specular:0x211c1a}),
    gloss:new THREE.MeshPhongMaterial({vertexColors:true,shininess:48,specular:0x706963}),
    metal:new THREE.MeshPhongMaterial({vertexColors:true,shininess:84,specular:0xe7f1fa}),
    lit:new THREE.MeshBasicMaterial({vertexColors:true}),
    pulse:new THREE.MeshBasicMaterial({vertexColors:true})
  }
  function group(parent=root,x=0,y=0,z=0){
    const part=new THREE.Group()
    parent.add(part)
    part.position.set(x,y,z)
    return part
  }
  function piece(p,c,geo,at=flat,rot=flat,finish='matte'){
    let batch=batches.get(p)
    if(!batch){batch={};batches.set(p,batch)}
    geo.deleteAttribute('uv')
    if(geo.index)geo=geo.toNonIndexed()
    geo.clearGroups()
    if(rot!==flat)geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot,'YXZ')))
    geo.translate(...at)
    const rgb=new THREE.Color(c),colors=new Float32Array(geo.attributes.position.count*3)
    for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i)
    geo.setAttribute('color',new THREE.BufferAttribute(colors,3))
    ;(batch[finish]??=[]).push(geo)
  }
  function ball(p,c,at,r,rot=flat,m='matte',n=12){
    const abc=typeof r==='number'?[r,r,r]:r
    piece(p,c,new THREE.SphereGeometry(1,n,Math.ceil(n*.67)).scale(...abc),at,rot,m)
  }
  function box(p,c,at,abc,r=0,rot=flat,m='matte'){
    piece(p,c,r?new RoundedBoxGeometry(...abc,r>15?2:1,r):new THREE.BoxGeometry(...abc),at,rot,m)
  }
  function ring(p,c,at,r,t,rot=up,m='matte',stretch=1,arc=TAU,start=0){
    const geo=new THREE.TorusGeometry(r,t,6,Math.max(8,Math.round(30*arc/TAU)),arc)
    geo.rotateZ(start).scale(1,stretch,1)
    piece(p,c,geo,at,rot,m)
  }
  function drum(p,c,at,upper,lower,height,stretch=1,m='matte',rot=flat){
    piece(p,c,new THREE.CylinderGeometry(upper,lower,height,20).scale(1,1,stretch),at,rot,m)
  }
  function curve(p,c,points,width,m='matte',steps=10){
    const path=new THREE.CatmullRomCurve3(points.map(v))
    const geo=new THREE.TubeGeometry(path,steps,1,7,false)
    // Smoothly taper along the curve. Endpoints can form a tip or a rounded bulb.
    const attr=geo.attributes.position,tmp=new V()
    for(let i=0;i<=steps;i++){
      const radius=typeof width==='number'?width:width(i/steps)
      const center=path.getPointAt(i/steps)
      for(let j=0;j<=7;j++){
        const k=i*8+j
        tmp.fromBufferAttribute(attr,k).sub(center).multiplyScalar(radius).add(center)
        attr.setXYZ(k,tmp.x,tmp.y,tmp.z)
      }
    }
    if(typeof width==='function')geo.computeVertexNormals()
    piece(p,c,geo,flat,flat,m)
  }
  function finish(){
    for(const [p,parts] of batches){
      for(const [kind,geos] of Object.entries(parts)){
        const mesh=new THREE.Mesh(mergeGeometries(geos,false),mats[kind])
        p.add(mesh)
      }
    }
    batches.clear()
  }
  function plate(p,c,pts,thickness,at=flat,rot=flat,m='matte'){
    const shape=new THREE.Shape(pts.map(a=>new THREE.Vector2(...a)))
    const geo=new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false,steps:1})
    piece(p,c,geo.translate(0,0,-thickness/2),at,rot,m)
  }
  return {group,ball,box,drum,curve,ring,plate,finish,pulse:mats.pulse}
}

// Three hand-drawn face paintings on one atlas. Planar UVs follow the carved
// convex mask. The actor turns away for an instant to swap to the next face.
function operaMask(head){
  const geo=new THREE.SphereGeometry(1,44,30)
  const {position,uv}=geo.attributes
  for(let i=0;i<position.count;i++){
    const y=position.getY(i),x=position.getX(i)*(.94+y*.17),z=position.getZ(i)
    const nose=17*Math.exp(-x*x*63-(y+.17)**2*15)
    position.setXYZ(i,136*x,139*y,z<0?83*z-nose:18*z)
    uv.setXY(i,.5+.492*x,.5+.492*y)
  }
  geo.computeVertexNormals()
  const mat=new THREE.MeshPhongMaterial({color:0xffffff,shininess:25,specular:0x322126})
  head.add(new THREE.Mesh(geo,mat))
  const colors=[0xf71933,0x107dff,0x00b97a]
  if(typeof document==='undefined')return i=>mat.color.setHex(colors[i])
  const canvas=document.createElement('canvas')
  canvas.width=1536;canvas.height=512
  const c=canvas.getContext('2d')
  const black='#150d25',cream='#fff6d7',gilt='#ffc950'
  function paint(path,fill,stroke,w){
    const path2d=new Path2D(path)
    if(fill){c.fillStyle=fill;c.fill(path2d)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(path2d)}
  }
  function dot(x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
  }
  for(let i=0;i<3;i++){
    c.save();c.translate(512*i,0)
    c.beginPath();c.rect(0,0,512,512);c.clip()
    const base='#'+colors[i].toString(16).padStart(6,'0')
    c.fillStyle=base;c.fillRect(0,0,512,512)
    c.lineCap='round';c.lineJoin='round'
    for(const d of sides){
      c.save();c.translate(256,0);c.scale(d,1)
      paint('M-4 0 L254 0 L250 224 Q180 176 183 84 Q122 75 74 146 Q9 127 -4 66Z',black,gilt,7)
      paint('M45 84 Q88 7 170 55 Q112 50 67 113Z',cream)
      paint('M-2 208 C65 177 92 66 169 115 C111 125 135 213 229 156 Q278 318 173 382 L195 279 Q111 324 50 264 L87 321 Q32 297 0 250Z',cream,black,7)
      paint('M18 216 C76 198 108 141 144 160 Q178 173 217 123 Q199 212 124 212 L89 222 Q124 184 153 184 Q125 166 77 217Z',black)
      paint('M33 231 C96 232 159 203 209 181 Q208 275 170 310 L178 260 Q74 315 33 231Z',black)
      paint('M60 240 Q131 247 177 219 Q123 286 60 240Z',gilt)
      dot(113,242,16,black);dot(108,240,5.6,cream)
      paint('M212 244 Q222 369 107 403 Q174 347 122 341 Q78 333 103 367 Q72 363 65 316 Q161 326 155 306 Q172 333 163 353 Q206 301 212 244Z',black,gilt,5)
      paint('M170 401 Q85 490 0 463 L0 493 L93 478Z',cream)
      paint('M7 317 Q20 295 47 313 Q54 337 29 338 Q38 324 7 317Z',black)
      paint('M17 371 Q81 386 119 362 Q100 401 44 407 L0 412 L0 383Z',black)
      paint('M0 424 Q45 431 84 408 Q37 453 0 452Z',black)
      if(i===1){
        paint('M207 301 L172 362 L191 360 L133 420 L163 355 L156 359 L182 309Z',gilt)
        paint('M76 394 Q101 409 170 359 L116 434 L16 467 L46 431Z',cream,black,5)
      }
      if(i===2){
        paint('M9 315 Q65 240 124 287 Q51 265 73 316 Q36 284 9 315Z',gilt,black,4)
        paint('M35 435 Q126 364 183 302 Q154 393 133 403 L143 377Z',cream,black,6)
        paint('M201 161 Q171 132 217 80 Q199 130 217 161Z',gilt)
      }
      if(i===1)paint('M18 186 L34 124 L138 79 L76 118 L105 115Z',gilt,black,5)
      if(i===2)paint('M26 186 Q48 99 127 112 Q77 115 70 161Z',black,gilt,5)
      for(let a=0;a<4;a++)dot(77+a*23,72-24*sin(a*.9),6,gilt)
      c.restore()
    }
    paint('M256 52 Q305 136 256 181 Q207 136 256 52Z',cream,black,8)
    paint('M256 80 L271 122 L256 158 L241 122Z',i===1?gilt:base)
    paint('M256 175 L269 204 L256 255 L243 204Z',black)
    paint('M191 381 Q256 357 321 381 Q256 440 191 381Z','#ac0b31',black,7)
    paint('M208 381 Q256 378 304 381 Q256 399 208 381Z',cream)
    dot(256,442,9,gilt);c.restore()
  }
  const tex=new THREE.CanvasTexture(canvas)
  tex.colorSpace=THREE.SRGBColorSpace;tex.repeat.x=1/3;mat.map=tex
  return i=>{tex.offset.x=i/3}
}

function opera(k,root){
  const {group,ball,ring,curve,plate,drum}=k
  const head=group(root,0,145,-31),feathers=[],tassels=[]
  const change=operaMask(head)
  drum(root,ink,[0,8,0],84,103,19,1.45)
  drum(root,gold,[0,21,0],78,90,10,1.4,'metal')
  ball(root,red,[0,32,0],[98,33,118])
  ball(head,navy,[0,8,15],[136,142,89],flat,'gloss',24)
  ring(head,gold,[0,0,0],131,7,flat,'metal',1.09)
  ring(head,red,[0,3,5],137,6,flat,'gloss',1.07)
  // Back of the crown is a pomegranate brooch surrounded by gilt rays.
  ring(head,gold,[0,12,72],112,4,flat,'metal')
  ring(head,0x088d7b,[0,12,68],117,4,flat,'gloss')
  ring(head,gold,[0,17,97],49,7,flat,'metal')
  ball(head,red,[0,17,103],[43,43,21],flat,'gloss',18)
  plate(head,amber,[[0,37],[9,10],[27,0],[9,-8],[0,-37],[-9,-8],[-27,0],[-9,10]],4,[0,17,125],flat,'lit')
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    ball(head,amber,[102*sin(a),12+102*cos(a),80],6,flat,'lit',7)
    ball(head,i%2?gold:0x0aa68f,[77*sin(a),17+77*cos(a),86],[8,25,8],[0,0,-a],'metal',8)
  }
  // Layered enamel crown, pearls, silk pendants and banded pheasant plumes.
  for(const d of sides){
    const side=(pts)=>pts.map(([x,y,z])=>[d*x,y,z])
    curve(head,gold,side([[0,93,-72],[72,106,-53],[144,73,4],[121,-9,26]]),10,'metal')
    for(let j=0;j<4;j++){
      const a=.45+j*.38
      ball(head,j%2?red:navy,[d*(42+j*33),132-j*j*6,-18+j*9],[28,49-j*3,24],[0,0,-d*a],'gloss')
      ball(head,j%2?amber:jade,[d*(47+j*33),144-j*j*6,-39+j*9],12,flat,'lit',9)
    }
    for(let j=0;j<5;j++){
      const a=.35+j*.22
      ball(head,ivory,[d*118*sin(a),112*cos(a)-4,-63+22*j/5],9,flat,'gloss',8)
    }
    const f=group(head,d*88,132,12)
    const plume=t=>[d*(135*t-22*t*t),163*sin(t*2.46)-54*t,266*t*t]
    curve(f,ink,Array.from({length:13},(_,i)=>plume(i/12)),t=>6-3*t,'matte',18)
    for(let j=1;j<=19;j++){
      const t=j/20,r=8+9*sin(t*PI)
      const tangent=v(plume(t+.02)).sub(v(plume(t-.02))).normalize()
      const euler=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),tangent),'YXZ')
      const rot=[euler.x,euler.y,euler.z]
      ball(f,j%2?ink:j%4===0?gold:ivory,plume(t),[r,8+9*t,r*.55],rot,j%4===0?'metal':'matte',8)
    }
    ball(f,red,plume(1),[15,9,27],[.5,0,0],'gloss')
    feathers.push({f,d})
    const tassel=group(head,d*144,38,15)
    ball(tassel,gold,[0,0,0],[18,19,18],flat,'metal')
    curve(tassel,amber,[[0,0,0],[0,-23,0],[0,-49,0]],3,'metal',4)
    ball(tassel,jade,[0,-24,0],9,flat,'gloss',8)
    drum(tassel,red,[0,-84,0],10,19,86)
    drum(tassel,gold,[0,-49,0],12,12,13,1,'metal')
    for(const a of [-1,0,1])curve(tassel,orange,[[a*5,-55,-9],[a*8,-108,-14],[a*10,-134,-16]],2,'lit',4)
    tassels.push({tassel,d})
  }
  ball(head,gold,[0,92,-72],13,flat,'metal')
  ball(head,jade,[0,93,-80],9,flat,'lit',9)
  ball(head,red,[0,140,-53],34,flat,'gloss',16)
  ring(head,gold,[0,140,-70],31,5,flat,'metal')
  ball(head,shine(amber,1.6),[0,140,-84],15,flat,'pulse')
  let current=0,time=1
  change(current)
  return (t,dt,f,b,edge)=>{
    if(edge&&time>=.5)time=0
    const last=time
    time=Math.min(1,time+dt*3)
    if(last<.5&&time>=.5)change(current=(current+1)%3)
    const turn=sin(PI*time)**2
    head.rotation.set(-.035+.025*sin(t*2)+.25*turn,.13+.17*sin(t*1.3)+1.8*turn,.045*sin(2.1*t))
    for(const {f:plume,d} of feathers){
      plume.rotation.x=.06*sin(t*4+d*.7)-.14*b+.12*turn
      plume.rotation.z=d*(.1*sin(t*3.8)-.14*b)
    }
    for(const {tassel,d} of tassels){
      tassel.rotation.x=-.18-.58*f-.3*b+.1*sin(t*4)
      tassel.rotation.z=d*(.115+.07*sin(t*4))
    }
  }
}

function loong(k,root){
  const {group,ball,ring,drum,curve}=k
  const head=group(root,0,163,-27),lamps=[],eyes=[],whiskers=[]
  const ruby=0xb71028,coral=0xf03526,plum=0x60173a,sea=0x087275
  drum(root,plum,[0,5,29],90,101,13,1.44)
  ring(root,gold,[0,10,29],96,4,up,'metal',1.43)
  // A scaled neck rises from the clouds to support the dragon puppet.
  for(let i=0;i<4;i++){
    const y=18+i*31,z=55+25*cos(i)
    ball(root,i%2?ruby:coral,[0,y,z],[84,41,74])
    ring(root,gold,[0,y-6,z],80,5,up,'metal',.91)
  }
  ball(head,coral,[0,9,0],[118,98,112],flat,'gloss',22)
  ball(head,plum,[0,-31,-86],[92,48,74])
  ball(head,gold,[0,-65,-99],[79,26,66],flat,'metal')
  ball(head,0xff6486,[0,-47,-116],[57,14,55],flat,'gloss')
  ball(head,orange,[0,2,-115],[88,43,64],flat,'gloss',16)
  curve(head,gold,[[0,93,-36],[0,73,-87],[0,35,-112],[0,27,-143]],t=>18-13*t,'metal')
  ball(head,jade,[0,75,-96],[14,20,10],flat,'gloss')
  ball(head,gold,[0,-10,-179],7,flat,'metal',10)
  ball(head,amber,[0,71,-103],7,flat,'lit',10)
  for(const d of sides){
    const side=pts=>pts.map(([x,y,z])=>[d*x,y,z])
    const curl=(p,c,pts,r,m,n)=>curve(p,c,side(pts),r,m,n)
    // Forked antlers, swept ears and bicolour flame mane.
    curl(head,gold,[[61,68,18],[69,108,22],[103,144,46],[109,193,63]],t=>22-20*t,'metal')
    curl(head,gold,[[81,122,30],[77,145,32],[66,162,47]],t=>12-11*t,'metal')
    curl(head,amber,[[96,134,43],[133,146,56],[136,166,75]],t=>11-10*t,'metal')
    curl(head,ruby,[[78,46,12],[126,75,46],[144,88,102]],t=>32*(1-t*t),'matte')
    curl(head,orange,[[88,56,2],[121,79,41],[140,88,82]],t=>16*(1-t*t))
    for(let i=0;i<5;i++){
      const y=65-34*i
      curl(head,i%2?sea:jade,[[73,y,15],[104,y-1,65],[131-i*7,y+18-i*10,101],[139-i*10,y+37-i*14,148]],t=>29*(1-t*t)+1,'gloss')
      curl(head,i%2?gold:amber,[[111,y-7,40],[135-i*5,y+6-i*8,82],[138-i*9,y+28-i*13,128]],t=>7-6*t,'metal',6)
    }
    ball(head,gold,[d*55,39,-83],[49,49,37],flat,'metal')
    ball(head,ivory,[d*55,39,-91],[44,43,36],flat,'gloss',16)
    const eye=group(head,48*d,37,-123)
    ball(eye,ink,[0,0,0],[22,26,11],flat,'gloss')
    ball(eye,white,[-7,11,-10],7,flat,'lit',8)
    eyes.push(eye)
    curl(head,plum,[[16,55,-111],[49,74,-113],[92,77,-81],[114,89,-50]],t=>18-14*t*t)
    ball(head,plum,[d*18,58,-111],17,flat,'gloss',9)
    ball(head,gold,[d*15,63,-119],11,flat,'metal',9)
    curl(head,gold,[[15,63,-119],[50,83,-111],[88,87,-82],[114,113,-60]],t=>12-11*t*t,'metal')
    ball(head,ruby,[d*34,17,-156],[30,27,21],flat,'gloss')
    ball(head,plum,[d*34,19,-174],[14,10,6],[0,0,d*.35])
    curl(head,ivory,[[60,-12,-151],[60,-30,-149],[59,-47,-151]],t=>11-10*t)
    curl(head,gold,[[5,-10,-179],[47,-13,-177],[88,-9,-147]],6,'metal')
    curl(head,amber,[[15,-76,-125],[42,-100,-112],[58,-126,-75]],t=>16-15*t)
    const w=group(head,77*d,-8,-146)
    curl(w,gold,[[0,0,0],[42,0,14],[83,26,41],[107,14,68],[102,-8,68],[90,-6,65]],t=>7-6*t,'metal',16)
    whiskers.push({w,d})
    // Two diagonal lanterns hang from curved brass poles, outside the props.
    const z=-d*124
    curl(root,gold,[[62,17,27],[126,58,z*.43],[175,157,z*.87],[218,176,z],[230,167,z]],6,'metal')
    ball(root,ruby,[d*230,167,z],12,flat,'gloss',9)
    ball(root,gold,[d*230,161,z],9,flat,'metal',9)
    ball(root,amber,[d*173,149,z*.84],10,flat,'lit',8)
    const l=group(root,230*d,168,z)
    ball(l,coral,[0,-60,0],[54,43,54],flat,'gloss',16)
    for(let i=0;i<10;i++){
      const a=i*TAU/10,x=cos(a),q=sin(a)
      const rib=[[20,-19],[47,-36],[54,-60],[47,-84],[20,-101]].map(([r,y])=>[r*x,y,r*q])
      curve(l,i%2?amber:orange,rib,2.5,'pulse',8)
    }
    for(const y of [-16,-104]){
      drum(l,gold,[0,y,0],23,23,11,1,'metal')
      ring(l,amber,[0,y,0],24,2,up,'pulse')
    }
    ring(l,shine(orange,1.45),[0,-60,0],54,3,up,'pulse')
    ball(l,jade,[0,-119,0],10,flat,'gloss',8)
    drum(l,ruby,[0,-147,0],6,11,42)
    lamps.push({l,d})
    curl(root,sea,[[0,18,-70],[62,35,-72],[72,56,-79],[42,55,-83],[50,45,-85]],15,'gloss',12)
    curl(root,jade,[[0,15,-84],[57,12,-86],[89,25,-76],[124,36,-36],[141,49,-32],[139,62,-35],[128,58,-41]],t=>10-5*t,'gloss',14)
    curl(root,amber,[[0,10,-96],[66,14,-95],[101,29,-75],[137,39,-36]],t=>5-4*t,'lit',8)
    curl(root,sea,[[0,23,98],[64,36,127],[95,67,130],[54,76,139],[53,54,141],[69,58,142]],15,'gloss',14)
    curl(root,jade,[[5,14,103],[75,13,117],[104,36,109],[146,34,89],[172,53,38]],t=>16-15*t*t,'gloss')
    curl(root,amber,[[5,13,121],[85,17,133],[110,33,120],[150,33,94]],t=>5-4*t,'lit',8)
  }
  for(let i=0;i<3;i++){
    const y=56-i*35
    curve(head,gold,[[-67,y,69],[0,y-13,114],[67,y,69]],6,'metal',10)
    ball(head,ruby,[0,y-8,112],[16,15,16],flat,'gloss',9)
    ball(head,i===1?jade:amber,[0,y-8,125],9,flat,'pulse',8)
  }
  return (t,dt,f,b)=>{
    head.rotation.set(.075*sin(t*2.8)-.15*b,.1+.24*sin(t*1.7),.07*cos(t*2))
    head.position.y=163+9*sin(t*2.8)+13*b
    for(const {l,d} of lamps){
      l.rotation.x=-.09-.32*f-.26*b+.16*cos(t*3.1+d)
      l.rotation.z=d*(.14+.11*sin(t*3.3+d)+.17*b)
    }
    for(const eye of eyes)eye.scale.y=blink(t)
    for(const {w,d} of whiskers)w.rotation.z=d*(.25*sin(t*4.8+d)-.38*b)
  }
}

function stratus(k,root){
  const {group,plate,box,curve,ring,drum,ball}=k
  const pearl=0xe3f3ff,glass=0x2866b2,deep=0x102766,ice=0x83e7ff
  const wings=[],jets=[],beacons=[]
  // Keel, a panoramic canopy, and a low bridge connecting the two spires.
  const keel=[[0,-237],[100,-105],[103,122],[58,224],[-58,224],[-103,122],[-100,-105]]
  plate(root,deep,keel.map(([x,z])=>[x*.96,z*.92]),14,[0,7,0],up,'metal')
  plate(root,ice,keel.map(([x,z])=>[x*.98,z*.94]),4,[0,14,0],up,'lit')
  plate(root,navy,keel,20,[0,25,0],up,'metal')
  plate(root,silver,keel.map(([x,z])=>[x*.94,z*.95]),15,[0,42,0],up,'metal')
  plate(root,glass,[[0,-204],[63,-104],[59,154],[-59,154],[-63,-104]],25,[0,58,0],up,'gloss')
  ball(root,deep,[0,68,-72],[58,45,107],[.21,0,0],'gloss',20)
  for(const d of sides){
    const side=pts=>pts.map(([x,y,z])=>[d*x,y,z])
    const rail=(parent,c,pts,r,m,n)=>curve(parent,c,side(pts),r,m,n)
    plate(root,pearl,[[0,-226],[44*d,-162],[68*d,-81],[19*d,-144]],9,[0,55,0],up,'metal')
    plate(root,blue,[[0,-219],[23*d,-174],[10*d,-161]],6,[0,61,0],up,'gloss')
    box(root,cyan,[d*38,27,-192],[5,6,77],0,[0,d*.64,0],'pulse')
    rail(root,pearl,[[0,55,-210],[63,76,-118],[78,74,38],[61,64,180]],10,'metal')
    rail(root,ice,[[0,59,-183],[24,93,-132],[33,103,-42],[21,101,-8]],3,'lit')
    for(let i=0;i<4;i++)box(root,navy,[d*(40+i*11),55,-147+i*16],[13,4,6],0,[0,-d*.27,0])
    // Twisting glass tiers, an ascending window pattern and continuous edge ribs.
    const tower=group(root,66*d,55,34)
    const corners=(t,u,h)=>[d*(17*t+u*(34-14*t)),246*t,113*t*t+h*(66-31*t)]
    for(let i=0;i<11;i++){
      const t=(i+.5)/11,[x,y,z]=corners(t,0,0),w=68-28*t,h=132-62*t
      box(tower,i%2?deep:glass,[x,y,z],[w,24,h],0,flat,'gloss')
      box(tower,i%3?silver:ice,[x,y+9,z],[w+3,3.5,h+4],0,flat,i%3?'metal':'lit')
      for(let j=0;j<5;j++){
        const lit=(i*3+j*7)%9<6
        box(tower,lit?cyan:blue,[x+d*(w/2+1),y-2,z+h*(j-2)*.16],[3,7,h*.105],0,flat,lit?'pulse':'metal')
      }
      for(const q of sides){
        box(tower,q===d?blue:ice,[x,y-2,z+q*h/2],[w*.6,5,3],0,flat,q===d?'gloss':'lit')
      }
    }
    for(const u of sides)for(const h of sides){
      curve(tower,u===1?pearl:deep,Array.from({length:9},(_,i)=>corners(i/8,u,h)),5,'metal',12)
    }
    const crown=corners(1,0,0)
    box(tower,pearl,crown,[49,14,76],0,flat,'metal')
    box(tower,deep,[crown[0],252,crown[2]],[41,16,62],0,flat,'gloss')
    box(tower,cyan,[crown[0],261,crown[2]],[35,5,56],0,flat,'pulse')
    rail(tower,silver,[[23,243,137],[25,282,147],[24,312,152]],t=>6-5*t,'metal',5)
    ball(tower,amber,[24*d,311,152],4,flat,'pulse',8)
    const beacon=group(tower,0,40,0)
    box(beacon,shine(cyan,2),[0,0,0],[77,4,137],0,flat,'pulse')
    beacons.push({beacon,corners})
    // A hinged architectural wing opens into three individually edged blades.
    const wing=group(root,d*77,43,-21)
    drum(root,silver,[d*81,58,-82],21,21,51,1,'metal',up)
    drum(root,deep,[d*81,58,-110],16,16,8,1,'gloss',up)
    ring(root,cyan,[d*81,58,-115],10,2.7,flat,'pulse')
    const blade=(p,c,outline,y,h,m='metal')=>plate(p,c,outline.map(([x,z])=>[d*x,z]),h,[0,y,0],up,m)
    const outline=[[0,-95],[86,-42],[296,142],[305,188],[186,162],[88,107],[0,103]]
    // Satin leading edges keep the skyline legible under the hangar rim light.
    blade(wing,deep,outline,21,28,'gloss')
    blade(wing,glass,[[13,-62],[90,-22],[298,149],[184,123],[51,33]],6,4,'gloss')
    blade(wing,silver,[[52,-20],[102,2],[221,105],[162,79]],3,3)
    blade(wing,ice,[[130,20],[274,129],[193,81]],3,3,'lit')
    blade(wing,0x96b2d4,[[0,-96],[85,-46],[293,139],[273,140],[84,1],[7,-22]],38,9,'gloss')
    blade(wing,glass,[[17,-11],[82,4],[273,143],[302,182],[169,154],[0,68]],37,7,'gloss')
    blade(wing,ice,[[28,0],[65,10],[245,132],[212,119],[116,69]],42,3,'pulse')
    blade(wing,blue,[[0,83],[119,123],[272,181],[164,206],[53,163],[0,139]],15,19,'gloss')
    blade(wing,cyan,[[77,133],[265,183],[169,197]],26,4,'lit')
    for(let i=0;i<4;i++){
      const x=68+i*24,z=57+18*i
      blade(wing,silver,[[x-15,z-10],[x+2,z-3],[x+17,z+31],[x,z+24]],44,5)
    }
    rail(wing,0x57c3ee,[[0,25,-97],[88,25,-41],[297,25,143]],3.5,'pulse')
    const fin=group(wing,d*276,33,142)
    blade(fin,silver,[[-7,-9],[20,0],[99,90],[121,147],[41,84],[0,37]],2,11)
    blade(fin,cyan,[[4,3],[22,10],[99,101],[32,50]],9,3,'lit')
    blade(fin,deep,[[9,19],[30,51],[108,134],[29,86]],3,11)
    blade(fin,cyan,[[5,16],[100,123],[39,73]],-5,3,'lit')
    wings.push({wing,fin,d})
    for(const [z,r,h,c] of [[127,31,119,slate],[186,29,31,silver],[203,26,10,deep],[207,23,9,cyan]]){
      drum(root,c,[55*d,43,z],r,r,h,1,c===cyan?'pulse':'metal',up)
    }
    ring(root,pearl,[d*55,43,212],25,4,flat,'metal')
    const jet=group(root,d*55,43,211)
    curve(jet,shine(cyan,1.3),[[0,0,0],[0,0,51],[0,0,103]],t=>17*(1-t),'pulse',7)
    jets.push(jet)
  }
  ball(root,pearl,[0,55,-210],10,flat,'metal',10)
  plate(root,cyan,[[0,-230],[8,-217],[0,-201],[-8,-217]],6,[0,51,0],up,'lit')
  for(const y of [132,156]){
    box(root,pearl,[0,y,50],[114,15,51],0,flat,'metal')
    box(root,cyan,[0,y,50],[115,5,53],0,flat,'pulse')
  }
  let scan=0
  return (t,dt,f,b)=>{
    scan=(scan+dt*(.41+.37*b))%1
    for(const {wing,fin,d} of wings){
      wing.rotation.z=d*(1.05-.87*b-.23*f+.045*sin(t*2))
      fin.rotation.z=d*(.39+.54*b+.12*cos(t*2))
    }
    for(const {beacon,corners} of beacons){
      const p=scan
      beacon.position.set(...corners(p,0,0))
      beacon.scale.set(1-.4*p,1,1-.45*p)
    }
    for(const jet of jets)jet.scale.z=.05+.27*f+b*(.85+.12*cos(t*31))
  }
}

function otter(k,root){
  const {group,ball,ring,curve,plate,drum,box}=k
  const brown=0x975029,toffee=0xca793e,sand=0xffd497,rose=0xff8e76,coral=0xfc4c32
  const pup=group(root,0,14,-5),head=group(pup,0,207,-11),tail=group(pup,0,38,51)
  const drops=[],eyes=[]
  // A carved wave forms the support under the paws.
  drum(root,0x104577,[0,6,-8],101,96,14,1.48,'gloss')
  ring(root,cyan,[0,11,-8],98,4,up,'lit',1.48)
  ball(root,0x098ba8,[0,16,-14],[98,24,147],flat,'gloss',16)
  ball(pup,brown,[0,84,12],[101,116,92],flat,'matte',20)
  ball(pup,sand,[0,89,-44],[77,97,52],flat,'matte',18)
  curve(tail,brown,[[0,0,0],[17,12,80],[56,46,140],[54,88,164],[8,127,178]],t=>43*(1-t)+8,'matte',15)
  ball(tail,toffee,[9,120,176],[23,12,13],[0,0,-.61])
  // Life jacket with a rescue cross on the back.
  ball(pup,coral,[0,90,17],[107,58,101],flat,'gloss',18)
  ring(pup,ivory,[0,91,17],106,6,up,'matte',.96)
  ring(pup,navy,[0,72,17],101,8,up,'gloss',.96)
  ball(pup,navy,[0,87,119],[33,33,9],flat,'gloss')
  ring(pup,orange,[0,87,120],32,4,flat,'lit')
  box(pup,white,[0,87,130],[35,10,4],2,flat,'lit')
  box(pup,white,[0,87,130],[10,35,5],2,flat,'lit')
  ball(head,brown,[0,0,0],[136,110,113],flat,'matte',26)
  ball(head,toffee,[0,-18,-51],[128,83,72],flat,'matte',22)
  ring(head,navy,[0,37,2],127,11,up,'gloss',.85)
  box(head,coral,[0,37,113],[48,26,14],6,flat,'gloss')
  box(head,ivory,[0,37,121],[34,13,6],3,flat,'gloss')
  const goggles=group(head,0,78,-71)
  curve(goggles,navy,[[-56,0,0],[0,0,-20],[56,0,0]],11,'gloss',7)
  for(const d of sides){
    const side=pts=>pts.map(([x,y,z])=>[d*x,y,z])
    curve(pup,orange,side([[42,122,63],[65,130,81],[71,98,101],[43,43,82]]),11,'gloss',8)
    ball(head,brown,[d*114,48,0],[36,39,26])
    ball(head,0x70311f,[d*117,49,-15],[21,25,18])
    ball(head,rose,[d*95,-28,-98],[24,11,8],[0,-d*.55,d*.16])
    const eye=group(head,d*63,-4,-110)
    ball(eye,ink,[0,0,0],[15,19,11],[0,-d*.3,0],'gloss',16)
    ball(eye,white,[-5,6,-10],5,flat,'lit',8)
    eyes.push(eye)
    ball(head,sand,[d*27,-36,-113],[39,30,25],[0,0,-d*.2],'matte',16)
    curve(head,ink,side([[0,-38,-140],[9,-49,-137],[20,-49,-137],[28,-45,-138]]),2.6,'matte',7)
    for(let i=0;i<3;i++){
      const y=-33-i*8
      ball(head,brown,[d*(38+i*4),y,-137+i*3],2.4,flat,'matte',6)
      curve(head,ivory,side([[56,y,-126],[89,y+6-5*i,-124],[133-i*6,y+14-12*i,-121]]),t=>2.4-2*t,'matte',6)
    }
    const lens=group(goggles,50*d,0,0)
    lens.rotation.set(.53,-d*.31,d*.12,'YXZ')
    ball(lens,navy,[0,0,0],[54,42,24],flat,'gloss',16)
    ring(lens,coral,[0,0,-7],48,9,flat,'gloss',.78)
    ring(lens,ivory,[0,0,-14],44,4,flat,'gloss',.78)
    ball(lens,0x119dc6,[0,0,-14],[44,34,19],flat,'gloss',18)
    curve(lens,cyan,[[-31,6,-25],[-18,17,-28],[5,21,-29]],3,'lit',6)
    ball(lens,white,[18,18,-27],4,flat,'lit',7)
    ball(pup,brown,[d*69,14,-73],[41,28,48],[0,-d*.32,0])
    for(let i=-1;i<=1;i++)ball(pup,sand,[d*(75+i*16),17,-111+4*i],[7,7,10],flat,'matte',8)
  }
  ball(head,ink,[0,-27,-137],[19,14,12],flat,'gloss',14)
  ball(head,white,[-5,-24,-147],[5,2.4,2],flat,'lit',8)
  // Twin fins, rails and a miniature sunset inlay on the board.
  const board=group(pup,0,83,-112)
  board.rotation.set(-.1,.03,-.19)
  const outline=[[201,0],[179,26],[128,41],[50,50],[-72,48],[-159,31],[-190,18],[-171,0],[-190,-18],[-159,-31],[-72,-48],[50,-50],[128,-41],[179,-26]]
  const layer=(p,c,m,z,h=3)=>plate(board,c,p.map(([x,y])=>[x*m,y*m]),h,[0,0,z],flat,'gloss')
  layer(outline,navy,1,0,17)
  layer(outline,ivory,.985,-9)
  layer(outline,0x0cabb5,.91,-11)
  layer([[-161,0],[-178,-16],[-101,-34],[-55,42],[-89,42],[-119,10]],coral,1,-13)
  layer([[175,0],[136,-30],[115,-34],[160,13]],coral,1,-13)
  layer([[-104,-32],[-93,-34],[-42,42],[-55,42]],orange,1,-14)
  ball(board,orange,[8,6,-16],[31,31,3],flat,'lit',18)
  curve(board,navy,[[-54,-5],[-18,-9],[14,-21],[46,-11],[61,-12]].map(([x,y])=>[x,y,-21]),8)
  curve(board,ivory,[[-52,-1,-27],[-20,-5,-27],[2,-14,-28],[39,0,-28],[50,-1,-28]],4)
  for(const d of sides){
    plate(board,coral,[[-28,0],[25,0],[2,24],[-37,34]],7,[-121,d*20,6],up,'gloss')
    curve(pup,brown,[[d*79,118,1],[d*100,108-d*10,-67],[d*99,94-d*19,-133]],t=>34-9*t)
    ball(board,toffee,[d*96,8,-26],[25,26,14],flat,'matte')
    for(let j=-1;j<=1;j++)ball(board,brown,[d*96+j*13,-10,-27],[7,12,11],flat,'matte',8)
    const wave=pts=>pts.map(([x,y,z])=>[x*d,y,z])
    curve(root,0x1165b2,wave([[0,12,-123],[87,8,-68],[118,25,43],[137,87,94],[146,91,136],[135,66,133]]),t=>24-20*t,'gloss',14)
    curve(root,cyan,wave([[30,13,-122],[103,15,-63],[130,39,19],[135,80,53]]),t=>13-11*t,'lit',10)
    curve(root,0x05b7d5,wave([[0,15,82],[78,16,137],[107,37,158],[134,131,198]]),t=>21-19*t,'gloss')
    for(let i=0;i<4;i++)ball(root,ivory,[d*(99+i*14),40+i*5,31+32*i],12-i,flat,'gloss',8)
    const splash=group(root)
    for(let i=0;i<6;i++){
      const size=5+cos(i*4)*3
      ball(splash,i%2?cyan:ivory,[d*(15*i+8),29*sin(i*4)+i*9,45*sin(i*7)],[size,size*1.7,size],[-.3,0,-d*.37],'pulse',8)
    }
    drops.push({d,splash})
  }
  return (t,dt,f,b)=>{
    head.rotation.set(.035*sin(t*3.4),.12+.19*sin(t*1.6),-.085+.11*cos(t*2.5))
    pup.rotation.z=.038*sin(t*4.5)-.08*b
    pup.position.y=16+4*sin(t*4.5)+5*b
    board.rotation.z=-.19+.034*sin(t*5)
    goggles.position.y=78-71*b
    goggles.position.z=-71-48*b
    goggles.rotation.x=-.5*b
    for(const eye of eyes)eye.scale.y=blink(t)
    tail.rotation.y=-.27+.65*sin(t*3.3)
    for(const {d,splash} of drops){
      const p=(t*1.28+.23*d+1)%1
      splash.position.set(d*(110+63*p),32+(98+47*b)*sin(p*PI),8+p*(146+67*f))
      splash.scale.setScalar(sin(p*PI)*(.91+.35*b))
    }
  }
}

const kits={opera,loong,stratus,otter}

export function buildChampions(group,s){
  const k=workshop(group),root=k.group(group,0,.268,0)
  root.scale.setScalar(.001)
  const pose=kits[s.id](k,root)
  k.finish()
  let boosted=false,energy=0
  return (t,dt,throttle,boost)=>{
    const edge=boost&&!boosted
    boosted=!!boost
    energy+=((boosted?1:0)-energy)*(1-Math.exp(-dt*10))
    k.pulse.color.setScalar(1+.14*sin(t*4)+.84*energy)
    pose(t,dt,throttle,energy,edge)
  }
}
