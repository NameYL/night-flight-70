import * as T from 'three'

// Xiling paper-kite fair. The fast scarlet swallow follows a reproducible
// circuit, independent of wind and quality settings, for free-flight goals.
const PI=Math.PI,TAU=PI*2,V=T.Vector3
const centre=new V(-506,228,-1354)
export function kiteTarget(t,out=new V()){
  const a=t*.227
  return out.set(-528+46*Math.sin(a),205+9*Math.sin(2*a+.39),-1343+37*Math.cos(a))
}

// A single locally painted silk atlas. Each lobe, plume and outline is inked
// separately so the wings keep their cut edges when seen against the sky.
function paintAtlas(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const c=canvas.getContext('2d')
  const ink='#20132e',onyx='#091834',gold='#ffb839',honey='#ffe182',ivory='#fff6dc'
  const scarlet='#ee291e',wine='#8c0e39',jade='#008072',teal='#2ceac0',rose='#ff7581'
  function fade(y0,y1,...colors){
    const g=c.createLinearGradient(0,y0,0,y1)
    for(let i=0;i<colors.length;i++)g.addColorStop(i/(colors.length-1),colors[i])
    return g
  }
  function paint(path,color,edge,w=4){
    const p=typeof path==='string'?new Path2D(path):path
    if(color){c.fillStyle=color;c.fill(p)}
    if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(p)}
  }
  function oval(x,y,w,h,color,edge,lw=3,angle=0){
    const p=new Path2D()
    p.ellipse(x,y,w,h,angle,0,TAU)
    paint(p,color,edge,lw)
  }
  function both(fn){
    for(const d of [1,-1]){
      c.save()
      if(d<0){c.translate(512,0);c.scale(-1,1)}
      fn();c.restore()
    }
  }
  function tile(x,y,fn){
    c.save();c.translate(x*512,y*512)
    c.beginPath();c.rect(2,2,508,508);c.clip()
    c.lineJoin='round';c.lineCap='round'
    fn();c.restore()
  }
  function flower(x,y,r,petal,center){
    for(let i=0;i<5;i++){
      const a=i*TAU/5
      oval(x+r*Math.sin(a)*.6,y-r*Math.cos(a)*.6,.38*r,.56*r,petal,null,0,a)
    }
    oval(x,y,.27*r,.27*r,center)
  }
  // Golden bird. Primary feathers overlap like the cut pages of a fan.
  tile(0,0,()=>{
    both(()=>{
      paint('M260 218 Q152 193 9 58 Q38 170 165 290 L244 331Z',fade(58,280,honey,gold,scarlet),ink,7)
      const tips=[[9,58],[18,130],[41,198],[77,260],[124,315],[174,359]]
      for(let j=0;j<tips.length;j++){
        const [x,y]=tips[j],b=232+j*15
        const body=new Path2D()
        body.moveTo(251,b-22)
        body.quadraticCurveTo(126+j*19,176+j*44,x,y)
        body.bezierCurveTo(x+12,y+56,120+j*19,290+j*31,238,b+29)
        body.closePath()
        paint(body,fade(y,b+30,j%2?honey:ivory,gold,j%2?'#ff6b15':scarlet,wine),ink,6)
        const vein=new Path2D()
        vein.moveTo(x+17,y+23);vein.quadraticCurveTo(129+j*14,236+j*34,227,b+7)
        paint(vein,null,j%2?wine:scarlet,6)
        if(j===0)continue
        const px=x*.53+103,py=y*.75+64
        oval(px,py,26-j*2.5,8,j%2?jade:wine,honey,2,.55-j*.16)
        oval(px-3,py-2,10-j*.9,3,ivory,null,0,.55-j*.16)
      }
      paint('M255 189 Q156 188 34 89 Q77 179 179 242 Q114 219 96 207 Q158 282 241 282Z',fade(100,262,jade,onyx,jade),honey,5)
      paint('M52 107 Q84 177 208 226 C179 190 158 237 189 237 C204 237 205 222 193 224',null,teal,5)
      for(let i=0;i<6;i++)oval(96+17*i,147+12*i-i*i*.6,5,5,honey)
      paint('M113 254 Q122 267 144 262 Q156 250 134 251 C125 249 134 257 139 255',null,ivory,2)
      paint('M145 299 Q155 309 170 305 Q180 301 167 298',null,honey,2)
      paint('M243 244 Q190 326 199 389 L232 339 L218 409 L257 371Z',jade,honey,5)
      paint('M254 280 Q213 348 223 426 L256 461Z',scarlet,gold,5)
    })
    paint('M256 61 Q275 109 267 137 Q304 120 319 106 Q303 158 289 174 C342 279 282 337 256 378 C230 337 170 279 223 174 Q209 158 193 106 Q208 120 245 137 Q237 109 256 61Z',fade(86,360,honey,'#ff8022',scarlet,wine),ink,6)
    both(()=>{
      paint('M256 147 Q222 132 216 141 Q219 166 234 172 Q204 170 176 138 Q179 195 244 213 L256 197Z',honey,wine,3)
      paint('M250 182 Q220 181 207 168 Q220 198 246 198Z',onyx)
      oval(232,187,6,6,ivory)
      paint('M235 207 Q198 207 194 245 Q208 244 234 280 L222 249 Q254 263 256 301 L256 237Z',jade,honey,4)
      paint('M224 284 Q248 306 256 327 L256 347 Q231 324 224 284Z',gold)
    })
    paint('M256 182 L269 202 L256 231 L243 202Z',ivory,ink,4)
    flower(256,278,24,honey,scarlet)
    oval(256,147,9,14,teal,ink)
    both(()=>{
      for(let j=0;j<5;j++)oval(215+j*6,204+j*8,2,2,honey)
      paint('M227 315 Q235 338 250 358 Q236 350 227 315Z',ivory)
    })
  })
  // Panda kite with a bamboo spar and tied hibiscus rosettes.
  tile(1,0,()=>{
    both(()=>{
      oval(119,118,77,76,onyx,honey,7)
      oval(117,121,46,47,'#2e4261',jade,5)
      oval(113,125,32,34,'#774463')
    })
    oval(256,247,202,168,fade(109,399,'#fbf0da','#f6e3d6','#a5cfc0'),onyx,10)
    both(()=>{
      oval(161,223,48,70,onyx,null,0,.49)
      oval(173,212,27,34,'#165273',null,0,.32)
      oval(174,208,23,29,ink)
      oval(165,201,11,11,ivory)
      oval(187,219,5,5,ivory)
      oval(118,288,31,15,rose,null,0,.19)
      paint('M110 287 l8 -8 M126 291 l8 -8',null,ivory,3)
      paint('M256 278 Q233 309 214 282',null,ink,7)
    })
    paint('M229 255 Q256 243 283 255 Q277 276 256 280 Q235 276 229 255Z',onyx)
    oval(248,257,9,4,ivory)
    paint('M227 293 Q255 300 285 293 Q258 344 227 293Z',wine,ink,5)
    oval(255,305,14,7,rose)
    paint('M72 336 Q282 403 437 313 L462 368 Q338 471 78 394Z',fade(320,426,jade,teal,jade),honey,9)
    for(let i=0;i<8;i++){
      const x=108+43*i,y=394-.001*(x-234)**2
      paint('M'+x+' '+(y-25)+'l-4 39',null,onyx,5)
    }
    both(()=>{
      oval(139,370,49,55,onyx,honey,5,-.22)
      for(let i=0;i<3;i++)oval(110+i*20,358-7*Math.sin(i),6,12,ivory,null,0,-.2)
    })
    paint('M357 128 Q403 54 466 75 Q418 112 357 128Z',jade,honey,5)
    paint('M357 128 Q345 53 309 42 Q309 92 357 128Z',teal,honey,5)
    flower(366,126,38,scarlet,honey)
    flower(414,148,23,rose,ivory)
  })
  // Hibiscus swallowtail. Blue wing eyes are surrounded by a gilt brocade.
  tile(0,1,()=>{
    both(()=>{
      paint('M264 256 C107 183 49 267 61 342 Q77 398 123 403 C174 409 156 454 143 470 Q195 478 193 403 Q241 382 264 256Z',
        fade(222,434,'#241454','#a22898','#eb3f80','#ffcb6e'),onyx,8)
      paint('M256 255 Q223 95 71 53 Q6 27 15 107 Q20 161 38 186 Q25 234 73 265 Q136 306 256 278Z',
        fade(50,304,teal,'#2ac1fc','#435dd9','#291252'),onyx,9)
      paint('M253 265 Q208 96 50 69 Q90 88 101 146 Q173 137 253 265Z',onyx,honey,4)
      paint('M246 264 Q175 142 57 162 Q133 198 144 224Z','#472890',honey,4)
      paint('M247 257 Q136 232 88 233 Q135 268 247 268Z',teal,onyx,4)
      paint('M87 89 Q148 107 194 173 Q107 125 87 89Z','#f263ae')
      for(let i=0;i<6;i++){
        const x=39+2*i*i,y=87+i*31
        oval(x,y,9,12,ivory,onyx,3,-.3)
      }
      oval(145,334,52,48,onyx,honey,6,.45)
      oval(151,329,33,33,jade,teal,4)
      oval(153,326,20,20,'#221144',honey,4)
      oval(164,316,8,8,ivory)
      flower(210,291,14,honey,wine)
      paint('M245 194 Q239 105 204 99',null,onyx,10)
      oval(202,98,10,12,gold,onyx,4)
    })
    oval(256,276,18,113,onyx,honey,6)
    oval(256,183,27,26,onyx,honey)
    for(let i=0;i<5;i++)oval(256,233+25*i,10,6,i%2?rose:honey)
  })
  // Guiding swallow. Split tail and contrasting carmine tips are visible
  // from above or below. Only one of this design flies over the city.
  tile(1,1,()=>{
    both(()=>{
      paint('M264 273 Q173 381 123 468 Q197 438 259 367Z',fade(283,461,wine,scarlet,'#fe8624'),ink,8)
      paint('M259 313 Q193 409 158 436 Q236 388 259 348Z',honey)
      paint('M260 169 Q89 163 13 56 Q10 151 53 187 L30 180 Q50 221 89 238 L63 235 Q138 317 265 294Z',
        fade(71,305,honey,scarlet,wine),ink,7)
      paint('M240 193 Q108 177 31 99 Q69 190 168 224 Q108 227 71 207 Q123 263 237 257Z',ivory,ink,5)
      paint('M222 207 Q122 187 74 151 Q107 204 206 223 Q159 236 132 234 Q159 248 228 244Z',scarlet)
      for(let i=0;i<4;i++)oval(120+29*i,263+4*i,6,6,honey)
    })
    paint('M256 40 L270 100 Q334 135 307 264 Q294 340 256 377 Q218 340 205 264 Q178 135 242 100Z',fade(83,360,ink,scarlet,wine),ink,7)
    both(()=>{
      paint('M256 151 Q226 151 202 121 Q192 169 246 187 L257 178Z',ivory,ink,4)
      oval(231,157,10,9,ink)
      oval(228,152,4,4,ivory)
    })
    paint('M256 151 L274 174 L256 200 L238 174Z',gold,ink,4)
    paint('M256 241 Q295 214 289 254 L256 321 L223 254 Q217 214 256 241Z',gold,ivory)
    flower(256,241,26,ivory,wine)
  })
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
}

