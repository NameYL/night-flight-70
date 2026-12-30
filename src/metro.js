import * as T from 'three'

// Chengdu · line 70. All moving scenery is visual only. Distances in metres.
// z is the centre of the stopped consist. A single trip is monotonic, with
// no modulo jump, so a chase camera can follow one train through the stop.
export const metroLine=Object.freeze({x:-402.75,y:14.87,z:-410,length:76,period:32,dwell:6,speed:26})
const {x:X,y:Y,z:Z,length:L,period,dwell,speed}=metroLine
const PI=Math.PI,TAU=PI*2,{abs,min,max,pow,sin,cos}=Math
const sides=[-1,1]
export function getTrainZ(t){
  // Integral of smoothstep velocity. Acceleration falls to zero at both
  // the platform and the transition to cruise speed.
  const a=16,s=t<0?-t:max(0,t-dwell),u=s/a
  const d=s>=a?s-.5*a:a*u*u*u*(1-u*.5)
  return Z+(t<0?speed:-speed)*d
}

const palette=new Map()
function rgb(c){
  if(Array.isArray(c))return c
  if(!palette.has(c))palette.set(c,new T.Color(c).toArray())
  return palette.get(c)
}
const C=(c,k)=>rgb(c).map(v=>v*k)
const mix=(a,b,v)=>rgb(a).map((k,i)=>k+(rgb(b)[i]-k)*v)
const pearl=0xc5d8de,ink=0x0c1424,teal=0x007873,sea=0x07383f,steel=0x526377,brass=0xc99047
const dark=0x202637,gold=0xe6ad5c
const white=C(0xeaffff,2.18),warm=C(0xffd083,1.94),jade=C(0x28f7db,1.52)
const glass=0x22334b,mirror=0x849bad,stop=C(0xff2714,2.91)

