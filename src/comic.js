import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// The mascots are built in millimetres above the battery cradle. Every independently
// animated part is one group. Static details in its local space share draw calls.
const {PI,sin,cos,pow} = Math, TAU=PI*2, V=THREE.Vector3
const sides=[-1,1], ink=0x161420, charcoal=0x292331, ivory=0xfff5dc, white=0xfffdf6
const pink=0xff7890, red=0xef302b, orange=0xff8830, yolk=0xffcd25, brass=0xf6ab46
const leaf=0x53ad32, lime=0xb2e84d, silver=0xc1d3df, teal=0x35e5d2
const flat=[0,0,0],up=[PI*.5,0,0]
const v=p=>new V(...p)
const blink=(t,offset=0)=>1-.94*pow(Math.max(0,cos(t*1.92+offset)),120)

function workshop(root){
  const batches=new Map()
  const mats={
    matte:new THREE.MeshPhongMaterial({vertexColors:true,shininess:18,specular:0x211c1a}),
    gloss:new THREE.MeshPhongMaterial({vertexColors:true,shininess:48,specular:0x706963}),
    metal:new THREE.MeshPhongMaterial({vertexColors:true,shininess:84,specular:0xe7f1fa}),
    lit:new THREE.MeshBasicMaterial({vertexColors:true}),
    vapor:new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,opacity:.34})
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
    if(geo.index)geo=geo.toNonIndexed()
    geo.deleteAttribute('uv');geo.clearGroups()
    if(rot!==flat)geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot,'YXZ')))
    geo.translate(...at)
    const rgb=new THREE.Color(c),colors=new Float32Array(geo.attributes.position.count*3)
    for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i)
    geo.setAttribute('color',new THREE.BufferAttribute(colors,3))
    ;(batch[finish]??=[]).push(geo)
  }
  function ball(p,c,at,r,rot=flat,m='matte',n=16){
    const abc=typeof r==='number'?[r,r,r]:r
    piece(p,c,new THREE.SphereGeometry(1,n,Math.ceil(n*.67)).scale(...abc),at,rot,m)
  }
  function box(p,c,at,abc,r=0,rot=flat,m='matte'){
    piece(p,c,r?new RoundedBoxGeometry(...abc,r>15?2:1,r):new THREE.BoxGeometry(...abc),at,rot,m)
  }
  function ring(p,c,at,r,t,rot=up,m='matte',stretch=1,arc=TAU,start=0){
    const geo=new THREE.TorusGeometry(r,t,7,Math.max(8,Math.round(38*arc/TAU)),arc)
    geo.rotateZ(start).scale(1,stretch,1)
    piece(p,c,geo,at,rot,m)
  }
  function drum(p,c,at,upper,lower,height,stretch=1,m='matte',rot=flat){
    piece(p,c,new THREE.CylinderGeometry(upper,lower,height,40).scale(1,1,stretch),at,rot,m)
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
  return {group,ball,box,drum,curve,ring,piece,finish}
}

// A streak curls up from the pot and bends aft in the slipstream. Its opacity
// and tapered geometry make it disappear cleanly before the next puff.
function steam(k,parent,y,depth){
  const wisps=[]
  for(let i=0;i<3;i++){
    const w=k.group(parent,(i-1)*36,y,depth*(i-1))
    k.curve(w,white,[[0,0,0],[8,25,4],[-9,51,-7],[4,79,3],[11,98,0]],u=>.2+6*sin(PI*u),'vapor',15)
    wisps.push(w)
  }
  return (t,power)=>{
    for(let i=0;i<3;i++){
      const w=wisps[i],u=(t*.56+i/3)%1
      w.position.y=y+u*63
      w.rotation.set(.14+power*.53,sin(t*1.9+i)*.6,.16*cos(t*2.6+i))
      const a=.01+sin(PI*u)
      w.scale.set(a,.6+.45*a,a)
    }
  }
}

function mount(k,root,skin){
  k.box(root,charcoal,[0,7,13],[185,21,295],9)
  k.box(root,skin.trim,[0,17,13],[191,8,285],4,flat,'metal')
  k.box(root,skin.secondary,[0,26,13],[184,15,278],6)
  for(const side of sides){
    for(let j=0;j<3;j++)k.box(root,skin.glow,[side*93,26,-18+31*j],[3,6,18],1,flat,'lit')
  }
}

