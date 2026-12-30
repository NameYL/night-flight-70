// Night Flight 70 · Outer Chengdu
// Scenery beyond the flight volume. The near edges of the four quarters are
// the next streets in the 80 × 90 m grid, just beyond the authored buildings.
import * as T from 'three';

const streetLights=[0x6acaff,0xe29cff,0xffbc74,0xff788c,0x829aff,0x99eeef];
const TAU=Math.PI*2;

const vertexShader=`
attribute vec3 params;
attribute vec3 tint;
varying vec3 p,ink,info;
varying vec2 st;
void main(){
 p=position;ink=tint;info=params;st=uv;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

const fragmentShader=`
varying vec3 p,ink,info;
varying vec2 st;
uniform float clock,wet,density,day,clipRange;
uniform vec3 air;
float hash(vec2 q){
 vec3 a=fract(q.xyx*vec3(.1031,.0937,.0973));
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
float strip(float x,float halfWidth,float filterWidth){
 return 1.-smoothstep(halfWidth-filterWidth,halfWidth+filterWidth,x);
}
vec3 roads(vec2 xz,float footprint){
 float end=max(0.,max(xz.y-670.,-1850.-xz.y));
 float bend=mix(1.,-1.,step(0.,xz.y))*(.62*end*end/(end+535.));
 float bank=abs(xz.x-bend)-(52.+5.*sin(.015*end));
 float dash=abs(fract((xz.y+abs(xz.x-bend)*.16)/18.)-.5);
 float edge=max(.21,footprint*.28);
 vec2 offset=mod(xz+vec2(40.,50.),vec2(80.,90.))-vec2(40.,45.);
 vec2 grid=abs(offset);
 float street=min(grid.x,grid.y);
 float phase=grid.x<grid.y?xz.y:xz.x;
 float lamps=abs(mod(phase+6.,22.)-11.);
 float pool=length(vec2(street-6.9,lamps*.61));
 float path=strip(abs(street-2.2),.23,edge);
 float crosswalk=strip(abs(street-5.),.12,edge);
 float head=strip(abs(street-3.8),.81,edge);
 float direction=grid.x<grid.y?sign(offset.x):-sign(offset.y);
 float lane=grid.x<grid.y?xz.x-offset.x:xz.y-offset.y;
 float block=hash(vec2(floor(lane+.5),direction));
 float spacing=29.+block*28.;
 float car=strip(abs(mod(phase+(9.+block*7.)*clock*direction+191.*block,spacing)-.5*spacing),1.85,edge);
 vec3 asphalt=vec3(.012,.019,.042);
 vec3 light=mix(vec3(.32,.51,.77),vec3(1.,.37,.079),smoothstep(.05,.18,block));
 vec3 col=asphalt+vec3(.035,.045,.057)*(path+crosswalk)+light*(.17*exp(-.24*pool)+.44*strip(pool,.76,edge));
 col+=head*car*mix(vec3(.7,.91,1.37),vec3(1.,.083,.012),step(0.,direction));
 col*=1.-.58*smoothstep(7.,14.,street);
 if(end>0.&&bank<26.){
   float lamplight=exp(-dash*12.);
   vec3 lamp=vec3(1.,.51,.136);
   vec3 quay=asphalt+lamp*(.19*lamplight+.39*strip(abs(bank-1.3),.7,edge));
   quay+=lamp*lamplight*strip(abs(bank-4.),1.88,edge);
   quay+=lamp*.068*strip(abs(bank-11.),.57,edge);
   float slope=hash(floor(xz*vec2(.66,1.32)));
   vec3 stream=vec3(.003,.011,.031)+lamp*exp(-abs(bank)*.13)*(.064+.51*lamplight*slope);
   vec2 beams=vec2(.14,.83)*.79;
   stream+=vec3(.015,.026,.049)*(.51+.44*sin(dot(xz,beams)+.92*clock))*slope;
   col=mix(col,mix(stream,quay,smoothstep(-edge,edge,bank)),1.-smoothstep(14.,25.,bank));
 }
 return col;
}
vec3 tower(float seed,float extent){
 float tier=fract(seed*9.79);
 float fringe=fract(seed*4.16);
 vec2 gap=vec2(2.79+tier*1.68,3.84+fringe*.66);
 vec2 v=st/gap;
 vec2 cell=floor(v)+floor(seed*300.);
 float row=hash(vec2(cell.y,seed*8.));
 float windowId=hash(vec2(cell.x,cell.y));
 float pod=hash(vec2(floor(cell.x*.26),cell.y));
 float face=.66+.34*fract(seed*3.32);
 vec2 pane=abs(fract(v)-.5);
 vec2 aa=clamp(.51*fwidth(v),vec2(.006),vec2(.48));
 vec2 frame=1.-smoothstep(vec2(.332,.255)-aa,vec2(.332,.255)+aa,pane);
 float lit=smoothstep(.45,.68,.37*row+.42*pod+.21*windowId);
 float light=frame.x*frame.y*lit;
 float shade=(.67+.33*fract(v.y))*(.83+.17*step(.07,pane.x));
 float bright=fract(seed*11.35);
 vec3 lamp=mix(vec3(.34,.55,.97),vec3(1.,.55,.233),smoothstep(.37,.68,bright));
 float bay=tier<.38?1.05:.67;
 vec3 glass=mix(vec3(.011,.014,.039),vec3(.022,.042,.083),tier);
 vec3 base=glass*face+lamp*light*(.25+.68*windowId)*bay*shade;
 float edge=max(.08,.47*fwidth(st.y));
 float crown=strip(abs(st.y-extent+.97),.41,edge);
 float fins=tier>.84?strip(abs(fract(st.x*.0625)-.5),.017,max(.002,aa.x*.14)):0.;
 float spandrel=strip(abs(fract(v.y)-.013),.037,max(.01,aa.y*.82));
 float mullion=strip(abs(fract(v.x)-.5),.026,max(.01,aa.x*.85));
 base+=vec3(.012,.016,.022)*(spandrel+mullion);
 float retail=(1.-smoothstep(7.,11.,p.y))*frame.x*frame.y;
 base+=retail*mix(vec3(1.21,.53,.18),vec3(.26,.95,1.21),pod)*(.32+.64*windowId);
 float led=tier>.73?strip(abs(mod(st.y+7.,18.)-9.),.23,edge):0.;
 base+=ink*(crown+fins*.39+.42*led)*(.62+bright*.62);
 base+=mix(vec3(.004,.006,.019),vec3(.065,.016,.009),day)*smoothstep(7.,105.,p.y);
 return base;
}
void main(){
 float d=distance(p,cameraPosition);
 float high=smoothstep(48.,163.,abs(cameraPosition.y));
 float thin=mix(.98,.672,high);
 float extinction=d*density*thin;
 float visible=exp(-extinction*extinction)*(1.-smoothstep(.71*clipRange,clipRange,d));
 vec3 col=ink;
 if(visible<.001){
   col=air;
 }else if(info.x<.5){
   col=roads(p.xz,max(length(dFdx(p)),length(dFdy(p))));
 }else if(info.x<1.5){
   col=tower(info.y,info.z);
 }else if(info.x<2.5){
   vec2 tile=abs(fract(p.xz*.07)-.5);
   float detail=step(.37,tile.x)*step(.12,tile.y);
   float vent=smoothstep(.28,.39,abs(fract(p.z*.79)-.5))*detail;
   col*=.79+.36*detail+.42*vent;
 }else if(info.x>3.5){
   col*=.43+.57*smoothstep(.71,.98,sin(clock*4.6+info.y*23.));
 }
 col=mix(air,col,visible);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`;

// The architecture, bridge strings and pavement all share one shader.
// params.x selects ground, windows, roof, steady light or rooftop beacon.
class Quarter {
 constructor(){this.xyz=[];this.uv=[];this.tint=[];this.data=[];this.index=[];}
 face(a,b,c,d,color,kind,seed=0,h=0,w=0){
   const n=this.xyz.length/3;
   this.xyz.push(...a,...b,...c,...d);
   this.uv.push(0,0,w,0,w,h,0,h);
   for(let j=0;j<4;j++){
     this.tint.push(color.r,color.g,color.b);
     this.data.push(kind,seed,h);
   }
   this.index.push(n,n+1,n+2,n,n+2,n+3);
 }
 ground(l,r,f,b){
   this.face([l,3.18,f],[r,3.18,f],[r,3.18,b],[l,3.18,b],new T.Color(),0);
 }
 // Tiered silhouette, optional chamfered corners and tapered glass walls.
 building(x,z,y,w,d,h,seed,color,shape=0,taper=1,kind=1){
   const W=w/2,D=d/2,k=shape*Math.min(W,D);
   const outline=shape>0?
    [[-W+k,D],[W-k,D],[W,D-k],[W,-D+k],[W-k,-D],[-W+k,-D],[-W,-D+k],[-W,D-k]]:
    [[-W,D],[W,D],[W,-D],[-W,-D]];
   const N=outline.length;
   const foot=outline.map(([u,v])=>[x+u,y,z+v]);
   const top=outline.map(([u,v])=>[x+u*taper,y+h,z+v*taper]);
   for(let i=0;i<N;i++){
     const j=(i+1)%N;
     const span=Math.hypot(foot[i][0]-foot[j][0],foot[i][2]-foot[j][2]);
     this.face(foot[i],foot[j],top[j],top[i],color,kind,seed+i*.022,h,span);
   }
   const cap=kind===1?new T.Color(0x283550):color;
   for(let i=1;i<N-2;i+=2)this.face(top[0],top[i],top[i+1],top[i+2],cap,kind===1?2:kind,seed);
 }
 stroke(a,b,r,color,kind=3){
   const v=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
   const u=new T.Vector3(0,1,0);
   if(Math.abs(v.y)>.94)u.set(1,0,0);
   u.cross(v).normalize().multiplyScalar(r);
   const w=u.clone().cross(v);
   for(const offset of [u,w]) {
     const at=(p,s)=>[p[0]+offset.x*s,p[1]+offset.y*s,p[2]+offset.z*s];
     this.face(at(a,-1),at(b,-1),at(b,1),at(a,1),color,kind);
   }
 }
 finish(scene,material,name){
   const g=new T.BufferGeometry();
   for(const [n,data,k] of [['position',this.xyz,3],['uv',this.uv,2],['tint',this.tint,3],['params',this.data,3]])
     g.setAttribute(n,new T.Float32BufferAttribute(data,k));
   g.setIndex(this.index);g.computeBoundingBox();g.computeBoundingSphere();
   const m=new T.Mesh(g,material);m.matrixAutoUpdate=false;m.name=name;
   scene.add(m);return m;
 }
}

function neighbourhood(b,x,z,random) {
 const delta=Math.max(Math.abs(x)-720,-1625-z,z-535);
 const far=delta>485;
 const band=.5+.5*Math.sin(.0051*x+.0043*z+1.3)*Math.cos(.0093*x-.0035*z);
 const towers=band>.57&&random()>.41;
 const h=14+Math.floor(9*random()+band*8+(towers?random()*17:0))*4;
 const c=new T.Color(streetLights[Math.floor(random()*streetLights.length)]).multiplyScalar(.38+.56*random());
 const seed=random();
 const side=random()>.5?1:-1;
 const w=33+random()*22,d=30+random()*26;
 const shape=random()>.51?.19+random()*.42:0;
 x+=side*3.6*Math.sin(x*1.4); z+=Math.cos(z*1.7)*4;
 if(!far&&seed<.24){
   // Twin slab apartments emerge from a low shopping arcade.
   b.building(x,z,3,58,62,11,seed,c);
   for(const s of [-1,1]) b.building(x+s*14,z,14,19,d,h*(s===side?1:.7),seed,c);
 }else if(!far&&seed<.58){
   const tall=towers?h+21:h;
   b.building(x,z,3,w,d,tall,seed,c,shape,.89);
   b.building(x,z,tall+3,w*.66,d*.58,9+random()*9,seed,c,0,.74);
   b.building(x+side*12,z+18,3,31,25,15,seed+.52,c);
 }else{
   b.building(x,z,3,w,d,h,seed,c,far?0:shape,towers?.79:1);
   if(!far)b.building(x+side*4,z,h+3,w*.31,d*.38,3.5,seed,new T.Color(0x374866),0,1,2);
 }
 if(towers&&!far&&seed>.64){
   b.stroke([x,h+4,z],[x,h+14,z],.51,new T.Color(0x46516d),2);
   b.building(x,z,h+13,1.75,1.75,1.5,seed,new T.Color(0xff4237).multiplyScalar(2.3),0,1,4);
 }
}

// Two shallow-lit arches conceal the transition from the real planar mirror
// to the meandering continuation of the river beyond the reachable area.
function edgeBridge(b,z,sign){
 const sandstone=new T.Color(0x454865),deck=new T.Color(0x30374b);
 const stripe=new T.Color(sign===1?0xff9f52:0x58ccef).multiplyScalar(1.3);
 const lamp=new T.Color(0xffc775).multiplyScalar(1.85);
 b.building(0,z,11.75,166,17,2,0,deck,0,1,2);
 for(const s of [-1,1]){
   const f=z+s*8;
   b.stroke([-84,13.86,f+s*.65],[84,13.86,f+s*.65],.41,stripe);
   b.stroke([-84,14.55,f],[84,14.55,f],.11,lamp);
   b.building(s*44,z,-1,5,16,13,.5,sandstone,0,1,2);
   const a=x=>[x,14+15.5*(1-(x/44)**2),f];
   for(let x=-44;x<44;x+=4){
     b.stroke(a(x),a(x+4),.77,sandstone,2);
     b.stroke([x,a(x)[1]+.88,f+s*.64],[x+4,a(x+4)[1]+.88,f+s*.64],.47,stripe);
     b.stroke([x,14,f],a(x),.235,lamp);
   }
   for(let x=-72;x<=72;x+=18){
     b.stroke([x,13.5,f],[x,18.5,f],.16,sandstone,2);
     b.building(x,f,18.5,1.08,.96,.7,.5,lamp,0,1,3);
   }
   b.building(s*78,z,3,5,15,9,.5,sandstone,0,1,2);
   b.face([s*83,13.74,z-8.5],[s*164,3.33,z-8.5],[s*164,3.33,z+8.5],[s*83,13.74,z+8.5],deck,2);
   for(const d of [-1,1]){
     const q=z+d*8.5;
     b.face([s*83,13.74,q],[s*164,3.33,q],[s*164,3.03,q],[s*83,3.03,q],sandstone,2);
     b.stroke([s*83,13.87,q],[s*164,3.41,q],.23,stripe);
     b.stroke([s*83,14.64,q],[s*164,4.18,q],.12,lamp);
     b.stroke([0,13.82,z+d*.31],[s*83,13.82,z+d*.31],.083,lamp);
     b.stroke([s*83,13.82,z+d*.31],[s*164,3.4,z+d*.31],.079,lamp);
   }
 }
}

// Complete the elevated road with illuminated ramps rather than ending the
// elevated deck against a flat texture at the edge of the active car lanes.
function motorwayRamp(b,x,z,direction){
 const end=z+direction*161;
 const side=new T.Color(0x414e6c),strip=new T.Color(0x8ddafe);
 b.face([x-9.5,15.45,z],[x+9.5,15.45,z],[x+9.5,3.21,end],[x-9.5,3.21,end],side,0);
 for(const s of [-1,1]){
    const X=x+9.51*s;
    b.face([X,15.45,z],[X,3.21,end],[X,2.9,end],[X,13,z],side,2);
    b.stroke([X,15.66,z],[X,3.47,end],.225,strip);
    b.stroke([X,16.39,z],[X,4.19,end],.13,side,2);
    for(let i=0;i<4;i++){
      const Z=z+direction*(12+38*i);
      const h=12.4-i*2.95;
      b.building(x+s*6,Z,3,1.67,3,h-2.7,.7,side,0,1,2);
    }
 }
}

function cloudBanks(scene,random,uniforms) {
 const xyz=[],params=[],uv=[],idx=[];
 // Thin, horizontally stretched wisps sit between distant clusters. Their
 // lower edge dissolves before the pilot can get close to a band.
 for(let j=0;j<30;j++){
   const a=j*TAU/30,dist=580+random()*695;
   const x=Math.cos(a)*dist,z=Math.sin(a)*dist*1.47-550;
   const y=53+random()*81,w=277+random()*322,h=22+random()*56;
   const n=xyz.length/3;
   for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     xyz.push(x,y,z);uv.push(u,v);params.push(w,h,j);
   }
   idx.push(n,n+1,n+2,n,n+2,n+3);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('params',new T.Float32BufferAttribute(params,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
 const mat=new T.ShaderMaterial({
   depthWrite:false,transparent:true,uniforms,
   vertexShader:`
    attribute vec3 params;
    varying vec3 coord;
    varying float visible;
    void main(){
      vec3 ray=cameraPosition-position;
      float dist=length(ray);
      visible=smoothstep(239.,612.,dist)*(1.-smoothstep(1080.,1720.,dist))*smoothstep(45.,135.,cameraPosition.y);
      vec2 horizon=vec2(ray.z,-ray.x)/max(.1,length(ray.xz));
      vec3 loc=position+vec3(horizon.x*params.x*uv.x,params.y*uv.y,horizon.y*params.x*uv.x);
      vec4 v=modelViewMatrix*vec4(loc,1.);
      gl_Position=projectionMatrix*v;
      coord=vec3(uv,params.z);
    }`,
   fragmentShader:`
    varying vec3 coord;
    varying float visible;
    uniform float clock,day,wet;
    uniform vec3 air;
    float hash(vec2 p){
      vec3 a=fract(p.xyx*vec3(.128,.129,.1031));
      a+=dot(a,a.zxy+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float cell(vec2 q){
      vec2 i=floor(q),u=fract(q);u=u*u*(3.-2.*u);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
    }
    void main(){
      vec2 q=coord.xy*vec2(5.,2.6)+coord.z*7.-clock*vec2(.025,.003);
      float density=cell(q)*.55+cell(q*2.4)*.3+cell(q*6.1)*.15;
      float edge=max(0.,1.-dot(coord.xy,coord.xy));
      float alpha=smoothstep(.27,.76,density)*edge*edge*visible;
      vec3 light=mix(vec3(.255,.298,.476),vec3(.72,.338,.22),day);
      gl_FragColor=vec4(mix(light,air,.33),alpha*(.26+.12*wet));
      #include <colorspace_fragment>
    }`
 });
 const cloud=new T.Mesh(g,mat);cloud.name='天际 · 云带';
 cloud.frustumCulled=false;cloud.matrixAutoUpdate=false;scene.add(cloud);
 return cloud;
}

export function createHorizon(scene){
 let seed=17021;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 const uniforms={
   clipRange:{value:1800},clock:{value:0},day:{value:0},wet:{value:0},air:{value:scene.fog?.color||new T.Color(0x58558b)},density:{value:.00166}
 };
 const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,side:T.DoubleSide});
 const ground=new Quarter();
 for(const s of [-1,1]){
   motorwayRamp(ground,240*s,-1835,-1);
   motorwayRamp(ground,240*s,685,1);
   ground.ground(720*s,3200*s,2700,-3850);
   ground.ground(70*s,720*s,-1625,-3850);
   ground.ground(70*s,720*s,2700,535);
 }
 ground.ground(-70,70,-1850,-3850);
 ground.ground(-70,70,2700,670);
 edgeBridge(ground,-1850,-1);
 edgeBridge(ground,670,1);
 ground.finish(scene,material,'天际 · 灯河');
 // Sort each district's triangles by outward street row. The visible
 // prefix is selected once per frame, without streaming instance data.
 const sectors=Array.from({length:4},()=>({geometry:new Quarter(),rows:new Map()}));
 for(const s of [-1,1])for(let i=-1;i<23;i++)for(let j=-31;j<19;j++){
   const north=j<-18,south=j>5;
   if(i<8&&!south&&!north)continue;
   const x=(120+80*i)*s,z=40+90*j;
   const edge=Math.max(0,z-670,-1850-z);
   const bend=(z<0?1:-1)*(.62*edge*edge/(edge+535));
   if((i===-1||edge>0)&&Math.abs(x-bend)<100)continue;
   if((Math.abs(z-670)<40 || Math.abs(z+1850)<40)&&Math.abs(x)<178)continue;
   const n=north?0:south?1:s<0?2:3;
   const {geometry,rows}=sectors[n];
   const offset=north?-1625-z:south?z-535:Math.abs(x)-720;
   const from=geometry.index.length;
   neighbourhood(geometry,x,z,random);
   if(!rows.has(offset))rows.set(offset,[]);
   rows.get(offset).push(...geometry.index.slice(from));
 }
 const blocks=sectors.map(({geometry,rows},i)=>{
   geometry.index=[];
   const lod=[];
   for(const offset of [...rows.keys()].sort((a,b)=>a-b)){
      geometry.index.push(...rows.get(offset));
      lod.push([offset-39,geometry.index.length]);
   }
   return {mesh:geometry.finish(scene,material,'天际 · 远城 '+i),lod};
 });
 const banks=cloudBanks(scene,random,uniforms);
 return {
   update(t,dt,cam,weather,quality,sky){
     uniforms.clock.value=t;
     uniforms.day.value=sky?sky.dusk+sky.mist*.48:weather==='dusk'?1:weather==='mist'?.48:0;
     uniforms.wet.value=sky?sky.rain+sky.mist*.46:weather==='rain'?1:weather==='mist'?.46:0;
     uniforms.density.value=scene.fog?.density||.00166;
     const eye=cam.position;
     banks.visible=quality!=='low'&&eye.y>50;
     const thin=.98-.3*T.MathUtils.smoothstep(eye.y,48,163);
     const range=Math.min(quality==='low'?1340:1940,2.1/(thin*uniforms.density.value));
     uniforms.clipRange.value=range;
     const inset=[eye.z+1625,535-eye.z,eye.x+720,720-eye.x];
     for(let i=0;i<blocks.length;i++){
       const {mesh,lod}=blocks[i];
       let count=0;
       for(const [offset,end] of lod){
         if(inset[i]+offset>=range)break;
         count=end;
       }
       mesh.visible=count>0;
       mesh.geometry.setDrawRange(0,count);
     }
   }
 };
}
