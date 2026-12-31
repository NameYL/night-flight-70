import * as T from 'three'
import {shadowGLSL} from './campusLight.js'
import {plate,curve,lettering} from './campusCraft.js'
import {ink,light} from './campusKit.js'
const pi=Math.PI,duo=[-1,1],trim=0xeee8cd
const vertex=`
varying vec3 p;varying vec2 place;
void main(){
 vec4 org=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
 vec4 P=modelMatrix*instanceMatrix*vec4(position,1.);
 place=P.xz-org.xz;p=P.xyz;
 gl_Position=projectionMatrix*viewMatrix*P;
}
`
const fragment=`
${shadowGLSL}
varying vec3 p;
varying vec2 place;
uniform float skyTrack;
float line(float d,float width,float aa){return 1.-smoothstep(width-aa,width+aa,abs(d));}
float boxDist(vec2 p,vec2 b){vec2 d=p-b;return max(d.x,d.y);}
void main(){
 vec2 q=abs(place);
 vec3 V=cameraPosition-p;float d=length(V);V/=max(.001,d);
 vec2 radial=vec2(q.x,max(.00001,q.y-42.));
 float r=length(radial);
 float pix=clamp(.529*length(fwidth(place)),.026,.921);
 float edge=line(r-49.,.17,pix);
 vec3 sun=irradiance(p,vec3(0.,1.,0.),shadowAt(p,vec3(0.,1.,0.)),field(p));
 float g=texture2D(grain,p.xz*.29).r;
 vec3 col;
 float paint=0.;
 if(r>=36.9){
   float track=r-37.;
   float lane=floor(.5*max(0.,track));
   float incline=atan(radial.y,radial.x);
   float detail=1.-smoothstep(.19,.8,pix);
   float v=fract(track*.5);
   float kerb=1.-smoothstep(.075,.18,track);
   float lines=line((min(v,1.-v))*2.,.052,pix);
   paint=max(lines,edge);
   float back=line(place.y-36.,.092,pix)*step(0.,place.x);
   float stag=42.+incline*r;
   float mark=step(0.,place.y)*line(stag-45.-12.564*lane,.126,pix);
   if(place.x<0.)mark=step(42.,place.y)*line(42.+(3.14159265-incline)*r-45.-12.564*lane,.11,pix);
   float exchange=line(mod(place.y+8.35,20.)-10.,.08,pix)*step(0.,place.x)*step(q.y,41.);
   paint=max(max(paint,back),max(mark,exchange*.63));
   vec3 red=mix(vec3(.424,.085,.052),vec3(.712,.154,.102),.19+.12*mod(lane,2.)+.25*skyTrack);
   col=mix(red,vec3(.042,.231,.318),skyTrack*.51);
   col*=.78+.44*g+detail*.101*abs(v-.5);
   col*=.89+.087*sin(lane*2.84)+.059*cos(place.y*.149);
   col=mix(col,vec3(.198,.182,.159),max(kerb,smoothstep(49.15,49.56,r)));
   col=mix(col,vec3(.966,.854,.623),.6*exchange*detail);
 }else{
   float broad=texture2D(grain,place*.017).b;
   float mowed=.5+.5*smoothstep(-.011,.011,sin(.426788*place.y));
   float across=.88+.12*smoothstep(-.016,.016,cos(.528*place.x));
   float envelope=boxDist(q,vec2(29.,51.5));
   vec3 turf=mix(vec3(.037,.213,.083),vec3(.084,.383,.124),mowed*.86);
   col=turf*across*(.87+.347*g+.54*(broad-.5));
   col=mix(vec3(.054,.23,.1)*(.694+.671*g),col,1.-smoothstep(.52,1.11,envelope));
   float circle=length(q);
   paint=max(line(envelope,.084,pix),line(circle-9.15,.096,pix));
   paint=max(paint,1.-smoothstep(.157,.27,circle));
   paint=max(paint,line(q.y,.071,pix)*step(q.x,29.));
   vec2 t=vec2(q.x,51.5-q.y);
   float ox=max(t.x-19.72,t.y-16.48);
   float bx=max(t.x-8.691,t.y-5.514);
   float penalty=length(t-vec2(0.,11.));
   paint=max(paint,max(line(ox,.078,pix),line(bx,.075,pix))*step(0.,t.y));
   paint=max(paint,1.-smoothstep(.161,.287,penalty));
   paint=max(paint,line(penalty-9.138,.084,pix)*step(16.48,t.y));
   paint=max(paint,line(length(t-vec2(29.,0.))-1.04,.082,pix)*step(0.,t.y)*step(q.x,29.));
 }
 col=mix(col,vec3(.976,.921,.773),min(1.,paint*(1.-.57*smoothstep(.125,.572,pix))));
 col*=sun;
 col+=firmament(reflect(-V,vec3(0.,1.,0.)))*(.026+wet*.193)*(.16+pow(1.-abs(V.y),3.));
 gl_FragColor=vec4(fogged(col,d),1.);
}`

