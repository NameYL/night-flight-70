import * as T from 'three'

// Small street vignettes. The metre-scale rig faces -Z. Each articulated
// part is in joint-local space and rides an affine pose from a shared map.
// Nobody participates in flight physics or the race's collision grid.
const {sin,cos,sqrt,abs,min,max,PI,hypot}=Math,TAU=PI*2
const sides=[-1,1]
const sat=x=>max(0,min(1,x))
const smooth=u=>(u=sat(u),u*u*(3-2*u))
const mix=(a,b,u)=>a+(b-a)*u
const tint=new Map()
function rgb(value){
  if(Array.isArray(value))return value
  if(!tint.has(value))tint.set(value,new T.Color(value).toArray())
  return tint.get(value)
}
const white=0xffffff,hair=0x241d2a,sole=0xede8df,brass=0xeda94e
const COAT=1,PANTS=2,SKIN=3,TRIM=4,SHADE=5,LIGHT=6
const CAP=1,BUN=2,PACK=3,SCARF=4,STRIPE=5
const hips=0,spine=1,head=2,umbrella=13,stick=14,object=15
const width=53,limit=64
const TOP=.432,SHIN=.431,ARM=.305,FORE=.247

// Axial profiles give the garments, shoes and face a real silhouette.
// The two models share joints, so changing LOD never changes the gait.
class Tailor{
  xyz=[];colors=[];kind=[];index=[]
  bone=0;wardrobe=0
  constructor(detail){this.near=detail}
  patch(n,m,P,c,channel=0){
    const k=this.xyz.length/3
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const u=i/n,v=j/m
      this.xyz.push(...P(u,v))
      this.colors.push(...rgb(typeof c==='function'?c(u,v):c))
      this.kind.push(this.bone,channel,this.wardrobe)
      if(i<n&&j<m){
        const a=k+i*(m+1)+j
        this.index.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1)
      }
    }
  }
  // [height, half-width, half-depth, fore-aft shift, lateral shift]
  cut(profile,c,channel=0,n=12){
    const m=profile.length-1
    this.patch(this.near?n:6,m,(u,v)=>{
      const [y,x,z=x,dz=0,dx=0]=profile[Math.round(v*m)]
      return [dx+sin(TAU*u)*x,y,dz-cos(TAU*u)*z]
    },c,channel)
  }
  oval(x,y,z,rx,ry,rz,c,channel=0,n=8,m=5){
    this.patch(this.near?n:5,this.near?m:3,(u,v)=>{
      const a=TAU*u,b=PI*v
      return [x+rx*sin(a)*sin(b),y-ry*cos(b),z-rz*cos(a)*sin(b)]
    },c,channel)
  }
  strap(pts,w,c,channel=0,axis=0){
    this.patch(pts.length-1,1,(u,v)=>{
      const p=[...pts[Math.round(u*(pts.length-1))]]
      p[axis]+=(v-.5)*w;return p
    },c,channel)
  }
  mesh(){
    const g=new T.BufferGeometry()
    const attr=(key,data,n)=>g.setAttribute(key,new T.Float32BufferAttribute(data,n))
    attr('position',this.xyz,3);attr('paint',this.colors,3);attr('part',this.kind,3)
    g.setIndex(this.index);g.computeVertexNormals()
    g.setAttribute('row',new T.InstancedBufferAttribute(new Float32Array(limit),1).setUsage(T.DynamicDrawUsage))
    return g
  }
}

function portrait(b){
  b.bone=head
  // Sloped jaw, cheeks, shallow sockets and swept fringe. Head pivot sits
  // just above the collar. The small features are omitted in the far rig.
  b.cut(b.near?[
    [.015,.012,.026,-.052],[.028,.046,.059,-.041],[.064,.071,.085,-.018],
    [.104,.086,.097,-.007],[.149,.081,.093,-.006],[.188,.086,.093],
    [.226,.069,.08],[.251,.012,.021]
  ]:[[.018,.027,.055,-.039],[.089,.086,.103],[.184,.089,.101],[.237,.038,.052]],white,SKIN,16)
  b.patch(b.near?16:7,b.near?7:3,(u,v)=>{
    const a=u*TAU,fore=.5+.5*cos(a)
    const arc=(1-v)*(2.41-.98*fore*fore+.15*sin(3*a+.6))
    return [.096*sin(a)*sin(arc),.154+.123*cos(arc),.012-.115*cos(a)*sin(arc)]
  },hair)
  if(b.near){
    for(const s of sides){
      b.oval(s*.081,.096,.004,.017,.032,.017,0xdca69c,SKIN,7,4)
      b.oval(s*.033,.111,-.098,.012,.0057,.0038,0x291e26,0,6,4)
      b.strap([[s*.014,.131,-.102],[s*.037,.134,-.096],[s*.052,.13,-.087]],.005,0x452e2a,0,1)
      b.cut([[.117,.005,.007,-.063,s*.069],[.182,.023,.033,-.056,s*.067],[.215,.011,.011,-.049,s*.06]],hair,0,7)
      b.oval(s*.024,.186,-.073,.043,.029,.022,hair,0,9,4)
    }
    b.cut([[.076,.014,.01,-.096],[.088,.012,.019,-.098],[.126,.006,.006,-.097]],0xfae8dc,SKIN,7)
    b.strap([[-.017,.057,-.104],[0,.054,-.105],[.017,.057,-.104]],.0049,0x984f50,0,1)
  }
  b.wardrobe=BUN
  b.oval(0,.236,.112,.064,.061,.058,hair)
  b.oval(0,.202,.108,.044,.019,.038,brass)
  b.wardrobe=CAP
  b.cut([[.155,.109,.131,.004],[.182,.111,.132,.005],[.247,.093,.105,.01],[.278,.057,.06,.015],[.289,0]],white,TRIM)
  b.oval(0,.153,-.117,.095,.012,.083,0xddd9d8,TRIM,11,3)
  if(b.near)b.oval(0,.195,-.115,.023,.019,.004,0xede9ca)
  b.wardrobe=0
}

