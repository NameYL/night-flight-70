import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// The Jincheng Cup • four scythe-shaped rotor blades inside a solar disk,
// chased wings, curled clouds, and a five-petalled hibiscus at the crown.
// Modelling units are millimetres. The outer transform belongs to World.
const PI=Math.PI,TAU=2*PI,V=T.Vector3,flat=[0,0,0],up=[PI/2,0,0]
const alloy=0,satin=1,lacquer=2,enamel=3,inlay=4,cut=5
const prizes=[
  [0xffb543,0x007c72,0x7affde],
  [0xc7dbfc,0x194cba,0x81eaff],
  [0xe58052,0x902438,0xffbc77],
  [0x6d829f,0x164955,0x6ddfd1]
]

// Camera-space strip boxes and large reflection cards. The polished ridges
// work without a floating-point environment map or a runtime PMREM pass.
function finish(){
  return new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{metal:{value:new T.Color()},stone:{value:new T.Color()},light:{value:new T.Color()},clock:{value:0},intensity:{value:1}},
    vertexShader:`
      attribute float surface;
      varying float code;
      varying vec3 nrm,eye,point;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        point=position*.001;
        nrm=normalMatrix*normal;
        eye=-p.xyz;
        code=surface;
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader:`
      uniform vec3 metal,stone,light;
      uniform float clock,intensity;
      varying float code;
      varying vec3 nrm,eye,point;
      float card(float x,float middle,float width){
        return 1.-smoothstep(width*.42,width,abs(x-middle));
      }
      void main(){
        vec3 N=normalize(nrm)*(gl_FrontFacing?1.:-1.);
        vec3 V=normalize(eye);
        vec3 R=reflect(-V,N);
        float F=pow(1.-clamp(dot(N,V),0.,1.),3.);
        float key=max(dot(N,vec3(-.42,.72,.55)),0.);
        float fill=max(dot(N,vec3(.76,.13,.63)),0.);
        float a=R.x+.26*R.y;
        float ceiling=smoothstep(.31,.91,R.y);
        float strip=card(a,-.61,.15)+card(a,.68,.095);
        float soft=card(R.y-.17*R.x,.23,.23);
        float bright=card(R.y,-.41,.058)+card(R.y,.8,.096);
        float rim=card(a,-.96,.063)+card(a,.95,.125);
        float glint=pow(max(dot(R,vec3(-.554,.577,.599)),0.),68.);
        float shine=1.48*strip+.22*soft+1.9*glint+.61*bright+.64*ceiling+.69*rim;
        vec3 color=metal*(.09+.25*key+.09*fill+shine);
        color+=mix(metal,vec3(1.),.63)*(.26*F+.096*shine*shine);
        if(code>.5 && code<1.5){
          color=metal*(.14+.5*key+.17*fill+.32*shine)+vec3(.051*shine+.12*F);
        }
        if(code>1.5 && code<3.5){
          vec3 base=code<2.5?vec3(.009,.014,.025):stone;
          color=base*(.43+.64*key+.22*fill+.29*shine)+vec3(.058*shine+.17*F);
          color+=light*.08*pow(rim,3.);
        }
        if(code>3.5 && code<4.5){
          float sweep=pow(max(cos(point.x*8.+point.y*6.-clock*2.35),0.),5.);
          color=light*(.67+sweep*.91);
        }
        if(code>4.5){
          color=mix(metal,vec3(1.),.14)*(.88+shine*.49)+vec3(F*.32);
        }
        if(code<1.5 || code>4.5){
          // One soft pass of a moving strip light over the raised engraving.
          float beam=fract(clock*.18+.21)*3.2-1.6;
          float gleam=card(point.x-.42*(point.y-.68),beam,.107);
          color*=intensity;
          color+=mix(metal,vec3(1.),.54)*gleam*(code>4.5 ? .36 : .15);
        }
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  })
}

