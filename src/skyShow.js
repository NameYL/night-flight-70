import * as T from 'three'

// 锦江星阵 · A 3D choreography for individual light drones, in metres.
// Each stroke is sampled by arc length. The GPU moves the same 1,152 aircraft
// between formations through a revolving braid, without per-frame uploads.
const N=1152, PI=Math.PI, TAU=PI*2, sin=Math.sin,cos=Math.cos
const ice=0xbbeeff,white=0xfffadf,blue=0x348fff,cyan=0x2deaff,gold=0xffbf27
const amber=0xff7222,pink=0xff4c93,rose=0xff216f,red=0xff3324,lime=0xa1ff3f,green=0x25ff9f
const pair=[-1,1],tuple=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1),i))

function pen(){
  const paths=[]
  function path(points,color,intensity=1,motion=0){
    const marks=[],lengths=[0]
    let len=0
    for(const point of points){
      const a=new T.Vector3(...point)
      if(marks.length){
        len+=a.distanceTo(marks.at(-1))
        lengths.push(len)
      }
      marks.push(a)
    }
    if(len<.01)return
    const [first,last]=Array.isArray(color)?color:[color,color]
    paths.push({marks,lengths,len,a:new T.Color(first),b:new T.Color(last),intensity,motion})
  }
  function sweep(coords,...style){
    const line=new T.CatmullRomCurve3(coords.map(p=>new T.Vector3(...p)))
    path(line.getPoints(coords.length*5).map(p=>p.toArray()),...style)
  }
  function oval(x,y,z,w,h,c,angle=0,intensity=1,motion=0,depth=0,from=0,to=TAU){
    path(tuple(53,t=>{
      const a=from+(to-from)*t,u=w*cos(a),v=h*sin(a)
      return [x+cos(angle)*u-sin(angle)*v,y+sin(angle)*u+cos(angle)*v,z+depth*sin(a)]
    }),c,intensity,motion)
  }
  function star(x,y,z,size,c=gold){
    path(tuple(9,(_,i)=>{
      const t=PI*i/4,r=i%2?size*.31:size
      return [x+.83*r*cos(t),y+r*sin(t),z+2*cos(t)]
    }),c,1.25,3)
  }
  function sample(){
    const total=paths.reduce((x,p)=>x+p.len,0)
    let offset=0
    const points=[]
    for(const p of paths){
      const n=Math.round((offset+p.len)*N/total)-Math.round(offset*N/total)
      let j=1
      for(let i=0;i<n;i++){
        const u=(i+.5)/n,d=p.len*u
        while(p.lengths[j]<d&&j<p.marks.length-1)j++
        const pos=p.marks[j-1].clone().lerp(p.marks[j],(d-p.lengths[j-1])/Math.max(.001,p.lengths[j]-p.lengths[j-1]))
        const color=p.a.clone().lerp(p.b,u).multiplyScalar(p.intensity)
        points.push({pose:[pos.x,pos.y,pos.z,p.motion],light:[color.r,color.g,color.b,u]})
      }
      offset+=p.len
    }
    // One-to-one spatial matching. For each narrow column, order the six
    // transfer lanes by altitude and assign nearby lights to the same lane.
    // This keeps neighbouring lights together during takeoff and arrival.
    points.sort((a,b)=>a.pose[0]-b.pose[0])
    const result=new Array(N)
    for(let base=0;base<N;base+=24){
      const batch=points.slice(base,base+24).sort((a,b)=>a.pose[1]-b.pose[1])
      const phase=((base+12)/N-.5)*8.85
      const lanes=[0,1,2,3,4,5].sort((a,b)=>sin(a*PI/3+phase)-sin(b*PI/3+phase))
      for(let j=0;j<24;j++)result[base+j%4*6+lanes[Math.floor(j/4)]]=batch[j]
    }
    return result
  }
  return {path,sweep,oval,star,sample}
}

