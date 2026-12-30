import * as T from 'three'
import {playback} from './flight.js'

const rows=[
 ['stock','原厂尾焰',0xffcc33,0xff710b,'跟随当前机身的原配灯效。',()=>true],
 ['glacier','冰川信号',0xf2feff,0x22c3ff,'两条冰蓝色回旋光带。',()=>true],
 ['moss','青竹飞叶',0xaaff72,0x22ffc1,'击败新锐对手青竹。',b=>b.badges.includes('bamboo')],
 ['sun','锦鲤流金',0xffde5a,0xff4a26,'击败精英对手锦鲤。',b=>b.badges.includes('carp')],
 ['scarlet','隼翼赤电',0xff86a7,0xff1322,'击败王牌对手夜隼。',b=>b.badges.includes('falcon')],
 ['rainbow','七色流星',0x76fff4,0xff54e6,'飞手达到 3 级。',b=>b.xp>=220],
 ['star','星夜极光',0x60ffd5,0x965bff,'在城市漫游中收集 12 枚印章。',b=>b.stamps.length>=12],
 ['rail','西岭电轨',0x72ffde,0xff9048,'自由飞行时跟随行驶的列车并飞 6 秒。',b=>!!b.transit],
 ['royal','鎏金冠冕',0xffed97,0xff5524,'在任意组别赢得锦城杯总冠军。',b=>b.titles?.length>0],
 ['silk','燕尾流苏',0xff6142,0xffd87c,'在西岭纸鸢跟随红燕飞行 6 秒。',b=>!!b.swallow]
]
export const streams=rows.map(([id,name,glow,trim,desc,test],mode)=>({id,name,glow,trim,mode,desc,test}))
export const streamFor=(id,book)=>streams.find(s=>s.id===id&&(!book||s.test(book)))||streams[0]

// The trail is reconstructed from the same timestamped samples as the replay,
// so scrubbing and practice rollbacks cannot leave an old ribbon in the air.
export function createStream(scene){
 const n=25,geom=new T.BufferGeometry(),uv=[],idx=[]
 for(let lane=0;lane<2;lane++){
   for(let i=0;i<=n;i++){
     const k=lane*2*(n+1)+i*2
     uv.push(i/n,0,i/n,1)
     if(i!==n)idx.push(k,k+1,k+2,k+2,k+1,k+3)
   }
 }
 const pos=new T.BufferAttribute(new Float32Array(uv.length/2*3),3).setUsage(T.DynamicDrawUsage)
 geom.setAttribute('position',pos)
 geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(idx)
 const u={clock:{value:0},power:{value:0},style:{value:0},first:{value:new T.Color()},end:{value:new T.Color()}}
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,uniforms:u,
   vertexShader:`varying vec2 st;
     void main(){st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 st;uniform float clock,power,style;uniform vec3 first,end;
   void main(){
     float t=st.x;float y=abs(st.y-.5)*2.;
     float line=exp(-y*y*25.)+.25*max(0.,1.-y);
     float wave=sin(26.*t-11.*clock);
     float beat=style==2.?.6+.7*step(.15,wave):style==4.?1.+.52*wave:1.;
     vec3 ink=mix(first,end,clamp(t*1.6,0.,1.));
     if(style==5.)ink=.52+.48*cos(6.283185*(t+vec3(.05,.38,.72)-clock*.3));
     if(style==6.)ink=mix(ink,vec3(.35,.72,1.7),.5+.5*wave);
     if(style==7.){
        float bars=smoothstep(.09,.15,fract(11.*t-4.*clock));
        line=.17*line+1.38*exp(-85.*(y-.42)*(y-.42))*(.18+.82*bars);
        ink=mix(first,end,smoothstep(.31,.54,y));
     }
     if(style==8.){
       float gem=pow(max(0.,cos(28.*t-9.*clock)),8.);
       ink=mix(vec3(1.,.24,.02),vec3(2.,1.25,.42),.5+.5*cos(27.*t-clock*9.));
       line=line*1.13+gem*max(0.,1.-abs(y-.61)*4.5);
     }
     if(style==9.){
       float bow=sin(t*21.-clock*7.);
       float thread=exp(-170.*pow(abs(y-.42*abs(bow)),2.));
       ink=mix(first,end,.4+.34*bow+.23*thread);
       line=.67*line+thread*1.1;
     }
     gl_FragColor=vec4(ink*2.2,(1.-t)*(1.-t)*power*line*beat);
   }`
 })
 const mesh=new T.Mesh(geom,mat);mesh.name='光迹 · 时序轨道';mesh.frustumCulled=false;mesh.visible=false
 scene.add(mesh)
 const p=new T.Vector3(),prior=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),q=new T.Quaternion(),eye=new T.Vector3()
 return {update(id,t,at,root,cam,trail,speed,boost,enabled){
   mesh.visible=!!(enabled&&id&&id!=='stock'&&speed>7&&trail?.length>2&&root.visible)
   if(!mesh.visible)return
   const spec=streamFor(id)
   u.clock.value=t;u.style.value=spec.mode
   u.first.value.set(spec.glow);u.end.value.set(spec.trim)
   u.power.value=Math.min(.95,(speed-7)*.023)*(boost?1:.64)
   for(let lane=0;lane<2;lane++){
      let stop=false
      const sign=lane?1:-1
      for(let i=0;i<=n;i++){
        const v=i/n,sample=at-.32*v
        if(!i){p.copy(root.position);q.copy(root.quaternion)}
        else if(!stop){
          if(sample<trail[0][0])stop=true
          else{
            playback(trail,sample,p,q)
            if(prior.distanceToSquared(p)>5.4)stop=true
          }
        }
        if(stop){
          const k=lane*2*(n+1)+2*i
          pos.copyAt(k,pos,k-2);pos.copyAt(k+1,pos,k-1)
          continue
        }
        const wave=t*11+v*(spec.mode===4?34:17)
        const size=.14*(1-v*.62)*(boost?1.38:1)
        const flicker=(spec.mode===2||spec.mode===6?.18:.058)*Math.sin(v*2.7)
        const delta=spec.mode===4?Math.sin(t*24+i*28)*.07:0
        a.set(sign*(.36+v*.27+flicker*Math.cos(wave)),-.052+Math.sin(wave)*flicker+delta,.33).applyQuaternion(q).add(p)
        b.subVectors(cam.position,a).cross(eye.set(0,0,1).applyQuaternion(q)).normalize().multiplyScalar(size)
        const j=lane*2*(n+1)+2*i
        pos.setXYZ(j,a.x+b.x,a.y+b.y,a.z+b.z)
        pos.setXYZ(j+1,a.x-b.x,a.y-b.y,a.z-b.z)
        prior.copy(p)
      }
   }
   pos.needsUpdate=true
 }}
}
