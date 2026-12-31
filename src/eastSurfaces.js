import * as T from 'three'
import {shadowGLSL} from './campusLight.js'

// The three public buildings use a continuous bent skin. A shared surface
// batch keeps the non-rectangular panels, bridge and fountain in one draw.
const tau=Math.PI*2
const V=(x,y,z)=>[x,y,z]
const distance=(a,b)=>Math.hypot(b[0]-a[0],b[2]-a[2])
const v=new T.Vector3(),w=new T.Vector3(),a0=new T.Vector3(),c=new T.Color()
const vertexShader=`
attribute float panel;
uniform float t;
varying float kind;
varying vec3 point,normalW,hue;
varying vec2 st;
void main(){
  kind=panel;
  hue=color;
  normalW=normal;
  point=position;
  st=uv;
  // The edge attached to the mast remains fixed.
  if(panel>5.25&&panel<5.38){
    float phase=t*3.43+st.x*6.7+.33*position.x+position.z*.38;
    point.x+=st.x*(.27*sin(phase)+.087*cos(phase*1.98+st.y));
    point.y+=st.x*(.15*cos(phase)+.083*sin(phase*1.63));
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}`
const fragmentShader=`
varying float kind;
varying vec3 point,normalW,hue;
varying vec2 st;
${shadowGLSL}
uniform float t;
float hash(vec2 p) {
  vec3 a=fract(vec3(p.xyx)*vec3(.173,.155,.137));
  a+=dot(a,a.yzx+23.2);return fract((a.x+a.y)*a.z);
}
float rule(float x,float w){
  float aa=max(.0001,fwidth(x)*.55);
  return 1.-smoothstep(w-aa,w+aa,abs(fract(x+.5)-.5));
}
void main(){
  vec3 ray=cameraPosition-point;
  float dist=length(ray);
  vec3 vn=normalize(ray);
  vec3 n=normalize(normalW);
  if(dot(n,vn)<0.)n=-n;
  vec3 refl=reflect(-vn,n);
  float glint=pow(max(0.,dot(refl,normalize(vec3(.32,.28,-1.)))),10.);
  float grazing=pow(1.-clamp(dot(n,vn),.0,1.),3.);
  vec3 sky=vec3(.064,.14,.22)+.08*smoothstep(-.1,.82,refl.y)+vec3(.59,.42,.24)*glint+firmament(refl)*.58;
  float shadow=shadowAt(point,n);
  vec2 grit=texture2D(grain,point.xz*.419).rg;
  float near=1.-smoothstep(115.,280.,dist);
  vec3 col=hue;
  // Folded aluminium cassettes, individually brushed and flashed along
  // the creases. The facet normals are from actual displaced geometry.
  if(kind>.5&&kind<1.5) {
    vec2 q=vec2(st.x*.47,st.y*1.78);
    float joint=max(rule(q.x,.004),rule(q.y,.018));
    float metal=.73+.23*hash(floor(q))-.32*joint*near;
    float edge=pow(clamp(1.-fract(q.y),0.,1.),12.);
    float horizon=.52+.48*smoothstep(-.24,.32,refl.y);
    col=(hue*(.069+.31*horizon)+sky*.48)*metal;
    col*=.84+.16*shadow;
    col+=vec3(.14,.076,.045)*dusk*max(0.,dot(key,n));
    col+=edge*.04+grazing*vec3(.07,.13,.14);
    col+=vec3(.11,.06,.018)*(1.-smoothstep(8.,18.,point.y));
  }
  // White lattice of the student hall. Cut joints and tiny ceramic dots
  // follow the unfolded perimeter, including the curved entrance.
  else if(kind>1.5&&kind<3.5){
    vec2 p=vec2(st.x,st.y)*.61;
    bool theatre=kind>2.5;
    if(theatre)p=vec2(p.x+p.y,p.x-p.y)*.95;
    else p.x+=.14*p.y;
    vec2 cell=fract(p)-.5;
    float grating=max(rule(p.x,.009),rule(p.y,.009));
    float light=hash(floor(p));
    float drift=.5+.5*sin(t*.44+floor(p.x)*.32+cos(floor(p.y)*.46));
    float fall=smoothstep(.11,.55,point.y*.034);
    col=mix(hue,sky,.31)*(.46+.3*refl.y+.23*light+.22*grazing);
    col+=mix(vec3(.38,.20,.14),vec3(.055,.074,.13),fall);
    col*=(1.-grating*near*.44)*(.84+.16*shadow);
    if(theatre){
      float spine=rule((p.x-p.y)*.5,.026);
      col*=1.-.23*spine*near;
      col+=vec3(.18,.14,.05)*pow(drift,4.)*light;
      col+=vec3(.32,.16,.07)*(1.-smoothstep(.0,.027,abs(cell.y)));
    }else{
      float d=length(cell);
      float aa=clamp(length(fwidth(p))*.37,.004,.27);
      float pulse=.34+.66*drift;
      vec3 spark=mix(vec3(.3,.71,1.),vec3(1.,.69,.54),light);
      col+=spark*pulse*(.09+.16*light);
      col+=spark*(.6+1.88*pulse)*(1.-smoothstep(.083-aa,.083+aa,d));
      col+=spark*.22*(1.-smoothstep(.03,.41,d))*pulse;
    }
  }
  // Trace the actual radius and height of the overpass on the basin.
  // This is local to the shallow pool; no second city render is needed.
  else if(kind>3.5&&kind<4.5){
    vec2 q=point.xz-vec2(.0,-108.);
    float r=max(.001,length(q));
    vec2 gust=texture2D(grain,q*.094+vec2(.033,.021)*t).rg-.5;
    vec2 fine=texture2D(grain,q.yx*.21+vec2(-.027,.041)*t).br-.5;
    float lap=sin(r*5.2-t*3.2)*.014;
    vec2 wave=(gust*.14+fine*.091+q/r*lap)*(1.+wet*.74);
    vec3 N=normalize(vec3(wave.x,1.,wave.y));
    vec3 R=reflect(-vn,N);
    float f=.12+.83*pow(1.-clamp(dot(vn,N),.0,1.),3.);
    vec2 roof=q+R.xz*(11.74/max(.035,R.y));
    float rr=length(roof);
    float a=atan(roof.x,roof.y+.00001);
    float span=abs(rr-28.8);
    float arm=min(abs(roof.x),abs(roof.y));
    float footprint=1.-smoothstep(3.19,4.64,span);
    float spur=(1.-smoothstep(3.75,4.32,arm))*smoothstep(32.,34.,rr)*(1.-smoothstep(56.,64.,rr));
    float edge=1.-smoothstep(.18,.77,abs(span-4.07));
    vec3 glow=vec3(.069,.42,.71)*edge;
    float strip=1.-smoothstep(.01,.081,abs(fract(a*5.093)-.5));
    vec3 soffit=vec3(.034,.051,.079)+vec3(.81,.49,.23)*strip*footprint;
    vec3 reflected=mix(firmament(R),soffit,max(footprint,spur))+glow;
    float horizon=(1.-smoothstep(.07,.51,R.y))*smoothstep(31.,41.,rr);
    float pane=hash(vec2(floor(a*43.),floor(R.y*29.)));
    reflected=mix(reflected,mix(vec3(.033,.066,.094),vec3(.9,.51,.22),smoothstep(.55,.78,pane)),horizon*.69);
    float stone=max(rule(q.x*2.,.026),rule(q.y*2.,.026));
    vec3 tile=vec3(.013,.061,.079)*(.87+.26*grit.r-.26*stone);
    col=mix(tile,reflected,f);
    col+=vec3(.018,.103,.154)*pow(.5+.5*sin(21.*gust.r+13.*fine.x+2.*r-t),4.);
    col+=vec3(.05,.51,.73)*(1.-smoothstep(.044,.29,abs(r-12.8+lap*4.)));
    col+=vec3(.039,.21,.33)*pow(.5+.5*cos(15.*a),7.)*smoothstep(6.,13.,r);
  }
  else if(kind>6.5){
    // Mica granules, expansion joints and stencilled arrows follow the
    // circumference on the loop and run lengthwise on each approach.
    vec2 q=st;
    if(kind<7.5) {
      vec2 p=point.xz-vec2(.0,-108.);
      q=vec2(atan(p.x,p.y)*28.64789,length(p)-28.8);
    }
    float seam=rule(q.x/3.,.003);
    float edge=smoothstep(3.52,4.2,abs(q.y));
    float lane=smoothstep(1.82,1.89,abs(q.y));
    vec3 rubber=mix(vec3(.024,.136,.341),vec3(.012,.076,.208),lane);
    float a=abs(fract(q.x/12.+.5)-.5)*12.;
    float v=abs(q.y-.97);
    float arrow=(1.-smoothstep(.06,.115,abs(a-.6+v)))*(1.-smoothstep(.39,.44,v));
    arrow*=step(.5,fract(q.x/12.+.5));
    rubber+=vec3(.49,.515,.418)*arrow*near;
    rubber+=vec3(.09,.19,.28)*rule((q.y+1.83)/16.,.0021);
    rubber*=1.+.60*(grit.g-.5)+.34*(grit.r-.5)-.37*seam-.36*edge;
    rubber*=.77+.23*shadow+.27*dawn;
    col=rubber+sky*(.019+.22*wet+.11*grazing);
    col+=vec3(.12,.061,.017)*edge*(1.-wet*.42);
    col+=vec3(.22,.083,.014)*dusk*shadow*pow(max(0.,dot(refl,key)),17.);
  }
  // Glazing mullions pass in front of the recessed bookcases.
  else if(kind>5.5){
    vec2 v=(abs(n.z)>.7?vec2(vn.x,vn.y):vec2(-vn.z,vn.y));
    vec2 b=st-v*1.54/(.43+abs(dot(n,vn)));
    float aa=1.-smoothstep(38.,100.,dist);
    float floorID=floor(st.y/4.15);
    float h=mod(st.y,4.15);
    float pane=mod(st.x,3.46);
    float shelf=mod(b.y,.49);
    float book=hash(floor(vec2(b.x*11.,b.y/.49)));
    vec3 cover=mix(vec3(.69,.24,.054),vec3(.09,.22,.26),book);
    float rack=step(.25,fract(b.x*.255))*step(.65,h)*step(h,3.01);
    float cabinet=step(.087,shelf)*step(shelf,.34+book*.14);
    vec3 books=mix(vec3(.26,.115,.045),cover,cabinet*aa);
    vec3 interior=mix(vec3(.78,.41,.15),books,rack);
    interior*=.52+.45*smoothstep(.0,3.9,h);
    interior+=vec3(1.,.84,.5)*step(3.46,h)*step(h,3.63);
    interior*=.91+.17*hash(vec2(floor(st.x/3.46),floorID));
    float frame=max(step(pane,.082),step(h,.158));
    col=mix(interior,sky,.21+.36*grazing)*(1.-.83*frame);
  }
  else if(kind>4.5) {
    float ambient=.44+.52*max(0.,dot(n,normalize(vec3(-.32,.87,.48))));
    col*=ambient*(.79+.21*shadow+.34*dusk+.18*dawn);
    col*=.96+.08*grit.r;
    col+=vec3(.045,.066,.091)*grazing;
  }
  col=mix(col,mist,1.-exp(-air*air*dist*dist));
  gl_FragColor=vec4(col,1.);
}`