function panda(){
  const {path,sweep,oval,star,sample}=pen()
  for(const s of pair){
    // Ear arcs sit behind the domed cheeks.
    sweep([[s*20,43,-4],[s*27,55,-9],[s*39,55,-11],[s*45,46,-7],[s*41,35,-3]],ice)
    sweep([[s*25,43,-3],[s*32,51,-7],[s*40,47,-6],[s*40,40,-1]],blue)
    sweep([[0,46,-2],[s*19,44,1],[s*33,37,1],[s*42,23,1],[s*44,8,4],
      [s*38,-5,5],[s*21,-14,9],[0,-17,12]],white)
    sweep([[s*42,19,3],[s*41,4,5],[s*35,-5,8],[s*20,-12,10]],cyan,.71)
    oval(s*18,15,15,9,13,blue,s*.55,1.36)
    oval(s*18,15,16,7,10,0x355de9,s*.55,.86)
    oval(s*15,17,20,4.8,5.5,white,0,1.2,1)
    oval(s*15-1,19,21,1.45,1.6,cyan,0,1.8,1)
    for(let j=0;j<3;j++)path([[s*(24+j*3),.2,15],[s*(26+j*3),4.2,15]],pink,1.1)
    sweep([[0,5,21],[s*2.7,1,22],[s*7,2.5,20]],white)
    // Collar, belly and rounded hind paws.
    sweep([[0,-21,12],[s*19,-18,10],[s*28,-14,5]],red,1.6)
    sweep([[0,-24,12],[s*19,-21,8],[s*30,-16,4]],amber)
    sweep([[s*20,-21,0],[s*25,-32,-1],[s*25,-44,1]],ice)
    oval(s*18,-47,13,9,7,blue,-s*.59,1.1)
    oval(s*18,-47,15,4.3,3,pink,-s*.59)
    sweep([[0,-52,4],[s*6,-52,4],[s*12,-50,6]],white)
  }
  sweep([[-5,8,23],[0,9,24],[5,8,23],[0,5,25],[-5,8,23]],gold,1.26)
  star(0,-28,17,5,gold)
  sweep([[-15,-23,4],[-31,-25,-1],[-39,-37,-2],[-48,-36,-6],[-56,-32,-8]],[amber,red])
  sweep([[-21,-18,2],[-33,-21,0],[-40,-30,-5],[-51,-30,-9]],[gold,red])
  // Waving paw with individual glowing pads.
  sweep([[-24,-34,-2],[-38,-29,0],[-47,-21,7],[-50,-14,9]],blue)
  sweep([[-25,-21,2],[-34,-19,5],[-41,-15,9]],cyan)
  oval(-51,-9,13,10,11,ice,.37,1.12,2)
  oval(-51,-12,16,4.8,3.9,pink,.13,1.1,2)
  for(let i=-1;i<=1;i++)oval(-51+5*i,-4.3-Math.abs(i),15,1.5,1.9,pink,0,1.3,2)
  sweep([[24,-29,5],[31,-33,9],[41,-28,12],[41,-21,15],[34,-20,14],[30,-24,10]],blue)
  // Bamboo and drifting four-point stars.
  for(let i=0;i<4;i++){
    const a=32+i*6.5,h=-44+i*21
    path([[a,h,12+i*2],[a+6,h+19.1,14+i*2]],[green,lime],1.18)
    path([[a+3,h+20,15+i*2],[a+10,h+18,14+i*2]],lime)
  }
  for(const [x,y,z,w,h] of [[46,-4,17,28,13],[51,16,18,27,15],[53,21,19,-3,21],[58,39,18,12,14],[48,1,17,23,-8]]){
    sweep([[x,y,z],[x+w*.47-h*.19,y+h*.48+w*.17,z+5],[x+w,y+h,z+8],
      [x+w*.55+h*.07,y+h*.48-w*.05,z+4],[x,y,z]],[green,lime],.91)
  }
  for(const a of [[-73,18,-13,6],[-55,38,6,4],[-64,-26,-7,4],[64,-32,1,5],[83,2,-16,3],[-15,57,10,3]])star(...a)
  return sample()
}