function casting(parent,material){
  const parts=[]
  function place(geom,s,p=flat,r=flat){
    if(r!==flat)geom.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...r,'YXZ')))
    geom.translate(...p)
    geom.deleteAttribute('uv')
    geom.clearGroups()
    const n=geom.attributes.position.count
    if(!geom.index){
      const indices=new Uint16Array(n)
      for(let i=0;i<n;i++)indices[i]=i
      geom.setIndex(new T.BufferAttribute(indices,1))
    }
    if(!geom.attributes.surface)geom.setAttribute('surface',new T.BufferAttribute(new Float32Array(n).fill(s),1))
    parts.push(geom)
  }
  function band(s,points,p=flat,r=flat,sides=60){
    const g=new T.LatheGeometry(points.map(a=>new T.Vector2(...a)),sides)
    place(g,s,p,r)
  }
  function ring(s,p,r,t,axis=flat,n=r<140?48:64){
    place(new T.TorusGeometry(r,t,t<5?6:8,n),s,p,axis)
  }
  function box(s,p,sz,bevel=0,rot=flat){
    const g=bevel?new RoundedBoxGeometry(...sz,1,bevel):new T.BoxGeometry(...sz)
    place(g,s,p,rot)
  }
  function gem(s,p,r,n=12){
    place(new T.SphereGeometry(1,n,Math.ceil(n*.7)).scale(...r),s,p)
  }
  function line(s,pts,r,steps=16){
    const curve=new T.CatmullRomCurve3(pts.map(p=>new V(...p)))
    place(new T.TubeGeometry(curve,steps,r,6,false),s)
  }
  // Loft a folded, tapering cross-section on a 3D spline. Each chased
  // edge has independent normals, while the long faces shade smoothly.
  function leaf(points,width,thickness,s=alloy,steps=20){
    const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)))
    const profile=[[1,0],[.8,.61],[.15,1],[-.83,.59],[-1,0],[-.82,-.53],[.15,-.9],[.83,-.49]]
    const surfaces=[cut,s,s===enamel?enamel:satin,alloy,cut,s,satin,alloy]
    const vertices=[],indices=[],codes=[]
    for(let i=0;i<=steps;i++){
      const t=i/steps,center=path.getPointAt(t),axis=path.getTangentAt(t)
      const u=new V(-axis.y,axis.x,0).normalize(),v=new V().crossVectors(axis,u)
      const w=width(t),h=thickness(t)
      for(let j=0;j<profile.length;j++){
        const at=vertices.length/3
        for(let k=j;k<=j+1;k++){
          const [x,y]=profile[k%profile.length]
          const p=center.clone().addScaledVector(u,x*w).addScaledVector(v,y*h)
          vertices.push(p.x,p.y,p.z);codes.push(surfaces[j])
        }
        if(i)indices.push(at-16,at-15,at,at,at-15,at+1)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.setAttribute('surface',new T.Float32BufferAttribute(codes,1))
    g.setIndex(indices);g.computeVertexNormals()
    place(g,s)
  }
  function done(){
    const shape=mergeGeometries(parts,false)
    const mesh=new T.Mesh(shape,material)
    parent.add(mesh)
    parts.length=0
    return mesh
  }
  return {place,band,ring,box,gem,line,leaf,done}
}

function pedestal(k,parent){
  const {band,ring,box,gem}=k
  band(lacquer,[[0,0],[193,0],[217,7],[221,13],[221,20],[214,25],[184,32],
    [174,38],[160,111],[170,119],[171,128],[160,134],[0,135]],flat,flat,32)
  band(alloy,[[214,14],[224,15],[224,22],[213,28],[198,29],[182,36],[170,36]])
  ring(inlay,[0,35,0],183,2.6,up)
  band(alloy,[[156,106],[164,106],[175,115],[175,123],[170,129],[152,129]])
  band(satin,[[174,121],[177,122],[177,126],[171,129],[165,130]])
  band(lacquer,[[0,125],[163,125],[161,135],[142,143],[0,143]])
  band(alloy,[[129,138],[139,143],[135,149],[106,153],[102,163],[89,171],[60,178],[48,198],[46,251],[0,256]])
  ring(enamel,[0,161,0],101,6,up)
  ring(cut,[0,147,0],134,2.5,up)
  // Alternating bronze/basalt ridges resemble a knurled motor bell.
  for(let i=0;i<40;i++){
    const a=i*TAU/40
    box(i%5?lacquer:satin,[166*Math.sin(a),72,166*Math.cos(a)],[9,62,7],0,[-.18,a,.23])
  }
  for(const d of [-1,1]){
    box(alloy,[0,74,d*160],[251,79,30],7)
    box(lacquer,[0,74,d*175],[240,68,8],3)
    box(satin,[0,74,d*180],[220,59,3],1.4)
    box(lacquer,[0,74,d*182],[216,55,3],1.4)
    for(const x of [-1,1]){
      box(cut,[x*92,74,d*184],[12,12,3],0,[0,0,.7854])
      gem(enamel,[x*92,74,d*186],[4.5,4.5,3],8)
    }
  }
  // One tiny, local inscription texture. The central 70 is fully sculpted.
  if(typeof document==='undefined')return
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  if(!ctx)return
  canvas.width=448;canvas.height=128
  ctx.font='bold 104px "Songti SC","Noto Serif CJK SC","PingFang SC",serif'
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='white'
  Array.from('锦城杯').forEach((ch,i)=>ctx.fillText(ch,80+144*i,72))
  const tex=new T.CanvasTexture(canvas)
  tex.anisotropy=4
  const label=new T.MeshBasicMaterial({map:tex,color:0xfff6de,transparent:true,depthWrite:false})
  const plate=new T.PlaneGeometry(155,44)
  for(const d of [-1,1]){
    const name=new T.Mesh(plate,label)
    name.position.set(0,74,184*d)
    if(d<0)name.rotation.y=PI
    parent.add(name)
  }
  return label
}

