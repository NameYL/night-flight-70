// Each airframe carries a separate kinetic assembly. Units are local metres.
// Merge rigid parts by finish, leaving the joints and effects independent.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU=Math.PI*2, V=THREE.Vector3, C=THREE.Color, sides=[-1,1];
const graphite=0x101521, titanium=0x667889, ivory=0xd8e8fd;
const luminous=(hex,gain=1)=>new C(hex).multiplyScalar(gain);
const point=(r,a,y)=>[r*Math.cos(a),y,r*Math.sin(a)];
const set=(parent,mesh,x=0,y=0,z=0)=>{
  mesh.position.set(x,y,z);parent.add(mesh);return mesh;
};
const joint=(parent,x,y,z)=>set(parent,new THREE.Group(),x,y,z);
const surface=(parent,g,mat,x,y,z)=>set(parent,new THREE.Mesh(g,mat),x,y,z);

function batch(parent){
  const bins=new Map();
  function use(type,color,g,p=[0,0,0],rot=null){
    if(g.index)g=g.toNonIndexed();
    g.clearGroups();
    if(rot)g.applyQuaternion(rot.isQuaternion?rot:new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)));
    g.translate(...p);g.deleteAttribute('uv');
    const n=g.attributes.position.count, data=new Float32Array(3*n);
    const c=new C(color);
    for(let i=0;i<n;i++) c.toArray(data,3*i);
    g.setAttribute('color',new THREE.BufferAttribute(data,3));
    if(!bins.has(type))bins.set(type,[]);
    bins.get(type).push(g);
  }
  const block=(col,p,w,h,d,rot=null,kind='paint')=>use(kind,col,new THREE.BoxGeometry(w,h,d),p,rot);
  const drum=(col,p,r,h,R=r,N=24,kind='metal',rot=null)=>use(kind,col,new THREE.CylinderGeometry(r,R,h,N),p,rot);
  const ring=(col,p,r,t,kind='light',rot=[Math.PI*.5,0,0],arc=TAU)=>use(kind,col,new THREE.TorusGeometry(r,t,6,48,arc),p,rot);
  const line=(col,a,b,r=.002,kind='light')=>{
    const t=new V(...b).sub(new V(...a)), length=t.length();
    if(length<1e-6)return;
    drum(col,new V(...a).add(new V(...b)).multiplyScalar(.5).toArray(),r,length,r,6,kind,new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),t.normalize()));
  };
  function finish(){
    for(const [kind,pieces] of bins){
      const opts={vertexColors:true,side:THREE.DoubleSide};
      const mat=kind==='light'?new THREE.MeshBasicMaterial(opts):
        new THREE.MeshStandardMaterial({...opts,metalness:kind==='metal'?.52:.2,roughness:kind==='metal'?.31:.42});
      const g=mergeGeometries(pieces,false);
      surface(parent,g,mat);
      pieces.forEach(p=>p.dispose());
    }
    bins.clear();
  }
  return {use,block,drum,ring,line,finish};
}

// Non-indexed triangles with individual vertex colours for glass facets.
function facets(parent,extra={}){
  const xyz=[],colors=[];
  function tri(a,b,c,ca,cb=ca,cc=ca){
    xyz.push(...a,...b,...c);
    colors.push(...new C(ca).toArray(),...new C(cb).toArray(),...new C(cc).toArray());
  }
  function finish(){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    const mat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,forceSinglePass:true,...extra});
    return surface(parent,geo,mat);
  }
  return {tri,finish};
}