// Five undulating hibiscus petals fold out of a common throat. The filament
// curves toward the audience, while the darker leaves are a separate rear layer.
function hibiscus(){
  const {path,sweep,oval,star,sample}=pen()
  for(let j=0;j<5;j++){
    const theta=TAU*j/5+.18
    function petal(u,v){
      const a=theta+u*(.56+.08*(1-v))+.31*(1-v)
      const r=v*(49+6*cos(1.65*u)-4.5*cos(8*u+.16)+1.35*cos(22*u)-21*u**4)
      return [r*sin(a)*1.06,r*cos(a)+4,18-33*v+7*cos(u*6)*v+6*sin(2*theta)*v+11*v*v*v]
    }
    path(tuple(54,t=>petal(2*t-1,1)),[0xff4c74,0xffaf9b],1.18,4)
    path(tuple(45,t=>petal(2*t-1,.90)),[rose,pink],.82,4)
    for(const u of [-1,-.53,-.19,.17,.55,1]){
      const len=Math.abs(u)>.9?1:.78+.09*sin(j*5+u*20)
      path(tuple(20,t=>petal(u+.077*sin(PI*t),.17+t*(len-.17))),[gold,rose],.84,4)
    }
    // Short bright gold seeds set the centre apart from the petal veins.
    oval(sin(theta)*7,4+cos(theta)*7,18,1.9,3.1,gold,-theta,1.6)
  }
  sweep([[0,4,18],[2,13,24],[10,21,30],[14,32,36]],[gold,white],1.25)
  for(const s of pair)for(let i=0;i<3;i++){
    const x=7+4*i
    oval(x+s*(6+i),18+6*i-s*3,31+i,2.5,1.55,gold,s*.54,1.28)
  }
  for(const side of pair){
    const leaf=(x,y,z,dx,dy)=>{
      const point=(t,v)=>[side*(x+dx*t-dy*v),y+dy*t+dx*v,z+11*sin(PI*t)+t*8]
      for(const s of pair){
        path(tuple(33,t=>point(t,s*(.2+.021*cos(t*29))*sin(PI*t))),[cyan,green],.95)
        for(const t of [.24,.49,.68])path([point(t,0),point(t+.13,s*.16*sin(t*PI))],lime,.69)
      }
      path([point(.05,0),point(.93,0)],0x4fffae)
    }
    leaf(36,-9,-17,44,21)
    leaf(34,-18,-10,32,-21)
    const x=side*68,y=36
    for(const s of pair){
      oval(x+s*6.5,y,-5,4.7,8.4,0xffda45,-s*.66,1.1,3,4)
      oval(x+s*4.7,y-9,-3,3.1,5,cyan,s*.61,.97,3)
    }
    path([[x,y-9,-2],[x,y+2,2]],gold,1.38)
    star(side*84,-20,11,4.7,cyan)
    star(side*46,51,-9,4.4,gold)
  }
  return sample()
}

