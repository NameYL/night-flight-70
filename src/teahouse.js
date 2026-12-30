import * as T from 'three'

// 浣花茶舫. One moored Jinjiang tea boat on the east quay. The group
// origin lies on the waterline, with the bow facing +Z and the river -X.
const X=46.2,Z=-4.6,PI=Math.PI,TAU=2*PI
const {cos,sin,abs,pow}=Math
const V=(...p)=>new T.Vector3(...p)
const sides=[-1,1]
const cache=new Map()
const rgb=c=>{
  if(Array.isArray(c))return c
  if(!cache.has(c))cache.set(c,new T.Color(c).toArray())
  return cache.get(c)
}
const tone=(c,k)=>rgb(c).map(x=>x*k)
const mix=(a,b,v)=>rgb(a).map((x,i)=>x+(rgb(b)[i]-x)*v)
const tea=0x803b2b,lacquer=0xab271b,wood=0x431e22,ink=0x17152a
const brass=0xc27f3a,gold=0xe2a049,teal=0x105451,blue=0x384b63,ivory=0xffe5b2
const lit=tone(0xffbb68,1.56),amber=tone(0xff831b,1.39),white=tone(0xffdfa3,1.77)

// A small handmade light atlas for silk shades, carved window frames,
// handrails, a river pennant and the tea room's gilded name plaque.
function enamel(){
  const c=document.createElement('canvas');c.width=c.height=1024
  const g=c.getContext('2d',{alpha:false})
  const fill=(x,y,w,h,s)=>{g.fillStyle=s;g.fillRect(x,y,w,h)}
  const rim=(x,y,w,h,s,k)=>{g.strokeStyle=s;g.lineWidth=k;g.strokeRect(x,y,w,h)}
  const draw=(ps,s,k)=>{
    g.beginPath();for(const [x,y] of ps)g.lineTo(x,y)
    g.strokeStyle=s;g.lineWidth=k;g.stroke()
  }
  const grad=list=>{
    const a=g.createLinearGradient(0,0,0,256)
    list.forEach((s,i)=>a.addColorStop(i/(list.length-1),s));return a
  }
  function words(str,x,y,size,s){
    g.textBaseline='middle';g.textAlign='center'
    g.font='bold '+size+'px "Kaiti SC",STKaiti,"Songti SC","Noto Serif CJK SC",serif'
    g.fillStyle=s;g.fillText(str,x,y)
  }
  for(let i=0;i<8;i++){
    g.save();g.translate(i%2*512,Math.floor(i/2)*256)
    g.beginPath();g.rect(0,0,512,256);g.clip()
    if(i===0){
      fill(0,0,512,256,grad(['#884222','#441f1a','#1b1421','#59211a']))
      rim(6,9,500,238,'#edb15f',9);rim(17,19,478,218,'#ffc87a',3)
      for(const x of [16,466])for(const y of [18,208])rim(x,y,30,30,'#ffa84f',4)
      g.save();g.translate(249,139);g.scale(.685,1)
      g.shadowBlur=15;g.shadowColor='#e97528'
      words('浣花茶舫',0,0,153,'#ffefbd')
      g.restore();fill(467,148,22,56,'#d3381b')
      words('锦',478,163,18,'#ffce84');words('江',478,185,18,'#ffce84')
    }else if(i===1){
      fill(0,0,512,256,grad(['#092933','#106360','#03333d']))
      for(let j=0;j<3;j++)for(let m=0;m<5;m++){
        const x=128*m+(j%2)*64,y=122+70*j
        for(let k=0;k<5;k++){
          g.beginPath();g.arc(x,y,57-9*k,PI,2*PI)
          g.strokeStyle=k===0?'#ffc274':'#bc8043';g.lineWidth=3.3;g.stroke()
        }
      }
      for(let j=0;j<3;j++)for(const y of [10,229])fill(0,y+j*7,512,3,'#e9a950')
    }else if(i===2||i===3){
      fill(0,0,512,256,grad(['#70281d','#f39d4d','#ffcb7e','#ffba56','#b6532c']))
      for(let k=0;k<22;k++)fill(k*24,0,2,256,'#40232933')
      for(let k=0;k<17;k++)fill(0,k*16,512,2,'#52261c33')
      // Bamboo leaves or the silhouette of a teahouse counter.
      if(i===2){
        for(let j=0;j<4;j++){
          const x=70+j*116
          const stem=(h)=>x+31*cos(h*.009+j*2)
          for(let y=294;y>0;y-=43){
            draw([[stem(y),y],[stem(y-40),y-40]],'#523424b2',6)
            for(let m=0;m<4;m++){
              g.save();g.translate(stem(y-41),y-41)
              g.rotate(m*1.7+cos(y+j))
              g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(27,-14,56,5)
              g.quadraticCurveTo(21,4,0,0);g.fillStyle='#63331b81';g.fill();g.restore()
            }
          }
        }
      }else{
        fill(0,185,512,11,'#5e271a')
        for(const x of [52,99,284,334,391]){
          g.beginPath();g.ellipse(x,171,17,16,0,0,TAU);g.fillStyle='#4b241d';g.fill()
          fill(x-12,154,24,4,'#47271e');fill(x-4,150,8,5,'#43221c')
          draw([[x-9,163],[x-35,159],[x-10,175]],'#4a271f',6)
        }
      }
      for(let j=0;j<4;j++){
        const x=j*128
        fill(x,0,6,256,'#40222a')
        for(const y of [0,201]){
          rim(x+5,y+3,114,49,'#4f2726',5)
          for(const k of [0,1,2])rim(x+12+35*k,y+13,26,25,'#4c2018',3)
        }
        if(i===3)for(const k of [1,2,3])fill(x+k*32,55,3,148,'#471c1b')
        else draw([[x+5,127],[x+64,56],[x+122,127],[x+64,199],[x+5,127]],'#522425',4)
      }
      rim(3,2,506,252,'#541f1e',6)
    }else if(i===4){
      fill(0,0,512,256,grad(['#150e21','#32283c','#805036','#33242e']))
      for(let i=0;i<28;i++){
        fill(i*19,0,3,256,'#301926')
        fill(4+i*19,0,2,256,'#986344')
      }
    }else if(i===5){
      fill(0,0,512,256,grad(['#91041c','#ff3209','#ff992e','#ff310e','#b50811']))
      for(let i=0;i<24;i++){
        fill(i*512/24,0,2,256,'#68182788')
        fill(i*512/24+4,0,1,256,'#ffc467')
      }
      for(const y of [16,26,225,235])fill(0,y,512,3,'#ffbb77')
      for(const x of [88,257,428]){
        g.save();g.translate(x,130);g.scale(.52,1)
        g.beginPath();g.arc(0,0,68,0,TAU);g.strokeStyle='#ffec9d';g.lineWidth=3;g.stroke()
        words('锦',0,3,89,'#601b19');g.restore()
      }
    }else if(i===6){
      fill(0,0,512,256,grad(['#0b1728','#293743','#425467','#172034']))
      for(let j=0;j<32;j++){
        fill(j*16,0,4,256,'#0d192c');fill(j*16+5,0,2,256,'#667085')
        for(let k=0;k<9;k++)fill(j*16,33*k,16,2,'#1a2437')
      }
    }else{
      fill(0,0,512,256,grad(['#e66c29','#ffcd76','#ea863f']))
      rim(8,7,496,242,'#972614',10)
      g.save();g.translate(255,127);g.scale(1.79,1)
      words('茶',0,7,195,'#381422');g.restore()
    }
    g.restore()
  }
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2
  return tex
}

