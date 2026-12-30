import * as T from 'three'
import {createTrophy} from './trophy.js'

const colors=[0xffda53,0xd0eaff,0xffaa68,0x80f2e4]
export function podium(hero){
 const {root,update}=createTrophy()
 const {scene,cam}=hero
 scene.add(root)
 const spark=new T.BufferGeometry(),positions=[]
 const fraction=n=>n-Math.floor(n)
 for(let i=0;i<370;i++)positions.push(fraction(i*.62717),fraction(i*.7320508),fraction(i*.110396))
 spark.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 const uniforms={t:{value:0},tint:{value:new T.Color()}}
 const glitter=new T.Points(spark,new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`uniform float t;varying float angle;varying float alpha;
   void main(){
      vec3 rnd=position;
      float clock=t*(.094+.115*rnd.z);
      float y=fract(rnd.y+clock);
      float a=6.28*(rnd.x+.4*y)+t*1.23;
      vec3 p=vec3((rnd.x-.5)*3.2+.06*cos(a),y*2.4-1.2,-1.6-1.9*rnd.z);
      angle=a+.92*sin(t*3.+rnd.y*19.);
      alpha=(.62+.37*cos(3.*angle))*sin(y*3.14)*smoothstep(.12,.78,length(p.xy));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      gl_PointSize=2.+5.5*rnd.z;
   }`,
   fragmentShader:`uniform vec3 tint;varying float angle;varying float alpha;
   void main(){
      vec2 v=gl_PointCoord-.5;
      vec2 q=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*v;
      float light=exp(-dot(q*vec2(6.,2.8),q*vec2(6.,2.8)));
      gl_FragColor=vec4(tint*1.94,light*alpha);
   }`
 }))
 glitter.frustumCulled=false
 scene.add(glitter)
 return {hide(){root.visible=glitter.visible=false},draw(t,rank,aspect,gentle){
   root.visible=true;glitter.visible=!gentle
   const narrow=aspect<1.12,width=1000*aspect
   cam.aspect=aspect;cam.setViewOffset(width,1000,narrow?0:-width*.195,narrow?238:0,width,1000)
   const clock=gentle?1.21:t
   const z=narrow?Math.max(4.1,1.95/aspect):Math.max(2.27,3.22/aspect)
   const motion=gentle?0:Math.exp(-clock*2.42)
   root.position.set(0,-.50+.012*Math.sin(clock*1.65)-motion*.42,-z-motion*.8)
   root.rotation.set(.061,Math.sin(clock*.78)*.37-motion*2.72,Math.sin(clock*1.02)*.02,'YXZ')
   update(clock,rank)
   uniforms.t.value=clock;uniforms.tint.value.setHex(colors[rank-1])
   glitter.position.z=-z+2.28
 }}
}
