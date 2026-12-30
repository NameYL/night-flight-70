import * as T from 'three'

// Metres, +Y up, headlights facing -Z. Each wheel, window and lamp is
// part of the same indexed shell. Only the near field uses these lofts.
const PI=Math.PI,TAU=2*PI,{abs,sin,cos,pow,max,min,sqrt}=Math
const signs=[-1,1]
const sat=x=>min(1,max(0,x))
function ease(x){x=sat(x);return x*x*(3-2*x)}
const mix=(a,b,v)=>a+(b-a)*v
const rgb=new Map()
function tint(c){
  if(Array.isArray(c))return c
  if(!rgb.has(c))rgb.set(c,new T.Color(c).toArray())
  return rgb.get(c)
}
const silver=0x8fa3b9,alloy=0xb4c8dd,trim=0x171d2a,tyre=0x0a0c14,slot=0x070913
const white=[1,1,1],led=[2.31,3.18,4.08],red=[2.35,.013,.002],marker=[1.29,.22,.014]
const PAINT=1,GLASS=2,METAL=3,DRL=4,TAIL=5,STOP=6,SPOKE=7
class Skin {
  constructor(){this.p=[];this.c=[];this.style=[];this.index=[]}
  patch(n,m,at,c,style=0,hub=0){
    const k=this.p.length/3
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const u=i/n,v=j/m
      this.p.push(...at(u,v))
      this.c.push(...tint(typeof c==='function'?c(u,v):c))
      this.style.push(style,hub)
      if(i<n&&j<m){
        const a=k+i*(m+1)+j
        this.index.push(a,a+m+1,a+1,a+1,a+m+1,a+m+2)
      }
    }
  }
  face(a,b,c,d,color,style=0,hub=0){
    this.patch(1,1,(u,v)=>v?(u?c:d):(u?b:a),color,style,hub)
  }
  geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('ink',new T.Float32BufferAttribute(this.c,3))
    g.setAttribute('kind',new T.Float32BufferAttribute(this.style,2))
    g.setIndex(this.index);g.computeVertexNormals()
    return g
  }
}

// Five split spokes, turned rim, brake disc and tyre bead. Only the
// non-axisymmetric inserts need to rotate in the vertex shader.
function wheel(b,s,z,r,variant){
  const x=.951,disc=(a,h,d)=>[s*(x+d),r+h*sin(a),z+h*cos(a)]
  const rings=[[1,-.159],[1,-.027],[.944,-.003],[.711,0],[.684,.008],[.613,.005],[.59,-.028],[.49,-.022],[0,-.022]]
  const cols=[tyre,0x151a22,0x0c0e19,trim,alloy,0x313544,0x3f4553,0x1b1f2b]
  b.patch(17,rings.length-1,(u,v)=>{
    const [h,d]=rings[Math.round(v*(rings.length-1))]
    return disc(u*TAU,h*r,d)
  },(_,v)=>cols[min(cols.length-1,Math.round(v*cols.length))])
  const spokes=[5,7,6][variant]
  for(let i=0;i<spokes;i++){
    const a=i*TAU/spokes
    for(const sign of signs){
      b.face(disc(a-.147,.19*r,.004),disc(a+.16,.19*r,.004),
        disc(a+.1+sign*.153+.078,.641*r,.007),disc(a+.1+sign*.153-.041,.641*r,.007),
        sign===1?alloy:0x687c92,SPOKE,z)
    }
  }
  b.patch(9,2,(u,v)=>disc(u*TAU,r*(1-v)*.225,.008+v*.008),(_,v)=>v>0?trim:silver)
  b.patch(4,1,(u,v)=>disc(.73*u+2.93,r*(.46+v*.173),-.014),0xca371a)
}