function costume(b){
  const near=b.near
  b.bone=hips
  b.cut([[-.081,.135,.091],[-.041,.173,.112],[.046,.165,.104],[.099,.131,.092]],white,PANTS)
  b.bone=spine
  b.cut([[.483,.074],[.536,.057,.067,-.012],[.631,.048,.056,-.032],[.671,.017,.017,-.033]],white,SKIN,10)
  b.cut(near?[
    [-.024,.118,.084],[-.017,.184,.137],[.019,.192,.148],[.038,.187,.146],
    [.075,.192,.142],[.158,.179,.134],[.233,.172,.13],[.305,.185,.15,-.006],
    [.399,.204,.152,-.013],[.466,.213,.134],[.501,.201,.108],[.532,.136,.091],[.548,.078,.077]
  ]:[[-.028,.177,.133],[.121,.185,.145],[.209,.168,.123],[.452,.211,.143],[.542,.089,.084]],white,COAT,14)
  b.cut([[.476,.151,.105,.033],[.513,.149,.109,.034],[.547,.136,.121,.046],[.58,.085,.081,.043]],0xdbdde7,COAT)
  if(near){
    b.strap([[0,.015,-.149],[0,.144,-.136],[0,.221,-.135],[0,.32,-.161],[0,.403,-.169],[0,.474,-.137],[0,.533,-.093]],.009,0x483942)
    b.oval(0,.443,-.155,.007,.028,.006,brass,0,6,3)
    for(const s of sides){
      b.strap([[s*.122,.211,-.101],[s*.091,.104,-.128]],.012,0xbebac3,COAT)
      b.strap([[s*.046,.52,-.111],[s*.047,.443,-.154],[s*.054,.355,-.159]],.006,0xe3dcda)
    }
    b.cut([[-.013,.188,.142],[.007,.197,.155],[.019,.196,.153]],0xabb5bf,COAT,14)
  }
  b.wardrobe=SCARF
  b.cut([[.493,.082,.096],[.523,.141,.162],[.553,.139,.154],[.599,.117,.129]],white,TRIM)
  b.strap([[.066,.546,-.138],[.067,.469,-.146],[.079,.368,-.167],[.081,.253,-.14],[.094,.189,-.158]],.076,white,TRIM)
  b.wardrobe=STRIPE
  b.cut([[.373,.205,.159,-.01],[.399,.209,.157,-.012]],0xdce6df)
  b.wardrobe=PACK
  b.cut([[.04,.062,.051,.184],[.074,.149,.074,.193],[.201,.147,.089,.191],[.379,.156,.089,.189],[.462,.131,.066,.181],[.491,.078,.051,.157]],0x424256,TRIM,10)
  b.cut([[.068,.089,.056,.234],[.119,.123,.073,.239],[.236,.117,.057,.231],[.244,.054,.036,.241]],0x747888,TRIM,9)
  b.strap([[-.073,.201,.294],[.073,.201,.294]],.011,0xe2dcac,0,1)
  for(const s of sides)b.strap([[s*.098,.432,.229],[s*.124,.542,.063],[s*.128,.527,-.071],[s*.12,.429,-.137],[s*.138,.316,-.12],[s*.169,.143,-.081]],.042,0x3b3748)
  b.wardrobe=0
  portrait(b)
}

function legs(b,i){
  const s=sides[i],k=3+i*3
  b.bone=k
  b.cut(b.near?[
    [-TOP-.035,.052,.063],[-TOP,.068,.079],[-.379,.072,.08],
    [-.249,.08,.093],[-.139,.091,.101],[-.039,.091,.111],[.043,.064,.086]
  ]:[[-TOP-.026,.068,.075],[-.117,.091,.104],[.019,.086,.092]],white,PANTS,10)
  b.bone=k+1
  if(b.near)b.oval(0,0,0,.064,.07,.078,white,PANTS,9,5)
  b.cut(b.near?[
    [-SHIN-.012,.045,.052],[-.374,.053,.064],[-.329,.054,.067],[ -.303,.049,.055],
    [-.154,.065,.082,.011],[-.073,.064,.079,.008],[.005,.066,.078],[.038,.045,.053]
  ]:[[-SHIN,.051,.059],[-.142,.066,.076],[.023,.067,.081]],white,PANTS,10)
  b.bone=k+2
  b.cut([[-.083,0,0,-.056],[-.083,.05,.119,-.056],[-.072,.062,.136,-.059],[-.053,.063,.139,-.059]],sole,0,10)
  b.cut([[-.055,.064,.139,-.059],[-.021,.063,.126,-.045],[.007,.057,.087,-.01],[.026,.049,.059,.006]],0x424458,TRIM,10)
  if(b.near){
    b.strap([[s*.057,-.01,.019],[s*.065,-.015,-.041],[s*.064,-.031,-.109]],.016,sole,0,1)
    for(let j=0;j<3;j++)b.strap([[-.034,.008-.006*j,-.071-.023*j],[.034,.008-.006*j,-.071-.023*j]],.009,sole,0,2)
  }
}
function sleeves(b,i){
  b.bone=9+i*2
  b.cut([[-ARM-.029,.048],[-.248,.067],[-.122,.076],[0,.078],[.038,.064],[.057,.029]],0xf3f3f6,COAT,9)
  b.bone++
  if(b.near)b.oval(0,0,0,.067,.067,.071,0xf4f4f8,COAT,7,4)
  b.cut([[-FORE+.026,.043],[-.19,.053],[-.123,.062],[-.035,.068],[.026,.054]],white,COAT,9)
  b.cut([[-FORE-.003,.04],[-FORE+.042,.046]],0xbbbcc3,COAT,8)
  b.oval(0,-FORE-.029,0,.034,.059,.042,white,SKIN,8,5)
  if(b.near)b.oval(-sides[i]*.025,-FORE-.022,-.024,.018,.032,.021,0xfaf0ee,SKIN,6,4)
}