// One shared atlas. Portraits are distant rider silhouettes, behind
// the glazing. The ornamental band is a river of hibiscus and gold silk.
function atlas(){
  const canvas=document.createElement('canvas')
  canvas.width=2048;canvas.height=1024
  const c=canvas.getContext('2d',{alpha:false})
  const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const dot=(x,y,r,color,h=r,angle=0)=>{
    c.beginPath();c.ellipse(x,y,r,h,angle,0,TAU);c.fillStyle=color;c.fill()
  }
  const path=(pts,color,k)=>{
    c.beginPath()
    for(const [x,y] of pts)c.lineTo(x,y)
    c.strokeStyle=color;c.lineWidth=k;c.stroke()
  }
  const grad=(...inks)=>{
    const g=c.createLinearGradient(0,0,0,256)
    inks.forEach((s,i)=>g.addColorStop(i/(inks.length-1),s))
    fill(0,0,512,256,g)
  }
  const text=(message,x,y,size,color,maxw=505,serif=false)=>{
    c.font='700 '+size+'px '+(serif?'"Kaiti SC","Songti SC",serif':'"PingFang SC","Noto Sans CJK SC",sans-serif')
    c.fillStyle=color;c.textBaseline='middle';c.textAlign='center';c.fillText(message,x,y,maxw)
  }
  function emblem(x,y,r){
    c.save();c.translate(x,y);c.scale(r,r)
    for(let i=0;i<5;i++){
      c.rotate(TAU/5)
      dot(0,-.53,.44,'#e97468',.55,.15)
      dot(-.09,-.51,.28,'#fcac83',.49,-.45)
      dot(0,-.23,.21,'#c43637',.35,-.4)
      for(const u of [-.16,.06,.21])path([[0,0],[u,-.73]],'#ffd397',.023)
    }
    dot(0,0,.246,'#eda750');dot(.04,-.04,.127,'#fff0bd')
    c.restore()
  }
  for(let tile=0;tile<16;tile++){
    c.save();c.translate((tile%4)*512,Math.floor(tile/4)*256)
    c.beginPath();c.rect(0,0,512,256);c.clip()
    if(tile===0){
      grad('#167d7b','#04444e','#0b2737')
      fill(0,16,512,5,'#dfa656');fill(0,234,512,5,'#dfa656')
      dot(76,122,57,'#fff2ce',76)
      text('70',75,124,87,'#054244',99)
      text('浣 花 里',313,104,123,'#fff4db',328)
      text('HUANHUALI',306,192,44,'#87fff2',284)
    }else if(tile===1||tile===15){
      grad('#080f19','#0d1926')
      const a=tile===1?'#ffba3d':'#76ffcc'
      text(tile===1?'70  西岭雪山':'70  浣花里',256,99,121,a,463)
      text(tile===1?'XILING   /   EXPRESS':'HUANHUALI',256,193,52,a,427)
      for(let i=0;i<512;i+=6)fill(i,0,1.4,256,'#09132290')
      for(let i=0;i<256;i+=7)fill(0,i,512,1.5,'#0913229f')
    }else if(tile===2){
      grad('#143f4b','#0c2033')
      emblem(76,118,62)
      text('浣花里站',317,99,101,'#fff0d1',338,true)
      text('HUANHUALI  STATION',310,192,43,'#f8c982',346)
    }else if(tile===3){
      fill(0,0,512,256,'#07383f')
      emblem(79,126,62)
      text('蓉城快线',316,103,112,'#ffdda0',317,true)
      text('CHENGDU  ·  70',306,187,46,'#7fe5d6',311)
    }else if(tile<8){
      grad('#3b4142','#ffc387','#ffdfac','#d2a781','#a06542','#28374b')
      fill(0,6,512,19,'#ffefd1')
      fill(0,47,512,3,'#724c37')
      for(let j=0;j<2;j++){
        const x=19+j*250
        fill(x,78,222,117,'#705353');fill(x+6,84,210,99,'#473d47')
        fill(x+6,87,210,5,'#ffbb71')
        for(let k=0;k<12;k++)fill(x+11+k*17,105+(k%3)*13,9,21,'#ca93573f')
      }
      for(let i=0;i<8;i++){
        const x=31+i*66
        fill(x,45,4,25,'#593d31')
        path([[x+2,66],[x-7,81],[x+11,81],[x+2,66]],'#8e4428',5)
      }
      for(let j=0;j<4;j++){
        const x=29+((tile*71+j*129)%443)
        const y=113+29*((j+tile)%3)
        if(tile===6&&j!==0||tile===7&&j===2||tile===5)continue
        dot(x-2,y,17,'#372936',22)
        dot(x-5,y-8,18,'#282030',16)
        dot(x,y+77,34,j%2?'#373144':'#473640',54)
        path([[x-12,y+48],[x-32,y+70],[x-37,y+41]],'#3b3040',13)
        fill(x-43,y+24,14,24,'#57484f')
      }
      fill(247,12,6,238,'#e6c397')
      fill(254,12,2,238,'#72513e')
      fill(0,223,512,33,'#16283e')
    }else if(tile===8){
      grad('#0c1426','#20334c','#283650','#121a2a')
      for(let i=0;i<7;i++)path([[18+i*81,0],[-42+i*81,256]],'#7daac313',i%2?15:4)
      for(const s of sides){
        path([[256+s*88,253],[256+s*119,187],[256+s*54,162]],'#0a131f',7)
        path([[256+s*15,155],[256+s*155,181]],'#061327',6)
      }
      fill(249,0,9,256,'#0c1924')
    }else if(tile===9){
      grad('#063d49','#006e69','#074350')
      for(let j=0;j<14;j++){
        const pts=[]
        for(let x=0;x<=512;x+=4)pts.push([x,57+j*12+36*sin(TAU*x/512+j*.18)])
        path(pts,j%5===0?'#ffc17d':'#87e3bf86',j%5===0?6:2)
      }
      emblem(144,156,77);emblem(338,76,50)
    }else if(tile===10){
      // Hand-painted panda seal.
      fill(0,0,512,256,'#06333e')
      for(const s of sides)dot(256+s*131,66,70,'#090f1b',43)
      dot(256,134,178,'#ffedcb',99)
      for(const s of sides){
        dot(256+s*79,119,48,'#10182a',31,-s*.44)
        dot(256+s*63,107,12,'#fff8dd',8)
      }
      dot(256,156,18,'#111625',8)
      path([[227,172],[245,179],[256,173],[267,179],[285,172]],'#222735',5)
    }else if(tile===11){
      grad('#231811','#081722','#141520')
      text('开往  西岭雪山',217,91,88,'#ffbb55',382)
      text('XILING   ›   70',220,192,55,'#fff0c5',303)
      for(const s of sides)path([[476,122],[439,122+s*52]],'#ffcc6f',10)
      for(let i=0;i<256;i+=6)fill(0,i,512,1.5,'#090e209a')
    }else if(tile===12){
      grad('#082e3d','#12545a','#302333')
      for(let j=0;j<8;j++){
        const x=39+j*72
        path([[x,264],[x-64*sin(j*11),-12]],'#9df9de44',8)
        for(let i=0;i<4;i++)dot(x+17,164-40*i,9,'#71efc285',44,1.06*sin(i+j))
      }
      for(const y of [24,29,237])fill(0,y,512,3,'#feb85c')
    }else if(tile===13){
      fill(0,0,512,256,'#626474')
      for(let i=0;i<4;i++){
        const y=16+i*64
        fill(24,y,464,38,'#262c3c');fill(28,y,457,29,'#414559')
        for(const x of [118,343]){
          fill(x-21,y,83,29,'#151e2d');fill(x-9,y+5,54,14,'#9f7544')
        }
      }
    }else{
      grad('#103342','#12636a','#123850')
      for(let j=0;j<512;j+=32){
        fill(j,0,6,256,'#072337');fill(j+7,0,2,256,'#8edddd')
      }
    }
    c.restore()
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return tex
}

// Hierarchical index ranges avoid a draw per rail, passenger or light.
const PAINT=1,GLASS=2,CAB=3,LED=4,MARK=6,GLIDE=7,FLOOR=8,TACTILE=9
class Loft {
  p=[];tone=[];st=[];tag=[];ix=[[],[],[]]
  level=0
  door=0
  patch(n,m,point,color,tile=-1,style=0){
    const base=this.p.length/3
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const u=i/n,v=j/m
      this.p.push(...point(u,v));this.st.push(u,v)
      this.tone.push(...rgb(typeof color==='function'?color(u,v):color))
      this.tag.push(tile,style,this.door)
      if(i<n&&j<m){
        const a=base+i*(m+1)+j
        this.ix[this.level].push(a,a+m+1,a+1,a+1,a+m+1,a+m+2)
      }
    }
  }
  face(a,b,c,d,col,tile=-1,style=0){
    this.patch(1,1,(u,v)=>v?(u?c:d):(u?b:a),col,tile,style)
  }
  box(x,y,z,w,h,d,c,style=0){
    const l=x-w/2,r=x+w/2,lo=y-h/2,hi=y+h/2,F=z+d/2,B=z-d/2
    for(const a of sides){
      const f=a===1?F:B,p=a===1?r:l
      this.face([l,lo,f],[r,lo,f],[r,hi,f],[l,hi,f],C(c,.84),-1,style)
      this.face([p,lo,F],[p,lo,B],[p,hi,B],[p,hi,F],c,-1,style)
    }
    this.face([l,hi,F],[r,hi,F],[r,hi,B],[l,hi,B],C(c,1.08),-1,style)
    this.face([l,lo,F],[r,lo,F],[r,lo,B],[l,lo,B],C(c,.64),-1,style)
  }
  // A rectangle on a side elevation, facing either side of the line.
  panel(x,y,z,w,h,col,tile=-1,style=0,s=1){
    this.patch(1,1,(u,v)=>[x,y+(v-.5)*h,z+(.5-u)*w*s],col,tile,style)
  }
  // Profile sweeps travel from z0 to z1 in the direction of the track.
  sweep(z0,z1,profile,c,style=0){
    const m=profile.length-1
    this.patch(1,m,(u,v)=>[...profile[Math.round(m*v)],z0+u*(z1-z0)],c,-1,style)
  }
  mesh(name,mat){
    const g=new T.BufferGeometry()
    for(const [key,values,d] of [['position',this.p,3],['ink',this.tone,3],['uv',this.st,2],['code',this.tag,3]])g.setAttribute(key,new T.Float32BufferAttribute(values,d))
    const [a,b,c]=this.ix
    g.setIndex(a.concat(b,c));g.computeBoundingSphere()
    g.userData.range=[a.length,a.length+b.length,a.length+b.length+c.length]
    const mesh=new T.Mesh(g,mat);mesh.name=name
    return mesh
  }
}
function material(){
  return new T.ShaderMaterial({
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),map:{value:atlas()},clock:{value:0},wet:{value:0},dusk:{value:0}},
    fog:true,side:T.DoubleSide,
    vertexShader:`
      #include <fog_pars_vertex>
      attribute vec3 ink,code;
      varying vec3 tint,p;
      varying vec4 tag;
      uniform float clock;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        tag=vec4(uv,code.xy);
        float phase=mod(clock,32.);
        float stop=step(phase,6.)*(1.-smoothstep(41.,54.,abs(world.z+410.)));
        float open=stop*smoothstep(.31,1.26,phase)*(1.-smoothstep(4.12,5.43,phase));
        world.z+=code.z*open;
        p=world.xyz;
        tint=ink;
        if(code.y==4.){
          if(stop>.5&&code.x==1.)tag.z=15.;
          tint*=.93+.09*sin(clock*4.27);
        }
        if(code.y==6.)tint=mix(tint,vec3(.026,1.87,.45),open);
        if(code.y==7.)tint*=.34+.91*pow(.5+.5*cos(p.z*.36+clock*4.6),4.);
        vec4 mvPosition=viewMatrix*world;
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <fog_pars_fragment>
      uniform float wet,dusk;
      uniform sampler2D map;
      varying vec3 tint,p;
      varying vec4 tag;
      void main(){
        vec3 c=tint;
        if(tag.z>-.5){
          float id=floor(tag.z+.5);
          vec2 tile=vec2(mod(id,4.),3.-floor(id*.25));
          vec2 st=tile+mix(vec2(.006,.013),vec2(.994,.987),tag.xy);
          c*=texture2D(map,st*.25).rgb;
        }
        if(tag.w>.5&&tag.w<2.5){
          vec3 V=normalize(cameraPosition-p);
          float pane=step(1.5,tag.w);
          float u=p.z+V.z*(4.+pane*5.)+1.82*V.x;
          float d=abs(fract(u*.125+.5)-.5);
          float light=.38/(1.+d*d*330.);
          float stripe=abs(fract((p.y-V.y*1.42)*.48)-.5);
          float gloss=(.084+.19*pane+.074*wet)/(1.+stripe*stripe*583.);
          vec3 neon=mix(vec3(.18,.65,.88),vec3(.89,.27,.54),.5+.5*sin(.11*u));
          vec3 sheen=mix(neon,vec3(1.,.67,.32),.32*dusk);
          c=c*(.82+.19*light)+sheen*(gloss+light*(.13+.67*pane));
          c+=vec3(.045,.061,.117)*pane;
        }
        if(tag.w>2.5&&tag.w<3.5){
          vec2 u=tag.xy;
          float reflection=exp(-abs(u.x-.19-.41*u.y)*26.);
          float rim=step(.038,min(min(u.x,u.y),min(1.-u.x,1.-u.y)));
          c=mix(vec3(.002,.008,.014),mix(vec3(.012,.019,.05),vec3(.065,.103,.164),u.y),rim);
          c+=vec3(.055,.067,.104)*reflection;
          c*=.68+.32*smoothstep(.003,.022,abs(u.x-.43));
        }
        if(tag.w>3.5&&tag.w<4.5)c*=.81+.19*cos(160.*tag.y);
        if(tag.w>7.5){
          vec3 view=normalize(cameraPosition-p);
          vec2 o=p.xz+vec2(402.75,410.);
          vec2 edge=abs(fract(o*.826+.5)-.5);
          float joint=1.-smoothstep(.0,.013,min(edge.x,edge.y));
          float col=abs(fract(o.y/5.48+.5)-.5)*5.48;
          float shade=length(vec2(o.x+6.22,col));
          float ao=smoothstep(.02,.86,shade)*smoothstep(-8.16,-7.,o.x);
          float dist=abs(o.x+2.18);
          vec2 q=o-.84*view.xz/max(.38,view.y);
          float skylight=1.-smoothstep(.0,.08,abs(fract(q.x*.57+.5)-.5));
          float post=abs(fract((o.y-view.z*1.6)/5.48+.5)-.5);
          float pool=1.-smoothstep(.0,.17,post);
          c=vec3(.075,.082,.095)*(.5+.5*ao)*(.95-.47*joint);
          c+=vec3(.021,.18,.158)*pool*exp(-.43*abs(q.x+6.2));
          c+=vec3(.86,.51,.19)*(.09+.071*skylight)*exp(-.33*dist);
          c+=vec3(.183,.097,.038)*skylight*(.25+.51*wet)*ao;
          if(tag.w>8.5){
            vec2 rib=fract(o*vec2(10.,10.))-.5;
            c=vec3(.61,.264,.015)+vec3(.38,.17,.029)*(1.-smoothstep(.16,.31,length(rib)));
          }
        }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  })
}

// The nose is lofted around a raked panoramic screen. Lamp bezels
// and the illuminated whiskers use the same curve as the fairing.
function cab(g,s){
  const at=(x,y)=>{
    const taper=.72*pow(max(0,(y-1.22)/2.52),1.42)
    const curve=.366*x*x+.38*pow(x,8)
    return s*(L*.5-taper-curve-.12*pow(max(0,1.13-y),2))
  }
  const width=y=>1.63-.087*pow(abs(y-2)/1.79,2)-.168*pow(max(0,(y-3.01)/.82),2)
  function pt(u,y,d=0){
    return [u*width(y),y,at(u,y)+s*d]
  }
  const band=(u,v,low,high,d=0)=>pt(u,low+(high-low)*v,d)
  g.level=0
  g.patch(18,10,(u,v)=>band(2*u-1,v,.44,3.72),(_,v)=>v<.26?teal:pearl,-1,PAINT)
  for(const a of sides){
    g.patch(6,7,(u,v)=>{
      const y=.465+v*3.23
      const p=pt(a,y)
      return [p[0]*u+a*1.574*(1-u)+a*.078*sin(u*PI),y,s*35.38*(1-u)+p[2]*u]
    },(_,v)=>v<.22?sea:pearl,-1,PAINT)
    const lamp=s<0?white:stop
    g.patch(9,2,(u,v)=>pt(a*(.255+.684*u),1.02+.23*u+(.37-.12*u)*v,.045),ink)
    g.patch(9,1,(u,v)=>pt(a*(.348+.563*u),1.278+.166*u+.078*v,.067),lamp)
    g.patch(5,1,(u,v)=>pt(a*(.372+.238*u),1.153+.066*u+.061*v,.066),lamp)
    g.patch(8,1,(u,v)=>pt(a*(.426+.54*u),1.016+.214*u+.025*v,.063),gold)
    g.patch(10,1,(u,v)=>pt(a*u,.638+.244*u*u+.074*v,.051),jade)
    g.patch(10,1,(u,v)=>pt(a*u,.782+.245*u*u+.037*v,.059),brass)
    g.patch(7,5,(u,v)=>{
      const y=1.811+v*1.24
      const p=pt(a,y)
      return [p[0]*u+a*1.599*(1-u)+a*(.014+.078*sin(u*PI)),y,s*35.51*(1-u)+p[2]*u]
    },glass,-1,CAB)
    for(const [y,w,c] of [[.732,.085,gold],[1.523,.099,teal],[1.649,.033,brass],[3.357,.047,jade]]){
      g.patch(7,1,(u,v)=>{
        const h=y+w*v+.079*u
        const p=pt(a,h)
        return [p[0]*u+a*1.61*(1-u)+a*(.018+.076*sin(u*PI)),h,s*35.35*(1-u)+p[2]*u]
      },c)
    }
  }
  g.patch(18,8,(u,v)=>pt(u*2-1,1.68+v*1.68-.079*sin(u*PI),.041),ink)
  g.patch(18,8,(u,v)=>pt((u*2-1)*.939,1.786+v*1.248-.085*sin(u*PI),.065),0x919fb1,8,GLASS)
  g.patch(14,2,(u,v)=>pt((2*u-1)*s*.57,2.998+v*.339,.097),[1.93,1.87,1.55],1,LED)
  g.patch(14,1,(u,v)=>pt(2*u-1,3.381+v*.039+.087*sin(PI*u),.021),jade)
  g.patch(6,2,(u,v)=>pt(s*(u-.5)*.294,1.008+.412*v,.033),[.74,.83,.89],10)
  g.patch(18,2,(u,v)=>{
    const p=pt(2*u-1,3.72);p[2]=s*35.38+(p[2]-s*35.38)*v
    p[1]+=.059*sin(PI*u);return p
  },pearl,-1,PAINT)
  g.box(0,.553,36.01*s,2.87,.227,1.89,sea)
  g.box(0,1.513,35.49*s,3.07,2.12,.19,sea)
  g.level=1
  g.box(0,.511,37.873*s,.87,.191,.21,dark)
  g.box(0,.54,37.991*s,.57,.126,.12,ink)
}

function car(g,i){
  const center=-28.5+i*19,k=i===0?-1:i===3?1:0
  const a=center-(k<0?6.94:9.27),b=center+(k>0?6.94:9.27)
  const size=b-a,mid=(a+b)*.5
  g.level=0
  g.box(0,.624,mid,2.93,.51,size,sea)
  g.box(.282,1.096,mid,2.606,.84,size,teal,PAINT)
  g.box(.274,2.036,mid,2.55,1.85,size,ink)
  g.box(0,3.289,mid,3.125,.485,size,pearl,PAINT)
  for(const side of sides){
    const x=1.58*side
    g.level=0
    g.sweep(a,b,[[side*1.61,3.08],[side*1.609,3.301],[side*1.568,3.574],[side*1.433,3.712],[side*1.247,3.76],[0,3.786]],(_,v)=>mix(pearl,0x627690,v),PAINT)
    g.panel(side*1.615,3.375,mid,size,.053,jade)
    g.panel(side*1.608,.729,mid,size,.117,gold)
    const edges=[a,center-5.82,center-4.1,center-.86,center+.86,center+4.1,center+5.82,b]
    for(let j=0;j<8;j+=2){
      const z=.5*(edges[j]+edges[j+1]),w=edges[j+1]-edges[j]
      g.panel(x,2.398,z,w,1.518,glass,-1,GLASS)
      g.panel(side*1.607,1.615,z,w,.239,pearl,-1,PAINT)
      g.panel(side*1.631,1.639,z,w,.044,[1.02,.63,.301])
      g.panel(side*1.606,1.143,z,w,.628,[.87,.88,.97],9,0,side)
    }
    for(const s of sides){
      const z=center+s*2.48
      g.level=0
      g.panel(side*1.594,2.384,z,2.867,1.234,[1.08,.99,.96],4+(i+2+(s===side?0:1)+Number(s<0))%4,GLASS,side)
      g.level=1
      g.panel(side*1.617,2.367,z,.062,1.321,dark)
      g.panel(side*1.615,3.056,z,2.886,.038,warm)
      g.panel(side*1.615,1.776,z,2.887,.042,mirror)
      g.panel(side*1.619,3.204,z,1.59,.248,[1.55,1.76,1.86],1,LED,side)
    }
    for(const j of [-1,0,1]){
      const z=center+j*4.96
      g.level=0
      if(side>0)g.panel(side*1.633,1.994,z,1.87,2.418,0x201c28)
      else{
        // Recessed vestibule visible when the platform doors slide apart.
        g.panel(-1.031,1.994,z,1.793,2.229,[.96,.92,.94],5)
        g.level=1
        for(const h of sides){
          g.box(-1.322,1.981,z+h*.884,.624,2.238,.081,0x344553)
          g.box(-1.174,1.924,z+h*.587,.061,2.087,.06,gold)
          g.box(-1.347,1.376,z+h*.787,.477,.526,.186,sea)
        }
        g.box(-1.319,.921,z,.724,.081,1.74,0xb19372)
        g.box(-1.683,.959,z,.056,.042,1.716,warm)
        g.box(-1.224,1.115,z,.339,.361,1.512,teal)
        g.box(-1.253,1.342,z,.422,.093,1.502,brass)
        g.box(-1.282,3.05,z,.492,.066,1.749,warm)
        g.level=0
      }
      for(const h of sides){
        const q=z+.443*h
        if(side<0)g.door=h*.843
        g.panel(side*1.645,2.003,q,.85,2.336,0x98c3c6,-1,PAINT)
        g.panel(side*1.661,2.387,q,.668,1.188,ink)
        g.panel(side*1.673,2.392,q,.594,1.052,[.71,.71,.81],6,GLASS)
        g.level=1
        g.panel(side*1.657,1.226,q,.85,.671,teal)
        g.panel(side*1.663,1.511,q,.85,.05,gold)
        g.panel(side*1.676,1.692,q,.802,.022,silver)
        g.door=0
        g.level=0
      }
      g.panel(side*1.657,3.235,z,.607,.081,warm,-1,side<0?MARK:0)
    }
    for(const sign of sides){
      const short=k===sign
      const z=center+sign*(short?6.441:7.591)
      g.level=0
      g.panel(side*1.608,2.406,z,short?.895:3.039,1.237,[.93,.91,.97],short?10:4+(i+(sign>0?1:0))%4,GLASS,side)
      if(!short){
        g.panel(side*1.615,1.154,z,1.831,.642,[1.18,1.25,1.23],3,0,side)
        g.level=1
        g.panel(side*1.614,2.431,z,.047,1.294,dark)
        g.panel(side*1.621,3.061,z,2.93,.035,warm)
      }
    }
    g.level=1
    for(const j of [-1,1]){
      const z=center+j*6.175
      if(side>0)g.box(0,.434,z,1.473,.279,2.701,dark)
      for(const y of [-.87,.87]){
        const spoke=(u,v)=>[side*(.716+v*.119),.334+.33*sin(u*TAU),z+y+.33*cos(u*TAU)]
        g.patch(12,1,spoke,tyre)
        g.patch(12,3,(u,v)=>[side*.836,.334+.332*v*sin(u*TAU),z+y+.332*v*cos(u*TAU)],(_,v)=>v>.75?tyre:v>.46?steel:dark)
      }
      g.box(side*1.117,.385,z,.218,.134,2.626,0x364558)
      g.box(side*1.209,.327,z,.074,.061,2.244,steel)
    }
    g.box(side*1.293,3.798,mid,.118,.071,size,mirror)
    g.level=2
    for(let j=1;j<9;j++)g.box(side*1.23,.375,a+j*size*.1,.18,.236,.134,steel)
  }
  g.level=1
  for(const j of [-1,1]){
    const z=center+3.46*j
    g.box(0,3.835,z,1.917,.216,3.014,0x7d899b)
    g.box(0,3.947,z,1.651,.034,2.833,0x364859)
    g.level=2
    for(let k=0;k<15;k++)g.box(0,3.995,z-1.334+k*.191,1.556,.081,.036,steel)
    g.level=1
  }
  if(i<3){
    g.level=0;g.box(0,2.078,center+9.5,2.97,3.11,.53,ink)
    g.level=1
    for(let j=0;j<4;j++)g.box(0,2.119,center+9.29+j*.137,3.105,3.137,.075,0x313845)
  }
}
const silver=0x9daebd,tyre=0x11131e
function consist(g){
  for(let i=0;i<4;i++)car(g,i)
  for(const s of sides)cab(g,s)
}

// A single centre support leaves the existing two traffic lanes open.
// The track overhangs the median on a tapered concrete cantilever.
function track(g,lo,hi,hit){
  const z=(lo+hi)*.5,d=hi-lo
  g.box(0,-.764,z,4.22,1.094,d,0x41536a)
  g.box(0,-1.33,z,3.46,.305,d,0x27384d)
  hit(0,-.694,z,4.38,1.614,d)
  for(const s of sides){
    g.box(s*2.179,-.291,z,.212,1.066,d,0x354b5b)
    g.box(s*2.291,-.561,z,.048,.084,d,jade)
    g.box(s*2.196,.254,z,.208,.065,d,brass)
    g.box(s*2.172,-.955,z,.234,.073,d,0x91a6ab)
    g.box(s*.779,-.08,z,.111,.164,d,mirror)
    g.box(s*1.822,-.04,z,.197,.143,d,teal)
    hit(s*2.17,-.342,z,.31,1.324,d)
  }
  for(let start=lo;start<hi;start+=30){
    const p=start+15
    g.level=0
    g.box(2.75,-7.205,p,1.247,9.398,1.64,0x586476)
    g.box(2.75,-10.841,p,1.53,2.052,1.86,dark)
    g.box(.64,-1.921,p,6.09,.924,2.326,0x4d5d72)
    g.box(2.614,-2.588,p,1.945,.647,1.826,steel)
    hit(2.75,-7.151,p,1.48,9.65,1.9)
    hit(.64,-1.916,p,6.102,1.02,2.376)
    hit(2.578,-2.691,p,1.978,.98,1.943)
    for(const s of sides){
      const q=p+s*1.05
      g.face([-2.398,-2.32,q],[2.657,-2.32,q],[2.613,-3.97,q],[.23,-3.167,q],0x536679)
      g.level=1
      g.panel(2.75+.635*s,-7.028,p,.121,6.15,jade)
        for(let j=0;j<3;j++){
        const q=p-10+j*10
        g.panel(2.327*s,-.107,q,1.944,.086,warm,-1,GLIDE)
        g.panel(2.337*s,-.117,q+1.69,.853,.087,jade)
      }
      g.level=0
    }
    g.box(2.753,-10.094,p,1.569,.126,1.891,brass)
    hit(.86,-2.844,p,3.22,1.014,2.093)
    hit(2.181,-3.516,p,1.36,.925,2.1)
    g.level=2
    for(let j=0;j<10;j++){
      const q=start+j*3
      g.face([-1.968,-.189,q],[1.968,-.189,q],[1.968,-.189,q+3],[-1.968,-.189,q+3],0xa4aebd,13)
    }
    g.level=0
  }
}

function hall(g,hit){
  // Side platform. A faceted jade canopy rises in five fluted petals.
  const n=5,bay=16.44,outer=-8.673,east=2.98,span=east-outer
  const length=n*bay,center=(outer+east)*.5
  g.box(-5.102,.235,Z,6.636,1.232,length,0x515973)
  g.box(-5.102,.846,Z,6.597,.086,length,0x9a9892,FLOOR)
  g.box(-2.181,.898,Z,.298,.025,length,0xffbe41,TACTILE)
  g.box(-1.82,.714,Z,.061,.156,length,warm)
  g.box(-8.396,.551,Z,.213,1.31,length,sea)
  g.box(-8.403,.922,Z,.147,.117,length,jade)
  hit(-5.102,.277,Z,6.768,1.57,length)
  // The roof is highest at the free edge. Layered fasciae remain visible
  // from the parallel race corridor, the track, and the cross streets.
  const roof=(u,v,z0,h=0)=>{
    const wave=sin(v*PI)
    const lift=.47*pow(u,4)+.284*pow(abs(2*u-1),3)
    return [outer+span*u+.319*wave*pow(u,3),6.273+h+lift+wave*(.58+.493*u),z0+v*bay]
  }
  for(let i=0;i<n;i++){
    const z0=Z-length*.5+i*bay,p=z0+bay*.5
    g.level=0
    g.patch(8,10,(u,v)=>roof(u,v,z0),[.79,.82,.9],14)
    g.patch(8,8,(u,v)=>roof(u,v,z0,-.491),(u,v)=>mix(0x261e2a,0x97664a,.59*sin(PI*v)+.15*u))
    for(const s of [0,1]){
      for(const [a,b,col] of [[.014,-.078,warm],[-.078,-.336,teal],[-.336,-.427,jade],[-.427,-.51,brass]]){
        g.patch(12,1,(u,v)=>roof(s,u,z0,a+v*(b-a)),col)
      }
      if(s===0&&i===0||s===1&&i===n-1){
        g.patch(14,1,(u,v)=>roof(u,s,z0,-.52*v),teal)
        g.patch(14,1,(u,v)=>roof(u,s,z0,-.09*v),jade)
      }
    }
    g.level=1
    for(let j=1;j<9;j++){
      const x=j/10
      g.patch(9,1,(u,v)=>roof(x+.01*v,u,z0,-.522),j%3===0?warm:brass)
    }
    for(const x of [.23,.532,.782]){
      g.patch(12,1,(u,v)=>roof(x+.011*v,u,z0,.066),x<.54?jade:gold)
    }
    g.level=0
    // An enamelled wall along the outer edge shelters the waiting area.
    g.panel(-8.22,3.128,p,bay,4.536,[1.17,1.47,1.54],12,GLASS)
    g.panel(-8.147,3.137,p,6.11,1.517,[1.4,1.54,1.61],0)
    g.panel(-8.05,5.104,p,bay,.083,warm)
    // The nameboard cantilevers below the crown in every other bay.
    if(i%2===0){
      g.box(2.192,6.423,p,.44,1.99,8.72,sea)
      g.panel(2.427,6.411,p,8.45,1.806,[1.98,1.91,1.73],2)
      g.panel(1.954,6.411,p,8.45,1.806,[1.25,1.29,1.34],2,0,-1)
      g.box(2.243,5.404,p,.552,.085,8.677,warm)
      for(const s of sides)g.box(2.22,7.095,p+3.5*s,.211,1.386,.192,gold)
      hit(2.193,6.556,p,.612,2.55,8.786)
    }
    // Seating clusters and platform signs.
    g.level=1
    g.box(-6.69,1.397,p,.696,.167,5.429,brass)
    g.box(-6.982,1.71,p,.129,.646,5.4,teal)
    for(let j=-2;j<=2;j++)g.box(-6.721,1.132,p+1.203*j,.43,.457,.151,steel)
    hit(-6.807,1.492,p,.948,1.241,5.451)
    for(const s of sides){
      g.box(-4.839,4.794,p+s*4.1,3.418,.802,.208,ink)
      g.face([-4.839-1.642*s,4.43,p+s*4.219],[-4.839+1.642*s,4.43,p+s*4.219],
        [-4.839+1.642*s,5.136,p+s*4.219],[-4.839-1.642*s,5.136,p+s*4.219],[1.6,1.49,1.22],11,LED)
      g.face([-4.839+1.64*s,4.43,p+s*3.989],[-4.839-1.64*s,4.43,p+s*3.989],
        [-4.839-1.64*s,5.136,p+s*3.989],[-4.839+1.64*s,5.136,p+s*3.989],[1.31,1.39,1.4],0)
      for(const u of sides)g.box(-4.839+u*1.16,5.91,p+s*4.1,.074,1.598,.071,steel)
      hit(-4.839,5.468,p+s*4.1,3.447,2.177,.302)
    }
  }
  // A roof collision envelope follows each petal's profile. The flight
  // corridor lies beyond the lit edge at relative x=3.4.
  for(let i=0;i<n;i++){
    const p=Z-length*.5+bay*(i+.5)
    hit(-4.732,6.57,p,7.98,1.764,bay)
    hit(1.28,6.927,p,4.29,2.412,bay+.272)
  }
  hit(-8.21,3.14,Z,.31,4.607,length)
  hit(-8.399,.921,Z,.352,1.259,length)
  for(let j=0;j<=n;j++){
    const p=Z-length*.5+j*bay
    if(j<n){
      g.level=0
      // The beams fork as they rise, keeping the train roof clear.
      for(let k=0;k<3;k++){
        const z=p+bay*(k+.5)/3
        g.box(-6.271,3.571,z,.351,5.539,.416,teal)
        g.box(-6.051,3.342,z,.088,3.743,.111,jade)
        for(const s of sides){
          g.face([-6.417,4.68,z],[-6.241,4.68,z],[-6.121,6.23,z+s*2.321],[-6.321,6.23,z+s*2.447],brass)
          g.face([-6.381,4.752,z],[-6.137,4.759,z],[-6.035+s*2.17,6.39,z],[-6.323+s*2.17,6.391,z],gold)
        }
        hit(-6.235,3.556,z,.61,5.609,.517)
      }
      hit(-5.941,5.525,p+bay*.5,4.692,1.534,bay)
    }
    g.level=1
    g.box(-8.129,3.438,p,.365,5.109,.288,brass)
    g.box(center,5.96,p,span,.271,.223,teal)
    g.box(center,5.792,p,span,.057,.187,warm)
    g.level=0
  }
  // Lit station entrances rest entirely on the west pavement.
  for(const s of sides){
    const p=Z+s*26.55
    g.box(-7.43,-5.41,p,2.697,12.72,4.915,sea)
    g.box(-7.43,-10.567,p,2.88,2.604,5.16,dark)
    g.panel(-6.057,-4.823,p,4.29,8.974,[1.11,1.42,1.38],12)
    g.panel(-6.043,-4.63,p,3.533,2.003,[1.72,1.55,1.32],0)
    for(const h of sides)g.box(-6.053,-4.862,p+h*2.319,.087,10.653,.114,jade)
    hit(-7.43,-5.438,p,2.924,13.013,5.173)
  }
}

function portal(g,s,hit){
  // Beyond the playable map, the track enters a cut-and-cover portal.
  const z=s<0?-1744:624
  for(const a of sides){
    g.box(a*2.581,1.942,z,.473,6.037,62,steel)
    g.box(a*2.602,1.963,z-31*s,.588,6.1,.341,brass)
    g.box(a*2.45,1.897,z-31.2*s,.123,5.43,.065,jade)
    hit(a*2.583,1.964,z,.646,6.195,62.59)
  }
  g.box(0,5.094,z,5.682,.396,62,teal)
  g.box(0,4.949,z-31*s,5.74,.168,.233,warm)
  g.box(0,1.954,z+30*s,5.59,6.042,.291,ink)
  hit(0,5.094,z,5.84,.62,62.51)
  hit(0,1.945,z+30*s,5.72,6.178,.43)
}

function cast(){
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,premultipliedAlpha:true,
    vertexShader:`
      varying vec2 local;
      varying float side;
      void main(){
        local=position.xz;
        side=abs(position.x);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 local;
      varying float side;
      void main(){
        float d=abs(local.y)-37.;
        float shadow=(1.-smoothstep(-1.,.86,d))*(1.-smoothstep(1.43,1.99,side))*.92;
        float beam=smoothstep(.23,.93,d)*(1.-smoothstep(1.13,9.4,d));
        float w=(side-.691)/(.42+max(0.,d)*.19);
        vec3 ink=local.y<0.?vec3(.21,.32,.41):vec3(.23,.012,.007);
        gl_FragColor=vec4(ink*beam*exp(-w*w),shadow);
      }`
  })
  return new T.Mesh(new T.PlaneGeometry(3.992,93).rotateX(-PI/2).translate(0,.022,0),material)
}

function range(mesh,rank){
  const geometry=mesh.geometry
  geometry.setDrawRange(0,geometry.userData.range[rank])
}
export function createMetro(scene,box){
  const root=new T.Group()
  root.name='蓉城快线 · 70 西岭线'
  root.position.set(X,Y,0);scene.add(root)
  const mat=material(),u=mat.uniforms
  const hit=(x,y,z,w,h,d)=>box(x+X,y+Y,z,w,h,d,'bridge')
  const blocks=[]
  for(let k=0;k<9;k++){
    const g=new Loft(),lo=-1775+k*270
    track(g,lo,lo+270,hit)
    if(k===0||k===8)portal(g,k===0?-1:1,hit)
    const mesh=g.mesh('西岭线 · 高架区间',mat)
    blocks.push({mesh,z:lo+135});root.add(mesh)
  }
  const h=new Loft();hall(h,hit)
  const station=h.mesh('浣花里站 · 芙蓉顶棚',mat)
  root.add(station)
  const m=new Loft();consist(m)
  const train=m.mesh('西岭线 · 花影号',mat)
  const light=cast()
  // The same index and vertex data serve every departure. Draw ranges are
  // shared, so the nearest train controls the fleet's detailed index span.
  const fleet=[]
  for(let i=0;i<4;i++){
    const coach=train.clone(),glow=light.clone()
    glow.name='西岭线 · 轨道投影'
    root.add(coach,glow)
    fleet.push({coach,glow})
  }
  return {update(t,dt,cam,weather,sky,quality){
    const p=cam.position,low=quality==='low',high=quality==='high'
    const lateral=(p.x-X)**2+(p.y-Y-2)**2
    root.visible=lateral<(low?151:high?248:207)**2
    if(!root.visible)return
    u.clock.value=t
    u.wet.value=sky?.rain??+(weather==='rain')
    u.dusk.value=sky?.dusk??+(weather==='dusk')
    const reach=low?420:high?748:575
    for(const part of blocks){
      const d=lateral+max(0,abs(p.z-part.z)-135)**2
      part.mesh.visible=d<reach*reach
      if(part.mesh.visible)range(part.mesh,d<(low?67:119)**2?2:d<216**2?1:0)
    }
    const near=lateral+max(0,abs(p.z-Z)-42)**2
    station.visible=near<reach*reach
    if(station.visible)range(station,near<167**2?2:0)
    let n=0,closest=Infinity
    const phase=((t%period)+period)%period
    for(let i=-2;i<=2;i++){
      const z=getTrainZ(phase+i*period)
      if(z< -1811||z>692)continue
      const d=lateral+max(0,abs(p.z-z)-38)**2
      if(d>=reach*reach)continue
      const {coach,glow}=fleet[n++]
      coach.position.z=glow.position.z=z
      coach.visible=true;glow.visible=d<142**2
      closest=min(d,closest)
    }
    for(;n<fleet.length;n++)fleet[n].coach.visible=fleet[n].glow.visible=false
    range(train,closest<(low?43:84)**2?2:closest<184**2?1:0)
  }}
}
