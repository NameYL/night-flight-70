// A small kit for the hand-drawn elevations at Tangshan. Reusable extrusions
// give a true opening, a reveal and a continuous silhouette at flight height.
import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {paper,stone} from './campusKit.js'

const pi=Math.PI
export const faces=[-1,1],cream=0xf0d9b2,base=0x756154
const bake=points=>{
  const shape=new T.Shape()
  points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y))
  shape.closePath()
  // Reuse the coplanar vertices of the repeated soffits. Keep the
  // discontinuities in normals along the moulding's sharp profile.
  const solid=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,steps:1})
  return mergeVertices(solid.translate(0,0,-.5))
}
function curve(r){
  const n=26
  return Array.from({length:n+1},(_,i)=>[r*Math.cos(i*pi/n),r*Math.sin(i*pi/n)])
}
function rib(r){
  return bake([...curve(r),...curve(1).reverse()])
}
function scroll(){
  // Both coils meet at the inflection of the forged bar. It is visible
  // edge-on as the aircraft passes between the open leaves.
  const coil=Array.from({length:24},(_,i)=>{
    const a=pi*2.65*(23-i)/23,r=.25*(.16+.84*i/23)
    return new T.Vector3(Math.sin(a)*r,.25-Math.cos(a)*r,0)
  })
  const p=[...coil,...coil.slice(0,-1).reverse().map(v=>v.clone().negate())]
  return new T.TubeGeometry(new T.CatmullRomCurve3(p),41,.021,4,false)
}
function glazing(){
  // Timber sashes, a segmented transom, reflections, drawn curtains and
  // occasional silhouettes of books in the window seat. Depth parallax
  // is driven by the angle of the view through the pane.
  const m=new T.MeshBasicMaterial()
  m.customProgramCacheKey=()=> 'tang-reading-room-v2'
  m.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec2 roomUv; varying vec3 toWindow; varying vec3 roomSide; varying float frameSeed;\n'+
      sh.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        roomUv=uv;
        frameSeed=dot(instanceMatrix[3].xyz,vec3(.168,.194,.0249));
        roomSide=normalize(instanceMatrix[0].xyz);
        toWindow=cameraPosition-(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      `)
    sh.fragmentShader=`
    varying vec2 roomUv;
    varying vec3 toWindow;
    varying vec3 roomSide;
    varying float frameSeed;
    float trand(float x){return fract(sin(x)*3811.715);}
    float wood(float x,float w){
      float a=max(fwidth(x),.001)*.66;
      return 1.-smoothstep(w-a,w+a,abs(x));
    }
    `+sh.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       vec3 viewDir=normalize(toWindow);
       vec2 f=roomUv;
       vec2 u=f-vec2(dot(viewDir,roomSide),viewDir.y)*.16;
       float lightOn=step(.30,diffuseColor.r);
       float sx=trand(frameSeed),sy=trand(frameSeed+18.67);
       float side=abs(u.x-.5)*2.;
       float falloff=.77+.18*u.y-.13*side*side;
       float drape=smoothstep(.46+.39*sx,.54+.39*sx,side);
       falloff*=1.-drape*(.35+.1*sin(69.*u.x+2.*sin(u.y*2.)));
       falloff*=.69+.31*smoothstep(.03,.38,f.y);
       falloff*=1.-.5*smoothstep(.91-sy*.28,.92-sy*.28,u.y);
       if(sx>.38){
         float book=trand(floor(u.x*17.0)+39.*sy);
         falloff*=.19+.81*smoothstep(.068+book*.12,.089+book*.12,u.y);
       }
       vec3 room=diffuseColor.rgb*falloff*(.84+.36*sy);
       vec3 sky=mix(vec3(.018,.04,.063),vec3(.21,.32,.39),clamp(.53*f.y-.72*viewDir.y,0.,1.));
       room=mix(room,sky,mix(.44,.052,lightOn));
       vec2 frame=min(f,1.-f);
       float sill=max(wood(frame.x,.048),wood(frame.y,.032));
       float bars=max(max(wood(f.x-.5,.018),wood(f.y-.696,.013)),sill);
       bars=max(bars,wood(f.y-.37,.0065));
       if(f.y>.693)bars=max(bars,wood(abs(f.x-.5)-.25,.012));
       vec3 trim=mix(vec3(.012,.023,.027),vec3(.056,.075,.072),f.y*.51);
       diffuseColor.rgb=mix(room,trim,bars*.96);
    `)
  }
  return m
}
export function setup(k){
  k.geos.pediment=bake([[-.5,0],[.5,0],[0,1]])
  k.geos.lunette=bake(curve(1))
  k.geos.archHead=bake([...curve(1),[-1,1.05],[1,1.05]])
  k.geos.impost=rib(1.13)
  k.geos.reed=rib(1.047)
  k.geos.volute=scroll()
  k.materials.sash=glazing()
}
export function wall(k,x,y,z,w,h,d,c,rot=0){
  k.stamp('box','brick',x,y,z,w,h,d,c,rot)
}
export function wood(k,x,y,z,w,h,d,c=0x644236,rot=0){
  k.stamp('box','wood',x,y,z,w,h,d,c,rot)
}
export function tile(k,x,y,z,w,h,d,c=0x8b3927,rot=0){
  k.stamp('box','tile',x,y,z,w,h,d,c,rot)
}
export function gable(k,x,y,z,w,h,d,c,rot=0){
  k.stamp('pediment','brick',x,y,z,w,h,d,c,rot)
}
export function arc(k,x,y,z,r,h,depth,c,thin=false){
  k.stamp(thin?'reed':'impost','solid',x,y,z,r,h,depth,c)
}
export function backing(k,x,y,z,r,h,depth,c){
  k.stamp('archHead','brick',x,y,z,r,h,depth,c)
}
// Open up the middle as a true passage. Physics follows the crown of the
// soffit rather than blocking the complete rectangular frame.
export function passage(k,x,y,z,r,h,H,depth,c,num=16){
  backing(k,x,y,z,r,h,depth,c)
  if(H>y+h*1.05)wall(k,x,(H+y+h*1.05)*.5,z,r*2,H-y-h*1.05,depth,c)
  for(let i=0;i<num;i++){
    const a=(i+.5)*2/num-1
    const lower=y+h*Math.sqrt(1-a*a)
    k.body(x+a*r,(H+lower)/2,z,2*r/num,H-lower,depth,'bridge')
  }
}
// Roof ridges run along the building length. A single continuous gable
// fills the space below the tile pitches, without stepping the silhouette.
export function roof(k,x,z,w,d,y,rise,c,across=false,clay=0x923f2a){
  const run=across?d:w,length=across?w:d
  const angle=Math.atan2(rise*2,run),pitch=Math.hypot(rise,run/2)
  gable(k,x,y,z,run,rise,length,c,across?pi/2:0)
  for(const s of faces){
    if(across){
      tile(k,x,y+rise*.5+.11,z+s*run*.25,length+.93,.30,pitch+.83,clay,[s*angle,0,0])
      k.box(x,y-.04,z+s*(run/2+.32),length+.92,.28,.19,cream)
    }else{
      tile(k,x+s*run*.25,y+rise*.5+.11,z,pitch+.83,.30,length+.93,clay,[0,0,-s*angle])
      k.box(x+s*(run/2+.32),y-.04,z,.19,.28,length+.92,cream)
    }
  }
  k.box(x,y+rise+.28,z,across?length+1.08:.42,.37,across?.42:length+1.08,0x683526)
  for(let i=-2;i<=2;i++){
    const height=rise*(1-Math.abs(i)*.4)+.25
    k.body(x+(across?0:i*w*.2),y+height*.5,z+(across?i*d*.2:0),across?w:w*.2,height,across?d*.2:d)
  }
}
export function sash(k,x,y,z,w,h,light=false,angle=0){
  const tint=light?0xffcc79:0x225267
  k.stamp('plane','sash',x,y+h/2,z,w,h,1,tint,angle,light?1.31:.83)
}
export function windows(k,x,y,z,w,h,lit,c,head=.66,edge=cream){
  sash(k,x,y,z+.061,w,h+head,lit)
  if(head>0){
    backing(k,x,y+h,z+.09,w/2,head,.045,c)
    arc(k,x,y+h,z+.17,w*.487,head*.965,.22,edge)
    k.box(x,y+h+head+.073,z+.18,.25,.29,.27,edge)
  }else k.box(x,y+h+.12,z+.14,w+.37,.24,.35,edge)
  for(const s of faces)k.box(x+s*(w*.5+.064),y+h*.5,z+.08,.122,h,.22,edge)
  k.box(x,y-.084,z+.19,w+.5,.18,.47,edge)
}
export function plaque(k,text,x,y,z,w,h,angle=0,old=false){
  const a=angle===pi?-1:1
  wood(k,x,y,z,w+.22,h+.22,.31,0x43282a)
  for(const s of faces){
    k.box(x,y+s*h*.5,z+.17*a,w+.12,.087,.13,stone)
    k.box(x+s*w*.5,y,z+.17*a,.087,h,.13,stone)
  }
  k.sign(text,x,y,z+.164*a,w,h,{angle,base:old?'#ecd6aa':'#2b211c',
    ink:old?'#241e19':'#ffdf97',border:false,glow:old?.79:1.08,font:'"Kaiti SC", "STKaiti", KaiTi, "Songti SC", serif'})
}
export function doubleDoor(k,x,z,y,w=3.4,h=3.4){
  const frame=0x4a3024
  k.box(x,y+h*.5,z,w+.14,h+.12,.2,0x221c22)
  for(const side of faces){
    const cx=x+side*w*.23
    wood(k,cx,y+h*.46,z+.14,w*.439,h*.92,.15,frame)
    for(let j=0;j<2;j++){
      const H=h*(j?.61:.21)
      const Y=y+h*(j?.56:.116)
      wood(k,cx,Y,z+.245,w*.367,H,.075,j?0x2d2421:0x794b31)
      if(j)sash(k,cx,Y-H*.47,z+.291,w*.336,H*.934,true)
    }
    k.box(x+side*w*.061,y+h*.42,z+.344,.045,.54,.076,0xffce81)
    wood(k,x+side*w*.49,y+h*.5,z+.2,w*.064,h,.32,frame)
  }
  wood(k,x,y+h*.956,z+.16,w*1.08,h*.098,.29,frame)
}
export function column(k,x,z,y,H,r,c=paper){
  k.post(x,y+.5*H,z,r,H,c)
  for(const [a,height,width,col] of [[.07,.14,1.64,stone],[.26,.21,1.36,cream],[.45,.12,1.21,c],
   [H-.45,.07,1.1,c],[H-.31,.21,1.32,stone],[H-.12,.24,1.46,cream]]){
     k.post(x,y+a,z,r*width,height,col)
  }
  k.box(x,y+.127,z,r*3.31,.255,r*3.36,base)
  k.box(x,y+H-.076,z,r*3.27,.153,r*3.36,cream)
}