// Local-coordinate lofts. No textures, materials or per-frame matrices
// are allocated per spindle, lamp, carved rafter or chair.
class Joinery {
  constructor(){this.p=[];this.c=[];this.t=[];this.st=[];this.ix=[]}
  append(p,c,t,u,v){
    this.p.push(...p);this.c.push(...rgb(c));this.t.push(t);this.st.push(u,v)
  }
  panel(a,b,c,d,hue,t=-1,upper=hue){
    const i=this.t.length
    this.append(a,hue,t,0,0);this.append(b,hue,t,1,0)
    this.append(c,upper,t,1,1);this.append(d,upper,t,0,1)
    this.ix.push(i,i+1,i+2,i,i+2,i+3)
  }
  patch(n,m,point,hue,t=-1){
    const k=this.t.length
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const u=i/n,v=j/m
      this.append(point(u,v),typeof hue==='function'?hue(u,v):hue,t,u,v)
      if(i<n&&j<m){
        const a=k+i*(m+1)+j
        this.ix.push(a,a+m+1,a+1,a+1,a+m+1,a+m+2)
      }
    }
  }
  box(x,y,z,w,h,d,c){
    const l=x-w/2,r=x+w/2,b=y-h/2,f=y+h/2,p=z+d/2,q=z-d/2
    for(const i of sides){
      const a=i>0?l:r,e=i>0?r:l,s=i>0?p:q,u=i>0?q:p
      this.panel([a,b,s],[e,b,s],[e,f,s],[a,f,s],tone(c,.61),-1,tone(c,.87))
      this.panel([a,b,s],[a,b,u],[a,f,u],[a,f,s],tone(c,.71),-1,c)
    }
    this.panel([l,f,p],[r,f,p],[r,f,q],[l,f,q],tone(c,1.1))
    this.panel([l,b,p],[r,b,p],[r,b,q],[l,b,q],tone(c,.38))
  }
  tube(path,r,hue,n=9,k=5){
    const line=new T.CatmullRomCurve3(path.map(p=>V(...p)))
    const frames=line.computeFrenetFrames(n,false),points=line.getSpacedPoints(n)
    this.patch(n,k,(u,v)=>{
      const i=Math.round(n*u),a=v*TAU,rad=typeof r==='number'?r:r(u)
      return points[i].clone().addScaledVector(frames.normals[i],rad*cos(a)).addScaledVector(frames.binormals[i],rad*sin(a)).toArray()
    },hue)
  }
  lathe(x,y,z,profile,col,n=12,t=-1){
    const k=profile.length-1
    this.patch(n,k,(u,v)=>{
      const [r,h]=profile[Math.round(k*v)]
      return [x-r*cos(u*TAU),y+h,z+r*sin(u*TAU)]
    },(u,v)=>tone(col,.77+.21*sin(u*TAU+.36)+.12*v),t)
  }
  ball(x,y,z,r,c){
    this.lathe(x,y,z,[[0,-r],[r*.73,-r*.71],[r,0],[r*.73,r*.71],[0,r]],c,9)
  }
  mesh(material,name){
    const g=new T.BufferGeometry()
    for(const [key,data,k] of [['position',this.p,3],['ink',this.c,3],['tile',this.t,1],['uv',this.st,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,k))
    g.setIndex(this.ix);g.computeBoundingSphere()
    const m=new T.Mesh(g,material)
    m.name=name;return m
  }
}