function carrier(parent,skin){
  const b=batch(parent);
  for(const s of sides){
    b.block(graphite,[0,.275,.02+s*.13],.186,.017,.037);
    b.block(skin.trim,[0,.284,.02+s*.13],.166,.004,.028);
    b.block(skin.secondary,[s*.083,.284,.02],.017,.02,.327);
    b.block(luminous(skin.glow,1.3),[s*.092,.286,.02],.003,.005,.222,null,'light');
    for(const z of [-.11,.15]) {
      b.drum(titanium,[s*.083,.298,z],.009,.008,.009,8);
      b.drum(graphite,[s*.083,.3025,z],.0045,.0015,.0045,6);
    }
  }
  b.block(skin.primary,[0,.288,.02],.159,.017,.255);
  b.drum(graphite,[0,.300,0],.082,.01,.094,12);
  b.ring(luminous(skin.glow,1.5),[0,.305,0],.075,.003);
  b.drum(skin.secondary,[0,.307,0],.061,.01,.067,12);
  b.finish();
}

// A light-scattering skin around a solid core, visible from any camera angle.
function rim(parent,pos,r,c1,c2,strength=1){
  const edge=new THREE.ShaderMaterial({
    uniforms:{a:{value:new C(c1)},b:{value:new C(c2)},gain:{value:strength}},
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:[
      'varying vec3 N,V; varying float band;',
      'void main(){vec4 p=modelViewMatrix*vec4(position,1.);',
      'N=normalMatrix*normal; V=-p.xyz;band=uv.y;',
      'gl_Position=projectionMatrix*p;}'
    ].join('\n'),
    fragmentShader:[
      'varying vec3 N,V;varying float band;uniform vec3 a,b; uniform float gain;',
      'void main(){ float d=1.-clamp(dot(normalize(N),normalize(V)),0.,1.);',
      'gl_FragColor=vec4(mix(a,b,band)*gain,.11+.86*pow(d,2.2));',
      '#include <colorspace_fragment>',
      '}'
    ].join('\n')
  });
  return surface(parent,new THREE.SphereGeometry(r,40,24),edge,...pos);
}

