import * as THREE from 'three'

// Five kinetic miniature sculptures for the NF70 accessory rail.
// All dimensions in metres. Only joints are separate meshes. Surfaces,
// inlaid wire, enamels and relief work are batched at each joint.
const PI=Math.PI, TAU=2*PI, {sin,cos,pow}=Math
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z)
const vec=p=>p.isVector3?p:V(...p)
const color=c=>c.isColor?c:new THREE.Color(c)
const mix=(a,b,t)=>color(a).clone().lerp(color(b),t)
const gild=0xffc454, ivory=0xfff0d1, ink=0x17142d
const sides=[-1,1]
const curve=pts=>new THREE.CatmullRomCurve3(pts.map(vec))
const to=(p,q,t)=>vec(p).clone().lerp(vec(q),t)
const smooth=THREE.MathUtils.smoothstep

function joint(parent,name,p=[0,0,0]){
  const o=new THREE.Group()
  o.name=name
  o.position.copy(vec(p))
  parent.add(o)
  return o
}

function workshop(root,skin){
  const common={vertexColors:true,side:THREE.DoubleSide}
  const mats=[
    new THREE.MeshStandardMaterial({...common,metalness:.12,roughness:.42}),
    new THREE.MeshStandardMaterial({...common,metalness:.39,roughness:.25}),
    new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),
    new THREE.MeshStandardMaterial({...common,metalness:.15,roughness:.23})
  ]
  const batches=new Map()
  function add(o,geo,mat=0,c){
    let row=batches.get(o)
    if(!row){row=[];batches.set(o,row)}
    if(!row[mat])row[mat]={p:[],n:[],c:[],i:[]}
    const batch=row[mat]
    const {position,normal,color:colors}=geo.attributes
    const base=batch.p.length/3
    const col=c==null?null:color(c)
    for(let j=0;j<position.count;j++){
      batch.p.push(position.getX(j),position.getY(j),position.getZ(j))
      batch.n.push(normal.getX(j),normal.getY(j),normal.getZ(j))
      if(col)batch.c.push(col.r,col.g,col.b)
      else batch.c.push(colors.getX(j),colors.getY(j),colors.getZ(j))
    }
    const idx=geo.index
    for(let i=0;i<(idx?idx.count:position.count);i++)batch.i.push(base+(idx?idx.getX(i):i))
  }
  function finish(){
    for(const [o,row] of batches){
      row.forEach(({p,n,c,i},m)=>{
        const geo=new THREE.BufferGeometry()
        for(const [key,data] of [['position',p],['normal',n],['color',c]])geo.setAttribute(key,new THREE.Float32BufferAttribute(data,3))
        geo.setIndex(i)
        const mesh=new THREE.Mesh(geo,mats[m])
        mesh.name=o.name+' · '+['彩绘','鎏金','光带','釉面'][m]
        o.add(mesh)
      })
    }
    batches.clear()
  }
  function ball(o,p,s,c,m=0,rot=[0,0,0],n=16){
    if(typeof s==='number')s=[s,s,s]
    const geo=new THREE.SphereGeometry(1,n,Math.max(5,Math.floor(n*.67)))
    geo.scale(...s).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot,'YXZ')))
    geo.translate(...vec(p).toArray())
    add(o,geo,m,c)
  }
  function facet(o,a,b,c,paint,m=0){
    const geo=new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute([...vec(a).toArray(),...vec(b).toArray(),...vec(c).toArray()],3))
    geo.computeVertexNormals()
    add(o,geo,m,paint)
  }
  // Parametric patch, including vertex-colour gradients. Its two surface
  // directions can describe a strip, a shell, a cut gemstone or a petal.
  function patch(o,n,k,point,paint,m=0){
    const pos=[],idx=[],rgb=[]
    for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){
      const u=i/n,v=j/k
      const p=vec(point(u,v)),c=color(typeof paint==='function'?paint(u,v):paint)
      pos.push(p.x,p.y,p.z);rgb.push(c.r,c.g,c.b)
      if(i<n&&j<k){const a=i*(k+1)+j;idx.push(a,a+k+1,a+1,a+1,a+k+1,a+k+2)}
    }
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3))
    g.setIndex(idx);g.computeVertexNormals()
    add(o,g,m)
  }
  function wire(o,points,r,c,m=1,n=12,k=5){
    const line=curve(points)
    if(typeof r==='number'&&typeof c!=='function'){
      add(o,new THREE.TubeGeometry(line,n,r,k,false),m,c)
      return
    }
    const frame=line.computeFrenetFrames(n,false)
    patch(o,n,k,(u,v)=>{
      const i=Math.round(n*u),rad=typeof r==='number'?r:r(u)
      return line.getPointAt(u).addScaledVector(frame.normals[i],cos(TAU*v)*rad)
        .addScaledVector(frame.binormals[i],sin(TAU*v)*rad)
    },c,m)
  }
  // Raised quill and two arched vanes sharing a cubic spine.
  function plume(o,pts,axis,w,base,tip,ray=gild,shine=1){
    const spine=curve(pts),a=vec(axis).normalize()
    const face=(u,v)=>{
      const bend=spine.getTangent(u)
      const across=a.clone().addScaledVector(bend,-a.dot(bend)).normalize()
      const normal=across.clone().cross(bend)
      if(normal.y<-.001)normal.negate()
      const radius=w*pow(Math.max(.0002,sin(PI*u)),.71)*(.69+.6*u)
      return spine.getPoint(u).addScaledVector(across,v*radius).addScaledVector(normal,(1-v*v)*radius*.27)
    }
    patch(o,14,6,(u,v)=>face(u,2*v-1),(u,v)=>{
      const c=mix(base,tip,smooth(u,.09,.94))
      return c.multiplyScalar(.66+.28*sin(PI*v)+.12*v)
    },3)
    const rail=Array.from({length:9},(_,i)=>face(i*.124,0))
    wire(o,rail,u=>.00025+w*.075*(1-u),ray,shine,12,4)
    return face
  }
  const mount=joint(root,skin.id+' · 珐琅饰座')
  const primary=skin.primary??ivory, secondary=skin.secondary??ink, light=skin.glow??gild, trim=skin.trim??gild
  for(const [y,r,h,c,m] of [[.272,.08,.022,secondary,0],[.284,.085,.005,trim,1],[.293,.078,.014,primary,3],[.302,.068,.006,gild,1]]){
    const g=new THREE.CylinderGeometry(r*.95,r,h,32)
    g.scale(1,1,1.28);g.translate(0,y,.01)
    add(mount,g,m,c)
  }
  for(let i=0;i<16;i++){
    const a=i*TAU/16
    ball(mount,[.077*cos(a),.293,.01+.098*sin(a)],[.004,.005,.004],i%4?gild:light,i%4?1:2,undefined,7)
  }
  return {ball,wire,facet,patch,plume,add,finish,light,trim,primary,secondary,glow:mats[2]}
}