function sailSilk(clock){
  return new T.ShaderMaterial({
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),tex:{value:enamel()},t:clock},
    side:T.DoubleSide,fog:true,
    vertexShader:`
      #include <fog_pars_vertex>
      attribute vec3 ink;
      attribute float tile;
      varying vec2 st;
      varying vec3 vTint;
      varying float style;
      uniform float t;
      void main(){
        vec3 p=position;
        st=uv;vTint=ink;style=tile;
        if(tile>6.5){
          p.z+=.19*uv.x*(1.-uv.y*.89)*sin(t*4.81+uv.x*7.+uv.y*2.);
          p.y+=.055*uv.x*(1.-uv.y*.81)*cos(t*4.+uv.y*1.5+uv.x*6.);
        }
        if(tile>4.5&&tile<5.5)vTint*=.95+.094*sin(t*2.64+p.z*1.77);
        if(tile>1.5&&tile<3.5)vTint*=.98+.057*sin(t*1.82+p.z*2.);
        vec4 mvPosition=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader:`
      #include <fog_pars_fragment>
      varying vec2 st;
      varying vec3 vTint;
      varying float style;
      uniform sampler2D tex;
      void main(){
        vec3 c=vTint;
        if(style>-.5){
          float id=floor(.5+style);
          vec2 tile=vec2(mod(id,2.),3.-floor(id*.5));
          vec2 offset=(tile+mix(vec2(.006,.011),vec2(.994,.989),st))*vec2(.5,.25);
          c*=texture2D(tex,offset).rgb;
        }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  })
}