function singularity(parent,skin){
  const core=joint(parent,0,.501,0);
  surface(core,new THREE.SphereGeometry(.106,56,32),new THREE.MeshBasicMaterial({color:0x010008}));
  const lens=rim(core,[0,0,0],.109,0x4438ff,0xfb6aff,2.35);
  const plane=joint(core,0,0,0);
  const base=batch(parent), arcs=batch(plane);
  for(let i=0;i<6;i++){
    const a=TAU*i/6;
    base.line(skin.trim,point(.058,a,.312),point(.094,a,.363),.008,'metal');
    base.line(luminous(skin.glow,1.65),point(.061,a,.319),point(.097,a,.365),.0021);
    base.use('metal',titanium,new THREE.OctahedronGeometry(.012),point(.095,a,.366));
  }
  base.ring(skin.primary,[0,.351,0],.086,.005,'paint');base.finish();
  // An inclined, sheared plasma sheet. Several incomplete rings wind around
  // it at different angular velocities so the silhouette never freezes.
  const coords=[],uv=[],idx=[];
  for(let j=0;j<=18;j++)for(let i=0;i<=128;i++){
    const u=i/128,v=j/18,theta=TAU*u,r=.113+.137*v;
    coords.push(...point(r,theta,.008*v*Math.sin(3*theta+v*3.4)));
    uv.push(u,v);
    if(j<18&&i<128){const a=j*129+i;idx.push(a,a+1,a+129,a+129,a+1,a+130);}
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(idx);
  const plasma=new THREE.ShaderMaterial({
    uniforms:{spin:{value:0},pulse:{value:1},light:{value:new C(skin.glow)}},
    transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,blending:THREE.AdditiveBlending,
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:[
      'varying vec2 st;uniform float spin,pulse;uniform vec3 light;',
      'void main(){float f=st.y;float a=6.2831853*st.x;',
      'float q=a*3.+spin+f*16.;',
      'float ripple=.5+.5*sin(a*7.+3.0*spin+f*53.+sin(q)*2.);',
      'float filaments=.5+.5*cos(f*127.+sin(a*2.+spin*0.5)*3.+q*2.);',
      'float disk=(.4+.7*ripple+.27*filaments)*pow(1.-f,1.5);',
      'vec3 ink=mix(vec3(.22,.026,.91),light,.42+.41*sin(q));',
      'ink=mix(ink,vec3(1.6,.56,.97),smoothstep(.74,.97,ripple));',
      'ink+=vec3(.91,.71,1.3)*exp(-21.*f);',
      'gl_FragColor=vec4(ink*pulse*1.5,disk);',
      '#include <colorspace_fragment>',
      '}'
    ].join('\n')
  });
  surface(plane,geometry,plasma);
  for(let i=0;i<12;i++){
    const c=i%3===0?0xff7cfe:i%3===1?0x6852fa:skin.glow;
    arcs.ring(luminous(c,1.85),[0,.004*Math.cos(i),0],.115+i*.0104,.0016+(i%3)*.00066,'light',[Math.PI/2,0,i*2.08],TAU*(.16+.055*(i%6)));
  }
  arcs.finish();
  const drift=joint(core,0,0,0), debris=batch(drift);
  for(let i=0;i<38;i++){
    const k=i*2.39;
    debris.use(i%4?'metal':'light',i%4?skin.trim:0xe8ceff,new THREE.OctahedronGeometry(.002+.006*(.5+.5*Math.sin(i*7.1))),point(.181+.044*Math.cos(i),k,.06*Math.sin(i*1.21)),[i*3,i,i*5]);
  }
  debris.finish();
  let spin=0;
  return (t,dt,throttle,boost)=>{
    spin+=dt*(.84+throttle*1.95+(boost?1.95:0));
    core.position.y=.504+.009*Math.sin(2.6*t);
    plane.rotation.set(.10*Math.cos(t*.8),spin,.31+.096*Math.sin(t*.63),'ZXY');
    drift.rotation.set(.29,-spin*.76,.12,'ZXY');
    plasma.uniforms.spin.value=spin*1.2;
    plasma.uniforms.pulse.value=1+.22*throttle+(boost?.45:0);
    lens.material.uniforms.gain.value=1.76+.26*Math.sin(t*3.11)+throttle;
  };
}

function glacier(parent,skin){
  const geode=joint(parent,0,.302,0), b=batch(geode), gem=facets(geode);
  const outlines=facets(geode,{transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.46});
  const cold=new C(0x144488), clear=new C(0xe1fffe), cyan=new C(skin.glow);
  function crystal(x,z,r,h,dx,dz,seed) {
    const angle=seed*2.07;
    function p(i,k,w) {
      const a=angle+TAU*i/6;
      return [x+dx*k+r*w*Math.cos(a),k*h,z+dz*k+r*w*Math.sin(a)];
    }
    const tip=p(0,1,0),base=p(0,.04,0);
    const at=i=>.72+.068*Math.cos(angle+i*1.0472);
    for(let i=0;i<6;i++){
      const a=p(i,0,.63),aa=p(i+1,0,.63);
      const m=p(i,.37,1),mm=p(i+1,.37,1);
      const l=p(i,at(i),.89),ll=p(i+1,at(i+1),.89);
      const f=.5+.5*Math.cos(i*4.19+seed);
      const low=cold.clone().lerp(new C(0x28d6cf),.14+.45*f);
      const mid=cold.clone().lerp(cyan,.16+.81*f);
      const crown=cyan.clone().lerp(clear,.21+.7*f).multiplyScalar(.82+.74*f);
      gem.tri(a,aa,m,low,cold,mid);gem.tri(aa,mm,m,cold,mid,mid);
      gem.tri(m,mm,l,mid,mid,crown);
      gem.tri(mm,ll,l,mid,crown,crown);
      gem.tri(l,ll,tip,mid,crown,luminous(0xc3fff6,1.56));
      if(i%2===0) {
        const u=p(i+.08,.67,.971),v=p(i+.83,.58,.956),w=p(i+.08,.415,1.029);
        outlines.tri(u,v,w,0xffffff,0x3199f7,0x3694b4);
        b.line(luminous(0xdcfff6,1.25),l,tip,r*.027);
        if(h>.16)b.line(luminous(0x5aeee3,1.28),m,l,.0012);
      }
      gem.tri(a,aa,base,cold);
    }
  }
  crystal(0,.019,.055,.351,-.013,.045,1);
  crystal(.046,.038,.041,.242,.068,.061,2);
  crystal(-.048,-.052,.042,.219,-.077,-.044,3);
  crystal(-.041,.084,.036,.196,-.042,.102,4);
  crystal(.038,-.064,.033,.154,.053,-.113,5);
  for(let j=0;j<10;j++){
    const a=j*TAU/10;
    crystal(.061*Math.sin(a),.09*Math.cos(a),.019+.004*(j%3),.058+.017*(j%5),.043*Math.sin(a),.052*Math.cos(a),j+6);
  }
  b.finish();gem.finish();outlines.finish();
  const frost=joint(parent,0,.456,0), chips=batch(frost);
  for(let i=0;i<28;i++){
    const h=.092*Math.sin(i*4.57),r=.123+.039*Math.sin(i*2.51);
    chips.use('light',luminous(i%3?skin.glow:0xffffff,1.34),new THREE.OctahedronGeometry(.004+i%4*.0013).scale(.67,1.7,.67),point(r,i*2.4,h),[i*.2,i,.13]);
  }
  chips.finish();
  const sheen=rim(geode,[0,.025,0],.086,0x1756ec,skin.glow,.7);
  sheen.scale.set(1,.72,1.34);
  return (t,dt,throttle,boost)=>{
    geode.scale.y=.99+.015*Math.sin(t*2.71)+throttle*.05;
    frost.rotation.y+=dt*(.56+throttle*1.25+(boost?.75:0));
    frost.position.y=.471+.025*Math.sin(t*1.72);
    frost.scale.setScalar(1+.067*Math.sin(t*2.22)+throttle*.058);
    sheen.material.uniforms.gain.value=.9+.32*Math.sin(t*4.25)+(boost?1:0);
  };
}

// Reusable tapered tubes for both the live discharge and the jellyfish's
// flexible filaments. Recompute ring vertices in place, transporting an
// orthonormal cross section along each strand without changing the topology.
function filaments(parent,count,steps,sidesN,palette){
  const points=[],colors=[],ix=[],paths=[];
  for(let i=0;i<count;i++){
    const base=points.length/3;
    const path=[];
    for(let j=0;j<=steps;j++){
      const c=palette(i,j/steps);
      path.push(new V());
      for(let k=0;k<sidesN;k++){
        points.push(0,0,0); colors.push(c.r,c.g,c.b);
        if(j<steps){
          const a=base+j*sidesN+k, b=base+j*sidesN+(k+1)%sidesN;
          ix.push(a,b,b+sidesN,a,b+sidesN,a+sidesN);
        }
      }
    }
    paths.push(path);
  }
  const geo=new THREE.BufferGeometry();
  const position=new THREE.Float32BufferAttribute(points,3);
  position.setUsage(THREE.DynamicDrawUsage);
  geo.setIndex(ix);geo.setAttribute('position',position);
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const mesh=surface(parent,geo,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true}));
  mesh.frustumCulled=false;
  const tan=new V(),normal=new V(),bin=new V();
  const cos=[],sin=[];
  for(let k=0;k<sidesN;k++){cos.push(Math.cos(k*TAU/sidesN));sin.push(Math.sin(k*TAU/sidesN));}
  function rebuild(width){
    let index=0;
    for(let i=0;i<count;i++){
      const path=paths[i];
      normal.set(1,0,0);
      for(let j=0;j<=steps;j++){
        tan.subVectors(path[Math.min(steps,j+1)],path[Math.max(0,j-1)]).normalize();
        if(Math.abs(tan.dot(normal))>.99)normal.set(0,0,1);
        bin.crossVectors(tan,normal).normalize();
        normal.crossVectors(bin,tan).normalize();
        const r=width(i,j/steps),p=path[j];
        for(let k=0;k<sidesN;k++){
          const u=cos[k]*r,v=sin[k]*r;
          position.setXYZ(index++,p.x+normal.x*u+bin.x*v,p.y+normal.y*u+bin.y*v,p.z+normal.z*u+bin.z*v);
        }
      }
    }
    position.needsUpdate=true;
  }
  return {paths,mesh,rebuild};
}