function coachwork(b,k){
  const sport=k===0,tall=k===2
  const r=tall?.371:.331,well=r+.056,axle=1.407,L=2.305
  const rise=[.936,1.004,1.108][k],roof=[1.373,1.515,1.748][k]
  const base=[-1.197,-1.318,-1.368][k],end=[1.789,1.754,2.107][k]
  const brow=[-.315,-.575,-.713][k],peak=[.697,1.031,1.619][k]
  const waist=z=>rise+.046*z/2-.123*pow(sat((-z-1.33)/.975),2)-.073*pow(sat((z-1.78)/.525),2)
  const width=z=>.919+.036*cos((abs(z)-axle)*2.27)-.122*pow(abs(z)/L,10)
  const edge=z=>.255+max(0,abs(z)-1.87)*.117
  const arch=z=>abs(abs(z)-axle)
  const low=z=>arch(z)<=well+.00001?r+sqrt(max(0,well*well-arch(z)**2)):edge(z)
  const sections=[-L,-2.218,-2.091,-1.92]
  for(const s of signs){
    for(let j=0;j<=9;j++)sections.push(axle*s-well*cos(PI*j/9))
    if(s===-1)sections.push(-.961,0,.961)
  }
  sections.push(1.92,2.091,2.218,L)
  const n=sections.length-1
  for(const s of signs){
    // The side panels terminate at the tyre wells. Their lower edge and
    // the inward return of the lip are independent of the shoulder line.
    const flank=(z,v)=>{
      const h=waist(z),w=width(z),a=low(z)
      const u=pow(1-min(1,arch(z)/.71),2)
      return [s*(w-.033+.032*sin(v*PI)+.018*u),mix(a,h-.118,v),z]
    }
    b.patch(n,3,(u,v)=>flank(sections[Math.round(n*u)],v),(_,v)=>[.38+v*.51,.38+v*.51,.42+v*.5],PAINT)
    b.patch(n,1,(u,v)=>{
      const p=flank(sections[Math.round(n*u)],0)
      p[0]-=v*s*.207;p[1]-=.049*v;return p
    },trim)
    b.patch(n,1,(u,v)=>{
      const p=flank(sections[Math.round(n*u)],0)
      p[0]+=s*.008;p[1]+=v*(tall?.065:.028);return p
    },tall?trim:0x454c61,METAL)
    // Distinct longitudinal creases, rounded wheel haunches and bonnet.
    const upper=(z,v)=>{
      const w=width(z),h=waist(z)
      const p=flank(z,1)
      if(v===0)return p
      if(v===1)return [s*(w-.014),h-.072,z]
      if(v===2)return [s*(w-.066),h-.024,z]
      if(v===3)return [s*(w-.17),h-.008,z]
      if(v===4)return [s*w*.61,h-.013,z]
      return [0,h+.016,z]
    }
    b.patch(n,5,(u,v)=>upper(sections[Math.round(n*u)],Math.round(5*v)),white,PAINT)
    for(const a of signs){
      const z=L*a
      b.patch(5,1,(u,v)=>{
        const p=upper(z,Math.round(u*5))
        p[1]=mix(edge(z),p[1],v);p[0]*=.95+.05*v;return p
      },white,PAINT)
      // Interior recess behind the tyres.
      b.face([s*.745,.219,a*1.897],[s*.745,.219,0],[s*.745,.812,0],[s*.745,.812,a*1.897],tyre)
      wheel(b,s,axle*a,r,k)
    }
    for(const [y,dy,c] of [[.219,.052,trim],[.264,.018,silver]]){
      b.face([s*.888,y,-1],[s*.888,y,1],[s*.907,y+dy,1],[s*.907,y+dy,-1],c,METAL)
    }

    // Pillar trim and side glass wrap between two inclined windscreens.
    function side(u,v,dx=0){
      const z=mix(mix(base,brow,v),mix(end,peak,v),u)
      const h=mix(waist(z)-.015,roof-.068,v)
      return [s*(.846-.179*v+.031*sin(PI*v)+dx),h,z]
    }
    b.patch(5,3,(u,v)=>side(u,v),0x192331,GLASS)
    for(const [v,dy,c] of [[0,.052,silver],[.929,.071,trim]]){
      b.patch(8,1,(u,t)=>side(u,v+t*dy,.006),c,METAL)
    }
    const panes=sport?[[0,.053],[.55,.045],[.89,.041],[.931,.069]]:[[0,.041],[.479,.046],[.837,.024],[.953,.047]]
    for(const [a,d] of panes){
      const painted=a===0||a>.92
      b.patch(1,5,(u,v)=>side(a+d*u,v,.008),painted?white:0x10111d,painted?PAINT:METAL)
    }
    // Sliding door cuts and recessed handles.
    for(const z of sport?[.587]:[.11,1.087]){
      const gap=(u,v)=>{
        const d=z+.012*u-.091*pow(1-v,2)
        const p=flank(d,v)
        p[0]+=s*.013;return p
      }
      b.patch(1,4,gap,0x191c24)
      const x=width(z-.201)*s
      b.face([x,waist(z)-.21,z-.288],[x,waist(z)-.21,z-.105],[x,waist(z)-.179,z-.105],[x,waist(z)-.179,z-.288],silver,METAL)
    }
    // Sculpted door mirror with a thin repeater and a dark glass back.
    const X=.982,Y=rise+.059,Z=base+.298
    b.face([s*.79,Y-.049,Z-.018],[X*s,Y-.011,Z],[X*s,Y+.044,Z],[s*.79,Y+.003,Z-.018],trim)
    b.patch(7,4,(u,v)=>{
      const a=u*TAU,p=(v-.5)*PI
      return [s*(X+.126*cos(p)*cos(a)),Y+.064*sin(p),Z+.098*cos(p)*sin(a)]
    },white,PAINT)
    b.face([s*.89,Y-.029,Z+.097],[s*1.072,Y-.028,Z+.097],[s*1.074,Y+.038,Z+.097],[s*.89,Y+.034,Z+.097],0x36435e,GLASS)
    b.face([s*.982,Y-.011,Z-.101],[s*1.101,Y-.011,Z-.041],[s*1.101,Y+.004,Z-.041],[s*.982,Y+.004,Z-.101],0xb8cadb)
  }
  for(const s of signs){
    const wind=(u,v,d=0)=>{
      const x=u*2-1
      const z=s<0?mix(base,brow,v):mix(end,peak,v)
      const bulge=1-x*x
      return [x*(.846-.179*v+.031*sin(PI*v)),mix(waist(z)-.015,roof-.068,v)+bulge*(.043+.019*v),z+s*(bulge*.106+d)]
    }
    b.patch(8,4,wind,0x1a2333,GLASS)
    for(const [v,h,c] of [[0,.043,trim],[.974,.026,0x707889]])b.patch(8,1,(u,z)=>wind(u,v+h*z,.009),c,METAL)
    for(const edge of [0,.963])b.patch(1,4,(u,v)=>wind(edge+.037*u,v,.006),white,PAINT)
    // Swept LED side markers.
    for(const a of signs){
      b.patch(6,1,(u,v)=>{
        const z=a*(1.926+u*.365)
        return [s*(width(z)-.019),waist(z)-.166+.027*v,z]
      },a===1?red:marker,a===1?TAIL:DRL)
    }
  }
  const crown=(u,v,d=0)=>{
    const x=2*u-1
    return [.667*x,roof-.068+.062*(1-x*x)+.034*sin(v*PI)+d,mix(brow,peak,v)+.106*(1-x*x)*(2*v-1)]
  }
  b.patch(6,4,(u,v)=>crown(u,v),white,PAINT)
  if(!sport)b.patch(6,4,(u,v)=>crown(.089+.822*u,.073+.807*v,.013),0x243248,GLASS)
  if(tall)for(const s of signs)b.patch(7,4,(u,v)=>[s*(.618+.031*cos(TAU*v)),roof-.018+.06*sin(u*PI)+.022*sin(TAU*v),mix(brow,peak,u)],silver,METAL)
  b.face([-.744,.21,-2.246],[.744,.21,-2.246],[.744,.21,2.246],[-.744,.21,2.246],tyre)
  fascia(b,k,waist(-L),waist(L))
}