function paperCrane(root,a){
  const {facet,wire,ball,add}=a
  const body=joint(root,'丹顶 · 折纸鹤')
  const red=0xe62928,paper=0xf8f7eb,pearl=0xc6dcf6
  const top=[0,.478,.018],bottom=[0,.302,.012],throat=[0,.417,-.118],tail=[0,.554,.266]
  const wings=[]
  for(const s of sides){
    const hip=[s*.068,.39,.04],nape=[s*.019,.569,-.161],chin=[s*.016,.543,-.181]
    const low=[s*.036,.358,-.083],head=[0,.597,-.178],nose=[0,.549,-.215]
    facet(body,throat,top,hip,paper)
    facet(body,hip,low,throat,0xc9cbcb)
    facet(body,hip,bottom,low,pearl)
    facet(body,top,tail,hip,pearl)
    facet(body,hip,tail,bottom,paper)
    facet(body,low,throat,chin,paper)
    facet(body,chin,nape,throat,pearl)
    facet(body,top,throat,nape,paper)
    facet(body,nape,head,nose,red)
    facet(body,nape,nose,chin,paper)
    facet(body,chin,nose,[0,.508,-.277],ink)
    facet(body,low,bottom,[0,.405,-.148],ivory)
    facet(body,low,chin,[0,.405,-.148],paper)
    wire(body,[hip,[s*.032,.472,.155],tail],.0021,gild,1,6)
    wire(body,[top,[s*.011,.526,-.076],nape],.00155,gild,1,6)
    ball(body,[s*.014,.56,-.188],.0058,ink,3,undefined,9)
    ball(body,[s*.018,.562,-.19],.002,ivory,2,undefined,6)

    const wing=joint(body,'银箔折翼',[s*.042,.403,.008])
    wings.push([s,wing])
    const p=[0,.015,-.064],q=[s*.044,.039,.094],tip=[s*.318,.134,.094]
    const peak=[s*.124,.106,-.046],ridge=[s*.132,.07,.063],aft=[s*.113,.049,.126]
    facet(wing,p,peak,ridge,paper)
    facet(wing,peak,tip,ridge,pearl)
    facet(wing,p,ridge,q,0xd2e1ea)
    facet(wing,q,ridge,aft,ivory)
    facet(wing,ridge,tip,aft,paper)
    facet(wing,q,aft,[s*.044,.024,.052],0x921b29)
    facet(wing,tip,aft,[s*.126,.036,.129],red)
    // The sun is engraved into a single fold, so it cannot float when
    // the pitch of the wing changes. The gold rim follows its plane.
    const normal=vec(tip).clone().sub(vec(peak)).cross(vec(ridge).clone().sub(vec(peak))).normalize()
    if(normal.y<0)normal.negate()
    const sun=to(to(peak,ridge,.5),tip,.24)
    for(const [r,k,c,m] of [[.029,.0012,gild,1],[.025,.002,red,3]]){
      const disk=new THREE.CircleGeometry(r,32)
      disk.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,0,1),normal))
      disk.translate(...sun.clone().addScaledVector(normal,k).toArray())
      add(wing,disk,m,c)
    }
    wire(wing,[p,peak,tip],.0015,gild,1,2)
    wire(wing,[p,ridge,tip],.0016,gild,1,2)
    wire(wing,[q,aft,tip],.0026,red,0,2)
    wire(wing,[to(q,ridge,.3),to(ridge,aft,.56),tip],.0014,gild,1,2)
  }
  facet(body,[0,.405,-.148],[-.016,.543,-.181],[.016,.543,-.181],paper)
  facet(body,[0,.549,-.215],[-.016,.543,-.181],[.016,.543,-.181],paper)
  facet(body,[0,.478,.018],[-.019,.569,-.161],[.019,.569,-.161],pearl)
  facet(body,[-.019,.569,-.161],[.019,.569,-.161],[0,.597,-.178],red)
  facet(body,[0,.508,-.277],[-.016,.543,-.181],[.016,.543,-.181],gild,1)
  return (t,p,b,phase)=>{
    const lift=.136*sin(phase*2.4)+.062*p+(b?.085:0)
    for(const [s,w] of wings)w.rotation.z=s*lift
    body.rotation.y=.032*sin(t*1.54)
  }
}