function hotpot(k,p,skin){
  const {group,drum,ring,curve,ball,box}=k
  // A footed brass stove, two oval bail handles and a lacquered enamel bowl.
  drum(p,0x672118,[0,46,0],82,76,27,1.53,'metal')
  ring(p,brass,[0,37,0],76,5,up,'metal',1.54)
  for(let i=0;i<18;i++){
    const a=TAU*i/18
    ball(p,0xff7521,[79*sin(a),50,122*cos(a)],[8,6,8],flat,'lit',8)
  }
  drum(p,0xa34b20,[0,75,0],99,79,35,1.52,'metal')
  drum(p,0xc5211a,[0,117,0],109,98,54,1.52,'gloss')
  for(const [y,r,w] of [[66,87,4],[91,99,4],[144,110,7],[152,105,3]]){
    ring(p,brass,[0,y,0],r,w,up,'metal',1.52)
  }
  for(const s of sides){
    curve(p,brass,[[-53,119,s*134],[-64,148,s*187],[0,162,s*207],[64,148,s*187],[53,119,s*134]],7,'metal',18)
    for(const x of sides)ball(p,0xffdc72,[x*54,121,s*138],10,flat,'metal',10)
    // Decorative rivets and cloud-scroll enamel on each flank.
    for(let j=-2;j<=2;j++){
      const a=j*.39,x=s*104*cos(a),z=157*sin(a)
      ball(p,0xffcf68,[x,119,z],[6,8,6],flat,'metal',9)
    }
    curve(p,0xff9f39,[[s*69,120,-115],[s*90,106,-77],[s*106,129,-29],[s*106,105,26],[s*93,130,75],[s*69,114,115]],2.8,'gloss',18)
  }
  drum(p,0xe24e14,[0,144,0],104,104,7,1.52,'gloss')
  const soup=group(p,0,148,0)
  // Red-oil pools and floating sesame seeds.
  for(let i=0;i<23;i++){
    const a=i*2.39996,r=17+67*Math.sqrt(i/23)
    ball(soup,i%3===0?0xffc123:0xa31009,[sin(a)*r,0,cos(a)*r*1.5],[4+i%9,1.8,7+i%10],flat,'gloss',9)
  }
  const peppers=[]
  for(const [x,z,turn,size] of [[-36,-76,-.32,1],[53,11,.59,.9],[-22,90,2.1,.74]]){
    const chili=group(soup,x,5,z)
    chili.rotation.y=turn;chili.scale.setScalar(size)
    curve(chili,0xef120c,[[0,0,0],[-3,29,5],[9,68,17],[27,92,7],[26,102,-10]],u=>1+22*pow(1-u,.55),'gloss',18)
    ball(chili,0xc71c0c,[0,0,0],[22,12,22],flat,'gloss')
    curve(chili,0xff9a32,[[-15,17,-9],[-12,32,-9],[-5,54,2]],u=>2.7*sin(PI*u),'gloss')
    // Fresh stems and lobed calyxes at the curved tip.
    ball(chili,leaf,[26,101,-10],[10,9,12])
    curve(chili,lime,[[26,101,-12],[24,111,-16],[29,121,-21]],4)
    peppers.push(chili)
  }
  for(const [x,z] of [[-64,8],[32,-105],[3,42],[-49,81],[61,68]]){
    const a=x*.013
    box(soup,0xffde94,[x,6,z],[28,25,29],4,[.2,a,.13])
    ring(soup,lime,[x,24,z],10,4,[1.26,a,.14])
  }
  for(let i=0;i<6;i++){
    const a=i*TAU/6
    ring(soup,i%2?0x80dd41:0xdafa71,[76*cos(a),10,119*sin(a)],11,4,[1.1,a,.3])
  }
  for(let i=0;i<2;i++){
    const x=22+i*19,z=101+i*12
    curve(p,0x8a3018,[[x,145,z],[x-18,224,z+31],[x-43,334,z+69]],u=>4+u*3,'gloss')
    curve(p,brass,[[x-37,309,z+60],[x-41,323,z+65]],7,'metal')
  }
  const bubbles=[]
  for(let i=0;i<8;i++){
    const a=i*2.4,b=group(soup,66*cos(a),0,93*sin(a))
    ball(b,i%2?0xffb31c:0xff5e13,flat,8,flat,'gloss',10)
    ball(b,ivory,[4,3,-5],2,flat,'lit',7);bubbles.push(b)
  }
  const mist=steam(k,p,187,51)
  return (t,power)=>{
    soup.position.y=149+2*sin(t*8)
    soup.rotation.y=sin(t*1.5)*.055
    for(let i=0;i<peppers.length;i++){
      peppers[i].position.y=5+6*sin(t*3.4+i)
      peppers[i].rotation.z=sin(t*3.9+i*1.4)*(.08+.11*power)
    }
    for(let i=0;i<bubbles.length;i++){
      const b=bubbles[i],u=(t*1.32+i*.318)%1
      b.position.y=3+(30+power*43)*sin(PI*u)
      b.scale.setScalar(.01+sin(PI*u)*(1.2+.28*cos(i)))
    }
    mist(t,power)
  }
}

