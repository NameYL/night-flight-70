import * as T from 'three'
import {courses} from './courses.js'
const tau=Math.PI*2,forward=new T.Vector3(0,0,-1)
const ring=new T.TorusGeometry(1,.031,10,104)
const halo=new T.RingGeometry(.68,1.27,104)
function addRing(group){
 const geometry=ring
 const band=new T.Mesh(geometry,new T.ShaderMaterial({
 uniforms:{hue:{value:new T.Color()},time:{value:0},focusGate:{value:0}},
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;uniform vec3 hue;uniform float time,focusGate;
 void main(){
  float s=v.x*24.;
  float f=fract(s),fw=min(.13,fwidth(s)*.52);
  float panel=smoothstep(.052-fw,.052+fw,f)*(1.-smoothstep(.948-fw,.948+fw,f));
  float side=abs(sin(v.y*6.2832));
  float pulse=pow(max(0.,cos(6.2832*(v.x*4.-time*.62))),8.);
  float strip=.28+1.14*smoothstep(.28,.6,side)+1.38*smoothstep(.88,.99,side);
  vec3 col=mix(vec3(.025,.039,.067),hue*strip,panel);
  col+=focusGate*hue*(.42+1.42*pulse)*panel;
  col+=vec3(.18,.13,.08)*pow(side,14.)*panel;
  gl_FragColor=vec4(col,1.);
 }`
 }))
 const flares=new T.Mesh(halo,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
  uniforms:band.material.uniforms,
  vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;uniform vec3 hue;uniform float time,focusGate;
   void main(){
    float d=length(p);float a=atan(p.y,p.x)/6.2831853;
    float n=abs(fract(a*4.+.5)-.5);
    float aa=max(.001,min(.021,fwidth(d)));
    float rim=(1.-smoothstep(.004,.006+aa,abs(d-.927)))*step(.21,fract(a*16.-time*.23));
    float mark=(1.-smoothstep(.014,.016+aa,abs(d-(.785+n*1.22))))*step(n,.092);
    float pulse=pow(max(0.,cos(6.2832*(a*4.-time*.62))),8.);
    float halo=pow(1.-clamp(abs(d-1.)*3.8,0.,1.),4.)*(.31+pulse*.34);
    float tick=(1.-smoothstep(.007,.007+aa,abs(d-1.088)))*step(.09,n)*step(n,.32);
    gl_FragColor=vec4(hue*(focusGate*(mark*1.88+rim+tick*.5)+halo),1.);
   }`
 }))
 group.add(band,flares)
 return band.material.uniforms
}
export class Effects{
 constructor(scene){
  // Five upcoming checks, at most two apertures per check. Switching the
  // course only writes transforms and uniforms, no GPU objects are rebuilt.
  this.gates=Array.from({length:10},()=>{
    const node=new T.Group();scene.add(node);node.visible=false
    return {node,u:addRing(node)}
  })
  const guideGeometry=new T.BufferGeometry()
  guideGeometry.setAttribute('position',new T.BufferAttribute(new Float32Array(36*3),3))
  this.path=new T.Points(guideGeometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{t:{value:0},hue:{value:new T.Color()}},
    vertexShader:`uniform float t;uniform vec3 hue;varying vec3 col;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      float i=float(gl_VertexID);
      float pulse=pow(.5+.5*cos(i*.67-t*6.1),6.);
      float dist=length(p.xyz);
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp((138.+pulse*60.)/dist,2.,8.);
      col=mix(hue,vec3(.16,.69,1.),step(11.5,i))*(.62+pulse*1.28)*smoothstep(4.,13.,dist)*(1.-smoothstep(80.,180.,dist));
    }`,
    fragmentShader:`varying vec3 col;
      void main(){gl_FragColor=vec4(col,1.-smoothstep(.1,.5,length(gl_PointCoord-.5)));}`
  }))
  this.path.frustumCulled=false;scene.add(this.path);this.path.visible=false
  const streaks=new Float32Array(2100*3*2)
  for(let i=0;i<streaks.length;i+=6){
    for(let j=0;j<3;j++)streaks[i+j]=streaks[i+j+3]=Math.random()*55-27.5
  }
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.BufferAttribute(streaks,3))
  this.rain=new T.LineSegments(mesh,new T.ShaderMaterial({
    depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    uniforms:{t:{value:0},vel:{value:new T.Vector3()},wet:{value:0},canopy:{value:null},parcel:{value:new T.Vector4()}},
    vertexShader:`uniform float t,wet;uniform vec3 vel;uniform vec4 parcel;uniform sampler2D canopy;varying float opacity;
    void main(){
     vec3 p=position+vec3(.85,-24.,1.)*t*wet;
     p=mod(p-cameraPosition+27.5,55.)-27.5;
     float f=mod(float(gl_VertexID),2.);
     p+=f*(vec3(-.06,.76,.04)*wet+vel*.025);
     opacity=(1.-smoothstep(6.,27.,length(p)))*mix(.06,.29,f);
     if(parcel.z>0.&&wet>.0){
       vec3 point=p+cameraPosition;
       float roof=texture2D(canopy,(point.xz+parcel.xy)*parcel.zw).r*127.5;
       opacity*=smoothstep(roof,roof+.41,point.y);
     }
     gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p,1.);
    }`,
    fragmentShader:`varying float opacity; void main(){gl_FragColor=vec4(.49,.71,1.,opacity);}`
  }))
  this.rain.frustumCulled=false;scene.add(this.rain)
  const geom=new T.BufferGeometry()
  const vecs=new Float32Array(192*3)
  for(let i=0;i<192;i++){
    const a=Math.random()*tau,s=Math.random()*14+4
    vecs.set([Math.cos(a)*s,Math.sin(a)*s,Math.random()*14-7],i*3)
  }
  geom.setAttribute('position',new T.BufferAttribute(vecs,3))
  this.sparks=new T.Points(geom,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{age:{value:5},color:{value:new T.Color(0xff9a23)}},
    vertexShader:`uniform float age; varying float alpha;
    void main(){
     vec3 p=position*age; p.y-=age*age*7.;
     vec4 q=modelViewMatrix*vec4(p,1.);
     alpha=1.-smoothstep(.13,.86,age);
     gl_Position=projectionMatrix*q;gl_PointSize=clamp(23./(-q.z),1.,7.)*alpha;
    }`,
    fragmentShader:`varying float alpha;uniform vec3 color;
    void main(){gl_FragColor=vec4(color*3.,alpha*(1.-smoothstep(.09,.5,length(gl_PointCoord-.5))));}`
  }))
  this.sparks.frustumCulled=false;scene.add(this.sparks)
 }
 burst(p,type){
   this.sparks.position.copy(p);this.sparks.material.uniforms.age.value=0
   this.sparks.material.uniforms.color.value.set(type==='crash'?0xff4713:type==='secret'?0xec49ff:0xffcb20)
 }
 reset(){this.sparks.material.uniforms.age.value=2;this.lastGuide=null}
 update(t,dt,cam,flight,show,weather,routeLine=true,sky){
  const r=sky?.rain??+(weather==='rain'),n=flight.index,course=flight.course||courses[0]
  const {gates,choices,locked}=course,prev=flight.checkpoint
  let count=0
  if(show)for(let ahead=0;ahead<5;ahead++){
    const j=(ahead+n)%gates.length
    for(const g of choices[j]){
      if(cam.position.distanceToSquared(g.p)>125000)continue
      if(prev&&prev.i===n-1&&locked.has(n)&&locked.has(j)&&g.hidden!==prev.hidden&&j-n<3)continue
      const {node,u}=this.gates[count++]
      node.visible=true
      node.position.copy(g.p);node.scale.setScalar(g.r);node.quaternion.setFromUnitVectors(forward,g.n)
      u.hue.value.set(g.hidden?0xee36ff:ahead?0x20d8ff:0xffb50b).multiplyScalar(ahead?(.72-ahead*.096):1.29)
      u.focusGate.value=+(ahead===0)
      u.time.value=t
    }
  }
  while(count<this.gates.length)this.gates[count++].node.visible=false
  const path=this.path
  path.visible=!!(routeLine&&show&&flight.guidance)
  if(path.visible){
    const target=flight.guidance
    path.material.uniforms.t.value=t
    if(target!==this.lastGuide||prev!==this.lastPassed){
      this.lastGuide=target;this.lastPassed=prev
      const attr=path.geometry.attributes.position
      let a=(prev?.i===n-1?prev.p:n?gates[n-1].p:course.start)
      for(let i=0;i<3;i++){
        const j=(n+i)%gates.length,b=(i===0?target:target.hidden&&choices[j][1]||gates[j]).p
        for(let k=0;k<12;k++){
          const u=(k+.48)/12
          attr.setXYZ(i*12+k,a.x+u*(b.x-a.x),a.y+u*(b.y-a.y)-1.25,a.z+u*(b.z-a.z))
        }
        a=b
      }
      attr.needsUpdate=true
      path.material.uniforms.hue.value.set(target.hidden?0xf068ff:0xffc54b)
    }
  }
  const u=this.rain.material.uniforms
  u.t.value=t;u.vel.value.copy(flight.v);u.wet.value=r>0?1:0
  this.rain.visible=(r>0&&(!!u.canopy.value||!(flight.tunnel>.58)))||(show&&flight.speed>32&&!r)
  this.rain.geometry.setDrawRange(0,r?Math.round(2100*r)*2:flight.boost?840:270)
  this.sparks.visible=(this.sparks.material.uniforms.age.value+=dt)<.87&&show
 }
}
