import * as T from 'three'
const quadVS=`varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`
const noise=`
float hash(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float ns(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){
  float a=0.;float b=.53;
  for(int i=0;i<5;i++){a+=ns(p)*b;p=mat2(1.61,1.26,-1.26,1.61)*p+85.;b*=.493;}
  return a;
}`
const skyFS=`
varying vec3 dir;
uniform float t,day,rain;
uniform vec3 horizon,zenith;
${noise}
void main(){
 vec3 n=normalize(dir);
 vec2 d=n.xz/max(.04,.18+n.y);
 float h=max(0.,n.y);
 vec3 tone=mix(horizon,zenith,1.-exp(-h*5.6));
 vec3 moonDir=normalize(vec3(.5,.372,-1.));
 float md=distance(n,moonDir);
 vec2 st=d*135.;float id=hash(floor(st));
 float star=1.-smoothstep(.02,.19,length(fract(st)-.5));
 tone+=smoothstep(.975,1.,id)*star*smoothstep(.06,.32,h)*.58*(1.-day)*(1.-rain);
 float lunar=1.-smoothstep(.0217,.0225,md);
 tone+=vec3(.48,.65,1.)*(.19*exp(-md*7.)+.22*exp(-md*34.)+lunar*(1.7-.44*fbm(n.xy*265.)))*(1.-day)*(1.-rain*.91);
 float sun=distance(n,normalize(vec3(-.27,.086,-1.)));
 tone+=vec3(1.,.28,.063)*(1.52*exp(-sun*4.)+2.*(1.-smoothstep(.043,.044,sun)))*day;
 vec2 cp=n.xz/(h+.07)*vec2(.75,1.7);
 float m=fbm(cp*1.5+t*vec2(.008,.002));
 float cloud=smoothstep(.413-rain*.15,.69,m)*smoothstep(.0,.13,h);
 vec3 under=mix(vec3(.035,.057,.135),vec3(.26,.092,.17),day);
 vec3 high=mix(vec3(.29,.198,.28),vec3(.91,.44,.26),day);
 vec3 cloudCol=mix(high,under,smoothstep(.0,.44,h))*(1.1-.6*m)*(1.-rain*.6);
 tone=mix(tone,cloudCol,cloud*.80);
 float mountain=fbm(normalize(n.xz)*vec2(10.,16.))*.163+.013;
 if(n.y<mountain){
  float snow=smoothstep(.073,.145,mountain)*smoothstep(.45,.76,fbm(n.xz*120.+n.y*55.));
  tone=mix(horizon*.39,horizon,.27+snow*.74);
 }
 gl_FragColor=vec4(tone,1.);
}`
const waterFS=`
varying vec4 ref;
varying vec3 world;
uniform sampler2D surface;
uniform float t,rain;
uniform vec3 mist;
${noise}
void main(){
 vec2 p=world.xz;float d=distance(world,cameraPosition);
 vec2 uv=ref.xy/ref.w*.5+.5;
 float a=ns(p*vec2(.7,2.4)+vec2(.96,-.95)*t);
 float b=ns(p*vec2(2.,5.9)-vec2(t*.8,-t*1.8));
 float c=ns(p*vec2(.21,.52)-vec2(.3,.61)*t);
 vec2 ripple=vec2((a*.65+b*.35-.5)*.022,(a*.4+b*.45+c*.15-.5)*.125);
 ripple*=(1.+rain*.77)*clamp(1.15-d*.0013,.32,1.);
 vec3 l=texture2D(surface,uv+ripple).rgb;
 l=l*.64+.2*texture2D(surface,uv+ripple*.68).rgb+.16*texture2D(surface,uv+ripple*1.33).rgb;
 float fres=pow(1.-abs(normalize(world-cameraPosition).y),3.);
 float horizon=smoothstep(165.,190.,abs(cameraPosition.x))*(1.-smoothstep(55.,78.,cameraPosition.y));
 l=mix(l,mist*.42,horizon);
 vec3 color=mix(vec3(.002,.009,.029),l*vec3(.82,.94,1.12),.31+.51*fres);
 color+=vec3(.028,.06,.1)*smoothstep(.63,.94,a*b);
 color=mix(color,mist,smoothstep(410.,1100.,d));
 gl_FragColor=vec4(color,1.);
}`
const blurFS=`varying vec2 vUv;
uniform vec2 px;
uniform sampler2D src;
uniform float thresh;
void main(){
 vec3 col=texture2D(src,vUv).rgb*4.;
 col+=texture2D(src,vUv+px).rgb+texture2D(src,vUv-px).rgb;
 col+=texture2D(src,vUv+vec2(-px.x,px.y)).rgb+texture2D(src,vUv+vec2(px.x,-px.y)).rgb;
 col*=.125;
 float bright=max(col.r,max(col.g,col.b));
 gl_FragColor=vec4(min(col,vec3(4.))*smoothstep(thresh,thresh+.32,bright),1.);
}`
const gradeFS=`
varying vec2 vUv;
uniform sampler2D base,b1,b2,b3,b4,depth;
uniform float glow,boost,impact,flash,expose,t,blur,weather,menu,rate,nearPlane,farPlane;
uniform mat4 unproject,worldMat;
uniform vec2 px;
uniform vec3 tint;
${noise}
void main(){
 vec2 uv=vUv-.5;
 float r=dot(uv,uv);
 vec2 shift=uv*r*(.0022+boost*.01+impact*.044);
 vec3 c=texture2D(base,vUv).rgb;
 c.r=texture2D(base,vUv+shift).r;c.b=texture2D(base,vUv-shift).b;
 float dist=texture2D(depth,vUv).r;
 if(menu>.5 && dist>.99999){
   // The aircraft has its own depth pass. Soften only the city behind it.
   vec2 p=px*1.32;
   vec3 bg=texture2D(base,vUv+vec2(.33,1.)*p).rgb+texture2D(base,vUv+vec2(-.33,-1.)*p).rgb;
   bg+=texture2D(base,vUv+vec2(1.,-.33)*p).rgb+texture2D(base,vUv+vec2(-1.,.33)*p).rgb;
   bg+=texture2D(base,vUv+vec2(.77,.77)*p).rgb+texture2D(base,vUv-vec2(.77,.77)*p).rgb;
   c=mix(c,bg/6.,.74)*vec3(.76,.83,.98);
 }
 float linearZ=nearPlane*farPlane/(farPlane-dist*(farPlane-nearPlane));
 if(blur>.0){
   vec3 m=vec3(0.);
   for(int i=1;i<6;i++){m+=texture2D(base,vUv-uv*(float(i)*blur*.012)).rgb;}
   c=mix(c,m*.2,min(.78,r*blur*2.));
 }
 if(glow>0.){
   vec3 wide=texture2D(b4,vUv).rgb;
   vec3 bright=texture2D(b1,vUv).rgb*.15+texture2D(b2,vUv).rgb*.26+texture2D(b3,vUv).rgb*.44+wide*.68;
   c+=bright*glow;
 }
 // Short, depth-bounded ray integration. More samples through the damp morning layer.
 if(weather>.01 && linearZ>3.){
  vec4 ray=unproject*vec4(uv*2.,1.,1.);
  vec3 v=mat3(worldMat)*ray.xyz/(-ray.z);
  float path=min(linearZ,390.);
  float f=0.;float jitter=.45+.1*hash(gl_FragCoord.xy);
  for(int i=0;i<8;i++){
    vec3 p=worldMat[3].xyz+v*((float(i)+jitter)*path/8.);
    float haze=ns(p.xz*.016+p.y*.007+vec2(t*.033,0.));
    f+=haze*exp(-max(0.,p.y-8.)*.047);
  }
  c=mix(c,vec3(.31,.382,.54),1.-exp(-weather*path*f*.00049));
 }
 c*=expose*(1.-smoothstep(.04,.6,r)*(.46+boost*.49));
 c+=vec3(1.,.018,.002)*impact*r*1.2+(.14+.86*tint)*boost*pow(2.*r,3.)*.44;
 c+=flash*vec3(.4,.25,.048)*r;
 c=pow(max(vec3(0.),c),vec3(1.061));
 c=c/(1.+c*.23);
 c=clamp(c,0.,1.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+= (hash(gl_FragCoord.xy+fract(t)*19.)-.5)*.013;
}`
export const climates={
 clear:[0x58558b,.00166,0x9f85a8,0x071435,0,0,0,1.05],
 rain:[0x354564,.0027,0x51648a,0x071224,0,1,.45,.87],
 dusk:[0xaf7884,.00186,0xf8ae8b,0x362555,1,0,.12,1.08],
 mist:[0x8797ad,.0045,0xeadaca,0x50699b,.48,.2,1.75,1.05]
}
function makeShader(vertexShader,fragmentShader,data,extra={}){
 const uniforms={}
 for(const [k,value] of Object.entries(data))uniforms[k]={value}
 return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,...extra})
}
export class Cinema{
  constructor(canvas){
    const r=this.r=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance',antialias:false,stencil:false})
    r.info.autoReset=false
    const s=this.scene=new T.Scene()
    this.cam=new T.PerspectiveCamera(68,1,.12,2450)
    this.planeCam=this.cam.clone()
    s.fog=new T.FogExp2(0x4e598d,.0018)
    const light=this.light=new T.HemisphereLight(0xcddaff,0x706078,.68)
    const moon=this.moon=new T.DirectionalLight(0xb2caff,1.05);moon.position.set(100,140,-100)
    s.add(light,moon)
    this.grade='auto';this.scale=1;this.frames=0
    this.handheld=matchMedia('(pointer:coarse)').matches
    const hdr=r.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
    this.buffer=new T.WebGLRenderTarget(8,8,{type:hdr,depthTexture:new T.DepthTexture(8,8,T.UnsignedIntType)})
    this.mirror=new T.WebGLRenderTarget(8,8,{type:hdr})
    this.blur=[1,2,3,4].map(()=>new T.WebGLRenderTarget(8,8,{type:hdr,depthBuffer:false}))
    const sky=this.sky=new T.Mesh(new T.SphereGeometry(2080,36,20),makeShader(
      'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',skyFS,
      {t:0,horizon:new T.Color(),zenith:new T.Color(),rain:0,day:0},{depthWrite:false,side:T.BackSide}))
    sky.renderOrder=-100;s.add(sky)
    const water=this.water=new T.Mesh(new T.PlaneGeometry(104,3150).rotateX(-Math.PI/2),makeShader(
      'varying vec4 ref;varying vec3 world; uniform mat4 coord; void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;ref=coord*p;gl_Position=projectionMatrix*viewMatrix*p;}',waterFS,
      {coord:new T.Matrix4(),surface:this.mirror.texture,t:0,rain:0,mist:s.fog.color}))
    water.position.z=-500;s.add(water)
    const extra={depthTest:false,depthWrite:false}
    this.filter=makeShader(quadVS,blurFS,{px:new T.Vector2(),src:null,thresh:0},extra)
    this.final=makeShader(quadVS,gradeFS,{base:this.buffer.texture,depth:this.buffer.depthTexture,b1:this.blur[0].texture,b2:this.blur[1].texture,b3:this.blur[2].texture,b4:this.blur[3].texture,
      px:new T.Vector2(),glow:.7,boost:0,impact:0,flash:0,expose:1,t:0,blur:0,weather:0,rate:0,tint:new T.Color(),menu:0,nearPlane:0,farPlane:0,unproject:this.cam.projectionMatrixInverse,worldMat:this.cam.matrixWorld},extra)
    this.defocus=makeShader(quadVS,`varying vec2 vUv;
      uniform sampler2D src;
      uniform vec3 tint;
      uniform vec2 center;
      void main(){
        vec2 r=vUv-center;
        float glow=exp(-dot(r,r)*11.);
        vec3 c=texture2D(src,vUv).rgb;
        c=c/(1.+c*.8)*vec3(.25,.32,.52);
        gl_FragColor=vec4(c+(.018+.068*tint)*glow,1.);
      }`,{src:this.blur[2].texture,tint:new T.Color(),center:new T.Vector2()},extra)
    this.post=new T.Mesh(new T.PlaneGeometry(2,2),this.final);this.post.frustumCulled=false
    this.flatCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
    this.setWeather('clear');this.resize()
  }
  resize(){
    const w=innerWidth,h=innerHeight
    const factor=Math.min(devicePixelRatio,(this.grade==='high'?1.65:this.grade==='low'?.88:1.28),Math.sqrt((this.grade==='high'?4550000:this.grade==='low'?1110000:this.handheld?1350000:2400000)/(w*h)))*this.scale
    const x=Math.max(4,Math.round(w*factor)),y=Math.max(4,Math.round(h*factor))
    this.cam.aspect=w/h;this.cam.updateProjectionMatrix()
    this.r.setSize(x,y,false)
    this.buffer.setSize(x,y)
    this.final.uniforms.px.value.set(1/x,1/y)
    this.blur.forEach((b,i)=>b.setSize(Math.max(2,x>>(i+1)),Math.max(2,y>>(i+1))))
    this.mirror.setSize(x>>1,y>>1)
  }
  setWeather(name){
    this.climate=name
    const [fog,density,horizon,zenith,day,rain,volume,expose]=climates[name]
    this.scene.fog.color.set(fog);this.scene.fog.density=density
    const u=this.sky.material.uniforms
    u.horizon.value.set(horizon);u.zenith.value.set(zenith);u.day.value=day;u.rain.value=rain
    this.water.material.uniforms.rain.value=rain;this.final.uniforms.weather.value=volume
    this.moon.color.set(day?0xffb77a:0xb3caff);this.moon.intensity=1.05+day
    this.light.intensity=.68+day*.45
    this.expose=expose
  }
  draw(t,opts={}){
    const {r,cam,planeCam:mirror,scene:s,water}=this
    r.info.reset();cam.updateMatrixWorld()
    const climate=climates[this.climate]
    const variation=this.climate==='mist'?.22:this.climate==='rain'?.17:.042
    const breath=Math.sin(t*.21+cam.position.z*.002)*variation
    s.fog.density=climate[1]*(1+breath)
    this.final.uniforms.weather.value=climate[6]*(1+breath)
    this.water.material.uniforms.rain.value=climate[5]*(1+breath)
    this.sky.material.uniforms.rain.value=climate[5]*(.91+breath*.5)
    const flash=this.climate==='rain'?Math.pow(Math.max(0,Math.cos(t*.43)),190)*(.75+.25*Math.sin(t*30)):0
    this.light.intensity=.68+climate[4]*.45+flash*1.2
    this.sky.material.uniforms.t.value=t;water.material.uniforms.t.value=t
    const shore=Math.abs(cam.position.x)
    const overlooksRiver=shore<190||cam.position.y>55
    const refresh=opts.hero?this.frames%2===0:this.grade!=='low'||this.frames%3===0
    if(opts.reflect!==false&&overlooksRiver&&refresh){
      mirror.position.copy(cam.position);mirror.position.y*=-1
      mirror.up.set(0,1,0).applyQuaternion(cam.quaternion);mirror.up.y*=-1
      const target=new T.Vector3(0,0,-1).applyQuaternion(cam.quaternion);target.y*=-1
      mirror.lookAt(target.add(mirror.position));mirror.projectionMatrix.copy(cam.projectionMatrix)
      mirror.updateMatrixWorld()
      water.material.uniforms.coord.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
      water.visible=false;this.sky.position.copy(mirror.position)
      r.setRenderTarget(this.mirror);r.render(s,mirror);water.visible=true
    }
    this.sky.position.copy(cam.position)
    r.setRenderTarget(this.buffer);r.render(s,cam)
    // Reuse three downsample passes for a soft city backdrop, then render the airframe in focus.
    if(opts.hangar){
      let src=this.buffer
      this.post.material=this.filter
      const f=this.filter.uniforms
      f.thresh.value=-.32
      for(let i=0;i<3;i++){
        f.src.value=src.texture;f.px.value.set(1.65/src.width,1.65/src.height)
        src=this.blur[i];r.setRenderTarget(src);r.render(this.post,this.flatCam)
      }
      this.post.material=this.defocus
      this.defocus.uniforms.tint.value.setHex(opts.tint)
      this.defocus.uniforms.center.value.set(cam.aspect>1?.7:.5,cam.aspect>1?.56:.78)
      r.setRenderTarget(this.buffer);r.render(this.post,this.flatCam)
    }
    if(opts.hero){
      r.autoClear=false;r.clearDepth();r.render(opts.hero.scene,opts.hero.cam);r.autoClear=true
    }
    const u=this.final.uniforms,f=this.filter.uniforms
    u.glow.value=this.grade==='low'?0:opts.glow??.8
    if(u.glow.value){
      let src=this.buffer;this.post.material=this.filter
      for(const target of this.blur){
        const first=src===this.buffer
        f.thresh.value=first?.29:-.32;f.src.value=src.texture;f.px.value.set(1.1/src.width,1.1/src.height)
        r.setRenderTarget(target);r.render(this.post,this.flatCam);src=target
      }
    }
    this.frames++
    u.tint.value.setHex(opts.tint??0x249bff)
    u.menu.value=opts.hero?1:0;u.t.value=t;u.boost.value=opts.boost||0;u.impact.value=opts.impact||0;u.flash.value=opts.flash||0
    u.nearPlane.value=cam.near;u.farPlane.value=cam.far;u.expose.value=this.expose*(opts.exposure||1)*(1+flash*.23)
    u.blur.value=opts.motion||0
    this.post.material=this.final;r.setRenderTarget(null);r.render(this.post,this.flatCam)
  }
}