function fascia(b,k,nose,tail){
  for(const s of signs){
    const face=(a,y,x,h,z,c,style=0,m=0,t=.0)=>{
      const p=(u,v)=>[s*(mix(a,x,u)+t*v),y+v*h+u*m,z]
      b.patch(1,1,p,c,style)
    }
    const H=nose-.186
    // Three distinct front fasciae and lamp signatures.
    face(0,.283,.737,.066,-2.321,trim,0,-.005,0)
    face(0,.272,.72,.019,-2.33,silver,METAL,-.008,.024)
    face(0,.338,.525,.21,-2.319,slot,0,.006,-.074)
    face(.547,.342,.74,.206,-2.318,trim,0,-.01,-.035)
    for(let j=0;j<4;j++)face(0,.365+j*.042,.46-j*.009,.012,-2.322,0x3e4559,METAL)
    face(.57,.377,.687,.022,-2.331,silver,METAL,.002,.01)
    face(.615,.404,.692,.013,-2.333,0x9bacbf,METAL,.015)
    face(0,H+.03,.331,.04,-2.321,0x242b38)
    face(.319,H-.028,.756,.138,-2.322,slot,0,.016,-.014)
    face(.364,H+.031,.522,.051,-2.337,led,DRL,.009)
    if(k===0){
      face(.33,H+.091,.747,.022,-2.331,led,DRL,.009)
      face(.716,H-.091,.743,.207,-2.334,led,DRL,0,-.051)
    }else if(k===1){
      face(0,H+.073,.738,.018,-2.339,[1.17,1.6,2.03],DRL,.008)
      face(.556,H+.022,.702,.033,-2.334,led,DRL,.01)
    }else{
      face(.351,H+.072,.731,.026,-2.337,led,DRL,.023)
      for(let j=0;j<3;j++)face(.548+j*.063,H-.005,.59+j*.063,.059,-2.334,led,DRL)
    }
    // Dark diffuser, metal trim, inset registration panel, reflectors.
    for(const z of [-2.342,2.342]){
      const y=z<0?.408:.498
      face(0,y-.016,.233,.133,z,slot)
      face(0,y,.216,.106,z*1.002,white,8)
    }
    face(0,.274,.76,.129,2.318,trim,0,.021,-.038)
    face(.462,.315,.694,.033,2.329,silver,METAL,.013)
    face(.549,.458,.704,.026,2.321,[.83,.012,.001])
    const H2=tail-.159
    face(0,H2-.041,.751,.141,2.322,0x24131c,0,.016)
    if(k===0){
      for(const x of [.423,.623]){
        b.patch(14,1,(u,v)=>[s*(x+(.063+.021*v)*cos(u*TAU)),H2+.039+(.046+.015*v)*sin(u*TAU),2.332],red,TAIL)
      }
      face(0,tail+.033,.814,.023,2.301,trim)
      face(.52,tail-.012,.575,.073,2.301,trim)
      b.face([0,tail+.058,2.154],[s*.791,tail+.058,2.151],[s*.822,tail+.058,2.319],[0,tail+.058,2.319],trim,METAL)
    }else if(k===1){
      face(0,H2+.059,.746,.024,2.337,red,TAIL,.011)
      face(.37,H2+.036,.732,.041,2.335,red,TAIL,-.061)
      face(.69,H2-.026,.732,.119,2.334,red,TAIL)
    }else{
      face(0,H2+.058,.737,.039,2.335,red,TAIL,.015)
      for(let j=0;j<3;j++)face(.49+j*.097,H2-.034,.556+j*.097,.103,2.331,red,TAIL,0,.016)
    }
    face(0,H2+.117,.208,.025,2.325,[1.89,.016,.002],STOP)
  }
}