function brocadeKoi(root,a){
  const {wire,ball,patch}=a
  const red=0xf0341b,bronze=0xb91411,cream=0xffedc7
  const body=joint(root,'锦鲤 · 赤金鳞',[0,.434,-.034])
  const fins=[]
  // Streamlined cross-sections: broad gill covers taper into a muscular
  // caudal peduncle. Each gilded scale follows this same curved surface.
  const shell=(u,theta,d=0)=>{
    const r=pow(Math.max(.0002,sin(PI*u)),.62)*(1.32-.84*u)
    const tail=smooth(u,.69,1)
    const y=.013*cos(u*TAU)-.005
    return V((.086*r+.013*tail+d)*cos(theta),y+(.104*r+.024*tail+d)*sin(theta),-.181+.332*u)
  }
  const coat=(u,v)=>{
    const ang=v*TAU,yy=sin(ang),xx=cos(ang)
    const pattern=sin(u*21+2*xx)+.59*cos(u*39+yy*4)+.7*yy
    const mask=smooth(pattern,-.39,-.12)
    return mix(cream,mix(bronze,red,.5+.5*cos(ang)),Math.max(mask,(1-smooth(u,.08,.18))*.92))
  }
  patch(body,54,36,(u,v)=>shell(u,v*TAU),coat,3)
  for(const s of sides){
    const side=(u,q,d=.0017)=>shell(u,s===1?q:PI-q,d)
    for(let j=0;j<4;j++)for(let k=0;k<7;k++){
      const u=.29+k*.079+(j%2)*.039,q=-.44+.389*j
      const row=[]
      for(let i=-3;i<=3;i++)row.push(side(u+.045*(1-i*i/9),q+i*.061))
      wire(body,row,.00116,gild,1,6,4)
    }
    wire(body,[-.83,-.35,.1,.64,1.12].map(q=>side(.255-.072*q*q,q,.002)),.0028,gild,1,9)
    const eye=[s*.055,.021,-.135]
    ball(body,eye,.021,gild,1)
    ball(body,[s*.061,.022,-.141],.017,ink,3)
    ball(body,[s*.066,.029,-.155],.0046,0xfffbe7,2,undefined,9)
    wire(body,[[s*.014,-.007,-.176],[s*.045,-.027,-.188],[s*.078,-.039,-.164],[s*.104,-.028,-.127]],u=>.0038-.0034*u,gild)
    const fin=joint(body,'流苏胸鳍',[s*.067,-.019,-.088])
    fins.push([s,fin])
    const fan=(u,v)=>{
      const ang=(v-.5)*1.24,r=(.119-.027*sin(PI*v))*Math.max(.002,u)
      return V(s*r*cos(.71+ang),-.032*u+.017*sin(PI*v)*sin(PI*u),r*sin(.71+ang))
    }
    patch(fin,9,14,fan,(u,v)=>mix(red,ivory,smooth(u+.075*sin(PI*12*v),.45,1)),3)
    for(let j=0;j<7;j++)wire(fin,[fan(.04,j/6),fan(.54,j/6),fan(1,j/6)],.00145,gild,1,6,4)
  }
  ball(body,[0,-.003,-.18],[.021,.011,.009],0xff8e56,3)
  ball(body,[0,-.002,-.188],[.015,.004,.003],bronze)
  const dorsal=(u,v)=>{
    const q=shell(.29+.52*u,PI*.5)
    q.y+=v*.046*pow(sin(PI*u),.6)*(.89+.11*cos(TAU*u*7))
    q.z+=v*.022
    return q
  }
  patch(body,30,4,dorsal,(u,v)=>mix(0xf83510,gild,v*v),3)
  for(let i=1;i<7;i++)wire(body,[dorsal(i/7,0),dorsal(i/7,1)],.00128,gild,1,3,4)
  const tail=joint(body,'双叶金尾',[0,.006,.145])
  for(const s of sides){
    const lobe=(u,v)=>{
      const h=Math.max(.002,u)*(.034+.105*v),k=.5+.5*sin(v*PI)
      return V(.024*sin(PI*u)*(v-.5)+s*.035*u*u,.019*s*(1-u)+s*h*(.75+.25*u),u*(.087+.073*v+.02*k))
    }
    patch(tail,10,18,lobe,(u,v)=>mix(red,ivory,smooth(u,.44+.04*sin(v*PI*12),1)),3)
    for(let i=0;i<8;i++)wire(tail,[lobe(0,i/7),lobe(.55,i/7),lobe(1,i/7)],.0016,i%3?gild:0xff8437,i%3?1:2,7,4)
    // Cloisonné waves anchor the leaping fish to the battery rail.
    const curl=[[s*.019,.302,.014],[s*.074,.338,.061],[s*.06,.386,.113],[s*.025,.372,.129],[s*.031,.349,.101]]
    wire(root,curl,u=>.022*(1-u)+.003,0x07869d,3,18,8)
    wire(root,curl.map(([x,y,z])=>[x,y+.009,z-.006]),.0029,0x94fcff,2,18)
    ball(root,[s*.083,.388,.119],.008,0xa3ffff,3)
  }
  return (t,p,b,phase)=>{
    const beat=phase*3.9
    tail.rotation.y=(.39+.22*p)*sin(beat)
    body.rotation.y=-.094*sin(beat-.47)
    body.position.y=.434+.009*sin(t*2.9)
    body.rotation.x=.066*sin(t*2.3)-(b?.09:0)
    for(const [s,fin] of fins)fin.rotation.z=s*.28*sin(beat+.94)
  }
}