function lantern(b,x,y,z,r){
  b.lathe(x,y,z,[[.51*r,-1.03*r],[.86*r,-.67*r],[r,0],[.86*r,.67*r],[.51*r,1.03*r]],[1.78,1.37,.82],14,5)
  for(const s of sides)b.lathe(x,y+s*r*1.02,z,[[r*.56,-.041],[r*.54,.04],[0,.04]],gold)
  b.box(x,y-1.42*r,z,.083,.73*r,.086,lacquer)
  b.box(x,y-1.22*r,z,.105,.053,.105,amber)
}

// A shallow flared hull, with gunwales following the sheer line. The
// upward turn of the stem is independent of the arc of the gunwales.
function launch(b,hit){
  const curve=(v,h,d=0)=>{
    const w=(v<0?2.48:2.81)*pow(abs(v),4.45)
    const rise=pow(abs(v),4.23)
    return [(3.03-w)*(.71+.29*h)+d,-.22+1.62*h+rise*.88*h,v*(11.72+h*1.1)]
  }
  for(const s of sides){
    const P=(u,h,d)=>{const [x,y,z]=curve(2*u-1,h,d);return [s*x,y,z]}
    b.patch(38,8,(u,v)=>P(u,v),(_,v)=>mix(0x08101f,0x713121,v))
    for(let j=0;j<8;j++)b.patch(6,2,(u,v)=>P((j+u)/8,.37+.47*v,.024),[1.04,.92,.77],1)
    for(const [h,k,c] of [[.27,.075,amber],[.37,.029,gold],[.84,.027,gold],[.91,.08,lacquer],[.991,.043,lit]]){
      b.patch(32,1,(u,v)=>P(u,h+k*v,.051),c)
    }
    b.patch(40,1,(u,v)=>{
      const a=P(u,1,.061);a[0]*=v
      return a
    },(u,v)=>mix(0x482220,0x8e5131,v))
    for(let j=1;j<22;j++){
      const a=P(j/22,1.006),q=[0,a[1],a[2]]
      b.tube([a,q],.016,gold,1,3)
    }
    for(const h of [.38,.92])b.patch(34,1,(u,v)=>{
      const a=P(u*.96+.02,1,-.028)
      a[1]+=h+v*.093
      return a
    },h>.8?gold:wood)
    for(let j=0;j<=24;j++){
      const [x,y,z]=P(j/25+.02,1,-.03)
      b.box(x,y+.52,z,.105,1.02,.102,tea)
      b.box(x,y+1.02,z,.15,.069,.147,brass)
      if(j%3===0)b.ball(x,y+1.11,z,.086,lit)
    }
    for(const end of sides){
      const a=P(end===1?1:0,1)
      const p=[s*.07,3.14,end*13.09]
      b.tube([P(end===1?.922:.078,.97),a,p,[s*.04,3.38,end*12.65]],.12,tea)
      b.tube([P(end===1?.945:.055,.999),a,p,[s*.04,3.38,end*12.65]],.043,lit)
    }
  }
  // Carved transoms and mooring fenders.
  for(const s of sides){
    const z=s*12.51,w=s===1?.91:1.46
    const stem=(v,t)=>{const [x,y,d]=curve(s,v,.056);return [x*t,y,d]}
    b.patch(2,8,(u,v)=>stem(v,2*u-1),(_,v)=>mix(ink,tea,v))
    for(const u of sides)b.tube([stem(.043,u),stem(.95,u),[0,2.36,s*12.8]],.047,gold,4)
    b.tube([stem(.01,0),stem(.88,0),[0,2.41,s*12.87]],.094,lacquer,4)
    b.box(0,2.34,z+s*.062,w+.09,.12,.5,gold)
    b.ball(0,3.31,z+s*.32,.137,white)
    for(const u of sides){
      const f=u*3.11,d=s*5.19
      b.tube([[u*2.94,2.36,d],[f,1.55,d],[f,1.15,d]],.037,0xd69655,4)
      b.tube(Array.from({length:18},(_,i)=>[f,.83+.313*cos(TAU*i/17),d+.313*sin(TAU*i/17)]),.094,ink,18,6)
    }
  }
  hit(0,1.24,0,6.53,3.18,15.94)
  for(const d of sides){
    hit(0,1.44,d*9.04,5.65,3.15,2.65)
    hit(0,1.49,d*11.01,4.13,3.43,2.03)
    hit(0,1.67,d*12.56,2.31,3.87,1.61)
  }
}