export function features(k){
 const pos=[],uv=[],normals=[],kind=[],rgb=[],idx=[]
 k.materials.eastGlass=new T.MeshPhongMaterial({transparent:true,opacity:.32,shininess:67,depthWrite:false,specular:0x648aae})
 function quad(a,b,d,e,tint,mode=0,tex=null,power=1){
   const n=pos.length/3
   c.set(tint).multiplyScalar(power)
   a0.fromArray(a)
   v.fromArray(b).sub(a0).cross(w.fromArray(e).sub(a0)).normalize()
   for(const p of [a,b,d,e]){
     pos.push(...p);normals.push(v.x,v.y,v.z);kind.push(mode)
     rgb.push(c.r,c.g,c.b)
   }
   uv.push(...(tex||[0,0,1,0,1,1,0,1]))
   idx.push(n,n+1,n+2,n,n+2,n+3)
 }
 function arc(cx,z,r0,r1,y0,y1,start,end,color,mode=0,power=1,num=0){
   const n=num||Math.max(1,Math.ceil(128*(end-start)/tau))
   const at=(i,r,h)=>{const a=start+(end-start)*i/n;return [cx+r*Math.sin(a),h,z+r*Math.cos(a)]}
   for(let j=0;j<n;j++)quad(at(j,r0,y0),at(j+1,r0,y0),at(j+1,r1,y1),at(j,r1,y1),color,mode,null,power)
 }
 // Rounded corner profile with fixed divisions so two bands share seams.
 function cladding({x,z,width,depth,radius,base,top,wave,folds=1,kind:style=1,tint}){
   const outline=[]
   const at=(u,v,dx,dz)=>{outline.push([u,v,dx,dz])}
   for(let s=0;s<4;s++){
     const a=s*Math.PI/2,dx=Math.sin(a),dz=Math.cos(a)
     const side=(s%2?depth:width)/2-radius
     const back=(s%2?width:depth)/2-radius
     const n=Math.ceil(side/2)
     const cornerX=dx*back+dz*side,cornerZ=dz*back-dx*side
     for(let i=0;i<n;i++){
       const q=side*(2*i/n-1)
       at(dx*back+dz*q,dz*back-dx*q,dx,dz)
     }
     for(let j=0;j<9;j++){
       const b=a+Math.PI*j/18
       at(cornerX,cornerZ,Math.sin(b),Math.cos(b))
     }
   }
   const get=(p,d)=>{
     const [u,v,n,m]=p
     const f=base(u,v)
     const extra=wave(d,u,v)
     return V(x+u+n*(radius+extra),f+(top-f)*d,z+v+m*(radius+extra))
   }
   let u=0
   for(let i=0;i<outline.length;i++){
     const p=outline[i],q=outline[(i+1)%outline.length],v=u+distance(get(p,1),get(q,1))
     // A single enclosing box would obstruct the cropped corners and
     // the high end of each foyer. Fit strips to the actual soffit.
     const lo=get(p,0),hi=get(q,0),y0=(lo[1]+hi[1])*.5
     const a=get(p,1),b=get(q,1)
     const inner=at=>[x+(at[0]-x)*.78,z+(at[2]-z)*.78]
     const xs=[lo[0],hi[0],a[0],b[0],inner(lo)[0],inner(hi)[0]]
     const zs=[lo[2],hi[2],a[2],b[2],inner(lo)[1],inner(hi)[1]]
     const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs)
     k.body((x0+x1)*.5,(y0+top)*.5,(z0+z1)*.5,x1-x0,top-y0,z1-z0)
     for(let j=0;j<folds;j++){
       const a=get(p,j/folds),b=get(q,j/folds),d=get(q,(j+1)/folds),e=get(p,(j+1)/folds)
       quad(a,b,d,e,tint,style,[u,a[1],v,b[1],v,d[1],u,e[1]])
     }
     // The perforated wall folds under the slab. Close the underside
     // and roof around the recessed glazing, including at each corner.
     for(const t of [0,1]){
       const a=get(p,t),b=get(q,t)
       const inward=([u,h,v])=>[x+(u-x)*.73,h,z+(v-z)*.73]
       quad(a,b,inward(b),inward(a),t?0xd0cebc:0x665348,5)
       if(!t){
         const edge=([u,h,v])=>[u,h+.09,v]
         quad(a,b,edge(b),edge(a),0xffc98f,0,null,1.26)
       }
     }
     u=v
   }
 }
 // One font atlas is shared by the tram stop, building names and signs.
 // World size and type size are independent, so the lettering keeps a
 // natural aspect ratio on different wall and wayfinding panels.
 const canvas=document.createElement('canvas')
 canvas.width=2048;canvas.height=1024
 const ctx=canvas.getContext('2d'),cache=new Map()
 const textP=[],textT=[],textC=[],textI=[]
 function label(title,x,y,z,W,H,angle=0,tint=0xfff5dc,sub='',gain=1.05){
   const id=title+'•'+sub
   if(!cache.has(id)){
     const i=cache.size
     if(i>=44)throw Error('Campus type atlas full')
     const u=i%4*512,v=Math.floor(i/4)*92.6
     ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle='#ffffff'
     const letters=(str,b,px,sy)=>{
       const name=str.replace(/\s/g,'')
       const roman=/^[\x20-\x7e]+$/.test(str)
       const size=Math.min(px,493/Math.max(1,name.length*(roman?.61:1.02)))
       ctx.font=b+' '+size+'px "PingFang SC", "Microsoft YaHei", Arial, sans-serif'
       if(roman)ctx.fillText(str,u+256,sy,485)
       else{
         const cell=Math.min(size*1.3,490/name.length)
         Array.from(name).forEach((t,j)=>ctx.fillText(t,u+256+(j+.5-name.length/2)*cell,sy))
       }
     }
     letters(title,600,sub?56:75,v+(sub?32:46))
     if(sub)letters(sub,500,21,v+76)
     cache.set(id,[u,v])
   }
   const [u,v]=cache.get(id),n=textP.length/3
   c.set(tint).multiplyScalar(gain)
   for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     textP.push(x+W*.5*a*Math.cos(angle),y+b*H*.5,z-W*.5*a*Math.sin(angle))
     textC.push(c.r,c.g,c.b);textT.push((u+256+251*a)/2048,1-(v+46-45*b)/1024)
   }
   textI.push(n,n+1,n+2,n,n+2,n+3)
 }
 function finish(){
   function batch(p,t,colors,indices,mat){
     const geo=new T.BufferGeometry()
     geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
     geo.setAttribute('uv',new T.Float32BufferAttribute(t,2))
     geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
     geo.setIndex(indices);geo.computeBoundingSphere()
     k.group.add(new T.Mesh(geo,mat))
     return geo
   }
   const u={...k.rig.u,t:{value:0}}
   const mat=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,uniforms:u,vertexShader,fragmentShader})
   const geo=batch(pos,uv,rgb,idx,mat)
   geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
   geo.setAttribute('panel',new T.Float32BufferAttribute(kind,1))
   k.dynamic.push(t=>{u.t.value=t})
   const map=new T.CanvasTexture(canvas)
   map.anisotropy=4;map.colorSpace=T.SRGBColorSpace
   const type=new T.MeshBasicMaterial({map,vertexColors:true,alphaTest:.2})
   batch(textP,textT,textC,textI,type)
 }
 return {arc,quad,cladding,label,finish}
}