const PHONE=6,LANTERN=7
function belongings(b){
  // A ten-panel umbrella with a shaped rim. Rain determines both the
  // deployment angle and the carrying pose, including during a weather mix.
  b.bone=stick
  b.cut([[-.123,.012],[0,.011],[.968,.009]],0x463c49,0,6)
  b.cut([[-.143,.018],[.054,.017]],0x8c5031,0,7)
  b.bone=umbrella
  function canopy(u,v,lift=0){
    const a=TAU*u,flute=.5+.5*cos(a*10)
    const r=v*(.659+.031*flute)
    return [sin(a)*r,lift-.299*v*v+.03*(1-flute)*v,cos(a)*r]
  }
  b.patch(b.near?40:20,b.near?5:2,canopy,(u,v)=>{
    const k=.87+.11*cos(10*TAU*u)-.17*v
    return [k,k,k]
  },SHADE)
  b.patch(b.near?40:20,1,(u,v)=>canopy(u,.92+.025*v,.005),0xf9d08a)
  b.oval(0,.008,0,.023,.031,.023,brass,0,6,3)
  if(b.near){
    for(let j=0;j<10;j++){
      b.patch(4,1,(u,v)=>canopy(j*.1+.002*v,u,.006),0x746875)
      const a=canopy(j*.1,.77,-.017)
      b.strap([[0,-.388,0],a],.01,0x382537,0,j%2?0:2)
    }
  }
  b.bone=object
  b.wardrobe=PHONE
  b.cut([[-.079,.041,.013],[.079,.041,.013]],0x111521,0,8)
  b.strap([[0,-.07,.014],[0,.072,.014]],.069,[.41,.81,1.1],LIGHT)
  b.oval(.019,.052,-.012,.009,.009,.008,0x829094,0,6,3)
  b.oval(-.024,.053,-.013,.005,.005,.005,0xd2ede4,0,5,3)
  b.wardrobe=LANTERN
  b.cut([[-.384,.055],[-.343,.112],[-.271,.146],[-.211,.138],[-.152,.088],[-.129,.051]],(_,v)=>[.89+.69*sin(PI*v),.011+.133*sin(PI*v),.006],LIGHT,12)
  for(const y of [-.368,-.145])b.cut([[y-.017,.087],[y+.012,.087]],brass,0,9)
  b.cut([[-.519,.017],[-.421,.029],[-.373,.012]],0xd31721,0,8)
  b.strap([[0,0,0],[-.057,-.142,0]],.01,0xeaa346)
  b.strap([[0,0,0],[.057,-.142,0]],.01,0xeaa346)
  if(b.near)for(let j=0;j<8;j++){
    const a=TAU*j/8
    b.patch(5,1,(u,v)=>[sin(a+.048*v)*(.058+.089*sin(u*PI)),u*.237-.374,cos(a+.048*v)*(.058+.089*sin(u*PI))],0xffae46,LIGHT)
  }
}

function clothes(near){
  const b=new Tailor(near)
  costume(b)
  for(const i of [0,1]){legs(b,i);sleeves(b,i)}
  belongings(b)
  return b.mesh()
}

