import * as T from 'three'
import {allGates,gates} from './flight.js'
const tau=Math.PI*2
function addRing(group){
 const geometry=new T.TorusGeometry(1,.028,9,104,Math.PI*2)
 const band=new T.Mesh(geometry,new T.ShaderMaterial({
 uniforms:{hue:{value:new T.Color()},time:{value:0}},
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;uniform vec3 hue;uniform float time;
 void main(){
  float l=fract(v.x*28.);
  vec3 col=(l<.86?mix(hue*.55,hue*2.8,smoothstep(.13,.2,v.y)*smoothstep(.13,.2,1.-v.y)):vec3(.021,.027,.036));
  col+=step(.36,v.y)*step(v.y,.4)*step(.09,l)*hue;
  gl_FragColor=vec4(col,1.);
 }`
 }))
 const flares=new T.Mesh(new T.RingGeometry(.71,1.23,128),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
  uniforms:band.material.uniforms,
  vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;uniform vec3 hue;uniform float time;
   void main(){
    float d=length(p);float a=atan(p.y,p.x)/6.2831853;
    float n=abs(fract(a*4.+.5)-.5);
    float rim=(step(.928,d)-step(.937,d))*step(.16,fract(a*16.-time*.4));
    float mark=(1.-step(.018,abs(d-(.79+n*1.16))))*step(n,.084);
    float pulse=1.-smoothstep(.0,.12,abs(fract(a*4.+time*.7)-.5));
    float halo=pow(1.-clamp(abs(d-1.)*3.8,0.,1.),4.)*(.25+pulse*.42);
    gl_FragColor=vec4(hue*(mark*1.9+rim*1.5+halo),1.);
   }`
 }))
 group.add(band,flares)
 return band.material.uniforms
}
export class Effects{
 constructor(scene){
  this.gates=allGates.map(g=>{
    const node=new T.Group();scene.add(node);node.position.copy(g.p)
    node.quaternion.setFromUnitVectors(new T.Vector3(0,0,-1),g.n);node.scale.setScalar(g.r)
    return {g,node,u:addRing(node)}
  })
  const streaks=new Float32Array(2100*3*2)
  for(let i=0;i<streaks.length;i+=6){
    for(let j=0;j<3;j++)streaks[i+j]=streaks[i+j+3]=Math.random()*55-27.5
  }
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.BufferAttribute(streaks,3))
  this.rain=new T.LineSegments(mesh,new T.ShaderMaterial({
    depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    uniforms:{t:{value:0},vel:{value:new T.Vector3()},wet:{value:0}},
    vertexShader:`uniform float t,wet;uniform vec3 vel;varying float opacity;
    void main(){
     vec3 p=position+vec3(.85,-24.,1.)*t*wet;
     p=mod(p-cameraPosition+27.5,55.)-27.5;
     float f=mod(float(gl_VertexID),2.);
     p+=f*(vec3(-.06,.76,.04)*wet+vel*.025);
     opacity=(1.-smoothstep(6.,27.,length(p)))*mix(.06,.29,f);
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
 update(t,dt,cam,flight,show,weather){
  const r=weather==='rain',n=flight.index
  for(const {g,node,u} of this.gates){
    const ahead=(g.i-n+gates.length)%gates.length
    node.visible=show&&ahead<4&&cam.position.distanceToSquared(g.p)<115000
    if(g.i===31&&n===31&&flight.checkpoint?.i===30&&g.hidden!==flight.checkpoint.hidden)node.visible=false
    if(!node.visible)continue
    u.hue.value.set(g.hidden?0xf238ff:ahead?0x20d8ff:0xffb50b).multiplyScalar(g.hidden&&ahead?.53:ahead?.7:1.35)
    u.time.value=t
  }
  const u=this.rain.material.uniforms
  u.t.value=t;u.vel.value.copy(flight.v);u.wet.value=+r
  this.rain.visible=r||(show&&flight.speed>32)
  this.rain.geometry.setDrawRange(0,r?4200:flight.boost?840:270)
  this.sparks.visible=(this.sparks.material.uniforms.age.value+=dt)<.87&&show
 }
}
