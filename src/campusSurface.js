import * as T from 'three'
import {shadowGLSL} from './campusLight.js'
const vary=`
varying vec3 pos,tint,normalW;
varying vec2 tex;
varying vec3 local,scaleV;
varying float seed;
`
const vertex=`
${vary}
void main(){
 mat4 world=modelMatrix*instanceMatrix;
 pos=(world*vec4(position,1.)).xyz;
 mat3 axes=mat3(world);
 scaleV=vec3(length(axes[0]),length(axes[1]),length(axes[2]));
 normalW=normalize(axes*(normal/max(vec3(.00001),scaleV*scaleV)));
 tint=instanceColor;
 tex=uv;local=position*scaleV;
 seed=dot(instanceMatrix[3].xyz,vec3(.13,.75,.89));
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}`
const terrainV=`
${vary}
void main(){
 pos=(modelMatrix*vec4(position,1.)).xyz;
 normalW=normal;
 tex=uv;local=position;scaleV=vec3(2000.);
 #ifdef USE_COLOR
 tint=color;
 #else
 tint=vec3(1.);
 #endif
 seed=.8;
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}`
const util=`
${shadowGLSL}
${vary}
uniform float heritage,modern;
vec2 planeUV(vec3 p,vec3 n){
 return abs(n.y)>.67?p.xz:vec2(abs(n.z)>abs(n.x)?p.x:p.z,p.y);
}
float joints(vec2 g,vec2 size){
 vec2 a=clamp(fwidth(g)*.56,.0002,.495);
 vec2 b=abs(fract(g+.5)-.5);
 vec2 strip=1.-smoothstep(size-a,size+a,b);
 return max(strip.x,strip.y)*(1.-smoothstep(.18,.48,max(a.x,a.y)));
}
vec3 redBrick(vec2 st,vec3 base){
 vec2 b=st*vec2(3.23,8.75);
 b.x+=.5*mod(floor(b.y),2.);
 float intensity=rnd(floor(b));
 float close=1.-smoothstep(.012,.12,fwidth(st.x)+fwidth(st.y));
 float joint=joints(b,vec2(.025,.053))*close;
 vec3 tile=base*mix(vec3(.75,.61,.58),vec3(1.27,1.44,1.38),mix(.5,intensity,close));
 float lower=1.-smoothstep(.03,.16,fract(b.y));
 return mix(tile*(1.-.22*close*lower),base*.61+vec3(.162,.129,.097),.61*joint);
}
float edgeShade(vec3 n){
 vec3 a=scaleV*.5-abs(local);
 float d=max(min(max(a.x,a.y),min(max(a.y,a.z),max(a.z,a.x))),0.);
 return (1.-smoothstep(.0,.029,d))*(1.-smoothstep(.012,.084,fwidth(d)));
}
`
// In addition to distance filtering, seams use the pixel footprint so the
// texture frequency does not flicker while turning just above the street.
const stoneFS=`
${util}
uniform float kind;
void main(){
 vec3 N=normalize(normalW);
 vec3 V=cameraPosition-pos;
 float dist=length(V);
 V/=max(dist,.001);
 vec2 st=planeUV(pos,N);
 vec4 fine=texture2D(grain,st*.146);
 vec4 grainWide=texture2D(grain,st*.019);
 vec3 paint=tint;
 float edge=edgeShade(N);
 float gloss=.035;
 vec4 lamps=field(pos);
 float shadow=shadowAt(pos,N);
 float water=wet;
 if(water>.01){
   float roof=texture2D(canopy,(pos.xz+parcel.xy)*parcel.zw).r*127.5;
   water*=1.-smoothstep(.48,1.12,roof-pos.y);
 }
 if(kind<.5){
    float block=step(.45,scaleV.y)*step(.6,max(scaleV.x,scaleV.z))*step(.11,tint.r);
    float paving=step(.66,N.y)*step(pos.y,.245)*step(.107,tint.r);
    vec2 b=st*mix(vec2(.71,1.85),vec2(1.18,1.71),paving);
    b.x+=.5*mod(floor(b.y),2.);
    float stress=smoothstep(.003,.42,max(fwidth(st.x),fwidth(st.y)));
    float joint=joints(b,vec2(.005,.012));
    float tone=rnd(floor(b));
    float brick=step(.094,tint.r)*step(1.98*tint.g,tint.r)*step(.06,block)*step(.5,1.-abs(N.y));
    if(brick>.5)paint=redBrick(st,paint);
    else paint*=1.+max(block,paving)*((tone-.5)*.134*(1.-stress)-joint*.52);
    paint*=.99+.47*(fine.r-.5)+.21*(fine.g-.5)+.133*(grainWide.b-.5);
    paint*=1.-.15*block*(1.-smoothstep(0.,.07,fract(b.y)))*(1.-stress);
    gloss+=paving*.14;
 }else if(kind<1.5){
    paint=redBrick(st,tint)*(.83+.27*fine.r+.19*(grainWide.b-.5)+.16*(grainWide.g-.5));
    gloss=.026;
 }else if(kind<2.5){
    vec2 v=vec2(scaleV.x>scaleV.y?local.x:local.y,scaleV.x>scaleV.y?local.y+local.z:local.x+local.z);
    v.y+=.06*(grainWide.g-.5);
    vec4 knots=texture2D(grain,v*vec2(.137,1.28)+seed);
    paint*=.74+.32*knots.g+.26*knots.b+.14*(knots.r-.5);
    // Plank joints are part of the material, preventing the high
    // frequency stripes that overlap on a low approach to the piers.
    if(scaleV.x>10.&&scaleV.z>6.&&N.y>.84){
      float q=local.z*2.841;
      float aa=clamp(.5*fwidth(q),.004,.5);
      float gap=1.-smoothstep(.026-aa,.026+aa,abs(fract(q)-.5));
      paint*=1.+(.1*(rnd(vec2(floor(q+.5),seed))-.5)-.57*gap)*(1.-smoothstep(.22,.49,aa));
    }
    gloss=.09;
 }else if(kind<3.5){
    vec2 q=st*vec2(5.3,3.29);
    float v=1.-smoothstep(.02,.28,max(fwidth(st.x),fwidth(st.y)));
    float roll=.5+.5*cos(q.x*6.283);
    paint*=1.+v*((roll-.5)*.52-.4*joints(q,vec2(.028,.05))+.22*(rnd(floor(q))-.5));
    gloss=.14+.05*roll*v;
 }else if(kind<4.5){
    paint*=1.+.12*(fine.g-.5);
    gloss=.39;
 }else if(kind<5.5){
    // Milled asphalt, dusty shoulders, patches and parallel wheel wear.
    float crossRoad=step(scaleV.z,scaleV.x);
    float lat=mix(local.x,local.z,crossRoad)/min(scaleV.x,scaleV.z);
    float lane=abs(lat);
    float tyre=smoothstep(.0,.025,abs(lane-.193)) * smoothstep(.0,.03,abs(lane-.317));
    paint*=.92+.78*(fine.r-.5)+.28*(fine.g-.5)+.29*(grainWide.b-.5)-.17*(1.-tyre)+.45*smoothstep(.369,.47,lane);
    float cracks=texture2D(grain,st*.033+vec2(.2,.41)).g;
    paint*=1.-smoothstep(.697,.745,cracks)*.086;
    gloss=.06;
    water*=smoothstep(.19,.56,grainWide.b+.1*fine.g);
 }else if(kind<6.5){
    // Mottled grass with broad relief, narrow mowing stripes, and no
    // repeated square tiling in the view from 150 m.
    vec3 moss=texture2D(grain,st*.00412+grainWide.gb*.013).rgb;
    float lawn=texture2D(grain,st*.024+grainWide.br*.013).b;
    float gleam=texture2D(grain,st*.43).g;
    float trail=.5+.5*sin(.83*st.x+.15*st.y+moss.b*.75);
    float v=.38*lawn+.32*moss.b+.30*grainWide.g;
    paint*=mix(vec3(.48,.62,.57),vec3(1.57,1.18,.85),smoothstep(.26,.8,v));
    paint*=.77+.28*fine.r+.30*(fine.g-.5)+.32*(gleam-.5)+.093*trail;
    water*=.15;gloss=0.;
 }else if(kind<7.5){
    vec2 g=st*vec2(.87,1.29);
    float b=1.-smoothstep(.04,.63,max(fwidth(g.x),fwidth(g.y)));
    paint*=1.+.15*(rnd(floor(g))-.5)*b-.49*joints(g,vec2(.006,.009))+.32*(fine.r-.5)+.19*(grainWide.g-.5);
    gloss=.12;
 }else if(kind<8.5){

    float edgeLine=joints(st*vec2(.31,.29),vec2(.0031,.0029));
    paint*=1.+.32*(fine.r-.5)+.12*(fine.g-.5)+.081*(grainWide.b-.5)-edgeLine*.24;
    gloss=.08;
 }else{
    float band=sin(pos.y*.81+grainWide.g*8.+pos.z*.043+pos.x*.023);
    vec3 outcrops=vec3(.196,.172,.141)*(.86+.46*grainWide.g+.15*band);
    paint=mix(paint,outcrops,smoothstep(.22,.61,1.-N.y)*.62);
    paint*=.98+.29*(fine.r-.5)+.41*(grainWide.b-.5)+.29*(grainWide.g-.5);
    water*=.08;gloss=.0;
 }
 vec3 R=reflect(-V,N);
 float grazing=pow(1.-max(.0,dot(V,N)),4.);
 float top=clamp(N.y,0.,1.);
 float sheen=gloss*(.11+.64*grazing)+water*(.084+.58*grazing)*top;
 paint*=1.-water*.28;
 float ao=1.-.32*(1.-smoothstep(.0,1.1,pos.y))*(1.-top);
 vec3 col=paint*irradiance(pos,N,shadow,lamps)*ao;
 if(sheen>.002){
    vec3 mirror=firmament(R)*(.4+.6*shadow)+lamps.rgb*2.;
    float soft=pow(max(0.,dot(R,key)),28.);
    col+=mirror*sheen+vec3(.8,.47,.17)*shadow*soft*sheen;
 }
 float narrow=1.-smoothstep(44.,125.,dist);
 col+=edge*(.024+min(.6,gloss)*.17)*narrow*mix(vec3(.63,.71,.91),vec3(1.,.74,.54),dusk);
 gl_FragColor=vec4(highFog(col,dist,pos.y),1.);
}`