function tesla(parent,skin){
  const b=batch(parent),poles=[];
  const yellow=luminous(0xe9ff16,1.82), hot=luminous(0xffec64,2.37);
  for(const s of sides){
    const x=.061*s,z=s*.103, h=.526;
    poles.push(new V(x,h+.016,z));
    b.drum(graphite,[x,.322,z],.043,.05,.047,10);
    b.drum(skin.primary,[x,.372,z],.028,.078,.037,12,'paint');
    b.drum(titanium,[x,.415,z],.021,.151);
    b.ring(hot,[x,.342,z],.042,.0034);
    b.ring(0x5a5d6b,[x,.35,z],.042,.0054,'metal');
    const wind=[];
    for(let j=0;j<=144;j++){
      const a=j/144*Math.PI*18;
      wind.push(new V(x+.034*Math.cos(a),.358+j/144*.118,z+.034*Math.sin(a)));
    }
    b.use('light',yellow,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wind),176,.0039,6,false));
    for(let i=0;i<8;i++)b.drum(0xa45626,[x,.367+i*.014,z],.028,.005,.03);
    b.drum(graphite,[x,.481,z],.046,.024,.034);
    b.drum(skin.primary,[x,.495,z],.047,.016,.049,12,'paint');
    b.ring(yellow,[x,.502,z],.043,.0041);
    b.drum(titanium,[x,.513,z],.022,.021,.044,14);
    b.use('light',hot,new THREE.SphereGeometry(.016,14,10),[x,h,z]);
    for(let i=0;i<12;i++){
      const a=i/12*TAU;
      b.block(i%2?graphite:skin.glow,[x+.048*Math.sin(a),.494,z+.048*Math.cos(a)],.012,.016,.003,[0,a,.26]);
    }
  }
  b.drum(graphite,[0,.349,0],.035,.086,.044);
  b.drum(skin.primary,[0,.396,0],.027,.024,.041,6,'paint');
  b.ring(yellow,[0,.382,0],.037,.004);
  b.use('light',hot,new THREE.OctahedronGeometry(.032),[0,.424,0]);
  b.finish();
  const charge=rim(parent,[0,.426,0],.045,0x923500,0xf1ff2c,1.54);
  const bolt=filaments(parent,6,20,5,(i,u)=>luminous(i<3?0xfffc91:skin.glow,i<3?2.68:1.73));
  const dest=new V(0,.445,0);
  let sample=-1;
  const rand=(n)=>{const k=Math.sin(n*47.81)*2131.19;return k-Math.floor(k)-.5;};
  return (t,dt,throttle,boost)=>{
    const tick=Math.floor(t*18);
    charge.scale.setScalar(.93+.075*Math.sin(19*t)+.09*throttle);
    if(tick===sample)return;
    sample=tick;
    for(let i=0;i<6;i++){
      const path=bolt.paths[i], end=i===0?poles[1]:dest;
      const start=i<3?poles[i===2?1:0]:bolt.paths[i-3][9];
      for(let j=0;j<=20;j++){
        const p=path[j],u=j/20;
        const key=sample*159+i*53+j*3;
        p.lerpVectors(start,end,u);
        const w=Math.sin(u*Math.PI);
        if(i===0)p.y+=w*(.075+throttle*.028+(boost?.017:0));
        if(i>0&&i<3)p.x+=(i===1?-.066:.066)*w;
        if(i>=3){
          const s=i%2===0?-1:1;
          p.x+=u*s*.099;p.y+=u*(i===3?.068:-.07);
          p.z+=u*(i===4?-.077:.064);
        }
        p.x+=rand(key)*w*.037;p.y+=rand(key+1)*w*.046;p.z+=rand(key+2)*w*.035;
      }
    }
    bolt.rebuild((i,u)=>i===0?.0045+throttle*.0018:i<3?.0037:.0022*(1-u));
    bolt.mesh.material.color.setScalar(.95+.19*rand(tick)+(boost?.5:0));
  };
}