// Shared shader for glass, metallic flake paint and brushed alloy. The
// reflected ribbons are anchored to street lights and the tunnel grid.
function plates(){
  const canvas=document.createElement('canvas')
  canvas.width=320;canvas.height=240
  const c=canvas.getContext('2d')
  for(const [i,id] of ['川A·YH070','川G·NF070','川A·JJ070'].entries()){
    const y=i*80
    c.fillStyle=['#244477','#176956','#245780'][i]
    c.fillRect(0,y,320,80)
    c.lineWidth=2;c.strokeStyle='#c0e0df';c.strokeRect(5,y+5,310,70)
    c.font='bold 54px "PingFang SC", sans-serif'
    c.textAlign='center';c.textBaseline='middle';c.fillStyle='#def5ff'
    c.fillText(id,160,y+43,294)
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  return map
}
function finish(wet,sky){
  return new T.ShaderMaterial({
    side:T.DoubleSide,fog:true,uniforms:{wet,sky,plate:{value:plates()},...T.UniformsUtils.clone(T.UniformsLib.fog)},
    vertexShader:`
      #include <fog_pars_vertex>
      attribute vec3 ink;
      attribute vec2 kind;
      attribute vec3 state;
      varying vec3 n,p,tint;
      varying vec2 finish,plateUV;
      void main(){
        vec3 a=position;
        if(kind.x>7.5){
          float f=step(0.,a.z);
          plateUV=vec2(.5+sign(a.z)*a.x/.432,(2.-state.z+(a.y-mix(.408,.498,f))/.106)/3.);
        }else if(kind.x>6.5){
          float r=state.z>1.5?.371:.331;
          float u=-state.x/r;
          vec2 d=vec2(a.y-r,a.z-kind.y);
          a.yz=vec2(r,kind.y)+mat2(cos(u),sin(u),-sin(u),cos(u))*d;
        }
        vec4 w=modelMatrix*instanceMatrix*vec4(a,1.);
        p=w.xyz;n=mat3(instanceMatrix)*normal;
        tint=kind.x==1.?ink*instanceColor:ink;
        finish=vec2(kind.x,state.y);
        vec4 mvPosition=viewMatrix*w;
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <fog_pars_fragment>
      varying vec3 n,p,tint;
      varying vec2 finish,plateUV;
      uniform sampler2D plate;
      uniform float wet;
      uniform vec2 sky;
      void main(){
        float id=finish.x;
        vec3 color=tint;
        if(id>7.5)color=texture2D(plate,plateUV).rgb*.72;
        else if(id>=4.&&id<6.5){
          color*=1.+wet*.09+sky.x*.16-sky.y*.17;
          if(id>5.5)color*=.016+finish.y*2.44;
          else if(id>4.5)color*=.79+1.34*finish.y;
        }else if(id>.5){
          vec3 N=normalize(n+vec3(.00001));
          vec3 E=normalize(cameraPosition-p);
          if(dot(E,N)<0.)N=-N;
          vec3 R=reflect(-E,N);
          float ambient=clamp(.47+.46*N.y-.14*N.x,0.,1.);
          float facing=clamp(1.-dot(E,N),0.,1.);
          float fres=facing*facing*facing;
          float tunnel=1.-smoothstep(0.,16.,max(abs(p.z+580.)-87.,abs(p.x-240.)-10.)+max(0.,p.y-30.));
          float h=mix(.93,.72,tunnel);
          float z=p.z+.58*p.x+4.*R.z;
          float band=abs(fract(z*.125+.5)-.5)*8.;
          float nearness=abs(fract(z/24.+.5)-.5)*24.;
          float light=mix(.49+1.08/(1.+nearness*nearness*.11),.72+.43/(1.+band*band*.68),tunnel);
          vec3 neon=mix(vec3(.084,.45,.88),vec3(.94,.115,.32),.5+.5*sin(z*.18));
          vec3 strip=mix(vec3(.99,.68,.36),neon,tunnel);
          vec3 base=vec3(.052,.083,.162)*(.53+.74*R.y);
          float x=abs(R.x+.09*R.z);
          float roofline=abs(x-.383);
          float crossBar=1.-smoothstep(.01,.41,band);
          float roof=exp(-roofline*51.)+.32*crossBar;
          float horizon=1.-smoothstep(.004,.054,abs(R.y-.13));
          float rows=1.-smoothstep(.004,.069,abs(R.y-.49));
          vec3 env=base+strip*(.36*rows+.46*horizon+.27*crossBar)
            +vec3(.59,.78,1.)*roof*(.32+.49*tunnel);
          float glass=1.-step(.3,abs(id-2.));
          float metal=step(2.5,id);
          float shine=mix(.25,.69,glass)+.22*fres+.17*wet+.08*metal;
          vec3 sun=vec3(.58,.21,.062)*sky.y;
          float windows=smoothstep(.37,.49,abs(fract(6.*R.x+2.3*R.z+.031*p.z)-.5));
          env+=sun*(.14+max(0.,R.y))+.085*sky.x+windows*neon*.106*glass*rows;
          color=tint*(.136+ambient*.62)*light*h*(1.-.67*glass)*(1.+.49*sky.y)
            +max(vec3(0.),env)*shine + vec3(.05,.109,.19)*fres;
        }
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  })
}

// One common 120-ish triangle shell for traffic outside the detail range.
function silhouette(b){
  const stations=[[-2.31,.727,.782],[-1.77,.912,.89],[-1.26,.916,.976],[.36,.912,1.002],[1.69,.953,.988],[2.31,.776,.928]]
  for(const s of signs){
    for(let i=1;i<stations.length;i++){
      const [z,x,y]=stations[i-1],[Z,X,Y]=stations[i]
      b.face([s*x,.191,z],[s*X,.191,Z],[s*X,Y-.06,Z],[s*x,y-.06,z],[.52,.56,.62],PAINT)
      b.face([s*x,y-.06,z],[s*X,Y-.06,Z],[0,Y+.03,Z],[0,y+.03,z],white,PAINT)
    }
    b.face([s*.86,.95,-1.34],[s*.86,.943,1.71],[s*.675,1.44,1.029],[s*.675,1.44,-.559],0x162135,GLASS)
    b.face([s*.82,.953,.163],[s*.824,.953,.293],[s*.68,1.44,.33],[s*.68,1.44,.223],trim)
    const a=s<0?-1.34:1.71,z=s<0?-.559:1.029
    b.face([-.86,.943,a],[.86,.943,a],[.675,1.44,z],[-.675,1.44,z],0x192a42,GLASS)
    b.face([-.762,.211,s*2.31],[.762,.211,s*2.31],[.762,s===-1?.795:.939,s*2.31],[-.762,s===-1?.795:.939,s*2.31],white,PAINT)
    const dz=2.328*s
    if(s<0)b.face([-.52,.309,dz],[.52,.309,dz],[.474,.537,dz],[-.474,.537,dz],slot)
    b.face([-.203,.395,dz*1.004],[.203,.395,dz*1.004],[.203,.515,dz*1.004],[-.203,.515,dz*1.004],0x335976)
    for(const u of signs){
      b.patch(6,1,(i,j)=>[s*.951,.33+sin(i*TAU)*.338*j,u*1.407+cos(i*TAU)*.338*j],(_,j)=>j?tyre:0x4d5768)
      const y=s<0?.634:.789
      b.face([u*.332,y,s*2.335],[u*.733,y,s*2.335],[u*.738,y+.105,s*2.335],[u*.36,y+.083,s*2.335],s<0?led:red,s<0?DRL:TAIL)
    }
  }
  b.face([-.675,1.44,-.559],[.675,1.44,-.559],[.675,1.44,1.029],[-.675,1.44,1.029],white,PAINT)
}

// A single premultiplied pass carries both tyre contact shadows and
// additive irradiance. Rain stretches the lamp reflections towards the eye.
function roadLight(wet,sky){
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,premultipliedAlpha:true,uniforms:{wet,sky},
    vertexShader:`
      attribute vec3 state;
      varying vec3 loc;
      varying vec2 ground,eye;
      void main(){
        vec4 p=instanceMatrix*vec4(position,1.);
        if(abs(p.x)<226.&&abs(p.z+746.)<261.&&abs(instanceMatrix[2].x)>.48){
          float h=instanceMatrix[3].z> -746.?18.5:17.;
          p.y=mix(h,3.085,clamp((abs(p.x)-76.)/136.,0.,1.))+.086;
          if(abs(p.x)>212.)p.y=3.027;
        }
        vec3 view=cameraPosition-instanceMatrix[3].xyz;
        eye=normalize(vec2(dot(view,instanceMatrix[0].xyz),dot(view,instanceMatrix[2].xyz))+.00001);
        ground=p.xz;
        loc=vec3(position.xz,state.y);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform float wet;
      uniform vec2 sky;
      varying vec3 loc;
      varying vec2 ground,eye;
      float jitter(vec2 p){
        vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));
        h+=dot(h,h.yzx+19.19);
        return fract((h.x+h.y)*h.z);
      }
      void main(){
        vec2 p=loc.xy;
        float x=abs(p.x),r=abs(p.y);
        float ss=length(max(vec2(0.),abs(p)-vec2(.76,1.83)));
        float shadow=(1.-smoothstep(.0,.68,ss))*.73;
        float wheel=1.-smoothstep(.048,.27,length(vec2(x-.862,r-1.41)));
        shadow=max(shadow,wheel*.96);
        float side=1.-smoothstep(1.43,2.22,x);
        float forward=max(.0,-p.y-2.14);
        float width=.165+forward*.156;
        float offset=x-.61-.048*forward;
        float beam=exp(-offset*offset/(width*width));
        beam*=smoothstep(0.,1.13,forward)*(1.-smoothstep(.5,9.88,forward))*side;
        float aft=max(0.,p.y-2.16);
        float tail=smoothstep(0.,.42,aft)*exp(-aft*1.24-2.8*(x-.603)*(x-.603));
        vec3 snow=vec3(.119,.194,.285),ruby=vec3(.45,.006,.001)*(1.+1.4*loc.z);
        vec3 glow=snow*beam*.58+ruby*tail*.44;
        if(wet>.01){
          float d=max(0.,r-2.33);
          float spec=0.;
          for(int k=0;k<=1;k++){
            vec2 q=vec2(p.x-(k==0?-.61:.61),sign(p.y)*d);
            float stretch=dot(q,eye);
            float spread=abs(dot(q,vec2(eye.y,-eye.x)));
            float w=.084+.073*d;
            spec+=exp(-pow(spread/w,2.)-.44*d)*smoothstep(.0,.37,stretch);
          }
          float noise=jitter(floor(ground*vec2(14.,34.)));
          float streak=spec*side*(.38+noise*1.61)*(1.-smoothstep(2.13,4.54,d));
          glow+=wet*((p.y<0.?snow*2.43:ruby)*streak+glow*noise);
        }
        gl_FragColor=vec4(glow*(1.+.18*sky.x-.23*sky.y),shadow);
      }`
  })
}

// One screen-facing point, with two optically separated lamps, per distant
// vehicle. Its centre follows the visible end only. Neither lamp pair is
// projected through the roof, even when approaching on the opposite lane.
function distanceLights(group,count,wet,sky){
  const g=new T.BufferGeometry()
  const attr=k=>new T.BufferAttribute(new Float32Array(count*k),k).setUsage(T.DynamicDrawUsage)
  const position=attr(3),flow=attr(4)
  g.setAttribute('position',position);g.setAttribute('flow',flow)
  const material=new T.ShaderMaterial({
    premultipliedAlpha:true,transparent:true,depthWrite:false,uniforms:{wet,sky},
    vertexShader:`
      attribute vec4 flow;
      uniform vec2 sky;
      varying vec4 lum;
      varying float silhouette,tail;
      void main(){
        vec3 look=cameraPosition-position;
        float range=length(look);
        float facing=dot(look/range,flow.xyz);
        tail=step(facing,0.);
        vec4 p=modelViewMatrix*vec4(position+sign(facing)*2.35*flow.xyz,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(3550./max(1.,-p.z),2.,68.);
        float d=abs(facing);
        float intensity=smoothstep(.1,.86,d)*smoothstep(18.,95.,range)
          *(1.-smoothstep(352.,816.,range))*(1.-sky.x*smoothstep(97.,461.,range)-.12*sky.y);
        lum=vec4(mix(vec3(.52,.71,.97),vec3(.97,.014,.002)*(1.+.72*flow.w),tail)*intensity,d);
        silhouette=smoothstep(210.,216.,range)*(1.-smoothstep(238.,510.,range));
      }`,
    fragmentShader:`
      uniform float wet;
      varying vec4 lum;
      varying float silhouette,tail;
      void main(){
        vec2 p=gl_PointCoord-.5;
        p.x=abs(p.x)-.126*lum.w;
        float r=dot(p,p);
        float glow=exp(-r*142.)*.48+exp(-r*33.)*.102;
        float core=exp(-r*640.);
        float a=silhouette*(1.-smoothstep(.094,.158,length(p*vec2(1.4,.88))));
        gl_FragColor=vec4(lum.xyz*(glow*(1.+.41*wet)+core*silhouette)+vec3(.021,.026,.059)*a,a*.88);
      }`
  })
  const lights=new T.Points(g,material)
  lights.frustumCulled=false;lights.name='车流 · 远光'
  group.add(lights)
  return {position,flow,lights}
}

const paints=[0xe53426,0xc9d7e3,0x30516b,0xd6c8bd,0x244968,0xd4ab79,0x567b8e,0x175450,0x435071,0xdbe3dd,0x8a96a8].map(c=>new T.Color(c))
function fleet(group,geometry,material,capacity,name){
  const state=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('state',state)
  const m=new T.InstancedMesh(geometry,material,capacity)
  m.name='车流 · '+name;m.frustumCulled=false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.count=0
  group.add(m)
  return m
}
function slow(phase){
  // Short braking phase and a long, smooth return to nominal lane spacing.
  return ease(phase/.236)-ease((phase-.246)/.754)
}
export function createTraffic(group,profile,random){
  const lanes=[]
  function lane(x,z,y,len,count,v,bridge=false){
    const seed=len*random()
    for(let j=0;j<count;j++){
      const i=lanes.length
      const phase=(i*.618034)%1
      lanes.push({x,z,y,len,v,bridge,shift:seed+(j+random()*.65)*len/count,
        phase,start:slow(phase),model:(i*2+Math.floor(i/7))%3,paint:paints[(i+Math.floor(i/61)*3+9)%paints.length]})
    }
  }
  // Preserve the road layout, per-lane speed, and the original seeded stream.
  for(const s of signs){
    for(const d of signs){
      lane(s*80+d*2,-575,3.003,2480,35,d*14)
      lane(s*80+d*5.8,-575,3.003,2480,27,d*10)
      lane(s*240+d*2.41,-575,15.44,2480,38,d*28)
      lane(s*240+d*6.45,-575,15.44,2480,34,d*23)
      for(const x of [160,320,400,480])lane(s*x+d*2.22,-575,3.003,2480,15,d*13)
    }
    for(const z of [-520,-970])for(const d of [1.85,5.47])lane(0,z,d*s,1270,17,s*(d>3?11:15),true)
  }
  const wet={value:0},sky={value:new T.Vector2()},material=finish(wet,sky)
  const sets=['流线双门','全景轿车','旅行跨界','道路轮廓'].map((name,k)=>{
    const b=new Skin()
    if(k===3)silhouette(b)
    else coachwork(b,k)
    const m=fleet(group,b.geometry(),material,k===3?lanes.length:96,name)
    m.setColorAt(0,paints[0]);m.instanceColor.setUsage(T.DynamicDrawUsage)
    return m
  })
  // Subdivision keeps the beam on the road over bridge crests.
  const plane=new T.PlaneGeometry(4.46,19.1,2,10).rotateX(-PI/2).translate(0,.061,-2.55)
  const spill=fleet(group,plane,roadLight(wet,sky),lanes.length,'路面照明')
  const batches=[...sets,spill]
  const {position,flow,lights}=distanceLights(group,lanes.length,wet,sky)
  const car=new T.Object3D()
  const observer=new T.Vector3()
  let time
  function update(t,camera,weather,weights){
    wet.value=weights?.rain??+(weather==='rain')
    sky.value.set(weights?.mist??+(weather==='mist'),weights?.dusk??+(weather==='dusk'))
    if(time===t&&observer.equals(camera))return
    observer.copy(camera);time=t
    for(const m of batches)m.count=0
    let num=0
    for(let i=0;i<lanes.length;i++){
      const a=lanes[i],d=Math.sign(a.v)
      const phase=((a.phase+t*.092)%1+1)%1
      const journey=t*a.v+d*2.42*(a.start-slow(phase))
      const brake=ease(phase*29)*ease((.162-phase)*21)
      const p=(a.shift+journey+a.len*256)%a.len-a.len*.5
      let dx=0,dy=0,dz=-d
      if(a.bridge){
        const start=profile(p,a.z),next=profile(p+d,a.z)
        const h=abs(p)>212?3.003:start[1]+.027
        car.position.set(p,h,start[2]+a.y)
        dz=next[2]-start[2];dy=next[1]-start[1]
        const l=1/sqrt(1+dy*dy+dz*dz)
        dx=d*l;dy*=l;dz*=l
      }else car.position.set(a.x,a.y,a.z-p)
      const dist=car.position.distanceToSquared(observer)
      if(dist>819*819)continue
      if(dist>21*21){
        const q=car.position
        position.setXYZ(num,q.x,q.y+.735,q.z)
        flow.setXYZW(num++,dx,dy,dz,brake)
      }
      if(dist>=215*215)continue
      if(a.bridge)car.rotation.set(Math.asin(dy),Math.atan2(-dx,-dz),0,'YXZ')
      else car.rotation.set(0,d===1?0:PI,0,'YXZ')
      car.updateMatrix()
      const m=sets[dist<46*46?a.model:3]
      if(dist<171*171){
        spill.geometry.attributes.state.setXYZ(spill.count,0,brake,0)
        spill.setMatrixAt(spill.count++,car.matrix)
      }
      if(m===sets[3]){
        const scale=a.model===0?.945:a.model===2?1.13:1
        for(let col=4;col<=6;col++)car.matrix.elements[col]*=scale
      }
      m.geometry.attributes.state.setXYZ(m.count,journey*d,brake,a.model)
      m.setColorAt(m.count,a.paint)
      m.setMatrixAt(m.count++,car.matrix)
    }
    lights.geometry.setDrawRange(0,num)
    position.needsUpdate=flow.needsUpdate=true
    for(const m of batches){
      m.visible=m.count>0
      if(!m.visible)continue
      m.instanceMatrix.needsUpdate=m.geometry.attributes.state.needsUpdate=true
      if(m.instanceColor)m.instanceColor.needsUpdate=true
    }
  }
  return {update}
}