function title(){
  const {path,sweep,oval,star,sample}=pen()
  // Custom light calligraphy, no image or system font dependency.
  function stroke(x,points){
    path(points.map(([a,b])=>[x+a+b*.067,3+b,13-.0019*(x+a)**2]),[white,cyan],1.27)
  }
  for(const points of [
    [[16,40],[21,35]],[[1,31],[39,31]],[[13,28],[9,19],[1,11]],[[9,19],[9,0]],
    [[25,28],[21,21],[14,14]],[[23,23],[37,23],[33,13],[25,5],[13,0]],
    [[25,19],[29,15]],[[19,14],[25,7],[39,0]]
  ])stroke(-86,points)
  for(const points of [
    [[13,40],[9,34]],[[6,33],[6,13],[4,6],[1,0]],[[6,33],[18,33],[18,1],[13,1]],
    [[11,29],[14,23]],[[1,19],[20,19]],[[10,14],[13,9]],
    [[26,40],[31,34]],[[21,30],[41,30]],[[21,0],[25,7],[25,23],[35,23],[35,2],[41,2],[41,9]]
  ])stroke(-39,points)
  function numeral(points,c=gold,brightness=1.45){
    path(points.map(([x,y])=>[x+.16*y,y+1,14-.0019*x*x]),c,brightness)
  }
  numeral([[10,44],[44,44],[44,34],[26,0],[14,0],[32,34],[10,34],[10,44]])
  numeral([[11,39],[39,39],[39,35],[20,1]],amber)
  numeral([[56,44],[76,44],[82,38],[82,6],[76,0],[53,0],[47,6],[47,37],[56,44]])
  numeral([[60,35],[70,35],[72,32],[72,12],[69,9],[58,9],[57,12],[57,31],[60,35]])
  numeral([[58,39],[73,39],[77,35],[77,8],[73,5],[56,5],[52,9],[52,34],[58,39]],amber,.96)
  // Golden covered bridge reflected in a flowing ribbon of blue light.
  for(const s of pair){
    path([[0,-37,1],[s*58,-37,-3],[s*76,-43,-6]],amber,1.19)
    path([[0,-32,2],[s*52,-32,-4],[s*68,-38,-6]],gold)
    sweep([[0,-15,-1],[s*8,-21,-3],[s*17,-23,-4],[s*24,-21,-6]],gold,1.3)
    sweep([[s*21,-23,-5],[s*29,-26,-5],[s*39,-27,-6],[s*51,-24,-9]],gold,1.16)
    for(const j of [7,16,24,33,43])path([[s*j,j<18?-23:-27,-6],[s*j,-31,-5]],gold)
    for(const x of [25,48])oval(s*x,-49,-3,10,9,amber,0,1,0,0,0,PI)
    star(s*76,-21,-11,4)
  }
  oval(0,-50,2,14,11,gold,0,1.19,0,0,0,PI)
  for(let j=0;j<2;j++)path(tuple(49,u=>[(u-.5)*(157-30*j),-52-5*j+1.9*sin(u*15+j),2+j*7+8*sin(5*u)]),[blue,cyan],.91,5)
  return sample()
}