function panda(k,p,skin){
  const {group,ball,curve,ring}=k
  // Seated pilot. The paws and eyelids have their own pivots.
  const bear=group(p,0,31,4)
  ball(bear,ivory,[0,86,9],[79,89,82],flat,'matte',24)
  ball(bear,ink,[0,137,8],[89,47,82],flat,'matte',20)
  ball(bear,ink,[0,61,92],[35,29,31])
  ball(bear,0xffe9be,[0,63,115],[14,12,9])
  for(const s of sides){
    ball(bear,ink,[s*52,34,-50],[37,33,45],[.16,0,s*.28])
    ball(bear,0xe78888,[s*52,32,-91],[16,14,4])
    for(let j=-1;j<=1;j++)ball(bear,pink,[s*52+j*13,49-Math.abs(j)*4,-88],[5,6,5],flat,'matte',8)
  }
  const scarf=group(bear,0,154,70)
  ring(bear,red,[0,155,-1],69,14,up,'gloss',1.07)
  ball(scarf,red,[0,1,14],[21,19,22])
  for(const s of sides){
    curve(scarf,red,[[s*7,0,20],[s*19,-12,44],[s*32,-5,74],[s*38,-17,118]],u=>7+8*u,'matte',14)
    ball(scarf,brass,[s*35,-11,106],[15,15,5],[0,s*.16,0],'metal')
  }
  const head=group(bear,0,225,-12)
  for(const s of sides){
    ball(head,ink,[s*72,61,1],[37,37,32])
    ball(head,0x524554,[s*72,61,-23],[24,22,11])
  }
  ball(head,white,[0,0,0],[105,86,90],flat,'matte',28)
  const eyes=[]
  for(const s of sides){
    const tilt=[.02,-s*.39,-s*.48]
    ball(head,ink,[s*44,6,-76],[28,37,10],tilt,'matte',20)
    const eye=group(head,s*41,11,-85)
    eye.rotation.y=-s*.31
    ball(eye,white,[0,0,-2],[14,15,8])
    ball(eye,ink,[0,0,-8],[11,12,6],flat,'gloss')
    ball(eye,white,[-4,5,-13],4,flat,'lit',9)
    ball(eye,white,[5,-4,-13],2,flat,'lit',7)
    eyes.push(eye)
    ball(head,pink,[s*65,-22,-65],[14,7,5],[0,-s*.5,.03])
  }
  ball(head,ivory,[0,-19,-85],[32,21,12])
  ball(head,ink,[0,-9,-98],[13,9,7],flat,'gloss')
  ball(head,0x631e2f,[0,-26,-97],[10,10,4])
  ball(head,pink,[0,-30,-101],[7,5,2])
  curve(head,ink,[[-17,-21,-95],[-10,-25,-99],[0,-19,-102],[10,-25,-99],[17,-21,-95]],2)
  const wave=group(bear,-67,114,-27)
  ball(wave,ink,[0,23,-27],[25,43,28],[.23,0,.12])
  ball(wave,ink,[0,49,-44],[29,31,24])
  ball(wave,pink,[0,49,-66],[12,11,5])
  for(let i=-1;i<=1;i++)ball(wave,pink,[i*13,65-Math.abs(i)*4,-62],5,flat,'matte',8)
  ball(bear,ink,[57,114,-56],[31,34,58],[.1,.08,-.17])
  ball(bear,ink,[56,114,-108],[29,28,29],flat,'matte',18)
  for(let j=0;j<3;j++){
    ball(bear,0x302737,[38,100+j*11,-121-j*4],[10,9,15],[.3,.16,0],'matte',10)
    ball(bear,ivory,[33,103+j*11,-133-j*4],[4,3,4],flat,'matte',8)
  }
  const shoot=group(bear,46,94,-92)
  curve(shoot,leaf,[[0,-44,0],[-10,28,-36],[-27,81,-79]],10)
  for(const [x,y,z] of [[-2,-22,-11],[-10,28,-36],[-23,70,-69]]){
    ring(shoot,lime,[x,y,z],10,2.7,[1.1,-.2,.15])
  }
  for(const s of sides){
    ball(shoot,leaf,[-26+s*20,81,-82],[11,34,6],[.22,0,-s*.89])
    curve(shoot,lime,[[-25,70,-78],[-25+s*20,84,-87],[-26+s*39,96,-92]],1.7)
  }
  return (t,power)=>{
    head.rotation.set(.16+.055*sin(t*3.1),.26+.23*sin(t*1.42),.074*cos(t*2.3))
    for(const e of eyes)e.scale.y=blink(t,.4)
    wave.rotation.z=.26+(.12+.08*power)*sin(t*6)
    shoot.rotation.x=.05*sin(t*4)
    scarf.rotation.x=-.17*power+.08*sin(t*5)
    bear.position.y=31+3*sin(t*2.9)
  }
}

