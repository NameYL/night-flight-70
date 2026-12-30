import * as T from 'three'

// Rotor wash on Jinjiang. All distances in metres, all emission tied to
// flight time so an orbiting photo camera never advances the simulation.
const tick=1/40, life=1.5, capacity=Math.ceil(life/tick)+1
const layer=29
const {smoothstep,lerp,clamp}=T.MathUtils
const filmVS=`
attribute vec4 profile;
attribute vec2 phase;
varying vec4 wave;
varying vec2 pulse,world;
#ifdef MIRROR
uniform mat4 coord;
varying vec4 ref;
#endif
void main(){
  world=position.xz;wave=profile;pulse=phase;
  #ifdef MIRROR
  ref=coord*vec4(position,1.);
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}`
const filmFS=`
varying vec4 wave;
varying vec2 pulse,world;
uniform float clock;
uniform vec3 tint;
#ifdef MIRROR
uniform sampler2D surface;
varying vec4 ref;
#endif
float hash(vec2 p){
  vec3 q=fract(p.xyx*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise2d(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
  float r=length(wave.xy),age=pulse.x,kind=pulse.y;
  float d=r-wave.z;
  float pixel=max(length(dFdx(world)),length(dFdy(world)));
  float ring=step(.5,kind),bow=step(1.5,kind);
  if(d>.44+.24*age||abs(world.x)>51.6||wave.w<.002||((ring-bow)>.5&&d<-.5))discard;
  // Rotated noise octaves ride the surface current. The profile is sharper
  // for free ripples than in the turbulent wake directly below the rotors.
  vec2 uv=world-vec2(.016,.31)*clock;
  float swash=noise2d(uv*2.22+clock*.22)-.5;
  vec2 q=mat2(.6,.8,-.8,.6)*uv;
  float fold=noise2d(q*8.1+swash*2.5-clock*.69)-.5;
  float fine=1.-smoothstep(.008,.072,pixel);
  float grain=(noise2d(uv*35.+fold*2.43+swash*5.+clock*1.05)-.5)*fine;
  float mixAmp=(swash*.13+fold*.075+grain*.021);
  d=(d+mixAmp*(1.6-.89*ring))/(1.+.36*age);
  float crest=1.-smoothstep(.0,.084-.032*ring+min(.04,pixel),abs(d));
  float trough=1.-smoothstep(.021,.13,abs(d+.088));
  float echo=1.-smoothstep(.0,.067,abs(d+.236));
  float wash=(1.-ring+bow)*(1.-smoothstep(-.27,.41,d));
  float swirl=bow*(.5+.5*cos(r*35.-clock*14.+swash*6.+fold));
  float fleck=smoothstep(-.23,.42,.56*swash+.97*fold+1.12*grain);
  float foam=(crest+.38*echo+.51*swirl*wash)*(.28+.87*fleck);
  foam+=wash*(.028+.32*fleck)*(1.-.39*age);
  float spark=smoothstep(.77,.98,fleck)*(.48*wash+.72*crest)*fine;
  float mask=wave.w*(1.-smoothstep(51.,51.55,abs(world.x)));
  float alpha=clamp(mask*(.43*trough+.55*foam),0.,.86);
  vec3 light=tint;
  #ifdef MIRROR
  vec2 offset=vec2(fold,swash+grain)*vec2(.075,.18);
  light+=min(vec3(1.35),texture2D(surface,ref.xy/ref.w*.5+.5+offset).rgb)*.83;
  #endif
  vec3 glow=(foam*.39+spark*.30)*light+trough*vec3(.001,.005,.008);
  gl_FragColor=vec4(glow*mask,alpha);
}`
const dropsVS=`
attribute vec3 bead;
varying vec2 size;
void main(){
  vec4 view=viewMatrix*vec4(position,1.);
  float diameter=bead.x*projectionMatrix[1].y*445./max(.01,-view.z);
  size=vec2(bead.y*min(diameter,1.)*smoothstep(.46,.95,-view.z),bead.z);
  gl_Position=projectionMatrix*view;
  gl_PointSize=clamp(diameter,1.,154.);
}`
const dropsFS=`
varying vec2 size;
uniform vec3 tint;
void main(){
  vec2 d=gl_PointCoord*2.-1.;
  float a=max(0.,1.-dot(d,d));
  float fog=a*a;
  gl_FragColor=vec4(mix(tint*2.56,tint*.83,size.y),size.x*fog);
}`