// type, span in metres, nominal flying position, yaw into the prevailing wind.
const fair=[
  [0,50,-503,243,-1350,.12],
  [1,34,-448,229,-1364,-.28],
  [2,37,-568,242,-1377,.35],
  [3,18,-528,205,-1343,.11],
  [2,23,-429,289,-1408,-.16],
  [1,21,-616,193,-1384,.32],
  [0,27,-388,247,-1386,-.28],
  [2,21,-414,194,-1384,-.18]
]
const trim=[
  [[142,293,309,13,0xe54518],[209,335,492,17,0xf78222],[263,401,393,17,0xd82125],[304,335,470,16,0xfad544],[369,298,329,12,0xe94321]],
  [[126,381,433,18,0x27de9f],[387,383,469,18,0xf04654]],
  [[120,379,442,14,0x53ccff],[185,396,523,17,0xec59a8],[327,396,512,17,0x8569ff],[392,379,394,14,0x2ee3e4]],
  [[159,431,694,23,0xf12532],[230,338,491,11,0xffbd2a],[281,338,520,11,0xffbd2a],[353,431,680,23,0xf23324]]
]
const ribs=[
  [[45,101],[256,220],[156,312],[256,433],[256,92]],
  [[108,139],[256,241],[173,373],[256,383],[256,107]],
  [[38,86],[245,245],[131,365],[256,353],[256,195]],
  [[52,127],[256,207],[169,409],[256,339],[256,94]]
]
// Cloth uses a bowed grid; spars follow the full camber of the surface.
// A second, near-only batch holds split bamboo, bridles, bindings and bells.
function weave(frames){
  const coordinates=[],uvs=[],colors=[],attrs=[],indices=[]
  let id=0
  const paint=new T.Color()
  function vertex(x,y,z,u,v,color,kind,a=0,b=0){
    const n=coordinates.length/3
    coordinates.push(x,y,z)
    attrs.push(id,kind,a,b);uvs.push(u,v)
    paint.setHex(color).toArray(colors,3*n)
    return n
  }
  function quad(a,b,c,d){indices.push(a,b,c,c,b,d)}
  function point(u,v,z=0){
    const x=u-256,y=256-v
    return new V(x,y,z+.00117*x*x+.00047*y*y+3.5*Math.sin(Math.abs(x)*.048))
  }
  function rod(a,b,r,color,end=r,kind=2,sides=5){
    const axis=new V().subVectors(b,a).normalize()
    const left=new V(axis.y,-axis.x,0)
    if(left.lengthSq()<.00001)left.set(1,0,0)
    left.normalize()
    const up=new V().crossVectors(axis,left)
    const start=coordinates.length/3
    for(let i=0;i<sides;i++){
      const angle=i*TAU/sides
      const x=Math.cos(angle),y=Math.sin(angle)
      const delta=left.clone().multiplyScalar(x).addScaledVector(up,y)
      vertex(a.x+delta.x*r,a.y+delta.y*r,a.z+delta.z*r,0,0,color,kind)
      vertex(b.x+delta.x*end,b.y+delta.y*end,b.z+delta.z*end,0,0,color,kind)
      const m=start+i*2,next=start+((i+1)%sides)*2
      quad(m,next,m+1,next+1)
    }
  }
  function spar(a,b,r,z,segments=7){
    let prev=point(...a,z)
    for(let i=1;i<=segments;i++){
      const t=i/segments
      const next=point(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,z)
      rod(prev,next,r,i%3===1?0x9f5324:0xe1ae57)
      if(i<segments)rod(next,prev.clone().lerp(next,.76),r*1.28,0x58172c)
      prev=next
    }
  }
  for(id=0;id<fair.length;id++){
    const tile=fair[id][0]
    if(frames){
      if(id>3)break
      const [tip,joint,toe,foot,brow]=ribs[tile]
      const knot=point(256,tile===1?362:tile===0?335:288,82)
      const reed=0xe3a73d,cord=0xffd097
      spar(brow,foot,3,-5,10)
      for(const d of [1,-1]){
        const flip=([x,y])=>[d===1?x:512-x,y]
        spar(flip(tip),joint,2.3,-4)
        spar(flip(toe),joint,2,-4)
        const top=flip(tip)
        const tie=point(top[0]*.66+joint[0]*.34,top[1]*.66+joint[1]*.34,4)
        rod(tie,knot,.83,cord,.83,2,4)
        if(tile!==3){
          const edge=flip(tile===1?[79,263]:tile===0?[77,234]:[72,224])
          spar(edge,joint,1.83,-5,5)
          spar(edge,flip(tip),1.5,-4,5)
        }
        rod(point(...flip(toe),4),knot,.7,cord,.7,2,4)
      }
      for(const [x,y,,w] of trim[tile]){
        // Short wrapped ferrules fasten each streamer to its spar.
        const pin=(d,z)=>point(x+w*.82*d,y,z)
        rod(pin(-1,-7),pin(1,-7),4,reed,4,2,6)
        rod(pin(-.32,-7),pin(.32,-7),5.2,0xb11d33,5.2,2,6)
      }
      // A small brass wind bell, an illuminated bead and a knotted drop.
      const at=(x,y,z)=>knot.clone().add(new V(x,y,z))
      rod(at(0,7,0),at(0,-1,0),3,0xf13933,7,2,8)
      rod(at(0,-1,0),at(0,-11,0),7,0xffdb86,3,3,8)
      rod(at(0,-10,0),at(0,-26,0),4,reed,11,2,10)
      rod(at(0,-23,0),at(0,-26,0),11,0xffe989,11,3,10)
      rod(at(0,-23,0),at(0,-36,0),2,0xf69c34,3,2,6)
      rod(at(0,-35,0),at(0,-39,0),4,0xffce80,1,3,6)
      if(id!==3){
        rod(knot,at(40,-229,157),1.04,0xcc975d,.8,2,4)
        rod(at(40,-229,157),at(61,-558,299),.8,0xbd9053,.18,2,4)
      }
      continue
    }
    const nx=id<4?36:16,ny=id<4?26:12
    for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
      const s=512*x/nx,t=512*y/ny,q=point(s,t)
      const i=vertex(q.x,q.y,q.z,(512*(tile%2)+s)/1024,1-(512*(tile>>1)+t)/1024,0xffffff,0)
      if(x&&y)quad(i-nx-2,i-1,i-nx-1,i)
    }
    if(id<4){
      // Up close, tiny flecks of gilt paper blow off the knotted streamers.
      for(let i=0;i<21;i++){
        const [x,y]=trim[tile][i%trim[tile].length]
        const p=point(x,y,-3)
        const corner=(a,b)=>vertex(p.x,p.y,p.z,a,b,i%2?0xffb936:0xfff1bd,4,i/21,4+i%6)
        quad(corner(0,1.55),corner(-.72,0),corner(.72,0),corner(0,-1.25))
      }
    }
    const count=id<4?44:18
    for(const [x,y,length,width,color] of trim[tile]){
      const p=point(x,y,-8)
      for(let i=0;i<=count;i++){
        const t=i/count
        const n=vertex(p.x,p.y,p.z,-1,t,color,1,length,width)
        vertex(p.x,p.y,p.z,1,t,color,1,length,width)
        if(i)quad(n-2,n-1,n,n+1)
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setIndex(indices)
  for(const [name,data,n] of [['position',coordinates,3],['uv',uvs,2],['silk',colors,3],['args',attrs,4]]){
    geometry.setAttribute(name,new T.Float32BufferAttribute(data,n))
  }
  geometry.boundingSphere=new T.Sphere(centre,182)
  return geometry
}

const vertexShader=`
  attribute vec4 args;
  attribute vec3 silk;
  uniform mat4 pose[8];
  uniform float clock,wet;
  varying vec2 xy;
  varying vec3 tint,local,eye;
  varying float mode,nearby;
  void main(){
    mat4 matrix=pose[int(args.x)];
    mode=args.y;
    xy=uv;tint=silk;
    nearby=1.-smoothstep(23.,56.,distance(cameraPosition,matrix[3].xyz));
    vec3 q=position;
    float phase=clock*(1.61+wet*.45)+args.x*3.75;
    float gust=sin(phase+.024*q.x+.012*q.y);
    float tips=smoothstep(46.,240.,abs(q.x));
    float ripple=sin(phase*1.81+.057*q.y-.009*q.x);
    q.z+=tips*(gust*10.+ripple*3.)*(1.+.31*wet);
    q.y+=tips*gust*5.;
    if(mode>.5&&mode<1.5){
      float f=uv.y;
      float distanceDown=f*args.z;
      float travel=phase*1.34-.028*distanceDown;
      float swirl=travel+.021*q.x;
      float billow=phase*.89-f*4.04+q.x*.002;
      float curl=sin(swirl)*f;
      float width=uv.x*args.w*(1.-.29*f)*.82;
      q.x+=f*(sin(billow)*68.+q.x*.34)+curl*16.+width*cos(curl*1.52);
      q.y-=distanceDown*(.72+.08*wet)+f*10.*sin(billow);
      q.z-=distanceDown*(.62+.105*cos(billow))+f*21.*sin(travel*.73)-width*sin(curl*1.52);
    }
    if(mode>3.5){
      float f=fract(clock*.53+args.z);
      float a=args.z*67.+clock*1.7;
      float size=nearby*(1.+.4*gust)*args.w*sin(f*3.14159);
      q+=vec3(sin(a)*230.,cos(a*.63)*149.-208.,-399.)*f;
      q.xy+=size*mat2(cos(a),sin(a),-sin(a),cos(a))*uv;
      q.z+=size*uv.x*sin(phase*3.);
    }
    local=q;
    vec4 world=matrix*vec4(q,1.);
    eye=(viewMatrix*world).xyz;
    gl_Position=projectionMatrix*vec4(eye,1.);
  }
`
const fragmentShader=`
  uniform sampler2D ink;
  uniform float clock,day,wet,density,fade;
  uniform vec3 haze;
  varying vec2 xy;
  varying vec3 tint,local,eye;
  varying float mode,nearby;
  void main(){
    vec3 normal=normalize(cross(dFdx(eye),dFdy(eye)));
    float sheen=max(dot(normal,normalize(vec3(-.59,.68,.51))),0.);
    float skyLight=.61+sheen*.47-day*.09-wet*.09;
    vec3 color=tint;
    if(mode<.5){
      vec4 silk=texture2D(ink,xy);
      if(silk.a<.53)discard;
      float close=1.-smoothstep(.45,2.3,fwidth(local.x)+fwidth(local.y));
      float weave=.047*(cos(local.x*2.8)+sin(local.y*2.5))*close;
      float ribs=sin(local.x*.15+sin(local.y*.036))*.036;
      float grain=fract(52.982*fract(dot(floor(local.xy*1.5),vec2(.06711056,.00583715))))-.5;
      float ridge=abs(local.x)*.127+local.y*.012;
      float fold=.14*pow(max(0.,cos(ridge)),5.)*smoothstep(0.,120.,abs(local.x));
      float seam=.38*(1.-smoothstep(2.,7.,abs(local.x)));
      float panel=.46*abs(normal.x)+.22*abs(normal.y);
      float bow=.085*pow(max(0.,sin(ridge-.87)),4.);
      float lantern=1.-smoothstep(0.,280.,length(local.xy*vec2(.8,1.)));
      float flare=pow(max(0.,cos(.019*local.x+.023*local.y-clock*2.3)),9.);
      color=silk.rgb*(.78+.24*lantern+weave+ribs+.14*grain*close-fold+bow-panel-seam)*skyLight;
      color+=silk.rgb*flare*(.055+.15*nearby);
      color+=vec3(.008,.003,.002)*(1.+sheen);
    }else if(mode<1.5){
      float rim=smoothstep(.59,.88,abs(xy.x));
      float knots=smoothstep(.72,.99,cos(91.*xy.y));
      float stitch=abs(abs(xy.x)*.66+abs(fract(xy.y*9.)-.5)*2.-.46);
      float embroidery=(1.-smoothstep(.038,.16,stitch))*nearby;
      float pulse=pow(max(0.,sin(21.*xy.y-clock*4.8)),9.);
      color=mix(tint,vec3(1.,.64,.20),.75*rim+.17*knots);
      color=mix(color,vec3(1.,.9,.55),embroidery*.64);
      color*=.67+.51*sheen+pulse*(.39+.43*nearby)+.18*sin(xy.y*42.+clock);
    }else if(mode<2.5){
      color=tint*(.16+.78*sheen);
    }else{
      color=tint*(.91+.49*nearby);
    }
    float depth=length(eye);
    float fog=1.-exp(-density*density*depth*depth);
    color=mix(color,haze,.87*fog);
    if(fade<1.&&fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>fade)discard;
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }
`

export function createKites(scene){
  const group=new T.Group()
  group.name='西岭纸鸢'
  group.visible=false
  scene.add(group)
  const poses=fair.map(()=>new T.Matrix4())
  const u={
    pose:{value:poses},clock:{value:0},wet:{value:0},day:{value:0},
    haze:{value:scene.fog?.color||new T.Color(0x4c5684)},density:{value:.0017},
    fade:{value:1},ink:{value:null}
  }
  const p=new V(),q=new T.Quaternion(),s=new V(),e=new T.Euler()
  let frame
  function assemble(){
    u.ink.value=paintAtlas()
    const m=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:u,side:T.DoubleSide})
    const cloth=new T.Mesh(weave(false),m)
    frame=new T.Mesh(weave(true),m)
    cloth.name='绢面与流苏';frame.name='竹骨与风铃'
    group.add(cloth,frame)
  }
  function update(t,dt,cam,weather='clear',sky=null,grade='auto'){
    const d=cam.position.distanceTo(centre)
    // The nearest race checkpoint is 352 m away. Avoid building or drawing
    // the festival while a player is rounding the upper Jinjiang bend.
    const end=grade==='low'?333:345
    group.visible=d<end
    if(!group.visible)return
    if(!frame)assemble()
    frame.visible=d<(grade==='low'?149:228)
    u.fade.value=1-T.MathUtils.smoothstep(d,end-30,end)
    u.clock.value=t
    u.density.value=scene.fog?.density||.0017
    const wet=u.wet.value=sky?.rain??+(weather==='rain')
    const mist=sky?.mist??+(weather==='mist')
    u.day.value=(sky?.dusk??+(weather==='dusk'))+.48*mist
    for(let i=0;i<fair.length;i++){
      const [type,span,x,y,z,angle]=fair[i]
      const a=t*.57+i*3.47
      if(type===3)kiteTarget(t,p)
      else p.set(x+4.2*Math.sin(a*.77),y+2.6*Math.cos(a),z+2*Math.sin(a*.58))
      const bank=type===3 ? .29*Math.cos(t*.227) : .064*Math.sin(a*1.35)
      e.set(.19+.048*Math.cos(a)-.08*wet,angle+.088*Math.sin(a*.6),bank+.035*Math.sin(a*2),'YXZ')
      poses[i].compose(p,q.setFromEuler(e),s.setScalar(span/512))
    }
  }
  return {update}
}