// 16 bones × 3 affine rows, plus five wardrobe / material texels.
// The draw contains a whole distance band. No Object3D per joint.
function fabric(map,climate){
  return new T.ShaderMaterial({
    side:T.DoubleSide,fog:true,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),bones:{value:map},climate},
    vertexShader:`
      #include <fog_pars_vertex>
      attribute float row;
      attribute vec3 paint,part;
      uniform highp sampler2D bones;
      varying vec3 world,N,hue;
      varying float lamp,lit;
      vec4 data(int i){return texelFetch(bones,ivec2(i,int(row)),0);}
      void main(){
        vec4 flags=data(52);
        int bit=int(part.z);
        if(bit>0&&((int(flags.x) >> bit)&1)==0){
          gl_Position=vec4(2.,2.,2.,1.);return;
        }
        int joint=int(part.x)*3;
        vec4 a=data(joint),b=data(joint+1),c=data(joint+2);
        vec4 p=vec4(position,1.);
        vec3 rel=vec3(dot(a,p),dot(b,p),dot(c,p));
        N=mat3(instanceMatrix)*vec3(dot(a.xyz,normal),dot(b.xyz,normal),dot(c.xyz,normal));
        hue=paint;
        if(part.y==1.)hue*=data(48).rgb;
        if(part.y==2.)hue*=data(49).rgb;
        if(part.y==3.)hue*=vec3(.784,.433,.267)*flags.y;
        if(part.y==4.)hue*=data(50).rgb;
        if(part.y==5.)hue*=data(51).rgb;
        lamp=step(5.5,part.y);
        lit=0.;
        if((int(flags.x)&192)!=0){
          vec3 pin=vec3(data(45).w,data(46).w,data(47).w);
          bool paper=(int(flags.x)&128)!=0;
          if(paper)pin.y-=.237;
          vec3 d=pin-rel;
          lit=(paper?1.:-.39)/(1.+dot(d,d)*6.);
        }
        vec4 local=instanceMatrix*vec4(rel,1.);
        world=local.xyz;
        vec4 mvPosition=viewMatrix*local;
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <fog_pars_fragment>
      uniform vec2 climate;
      varying vec3 world,N,hue;
      varying float lamp,lit;
      void main(){
        vec3 n=normalize(N+vec3(.00001)),v=normalize(cameraPosition-world);
        if(dot(n,v)<0.)n=-n;
        float piers=step(world.x,-390.);
        float stalls=step(380.,world.x);
        vec3 pa=vec3(.58,.76,1.);
        vec3 warm=mix(vec3(1.,.575,.287),vec3(.27,1.,.88),piers);
        float d=world.x<0.?1.:-1.;
        vec3 key=normalize(vec3(d,.87,.47));
        float nl=max(0.,dot(n,key));
        float fill=max(0.,dot(n,normalize(vec3(-d,.24,-.75))));
        float ao=.61+.39*max(.0,n.y);
        float rim=pow(clamp(1.-dot(n,v),0.,1.),3.);
        vec3 ambient=mix(vec3(.214,.24,.35),vec3(.37,.28,.29),stalls);
        vec3 sun=vec3(.28,.115,.041)*climate.y;
        vec3 color=hue*ao*(ambient+sun+warm*nl*1.22+pa*(.67*fill+.23));
        color+=warm*(.19+.069*climate.x)*rim*nl+pa*.108*rim*fill;
        color+=vec3(1.,.196,.016)*max(.0,lit)*(.063+.63*hue);
        color+=vec3(.12,.31,.59)*max(.0,-lit)*.42;
        gl_FragColor=vec4(mix(color,hue,lamp),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  })
}

function shadows(map,climate){
  const g=new T.PlaneGeometry(1.65,2.15).rotateX(-PI/2).translate(0,.016,0)
  g.setAttribute('row',new T.InstancedBufferAttribute(new Float32Array(limit),1).setUsage(T.DynamicDrawUsage))
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{bones:{value:map},climate},
    vertexShader:`
      attribute float row;
      uniform highp sampler2D bones;
      varying vec2 p;
      varying vec3 a,b,ink;
      vec4 data(int i){return texelFetch(bones,ivec2(i,int(row)),0);}
      void main(){
        p=position.xz;
        a=vec3(data(15).w,data(17).w,data(16).w);
        b=vec3(data(24).w,data(26).w,data(25).w);
        ink=data(48).rgb;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec2 climate;
      varying vec2 p;
      varying vec3 a,b,ink;
      float stepShade(vec3 foot){
        vec2 d=(p-foot.xy+vec2(0.,.043))*vec2(8.,4.7);
        return (1.-smoothstep(.1,1.5,length(d)))*(1.-smoothstep(.1,.42,foot.z));
      }
      void main(){
        float lit=max(stepShade(a),stepShade(b));
        float d=length(p*vec2(1.32,1.));
        float soft=1.-smoothstep(.02,.99,d);
        vec3 c=vec3(.004,.006,.014)+ink*.077*climate.x;
        gl_FragColor=vec4(c,.59*lit+.41*soft);
      }`
  })
  return new T.InstancedMesh(g,m,limit)
}

// Reused scratch objects keep animation work proportional to the number
// of people actually visible from this camera.
function animator(texture){
  const data=texture.image.data,down=new T.Vector3(0,-1,0)
  const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler()
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  const origin=new T.Vector3(),axis=new T.Vector3(1,1,1)
  const v=new T.Vector3(),chest=new T.Matrix4()
  let at=0
  function save(id){
    const p=at+12*id,k=m.elements
    for(let j=0;j<3;j++){
      const i=p+4*j
      data[i]=k[j];data[i+1]=k[j+4];data[i+2]=k[j+8];data[i+3]=k[j+12]
    }
  }
  function set(id,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){
    q.setFromEuler(e.set(rx,ry,rz,'YXZ'))
    m.compose(origin.set(x,y,z),q,axis.set(sx,sy,sz))
    save(id)
  }
  function link(id,start,end,len){
    v.subVectors(end,start)
    const d=v.length()
    q.setFromUnitVectors(down,v.multiplyScalar(1/max(.001,d)))
    m.compose(start,q,axis.set(1,d/len,1))
    save(id)
  }
  function shade(index,color){
    const p=at+index*4,u=rgb(color)
    data[p]=u[0];data[p+1]=u[1];data[p+2]=u[2]
  }
  return function pose(person,index,t,rain){
    at=index*width*4
    const {speed,scale,seed,action,style,travel,shelter,colors}=person
    const run=action==='run',photo=action==='photo',phone=action==='phone'
    const lantern=action==='lamp'
    const onset=rain-.049*(seed%5)
    const carry=shelter||run||photo?0:smooth((onset-.04)/.364)
    const spread=carry*smooth((onset-.38)/.36)
    const pace=speed>0?person.pace:0
    const stride=run?1.913:1.294
    const phase=travel/(stride*scale)+seed*.352
    const angle=phase*TAU,breath=sin(t*2.81+seed*3.1)
    const duty=run?.39:.59
    let base=mix(.938,run?.878+.047*cos(2*angle+1.03):.885-.033*cos(2*angle-.558),pace)
    // Limit hip extension while both feet are planted. This also keeps
    // the planted knee from snapping straight during the running heel strike.
    for(let i=0;i<2;i++){
      const f=(phase+i*.5)%1,u=sat((f-duty)/(1-duty))
      const d=abs(f<=duty?stride*(f-.5*duty):.5*stride*duty*cos(PI*u)+(run?.12:.053)*sin(TAU*u))
      base=min(base,.083+sqrt(max(.1,.857**2-(d*pace+.01)**2))+sin(PI*u)**2*pace*(run?.248:.087))
    }
    const seated=action==='dine',serve=action==='serve'
    if(seated)base=.491
    const sway=pace*.016*sin(angle)+.005*sin(t*.74+seed)
    const walk=sin(angle-.44)*pace
    const turn=walk*.108
    const lean=(run?-.163:-.058)*pace+(phone?-.074:seated?-.15-.043*sin(t*.93+seed):-.025)+.006*breath
    const twist=turn+.036*sin(.983*t+seed)
    set(hips,sway,base,0,0,-turn*.65,.027*walk)
    const fit=(style&(1<<BUN)) ? .897 : run ? .955 : 1
    set(spine,sway,base,0,lean,twist,-.045*walk,fit,1,fit)
    chest.copy(m)
    a.set(0,.567+.003*breath,-.03).applyMatrix4(chest)
    const gaze=(photo?.039:speed?.09:.28)*sin(.69*t+seed*1.79)
    set(head,a.x,a.y,a.z,phone?-.41:seated?-.25+.117*breath:photo?.022:lean*.23+.024*breath,twist+gaze,.014*sin(.51*t+seed))
    const x0=a.x,y0=a.y,z0=a.z
    for(let i=0;i<2;i++){
      const s=sides[i],bone=3+3*i
      // During stance the shoe moves backward by exactly the distance the
      // root travelled. The knee is solved on the forward branch of the arc.
      const f=(phase+i*.5)%1,u=sat((f-duty)/(1-duty)),lift=sin(PI*u)
      const half=.5*duty*stride
      const dz=f<=duty?stride*f-half:half*cos(PI*u)+(run?.12:.053)*sin(TAU*u)
      const z=seated?-.412+.027*s:mix(.058*s,dz,pace)
      const y=.083+pace*lift*lift*(run?.312:.122)*(1+.53*cos(PI*u))
      a.set(s*.092+sway,base,-s*turn*.069)
      c.set(s*.104,y,z)
      const d=a.distanceTo(c)
      const rel=(TOP*TOP-SHIN*SHIN+d*d)/(2*d*d)
      const support=sqrt(max(.00001,TOP*TOP-rel*rel*d*d))/d
      b.lerpVectors(a,c,rel)
      b.y-=support*(c.z-a.z);b.z+=support*(c.y-a.y)
      link(bone,a,b,TOP);link(bone+1,b,c,SHIN)
      const toe=lift*lift*pace*((run?-.71:-.31)*(.42+cos(PI*u)))
      set(bone+2,c.x,c.y,c.z,toe,-.066*s)
    }
    for(let i=0;i<2;i++){
      const s=sides[i],bone=9+2*i
      a.set(.198*s,.457,-.002).applyMatrix4(chest)
      const x=a.x,y=a.y,z=a.z
      const swing=-(run?.674:.416)*pace*cos(angle+PI*i-.21)
      const flex=run?1.61:.237
      const upper=-.106+swing-(run?.359:0)+.048*sin(t*.92+seed+i)
      b.set(x+s*.034,y-ARM*cos(upper),z-ARM*sin(upper))
      c.set(b.x+s*.012,b.y-FORE*cos(upper+flex),b.z-FORE*sin(upper+flex))
      const grip=seated||serve||photo||phone&&i===0||lantern&&i===0||i===1&&carry>0
      if(grip){
        let px,py,pz
        if(serve){
          const scoop=.5+.5*sin(t*2.49+seed+i*2.1)
          px=.178*s+sin(t*1.2+seed)*.094
          py=1.153+scoop*.203;pz=-.451+scoop*.181
        }else if(seated){
          const lift=i===0?Math.max(0,sin(t*1.48+seed))**2:0
          px=s*(.165-.076*lift)
          py=base+.394+.165*lift
          pz=-.49+.262*lift
        }else if(photo){
          px=x0+s*.092;py=y0+.062+.009*breath;pz=z0-.355
        }else if(i===0&&phone){
          px=-.092;py=base+.294;pz=-.333
        }else if(i===0&&lantern){
          px=-.263;py=base+.167;pz=-.293+.018*walk
        }else{
          px=.194;py=base+.298;pz=-.265
        }
        const amount=i===1&&!photo&&!seated&&!serve?carry:1
        c.set(mix(c.x,px,amount),mix(c.y,py,amount),mix(c.z,pz,amount))
        const dist=max(.053,a.distanceTo(c))
        const along=(ARM*ARM-FORE*FORE+dist*dist)/(2*dist*dist)
        const k=sqrt(max(0,ARM*ARM-along*along*dist*dist))/dist
        b.lerpVectors(a,c,along)
        b.x+=.063*s*amount;b.y+=k*(c.z-a.z);b.z+=k*(a.y-c.y)
        if(i===0&&phone)set(object,px+.01,py+.061,pz-.023,-.325,.081)
        if(i===0&&photo)set(object,x0,py+.028,pz-.026,0,twist,PI*.5)
        if(i===0&&lantern)set(object,px,py-.025,pz-.032,.123*walk,0,.073*breath)
        if(i===1&&!photo){
          const height=smooth((onset-.19)/.27),radius=.038*height+.962*spread
          set(stick,c.x,c.y,c.z,.141,0,.117,height,height,height)
          set(umbrella,c.x-.108*height,c.y+.921*height,c.z+.127*height,.111,.1*breath,.089,radius,.83*height+.17*spread,radius)
        }
      }
      link(bone,a,b,ARM);link(bone+1,b,c,FORE)
    }
    let mask=style
    if(photo||phone)mask|=1<<PHONE
    if(lantern)mask|=1<<LANTERN
    if(carry<=0){set(umbrella,0,0,0,0,0,0,0,0,0);set(stick,0,0,0,0,0,0,0,0,0)}
    for(let i=0;i<4;i++)shade(48+i,colors[i])
    data[at+208]=mask;data[at+209]=.74+.075*(seed%5)
  }
}

// A few deliberate little groups, with clear paths between them. No
// pedestrians cross the gate centres, roads, viaduct or moving train.
function cast(campus=null){
  const ochre=[0xd6863f,0x273959,0xffdb8e,0xc13432]
  const indigo=[0x385989,0x29263a,0xe1ab71,0xe8c56c]
  const poppy=[0xc6313e,0x2f3148,0xeac488,0x8b2a33]
  const cream=[0xe2c9ad,0x54495c,0xab2c37,0x35558f]
  const pine=[0x29706c,0x383947,0xf2c55b,0x519493]
  const orchid=[0x905876,0x332a40,0xffb3b0,0xf39488]
  const mint=[0x53afa9,0x24344f,0xd1eee3,0x338d9b]
  const ash=[0x596074,0x181d34,0xb5bdd4,0x566482]
  const sports=(1<<CAP)|(1<<STRIPE),jacket=1<<PACK,coat=(1<<BUN)|(1<<SCARF)
  const silk=1<<BUN,hat=(1<<CAP)|(1<<PACK)
  const actors=[]
  function person(x,z,yaw,action,colors,style,scale=1,end=z,speed=0,start=0){
    const shelter=x< -400,y=shelter?15.759:abs(x)>380?3:3.085
    actors.push({anchor:x,x,z,from:z,y,yaw,action,colors,style,scale,shelter,
      seed:actors.length*13+5,speed,start,end,span:abs(z-end),travel:0,pace:0})
  }
  function path(x,a,b,start,colors,style,scale=1,speed=1.16,action='walk'){
    person(x,a,0,action,colors,style,scale,b,speed,start)
  }
  const W=PI*.5,E=-W
  if(campus){
    // Individual paths stay on the promenades, away from the gate line.
    const tang=campus==='tangshan',east=campus==='east',mei=campus==='emei'
    const coatA=tang?ash:poppy,coatB=tang?indigo:pine
    const pair=(x,a,b,start=0,y=.07)=>{
      path(x,a,b,start,coatA,jacket,1.02,1.24);actors.at(-1).y=y
      path(x+.97,a,b,start+.26,cream,tang?silk:coat,.96,1.24);actors.at(-1).y=y
    }
    const run=(x,a,b,start,y=.07)=>{
      path(x,a,b,start,tang?ash:mint,tang?jacket:sports,.97,2.78,'run')
      actors.at(-1).y=y
    }
    const stand=(x,z,r,action='watch',y=.07)=>{
      person(x,z,r,action,coatB,tang?silk:hat)
      actors.at(-1).y=y
    }
    const dx=mei?8.07:east?11.71:tang?8.16:10.22
    pair(-dx,134,mei?23:9,27);pair(dx,mei?19:4,134,28)
    pair(-2,199,162,6);stand(3.26,174,-.11,tang?'watch':'photo')
    stand(4.57,173,-.23)
    if(east){
      pair(8.4,-195,-139,11)
      pair(2.12,-138,-190,22,14)
      stand(9.36,-80.48,2.68,'photo',13.76)
      run(-40,-397,-322,11,19.53);run(42,-322,-397,6,19.53)
      pair(160,92,-226,14)
    }else if(mei){
      pair(-8,-84,-9,7)
      pair(14.23,-192,-104,12,1.33)
      stand(-60.34,-171,E,'photo',1.49)
      stand(60,-6,.06,'phone',.18)
    }else if(tang){
      pair(26,45,-96,46);pair(-27,-96,42,75)
      pair(7.77,-104,-19,5)
      stand(2.62,-83,.17);stand(3.8,-82,1.36)
      pair(167,50,-171,34)
      pair(201.12,-51.52,37.16,25,.639)
      pair(203.79,39.71,-49.883,13,.639)
      stand(199.67,11.12,1.316,'watch',.641)
      stand(199.63,-15.822,1.446,'watch',.639)
      stand(200.474,12.32,1.16,'watch',.64)
      stand(201.156,13.512,1.549,'watch',.641)
    }else{
      pair(-8.68,-95,-27,24)
      stand(-63.2,57.4,W*.83,'photo');stand(-61.84,57.81,W)
      stand(-3.29,-3,-.28,'photo');stand(-4.72,-2.52,-.24)
      run(-83,-506,-438,13,.38);run(-1,-438,-506,8,.38)
      pair(171.66,28.621,68.786,9,.072)
      pair(180.498,71.363,23.371,6,.076)
      stand(163.48,46.972,2.11,'phone',.081)
      stand(183.551,53.315,-.173,'phone',.079)
      stand(166.832,-91.429,.518,'watch',.092)
      stand(195.728,-91.941,1.91,'phone',.091)
      pair(3.213,-164.317,-139.196,4,4.889)
      stand(-3.765,-180.941,.112,'photo',4.885)
      stand(5.024,-179.643,1.324,'phone',4.881)
      // Outside in the forecourt. No student sits in the pilot's centre lane.
      pair(172.34,-71.6,-55,4,.119);pair(183,-56.9,-70.7,2.2,.119)
      stand(164.34,-61,2.5,'phone',.12)
      stand(191.35,-61.4,.35,'photo',.12)
      const diner=(x,z,angle,a,shirt,flags=0)=>{
        person(x,z,angle,a,shirt,flags)
        const visitor=actors.at(-1)
        visitor.y=a==='serve'?1.254:1.154;visitor.shelter=true
      }
      const cooks=[0xefeade,0x383d46,0xb9d8df,0x325352]
      for(const side of sides)for(let j=0;j<3;j++){
        diner(177+side*(5.62+j*4.08)+[.39,-.21,.59][j],-10.375,.074*side,'serve',cooks,1<<CAP)
      }
      const tops=[cream,pine,ash,indigo,orchid,mint,ochre]
      for(let j=0;j<16;j++){
        const side=j%2?1:-1,row=[0,1,2,4,1,5,3,0][j%8]
        const chair=(j%4<2?.59:-.59)
        const dir=j%3?1:-1
        const seat=4.93+4.81*(Math.floor(j/4)%3)
        diner(177+side*(seat+chair),-38.6+4.27*row+dir*.87,dir>0?0:PI,'dine',tops[j%tops.length],j%4===1?silk:0)
      }
      diner(183.2,-13.41,PI,'watch',ochre,jacket)
      diner(182.52,-13.24,PI,'phone',mint,silk)
      diner(167,-13.61,PI+.26,'watch',indigo,hat)
      path(179.51,-40,-15,6,pine,hat,.99,1.11)
      actors.at(-1).y=1.15;actors.at(-1).shelter=true
    }
    return actors
  }
  // East terrace by the tea boat. The parapet and the street lamps are
  // separate pieces of scenery, so leave a shoulder between each pair.
  person(53.39,-18.7,W+.091,'photo',cream,silk,.959)
  person(53.16,-20.18,W-.11,'watch',indigo,jacket,1.038)
  person(53.25,5.52,W+.22,'watch',ochre,hat,1.014)
  person(53.21,7.28,W-.27,'phone',poppy,coat,.952)
  person(53.51,42.38,W-.32,'photo',pine,jacket)
  path(60.27,76,-45,27.85,poppy,sports,.971,2.81,'run')
  path(62.31,-46,79,29,cream,silk,.975)
  path(64.06,-45.77,79.23,29,indigo,jacket,1.026)
  path(58.98,53,-39,1.4,mint,jacket,.99,1.35)
  person(-53.1,-24.22,E-.15,'watch',pine,hat,1.04)
  person(-53.03,-22.59,E+.12,'phone',orchid,coat,.96)
  person(-53.25,-49,E-.17,'photo',cream,silk,.977)
  path(-60.42,89,-46,21.4,mint,sports,1.013,2.77,'run')
  path(-62.68,-45,56,12.8,ochre,jacket)
  path(-64.31,52,-42,22.1,pine,coat,.963,1.03)
  for(const [s,z] of [[1,-194],[-1,-268],[1,-450],[-1,-481],[1,-605],[-1,-811],[-1,-922],[1,-1032]]){
    const side=s===1?W:E
    const north=min(z+31,-154),south=max(z-34,z===-481?-508:z===-922?-955:-1197)
    person(s*53.21,z,side-.21,'watch',s>0?cream:poppy,coat,.959)
    person(s*53.31,z-1.71,side+.18,'photo',s>0?indigo:ochre,jacket)
    path(s*60.13,north,south,12.9,s>0?ash:mint,sports,1.01,2.43,'run')
    path(s*63.12,south,north,11,s>0?orchid:pine,hat,.981,1.09)
  }
  // Lantern street: each short promenade remains inside a block, clear
  // of the stone gateways, house columns and trees at the intersections.
  for(const [z,s] of [[-50,1],[-230,-1],[-320,1],[-500,-1],[-680,1],[-860,-1],[-950,1]]){
    const x=400+s*10.084
    person(x,z-8,s>0?W:E,'watch',s>0?ochre:pine,jacket,1.015)
    person(x,z-6.19,s>0?W+.2:E+.2,'phone',cream,coat,.942)
    person(400-s*10.074,z+13,s>0?E:W,'photo',s>0?mint:poppy,silk,.962)
    path(400+s*8.387,z+19,z-18,15.4,poppy,silk,.956,.938,'lamp')
    path(400-s*8.384,z-17,z+21,10.1,indigo,hat,1.012,1.08)
  }
  // Huanhuali platform. Keep the yellow edge and the east flight lane clear.
  for(const [z,c,style,act,k] of [
    [-373.1,cream,silk,'watch',.974],[-380.15,poppy,jacket,'phone',1.046],
    [-381.31,ash,hat,'watch',1.018],[-389.54,indigo,coat,'phone',.949],
    [-396.09,pine,jacket,'watch',1.02],[-409.72,ochre,silk,'watch',.974],
    [-418.91,orchid,coat,'phone',.96],[-420.13,mint,hat,'watch',1.023],
    [-439.76,ash,jacket,'phone',1.033],[-445.18,cream,silk,'watch',.962]
  ])person(-405.67,z,E+.21*sin(z),act,c,style,k)
  path(-407.033,-447,-372,37.91,ochre,jacket,1.014,1.09)
  path(-408.053,-372,-445,13.85,ash,coat,.987,1.24)
  return actors
}

function walk(person,t){
  if(!person.speed)return
  const {speed,span,start,from,end}=person
  // Ramp the speed before turning. The integrated distance supplies both
  // the path position and the leg cycle, so shoes settle before pivoting.
  const ramp=.54,run=span/speed+ramp,rest=1.11,turn=run+rest
  const clock=((t+start)%(2*turn)+2*turn)%(2*turn)
  const back=clock>=turn,u=back?clock-turn:clock
  const v=max(0,min(u,run-u))
  const h=min(1,v/ramp)
  const arc=v<ramp?ramp*h*h*h*(1-h*.5):v-.5*ramp
  const step=u<run*.5?speed*arc:span-speed*arc
  const heading=from>end?0:PI
  person.z=from+(end-from)*(back?1-step/span:step/span)
  person.yaw=heading+(back?PI:0)+PI*smooth((u-run-.083)/.93)
  person.travel=step+(back?span:0)
  person.pace=smooth(h)
}

export function createStreetLife(scene){
  let actors=cast(),campus=null
  const root=new T.Group();root.name='夜游 · 巷口与江畔';scene.add(root)
  const map=new T.DataTexture(new Float32Array(limit*width*4),width,limit,T.RGBAFormat,T.FloatType)
  const pose=animator(map),climate={value:new T.Vector2()},shader=fabric(map,climate)
  const crew=[true,false].map(detail=>new T.InstancedMesh(clothes(detail),shader,limit))
  const ao=shadows(map,climate)
  const meshes=[...crew,ao]
  for(const [index,m] of meshes.entries()){
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.name=['夜游 · 衣饰','夜游 · 远影','夜游 · 足迹'][index]
    m.frustumCulled=false;m.count=0
    root.add(m)
  }
  const matrix=new T.Matrix4(),axis=new T.Vector3(),forward=new T.Vector3()
  const write=(m,id)=>{
    m.geometry.attributes.row.setX(m.count,id)
    m.setMatrixAt(m.count++,matrix)
  }
  return {setCampus(id){
    if(id===campus)return
    campus=id;actors=cast(id);root.visible=false
  },update(t,dt,cam,weather,sky,grade){
    const p=cam.position,low=grade==='low',high=grade==='high'
    const far=low?52:high?98:79,near=low?12:high?31:22
    root.visible=p.y<far+21&&(campus||abs(abs(p.x)-58)<far+10||abs(abs(p.x)-401)<far+11)
    if(!root.visible)return
    const rain=sky?.rain??+(weather==='rain'),dusk=sky?.dusk??+(weather==='dusk')
    climate.value.set(rain,dusk)
    for(const m of meshes)m.count=0
    let total=0
    if(cam.quaternion)forward.set(0,0,-1).applyQuaternion(cam.quaternion)
    else forward.set(0,0,0)
    for(const person of actors){
      if(abs(person.x-p.x)>far||abs(person.from-p.z)>far+person.span)continue
      walk(person,t)
      const {x,y,z,yaw,scale}=person
      const distance=(x-p.x)**2+(y+.86-p.y)**2+(z-p.z)**2
      if(distance>far*far)continue
      // A river reflection can reverse Y, but never the horizontal bearing.
      const behind=(x-p.x)*forward.x+(z-p.z)*forward.z
      if(behind+abs(forward.y)*(abs(y-p.y)+2*p.y+3)<-2.4)continue
      pose(person,total,t,rain)
      matrix.makeRotationY(yaw).scale(axis.setScalar(scale)).setPosition(x,y,z)
      write(crew[distance<near*near?0:1],total)
      if(distance<45*45)write(ao,total)
      if(++total===limit)break
    }
    root.visible=total>0
    if(!total)return
    map.needsUpdate=true
    for(const m of meshes){
      m.visible=m.count>0
      if(!m.visible)continue
      m.instanceMatrix.needsUpdate=m.geometry.attributes.row.needsUpdate=true
    }
  }}
}