const vertex=`
  attribute vec4 pose0,pose1,pose2,light0,light1,light2;
  uniform float time,resolution,mist,day;
  varying vec3 emission;
  varying float cover;
  mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
  vec3 dance(vec4 point,float t){
    vec3 p=point.xyz;
    if(point.w==1.){
      float blink=pow(max(0.,cos(t*1.91+.7)),100.);
      p.y=17.+(p.y-17.)*(1.-.88*blink);
    }else if(point.w==2.){
      vec2 pivot=vec2(-50.,-20.);
      p.xy=pivot+turn(sin(4.*t)*.205)*(p.xy-pivot);
      p.z+=sin(t*4.)*2.4;
    }else if(point.w==3.){
      p.y+=sin(p.x*.017+t*1.7)*1.38;
      p.z+=sin(t*1.4+p.y*.021)*3.5;
    }else if(point.w==4.){
      p.xy=turn(.048*sin(t*1.29))*p.xy*(1.+.022*sin(t*1.79));
      p.z+=sin(t*2.+p.y*.041)*2.6;
    }else if(point.w==5.){
      p.y+=sin(p.x*.18+t*2.65)*1.6;
    }
    return p;
  }
  void main(){
    float age=position.x;
    float t=time-age;
    float stage=mod(t,36.);
    float tick=mod(stage,12.);
    vec4 from=pose0,to=pose1,a=light0,b=light1;
    if(stage>=24.){from=pose2;to=pose0;a=light2;b=light0;}
    else if(stage>=12.){from=pose1;to=pose2;a=light1;b=light2;}
    float id=float(gl_InstanceID);
    float lane=mod(id,6.);
    float x=(id+.5)/${N}.-.5;
    float spin=lane*1.04719755+6.28318531*smoothstep(8.82,11.05,tick)+x*8.85;
    float pass=smoothstep(7.8,9.7,tick)*(1.-smoothstep(10.15,12.,tick));
    float part=smoothstep(9.7,10.15,tick);
    vec3 braid=vec3(x*172.,sin(spin)*(27.+14.*cos(6.*x)),cos(spin)*34.);
    vec3 p=mix(mix(dance(from,t),dance(to,t),part),braid,pass);
    vec4 tone=mix(a,b,part);
    vec3 color=mix(tone.rgb,mix(vec3(.05,.56,1.),vec3(1.,.32,.036),mod(lane,2.)),pass);
    float ripple=pow(.5+.5*sin(4.5*t-p.x*.092+p.y*.051-p.z*.046),6.);
    float breathe=.91+.115*sin(2.08*t+tone.w*3.14159265)+ripple*.48;
    p.xz=turn(.13*sin(t*.53))*p.xz;
    p.y+=1.8*sin(.85*t)+.23*sin(t*2.+id*.39);
    p.z+=.51*cos(t*1.45+.12*id);
    vec4 point=modelViewMatrix*vec4(p,1.);
    float d=max(.1,-point.z);
    vec2 flux=vec2(1.,1.);
    if(age>0.){
      float moving=smoothstep(7.72,8.27,tick)*(1.-smoothstep(11.65,12.,tick));
      flux.x=moving*exp(-age*14.)*.52;
      flux.y=.55;
    }
    float fade=smoothstep(2.,17.,d)*(1.-smoothstep(280.,810.,d));
    float twinkle=1.+.42*step(2.99,from.w)*step(from.w,3.01)*sin(3.3*t+p.x*.17);
    emission=color*(breathe*flux.x*fade*mist*mix(twinkle,1.,pass));
    cover=day*flux.x*fade;
    gl_Position=projectionMatrix*point;
    gl_PointSize=clamp(resolution*projectionMatrix[1][1]*2.63/d,7.,46.)*flux.y;
  }
`
const fragment=`
  varying vec3 emission;
  varying float cover;
  void main(){
    vec2 uv=gl_PointCoord-.5;
    float r=dot(uv,uv);
    float amp=4.6*exp(-185.*r)+.47*exp(-37.*r)+.042*exp(-15.*r);
    // The LED disks occlude the sun in the two bright climates. At night
    // all three parts of the glow remain additive, including the dim halo.
    float occlusion=cover*min(.94,3.1*exp(-55.*r));
    gl_FragColor=vec4(emission*amp,occlusion);
  }
`
export function createSkyShow(scene){
  const geometry=new T.InstancedBufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(
    Array.from({length:8},(_,i)=>[i*.022,0,0]).flat(),3))
  geometry.instanceCount=N
  geometry.boundingSphere=new T.Sphere(new T.Vector3(),116)
  ;[panda(),hibiscus(),title()].forEach((poses,n)=>{
    geometry.setAttribute('pose'+n,new T.InstancedBufferAttribute(new Float32Array(poses.flatMap(p=>p.pose)),4))
    geometry.setAttribute('light'+n,new T.InstancedBufferAttribute(new Float32Array(poses.flatMap(p=>p.light)),4))
  })
  const u={time:{value:0},day:{value:0},resolution:{value:900},mist:{value:1}}
  const mat=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment,
    transparent:true,depthWrite:false,blending:T.CustomBlending,
    blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor})
  const swarm=new T.Points(geometry,mat),view=new T.Vector4()
  swarm.name='锦江星阵 · 锦城有礼'
  swarm.position.set(0,202,-1060)
  swarm.visible=false
  swarm.onBeforeRender=renderer=>{u.resolution.value=renderer.getCurrentViewport(view).w}
  scene.add(swarm)
  return {
    update(t,dt,cam,weather,enabled,sky){
      swarm.visible=!!enabled&&cam.position.distanceToSquared(swarm.position)<805*805
      if(!swarm.visible)return
      u.time.value=t
      u.mist.value=sky?1+sky.mist*.17+sky.rain*.23+sky.dusk*.12:weather==='mist'?1.17:weather==='rain'?1.23:weather==='dusk'?1.12:1
      u.day.value=sky?sky.mist*.87+sky.dusk*.95:weather==='mist'?.87:weather==='dusk'?.95:0
      const phase=t%12
      const tails=phase>7.77||phase<.17
      geometry.setDrawRange(0,tails?(globalThis.navigator?.maxTouchPoints||cam.aspect<.9?4:8):1)
    }
  }
}
