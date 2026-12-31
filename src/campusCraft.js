import * as T from 'three'

// Construction helpers for shaped panels and continuous decks. The profiles
// carry real openings, so the reveals, silhouette and cast shadows coincide.
export function panel(k,id,vertices,holes=[]){
 const shape=new T.Shape()
 function path(s,p){
   s.moveTo(p[0][0],p[0][1])
   for(let i=1;i<p.length;i++)s.lineTo(p[i][0],p[i][1])
   s.closePath()
   return s
 }
 path(shape,vertices)
 for(const h of holes)shape.holes.push(path(new T.Path(),h))
 const g=new T.ExtrudeGeometry(shape,{steps:1,depth:1,bevelEnabled:false})
 g.translate(0,0,-.5)
 k.geos[id]=g
 return id
}
export function plate(k,id,vertices,holes=[]){
 const flip=points=>points.map(([x,z])=>[x,-z])
 panel(k,id,flip(vertices),holes.map(flip))
 k.geos[id].rotateX(-Math.PI/2)
 return id
}

// Rasterise an extruded plan into short strips, giving the collision
// grid the same setbacks and concave edges as the visible floor. No
// triangle tests or per-frame polygon allocations enter the flight loop.
export function slabBody(k,outline,y,height,kind='building',step=.83){
 const z=outline.map(p=>p[1]),z0=Math.min(...z),z1=Math.max(...z)
 const n=Math.max(1,Math.ceil((z1-z0)/step)),span=(z1-z0)/n
 let active=[]
 for(let row=0;row<n;row++){
   const Z=z0+span*(row+.5),xs=[]
   for(let j=0;j<outline.length;j++){
     const [a,b]=outline[j],[c,d]=outline[(j+1)%outline.length]
     if((b>Z)!==(d>Z))xs.push(a+(c-a)*(Z-b)/(d-b))
   }
   xs.sort((a,b)=>a-b)
   const bands=[]
   for(let i=0;i+1<xs.length;i+=2){
     const left=xs[i],right=xs[i+1]
     if(right-left<.015)continue
     const last=active.find(a=>Math.abs(left-a[0])<.074&&Math.abs(right-a[1])<.074)
     if(last){last[3]=row+1;bands.push(last)}
     else bands.push([left,right,row,row+1])
   }
   for(const a of active)if(a[3]===row)emit(a)
   active=bands
 }
 for(const a of active)emit(a)
 function emit([left,right,from,to]){
   k.body((left+right)*.5,y,z0+span*(from+to)*.5,right-left,height,span*(to-from)+.014,kind)
 }
}

export function curve(cx,cy,rx,ry,from,to,n=14){
 return Array.from({length:n+1},(_,i)=>{
    const a=from+(to-from)*i/n
    return [cx+rx*Math.cos(a),cy+ry*Math.sin(a)]
 })
}
export function roundRect(cx,cy,w,h,r,n=6){
 const q=Math.PI/2,dx=.5*w-r,dy=.5*h-r
 return [[dx,dy],[-dx,dy],[-dx,-dy],[dx,-dy]].flatMap(([x,y],i)=>curve(cx+x,cy+y,r,r,i*q,(i+1)*q,n))
}
export function section(k,name,outline,mat,x,y,z,sx,sy,sz,c,a=0,intensity=1){
 if(!k.geos[name])panel(k,name,outline)
 k.stamp(name,mat,x,y,z,sx,sy,sz,c,a,intensity)
}
// A transparent sheet only for buildings containing modelled furniture.
// A view-dependent reflection leaves the interior visible on the approach.
export function windows(k){
 if(k.materials.clearWall)return 'clearWall'
 const uniforms=k.rig.u
 k.materials.clearWall=new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
  vertexShader:`
  varying vec3 p,N,hue;
  varying vec2 f;
  void main(){
    mat4 basis=modelMatrix*instanceMatrix;
    p=(basis*vec4(position,1.)).xyz;N=normalize(mat3(basis)*normal);
    hue=instanceColor;f=uv;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
  fragmentShader:`
  uniform float dusk,dawn,wet,air;
  uniform vec3 mist;
  varying vec3 p,N,hue;
  varying vec2 f;
  void main(){
    vec3 v=cameraPosition-p;float d=length(v);v/=max(d,.001);
    float grazing=pow(1.-abs(dot(v,N)),2.);
    vec3 R=reflect(-v,N);
    vec3 sky=mix(vec3(.17,.238,.377),vec3(1.35,.67,.41),dusk)*exp(-abs(R.y)*5.);
    float eave=.32+.68*smoothstep(.0,.17,1.-f.y);
    vec3 result=(sky+vec3(.045,.114,.182)+dawn*.23)*hue*eave;
    float glint=pow(max(0.,dot(R,normalize(vec3(-.267,.136,-1.)))),17.);
    result+=vec3(.89,.4,.162)*glint*dusk;
    float mask=smoothstep(-.044,.062,R.y);
    result*=.42+.58*mask;
    gl_FragColor=vec4(mix(result,mist,1.-exp(-d*d*air*air)),.18+.42*grazing+.12*mask);
  }`})
 return 'clearWall'
}
// Relief text has its own cutout rather than a luminous rectangle.
export function lettering(k,text,x,y,z,w,h,opt={}){
 const {ink='#f7c983',depth='#322523',angle=0,font='"Kaiti SC","STKaiti","KaiTi","Songti SC",serif',power=1.01,tracking=.88}=opt
 const vertical=!!opt.vertical
 const c=document.createElement('canvas')
 c.width=vertical?196:Math.max(384,Math.min(1536,Math.ceil(w*127)))
 c.height=vertical?1024:Math.max(96,Math.ceil(h/w*c.width))
 const ctx=c.getContext('2d'),W=c.width,H=c.height,ch=Array.from(text),s=(vertical?H:W)*tracking/ch.length
 ctx.font='bold '+Math.floor(Math.min(s*1.06,(vertical?W:H)*.79))+'px '+font
 ctx.textAlign='center';ctx.textBaseline='middle'
 const gradient=ctx.createLinearGradient(0,0,0,H)
 gradient.addColorStop(0,opt.shine||ink);gradient.addColorStop(.41,ink)
 gradient.addColorStop(.71,opt.shade||ink);gradient.addColorStop(1,ink)
 for(let i=0;i<ch.length;i++){
   const u=vertical?W*.5:W*.5+(i-(ch.length-1)*.5)*s
   const v=vertical?H*.5+(i-(ch.length-1)*.5)*s:H*.534
   ctx.fillStyle=depth;ctx.fillText(ch[i],u+2,v+3)
   ctx.fillStyle=gradient;ctx.fillText(ch[i],u,v)
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 const m=new T.MeshBasicMaterial({map:t,color:new T.Color().setScalar(power),transparent:true,alphaTest:.06,depthWrite:false})
 const obj=new T.Mesh(new T.PlaneGeometry(w,h),m)
 obj.userData.campusSign=true
 obj.position.set(x,y,z);obj.rotation.y=angle;obj.renderOrder=3;k.group.add(obj)
 return obj
}