// Filter the net by pixel footprint so it reads as a translucent weave at
// the far end of the pitch without line fragments flickering in flight.
function goal(k,x,z,h,s){
 if(!k.materials.goal){
   k.materials.goal=new T.ShaderMaterial({uniforms:k.rig.u,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
     vertexShader:`varying vec2 coord;
       varying vec3 pos;
       void main(){
         vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
         coord=uv;pos=p.xyz;
         gl_Position=projectionMatrix*viewMatrix*p;
       }`,
     fragmentShader:`uniform float air,dusk,dawn;uniform vec3 mist;
       varying vec2 coord;varying vec3 pos;
       void main(){
         vec2 t=coord*vec2(31.,11.);
         vec2 delta=max(vec2(.007),fwidth(t));
         vec2 v=abs(fract(t+.5)-.5);
         vec2 coverage=clamp((.054-v)/delta+.53,0.,1.)*min(vec2(1.),.149/delta);
         float shape=1.-(1.-coverage.x)*(1.-coverage.y);
         float alpha=mix(shape,.164,smoothstep(.361,1.04,max(delta.x,delta.y)));
         vec3 dir=cameraPosition-pos;
         float f=1.-exp(-dot(dir,dir)*air*air);
         gl_FragColor=vec4(mix(vec3(.594,.591,.501)+vec3(.36,.264,.142)*dusk,mist,f),.781*alpha);
       }`})
 }
 k.stamp('plane','goal',x,h+1.577,z+s*1.322,7.696,2.666,1,0xffffef,[-s*.434,0,0])
}
function lights(k,x,z,h,s,end){
 const X=x+56*s,Z=z+60*end,a=Math.atan2(-s,-end)
 k.post(X,h+10,Z,.246,20,ink)
 k.post(X,h+1.194,Z,.538,2.15,0x8a887b)
 k.body(X,h+10,Z,.534,20,.534)
 k.box(X,h+20,Z,6.397,2.41,.374,ink,a)
 k.body(X,h+20,Z,4.453,2.481,4.418)
 for(const t of duo){
   k.post(X+t*.184,h+9.2,Z+.272,.028,18,0x726d63)
   k.rod([X,h+17,Z],[X+t*2.14*Math.cos(a),h+19,Z-t*2.14*Math.sin(a)],.077,0x726d63)
 }
 for(let j=0;j<33;j++)k.box(X,h+1.41+j*.511,Z+.28,.378,.034,.058,0x928e85)
 for(let j=0;j<10;j++){
   const d=(j%5-2)*1.271
   const Y=h+19.469+Math.floor(j/5)*1.116
   const px=X+d*Math.cos(a),pz=Z-d*Math.sin(a)
   k.box(px,Y,pz,1.136,.943,.696,0x958f83,a)
   k.box(px+.381*Math.sin(a),Y,pz+.381*Math.cos(a),.984,.77,.097,0xffedd0,a,3.24)
 }
 k.glows.push(X,h+20,Z)
 k.pool(X-s*18,Z-end*15,50,50,0xffedcd,.45,h+.41)
}
export function stadium(k,x,z,h=0){
 const path=curve(0,-42,49.79,49.79,pi,2*pi,53).concat(curve(0,42,49.79,49.79,0,pi,53))
 if(!k.geos.pitch){
   plate(k,'pitch',path)
   k.materials.pitch=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{...k.rig.u,skyTrack:{value:+(k.id==='east')}}})
 }
 k.stamp('pitch','pitch',x,h+.117,z,1,.49,1,trim)
 for(const side of duo){
   const end=z+51.5*side
   k.box(x,h+2.812,end,7.88,.14,.135,trim)
   k.box(x,h+2.785,end+.764*side,7.845,.073,.088,trim)
   for(const t of duo){
     const X=x+3.861*t
     k.post(X,h+1.587,end,.083,2.472,trim)
     k.rod([X,h+2.79,end],[X,h+2.79,end+side*.76],.059,trim)
     k.rod([X,h+2.79,end+side*.76],[X,h+.363,end+side*1.889],.057,trim)
     k.rod([X,h+.382,end],[X,h+.382,end+side*1.891],.051,trim)
     const flag=x+t*29
     k.post(flag,h+1.26,end,.037,1.896,trim)
     k.stamp('plane','light',flag+.26*t,h+2.046,end,.529,.341,1,t>0?0xeeb53d:0xe53125,t>0?pi-.26:-.21,1.27)
     lights(k,x,z,h,side,t)
   }
   goal(k,x,end,h,side)
   for(let j=0;j<6;j++){
     const X=x+(38+j*2)*side
     const number=lettering(k,String(j+1),X,h+.383,z+32.911*side,1.636,2.123,{font:'system-ui,sans-serif',ink:'#fff4d6',power:.903})
     number.rotation.set(-pi/2,0,side>0?pi:0)
   }
 }
}
