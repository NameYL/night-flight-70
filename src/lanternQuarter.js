import * as T from 'three'

// 锦绣灯市 · Lantern Quarter. One metre per world unit. The east street
// centre is x=400. Build in local x for exact, symmetric clearance.
const PI=Math.PI, TAU=PI*2, {sin,cos,pow,abs}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const vec=p=>p.isVector3?p:V(...p)
const pair=[-1,1]
const palette=new Map()
function C(hex,k=1){
  if(Array.isArray(hex))return k===1?hex:hex.map(v=>v*k)
  if(!palette.has(hex))palette.set(hex,new T.Color(hex).toArray())
  return C(palette.get(hex),k)
}
const mix=(c,d,k)=>C(c).map((x,i)=>x+(C(d)[i]-x)*k)
const warm=C(0xffaf58,1.5),light=C(0xffda94,1.9)
const dark=0x21182c,wood=0x733025,ruby=0xb92f20,brass=0xcd8241

// One mipmapped texture contains signs, paper shades, carved window
// lattices and overlapping scales. Each cell is addressed explicitly.
function paintAtlas(){
  const el=document.createElement('canvas')
  el.width=el.height=2048
  const c=el.getContext('2d',{alpha:false}),w=512,h=256
  const display='"Kaiti SC","STKaiti","Songti SC","Noto Serif CJK SC",serif'
  function fill(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
  function edge(x,y,w,h,col,k){c.strokeStyle=col;c.lineWidth=k;c.strokeRect(x,y,w,h)}
  function path(points,col,k){
    c.beginPath()
    for(const [x,y] of points)c.lineTo(x,y)
    c.strokeStyle=col;c.lineWidth=k;c.stroke()
  }
  function write(str,x,y,col,size,weight=800){
    c.fillStyle=col;c.font=weight+' '+size+'px '+display;c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y)
  }
  function gradient(stops,horizontal=false){
    const g=c.createLinearGradient(0,0,horizontal?w:0,horizontal?0:h)
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s))
    return g
  }
  const signs=['锦绣灯市','蓉城春夜','蜀锦坊','芙蓉茶楼','锦官夜宴','龙灯会','川戏台','蓉城小馆','盖碗茶','锦绣蜀都','玉林食坊','春熙花市']
  const banners=['天府灯会','蜀绣人家','龙腾锦江','盖碗花茶','锦里夜宴','川剧变脸','春满蓉城','芙蓉花开']
  const lamps=[
    ['#9a0b0b','#ff4b14','#ff9a30','#ff4313','#a60f0d'],
    ['#c65d11','#ffc357','#fff6b6','#ffbd5c','#be5113'],
    ['#064344','#08c7ae','#c1ffcf','#1aaca3','#063548'],
    ['#8e1631','#fa3372','#ffbb93','#ff3c80','#a22045']
  ]
  for(let i=0;i<32;i++){
    c.save();c.translate(w*(i%4),h*(i>>2))
    c.beginPath();c.rect(0,0,w,h);c.clip()
    const base=['#6a1712','#074451','#721731','#3e1924','#2a1828'][i%5]
    if(i<12){
      fill(0,0,w,h,gradient(['#4d211f',base,'#140e21',base]))
      for(let j=0;j<16;j++){
        c.beginPath();c.arc(25,238,34+j*6,0,TAU);c.strokeStyle='#ffbd6322';c.lineWidth=2;c.stroke()
        c.beginPath();c.arc(w-25,19,34+j*6,0,TAU);c.stroke()
      }
      for(const d of [8,18])edge(d,d,w-2*d,h-2*d,'#e0984c',d===8?7:2)
      for(const x of [16,458])for(const y of [15,203]){
        edge(x,y,38,38,'#ffcb7d',5);edge(x+9,y+9,20,20,'#ffcb7d',3)
      }
      const name=signs[i]
      c.save();c.translate(256,136);c.scale(.69,1)
      const size=name.length===4?151:166
      c.shadowBlur=12;c.shadowColor='#ec640a'
      write(name,0,0,'#ffde93',size)
      write(name,0,-3,'#fff1ba',size)
      c.restore()
    }else if(i<16){
      const jade=i===14
      fill(0,0,w,h,gradient(jade?['#09232d','#409590','#bfe1b4','#396261']:['#44182a','#f98b42','#ffd386','#9b3621']))
      for(let j=0;j<10;j++){
        const x=j*53
        fill(x,0,4,h,'#240f21aa')
        fill(x,0,1,h,'#ffe5aa')
        for(let k=0;k<7;k++)fill(x,25+k*35,52,2,'#3a162688')
      }
      // Silk screen, interior shelves and dark teapot silhouettes.
      fill(0,190,w,9,'#482029')
      for(let j=0;j<5;j++){
        const x=41+j*110
        c.beginPath();c.ellipse(x,180,13,11,0,0,TAU);c.fillStyle='#412029';c.fill()
        fill(x-8,167,16,3,'#412029');fill(x-3,164,6,5,'#412029')
        path([[x-6,180],[x-25,168],[x-13,184]],'#412029',3)
      }
      for(let x=0;x<=w;x+=128){
        fill(x-5,0,10,h,'#321622');fill(x-3,0,2,h,'#9f5e37')
        for(const y of [21,207]){
          edge(x+8,y,112,28,'#461c23',5)
          for(let u=0;u<4;u++)edge(x+11+u*27,y+5,18,18,'#482026',3)
        }
        if(i===12||i===14)for(const y of [80,141])path([[x+13,y],[x+63,y-31],[x+114,y],[x+63,y+30],[x+13,y]],'#361827',5)
        else for(let u=1;u<=3;u++)fill(x+31*u,57,4,142,'#4a1f22')
      }
      edge(3,4,w-6,h-8,'#391518',9)
    }else if(i<20){
      fill(0,0,w,h,gradient(lamps[i-16]))
      for(let j=0;j<24;j++){
        const x=j*w/24
        fill(x,0,2.5,h,'#42062361');fill(x+3,0,1,h,'#fef3ce80')
      }
      for(const y of [19,26,226,233])fill(0,y,w,3,'#ffdd8e')
      for(let j=0;j<3;j++){
        const x=86+171*j
        c.save();c.translate(x,h/2);c.scale(.58,1)
        c.beginPath();c.arc(0,0,56,0,TAU);c.lineWidth=3;c.strokeStyle='#fff3a7';c.stroke()
        write(['福','锦','蓉','春'][i-16],0,4,'#731718',77)
        c.restore()
      }
    }else if(i<28){
      fill(0,0,w,h,gradient([base,'#1b1024',base]))
      edge(10,12,w-20,h-24,'#e38a44',9);edge(17,25,w-34,h-50,'#fcc682',2)
      for(let j=0;j<4;j++){
        c.save();c.translate(79+118*j,128);c.rotate(-PI/2);c.scale(1,.64)
        write(banners[i-20][j],0,0,j===0?'#fff2ca':'#ffcc7e',159)
        c.restore()
      }
    }else if(i===28){
      fill(0,0,w,h,'#cf301d')
      for(let j=-1;j<6;j++)for(let k=-1;k<=9;k++){
        const x=k*64+(j%2)*32,y=j*64
        for(const [r,col] of [[43,'#8c141b'],[39,'#ffbb39'],[35,'#ef2416'],[30,'#fe5f17'],[12,'#ff9d29']]){
          c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill()
        }
      }
    }else{
      fill(0,0,w,h,gradient(['#0b1122','#172d43','#272942','#131f37']))
      for(let j=0;j<32;j++){
        const x=j*16;fill(x,0,4,h,'#081329');fill(x+4,0,2,h,'#5c7184');fill(x+8,0,1,h,'#34495b')
        for(let k=0;k<8;k++)fill(x,k*32,16,2,'#101627')
      }
    }
    c.restore()
  }
  const tex=new T.CanvasTexture(el)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2
  return tex
}