function eave(b,y,z,w,d,h){
  function panel(u,v,k=0){
    const span=2*u-1,r=abs(v)
    const lift=.68*pow(abs(span),4)*(.26+.78*r)+.13*pow(abs(span),6)
    return [v*w/2,y+k+h*(lift+pow(Math.max(0,1-r),1.72)),z+span*d/2*(.79+.21*r)]
  }
  const n=d>9?30:18
  for(const s of sides){
    b.patch(n,7,(u,v)=>panel(u,s*v),[1.29,1.26,1.4],6)
    b.patch(n,4,(u,v)=>panel(u,s*v,-.175),(_,v)=>mix(0x361928,0x8a3020,v))
    b.patch(n,1,(u,v)=>panel(u,s,-.18*v),0x932518)
    b.patch(n,1,(u,v)=>panel(u,1.007*s,-.077*v),lit)
    b.patch(n,1,(u,v)=>panel(u,1.011*s,-.14-.042*v),gold)
    for(let j=0;j<=n;j++){
      const at=panel(j/n,s,-.238)
      b.box(...at,.39,.112,.09,j%3?tea:brass)
    }
    const end=s>0?1:0
    b.patch(14,1,(u,v)=>panel(end,u*2-1,-.18*v),gold)
    // Painted triangular tympanum below each swept gable.
    const face=z+d*.374*s
    b.panel([-w*.36,y-.1,face],[w*.36,y-.1,face],[.07,y+h,face],[-.07,y+h,face],wood,-1,teal)
    for(const side of sides)b.tube([[w*.307*side,y-.03,face+s*.03],[0,y+.85*h,face+s*.03]],.037,brass,1)
    b.ball(0,y+.26*h,face+s*.039,.13,gold)
    const p=panel(end,0,.09)
    b.tube([p,[0,p[1]+.06,p[2]+s*.38],[0,p[1]+.54,p[2]+s*.49],[0,p[1]+.53,p[2]+s*.29]],u=>.114-u*.089,amber,9)
  }
  b.patch(21,1,(u,v)=>panel(u,0,v*.104),gold)
}