function blossomTree(root,a){
  const {wire,ball,plume,patch}=a
  const rose=0xef487b,pink=0xff9fbe,cream=0xffe7dc,wood=0x582433
  const tree=joint(root,'花朝 · 樱花树',[0,.298,0])
  const blooms=[]
  const branches=[
    [[0,0,0],[-.032,.055,.026],[.015,.111,.014],[.017,.182,.035],[-.033,.253,.037],[-.02,.306,.052]],
    [[.012,.109,.015],[.096,.14,-.004],[.14,.19,-.047],[.208,.202,-.056]],
    [[.108,.15,-.014],[.124,.192,.049],[.164,.239,.094]],
    [[-.004,.207,.036],[-.066,.204,.003],[-.114,.248,-.06],[-.137,.257,-.133]],
    [[-.095,.227,-.042],[-.133,.198,.021],[-.195,.213,.038]],
    [[.016,.159,.033],[-.002,.196,.108],[.036,.236,.172]],
    [[-.027,.249,.035],[.032,.279,.005],[.071,.291,-.073]],
    [[-.01,.062,.022],[-.049,.112,-.045],[-.052,.147,-.132]]
  ]
  branches.forEach((branch,j)=>{
    const r=j===0?.028:j===1||j===3?.014:.01
    wire(tree,branch,u=>(1-u)*r+.0024,u=>mix(wood,0xb45f48,u),3,16,7)
    wire(tree,branch.map(([x,y,z],i)=>[x+r*.79*(1-i/(branch.length-1)),y+.004,z-.002]),.0019,gild,1,12)
  })
  function flower(p,r,normal,j){
    const base=joint(tree,'重瓣樱',p)
    base.quaternion.setFromUnitVectors(V(0,0,1),vec(normal).normalize())
    const corolla=joint(base,'绽放')
    blooms.push([corolla,j])
    const count=5
    for(let i=0;i<count*2;i++){
      const inner=i>=count
      const a=i*TAU/count+(inner?.63:0)+j*1.8
      const d=r*(inner?.65:1)
      const pos=(u,v)=>{
        // Small cleft on the tip of each heart-shaped petal.
        const w=2*v-1
        const x=u*d*(1-.12*pow(u,4)*(1-Math.min(1,Math.abs(w)*3)))
        const y=d*.48*w*pow(Math.max(.0001,sin(PI*pow(u,1.38))),.57)
        const z=d*(.12*w*w*sin(u*PI)+.27*u*u+(inner?.12+.17*u:0))
        return V(x*cos(a)-y*sin(a),y*cos(a)+x*sin(a),z)
      }
      patch(corolla,9,8,pos,(u,v)=>mix(inner?rose:0xe85781,inner?pink:cream,smooth(u+.22*Math.abs(v-.5),0,.96)),0)
      if(!inner)wire(corolla,[pos(.1,.5),pos(.32,.49),pos(.72,.5)],u=>.0011-.001*u,0xffcff1,0,4,3)
    }
    ball(corolla,[0,0,r*.18],r*.18,gild,1,undefined,10)
    for(let i=0;i<7;i++){
      const tip=[r*.225*cos(i*TAU/7),r*.225*sin(i*TAU/7),r*.41]
      wire(corolla,[[0,0,.003],tip],.0009,gild,1,2,3)
      ball(corolla,tip,.0026,0xffda61,2,undefined,6)
    }
  }
  const dirs=[[.4,.8,-.5],[.7,.5,-.9],[.4,.4,.8],[-.4,.5,-.8],[-.62,.44,.44],[.38,.49,1],[.55,.6,-.24],[.4,.39,-.8]]
  const sizes=[.058,.066,.056,.067,.052,.074,.059,.065]
  branches.forEach((b,i)=>{
    const p=b.at(-1),q=b.at(-2),s=q[0]<0?-1:1
    flower(p,sizes[i],dirs[i],i)
    const end=[q[0]+s*.044,q[1]+.032,q[2]+.042]
    plume(tree,[q,to(q,end,.5).add(V(0,.02,.008)),end],[0,0,1],.017,0x336c54,0x97da87)
    const bud=to(q,p,.54).add(V(-s*.016,.022,.012))
    wire(tree,[to(q,p,.42),bud],.003,wood,0,4)
    ball(tree,bud,[.011,.016,.011],pink,3)
  })
  flower([.048,.165,-.036],.062,[1,.34,-.3],10)
  flower([-.065,.165,.064],.066,[-1,.33,.43],11)
  const tassel=joint(tree,'金铃',[.181,.196,-.047])
  wire(tassel,[[0,0,0],[0,-.052,0]],.0017,gild,1,3)
  ball(tassel,[0,-.058,0],[.013,.017,.013],gild,1)
  for(let i=-2;i<=2;i++)wire(tassel,[[0,-.069,0],[i*.003,-.117,0]],.0018,rose,0,3)

  // All individual falling petals share one folded mesh and one draw.
  const petal=new THREE.SphereGeometry(1,9,6)
  petal.scale(.009,.002,.015)
  const coords=petal.attributes.position
  for(let i=0;i<coords.count;i++)coords.setY(i,coords.getY(i)+pow(coords.getZ(i)/.015,2)*.004)
  petal.computeVertexNormals()
  // SphereGeometry omits the unused seam corners in its pole triangles.
  petal.attributes.normal.setXYZ(9,0,1,0).setXYZ(60,0,-1,0)
  const drift=new THREE.InstancedMesh(petal,new THREE.MeshStandardMaterial({roughness:.48}),16)
  drift.name='落樱';drift.frustumCulled=false
  const transform=new THREE.Object3D()
  for(let i=0;i<drift.count;i++)drift.setColorAt(i,color([pink,cream,rose][i%3]))
  root.add(drift)
  return (t,p,b,phase)=>{
    tree.rotation.z=.04*sin(t*1.8)
    tree.rotation.x=.038*sin(t*1.1)+.04*p
    tassel.rotation.z=.17*sin(t*2.21)
    for(const [o,j] of blooms){
      const u=.5+.5*sin(phase*1.25+.94*j)
      o.scale.set(.85+.15*u,.85+.15*u,1.22-.38*u)
    }
    for(let i=0;i<drift.count;i++){
      const u=(.36*phase+.61803*i)%1
      const r=.099+.028*(i%5)
      const a=i*2.41+u*2.7
      transform.position.set(r*cos(a),.61-.323*u,r*sin(a)+u*.058)
      transform.rotation.set(u*8+i,t*2.8+i,u*5)
      transform.scale.setScalar(Math.min(1,u*8,(1-u)*8)*(b?1.31:1))
      transform.updateMatrix()
      drift.setMatrixAt(i,transform.matrix)
    }
    drift.instanceMatrix.needsUpdate=true
  }
}

