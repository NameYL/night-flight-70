// The exposure metering pass runs on a 1×1 target. Reading the old target in
// the next pass avoids any synchronous pixel read from CPU during flight.
export const meterFS=`
varying vec2 vUv;
uniform float settle;
uniform sampler2D imageTex,history;
void main(){
  float total=0.,area=0.;
  for(int i=0;i<60;i++){
    vec2 uv=(vec2(mod(float(i),10.),floor(float(i)/10.))+.5)/vec2(10.,6.);
    float w=1.1-smoothstep(.0,.68,length(uv-.5));
    float l=dot(texture2D(imageTex,uv).rgb,vec3(.21,.72,.07));
    total+=log2(.027+min(.65,l))*w;
    area+=w;
  }
  float ev=clamp((log2(.177)-total/area)*.196,-.27,.35);
  float target=exp2(ev);
  float prev=texture2D(history,vec2(.5)).r*2.;
  float value=mix(prev,target,settle);
  gl_FragColor=vec4(.5*value,0.,0.,1.);
}`

export const lensGLSL=`
uniform sampler2D iris;
uniform float automatic,filmMode,aperture,focal,wetGlass,speedGlass,edgeAA;
float brightness(vec3 rgb){return dot(rgb,vec3(.2126,.7152,.0722));}
float viewDepth(vec2 v){
  float d=texture2D(depth,v).r;
  return nearPlane*farPlane/(farPlane-d*(farPlane-nearPlane));
}
// A ring of rain on the lens. Droplets accelerate with airspeed, remain in
// camera space and refract only the outer part of the display, outside aiming.
vec3 bead(vec2 uv,float density,float seed){
  vec2 z=uv*vec2(px.y/px.x,1.)*density;
  float timer=t*.63+seed;
  z.y+=sin(.15*t)*.27;
  vec2 grid=floor(z),q=fract(z)-.5;
  float dice=hash(grid+seed);
  float life=fract(timer*(.61+dice*.43)+dice*12.);
  float a=smoothstep(.0,.13,life)*(1.-smoothstep(.54,1.,life));
  q-=vec2(hash(grid-58.)-.5,hash(grid+43.)-.5)*.62;
  q.y+=.18*life*life;
  q+=normalize(uv+.001)*(life*life-.23)*speedGlass*.15;
  float radius=.053+.106*dice;
  q.y*=.93-.23*speedGlass;
  float d=length(q)/radius;
  float drop=(1.-smoothstep(.58,1.,d))*a*smoothstep(.35,.86,dice);
  float rim=exp(-abs(d-.78)*14.)*max(0.,-q.y*6.5);
  return vec3((q/radius)*.014,(-.075+rim*.69+.11*d))*drop;
}
// Only high-contrast edges need secondary taps. Preserve the sharp interior
// of distant type and the specular detail on the propellers.
vec3 softenEdges(vec3 rgb,vec2 uv){
  vec3 n=texture2D(base,uv+vec2(0.,px.y)).rgb;
  vec3 s=texture2D(base,uv-vec2(0.,px.y)).rgb;
  vec3 w=texture2D(base,uv-vec2(px.x,0.)).rgb;
  vec3 e=texture2D(base,uv+vec2(px.x,0.)).rgb;
  vec2 g=vec2(brightness(n-s),brightness(w-e));
  float mag=length(g);
  if(mag<.093)return rgb;
  vec2 d=g/mag*px*.82;
  vec3 side=(texture2D(base,uv+d).rgb+texture2D(base,uv-d).rgb)*.5;
  return mix(rgb,side,.46*smoothstep(.093,.42,mag));
}
// Depth-aware disc gather. The out-of-focus city cannot smear a nearby
// fuselage across the sky, and bright lamps retain a round bokeh footprint.
vec3 defocusScene(vec3 rgb,float z){
  float focus=focal<0.?viewDepth(vec2(.5)):focal;
  float coc=clamp((abs(z-focus)-max(.46,focus*.038))/max(1.,z),0.,1.);
  float radius=aperture*coc;
  if(radius<.027)return rgb;
  vec2 shift=vec2(px.x/px.y,1.)*radius*.015;
  vec2 spiral=vec2(.82,.57);
  mat2 rot=mat2(-.73737,.67549,-.67549,-.73737);
  vec3 sum=rgb;float weights=1.;
  for(int i=0;i<28;i++){
    vec2 p=vUv+spiral*sqrt((float(i)+.5)/28.)*shift;
    float sampleZ=viewDepth(p);
    vec3 light=texture2D(base,p).rgb;
    float w=smoothstep(.0,1.,sampleZ/max(.5,min(focus*1.6,z)));
    w*=1.+.85*smoothstep(.27,2.8,brightness(light));
    sum+=min(light,vec3(5.))*w;weights+=w;
    spiral=rot*spiral;
  }
  return mix(rgb,sum/weights,smoothstep(.01,.13,radius));
}
vec3 develop(vec3 c,float r){
  float l=brightness(c);
  float k=smoothstep(.012,.82,l);
  if(filmMode<1.5){
    c=mix(vec3(l),c,1.23)*vec3(1.19,.92,1.23);
    c+=vec3(.013,.004,.031)*(1.-k);
    c.r+=.13*c.b*k;
  }else if(filmMode<2.5){
    c=mix(vec3(l),c,.88)*vec3(1.19,1.,.72);
    c+=vec3(.033,.011,.003)*(1.-k);
  }else if(filmMode<3.5){
    float b=dot(c,vec3(.295,.57,.135));
    c=vec3(max(0.,b*1.29-.029))*mix(vec3(.82,.94,1.12),vec3(1.04,1.,.98),k);
  }else if(filmMode<4.5){
    c=mix(vec3(l),c,.65)*vec3(.73,1.17,1.19);
    c+=vec3(.007,.024,.024)*(1.-k)+vec3(.1,.043,.0)*k;
  }else{
    c=mix(vec3(l),c,.73);
    c=c*vec3(1.13,.94,.87)+vec3(.04,.029,.036);
    c+=vec3(.123,.043,.008)*smoothstep(.18,.46,r);
  }
  return max(c,vec3(.0));
}
`