function duck(k,p,skin){
  const {group,ball,curve,ring}=k
  const raft=group(p,0,32,8)
  // An inflated striped ring with a twisted safety rope.
  for(let i=0;i<12;i++)ring(raft,i%3===0?white:skin.secondary,[0,34,4],90,26,up,'gloss',1.55,TAU/12+.002,i*TAU/12)
  ring(raft,white,[0,34,4],116,3,up,'matte',1.55)
  for(const s of sides)for(const z of [-80,80]){
    ball(raft,orange,[s*104,34,z],8,flat,'gloss',9)
  }
  ball(raft,skin.primary,[0,87,4],[87,73,128],flat,'gloss',22)
  ball(raft,0xffbf19,[0,102,115],[48,33,54],[-.41,0,0],'gloss')
  const wings=[]
  for(const s of sides){
    const tip=group(raft,s*77,99,-9)
    ball(tip,0xffb914,[0,0,28],[23,39,63],[-.14,0,.03],'gloss')
    for(let i=0;i<3;i++)ball(tip,skin.primary,[s*10,11-i*13,42-i*4],[12,13,49-i*4],[-.19,0,0],'gloss',12)
    wings.push(tip)
  }
  const head=group(raft,0,181,-72)
  ball(head,skin.primary,flat,[91,87,88],flat,'gloss',24)
  for(const s of sides){
    ball(head,ink,[s*43,3,-77],[11,17,8],[0,-s*.53,.05],'gloss')
    ball(head,white,[s*45-2,10,-84],4,flat,'lit',9)
    ball(head,0xff8a47,[s*60,-19,-61],[15,8,5],[0,-s*.82,.05])
  }
  const bill=group(head,0,-33,-92)
  ball(bill,0xde5720,[0,-8,-7],[44,11,30],flat,'gloss')
  ball(bill,0x9c311b,[0,0,-11],[45,6,30])
  ball(bill,skin.trim,[0,7,-9],[48,14,34],flat,'gloss',20)
  for(const s of sides)ball(bill,0x982810,[s*15,20,-12],[4,2,6],flat,'matte',10)
  // A scalloped shower cap with a polka-dot crown and a bath flower.
  ball(head,0x45dbe4,[0,52,0],[94,62,91],flat,'gloss',22)
  for(let i=0;i<18;i++){
    const a=i*TAU/18
    ball(head,ivory,[90*sin(a),39,85*cos(a)],[14,11,20],[0,a+PI*.5,0],'matte',11)
    if(i%2===0)ball(head,white,[80*sin(a),82,78*cos(a)],9,flat,'matte',9)
  }
  for(let i=0;i<6;i++){
    const a=i*TAU/6
    ball(head,pink,[25*cos(a),114,24*sin(a)],[14,9,15],flat,'gloss',10)
  }
  ball(head,yolk,[0,119,0],[16,12,16])
  // A tiny rear-facing duckling can be seen from chase view.
  const chick=group(raft,0,148,100)
  ball(chick,0xffb900,flat,[45,31,51],flat,'gloss')
  ball(chick,yolk,[0,31,14],[39,38,40],flat,'gloss',18)
  for(const s of sides){
    ball(chick,ink,[s*17,36,50],[5,7,4],flat,'gloss',10)
    ball(chick,white,[s*17-1,39,53],2,flat,'lit',7)
    ball(chick,ivory,[s*39,1,0],[10,14,30],[.24,0,0])
  }
  ball(chick,orange,[0,24,57],[19,7,15],flat,'gloss')
  curve(chick,yolk,[[0,65,20],[0,83,15],[3,82,6]],u=>6*(1-u)+.35)
  const foam=[]
  for(let i=0;i<4;i++){
    const b=group(raft,i%2===0?-76:76,0,97+i*15)
    ball(b,0x64faff,flat,12,flat,'vapor',12)
    ball(b,white,[6,8,5],3,flat,'lit',7)
    foam.push(b)
  }
  return (t,power)=>{
    raft.rotation.z=.058*sin(t*2.33)
    raft.position.y=32+4*sin(t*3.71)
    head.rotation.set(.16+.06*sin(t*3.18),.12+.39*sin(t*1.53),.1*cos(t*2.2))
    bill.rotation.x=.19*sin(t*11)*(.5+.5*power)
    chick.rotation.y=.44*sin(t*2.31)
    chick.position.y=151+8*sin(t*3.87)
    for(let i=0;i<2;i++)wings[i].rotation.z=sides[i]*(.31+.26*sin(t*7)*(.56+power*.64))
    for(let i=0;i<foam.length;i++){
      const u=(t*.58+i*.25)%1
      foam[i].position.y=51+u*188
      foam[i].position.x=sides[i%2]*(86+13*sin(i+t*2))
      foam[i].scale.setScalar(.01+sin(u*PI)*(1+.3*sin(i)))
    }
  }
}

