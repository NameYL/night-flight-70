// View-space contact shadows from the same full-resolution depth buffer
// used for the photography lens. The directions are fixed between frames.
export const campusGrade=`
uniform float campusPass;
uniform vec3 sunLens;
vec3 viewPoint(vec2 xy,float z){
 vec4 ray=unproject*vec4(xy*2.-1.,1.,1.);
 return (ray.xyz/(-ray.z))*z;
}
float contact(vec2 xy,float z){
 vec3 p=viewPoint(xy,z);
 vec3 n=cross(dFdx(p),dFdy(p));
 n*=inversesqrt(max(dot(n,n),.00000000001));
 float r=clamp(.42+.024*z,.43,3.);
 float pixels=clamp(.5*r/(-p.z*px.y*unproject[1][1]),3.,48.);
 vec2 v=vec2(.917,.3989);
 mat2 rot=mat2(-.735,.678,-.678,-.735);
 float target=0.;
 for(int i=0;i<9;i++){
   vec2 pt=xy+v*px*(1.0+(.021+float(i)*.115)*pixels);
   vec3 d=viewPoint(pt,viewDepth(pt))-p;
   float d2=max(.000001,dot(d,d));
   float horizon=max(.0,(dot(n,d)-.0045-z*.00029)*inversesqrt(d2)-.069);
   target+=min(.74,horizon)*max(0.,1.-d2/(r*r));
   v=rot*v;
 }
 return 1.-min(.49,target*.203)*(1.-smoothstep(54.,149.,z));
}
vec3 lastLight(vec3 baseColor,vec2 xy){
 vec2 delta=sunLens.xy-xy;
 if(sunLens.z<.018||length(delta)>.75)return baseColor;
 float brilliance=exp(-length(delta*vec2(px.y/px.x,1.))*5.1);
 float acc=0.;
 for(int i=0;i<9;i++){
   vec2 q=xy+delta*(float(i)*.069+.008);
   float d=texture2D(depth,q).r;
   acc+=smoothstep(.9989,.99996,d);
 }
 return baseColor+vec3(.021,.0097,.0039)*acc*brilliance*sunLens.z;
}
// A shoulder above diffuse white preserves cream stone, lit paper and the
// fine mouldings on the eaves, even with HDR bloom and a direct sunset.
vec3 campusStock(vec3 c){
 float l=dot(c,vec3(.236,.686,.078));
 c=mix(vec3(l),c,1.064);
 c+=vec3(-.001,.0028,.009)*(1.-smoothstep(.0,.51,l));
 vec3 high=max(vec3(0.),c-.48);
 return min(c,.48)+high/(1.+.88*high);
}
`