function moonJelly(parent,skin){
  const bell=joint(parent,0,.505,0), glass=facets(bell,{
    transparent:true,depthWrite:false,opacity:.57
  }), tracery=batch(bell);
  function cap(t,a){
    const r=.152*Math.sin(t*1.73)*(1+.066*Math.cos(a*10)*t*t);
    return [r*Math.cos(a),.155*Math.cos(t*1.64)+.012*Math.sin(10*a)*t*t*t,r*Math.sin(a)];
  }
  function pigment(u,a){
    const c=new C(skin.primary).lerp(new C(skin.secondary),Math.sin(u*3.03)**2);
    return c.lerp(new C(0x7bf8ff),(.15+.55*((1+Math.cos(10*a))*.5)**3)*u).multiplyScalar(.91+u*.62);
  }
  for(let k=0;k<100;k++){
    const a=TAU*k/100,A=TAU*(k+1)/100;
    for(let j=0;j<14;j++){
      const u=j/14,v=(j+1)/14;
      const p=cap(u,a),q=cap(u,A),r=cap(v,A),s=cap(v,a);
      const p1=pigment(u,a),q1=pigment(u,A),r1=pigment(v,A),s1=pigment(v,a);
      glass.tri(p,q,r,p1,q1,r1);glass.tri(p,r,s,p1,r1,s1);
      if(k%10===0)tracery.line(luminous(j<7?skin.trim:skin.glow,1.28),p,s,.0025);
    }
    tracery.line(luminous(k%10<5?skin.trim:skin.glow,1.56),cap(1,a),cap(1,A),.0038);
    if(k%5===0)tracery.use('light',luminous(0xffd9ff,1.5),new THREE.IcosahedronGeometry(.0046),cap(.84,a));
  }
  const crown=glass.finish();
  const pearl=rim(bell,[0,.049,0],.102,skin.glow,skin.primary,1.41);
  pearl.scale.y=.84;
  tracery.use('light',luminous(0xff86bf,1.2),new THREE.IcosahedronGeometry(.044,1),[0,.031,0]);
  for(let i=0;i<8;i++) {
    const loop=new THREE.TorusGeometry(.033,.003,5,32);
    loop.scale(.69,1.52,1);
    tracery.use('light',luminous(i%2?skin.trim:skin.glow,1.54),loop,point(.043,i*TAU/8,.034),[0,-i*TAU/8,.3]);
  }
  tracery.finish();
  const tentacles=filaments(parent,16,34,5,(i,u)=>{
    const c=new C(i%2?skin.primary:skin.glow);
    return c.lerp(new C(i%2?skin.glow:skin.trim),u).multiplyScalar(1.18+.59*Math.cos(u*14+i*.70));
  });
  const width=(i,u)=>(i%3===0?.0063:.0036)*(.78+.2*Math.sin(19*u+i))*(1-.76*u);
  return (t,dt,throttle,boost)=>{
    const beat=Math.sin(3.48*t);
    bell.position.y=.503+.013*beat;
    bell.scale.set(1+beat*.073,1-.094*beat,1+beat*.073);
    crown.material.opacity=.56+.055*beat;
    pearl.material.uniforms.gain.value=1.65+.4*beat+(boost?.82:0);
    for(let i=0;i<16;i++){
      const a=i*TAU/16;
      const [x,y,z]=cap(1,a),length=.142+.029*Math.sin(i*2.8);
      for(let j=0;j<=34;j++){
        const u=j/34, wave=8.7*u+a-3.81*t;
        const sweep=(.075+.175*throttle+(boost?.084:0))*u*u;
        const bend=u*(.044*Math.sin(wave)+.021*Math.sin(1.81*wave+t));
        tentacles.paths[i][j].set(
          x*bell.scale.x*(1-u*.25)+bend,
          bell.position.y+y*bell.scale.y-u*length*(1-.38*throttle)+.011*u*Math.cos(wave),
          z*bell.scale.z*(1-u*.17)+sweep+u*.022*Math.sin(wave+1)
        );
      }
    }
    tentacles.rebuild(width);
  };
}