const hubY=686
function wings(k){
  const {leaf,line,gem,ring}=k
  // The three openings on each side cut out feather tips in the silhouette.
  for(const d of [-1,1]){
    const p=points=>points.map(([x,y,z])=>[d*x,y,z])
    const blade=(pts,w,h,m,root=.23)=>leaf(p(pts),t=>1+w*(root*(1-t)+Math.sin(t*PI)**.73),t=>1+h*Math.pow(1-t,.54),m)
    blade([[14,187,-20],[69,260,-39],[190,359,-52],[300,514,-54],[377,680,-21],[426,835,4]],33,38,alloy)
    blade([[37,241,-16],[122,314,-31],[235,384,-24],[351,508,16],[438,665,55]],28,34,alloy)
    blade([[16,188,14],[56,262,20],[167,388,26],[242,575,21],[277,768,-10],[331,943,-45]],34,39,alloy,.62)
    blade([[21,179,20],[45,285,42],[113,397,60],[174,478,38],[215,584,16]],21,24,enamel,.51)
    // Bright inlaid stroke down the central feather and gold scrolls at the foot.
    line(inlay,p([[35,230,66],[78,302,64],[160,389,59],[218,497,54],[247,603,48],[271,740,14]]),3.4,24)
    line(alloy,p([[2,220,42],[38,281,46],[51,349,48],[100,375,65],[131,352,85],
      [122,320,83],[94,319,80],[92,339,80],[103,342,80]]),9,36)
    gem(cut,[104*d,342,80],[11,11,11])
    gem(enamel,[104*d,342,88],[7,7,6])
    line(enamel,p([[37,237,-60],[113,307,-82],[220,399,-78],[292,506,-84],[349,617,-69]]),5,20)
    line(satin,p([[35,237,-61],[102,295,-86],[175,352,-89],[241,420,-73],[330,550,-68],[390,717,-23]]),4,24)
    blade([[8,231,-25],[17,321,-28],[50,401,-21],[84,477,-9],[94,504,-5]],13,19,alloy,.66)
    line(enamel,p([[0,253,-30],[5,335,-25],[37,414,-22],[75,482,-19]]),6,14)
  }
  // A fluted collar gathers both wings around the cup stem.
  ring(alloy,[0,202,0],66,11,up)
  ring(inlay,[0,193,0],65,3.2,up)
  ring(satin,[0,181,0],75,6,up)
  for(let i=0;i<12;i++){
    const a=i*PI/6,x=Math.cos(a),z=Math.sin(a)
    const pt=(r,y)=>[x*r,y,z*r]
    line(i%3?alloy:satin,[pt(96,158),pt(73,182),pt(62,202),pt(53,240)],3.2,8)
  }
}

function numerals(k,d){
  // Italic block numerals with a true cut-out in the zero.
  const seven=[[-6,48],[-86,48],[-86,27],[-38,27],[-78,-46],[-47,-46],[-6,31]]
  const zero=[[23,48],[69,48],[84,32],[84,-30],[68,-46],[20,-46],[5,-31],[5,32]]
  const hole=[[35,28],[30,23],[30,-21],[35,-26],[53,-26],[58,-21],[58,23],[53,28]]
  const skew=arr=>arr.map(([x,y])=>new T.Vector2((x+y*.175)*.96,y))
  for(const contour of [seven,zero]){
    const shape=new T.Shape(skew(contour))
    if(contour===zero)shape.holes.push(new T.Path(skew(hole)))
    const g=new T.ExtrudeGeometry(shape,{depth:6,bevelThickness:2,bevelSize:1.8,bevelSegments:2})
    k.place(g,cut,[0,hubY,69*d],d<0?[0,PI,0]:flat)
  }
}

