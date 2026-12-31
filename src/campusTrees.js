import * as T from 'three'
import {shadowGLSL} from './campusLight.js'

// Small clumps occupy different planes in the tree. Each texture contains
// individual elliptical leaflets, depth variation and real gaps for backlight.
// The CPU image is shared across visits; texture objects are per scene.
const library=new Map(),pi=Math.PI
function makeLeafMap(style){
 if(!library.has(style)){
   const c=document.createElement('canvas')
   c.width=512;c.height=style==='fir'?768:512
   const g=c.getContext('2d')
   let t=style==='fir'?141:style==='crown'?48:83
   function r(){t=(Math.imul(t,1664525)+1013904223)>>>0;return t/4294967296}
   const gray=value=>'rgb('+[value|0,value|0,value|0].join(',')+')'
   function stem(x,y,x1,y1,width,brightness=114){
     g.lineWidth=width;g.strokeStyle=gray(brightness)
     g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.stroke()
   }
   function tuft(x,y,rx,ry,base,leaves=106){
     for(let j=0;j<leaves;j++){
       const angle=r()*2*pi,rr=r()**.74
       const px=x+rx*rr*Math.cos(angle),py=y+ry*rr*Math.sin(angle)
       const bright=Math.min(255,base*(.68+r()*.47)+41*(y-py)/ry)
       g.fillStyle=gray(bright);g.beginPath()
       g.ellipse(px,py,2.1+r()*5.94,1.08+r()*2.43,r()*pi,0,pi*2);g.fill()
     }
   }
   if(style==='fir'){
     stem(256,761,256,27,8,68)
     for(let v=0;v<38;v++){
       const h=692-v*17.5,l=(.104+.933*(1-v/38))*(.71+r()*.29)
       for(const s of [-1,1]){
         const width=s*(205+24*r())*l,tilt=l*(24+r()*57)
         stem(256,h-36,256+width,h-32+tilt,l*6.3)
         for(let i=0;i<9;i++){
           const m=(i+r()*.54)/8.61
           const x=256+width*m,y=h-36+tilt*m+8*Math.sin(m*4)
           tuft(x,y,l*22+4,l*21+4,142+r()*89,24)
           if(i%2)tuft(x,y-22*l,l*15+3,l*25+3,176+r()*72,38)
         }
       }
     }
   }else if(style==='weeping'){
     for(let i=0;i<68;i++){
       let x=28+r()*454,y=26+r()*108
       const end=223+223*r()+39*Math.sin(x*.016)
       const phase=r()*7
       while(y<end){
         const x1=x+Math.sin(y*.031+phase)*1.45+r()*2-1
         stem(x,y,x1,y+7,1.23,155)
         for(const sign of [-1,1]){
           g.fillStyle=gray(163+r()*87)
           g.beginPath();g.ellipse(x1+sign*(3+r()*3),y+r()*7,1.6,3.8+r()*6.1,sign*(r()*.59+.16),0,pi*2);g.fill()
         }
         x=x1;y+=7
       }
     }
   }else if(style==='grass'){
     for(let i=0;i<139;i++){
       const a=r(),x=256+(r()-.5)*230,bend=(x-256)*.78+(r()-.5)*105,h=160+291*a
       g.fillStyle=gray(112+138*r())
       g.beginPath();g.moveTo(x-4,512);g.quadraticCurveTo(x+bend*.38,512-h*.79,x+bend,512-h)
       g.quadraticCurveTo(x+bend*.41,512-h*.75,x+4,512);g.fill()
       if(i%8===0)tuft(x+bend,512-h,4,24,234,13)
     }
   }else{
     for(let j=0;j<38;j++){
       const angle=pi*2*j/38+.15*r(),d=96+113*r()
       const x=256+Math.cos(angle)*d,y=262+Math.sin(angle)*d*.89
       stem(248,308,x,y,1.03+r()*1.26,92)
       for(let t=0;t<6;t++){
         const amount=.46+t*.099
         const px=256+(x-256)*amount,py=281+(y-281)*amount
         tuft(px+(r()-.5)*52,py+(r()-.5)*43,20+r()*21,15+r()*23,133+r()*96,56)
       }
     }
     for(let j=0;j<89;j++){
       const angle=r()*pi*2,d=r()**.6*149
       const y=246+Math.sin(angle)*d
       tuft(256+Math.cos(angle)*d,y,23+r()*37,18+r()*27,154+r()*89+(273-y)*.14,86)
     }
   }
   library.set(style,c)
 }
 const map=new T.CanvasTexture(library.get(style))
 map.anisotropy=2
 return map
}
// A cambered leaf cluster keeps its volume viewed from the edge.
// Its apex and four corners also belong to the depth pass, so light
// and silhouette agree when passing below a tree or alongside a hedge.
export function canopyGeometry(){
 const g=new T.PlaneGeometry(1,1,2,2)
 const v=g.attributes.position
 for(let i=0;i<v.count;i++){
   const x=v.getX(i),y=v.getY(i)
   v.setZ(i,.141-.562*(x*x+y*y)+Math.sin(i*44.77)*.0241)
 }
 g.computeVertexNormals()
 return g
}
export function leaves(rig,style){
 const map=makeLeafMap(style)
 const mat=new T.ShaderMaterial({
   side:T.DoubleSide,alphaTest:.36,
   uniforms:{...rig.u,leaves:{value:map},fall:{value:+(style==='weeping')}},
   vertexShader:`
   uniform float time,wet;
   varying vec2 st;
   varying vec3 hue,p,normalV;
   varying float diff;
   void main(){
      st=uv;
      mat4 m=modelMatrix*instanceMatrix;
      vec3 root=m[3].xyz;
      hue=instanceColor;
      p=(m*vec4(position,1.)).xyz;
      float phase=root.x*.433-root.z*.27+root.y*.94;
      float push=.063*sin(phase+time*1.93)+.035*sin(1.16*time+root.z);
      p.xz+=vec2(1.,.37)*push*uv.y*min(1.,length(m[1].xyz)*.29)*(1.+.49*wet);
      vec3 dir=normalize((p-root)+vec3(.03,length(m[1].xyz)*.22,.2));
      normalV=normalize(mix(vec3(.0,1.,.0),dir,.71));
      diff=.94+.16*cos(phase);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
   fragmentShader:`
   ${shadowGLSL}
   uniform sampler2D leaves;
   uniform float fall;
   varying vec2 st;
   varying vec3 hue,p,normalV;
   varying float diff;
   void main(){
     vec4 leaf=texture2D(leaves,st);
     vec3 V=cameraPosition-p;
     float d=length(V);
     float cut=.576-.237*smoothstep(17.,126.,d)-.156*fall;
     if(fall<.5)cut+=smoothstep(.423,.5,max(abs(st.x-.5),abs(st.y-.5)))*.49;
     if(leaf.a<cut)discard;
     vec3 n=normalize(normalV);
     vec3 lightCoord=(lightSpace*vec4(p+key*.59,1.)).xyz*.5+.5;
     float transmittance=texture(occluders,lightCoord-vec3(0.,0.,.000103));
     if(d<84.)transmittance=mix(shadowAt(p,key),transmittance,.333);
     if(lightCoord.x<0.||lightCoord.x>1.||lightCoord.y<0.||lightCoord.y>1.)transmittance=.69;
     float direct=mix(.32,.96,transmittance);
     vec3 skylight=mix(vec3(.27,.35,.57),vec3(.51,.54,.59),dusk)+dawn*.14;
     vec3 sun=mix(vec3(.29,.42,.49),vec3(1.12,.86,.477),dusk);
     vec3 color=hue*(skylight+sun*max(.0,dot(key,n))*direct+field(p).rgb*.48);
     float back=pow(max(0.,dot(-V/max(d,.01),key)),3.4);
     color+=hue*vec3(1.,.669,.28)*dusk*back*direct*.61;
     float fade=.71+.334*st.y;
     color*=diff*fade*mix(.37,1.455,leaf.r*leaf.r);
     gl_FragColor=vec4(highFog(color,d,p.y),1.);
   }`
 })
 mat.map=map
 return mat
}