function paperMaterial(atlas,tick,dragon=false){
  return new T.ShaderMaterial({
    name:dragon?'腾龙 · 烛火':'灯市 · 纸绢与鎏金',fog:true,side:T.DoubleSide,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),atlas:{value:atlas},t:tick},
    vertexShader:`
      #include <fog_pars_vertex>
      attribute vec3 ink;
      attribute float tile;
      uniform float t;
      varying vec3 vInk;
      varying vec2 st;
      varying float kind;
      varying vec3 world;
      void main(){
        st=uv;kind=tile;vInk=ink;
        vec3 p=position;
        ${dragon?`
          p.y+=.64*sin(.071*p.z+1.56*t);
          p.x+=.71*sin(.082*p.z+t);
          vInk*=.63+.101*cos(.20*p.z+3.*t);
        `:`
          if(tile>15.5&&tile<19.5){
            float sway=sin(p.z*.27+t*1.68);
            p.x+=sway*.067;
            p.z+=.087*cos(p.z*.2+t*1.1);
            vInk*=(tile<16.5?.94:tile<17.5?.64:.86)+.078*sway;
          }
        `}
        world=p;
        vec4 mvPosition=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader:`
      #include <fog_pars_fragment>
      uniform sampler2D atlas;
      uniform float t;
      varying vec3 vInk;
      varying vec2 st;
      varying float kind;
      varying vec3 world;
      void main(){
        vec3 light=vInk;
        float id=floor(kind+.5);
        if(id>=0.){
          vec2 cell=vec2(mod(id,4.),7.-floor(id*.25));
          vec2 coords=id>=28.?fract(st):st;
          vec2 scale=vec2(.25,.125);
          vec2 uvAtlas=(cell+mix(vec2(.007,.013),vec2(.993,.987),coords))*scale;
          light*=textureGrad(atlas,uvAtlas,dFdx(st)*scale,dFdy(st)*scale).rgb;
          if(id<11.5||(id>19.5&&id<27.5)){
            float shine=pow(max(0.,cos(6.28*(st.x-.11*t)+.2*world.z)),13.);
            light*=.89+.46*shine;
          }
          if(id>=12.&&id<16.)light*=.96+.08*sin(world.z*.537+t*.55);
        }
        if(id< -1.5)light*=.73+.52*smoothstep(.54,.94,cos(t*2.9+world.z*.56-world.y*.26));
        gl_FragColor=vec4(light,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `
  })
}

class Batch {
  constructor(){this.p=[];this.rgb=[];this.idx=[];this.uv=[];this.t=[]}
  add(p,c,t,u=0,v=0){
    this.p.push(p[0]+400,p[1],p[2]);this.rgb.push(...C(c))
    this.uv.push(u,v);this.t.push(t)
  }
  quad(a,b,c,d,col,t=-1,top=col,w=1,h=1){
    const n=this.t.length
    this.add(a,col,t,0,0);this.add(b,col,t,w,0);this.add(c,top,t,w,h);this.add(d,top,t,0,h)
    this.idx.push(n,n+1,n+2,n,n+2,n+3)
  }
  rect(x,y,z,w,h,d,c,t=-1){
    const l=x-w*.5,r=x+w*.5,f=z+d*.5,b=z-d*.5,q=y-h*.5,u=y+h*.5
    for(const [j,k] of [[l,r],[r,l]]){
      const A=j===l?f:b,B=j===l?b:f
      this.quad([j,q,A],[k,q,A],[k,u,A],[j,u,A],C(c,.78),t,c)
      this.quad([j,q,A],[j,q,B],[j,u,B],[j,u,A],C(c,.68),t,C(c,.93))
    }
    this.quad([l,u,f],[r,u,f],[r,u,b],[l,u,b],C(c,1.1),t)
    this.quad([l,q,f],[r,q,f],[r,q,b],[l,q,b],C(c,.5),t)
  }
  patch(n,k,point,col,t=-1,w=1,h=1){
    const start=this.t.length
    for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){
      const u=i/n,v=j/k
      this.add(point(u,v),typeof col==='function'?col(u,v):col,t,u*w,v*h)
      if(i<n&&j<k){
        const a=start+i*(k+1)+j
        this.idx.push(a,a+k+1,a+1,a+1,a+k+1,a+k+2)
      }
    }
  }
  tube(path,r,c,n=10,k=5){
    const curve=new T.CatmullRomCurve3(path.map(vec)),frames=curve.computeFrenetFrames(n,false)
    const p=curve.getSpacedPoints(n)
    this.patch(n,k,(u,v)=>{
      const i=Math.round(n*u),a=TAU*v,rad=typeof r==='function'?r(u):r
      return p[i].clone().addScaledVector(frames.normals[i],rad*cos(a)).addScaledVector(frames.binormals[i],rad*sin(a)).toArray()
    },c)
  }
  mesh(scene,mat,name){
    const g=new T.BufferGeometry()
    for(const [id,a,k] of [['position',this.p,3],['ink',this.rgb,3],['uv',this.uv,2],['tile',this.t,1]]){
      g.setAttribute(id,new T.Float32BufferAttribute(a,k))
    }
    g.setIndex(this.idx);g.computeBoundingSphere()
    const m=new T.Mesh(g,mat);m.name=name;m.matrixAutoUpdate=false
    scene.add(m);return m
  }
}


// Eaves use a curved section and an upswept outer corner. The fascia
// follows that same curve. The lower surface remains visible from FPV.
function roof(g,x,y,z,w,d,h,side=false,accent=warm){
  const at=(u,v,rise=0)=>{
    const edge=pow(abs(2*u-1),4.1),v0=abs(v)
    const height=y+h*(.10+.90*pow(1-v0,1.58)+edge*(.26+.39*v0))+rise
    const along=(u-.5)*w*(.83+.17*v0)
    return side?[x+v*d*.5,height,z+along]:[x+along,height,z+v*d*.5]
  }
  const n=w>15?16:10
  for(const s of pair){
    g.patch(n,4,(u,v)=>at(u,v*s),[1.05,1.13,1.16],29,w/14,1)
    for(const [r,b,c] of [[-.04,-.19,accent],[-.19,-.44,wood],[-.44,-.51,brass]]){
      g.patch(n,1,(u,v)=>at(u,s,r+(b-r)*v),c)
    }
    g.patch(n,1,(u,v)=>at(u,s*v,-.53),(u,v)=>mix(0x241428,wood,v))
    const j=s<0?0:1
    g.patch(8,1,(u,v)=>at(j,2*u-1,-.50*v),brass)
    for(let i=0;i<n;i++){
      const a=at((i+.5)/n,s,-.68)
      g.rect(...a,side?.46:.19,.37,side?.19:.46,0x734138)
    }
  }
  g.patch(n,1,(u,v)=>at(u,0,.08+.22*v),accent)
  for(const s of pair){
    const u=s===1?1:0,a=at(u,0,.16)
    const b=[a[0]+(side?0:s*.8),a[1]+.14,a[2]+(side?s*.8:0)]
    const c=[b[0]+(side?0:s*.37),a[1]+.86,b[2]+(side?s*.37:0)]
    g.tube([a,b,c],u=>.22-.16*u,brass,6)
  }
}

function lamp(g,x,y,z,r,tile=16,power=1,tall=1){
  const h=r*tall
  const profile=[.46,.88,1,.9,.46]
  g.patch(10,4,(u,v)=>{
    const a=TAU*u,rad=r*profile[v*4]
    return [x-cos(a)*rad,y+(2*v-1)*h,z+sin(a)*rad]
  },(u,v)=>C([1.48,1.19,1.1],power*(.82+.17*sin(PI*u*2+.6))),tile)
  for(const s of pair){
    g.patch(8,1,(u,v)=>{
      const a=u*TAU,rad=(.5-.12*v)*r
      return [x+cos(a)*rad,y+s*h*(.95+v*.16),z+sin(a)*rad]
    },(u,v)=>v?0x963b17:brass)
  }
  g.rect(x,y-h*1.39,z,.18*r,.68*h,.18*r,tile===18?0x5dceb0:0xdb3418)
  g.rect(x,y-h*1.19,z,.29*r,.11*h,.29*r,warm)
}

function board(g,x,y,z,w,h,tile){
  g.rect(x,y,z,w+.36,h+.34,.52,0x4d2422)
  for(const s of pair){
    const a=z+s*.285,d=.5*w*s,b=y+.5*h,c=y-.5*h
    if(tile<20)g.quad([x-d,c,a],[x+d,c,a],[x+d,b,a],[x-d,b,a],[1.28,1.12,.99],tile)
    else g.quad([x-d,b,a],[x-d,c,a],[x+d,c,a],[x+d,b,a],[1.55,1.31,1.15],tile)
  }
}

function gateway(g,z,name,collide){
  // Every object spanning the centreline has its bottom at or above 41.
  const beam=name===0?41.6:42.65
  const gold=name===0?light:C(0xff9570,1.65)
  for(const s of pair){
    const x=s*10.7
    g.rect(x,4.5,z,3.82,3,3.5,0x564044)
    for(const [y,w,h,c] of [[3.3,3.84,.55,brass],[5.91,3.71,.36,brass],[6.34,3.15,.46,0x342036],[6.72,2.88,.21,warm]]){
      g.rect(x,y,z,w,h,w*.94,c)
    }
    g.patch(14,1,(u,v)=>[x+1.29*cos(TAU*u),6.68+(beam-4)*v,z+1.29*sin(TAU*u)],u=>mix(0x4b161b,0xd83715,.47+.46*sin(TAU*u+.39)))
    for(const y of [8,9.05,27.5,29,33,38,40.8]){
      g.rect(x,y,z,2.85,.32,2.85,brass)
      g.rect(x,y+.17,z,2.94,.084,2.94,gold)
    }
    const label=name===0?(s===1?21:20):(s===1?26:27)
    for(const k of pair)board(g,x,18.3,z+k*1.44,2.83,14.4,label)
    for(const y of [28.8,37]){
      for(let i=0;i<3;i++)g.rect(x+1.32*s,y+i*.56,z,4.55+i*.47,.51,4.73+i*.53,i===1?0x175759:wood)
      roof(g,x+2.89*s,y+1.91,z,8.37,7.65,2.38,false,gold)
      for(const k of pair){
        const z0=z+3.42*k
        g.rect(x,y+.45,z0,.078,3,.078,brass)
        lamp(g,x,y-1.53,z0,1.18,name===0?16:17,1.2)
        collide(x,y-.55,z0,2.73,6.1,2.74)
      }
      collide(x+2.7*s,y+2.19,z,8.15,5.24,7.65)
      collide(x+2.89*s,y+4.84,z,9.7,2.91,1.15)
    }
    collide(x,(beam+3)/2,z,3.74,beam-3,3.59)
  }
  g.rect(0,beam+.44,z,25.37,.88,3.1,wood)
  g.rect(0,beam+.87,z,25.44,.15,3.22,gold)
  g.rect(0,beam+3.94,z,23.9,6.31,4.5,0x663023)
  g.rect(0,beam+4.1,z,22.2,5.91,4.58,0x10474d)
  for(const s of pair){
    board(g,0,beam+3.69,z+s*2.54,16.41,5.36,name)
    for(const i of pair){
      const x=i*10.26,d=z+s*2.33
      for(const y of [beam+2.15,beam+4.97]){
        g.rect(x,y,d,2.34,2.34,.32,brass)
        g.rect(x,y,d+s*.18,1.96,1.96,.12,0x135058)
        g.rect(x,y,d+s*.26,1.22,1.22,.16,brass)
        g.rect(x,y,d+s*.38,.74,.74,.16,warm)
      }
    }
  }
  roof(g,0,beam+7.52,z,31.42,9.06,4.48,false,gold)
  roof(g,0,beam+11.73,z,19.13,6.56,3.21,false,gold)
  collide(0,beam+3.69,z,25.42,7.38,5.73)
  collide(0,beam+9.59,z,31.42,4.95,9.06)
  collide(0,beam+13.94,z,19.13,4.8,6.56)
  collide(0,beam+13.02,z,28.72,2.78,1.08)
  collide(0,beam+15.8,z,18.96,2.93,1.13)
}

const districts=[
  {shade:16,accent:warm,trim:0x836248,paints:[2,3,4,8],first:20},
  {shade:17,accent:C(0xff8039,1.35),trim:0x911e24,paints:[4,5,6,9],first:22},
  {shade:18,accent:C(0x69e4cc,1.06),trim:0x227171,paints:[8,3,7,10],first:23},
  {shade:19,accent:C(0xff9183,1.25),trim:0x8a2344,paints:[11,6,10,4],first:26}
]

function teaHouse(g,detail,row,side,z,theme,collide){
  const s=side,k=(row*3+(s===1?1:3))%4,paint=theme.paints[k]
  const center=z+(s===1?-.5:1.36)
  const length=48+k*2,high=15.76+(k===3?5.5:k*.44)
  const top=k===3?3:2
  const wallX=s*12.44
  const y0=high+.97
  g.rect(s*15.95,3.47,center,7.22,.94,length,0x594138)
  g.rect(s*16.08,(high+3.5)*.5,center,7.23,high-3.5,length,0x45222d)
  collide(s*15.92,(high+3)*.5,center,7.57,high-3,length)
  const bays=9
  for(let j=0;j<top;j++){
    const y=3.91+j*(high-3.91)/top,floor=(high-3.91)/top
    const start=center-length/2
    for(let b=0;b<bays;b++){
      const l=start+length*b/bays,r=start+length*(b+1)/bays
      const tile=b%4===1?13:j===0?15:theme.shade===18?14:12
      const f=(.52+.32*sin(b*6.81+j*2.29+row*.7))*(j===0?1:.79)
      const tone=[f,f*.87,f*.85]
      g.quad([wallX,y+.31,l],[wallX,y+.31,r],[wallX,y+floor-.73,r],[wallX,y+floor-.73,l],tone,tile)
      g.rect(s*11.98,y+floor*.5,l,.57,floor,.48,wood)
      if(j>0){
        detail.rect(s*11.21,y+.75,l,.19,1.58,.24,brass)
        for(const a of [.49,1.24])detail.rect(s*11.19,y+a,(l+r)/2,.18,.13,r-l,ruby)
        for(let a=1;a<=4;a++)detail.rect(s*11.19,y+.72,l+(r-l)*a/5,.09,1.05,.1,0x743934)
      }
    }
    g.rect(s*12.09,y+floor-.31,center,1.9,.57,length+.1,theme.trim)
    g.rect(s*11.19,y+floor-.57,center,.26,.086,length,theme.accent,-2)
    g.rect(s*12.81,y+.09,center,3.37,.24,length,wood)
    collide(s*11.73,y+floor*.5,center,1.64,floor,length)
  }
  g.rect(s*13.71,high+.73,center,5.54,1.87,length,wood)
  for(const d of [.14,.45,.84]){
    g.rect(s*10.88,high+d,center,.15,d===.45?.40:.164,length, d===.45?theme.trim:brass)
  }
  g.rect(s*14.83,high+1.08,center,7.94,1.76,length,0x31172a)
  collide(s*14.83,high+.95,center,7.94,2.13,length)
  for(let j=0;j<3;j++){
    const z0=center+length/3*(j-1)
    const rise=j===1?1.05:0
    roof(g,s*12.91,y0+rise,z0,length/3+.72,6.24,2.95+rise*.22,true,theme.accent)
    if(rise)g.rect(s*13.7,high+.92,z0,5.8,2.6,length/3,theme.trim)
    collide(s*13.09,y0+1.46+rise*.5,z0,6.73,4.5+rise,length/3+.72)
    collide(s*12.91,y0+3.95+rise*1.2,z0,1.84,1.99,length/3+1.44)
  }
  // Front and back faces of the pavilion at the adjoining cross street.
  for(const u of pair){
    const a=center+u*(length/2+.15)
    g.rect(s*13.16,high-2,a,4.48,5.6,.49,wood)
    board(g,s*13.61,high-2,a+u*.46,5.02,2.37,paint)
    const x0=s*12.1,x1=s*19.69,front=a+u*.49
    g.rect(s*15.92,high/2+1.84,a,7.57,high-3.38,.64,0x341727)
    for(let h=0;h<top;h++){
      const y=3.95+h*(high-4)/top,level=(high-4)/top
      g.quad([x0,y,front],[x1,y,front],[x1,y+level-.41,front],[x0,y+level-.41,front],[.31,.29,.25],theme.shade===18?14:12)
      g.rect(s*15.86,y-.09,front,8.29,.25,.64,brass)
      g.rect(s*15.86,y+.078,front,8.34,.08,.69,theme.accent)
    }
    for(const x of [x0,x1,(x0+x1)/2])g.rect(x,(high+3.95)/2,front,.39,high-3.59,.28,wood)
    g.rect(s*15.18,high+.38,a,8.41,1.03,.79,theme.trim)
    g.rect(s*15.18,high+.92,a,8.69,.14,.86,brass)
    g.rect(s*15.18,high-.4,a,8.32,.28,.88,brass)
    collide(s*15.85,(high+3.36)/2,a,8.34,high-2.24,1.03)
    collide(s*13.5,high-2,a,5.55,6,1.62)
  }
  // Main hanging sign and carved brackets.
  const pz=center-14+s*2
  if(row!==0&&row!==12){
    const y=high+4
    g.rect(s*13.45,y+5.88,pz,5.9,.3,.55,wood)
    g.rect(s*11.17,y+5.59,pz,.16,.98,.19,brass)
    g.rect(s*15.8,y,pz,.6,12.13,.6,wood)
    board(g,s*11.17,y,pz,3.14,10.95,theme.first+((k+(s===1?1:0))&1))
    collide(s*11.17,y,pz,3.58,11.41,.75)
    collide(s*15.8,y,pz,.6,12.13,.6)
    collide(s*13.45,y+5.89,pz,5.9,.3,.55)
  }
  // Chained lanterns hang from timber beams in staggered rhythms.
  for(let n=0;n<8;n++){
    const l=center-length*.431+n*length*.123
    if(row===0&&abs(l-43)<5||row===12&&abs(l+1040)<5)continue
    const y=y0+(n>1&&n<6?.75:0)
    const x=s*(10.15+.14*(n%2)),r=n%3===1?.85:.62
    const count=n%3===1?2:1
    const tone=n%4===2?17:theme.shade
    g.rect(x,y-(count===1?.86:1.97),l,.07,count===1?2.44:5.21,.07,0x7e3c23)
    for(let j=0;j<count;j++)lamp(g,x,y-2-2.57*j,l,r,tone,.94,n%2?.99:1.23)
    const d=count===2?6.36:3.64
    collide(x,y-d/2,l,2*r+.31,d,2*r+.4)
    if(n%2===1){
      const l2=l+2.65
      lamp(detail,s*11.38,8.29,l2,.54,theme.shade,.76,.97)
    }
  }
  // Bracketed horizontal plaque above the first-storey entrance.
  const labelZ=center+(s===1?6:-6),mid=10.62
  g.rect(s*11,mid,labelZ,.46,2.96,10.31,dark)
  const x=s*10.74
  g.quad([x,mid-1.36,labelZ-s*4.92],[x,mid-1.36,labelZ+s*4.92],[x,mid+1.36,labelZ+s*4.92],[x,mid+1.36,labelZ-s*4.92],[1.14,1,.98],paint)
  collide(s*11,mid,labelZ,.54,3.01,10.39)
}

function canopy(g,z,theme,count,collide){
  for(let j=0;j<count;j++){
    const a=z-j*11.5,diagonal=j%2===0?4:-4,y=46+2.1*(j%3)
    const point=u=>[-16+u*32,y+5.3*pow(2*u-1,2),a+diagonal*(2*u-1)]
    g.tube(Array.from({length:7},(_,i)=>point(i/6)),.072,0x815235,12,4)
    for(const j of [0,1])collide(...point(j),.82,.85,.86)
    for(let i=0;i<9;i++){
      const [x,h,d]=point((i+.5)/9)
      const ht=(i%2===0?1.32:2.44)
      g.rect(x,h-ht*.5,d,.071,ht,.071,brass)
      lamp(g,x,h-ht,d,i%2?.91:1.05,(i+j)%3?theme.shade:17,.82,1.11)
      collide(x,h-.57*ht,d,2.37,ht+3.48,2.37)
    }
  }
}


// Bespoke dragon lantern. The body is lofted through a transported frame.
// From street level the brighter belly, four feet and open jaws silhouette
// against the sky. Higher flyers also see the patterned dorsal sail.
function dragon(g,collide){
  const spine=new T.CatmullRomCurve3([
    V(0,49,-324),V(-4,55,-331),V(-9,66,-337),V(2,76,-348),V(18,65,-363),
    V(12,51,-372),V(-4,48,-382),V(-11,57,-399),V(-9,63,-418),
    V(7,57,-432),V(10,46,-451),V(2,45,-465),V(-12,48,-481),
    V(-8,54,-493),V(6,58,-504),V(11,66,-521),V(5,69,-535)
  ])
  const n=164,points=spine.getSpacedPoints(n)
  const basis=points.map((p,i)=>{
    const b=spine.getTangentAt(i/n)
    const x=b.clone().cross(V(0,1,0)).normalize(),y=x.clone().cross(b).normalize()
    return {p,x,y,r:3.2+sin(i*.21)*.17-2.72*pow(i/n,4.6)}
  })
  const local=(i,th,offset=0)=>{
    const {p,x,y,r}=basis[Math.max(0,Math.min(n,i))]
    return p.clone().addScaledVector(x,(r+offset)*sin(th)).addScaledVector(y,(r+offset)*cos(th)).toArray()
  }
  g.patch(n,24,(u,v)=>local(Math.round(n*u),v*TAU),(u,v)=>C([1.46,1.01,.87],.87-.16*cos(v*TAU)),28,13,2)
  g.patch(n,6,(u,v)=>local(Math.round(n*u),PI+(v-.5)*1.64,.075),(u,v)=>mix(0xd8590e,0xffbe64,sin(PI*v)))
  for(const s of pair){
    g.patch(n,1,(u,v)=>local(Math.round(n*u),s*(2.25+.11*v),.15),0x008976)
    g.patch(n,1,(u,v)=>local(Math.round(n*u),s*(2.16+.07*v),.15),light)
  }
  for(let j=1;j<n;j+=2){
    g.patch(24,1,(u,v)=>{
      const p=local(j,u*TAU,.159),q=local(j+1,u*TAU,.14)
      return p.map((x,i)=>x+(q[i]-x)*v*.088)
    },j%4===1?warm:brass)
    const h=basis[j].r
    const p=local(j,0,-.07),b=local(j+1,0,h*.63),tip=local(j+2,.12,h*(.83+.21*cos(j)))
    const middle=vec(b).clone().lerp(vec(tip),.5)
    collide(middle.x,middle.y,middle.z,abs(b[0]-tip[0])+1.87,abs(b[1]-tip[1])+1.63,abs(b[2]-tip[2])+1.14)
    g.tube([p,b,tip],u=>h*(.29-.275*u),u=>mix(0xc22d0c,light,u),5,5)
    if(j%4===1)for(const s of pair){
      g.tube([local(j,1.34*s,-.12),local(j+1,1.04*s,.98),local(j+2,1.33*s,1.59)],u=>.6-.57*u,u=>mix(0x05756b,0x66ffd2,u),5)
    }
  }
  for(let i=0;i<=n;i+=2){
    const {p,r}=basis[i],q=basis[Math.min(i+2,n)].p
    const mid=p.clone().lerp(q,.5)
    collide(mid.x,mid.y,mid.z,r*2+1.58+abs(p.x-q.x),r*2+1.47+abs(p.y-q.y),r*2+abs(p.z-q.z))
  }
  for(const j of [33,85])for(const s of pair){
    const base=local(j,s*2.18),elbow=local(j+3,s*2.42,3.3),wrist=local(j+1,s*2.8,4.41)
    g.tube([base,elbow,wrist],u=>1.29-u*.71,u=>mix(0xe93b12,brass,u),12,8)
    for(const k of [-1,0,1]){
      const claw=[wrist[0]+s*(.52+k*.72),wrist[1]-.67,wrist[2]+1.77]
      g.tube([wrist,claw,[claw[0]+s*k*.25,claw[1]-.75,claw[2]+.28]],u=>.35-.337*u,light,6)
    }
    const mid=vec(elbow).clone().lerp(vec(wrist),.5)
    collide(mid.x,mid.y,mid.z,abs(elbow[0]-wrist[0])+4,abs(elbow[1]-wrist[1])+4,abs(elbow[2]-wrist[2])+4.7)
  }

  // Head local coordinates: +Z points back at the approaching aircraft.
  const P=([x,y,z])=>[x,49+.96*y-.28*z,-320+.28*y+.96*z]
  const tube=(path,r,c,n=14,k=7)=>g.tube(path.map(P),r,c,n,k)
  function globe(p,rad,c,n=16,k=9){
    g.patch(n,k,(u,v)=>{
      const y=-cos(PI*v),r=sin(PI*v),a=TAU*u
      return P([p[0]+r*cos(a)*rad[0],p[1]+rad[1]*y,p[2]+r*sin(a)*rad[2]])
    },(u,v)=>C(c,.54+.41*sin(PI*v)+.19*cos(TAU*u-.82)))
    const q=P(p)
    collide(...q,2*rad[0]+.76,2*rad[1]+.77,2*rad[2]+.62)
  }
  const red=C(0xf43517,1.24),white=C(0xffe1a1,1.34),teal=0x01766f
  globe([0,.22,-1.82],[4.33,4.2,4.62],red,24,15)
  globe([0,-.72,2.09],[3.07,1.77,2.39],0x451024)
  globe([0,.93,2.54],[3.46,1.48,2.65],0xff7027)
  globe([0,-2.38,2.22],[3.01,.74,2.84],0xee411a)
  globe([0,-1.84,3.05],[2.43,.27,1.48],0xe92034)
  tube([[-3.15,-.15,3.4],[-1.9,-.1,4.7],[0,-.37,5.27],[1.9,-.1,4.7],[3.15,-.15,3.4]],.24,light)
  tube([[-2.95,-1.97,2.44],[-2.17,-1.96,4.15],[0,-2.08,5.04],[2.17,-1.96,4.15],[2.95,-1.97,2.44]],.21,warm)
  for(const s of pair){
    // Gold-ringed eyes with focused pupils and an independently drawn brow.
    globe([s*2.74,1.91,1.74],[1.8,1.74,1.66],0x095a5a)
    globe([s*2.66,1.85,2.28],[1.56,1.54,1.57],0xd17128)
    globe([s*2.52,1.76,2.88],[1.18,1.15,1.17],0x831e20)
    globe([s*2.43,1.65,3.19],[.97,.99,1.05],0xffecb1)
    globe([s*2.27,1.65,3.88],[.77,.81,.61],0x100b20)
    globe([s*2.27-.23,1.92,4.36],[.188,.191,.194],C(0xfff3b5,2.1),10,6)
    globe([s*1.14,1.05,4.65],[1.04,.81,.6],warm)
    globe([s*1.22,1.15,5.03],[.57,.4,.36],0x532128)
    tube([[s*.22,2.32,3.98],[s*1.89,2.98,3.87],[s*4.28,3.61,2.79],[s*5.58,4.43,.53]],u=>.62-.56*u,red)
    tube([[s*.52,2.73,3.99],[s*1.81,3.37,3.77],[s*4.28,3.83,2.79],[s*5.58,4.48,.53]],u=>.21-.17*u,light)
    // Split antlers with amber tips.
    const horn=[[s*2.08,3.11,-1.13],[s*3.28,5.67,-2.74],[s*5.63,7.09,-3.92],[s*5.17,9.04,-4.5]]
    tube(horn,u=>.78-.72*u,u=>mix(0xe58529,white,u))
    tube([horn[1],[s*2.66,7.29,-2.68],[s*2.92,8.2,-2.86]],u=>.42-.39*u,light)
    tube([horn[2],[s*6.53,7.2,-5.24],[s*7.18,8.17,-6.52]],u=>.35-.32*u,light)
    const antler=P([s*4.16,5.55,-3.17])
    collide(...antler,6.91,7.94,5.07)
    for(let j=0;j<4;j++){
      const d=j===0?1.3:.61
      tube([[s*(2.68-.55*j),-.22,3.98+.492*j],[s*(2.52-.55*j),-.46,4.29+.303*j],[s*(2.47-.55*j),-d,4.15+.27*j]],u=>.25-.22*u,white,5)
    }
    // Layered flame-like mane and long turquoise whiskers.
    for(let j=0;j<11;j++){
      const theta=-1.4+j*.29,x=cos(theta),y=sin(theta)
      const col=j%3===0?teal:j%2===0?0xff7614:red
      tube([[s*3.37*x,3.32*y,-.16],[s*5.29*x,5.31*y+.37,-1.28],[s*6.67*x,5.39*y+1.1,-3.35],[s*8.3*x,6.9*y+2.39,-5.31]],
        u=>1.14*pow(1-u,.81)+.04,col,9,6)
    }
    tube([[s*1.37,.86,4.78],[s*3.18,.39,5.3],[s*5.93,-.43,4.6],[s*8.54,1.78,3.38],[s*9.18,3.53,4.12],[s*8.35,3.24,4.94]],
      u=>.23-.18*u,u=>mix(light,C(0x57f9d3,1.46),u),28)
    tube([[s*2.04,-2.48,2.18],[s*2.5,-3.68,1.76],[s*2.33,-4.31,.26],[s*3.36,-4.28,-1.66]],
      u=>.54-.5*u,light)
    collide(...P([s*5.31,.75,-1.94]),4.31,6.2,5.1)
    collide(...P([s*4.7,3.61,1.67]),2.87,2.39,2.68)
    collide(...P([s*7.83,2.03,4.28]),4.26,4.23,2.64)
    collide(...P([s*5.07,.12,4.72]),4.33,2.51,2.36)
    collide(...P([s*6.28,1.07,-3.93]),5.11,9.91,4.4)
    tube([[s*2.19,-1.94,4.12],[s*1.96,-1.59,4.16],[s*1.87,-1.31,4.11]],u=>.22-.2*u,white,5)
  }
  collide(...P([0,6.61,-4.21]),5.58,5.79,4.22)
  collide(0,54.13,-319.91,3.91,4.15,2.62)
  collide(0,44.99,-322.9,7.4,3.34,4.35)
  globe([0,3.49,1.69],[1.21,1.52,1.18],brass)
  globe([0,3.59,2.12],[.88,1.28,1.03],C(0x51edff,1.49))
  // Pearl and twin orbiting filaments in front of the open jaw.
  globe([-7.19,-1.86,10.46],[1.31,1.31,1.31],C(0xffaf37,2.4))
  for(const s of pair)tube(Array.from({length:33},(_,i)=>{
    const t=TAU*i/32
    return [-7.19+cos(t)*2.05,sin(t)*1.34-1.86,10.46+sin(t)*s*1.67]
  }),.074,s===1?warm:C(0x5dfff9,1.5),42,5)
}


// A radial silk fan with individual bamboo ribs and stitched borders.
function fan(g,x,y,z,r,theme){
  const hue=theme.shade===19?0xda3275:0x007b80
  const point=(u,v)=>{
    const a=PI*(.91-u*.82)
    const radius=r*(.18+.82*v)
    return [x+cos(a)*radius,y+sin(a)*radius,z+.35*cos(u*TAU*10)*v-.18*v]
  }
  g.patch(40,5,point,(u,v)=>C(mix(hue,theme.accent,sin(v*PI)*.61),.73+.3*sin(u*TAU*10)))
  for(const v of [.16,.78,.96]){
    g.patch(40,1,(u,s)=>point(u,v+.031*s),v<.9?brass:light)
  }
  for(let i=0;i<=10;i++){
    const u=i/10
    g.tube([[x,y-.5,z],point(u,.66),point(u,1)],.062,brass,4,4)
  }
  g.rect(x,y-.57,z,.28,.85,.24,brass)
}

function parasols(g,z,collide){
  const paints=[0xfa547b,0xffb244,0x1fa591,0xe93340]
  for(let i=0;i<14;i++){
    const x=12.9*sin(i*2.1+.49),a=z+18-i*4.72
    const r=1.77+.69*sin(1.73*i),y=45.6+3.1*(1+cos(i*2.79))
    const point=(u,v)=>{
      const th=u*TAU,w=v*r*(.981+.019*cos(th*12))
      return [x+w*cos(th),y+1.15*(1-v*v)+.38*w*sin(th+.56*i),a+w*sin(th)]
    }
    g.patch(36,4,point,(u,v)=>C(mix(0xffda92,paints[i%4],v),.77+.21*cos(TAU*u*12)))
    for(let k=0;k<12;k++)g.tube([point(k/12,0),point(k/12,.57),point(k/12,1)],.021,brass,3,3)
    g.rect(x,y-.32,a,.083,3.7,.083,brass)
    lamp(g,x,y-2.01,a,.56,19,.88)
    collide(x,y-.52,a,r*2,5.03,r*2)
  }
}

function festival(g,z,row,theme,collide){
  // Luminous posts and festival streamers occupy the shoulders. Ribbons
  // span individual cross streets high enough for adjoining free flight.
  for(const s of pair){
    const x=s*10.68
    if(row>0&&row<12){
      const y=25.7+cos(row*1.46+s)*3.02
      const signZ=z+22
      const top=y+(row===3||row===4?10.52:8.55)
      const support=s*15.52
      g.rect(support,(top+16)/2,signZ,.55,top-15.72,.53,wood)
      g.rect(support,top+.26,signZ,.79,.22,.86,brass)
      g.tube([[s*11.51,top-.03,signZ],[support,top-4.31,signZ]],.16,brass,2,4)
      collide(support,(top+16)/2,signZ,.59,top-15.44,.57)
      for(const k of [.25,.75])collide(s*(11.51+4.01*k),top-4.31*k,signZ,2.33,2.56,.34)
      if(row>=6){
        fan(g,s*13.67,y,signZ,4.46,theme)
        collide(s*13.67,y+1.68,signZ,9.09,6.05,1.01)
      }
      if(row!==3&&row!==4){
        g.rect(s*13.87,y+8.55,signZ,7.56,.31,.28,wood)
        g.rect(x,y+7.69,signZ,.074,1.82,.074,brass)
        lamp(g,x,y+6.52,signZ,1.16,theme.shade,1.26,1.12)
        collide(x,y+6.52,signZ,2.64,4.69,2.73)
        collide(s*13.87,y+8.55,signZ,7.56,.31,.28)
      }
      if(row===3||row===4){
        g.rect(s*13.87,y+10.52,signZ,7.62,.37,.39,wood)
        for(let j=0;j<4;j++)lamp(g,x,y+9-j*3.2,signZ,1.2,j%2===0?16:17,1)
        collide(x,y+4.1,signZ,2.82,14.1,2.87)
        collide(s*13.87,y+10.52,signZ,7.62,.37,.39)
      }
    }
    if(row>0){
      const pz=z+38
      const shade=row%2===0?theme.shade:16
      const b=s*10.74
      // Free-standing lantern standards bookend the cross streets.
      g.rect(s*11.74,12.95,pz,.43,19.9,.45,wood)
      for(const a of [4.61,10.05,21.96,23.04])g.rect(s*11.74,a,pz,.64,.24,.64,brass)
      g.rect(s*11.74,3.67,pz,.99,1.34,1.1,0x796155)
      g.rect(s*11.73,22.57,pz,4.21,.27,.38,brass)
      g.rect(b,16.48,pz,.081,12.1,.082,brass)
      for(let i=0;i<4;i++)lamp(g,b,20.84-i*2.96,pz,1.02,shade,.91)
      collide(s*11.74,12.95,pz,.87,19.9,.85)
      collide(b,16.63,pz,2.41,12.42,2.44)
      collide(s*11.73,22.57,pz,4.25,.28,.44)
    }
  }
}

// Reproject an emissive elevation of each side of the street across the
// wet roadway. The atlas holds actual positions of lanterns and windows.
// Ripples break up the image; the colour underneath is the existing road.
function reflections(scene,tick,wet){
  const el=document.createElement('canvas')
  el.width=2048;el.height=512
  const c=el.getContext('2d',{alpha:false})
  c.fillStyle='#000';c.fillRect(0,0,2048,512)
  const tint=['#ff4615','#ffbb48','#27dbbd','#ff538a']
  for(const s of pair){
    for(let i=0;i<13;i++){
      const zone=Math.min(3,i/3|0),z=40-i*90+(s===1?-.5:1.36),k=(i*3+(s===1?1:3))%4
      const L=48+k*2,H=17+(k===3?5.5:k*.44)
      const x=(115-z)*2048/1225,y=(s===1?256:512)
      c.fillStyle=zone===2?'#1b4f54':'#77311e'
      c.fillRect(x-L*.83,y-H*4.7,1.66*L,H*4)
      c.fillStyle='#fec376'
      for(let j=0;j<5;j++)c.fillRect(x-L*.83,y-(4.1+j*.56)*4.7,L*1.66,.98)
      c.fillStyle=tint[zone]
      c.fillRect(x-L*.83,y-H*4.6,L*1.66,2)
      for(let j=0;j<8;j++){
        const u=x-L*.729+j*L*.205,v=y-(H-1.8)*4.7
        const grad=c.createRadialGradient(u,v,0,u,v,10)
        grad.addColorStop(0,'#fff0af');grad.addColorStop(.27,tint[zone]);grad.addColorStop(1,'#00000000')
        c.fillStyle=grad;c.fillRect(u-11,v-11,22,22)
      }
    }
  }
  const tex=new T.CanvasTexture(el)
  tex.colorSpace=T.SRGBColorSpace
  const mat=new T.ShaderMaterial({
    name:'湿街 · 灯影',transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{images:{value:tex},t:tick,wet},
    vertexShader:`
      varying vec3 p;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 p;
      uniform sampler2D images;
      uniform float wet,t;
      float hash(vec2 p){
        vec3 g=fract(p.xyx*vec3(.1184,.173,.1316));
        g+=dot(g,g.yzx+33.3);
        return fract((g.x+g.y)*g.z);
      }
      void main(){
        vec3 d=p-cameraPosition;
        d.y=-d.y;
        float side=d.x<0.?-1.:1.;
        float x=p.x-400.;
        float h=(11.*side-x)/(d.x+side*.0001);
        float grain=hash(floor(p.xz*vec2(31.,43.)));
        vec2 water=floor(p.xz*vec2(8.,2.5));
        float rip=hash(water)+.5*hash(water*1.5)-.75;
        float sparkle=rip*(.8+wet*.64)+.13*sin(t*1.25+p.z);
        vec2 uv=vec2((115.-(p.z+d.z*h+sparkle*3.))/1225.,(h*d.y+sparkle*6.)/54.);
        float fade=(1.-smoothstep(.62,1.,uv.y))*smoothstep(0.,.12,uv.y);
        uv.y=clamp(uv.y,.01,.99)*.5+step(0.,side)*.5;
        vec3 light=texture2D(images,uv).rgb;
        float edge=smoothstep(4.5,9.,abs(x))*(1.-smoothstep(9.,11.,abs(x)));
        vec3 scatter=vec3(.48,.077,.028)*(.42+.37*cos(p.z*.94))*edge;
        vec3 col=light*(.18+.39*wet)*fade+scatter*.41;
        col*=(.52+.65*grain)*(1.-smoothstep(99.,270.,length(d)));
        gl_FragColor=vec4(col,1.);
      }`
  })
  const g=new T.PlaneGeometry(21.95,1225).rotateX(-PI*.5)
  const mesh=new T.Mesh(g,mat)
  mesh.position.set(400,3.054,-497.5);mesh.name='灯市 · 路面辉映'
  scene.add(mesh)
  return mesh
}

function embers(scene,tick){
  const positions=[],seeds=[]
  for(let i=0;i<770;i++){
    const f=x=>x-Math.floor(x)
    positions.push(400+(f(i*.5897)-.5)*24,10+f(i*.2192)*40,107-1210*f(i*.75487766))
    seeds.push(f(i*.3027756))
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,1))
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{t:tick},
    vertexShader:`
      uniform float t;
      attribute float seed;
      varying float intensity;
      void main(){
        vec3 p=position;
        p.y=6.+mod(p.y+t*(.84+seed*.94),39.);
        p.x+=1.6*sin(p.y*.3+t*.42+seed*32.);
        vec4 q=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*q;
        intensity=(.44+.38*sin(seed*61.+t*2.36))*(1.-smoothstep(38.,168.,-q.z));
        gl_PointSize=clamp((82.+seed*32.)/max(1.,-q.z),1.,5.);
      }`,
    fragmentShader:`
      varying float intensity;
      void main(){
        float a=1.-smoothstep(.1,.49,distance(gl_PointCoord,vec2(.5)));
        gl_FragColor=vec4(vec3(2.1,.81,.22),a*intensity);
      }`
  })
  const dust=new T.Points(geo,mat)
  dust.name='灯市 · 飞金';scene.add(dust)
  return dust
}

export function createLanternQuarter(scene,box){
  const clock={value:0},wet={value:0}
  const atlas=paintAtlas()
  const mat=paperMaterial(atlas,clock),dragonMat=paperMaterial(atlas,clock,true)
  const chunks=[],filigree=[]
  let detail
  const collide=(x,y,z,w,h,d)=>box(x+400,y,z,w,h,d)
  for(let i=0;i<13;i++){
    const z=40-i*90,g=new Batch()
    if(i%2===0)detail=new Batch()
    const theme=districts[Math.min(3,Math.floor(i/3))]
    for(const s of pair)teaHouse(g,detail,i,s,z,theme,collide)
    festival(g,z,i,theme,collide)
    if(i===0||i===12)gateway(g,i===0?43:-1040,i===0?0:1,collide)
    if(i===9)parasols(g,z,collide)
    if([1,2,6,7,10,11].includes(i))canopy(g,z+24,theme,i===10?6:4,collide)
    const base=g.mesh(scene,mat,'灯市 · 街坊 '+i)
    if(i%2!==0||i===12)filigree.push({z:i===12?z:z+45,mesh:detail.mesh(scene,mat,'灯市 · 雕栏 '+i)})
    chunks.push({z,base})
  }
  const body=new Batch()
  dragon(body,collide)
  const serpent=body.mesh(scene,dragonMat,'灯市 · 烛龙')
  const shine=reflections(scene,clock,wet)
  const dust=embers(scene,clock)
  return {
    update(t,dt,camera,weather,sky){
      clock.value=t
      wet.value=sky?.1+.9*sky.rain+.36*sky.mist:weather==='rain'?1:weather==='mist'?.46:.1
      const x=camera.position.x-400,y=camera.position.y,z=camera.position.z
      const lateral=x*x+Math.max(0,y-54)**2
      for(const block of chunks){
        const dist=lateral+(z-block.z)**2
        block.base.visible=dist<395*395
      }
      for(const node of filigree)node.mesh.visible=lateral+(z-node.z)**2<171*171
      serpent.visible=lateral+(z+420)**2<500*500
      shine.visible=abs(x)<116&&z> -1350&&z<370
      dust.visible=abs(x)<95&&z> -1250&&z<265
    }
  }
}