// A clipped swept planform with chamfered upper and lower surfaces.
function armour(b,color,outline,y,depth,bevel=.002,kind='paint'){
  const plan=new THREE.Shape();
  outline.forEach(([x,z],i)=>i?plan.lineTo(x,-z):plan.moveTo(x,-z));
  plan.closePath();
  const g=new THREE.ExtrudeGeometry(plan,{depth,bevelEnabled:bevel>0,bevelSegments:1,bevelThickness:bevel,bevelSize:bevel});
  b.use(kind,color,g,[0,y,0],[-Math.PI/2,0,0]);
}

function redline(parent,skin){
  const frame=joint(parent,0,.306,0), hull=batch(frame),wingJoints=[],fires=[];
  const red=luminous(0xff122b,2.36), white=luminous(0xffd4b0,2.22);
  armour(hull,skin.secondary,[[0,-.277],[.09,-.1],[.108,.09],[.061,.218],[-.061,.218],[-.108,.09],[-.09,-.1]],-.012,.041,.006);
  armour(hull,skin.primary,[[0,-.295],[.047,-.161],[.066,.115],[0,.185],[-.066,.115],[-.047,-.161]],.025,.026,.005);
  // Smoked cockpit and titanium spine.
  const cockpit=new THREE.SphereGeometry(1,24,12,0,TAU,0,Math.PI/2).scale(.044,.043,.105);
  hull.use('metal',0x243350,cockpit,[0,.055,-.042]);
  hull.line(ivory,[0,.057,-.264],[0,.057,-.148],.0026,'metal');
  for(const s of sides){
    const x=s*.076;
    hull.line(red,[s*.013,.044,-.243],[s*.077,.044,-.08],.0038);
    hull.line(titanium,[s*.036,.061,-.121],[s*.039,.061,.048],.004,'metal');
    hull.drum(skin.secondary,[x,.042,.099],.043,.214,.034,16,'metal',[Math.PI/2,0,0]);
    hull.drum(graphite,[x,.042,-.016],.033,.043,.026,16,'metal',[Math.PI/2,0,0]);
    hull.ring(red,[x,.042,-.037],.026,.0028,'light',[0,0,0]);
    for(let i=0;i<4;i++){
      hull.block(i===3?skin.trim:skin.primary,[x,.084,.031*i+.011],.041,.008,.017,[.19,0,0]);
    }
    for(const [z,r,c] of [[.163,.045,titanium],[.178,.043,skin.primary],[.196,.046,graphite],[.212,.04,titanium]]){
      hull.drum(c,[x,.042,z],r,.018,r+.003,16,'metal',[Math.PI/2,0,0]);
    }
    hull.drum(graphite,[x,.042,.226],.036,.017,.041,20,'metal',[Math.PI/2,0,0]);
    hull.ring(red,[x,.042,.236],.031,.005,'light',[0,0,0]);
    hull.ring(white,[x,.042,.237],.021,.004,'light',[0,0,0]);
    hull.drum(white,[x,.042,.236],.018,.007,.015,12,'light',[Math.PI/2,0,0]);
    for(let i=0;i<12;i++){
      const a=i*TAU/12;
      hull.block(titanium,[x+.039*Math.cos(a),.042+.039*Math.sin(a),.22],.006,.011,.033,[0,0,a],'metal');
    }
    const flame=joint(frame,x,.042,.237);
    for(const [radius,length,col,opacity] of [[.026,.121,0xff1524,.46],[.017,.084,0xff7425,.78],[.011,.061,0xfff9cb,.94]]){
      const g=new THREE.ConeGeometry(radius,length,15,1,true).rotateX(Math.PI/2).translate(0,0,length*.5);
      surface(flame,g,new THREE.MeshBasicMaterial({color:luminous(col,1.6),transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending}));
    }
    fires.push(flame);
    const wing=joint(frame,s*.077,.016,-.044), b=batch(wing);
    wingJoints.push(wing);
    const mirror=pts=>pts.map(([a,z])=>[a*s,z]);
    armour(b,skin.secondary,mirror([[0,-.058],[.299,.113],[.316,.162],[.093,.137],[.021,.171],[-.019,.086]]),0,.018,.003);
    armour(b,skin.primary,mirror([[.014,-.051],[.281,.114],[.208,.108],[.027,.069]]),.018,.009);
    armour(b,skin.trim,mirror([[.106,.059],[.229,.118],[.199,.114],[.083,.064]]),.028,.002,.0007);
    armour(b,skin.primary,mirror([[.042,.093],[.208,.124],[.099,.128],[.042,.154]]),.018,.007,.001);
    b.line(red,[s*.013,.013,-.061],[s*.296,.013,.109],.0043);
    b.line(red,[s*.245,.024,.148],[s*.316,.024,.16],.003);
    b.drum(graphite,[0,.03,0],.033,.022,.036);
    b.ring(red,[0,.042,0],.024,.0031);
    b.drum(titanium,[0,.046,0],.016,.009,.016,6);
    b.finish();
    // Twin outward-canted vertical stabilisers, with a bright trailing edge.
    const fin=joint(frame,s*.069,.075,.063);
    fin.rotation.z=-s*.46;
    const finParts=batch(fin);
    const poly=new THREE.Shape();
    poly.moveTo(0,0);poly.lineTo(.093,.125);poly.lineTo(.136,.135);poly.lineTo(.137,.01);poly.closePath();
    const geo=new THREE.ExtrudeGeometry(poly,{depth:.009,bevelThickness:.0015,bevelSize:.001,bevelSegments:1});
    finParts.use('paint',skin.primary,geo,[.0045,0,0],[0,-Math.PI/2,0]);
    finParts.line(red,[0,.133,.137],[0,.019,.137],.003);
    finParts.line(ivory,[s*.006,.097,.074],[s*.006,.097,.136],.004,'paint');
    finParts.line(graphite,[s*.006,.081,.061],[s*.006,.081,.136],.006,'paint');
    finParts.finish();
  }
  hull.finish();
  let sweep=0;
  return (t,dt,throttle,boost)=>{
    sweep+=((boost?1:.27*throttle)-sweep)*(1-Math.exp(-dt*5.8));
    for(let j=0;j<2;j++){
      const s=sides[j];
      wingJoints[j].rotation.set(0,-s*(.075+.56*sweep+.049*Math.sin(t*1.89)),s*(.095+.22*sweep),'YXZ');
      fires[j].scale.z=(.32+.79*throttle+1.12*sweep)*(.96+.09*Math.sin(47*t+j));
    }
  };
}

const assemblies={void:singularity,ice:glacier,volt:tesla,medusa:moonJelly,nova:redline};
export function buildFuture(root,skin){
  const factory=assemblies[skin.id];
  if(!factory)return ()=>{};
  const mount=joint(root,0,0,0);
  mount.name='NF70 · '+skin.id;
  carrier(mount,skin);
  const animate=factory(mount,skin);
  animate(0,0,.06,false);
  return animate;
}