function jadeMoon(root,a){
  const {wire,ball,patch}=a
  const white=0xfff5e2,blush=0xffb5af,deep=0x087464,mint=0x5ef0c6
  const moon=joint(root,'月宫 · 碧玉弦月',[.011,.494,.042])
  moon.rotation.y=.59
  // Closed, tapering crescent with a luminous inner rim and a narrow
  // golden vein. The circular section is flattened like a carved bangle.
  const edge=(u,v,d=0)=>{
    const theta=1.06+4.24*u
    const r=Math.max(.00045,.048*pow(sin(u*PI),.78))
    return V((.155+(r+d)*cos(v))*cos(theta),(.166+(r+d)*cos(v))*sin(theta),(.62*r+d)*sin(v))
  }
  patch(moon,52,16,(u,v)=>edge(u,v*TAU),(u,v)=>{
    const band=.46+.23*sin(PI*7*u)+.31*sin(PI*2*v-u*17)
    return mix(mix(deep,0x16b795,.43+.38*cos(TAU*v+1.5)),0xbbfff0,smooth(band,.05,1)*.77)
  },3)
  for(const v of [1.45,-1.45,PI]){
    const points=Array.from({length:29},(_,i)=>edge(i/28,v+.24*sin(i*.7),.0015))
    wire(moon,points,.0021,v===PI?mint:gild,v===PI?2:1,36)
  }
  for(let i=0;i<6;i++){
    const p=edge(.21+i*.107,-1.62,.002)
    ball(moon,p,.0056,gild,1,undefined,8)
  }
  const pendant=joint(moon,'流星',edge(0,0))
  wire(pendant,[[0,0,0],[0,-.051,0]],.0016,gild,1,3)
  ball(pendant,[0,-.055,0],.012,gild,1)
  ball(pendant,[0,-.089,0],[.011,.021,.012],0x78ffec,2)
  wire(pendant,[[0,-.04,0],[0,-.096,0]],.0016,gild,1,3)
  // The rabbit is asymmetrical: seated haunches, little forepaws,
  // individually hinged ears and a double-sided bell collar.
  const bunny=joint(root,'玉兔',[.02,.339,-.025])
  bunny.rotation.y=.44
  ball(bunny,[0,.058,.004],[.066,.085,.061],white,3,[.09,0,0],26)
  ball(bunny,[0,.048,.073],.034,white,3)
  for(const s of sides){
    ball(bunny,[s*.044,.027,.009],[.035,.043,.05],white,3)
    ball(bunny,[s*.043,.008,-.041],[.029,.022,.043],white,3)
    ball(bunny,[s*.04,.068,-.047],[.022,.041,.022],white,3,[-.34,0,-.42*s])
    wire(bunny,[[s*.064,.107,.018],[s*.047,.091,-.033],[0,.087,-.056]],.006,deep,3)
    wire(bunny,[[s*.064,.107,.018],[s*.051,.101,.042],[0,.097,.054]],.005,gild,1)
  }
  ball(bunny,[0,.079,-.062],.015,gild,1)
  ball(bunny,[0,.079,-.076],.0064,mint,2)
  const head=joint(bunny,'桂花玉兔',[0,.15,-.018])
  ball(head,[0,0,0],[.081,.073,.07],white,3,undefined,26)
  const ears=[]
  for(const s of sides){
    const ear=joint(head,'长耳',[s*.029,.044,.009])
    ears.push([s,ear])
    ball(ear,[0,.058,0],[.028,.079,.021],white,3)
    ball(ear,[0,.064,-.01],[.018,.061,.014],blush,3)
    ball(ear,[0,.096,.018],[.012,.021,.004],mint,3)
    ball(head,[s*.035,.003,-.062],[.011,.014,.008],ink,3)
    ball(head,[s*.038,.009,-.069],.0038,0xfeffff,2,undefined,8)
    ball(head,[s*.055,-.014,-.049],[.012,.006,.004],blush,0,[0,-s*.62,0])
    wire(head,[[0,-.016,-.07],[s*.005,-.021,-.069],[s*.011,-.018,-.068]],.0013,0x633032,0,5)
  }
  ball(head,[0,-.011,-.069],[.006,.004,.004],0xc45f65,3)
  for(let i=0;i<5;i++){
    const a=i*TAU/5
    ball(head,[.009*cos(a),.039+.009*sin(a),-.06],[.006,.007,.004],mint,3)
  }
  ball(head,[0,.04,-.064],.004,gild,1)
  for(const s of sides){
    const path=[[s*.018,.307,.01],[s*.108,.326,-.022],[s*.121,.361,-.049],[s*.096,.374,-.053],[s*.097,.352,-.047]]
    wire(root,path,u=>.019-.014*u,u=>mix(deep,mint,u),3,18,9)
    wire(root,path.map(([x,y,z])=>[x,y+.008,z-.01]),.002,gild,1,16)
  }
  return (t,p,b,phase)=>{
    head.rotation.y=.145*sin(t*1.72)
    head.rotation.z=.063*cos(t*1.26)
    pendant.rotation.z=.22*sin(phase*2.1)
    for(const [s,o] of ears){
      o.rotation.z=-s*(.24+.17*p+.075*sin(phase*2.65+s))
      o.rotation.x=.08+.18*p+.19*pow(.5+.5*sin(phase*3.9+s),9)
    }
    bunny.scale.y=1+.017*sin(t*2.2)
  }
}