function cabin(b,hit){
  const z=-1.19
  b.box(0,1.53,z,4.71,.21,12.25,tea)
  b.box(0,4.62,z,5.09,.51,12.89,wood)
  b.box(0,5.03,z,5.64,.38,13.76,wood)
  for(const s of sides){
    const x=s*2.22
    b.box(x,1.94,z,.14,1.04,12.37,wood)
    for(let j=0;j<6;j++){
      const p=z-6+j*2
      // The river-facing inscription and window are read left-to-right
      // when looking toward the bank.
      const l=s>0?p+2:p,r=s>0?p:p+2
      b.panel([x,2.26,l],[x,2.26,r],[x,4.48,r],[x,4.48,l],[.85,.72,.67],j%2?3:2)
      for(const a of [2.35,4.21])b.box(x,a,p+1,.16,.079,2.1,brass)
      b.box(x+s*.044,3.28,p+1,.083,2.18,.05,0x331a1d)
    }
    for(let j=0;j<=6;j++){
      const p=z-6+j*2
      b.box(x,3.18,p,.19,3.43,.204,lacquer)
      b.box(x,4.42,p,.29,.14,.27,brass)
      b.box(x,4.64,p,.56,.26,.43,teal)
      b.box(x,4.79,p,.76,.11,.49,gold)
    }
    for(const y of [1.71,2.12,4.43,4.93])b.box(x,y,z,.29,.061,12.53,y>4?amber:gold)
    const p=z+s*6.04
    for(const u of sides){
      const l=u>0?.69:-2.18,r=l+1.47
      b.panel([l,2.06,p],[r,2.06,p],[r,4.52,p],[l,4.52,p],[1.14,.94,.85],2)
      b.box(u*1.51,1.86,p,1.67,.49,.18,tea)
      b.box(u*.72,3.11,p,.24,3.16,.27,wood)
      b.box(u*1.62,4.37,p,.97,.081,.26,brass)
    }
    b.box(0,3.06,p,1.4,3.03,.15,0x56161c)
    for(const u of sides){
      b.box(u*.32,3.51,p+s*.093,.49,1.17,.084,0x9d5b2c)
      b.box(u*.29,3.39,p+s*.141,.064,1.48,.067,gold)
      b.ball(u*.29,3.13,p+s*.198,.067,lit)
    }
    b.box(0,4.57,p+s*.12,4.67,.25,.41,teal)
    b.box(0,4.73,p+s*.12,4.73,.045,.45,lit)
    for(let i=0;i<6;i++){
      const q=z-5+i*2
      b.box(s*3.04,4.78,q,.04,.66,.04,brass)
      lantern(b,s*3.04,4.24,q,.31)
    }
    for(const u of sides){
      b.box(u*2.49,4.82,z+6.67*s,.05,.77,.05,brass)
      lantern(b,u*2.49,4.28,z+6.67*s,.382)
    }
    // The secondary lantern clerestory carries the long signboard.
    b.box(s*1.84,6.46,z,.21,1.73,6.37,tea)
    b.box(s*1.95,6.62,z,.26,1.12,5.47,ink)
    const q=s*2.095
    b.panel([q,6.12,z+2.64*s],[q,6.12,z-2.64*s],[q,7.12,z-2.64*s],[q,7.12,z+2.64*s],[1.31,1.14,1],0)
    b.box(0,6.23,z+s*3.24,3.91,1.58,.22,teal)
    for(const x of [-1.63,-.55,.55,1.63])b.box(x,6.52,z+s*3.37,.12,1.35,.14,gold)
    for(const x of [-1.03,0,1.03])b.box(x,6.55,z+s*3.36,.91,.63,.095,0xd25c29)
    for(const y of [5.97,7.18]){
      b.box(s*1.99,y,z,.33,.084,6.74,lit)
      b.box(0,y,z+s*3.31,4.16,.087,.31,brass)
    }
  }
  eave(b,5.31,z,7.32,15.63,1.29)
  b.box(0,7.23,z,4.45,.26,6.98,wood)
  eave(b,7.45,z,5.6,8.71,1.12)
  b.lathe(0,8.54,z,[[.28,0],[.14,.12],[.21,.18],[.22,.26],[.11,.29],[.014,.72]],gold)
  hit(0,3.11,z,4.79,3.65,12.47)
  hit(0,4.47,z,7.02,2.08,14.26)
  hit(0,5.83,z,7.94,1.97,15.97)
  hit(0,6.83,z,4.37,1.71,6.98)
  hit(0,6.81,z,1.95,.59,12.97)
  hit(0,8.02,z,6.35,1.86,8.98)
  for(const s of sides){
    hit(0,7.04,z+s*6.31,1.45,1.67,1.33)
    hit(0,8.99,z+s*3.71,1.23,1.47,1.09)
  }
  hit(0,8.94,z,.68,1.09,.79)
}

