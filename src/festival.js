import * as T from 'three'
// Lantern-gold and peacock-blue chrysanthemums. One instanced point cloud,
// four seconds of radial expansion and gravity with staggered streak samples.
export class Festival {
 constructor(scene){
   const p=[],delay=[],ink=[]
   for(let i=0;i<288;i++){
     const h=(i+.5)/144-1,az=i*2.399963,s=Math.sqrt(1-h*h)
     const v=new T.Vector3(Math.cos(az)*s,h,Math.sin(az)*s).multiplyScalar((i%3===0?17:30)*(1+.12*Math.sin(i*108)))
     const col=new T.Color(i%3===0?0x33e5ff:i%5===0?0xff803b:0xffd663)
     for(let j=0;j<10;j++){p.push(v.x,v.y,v.z);delay.push(j*.027);ink.push(...col.toArray())}
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.setAttribute('delay',new T.Float32BufferAttribute(delay,1))
   g.setAttribute('tint',new T.Float32BufferAttribute(ink,3))
   this.bursts=[0,1,2].map(()=>{
     const material=new T.ShaderMaterial({
       transparent:true,depthWrite:false,blending:T.AdditiveBlending,
       uniforms:{age:{value:6}},
       vertexShader:`
        uniform float age;
        attribute float delay;
        attribute vec3 tint;
        varying vec3 v;
        void main(){
          float t=max(0.,age-delay);
          vec3 at=position*(1.-exp(-t*1.7))-vec3(0.,2.8*t*t,0.);
          vec4 p=modelViewMatrix*vec4(at,1.);
          gl_Position=projectionMatrix*p;
          float flicker=.84+.16*sin(position.y*57.+t*24.);
          gl_PointSize=clamp(960./max(1.,-p.z),1.,5.)*(1.-delay*2.56);
          v=tint*flicker*2.85*(1.-smoothstep(.72,2.71,t))*(1.-delay*3.92)*step(.01,t);
        }`,
       fragmentShader:`varying vec3 v;void main(){gl_FragColor=vec4(v,1.-smoothstep(.05,.49,distance(gl_PointCoord,vec2(.5))));}`
     })
     const x=new T.Points(g,material);x.visible=false;x.frustumCulled=false;scene.add(x);return x
   })
   this.last=-30
 }
 update(now,flight,enable){
   const ceremony=flight.free&&now-this.last>18&&flight.time>8
   const chain=!flight.free&&flight.combo>=10&&flight.combo!==this.fired&&flight.combo%10===0&&now-this.last>5
   if(enable&&(ceremony||chain)){
     this.fired=flight.combo;this.last=now
     this.bursts.forEach((x,i)=>{
       const dz=200+i*42,dx=(i-1)*69
       x.position.set(flight.p.x-Math.sin(flight.yaw)*dz+Math.cos(flight.yaw)*dx,flight.p.y+62+i*15,flight.p.z-Math.cos(flight.yaw)*dz-Math.sin(flight.yaw)*dx)
     })
   }
   if(!enable&&flight.time===0){this.fired=0;this.last=-30}
   this.bursts.forEach((x,i)=>{
     const age=now-this.last-i*.45
     x.visible=enable&&age>=0&&age<3
     x.material.uniforms.age.value=age
   })
 }
}