function firebird(root,a){
  const {wire,ball,plume}=a
  const fire=0xff5910,blood=0xa60b20,scarlet=0xee2412,lemon=0xffd14f
  const bird=joint(root,'朱雀 · 赤金翎')
  const wings=[],tails=[],flames=[]
  ball(bird,[0,.393,.007],[.074,.08,.132],blood,3,[.32,0,0])
  const neck=[[0,.38,.04],[0,.409,-.046],[0,.483,-.1],[0,.511,-.146]]
  wire(bird,neck,u=>.054+.015*cos(PI*u),u=>mix(blood,fire,u),3,18,16)
  ball(bird,[0,.511,-.151],[.05,.05,.061],scarlet,3)
  for(const s of sides){
    ball(bird,[s*.038,.519,-.184],.012,gild,1)
    ball(bird,[s*.041,.519,-.187],.0085,ink,3)
    ball(bird,[s*.044,.521,-.191],.004,ivory,2,undefined,7)
    wire(bird,[[s*.022,.522,-.203],[s*.042,.534,-.172],[s*.049,.541,-.116]],u=>.007-.006*u,lemon)
    for(let j=0;j<4;j++){
      plume(bird,[[s*.024,.49-j*.022,-.146+j*.018],[s*.066,.471-j*.019,-.091+j*.025],[s*.072,.456-j*.024,-.026+j*.033]], [0,1,0],.018,j%2?blood:scarlet,j%2?lemon:fire)
    }
    plume(bird,[[s*.016,.539,-.157],[s*.041,.588,-.115],[s*.059,.608,-.046]], [1,0,0],.018,blood,lemon,fire,2)
    const wing=joint(bird,'焰翼',[s*.049,.415,-.046])
    wing.scale.set(.82,.85,1)
    wings.push([s,wing])
    // Three overlapping rows form the wrist coverts, primaries and
    // a line of smaller gold-tipped feathers along the leading edge.
    for(let i=0;i<9;i++){
      const u=i/8
      const from=[s*(.029+.04*(1-u)),.015+.048*(1-u),.082*u]
      const mid=[s*(.202-.134*u),.109-.081*u,.005+.172*u]
      const tip=[s*(.35-.26*u),.251-.18*u+.013*sin(3*PI*u),.029+.227*u]
      plume(wing,[from,mid,tip],[0,0,1],.036-.009*u,i%2?blood:scarlet,i%2?fire:lemon,i%3?gild:fire,i%3?1:2)
    }
    for(let i=0;i<7;i++){
      const u=i/6
      const tip=[s*(.235-.138*u),.185-.137*u,.019+.142*u]
      plume(wing,[[0,.021,-.011+.054*u],[s*(.104-.04*u),.114-.077*u,-.011+.083*u],tip],[0,0,1],.029,blood,i%2?gild:fire,lemon)
    }
    plume(wing,[[0,0,0],[s*.083,.103,-.036],[s*.176,.166,-.012],[s*.239,.222,.018]],[0,0,1],.029,fire,lemon,lemon,2)
    const blade=joint(wing,'流焰',[s*.229,.157,.018])
    flames.push(blade)
    // A forked tongue of fire flickers above the outermost primary.
    for(const sign of sides){
      const tip=[s*(.133+sign*.018),.093+sign*.025,.053-sign*.031]
      plume(blade,[[0,0,0],[s*.069,.032+.025*sign,sign*.012],tip],[0,0,1],.013,scarlet,fire,lemon,2)
    }
  }
  wire(bird,[[0,.511,-.189],[0,.502,-.226],[0,.474,-.245]],u=>.023*(1-u)+.001,gild,1,12,9)
  plume(bird,[[0,.534,-.161],[0,.579,-.119],[0,.633,-.061]],[1,0,0],.018,blood,lemon,lemon,2)
  for(let i=-2;i<=2;i++){
    const tail=joint(bird,'凤尾',[i*.018,.378,.087])
    tails.push([i,tail])
    const tip=[i*.064,.244-.048*Math.abs(i),.197-.01*Math.abs(i)]
    const face=plume(tail,[[0,0,0],[i*.028,.052,.121],[i*.057,.163-.04*Math.abs(i),.163],tip],[1,0,0],.032,blood,i%2?fire:lemon,lemon,2)
    // A pair of narrow inlaid gold eyes on each tail feather.
    for(const s of sides){
      const contour=Array.from({length:9},(_,j)=>face(.57+.33*j/8,s*.72*sin(j*PI/8)))
      wire(tail,contour,.00185,gild,1,10)
    }
  }
  return (t,p,b,phase)=>{
    for(const [s,w] of wings)w.rotation.z=s*(-.081+(.107+.089*p)*sin(phase*2.62))
    for(const [i,tail] of tails){
      tail.rotation.y=.081*sin(phase*2.68+i*.42)+i*.031*p
      tail.rotation.x=.077*sin(phase*2.23+i*.56)
    }
    for(const f of flames){f.visible=!!b;f.scale.setScalar(1.04+.12*sin(t*29))}
  }
}

const sculptures={crane:paperCrane,koi:brocadeKoi,sakura:blossomTree,jade:jadeMoon,phoenix:firebird}

export function buildElegance(root,skin){
  const sculpt=sculptures[skin.id]
  if(!sculpt)return ()=>{}
  const art=workshop(root,skin)
  const move=sculpt(root,art)
  art.finish()
  let phase=0
  function update(t,dt,throttle=0,boost=false){
    phase+=Math.min(.1,Math.max(0,dt))*(1+.8*throttle+(boost?.56:0))
    art.glow.color.setScalar((boost?2.52:1.23)+.19*sin(phase*3.1))
    move(t,throttle,boost,phase)
  }
  update(0,0)
  return update
}