function dock(b,hit){
  // Fixed quay timbers, independent of the boat's small heave.
  b.box(4.08,.77,-.58,1.28,.32,22.29,wood)
  for(let i=0;i<56;i++)b.box(4.08,.956,10.31-.395*i,1.31,.11,.364,i%2?0x745042:0x654034)
  for(const z of [-11.47,-8.71,-3.2,2.32,7.12,10.34]){
    b.lathe(4.22,0,z,[[.19,-.09],[.19,1.51],[.23,1.64],[0,1.65]],0x6a432d)
    b.box(4.22,1.49,z,.49,.12,.49,brass)
    b.box(4.22,1.62,z,.41,.12,.41,lit)
  }
  for(const [z,d] of [[-9.68,-11.47],[8.92,10.34]]){
    b.tube([[2.34,2.48,z],[3.48,1.42,(z+d)*.5],[4.18,1.44,d]],.051,0xb7936a)
    b.tube([[2.35,2.48,z],[3.62,1.22,z],[4.19,1.38,z>0?7.12:-8.71]],.036,0xcd9861)
    hit(3.28,1.78,z,2.19,1.71,3.64)
  }
  b.box(3.64,1.36,5.78,1.96,.28,1.79,0x997042)
  hit(4.08,.87,-.58,1.32,1.84,22.39)
}

function verandah(b,hit){
  // Steam rises from a lidded gaiwan and a long-spouted brass kettle.
  const z=7.97
  b.lathe(0,1.59,z,[[.36,-.164],[.28,.13],[.15,.22],[.135,.58],[.49,.67],[.71,.72],[.71,.8],[0,.8]],0xb16635,22)
  for(const u of sides){
    const x=u*1.22
    for(const a of sides)for(const k of sides){
      const xx=x+a*.229,d=z+.24*k
      b.tube([[xx,1.44,d],[xx,2.15,d],[xx,2.37,d]],.038,brass,3)
      if(a===u)b.tube([[xx,2.03,d],[xx+u*.114,2.65,d],[xx+u*.139,2.85,d]],.041,brass,4)
    }
    for(let j=0;j<8;j++)b.box(x,2.06,z-.239+j*.068,.551,.077,.053,0xd4853d)
    b.box(x+u*.369,2.79,z,.08,.15,.55,brass)
    for(let j=0;j<3;j++)b.box(x+u*.318,2.36,z-.175+j*.175,.064,.57,.059,0x8b4825)
    const cup=0xaac9bc
    b.lathe(u*.44,2.39,z+.11,[[.14,0],[.15,.021],[.05,.03],[.058,.054],[.117,.146],[.107,.153],[.056,.174],[.024,.18],[.023,.201],[0,.202]],cup,12)
    b.lathe(u*.44,2.39,z+.11,[[.114,.148],[.109,.163]],0x336588,12)
  }
  b.lathe(0,2.39,z-.16,[[.09,0],[.165,.07],[.17,.22],[.113,.28],[.13,.3],[.04,.337],[.043,.38],[0,.386]],gold,16)
  b.tube([[.12,2.61,z-.16],[.24,2.62,z-.16],[.28,2.54,z-.16],[.13,2.47,z-.16]],.022,wood)
  b.tube([[-.14,2.52,z-.16],[-.22,2.55,z-.16],[-.48,2.79,z-.16]],u=>.032-.021*u,gold)
  hit(0,2.34,z,3.21,1.41,1.42)
  // The pennant ripples in the vertex shader around the fixed luff.
  b.lathe(-1.74,1.56,8.89,[[.12,0],[.11,.22],[.064,.26],[.055,4.9],[0,4.9]],tea)
  b.ball(-1.74,6.46,8.89,.115,amber)
  b.tube([[-1.77,6.22,8.85],[-.52,6.22,10]],.037,gold,2)
  b.patch(14,4,(u,v)=>[-1.71+1.08*u,4.36+1.8*v,8.87+.99*u],[1.21,.96,.72],7)
  hit(-1.16,5.37,9.39,1.46,2.42,1.56)
  hit(-1.74,3.59,8.89,.22,4.12,.22)
}

