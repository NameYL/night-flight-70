// The alumni hall, lotus pool and trellis are inspired by archival photos
// of the one-storey building and by alumni descriptions of its garden.
import * as T from 'three'
import {pave} from './tangPaths.js'
import {shadowGLSL} from './campusLight.js'
import {light,ink,stone,paper,rng} from './campusKit.js'
import {stair,seat} from './campusLife.js'
import {wood,faces,cream,base,sash,plaque,doubleDoor} from './tangArchitecture.js'

const pi=Math.PI,tau=2*pi
const x=-13,z=-247
function rippleSurface(k){
 // Just one small oval pool. Keep it local to this garden so looking down
 // the railway never requires a second render pass for reflections.
 const m=new T.ShaderMaterial({
   uniforms:k.rig.u,
   vertexShader:`
    varying vec3 at;
    varying vec2 p;
    void main(){
      at=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      p=position.xz;
      gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
    }`,
   fragmentShader:`
    ${shadowGLSL}
    uniform float time;
    varying vec3 at;
    varying vec2 p;
    void main(){
      float t=time*(1.+.53*wet);
      vec3 eye=cameraPosition-at;
      float range=length(eye);
      eye/=max(.01,range);
      vec2 pool=p*vec2(18.4,13.3);
      vec2 lamp=pool+vec2(5.,0.);
      float d=length(lamp);
      float n=.27*sin(d*6.4-t*2.7)/(1.+d*.8);
      n+=.12*sin(at.z*5.4+sin(at.x*2.1-t*.74)*2.1-t);
      n+=wet*.054*sin(18.*at.x+7.*sin(19.*at.z+t)+t*2.6);
      float edge=1.-smoothstep(.57,1.,length(p));
      float sheen=pow(max(1.-abs(eye.y),0.),3.);
      // At grazing angles the broken reflections of the reading room
      // and trellis take over from the dark green water.
      vec3 ray=vec3(-eye.x+n*.53,eye.y+n*.4,-eye.z+n*.23);
      vec3 sky=firmament(normalize(ray));
      vec3 c=mix(vec3(.014,.058,.061),sky,.11+.37*sheen+.22*n);
      if(ray.z<-.25){
        vec2 facade=vec2(pool.x,0.)+ray.xy*((-34.5-pool.y)/ray.z);
        float X=abs(facade.x);
        float h=mix(9.6,8.1,smoothstep(11.,14.,X));
        float fronts=(1.-smoothstep(25.9,27.8,X))*(1.-smoothstep(h-.4,h+.4,facade.y));
        float windowX=abs(fract(facade.x/4.19+.5)-.5);
        float lightY=smoothstep(1.63,2.24,facade.y)*(1.-smoothstep(5.72,6.45,facade.y));
        float pane=lightY*(1.-smoothstep(.28,.35,windowX));
        vec3 wall=mix(vec3(.15,.113,.077)*(.53+.5*dusk),vec3(.44,.259,.081),pane);
        c=mix(c,wall,fronts*sheen*.87);
      }
      float bridge=1.-smoothstep(1.87,3.19,abs(pool.x-11.72+n*.82));
      c*=1.-bridge*.64;
      // Project the pedestal lamp along the view, with a glint that
      // narrows and moves closer to its base as the camera rises.
      vec2 along=eye.xz/max(length(eye.xz),.001);
      float side=abs(dot(lamp,vec2(along.y,-along.x))+n*7.);
      float span=clamp(2.85/max(.16,abs(eye.y)),2.,14.);
      float fore=dot(lamp,along);
      float flare=(1.-smoothstep(.34,2.68,side))*(1.-smoothstep(.04,span+3.,abs(fore-span*.49)));
      flare*=smoothstep(-3.7,.75,fore);
      c+=vec3(.98,.55,.18)*flare*(.67+sin(at.z*9.+6.*n)*.24);
      c*=.44+.42*edge;
      gl_FragColor=vec4(fogged(c,range),1.);
    }`
 })
 k.geos.lotusPool=new T.CircleGeometry(1,72).rotateX(-pi/2)
 k.materials.lotusWater=m
 k.stamp('lotusPool','lotusWater',x,.21,z,18.4,1,13.3,0xffffff)
}
function pond(k){
 rippleSurface(k)
 const r=rng(1935)
 const edge=(i,y)=>[x+18.31*Math.sin(tau*i/64),y,z+13.21*Math.cos(tau*i/64)]
 for(let i=0;i<64;i++){
   k.path(edge(i,.22),edge(i+1,.22),.88,.62,base)
   k.path(edge(i,.56),edge(i+1,.56),.94,.17,cream)
   if(i%4===0&&Math.abs(edge(i,0)[0]-x-11.72)>2.75){
     k.box(...edge(i,.88),.47,.78,.49,stone)
     k.post(...edge(i,1.36),.21,.26,paper)
   }
   if(Math.abs(edge(i+.5,0)[0]-x-11.72)>2.76){
     for(const h of [.85,1.13])k.rod(edge(i,h),edge(i+1,h),.056,0x764a35)
   }
 }
 // Lotus rafts gather under the banks, leaving the centre reflecting.
 for(let i=0;i<86;i++){
   const a=i*.747,radius=.52+r()*.39
   const X=x+18.1*radius*Math.sin(a),Z=z+12.8*radius*Math.cos(a)
   if(Math.abs(Z-z)<2.55||Math.abs(X-x-11.72)<2.81)continue
   const size=.42+r()*.73
   k.post(X,.247+r()*.04,Z,size*.5,.042,i%2?0x42814f:0x447641)
   if(i%9)continue
   for(let j=0;j<6;j++){
     const a=j*pi/3
     k.stamp('leaf','solid',X+.16*Math.sin(a),.49,Z+.16*Math.cos(a),.227,.41,.15,j%2?0xd85376:0xf2959a,[.61,a,0,'YXZ'])
   }
   k.post(X,.49,Z,.104,.34,0xffce58)
 }
 // A lamp on a stone pedestal set into the water.
 k.disc(x-5,.37,z,2.86,.61,2.86,0x746454)
 k.post(x-5,.99,z,.71,.79,stone)
 k.post(x-5,1.48,z,.92,.19,cream)
 k.post(x-5,2.35,z,.185,1.81,ink)
 k.post(x-5,3.35,z,.55,.61,light,2.12)
 k.stamp('pine','solid',x-5,3.94,z,1.64,.71,1.64,ink)
 k.post(x-5,4.31,z,.083,.38,0xa68c57)
 k.body(x-5,1.92,z,1.33,3.89,1.34)
}
function trellis(k){
 const rand=rng(1937)
 // A stone bridge crosses the shallower eastern end of the pool.
 const X=x+11.72
 const h=i=>.36+1.61*Math.cos(pi*i/22)
 for(let i=-11;i<=11;i++){
   const Z=z+i*1.12,H=h(i)
   const pitch=Math.atan(.207*Math.sin(pi*i/22))
   k.box(X,H-.22,Z,4.45,.59,1.27,0xb29574,[pitch,0,0])
   k.body(X,H-.22,Z,4.46,.65,1.27,'bridge')
   for(const s of faces){
     const xx=X+s*1.96
     k.box(xx,H+.13,Z,.39,.28,1.28,cream,[pitch,0,0])
     if(i%2===0)k.box(xx,H+.79,Z,.27,1.44,.28,stone)
     if(i<11)k.rod([xx,H+1.42,Z],[xx,h(i+1)+1.42,Z+1.12],.079,0x6f4b34)
   }
 }
 for(let i=-2;i<=2;i++){
   const Z=z+i*4.48,baseH=h(i*4),height=5.49-baseH
   for(const s of faces){
     const xx=X+s*1.86
     wood(k,xx,baseH+height*.5,Z,.27,height,.29)
     k.rod([xx,4.17,Z],[xx-s*.94,5.43,Z],.088,0x7a5432)
     k.body(xx,baseH+height*.5,Z,.28,height,.29)
   }
   wood(k,X,5.44,Z,5.67,.33,.23)
 }
 for(const dx of [-1.82,1.82])wood(k,X+dx,5.61,z,.19,.19,20.8)
 for(let i=-12;i<=12;i++){
   const Z=z+i*.84
   wood(k,X,5.74,Z,5.64,.17,.2,0x71402d)
   for(const s of faces){
     const xx=X+s*(1.52+rand()*.95)
     const growth=.34+rand()*.81,bloom=rand()>.58
     k.stamp('plane','crown',xx,5.85+growth*.19,Z,3.12*growth,1.83,1,bloom?0x7a7526:0x496024,[-1.24,rand(),0,'YXZ'])
     k.stamp('plane','crown',xx+s*.27,5.96,Z,2.37,1.34*growth,1,bloom?0x877a27:0x63792f,[.31,pi/2,rand()*.48,'YXZ'])
     if(growth>.76){
       const xp=xx+s*.25
       k.rod([xp,5.97,Z],[xp,5.11,Z+.17],.028,0x40582d)
       for(let n=0;n<3;n++)k.stamp('leaf','solid',xp+.055*n,5.61-n*.197,Z+.103,.38-.093*n,.42,.37-.091*n,0x784c76,rand())
     }
   }
 }
 k.body(X,5.66,z,5.68,.58,20.86,'bridge')
}
function alumni(k){
 const middle=z-48
 const color=0xe3cfa8
 k.block(x,3.89,middle,53.33,7.79,17.71,color)
 k.box(x,7.82,middle,54.15,.31,18.32,cream)
 k.box(x,8.06,middle,53.81,.19,18.06,0x665849)
 k.box(x,.7,middle,53.81,1.42,18.06,base)
 k.ao(x,middle,84,39)
 for(const s of faces){
   const X=x+s*18.94
   for(let i=0;i<3;i++){
     sash(k,X-3.13+i*3.13,1.94,middle+8.94,2.91,4.12,(s===1)!==(i===0))
     sash(k,x+s*26.71,1.94,middle-4.17+i*4.16,2.73,4.12,i===2,s*pi/2)
   }
   k.box(X,6.13,middle+9.06,10.43,.29,.7,stone)
   k.box(X,1.89,middle+9.12,10.21,.24,.78,stone)
   k.hedge(X,middle+11.22,10.17,2.17,true)
 }
 for(let i=-5;i<=5;i++)sash(k,x+i*4.71,1.99,middle-8.93,3.44,4.27,i%2===0,pi)
 // Convex centre projects out from the two side wings. The eaves and
 // openings take the same angles as the curved wall at each bay.
 const R=16.85
 for(let j=-3;j<=3;j++){
   const a=j*.251,s=Math.sin(a),c=Math.cos(a)
   const X=x+R*s,Z=middle-2.01+R*c
   const slab=(r,y,w,h,d,col)=>k.box(X+s*r,y,Z+c*r,w,h,d,col,a)
   slab(-4.19,4.53,5.21,9.01,8.38,color)
   slab(-3.96,9.17,5.18,.33,8.68,stone)
   slab(-4,9.42,5.42,.18,8.87,cream)
   slab(-3.91,9.56,5.46,.12,8.71,0x776757)
   slab(.092,.72,4.29,1.39,.21,base)
   k.body(X-s*2.11,4.62,Z-c*2.11,4.11,9.42,4.31)
   if(j){
     sash(k,X+s*.06,1.85,Z+c*.06,3.01,4.23,j%2!==0,a)
     slab(.16,1.81,3.47,.18,.47,stone)
     slab(.17,6.34,3.47,.48,.39,paper)
   }else{
     doubleDoor(k,X,Z+.14,1.22,3.58,5.02)
     plaque(k,'校友厅',X,7.42,Z+.26,4.42,1.24)
   }
   const b=a+.1255
   const px=x+(R+.19)*Math.sin(b),pz=middle-2.01+(R+.19)*Math.cos(b)
   k.box(px,4.72,pz,.27,8.23,.39,cream,b)
 }
 k.box(x,.57,middle+15.03,22,1.25,4.67,stone)
 stair(k,x,middle+17.62,20.4,7)
 for(const j of faces){
   k.lamp(x+11*j,middle+19.72,4,light,true)
   k.tree(x+22.08*j,middle+14.12,8.33,'gold')
   k.tree(x+15*j,middle+19.83,5.11,'pine')
 }
}

export function alumniCourt(k){
 alumni(k)
 pond(k)
 trellis(k)
 pave(k,x,-268.6,63.32,7.96)
 pave(k,x,-227.61,64.42,6)
 pave(k,x+11.72,-263.74,4.31,9.87)
 pave(k,x+11.72,-230.44,4.31,9.54)
 const r=rng(1946)
 for(const s of faces){
   pave(k,x+s*29.91,z,5.3,41.43)
   for(let i=0;i<4;i++){
     k.hedge(x+s*24.63,z-13.31+i*9.18,2.43,6.89,i%2===1)
     k.lamp(x+s*27.17,z-15+i*10,3.64,light,true)
   }
   k.tree(x+s*18.55,z+8.61,7.56,'willow')
   k.tree(x+s*17.47,z-10.39,8.27,'gold')
   for(const j of [-1,0,1]){
     seat(k,x+s*12.6+j*3.6,z+16.17,-1)
     k.tree(x+s*(33.42+r()*2.41),z+j*12.17,7.79+r(),j?'gold':'leaf')
   }
 }
}