// Each slice has two bezeled loaves. Exposed edges form a browned crust.
function sliceGeometry(){
  const shape=new THREE.Shape()
  shape.moveTo(-59,-60)
  shape.quadraticCurveTo(-64,-60,-64,-53)
  shape.lineTo(-64,24);shape.bezierCurveTo(-98,38,-80,72,-49,73)
  shape.bezierCurveTo(-22,79,22,79,49,73);shape.bezierCurveTo(80,72,98,38,64,24)
  shape.lineTo(64,-53);shape.quadraticCurveTo(64,-60,59,-60);shape.closePath()
  return new THREE.ExtrudeGeometry(shape,{depth:14,bevelThickness:4,bevelSize:4,bevelSegments:3,curveSegments:7}).translate(0,0,-7)
}

function toast(k,p,skin){
  const {group,piece,box,ball,ring,curve,drum}=k
  box(p,ink,[0,44,0],[193,28,257],13)
  box(p,silver,[0,59,0],[214,22,285],10,flat,'metal')
  box(p,skin.primary,[0,113,0],[216,118,284],36,flat,'gloss')
  box(p,silver,[0,167,0],[203,28,248],13,flat,'metal')
  box(p,0x445569,[0,180,0],[192,7,235],3)
  const slices=[]
  for(const s of sides){
    const z=s*54
    box(p,ink,[0,184,z],[180,9,55],4)
    for(const edge of sides)box(p,0xff7126,[0,189,z+edge*22],[170,3,4],1,flat,'lit')
    // Baking timer with rim, pointer and ticks, on both ends.
    drum(p,silver,[0,112,s*143],32,32,10,1,'metal',up)
    drum(p,ivory,[0,112,s*150],26,26,5,1,'matte',up)
    for(let i=-3;i<=3;i++){
      const a=i*.66
      box(p,ink,[19*sin(a),112+19*cos(a),s*153],[2,6,2],0,[0,0,-a])
    }
    box(p,red,[5,119,s*155],[4,22,4],1,[0,0,-.6])
    ball(p,ink,[0,112,s*156],[5,5,2],flat,'gloss',10)
    for(let j=0;j<3;j++)box(p,skin.secondary,[s*108,104+j*12,21],[4,5,92-j*14],2)
    box(p,ink,[s*108,113,-75],[5,73,12],2)
    const handle=group(p,s*114,113,-75)
    box(handle,red,flat,[16,15,37],5,flat,'gloss')
    const bread=group(p,0,209,z)
    if(s>0)bread.rotation.y=PI
    piece(bread,0xa53f0b,sliceGeometry())
    piece(bread,0xffb84b,sliceGeometry().scale(.91,.9,1.09))
    piece(bread,0xffde94,sliceGeometry().scale(.81,.81,1.15))
    // Pressed wheat emblem on the second visible face of the toast.
    curve(bread,0xbd631f,[[0,-22,14],[0,10,14],[0,46,14]],2.5)
    for(let j=0;j<3;j++)for(const sign of sides){
      ball(bread,0xd27521,[sign*12,6+j*15,14],[6,14,2],[0,0,-sign*.91],'matte',10)
    }
    ball(bread,0xd27521,[0,52,14],[7,12,2],flat,'matte',10)
    for(let j=0;j<8;j++){
      const x=(j%2===0?-1:1)*(41+6*sin(j*1.9))
      ball(bread,0xe19c4d,[x,45-11*j,-12.6],[3,2,1],flat,'matte',7)
    }
    for(const sign of sides){
      const x=sign*29
      ball(bread,0xff8b64,[sign*36,-7,-14],[10,5,2])
      if(s>0)curve(bread,ink,[[x+sign*8,25,-15],[x-sign*7,14,-15],[x+sign*9,9,-15]],3)
      else if(sign===1)curve(bread,ink,[[x-9,13,-15],[x,21,-15],[x+9,13,-15]],3)
      else{
        ball(bread,ink,[x,16,-14],[7,10,4],flat,'gloss',12)
        ball(bread,white,[x-2,20,-18],2.5,flat,'lit',8)
      }
    }
    if(s>0){
      ball(bread,0x57150b,[0,-4,-14],[13,17,3])
      ball(bread,pink,[0,-12,-17],[9,6,2])
      curve(bread,teal,[[48,35,-15],[52,24,-16],[53,18,-16]],u=>7*sin(PI*u)*u+.5,'gloss')
    }else{
      curve(bread,0x722319,[[-13,4,-16],[0,-7,-16],[13,4,-16]],3)
      box(bread,yolk,[7,42,-16],[37,24,9],4,[0,0,.26],'gloss')
      box(bread,0xffefa6,[7,43,-20],[30,18,4],2,[0,0,.26])
    }
    slices.push({bread,handle})
  }
  return (t,power)=>{
    for(let j=0;j<2;j++){
      const {bread,handle}=slices[j]
      const phase=(t*.57+.5*j+.15)%1
      const launch=Math.min(1,phase/.56)
      const rise=4*launch*(1-launch)
      bread.position.y=209+rise*(66+power*27)
      bread.rotation.z=sides[j]*rise*.155
      bread.rotation.x=sides[j]*-.08*rise
      handle.position.y=87+rise*51
    }
  }
}