function steam(clock){
  const geometry=new T.BufferGeometry()
  const coords=[]
  for(let i=0;i<27;i++)coords.push(i/27,(i%3)-1,(i*13)%17)
  geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  const material=new T.ShaderMaterial({
    uniforms:{t:clock},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float t;
      varying float fade;
      void main(){
        float u=fract(position.x+t*.37);
        float k=position.y;
        vec3 p=vec3(k*.44,2.585+.66*u,8.08);
        if(k==0.)p+=vec3(-.48,.205,-.27);
        p.x+=.13*sin(t*2.8-u*5.+k)*u+.18*u*u;
        p.z+=.093*cos(position.z+t)*u;
        vec4 q=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*q;
        gl_PointSize=clamp((45.+141.*u)/max(.1,-q.z),1.,73.);
        fade=sin(u*3.14159)*.17*(1.-smoothstep(8.,36.,-q.z));
      }`,
    fragmentShader:`
      varying float fade;
      void main(){
        float smoke=1.-smoothstep(.0,.5,distance(vec2(.5),gl_PointCoord));
        gl_FragColor=vec4(.99,.89,.71,smoke*fade);
      }`
  })
  const vapor=new T.Points(geometry,material)
  vapor.name='茶烟';vapor.frustumCulled=false
  return vapor
}

function waterline(clock,wet){
  const geo=new T.PlaneGeometry(16,32).rotateX(-PI*.5)
  const mat=new T.ShaderMaterial({
    uniforms:{t:clock,wet},transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 at;
      void main(){at=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 at;
      uniform float t,wet;
      void main(){
        // Only the boat's contact shadow and lamp spill are drawn here.
        // Its actual reflection comes from Cinema's planar river camera.
        float halfW=2.44*(1.-pow(min(1.,abs(at.y)/13.),4.));
        float d=length(vec2(max(0.,abs(at.x)-halfW),max(0.,abs(at.y)-12.4)));
        float wave=.13*sin(at.y*2.45+t)+.085*cos(1.43*t-at.y*4.72);
        float shadow=(1.-smoothstep(0.,1.62,d+wave))*.81;
        float a=fract(d*.73-t*.31+wave);
        float rim=(1.-smoothstep(.015,.084,abs(a-.51)))*(1.-smoothstep(.63,3.93,d));
        float solar=.54+.43*cos((at.y-1.82)*3.1416+wave);
        float glow=solar*exp(-.43*(d-1.31)*(d-1.31))*(1.-smoothstep(6.,9.,abs(at.y+1.19)));
        vec3 light=vec3(.004,.008,.019)+vec3(.53,.094,.012)*glow+vec3(.18,.09,.06)*rim;
        float alpha=shadow+(.14+.07*wet)*glow+.32*rim;
        gl_FragColor=vec4(light,min(.87,alpha));
      }`
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.name='浣花 · 泊船水痕';mesh.position.y=.027
  return mesh
}

export function createTeahouse(scene,box){
  const clock={value:0},wet={value:0},mat=sailSilk(clock)
  const hit=(x,y,z,w,h,d)=>box(x+X,y,z+Z,w,h,d,'boat')
  const mooring=new T.Group()
  mooring.name='锦江 · 浣花茶舫'
  mooring.position.set(X,0,Z);scene.add(mooring)
  const deck=new T.Group()
  mooring.add(deck)
  const craft=new Joinery(),pier=new Joinery()
  launch(craft,hit);cabin(craft,hit);verandah(craft,hit)
  dock(pier,hit)
  const vapor=steam(clock)
  deck.add(craft.mesh(mat,'浣花 · 双檐画舫'),vapor)
  mooring.add(pier.mesh(mat,'浣花 · 系泊浮桥'),waterline(clock,wet))
  return {
    update(t,dt,camera,weather,sky){
      const p=camera.position
      const d=(p.x-X)**2+p.y**2+(p.z-Z)**2
      mooring.visible=d<275*275
      if(!mooring.visible)return
      vapor.visible=d<40*40
      clock.value=t;wet.value=sky?.rain??+(weather==='rain')
      const m=1+.34*wet.value
      deck.position.y=m*(.058*sin(t*1.38)+.018*cos(t*.72))
      deck.rotation.x=.0065*m*cos(t*.99)
      deck.rotation.z=.013*m*sin(t*1.41)
    }
  }
}