export function createSpray(scene,water){
  const mirror=water?.material?.uniforms
  const uniforms={clock:{value:0},tint:{value:new T.Vector3()}}
  if(mirror){uniforms.coord=mirror.coord;uniforms.surface=mirror.surface}
  const geometry=new T.BufferGeometry(),mist=new T.BufferGeometry()
  function attr(geo,id,count,size){
    const buffer=new T.BufferAttribute(new Float32Array(count*size),size).setUsage(T.DynamicDrawUsage)
    geo.setAttribute(id,buffer)
    return buffer
  }
  const total=(capacity+1)*2+10*4
  const pos=attr(geometry,'position',total,3),profile=attr(geometry,'profile',total,4)
  const phase=attr(geometry,'phase',total,2)
  const indices=new T.BufferAttribute(new Uint16Array((capacity+10)*6),1).setUsage(T.DynamicDrawUsage)
  geometry.setIndex(indices)
  const points=attr(mist,'position',200,3),beads=attr(mist,'bead',200,3)
  const film=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms,defines:mirror?{MIRROR:1}:{},vertexShader:filmVS,fragmentShader:filmFS,
    transparent:true,depthWrite:false,premultipliedAlpha:true,side:T.DoubleSide,forceSinglePass:true
  }))
  const spray=new T.Points(mist,new T.ShaderMaterial({
    uniforms,vertexShader:dropsVS,fragmentShader:dropsFS,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }))
  film.name='锦江 · 旋翼下洗';spray.name='锦江 · 浪尖水雾'
  film.renderOrder=-2;spray.renderOrder=-1
  // Only the main camera draws this layer. The planar reflection must
  // never read its own render target, even when droplets are off screen.
  for(const mesh of [film,spray]){
    mesh.layers.set(layer);mesh.frustumCulled=false;mesh.visible=false
    scene.add(mesh)
  }
  const history=Array.from({length:capacity},()=>({}))
  const now={},last=new T.Vector3(),velocity=new T.Vector3()
  let head=0,count=0,prev=-1,next=0,power=0,lastBoost=0,lastLive=-Infinity
  let vertices=0,index=0,particles=0
  function reset(){
    prev=-1;head=count=0;lastLive=-Infinity
    film.visible=spray.visible=false
  }
  function imprint(s,time,x,y,z,vx,vz,throttle,boost,wet){
    const speed=Math.hypot(vx,vz),gust=.55+wet*3.15
    s.time=time;s.x=x;s.z=z;s.speed=speed
    s.width=.39+.11*y+.031*Math.sin(11.1*time)+.012*Math.cos(7.6*time)
    s.nx=speed>.01?-vz/speed:1;s.nz=speed>.01?vx/speed:0
    s.run=smoothstep(speed,2,11)
    s.strength=(1-smoothstep(y,.38,5.65))*(1-smoothstep(Math.abs(x),50.4,51.65))*
      (.35+.41*throttle+.28*Math.min(1,speed/38)+boost*.19)
    s.windX=gust*(Math.sin(.93*time+z*.01)+Math.sin(2.7*time)*.23)
    s.windZ=gust*Math.cos(1.24*time+x*.01)
    if(s.strength>.003)lastLive=time
  }
  function vertex(x,z,u,v,r,alpha,age,kind){
    pos.setXYZ(vertices,x,.015,z)
    profile.setXYZW(vertices,u,v,r,alpha)
    phase.setXY(vertices++,age,kind)
  }
  function quad(){
    const n=vertices-4
    indices.setXYZ(index,n,n+1,n+2)
    indices.setXYZ(index+3,n+2,n+1,n+3)
    index+=6
  }
  function circle(s,age,kind,alpha){
    const x=s.x+s.windX*age*.11,z=s.z+(.31+s.windZ*.11)*age
    const r=s.width+age*(2.1-.35*age),extent=r+.53+age*.27
    vertex(x-extent,z-extent,-extent,-extent,r,alpha,age,kind)
    vertex(x+extent,z-extent, extent,-extent,r,alpha,age,kind)
    vertex(x-extent,z+extent,-extent, extent,r,alpha,age,kind)
    vertex(x+extent,z+extent, extent, extent,r,alpha,age,kind)
    quad()
  }
  function scatter(s,elapsed,low){
    // Ballistic beads and a few broad, drifting puffs, stable under orbit.
    const n=low?4:8
    for(let i=0;i<n;i++){
      const seed=s.seed*8+i
      const a=(seed*1.754877666)%1,b=(seed*1.569840296)%1,c=(seed*1.324717957)%1
      const mist=i%4===0,span=mist?.57:.18+.32*b
      const lag=tick*(i+a)/n,age=elapsed-lag
      if(age<0||age>span)continue
      const f=age/span,k=(i+(i>>2))%2?-1:1
      const angle=6.283*(a+1.53*c)
      const dx=lerp(Math.cos(angle),k*s.nx,s.run),dz=lerp(Math.sin(angle),k*s.nz,s.run)
      const push=(.18+.55*c)+(1.15+.081*s.speed)*age*(.38+a)
      const drift=(.06+.3*c)*age
      const x=s.x+lag*s.speed*s.nz+dx*push+(s.windX*.45+1.6*(b-.5))*drift
      if(Math.abs(x)>51.45)continue
      const z=s.z-lag*s.speed*s.nx+dz*push+(s.windZ*.45+1.6*(c-.5))*drift
      const y=.026+(mist?.04+.39*f:4.9*age*(span-age))*(.73+.92*s.strength)
      points.setXYZ(particles,x,y,z)
      const alpha=(mist?.14:1.24)*s.strength*(1-f)*(.49+.64*a)*smoothstep(age,0,.017)
      beads.setXYZ(particles++,mist?.48+.93*f:.014+.021*a,alpha,+mist)
    }
  }
  function update(t,dt,camera,state,enabled,quality,weather,sky){
    if(!enabled||!state?.p){
      film.visible=spray.visible=false
      if(dt>0)reset()
      return
    }
    const {p,v,boost=false,throttle=.28}=state
    const wet=sky?.rain??+(weather==='rain')
    const day=sky?sky.dusk+.42*sky.mist:weather==='dusk'?1:weather==='mist'?.42:0
    const gap=t-prev
    if(prev>=0&&(gap<0||gap>.2||last.distanceTo(p)>1.25+(Math.max(state.speed??v.length(),velocity.length())+.5)*(gap+.012)))reset()
    if(Math.abs(p.x)>51.75||p.y>5.7){
      if(t-lastLive>life){reset();return}
    }
    camera.layers.enable(layer)
    uniforms.tint.value.set(.16+day*.38,.33+day*.08,.49-day*.21)
    if(dt===0&&prev===t&&last.equals(p)){
      film.visible=index>0;spray.visible=particles>0
      return
    }
    if(prev<0)next=Math.ceil(t/tick-1e-7)
    while(next*tick<=t+1e-7){
      const at=next*tick,f=prev<0||gap===0?1:clamp((at-prev)/gap,0,1)
      const s=history[head]
      imprint(s,at,lerp(last.x,p.x,f),lerp(last.y,p.y,f),lerp(last.z,p.z,f),
        lerp(velocity.x,v.x,f),lerp(velocity.z,v.z,f),lerp(power,throttle,f),lerp(lastBoost,+boost,f),wet)
      s.seed=next++
      head=(head+1)%capacity;count=Math.min(count+1,capacity)
    }
    prev=t;last.copy(p);velocity.copy(v);power=throttle;lastBoost=+boost
    imprint(now,t,p.x,p.y,p.z,v.x,v.z,power,lastBoost,wet)
    uniforms.clock.value=t
    vertices=index=particles=0
    let coupled=false
    const low=quality==='low',stride=low?16:12
    for(let i=-1;i<count;i++){
      const s=i<0?now:history[(head-1-i+capacity)%capacity]
      const age=Math.max(0,t-s.time)
      if(age>life)break
      const fade=s.strength*(1-smoothstep(age,.09,life))
      if(s.run>.001&&fade>.001){
        const x=s.x+s.windX*age*.11,z=s.z+(.31+s.windZ*.11)*age
        const r=s.width+age*(1.35+.173*s.speed)*(1-.24*age)
        const w=r+.55+.29*age
        vertex(x-w*s.nx,z-w*s.nz,-w,0,r,fade*s.run,age,0)
        vertex(x+w*s.nx,z+w*s.nz, w,0,r,fade*s.run,age,0)
        if(coupled)quad()
        coupled=true
      }else coupled=false
      if(i>=0&&age<.6&&fade>.05)scatter(s,age,low)
    }
    for(let i=0;i<count;i++){
      const s=history[(head-i-1+capacity)%capacity]
      if(s.seed%stride||s.run>.995)continue
      const age=t-s.time
      const fade=s.strength*(1-s.run)*(1-smoothstep(age,0,life))*smoothstep(age,0,.15)
      if(fade>.002)circle(s,age,1,fade*.86)
    }
    if(now.strength>.002)circle(now,0,2,now.strength*(1-.47*now.run))
    film.visible=index>0;spray.visible=particles>0
    geometry.setDrawRange(0,index);mist.setDrawRange(0,particles)
    pos.needsUpdate=profile.needsUpdate=phase.needsUpdate=indices.needsUpdate=true
    points.needsUpdate=beads.needsUpdate=true
  }
  return {update,reset}
}