// Recess each rectangular opening into a virtual room. Compute the first
// intersection with its back, ceiling, floor or side, then light the interior.
// This keeps real depth cues at FPV height without drawing thousands of desks.
const windowFS=`
${util}
uniform float openWall;
float within(vec2 p,vec2 a,vec2 b){
 vec2 e=smoothstep(a,a+.012,p)*(1.-smoothstep(b-.012,b,p));
 return e.x*e.y;
}
vec3 inside(vec2 t,vec3 slope,float a,float b,vec2 room){
 vec3 h=vec3(t,0.);
 vec3 d=vec3(-slope.xy/slope.z*.81,1.);
 vec2 wall=(step(vec2(.0),d.xy)-t)/(d.xy+vec2(.00001));
 float z=clamp(min(wall.x,wall.y),.0,1.);
 vec3 P=h+z*d;
 float end=step(.999,z);
 float side=(1.-end)*step(wall.x,wall.y);
 float ceiling=(1.-end-side)*step(.5,P.y);
 float floorV=1.-end-side-ceiling;
 vec2 xy=vec2(mix(P.x,P.z,side),P.y);
 float L=min(min(P.x,1.-P.x),min(P.y,1.-P.y));
 vec3 plaster=mix(vec3(1.,.738,.467),vec3(.74,.84,.96),step(.65,b));
 float shelf=step(.42,a)*step(P.y,.45)*step(.072,P.y)*end;
 float lamp=within(P.xz,vec2(.14,.39),vec2(.86,.52))*ceiling;
 float downlight=(1.-smoothstep(.027,.064,length((P.xz-vec2(.5,.82))*vec2(.81,1.7))))*ceiling;
 float book=rnd(vec2(floor(P.x*23.),floor(P.y*9.)+a));
 vec3 color=plaster*(.57+.43*P.y)*(.96-.5*side-.42*ceiling-.86*floorV);
 color*=.67+.33*smoothstep(.0,.25,L+side*min(P.z,1.-P.z));
 color=mix(color,vec3(.039,.041,.048)+book*vec3(.16,.098,.031),shelf*(.67+.33*step(.22,fract(P.y*9.))));
 float art=within(xy,vec2(.25,.34),vec2(.75,.72))*end*(1.-step(.66,a));
 color=mix(color,mix(vec3(.121,.19,.28),plaster,.41*step(.48,xy.y)),art*.78);
 color+=vec3(1.17,1.07,.86)*(lamp*1.82+downlight*.78);
 // A second plane in front of the room produces lateral parallax.
 vec2 desk=t+d.xy*.37;
 float furniture=within(desk,vec2(.04,.099),vec2(.79,.174))+
  within(desk,vec2(.14,.17),vec2(.39,.332))*step(.49,b)+
  within(desk,vec2(.79,.072),vec2(.88,.48))*step(.44,a);
 color*=1.-.87*clamp(furniture,0.,1.);
 return color;
}
void main(){
 vec3 n=normalize(normalW);
 vec3 v=cameraPosition-pos;
 float dist=length(v);
 v/=max(dist,.001);
 vec2 count=max(vec2(1.),floor(scaleV.xy/vec2(3.12,4.)+.5));
 vec2 p=tex*count;
 vec2 ix=floor(p),f=fract(p);
 vec2 frequency=fwidth(p);
 float a=rnd(ix+seed),b=rnd(ix+seed+18.),row=rnd(vec2(floor(ix.x*.35),ix.y+seed));
 float occupied=smoothstep(.285,.657,.45*a+.55*row-.061*dusk+.056*openWall);
 float lightOn=mix(.07,.99,occupied);
 float old=heritage*(1.-openWall);
 vec2 aperture=mix(vec2(.75,.63),vec2(.905,.78),modern);
 aperture=mix(aperture,vec2(.585,.768),old);
 aperture=mix(aperture,vec2(.957,.952),openWall);
 vec2 t=(f-.5)/aperture+.5;
 vec2 q=abs(t-.5)*2.;
 float edge=max(q.x,q.y);
 if(old>.5&&t.y>.73)edge=max(edge,length(vec2((t.x-.5)*2.,(t.y-.73)*3.79)));
 float aa=max(.007,.74*max(frequency.x,frequency.y));
 float crisp=clamp(1.-smoothstep(.104,.41,aa),.0,1.);
 float windowV=1.-smoothstep(1.-aa,1.+aa,edge);
 float S=shadowAt(pos,n);
 vec4 lamps=field(pos);
 vec3 light=irradiance(pos,n,S,lamps);
 vec2 uv=planeUV(pos,n);
 vec4 grainA=texture2D(grain,uv*.142);
 vec3 plaster=mix(tint,redBrick(uv,tint),step(tint.g*1.74,tint.r)*(1.-modern)*(1.-openWall));
 vec3 col=plaster*light*(.85+.26*grainA.r+.12*(grainA.b-.5));
 col*=.79+.21*smoothstep(.11,.34,1.-f.y);
 col+=vec3(.067,.043,.021)*S*(1.-smoothstep(.0,.039,abs(edge-1.05)))*crisp;
 if(edge<1.+aa){
   float facing=max(.13,dot(n,v));
   vec3 tangent=normalize(cross(vec3(0.,1.,0.),n));
   vec3 slope=vec3(dot(v,tangent),v.y,facing);
   vec3 ray=reflect(-v,n);
   ray.xy+=.011*vec2(b-.5,a-.5);
   vec3 exterior=firmament(ray);
   vec2 panorama=vec2(dot(tangent,ray),ray.y);
   vec2 roots=vec2(panorama.x*49.,.32);
   float height=.017+.19*rnd(floor(roots));
   float silhouettes=1.-smoothstep(height-.02,height+.038,panorama.y);
   exterior=mix(exterior,vec3(.032,.059,.082)*(.4+.36*S),silhouettes*.86);
   exterior*=.67+.24*tex.y+.25*b;
   vec3 room=vec3(.527,.482,.431)*(.49+.66*f.y);
   if(dist<148.)room=mix(inside(t,slope,a,b,ix),room,smoothstep(65.,148.,dist));
   vec3 hue=mix(vec3(1.35,.745,.327),vec3(.642,.81,1.04),smoothstep(.49,.87,row));
   room*=hue*(.941+.67*b)*lightOn*(1.-.105*dusk);
   // Vertical curtains and top-down roller blinds.
   float blinds=step(.63,a)*step(1.-b*.73,t.y);
   float folds=step(.64,b)*step(t.x,.027+a*.25);
   room*=1.-folds*(.24+.24*pow(abs(sin(t.x*48.)),2.))-.27*blinds;
   float reflection=.193+.5*pow(1.-facing,2.)+.35*(1.-occupied);
   vec3 glazing=mix(room,exterior,reflection);
   glazing+=vec3(.94,.46,.12)*.71*dusk*S*pow(max(.0,dot(ray,key)),18.);
   // Dark cap, wood transom, central mullion and the projected sill.
   float edgeglow=smoothstep(.817,.945,edge);
   glazing*=1.-edgeglow*.62*crisp;
   float crossbar=min(abs(t.x-.5),abs(t.y-.713));
   float bars=1.-smoothstep(.012-aa,.012+aa,crossbar);
   float frame=clamp(bars+smoothstep(.933-aa,.945+aa,edge),0.,1.);
   vec3 frameTint=mix(vec3(.024,.036,.053),vec3(.22,.265,.31),openWall)*light;
   glazing=mix(glazing,frameTint,frame*crisp);
   glazing+=.065*max(.0,1.-abs(t.y-.732)/.023)*crisp*light;
   col=mix(col,glazing,windowV);
 }
 gl_FragColor=vec4(fogged(col,dist),1.);
}`
export function campusSurfaces(k,rig){
 const u={...rig.u,modern:{value:+(k.id==='east')},heritage:{value:+(k.id==='tangshan')}}
 const material=kind=>new T.ShaderMaterial({uniforms:{...u,kind:{value:kind}},vertexShader:vertex,fragmentShader:stoneFS})
 const windows=openWall=>new T.ShaderMaterial({uniforms:{...u,openWall:{value:openWall}},vertexShader:vertex,fragmentShader:windowFS})
 return {solid:material(0),brick:material(1),wood:material(2),tile:material(3),metal:material(4),asphalt:material(5),
   lawn:material(6),pave:material(7),sheet:material(8),earth:material(9),glass:windows(0),atrium:windows(1),
   hillside:new T.ShaderMaterial({uniforms:{...u,kind:{value:9}},vertexShader:terrainV,fragmentShader:stoneFS,vertexColors:true})}
}