// Revolved dough with twelve folded, twisted flutes converging into a pinched top.
function pleatedBun(){
  const positions=[],triangles=[]
  const levels=[[1,-37],[26,-36],[44,-30],[55,-19],[60,-5],[59,10],[55,20],[50,29],[43,36],[35,42],[26,46],[20,50],[15,56],[10,55],[7,49],[1,46]]
  const n=72
  for(let i=0;i<levels.length;i++){
    const [radius,h]=levels[i],progress=Math.max(0,(i-5)/10)
    for(let j=0;j<n;j++){
      const a=j*TAU/n,groove=pow(.5+.5*cos(12*a+progress*4),2.4)
      const r=radius-(radius>9?groove*5.6*sin(PI*progress):0)
      positions.push(sin(a)*r,h-2.4*groove*progress,r*cos(a))
      if(!i)continue
      const b=i*n+j,d=i*n+(j+1)%n
      triangles.push(b-n,d-n,b,b,d-n,d)
    }
  }
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(triangles)
  geo.computeVertexNormals()
  return geo
}

function bao(k,p,skin){
  const {group,piece,drum,curve,ball,ring,box}=k
  // Slatted bamboo steamer with contrasting lap joints and cross stitches.
  drum(p,0x8e481e,[0,90,0],108,107,111,1.91)
  for(let i=0;i<3;i++){
    const y=55+i*34
    drum(p,[0xd88131,0xe9a450,0xd58a3e][i],[0,y,0],109,109,30,1.91)
    ring(p,0x9b5724,[0,y+4,0],109,1,up,'matte',1.91)
  }
  for(const y of [41,144])ring(p,0xffbf67,[0,y,0],108,7,up,'matte',1.91)
  drum(p,0x914619,[0,143,0],105,105,7,1.88)
  drum(p,0xfcd593,[0,148,0],99,100,5,1.94)
  for(let i=0;i<8;i++){
    const a=i*TAU/8,x=110*sin(a),z=209*cos(a)
    const angle=Math.atan2(1.91*sin(a),cos(a))
    box(p,skin.secondary,[x,90,z],[18,104,5],2,[0,angle,0])
    for(let j=0;j<3;j++)box(p,skin.trim,[x*1.024,54+j*34,z*1.024],[20,7,6],2,[0,angle,.34])
  }
  // Scallions and folds of the cabbage lining peek out around the dumplings.
  for(const s of sides){
    for(let j=0;j<4;j++){
      const z=-115+j*76,x=s*(76-0.0018*z*z)
      ball(p,j%2?0x92b935:0xb1cf49,[x,152,z],[18,6,38],[.08,-s*z*.003,s*.24],'matte',12)
      for(const side of sides){
        const a=s*(.44+j*.23)
        ball(p,0xe1ee89,[x+s*4,157,z+side*10],[5,2,19],[0,a*side,0],'matte',8)
      }
      if(j%2===1)ring(p,0x67b33e,[x,162,z],9,3,[1.22,s*.4,.15])
    }
  }
  const buns=[],angles=[.41,1.42,PI]
  for(let j=0;j<3;j++){
    const mid=j===1
    const bun=group(p,0,mid?208:182,(j-1)*123)
    bun.scale.setScalar(mid?1.18:.98)
    const dough=pleatedBun()
    piece(bun,j===1?white:ivory,dough)
    ball(bun,0xcc8239,[0,48,0],[7,3,7],flat,'matte',9)
    for(const s of sides){
      const x=s*22
      ball(bun,pink,[s*34,-1,-48],[9,5,4],[0,-s*.57,0])
      if(j===0){
        ball(bun,ink,[x,9,-54],[6,8,4],flat,'gloss',12)
        ball(bun,white,[x-1,13,-58],2,flat,'lit',8)
      }else{
        curve(bun,ink,[[x-7,7,-55-s*3],[x,j===1?1:14,-57],[x+7,7,-55+s*3]],2.4)
      }
    }
    if(j===2){
      ball(bun,0x782223,[0,-5,-60],[9,11,3])
      ball(bun,pink,[0,-10,-63],[7,5,2])
    }else if(mid){
      ball(bun,ink,[0,-8,-60],[5,5,3],flat,'gloss',10)
    }else curve(bun,ink,[[-10,1,-60],[0,-6,-61],[10,1,-60]],2.4)
    // Scallion knots on the pleated crown.
    for(const side of sides){
      ball(bun,side===1?leaf:lime,[side*8,60,0],[5,13,4],[0,0,-side*.81])
    }
    buns.push(bun)
  }
  const mist=steam(k,p,233,96)
  return (t,power)=>{
    for(let j=0;j<3;j++){
      const b=buns[j],phase=Math.max(0,sin(t*3.15+j*TAU/3))
      b.position.y=(j===1?208:185)+(25+power*48)*phase*phase
      b.rotation.set(.29+.09*phase,angles[j]+.16*sin(t*1.85+j),.11*cos(t*2.6+j))
    }
    mist(t,power)
  }
}

const recipes={panda,hotpot,duck,toast,bao}
export function buildComic(root,skin){
  const recipe=recipes[skin.id]
  if(!recipe)return ()=>{}
  const k=workshop(root)
  const mountPoint=k.group(root,0,.268,0)
  mountPoint.name='NF70 · '+skin.id
  mountPoint.scale.setScalar(.001)
  mount(k,mountPoint,skin)
  const animate=recipe(k,mountPoint,skin)
  k.finish()
  let energy=0,spin=0
  animate(0,0)
  return (t,dt,throttle=0,boost=false)=>{
    const demand=boost?1:throttle*.64
    energy+=(demand-energy)*(1-Math.exp(-9*dt))
    spin+=energy*dt*.66
    animate(t+spin,energy)
  }
}