function wheel(k,spokes){
  const {ring,band,box,gem,leaf}=k,center=[0,hubY,0]
  // Endlessly rotating four-bladed impeller between fixed machined rings.
  ring(alloy,center,199,17)
  // Recessed bearings behind the propeller hold the hub clear of the rim.
  for(const d of [-1,1]){
    k.line(lacquer,[[0,hubY-107,-32],[d*32,hubY-136,-38],[d*60,hubY-169,-29],[d*70,hubY-191,0]],9,10)
    k.line(satin,[[0,hubY-109,-37],[d*32,hubY-136,-46],[d*60,hubY-168,-39],[d*70,hubY-193,-15]],4,10)
  }
  ring(inlay,center,181,3.6)
  ring(alloy,center,219,4)
  // Four bridge tabs anchor the slim outer lip to the rotor housing.
  for(const d of [-1,1]){
    ring(enamel,[0,hubY,d*13],199,7)
    ring(cut,[0,hubY,d*16],209,3.4)
    ring(satin,[0,hubY,d*16],189,3.4)
  }
  for(let i=0;i<48;i++){
    const a=i*TAU/48
    box(i%3?satin:cut,[199*Math.cos(a),hubY+199*Math.sin(a),0],[i%3?7:14,i%3?3:6,43],0,[0,0,a])
  }
  for(let i=0;i<4;i++){
    const a=i*PI*.5
    const rot=(x,y,z)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),z]
    const pt=(x,y,z)=>rot(x,y,z).map((v,j)=>j===1?v+hubY:v)
    gem(alloy,pt(0,205,0),[18,18,29],10)
    gem(inlay,pt(0,205,0),[9,9,31],10)
    const sweep=[[97,-12,0],[130,8,8],[129,74,15],[87,132,10],[29,171,0]]
    spokes.leaf(sweep.map(p=>rot(...p)),t=>1+31*(1-t)**.65,t=>3+13*(1-t),alloy)
    spokes.line(enamel,[[103,20,16],[114,64,28],[89,112,19],[60,147,14]].map(p=>rot(...p)),4,12)
  }
  band(alloy,[[0,-54],[94,-54],[114,-42],[122,-27],[122,27],[114,42],[94,54],[0,54]],center,up)
  for(const d of [-1,1]){
    band(lacquer,[[0,-12],[107,-12],[111,-5],[109,4],[97,8],[0,8]],[0,hubY,d*57],[d*PI*.5,0,0])
    ring(cut,[0,hubY,49*d],112,6)
    ring(enamel,[0,hubY,63*d],102,4)
    numerals(k,d)
  }
  // Five petals sit clear of the rotor; the same relief can be read from the back.
  for(let i=0;i<5;i++){
    const a=i*TAU/5
    const pt=(r,z)=>[r*Math.sin(a),932+r*Math.cos(a),z]
    leaf([pt(2,0),pt(34,16),pt(59,0)],t=>1+21*Math.sin(PI*t)**.72,t=>2+11*Math.sin(PI*t),alloy,12)
  }
  gem(enamel,[0,932,0],[21,21,27])
  gem(inlay,[0,932,0],[13,13,31])
}

export function createTrophy(){
  const root=new T.Group(),body=new T.Group(),impeller=new T.Group()
  root.name='锦城杯'
  root.add(body)
  body.scale.setScalar(.001)
  body.add(impeller)
  impeller.position.y=hubY
  const mat=finish(),base=casting(body,mat),spokes=casting(impeller,mat)
  const label=pedestal(base,body)
  wings(base)
  wheel(base,spokes)
  base.done()
  spokes.done()
  let previous=null
  function update(t=0,rank=1){
    const u=mat.uniforms
    if(rank!==previous){
      const [metal,stone,glow]=prizes[rank-1]||prizes[3]
      u.metal.value.set(metal)
      u.stone.value.set(stone)
      u.light.value.set(glow)
      u.intensity.value=[.54,.425,.59,.73][rank-1]||.73
      label?.color.copy(u.metal.value).lerp(u.light.value,.09).multiplyScalar(1.22)
      previous=rank
    }
    u.clock.value=t
    impeller.rotation.z=-.47*t
  }
  update(0)
  return {root,update}
}
