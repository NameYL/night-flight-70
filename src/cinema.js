import * as T from 'three'
import {campusGrade} from './campusOptics.js'
import {lensGLSL,meterFS} from './optics.js'
const quadVS=`varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`
const noise=`
float hash(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float ns(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){
  float a=0.;float b=.53;
  for(int i=0;i<5;i++){a+=ns(p)*b;p=mat2(1.61,1.26,-1.26,1.61)*p+85.;b*=.493;}
  return a;
}`
const skyFS=`
varying vec3 dir;
uniform float t,day,rain,relief;
uniform vec3 horizon,zenith,mist;
${noise}
// The elevation of the distant ranges is a periodic function of bearing.
// Using the unit circle instead of longitude avoids a seam behind the pilot.
float rangeProfile(vec2 a){
 return (.5-abs(.5-ns(a)))*.52+.26*ns(a*2.38+71.)+
        .14*ns(a*5.86-13.)+.055*ns(a*13.47+5.)+.025*ns(a*31.2);
}
vec3 ranges(vec3 sky,vec3 n,float wet,float solar){
 float eye=abs(cameraPosition.y);
 float y=(n.y+eye*.000066)/max(.1,relief);
 if(y>.216)return sky;
 if(y<-.091)return mist;
 vec2 a=n.xz/max(.0001,length(n.xz));
 vec2 side=vec2(a.y,-a.x);
 float west=max(0.,1.-abs(length(a-vec2(-.096,-.995)))*4.1);
 float east=max(0.,1.-length(a-vec2(.694,-.72))*3.4);
 float massif=max(west,.77*east);
 float sharp=rangeProfile(a*8.6+21.1);
 float far=.029+.073*massif+.128*sharp;
 float mid=.013+.104*rangeProfile(a*6.5-17.4);
 float closeHill=-.021+.11*rangeProfile(a*9.34+13.);
 vec3 haze=mix(mist,horizon,.27+day*.15);
 vec3 ink=mix(vec3(.042,.052,.119),vec3(.205,.104,.21),day);
 float hazeLayer=smoothstep(.0,.18,.171-y);
 float dawn=4.*day*(1.-day);
 float valley=ns(a*44.+side*y*31.)-.5;
 float valleyFog=clamp(.18+.16*valley+.48*hazeLayer+.37*wet+.29*dawn,0.,.9);
 if(y<far+.003){
   // Tangentially skew the snow gullies. This avoids stretching the
   // mountains at the left and right of a wide-angle FPV projection.
   vec2 q=a*(103.+48.*y)+side*(50.*y+sharp*2.2);
   float stone=ns(q)*.49+ns(q*2.75+21.)*.27+ns(q*7.43)*.16+ns(q*15.)*.08;
   float snow=smoothstep(.6,1.,relief)*smoothstep(.36,.74,stone+.22*(y-.106)*13.-1.92*(far-y));
   vec3 flank=mix(ink,haze,.22+stone*.47);
   vec3 peak=mix(vec3(.33,.35,.57),vec3(1.06,.55,.42),day);
   vec3 rock=mix(flank,peak,snow*(.38+.41*stone));
   rock=mix(rock,haze,valleyFog);
   sky=mix(sky,rock,1.-smoothstep(far-.001,far+.0015,y));
 }
 float midY=y+eye*.000064;
 float foothill=y+eye*.000144;
 vec3 dusk=vec3(.79,.21,.055)*solar;
 vec3 middle=mix(ink,haze,.41+.16*valley+.36*smoothstep(.0,.097,mid-midY)+wet*.17);
 sky=mix(sky,middle,1.-smoothstep(mid-.001,mid+.001,midY));
 vec3 lower=mix(ink*.71,mist,.51+wet*.3+.14*valley);
 sky=mix(sky,lower,1.-smoothstep(closeHill-.001,closeHill+.001,foothill));
 sky+=dusk*.32*smoothstep(-.08,.08,y);
 return mix(mist,sky,smoothstep(-.059,.065,y)* (1.-.72*dawn*(1.-smoothstep(.018,.23,y))));
}
void main(){
 vec3 n=normalize(dir);
 float h=max(0.,n.y),wet=clamp(rain,0.,1.);
 float night=1.-smoothstep(.0,.44,day);
 vec3 tone=mix(zenith,horizon,exp(-h*5.37));
 tone+=vec3(.002,.009,.026)*night*smoothstep(.08,.5,h);
 vec3 moon=normalize(vec3(.5,.372,-1.));
 float md=distance(n,moon);
 float solarDist=distance(n,normalize(vec3(-.267,.128,-1.)));
 float solar=day*exp(-3.2*solarDist);
 if(n.y>-.068){
   vec2 d=n.xz/(h+1.);
   vec2 q=n.xz/(h+.116);
   vec2 flow=t*vec2(.006,-.0017);
   float cloudBase=fbm(q*vec2(1.39,2.05)+flow);
   float cirrus=ns(q*vec2(2.04,10.12)-flow*1.5+cloudBase*3.);
   float veil=ns(q*vec2(8.8,22.1)-flow*.7+cirrus*1.43)*.1;
   float cloud=smoothstep(.36-wet*.15,.83,cloudBase*.84+cirrus*.18+veil)*smoothstep(.008,.108,h);
   if(night>.01&&wet<.98){
     vec2 st=d*273.;
     float id=hash(floor(st));
     float star=1.-smoothstep(.035,.238,length(fract(st)-.5));
     // A faint dust lane locked to celestial direction, underneath
     // the drifting clouds. Warm urban haze hides it close to the horizon.
     float galactic=dot(n,normalize(vec3(.57,.81,.78)));
     float dust=exp(-abs(galactic)*8.8)*smoothstep(.25,.6,h);
     if(dust>.025){
       vec2 dustUV=vec2(dot(n,vec3(-.86,.56,.3)),galactic);
       float filaments=ns(dustUV*vec2(7.,17.)+69.)*.48+ns(dustUV*36.)*.34+ns(dustUV*103.)*.18;
       float split=1.-.63*exp(-abs(galactic+.034-.083*filaments)*35.);
       vec3 tint=mix(vec3(.035,.061,.146),vec3(.137,.077,.123),filaments);
       tone+=tint*(dust-.025)*split*filaments*night*(1.-wet);
     }
     float shine=smoothstep(.968,.999,id)*star*smoothstep(.156,.42,h);
     vec3 hue=mix(vec3(.52,.76,1.),vec3(1.,.83,.61),fract(id*73.));
     float flux=.91+.09*sin(t*2.+id*140.);
     tone+=(hue*shine*flux*(.44+.8*dust)+vec3(.018,.017,.049)*dust*cloudBase*(cirrus+.14))*night*(1.-wet);
     // One sparse meteor. The radiant alternates between sky quadrants.
     float age=mod(t+6.,27.);
     if(age<1.22&&n.z<-.23){
       float seed=hash(vec2(floor((t+6.)/27.),7.));
       vec2 trail=normalize(vec2(1.,-.42));
       vec2 rel=n.xy-vec2(-.51+.57*seed,.64+.08*seed)-trail*(age*.54);
       float delta=dot(rel,trail);
       float crossTrack=length(rel-trail*delta);
       float streak=exp(-crossTrack*970.)*exp(min(0.,delta)*14.)*step(delta,.002);
       tone+=vec3(.85,.95,1.36)*streak*night*(1.-wet)*smoothstep(0.,.12,age)*(1.-smoothstep(.62,1.22,age));
     }
   }
   if(night>.01){
     vec3 cold=vec3(.54,.72,1.);
     float haze=.115*exp(-md*5.8)+.22*exp(-md*29.);
     tone+=cold*haze*night*(1.-.76*wet);
     if(md<.028){
       vec3 right=normalize(cross(moon,vec3(0.,1.,0.)));
       vec2 p=vec2(dot(n,right),dot(n,cross(right,moon)))/.024;
       float z=sqrt(max(0.,1.-dot(p,p)));
       float rocks=fbm(p*3.71+z*1.5)+.12*ns(p*26.+z);
       float maria=smoothstep(.4,.768,rocks);
       float rim=.32+.6*sqrt(z)+dot(p,vec2(-.245,.112));
       float grain=.92+.16*ns(p*17.);
       float disk=1.-smoothstep(.0232,.0249,md);
       vec3 lunar=vec3(.88,1.07,1.34)*rim*grain*(1.38-.67*maria);
       tone=mix(tone,lunar,disk*night*(1.-.89*wet));
     }
   }
   if(day>.01){
     float disk=1.-smoothstep(.033,.035,solarDist);
     tone+=vec3(1.,.334,.082)*(1.36*solar+day*(1.4*exp(-solarDist*13.)+2.2*disk));
     tone+=vec3(.20,.049,.04)*day*exp(-abs(h-.24)*5.7);
   }
   vec3 under=mix(vec3(.041,.064,.148),vec3(.195,.077,.181),day);
   vec3 upper=mix(vec3(.292,.202,.287),vec3(.903,.402,.248),day);
   vec3 lit=mix(upper,under,smoothstep(.0,.515,h));
   lit*=1.19-.64*cloudBase;
   lit+=vec3(.88,.375,.126)*solar*(1.-cloud);
   lit=mix(lit,vec3(.32,.47,.77),.37*exp(-md*7.)*night);
   float wisp=cirrus*.38+veil;
   lit+=vec3(.056,.082,.145)*wisp*night*(.52+exp(-md*6.));
   tone=mix(tone,lit*(1.-wet*.41),cloud*(.7+wet*.25));
 }
 tone=ranges(tone,n,wet,solar);
 gl_FragColor=vec4(tone,1.);
}`
const waterFS=`
varying vec4 ref;
varying vec3 world;
uniform sampler2D surface;
uniform float t,rain,lake,lakeAir;
uniform vec3 mist;
${noise}
// Two independently timed impacts. A fresh seed for each repeat shifts
// the point of contact. Short capillary waves trail the principal crest.
uniform float showers;
vec3 drop(vec2 cell,float clock){
 vec2 id=floor(cell);
 float series=hash(id);
 float beat=series*14.69+clock*(.75+.49*series);
 float seed=hash(id+floor(beat)*11.3);
 float age=fract(beat);
 vec2 q=fract(cell)-vec2(.33+.34*fract(seed*27.43),.33+.34*fract(seed*61.13));
 float r=length(q);
 vec2 dir=q/max(r,.0001);
 float f=r-(.017+.24*age*(1.36-.46*age))*(.73+.43*seed);
 if(f>.076||f<-.137)return vec3(0.);
 float u=f*56.;
 float v=(f+.048+.021*seed)*62.;
 float crest=exp(-u*u);
 float echo=exp(-v*v);
 float fade=smoothstep(.0,.062,age)*(1.-smoothstep(.31,.99,age));
 float slope=(u*crest+.34*v*echo)*2.11;
 float side=dot(dir,vec2(-.67,.74));
 float glint=(crest+.29*echo)*(.067+.72*side*side+.17*max(0.,dir.x));
 float splash=(1.-smoothstep(.012,.049,r))*(1.-smoothstep(.02,.18,age));
 return vec3(dir*slope,glint+1.12*splash)*fade*(.52+.64*seed);
}
void main(){
 vec2 p=world.xz;
 vec3 ray=cameraPosition-world;
 float d=length(ray);
 vec3 eye=ray/max(d,.001);
 vec2 uv=ref.xy/max(.001,ref.w)*.5+.5;
 // Filter high-frequency slope layers by their projected footprint,
 // especially for the grazing shot a metre or two above the river.
 float pixel=max(length(dFdx(p)),length(dFdy(p)));
 float fine=1.-smoothstep(.049,.285,pixel);
 float mid=1.-smoothstep(.20,.91,pixel);
 float large=1.-smoothstep(.68,4.,pixel);
 float wet=clamp(rain,0.,1.2);
 vec2 current=p+vec2(.03,-.36)*t;
 float a=ns(current*vec2(.24,.52)+vec2(.21,.15)*t)-.5;
 float b=ns(current*vec2(.75,2.12)+a*1.71+vec2(-.14,.26)*t)-.5;
 float c=ns(current*vec2(1.53,5.6)+a*1.9+b*.59+vec2(.27,-.32)*t)-.5;
 float crossWave=ns(p.yx*vec2(.49,1.92)+vec2(.23,-.48)*t)-.5;
 float cap=(ns(current*vec2(3.19,10.72)+vec2(.71,-.53)*t+vec2(b*2.82,c*1.45))-.5)*fine;
 vec2 slope=vec2(crossWave*.65*mix(mid,large,.42)+b*.34*mid,a*.66*large+b*.78*mid+c*.63*fine+.36*cap);

 float impact=0.;
 float micro=1.-smoothstep(.009,.055,pixel);
 if(showers>.01&&micro>.01){
   // Rain shadows follow the three spans in river.js. Wind-blown spray
   // reaches past the lip of each deck, then the water settles underneath.
   float shelter=min(min(abs(p.y+95.)-9.,abs(p.y+520.)-8.6),abs(p.y+970.)-10.5);
   micro*=mix(smoothstep(-2.,2.25,shelter),1.,lake);
   vec2 ripple=p+vec2(b+cap*.41,a+c*.46)*.039;
   vec3 rings=drop(ripple*2.14,t*1.66);
   if(showers>.24){
     mat2 rot=mat2(.8,.6,-.6,.8);
     vec3 small=drop(rot*ripple*1.29+41.,t*1.33);
     rings+=vec3(small.xy*rot,small.z)*smoothstep(.24,.77,showers);
   }
   slope+=rings.xy*.37*showers*micro;impact=rings.z*showers*micro;
 }
 // Tilt a world-space tangent along each wave. Work in the mirror camera's
 // right and up vectors so banking does not rotate the water with the lens.
 vec3 perturb=vec3(slope.x*eye.y,-dot(eye.xz,slope),slope.y*eye.y);
 vec2 tilt=(mat3(viewMatrix)*perturb).xy*vec2(-1.,1.);
 vec2 jitter=tilt*vec2(.043,.102)*(1.+wet*.42)*(1.-.49*lake);
 vec2 up=vec2(-viewMatrix[1].x,viewMatrix[1].y);
 vec2 stretch=up*(.005+.028*large+.013*wet)*(.89+.74*b*mid+.73*c*fine+.47*cap);
 stretch*=1.-.58*lake;
 vec2 center=uv+jitter;
 vec3 l=texture2D(surface,center).rgb*.405;
 l+=.19*(texture2D(surface,center+stretch*.29).rgb+texture2D(surface,center-stretch*.38).rgb);
 l+=.1075*(texture2D(surface,center+stretch).rgb+texture2D(surface,center-stretch*.87).rgb);
 float fres=pow(1.-abs(eye.y),3.);
 float horizon=smoothstep(165.,190.,abs(cameraPosition.x))*(1.-smoothstep(55.,78.,cameraPosition.y));
 l=mix(l,mist*.42,horizon*(1.-lake));
 float shimmer=clamp(.94+fine*(.16*cap+.26*c)+.22*impact,.68,1.21);
 vec3 color=mix(vec3(.002,.01,.031),l*vec3(.84,.95,1.1)*shimmer,.29+.545*fres);
 color+=(vec3(.029,.054,.099)+min(l,vec3(.82))*.079)*impact;
 if(lake>.5){
    vec3 jade=vec3(.011,.054,.048)+.076*mist;
    color=mix(jade,l*vec3(.92,1.,1.05)*shimmer,.348+.564*fres)+impact*vec3(.057,.082,.129);
 }
 color+=vec3(.018,.033,.063)*smoothstep(.13,.7,cap*.83+c*.62+a*.32)*fine;
 color=mix(color,mist,lake>.5?1.-exp(-lakeAir*lakeAir*d*d*.86):smoothstep(370.,1080.,d));
 gl_FragColor=vec4(color,1.);
}`
const blurFS=`varying vec2 vUv;
uniform vec2 px;
uniform sampler2D src;
uniform float thresh;
void main(){
 vec3 col=texture2D(src,vUv).rgb*4.;
 col+=texture2D(src,vUv+px).rgb+texture2D(src,vUv-px).rgb;
 col+=texture2D(src,vUv+vec2(-px.x,px.y)).rgb+texture2D(src,vUv+vec2(px.x,-px.y)).rgb;
 col*=.125;
 float bright=max(col.r,max(col.g,col.b));
 gl_FragColor=vec4(min(col,vec3(4.))*smoothstep(thresh,thresh+.32,bright),1.);
}`
const gradeFS=`
varying vec2 vUv;
uniform sampler2D base,b1,b2,b3,b4,depth;
uniform float glow,boost,impact,flash,expose,t,blur,weather,menu,rate,nearPlane,farPlane;
uniform mat4 unproject,worldMat;
uniform vec2 px;
uniform vec3 tint;
${noise}
${lensGLSL}
${campusGrade}
// Work in square lens coordinates. While the bead collects, capillarity pins
// it to the glass. It then rolls, leaving a filament and one small bead.
// Each event picks a new position. Its footprint remains in its own cell.
uniform float rainClock;
vec4 rivulet(vec2 screen,float air){
 mat2 turnLens=mat2(.936,.352,-.352,.936);
 vec2 tile=turnLens*screen*7.3+vec2(7.3,.41);
 vec2 id=floor(tile);
 float turn=rainClock*(.31+.22*hash(id-18.))+hash(id+36.)*9.;
 float age=fract(turn);
 float event=hash(id+floor(turn)*17.46);
 if(event<.41)return vec4(0.);
 float dice=fract(event*38.36);
 float visible=smoothstep(.0,.15,age)*(1.-smoothstep(.76,1.,age));
 float hold=.24+.18*dice;
 float slide=smoothstep(hold,.97,age);
 float fall=slide*(.59+.34*slide);
 vec2 gravity=-vec2(worldMat[0].y,worldMat[1].y);
 vec2 wind=normalize((id-vec2(6.8,-.09))*turnLens+.03)*air;
 vec2 pull=gravity*.69+wind*1.38+vec2(.18*dice-.06,-.02);
 float force=smoothstep(.0,.42,length(pull));
 vec2 dir=pull/max(length(pull),.001);
 vec2 side=vec2(dir.y,-dir.x);
 float lengthMax=(.36+.16*air)*force;
 vec2 q=(fract(tile)-.5)*turnLens-side*.29*(fract(event*25.83)-.5);
 float along=dot(q,dir);
 float advance=(fall-.47)*lengthMax;
 float x=dot(q,side)+.012*sin(along*22.+dice*18.);
 float y=along-advance;
 float radius=(.044+.057*fract(event*81.67))*(.68+.32*smoothstep(.0,.38,age));
 float stretch=1.+(.17+air*.34)*slide*force;
 vec2 h=vec2(x,y/stretch)/radius;
 float r=length(h);
 float ball=1.-smoothstep(.73,1.08,r);
 float tailLen=max(.01,lengthMax*fall);
 float back=clamp(-y/tailLen,.0,1.);
 float width=mix(.38,.15,back);
 float track=(1.-smoothstep(.32,1.14,abs(h.x)/width))*(1.-smoothstep(.71,1.,back))*smoothstep(.01,.08,-y)*smoothstep(.13,.48,slide);
 vec2 satellite=vec2(x,y+tailLen*.78-.013*sin(13.*dice))/radius;
 float trail=1.-smoothstep(.18,.39,length(satellite));
 track+=trail*smoothstep(.29,.57,slide)*.79;
 vec2 n=h.x*side+h.y*dir;
 vec2 tangent=side*h.x/width;
 vec2 refraction=n*ball*.021+tangent*track*.008;
 float rim=1.-smoothstep(.04,.22,abs(r-.76));
 float cap=1.-smoothstep(.0,.28,length(n-vec2(-.24,.57)));
 float highlight=rim*(.03+.36*max(.0,-n.y+.28*n.x))+.34*cap;
 float shine=highlight+.135*track;
 return vec4(refraction,shine,max(ball,track*.61))*visible*smoothstep(.0,.1,length(pull));
}
// Subtle trapped condensation between the larger moving drops.
vec4 mistBeads(vec2 screen){
 vec2 tile=screen*27.+34.61;
 vec2 id=floor(tile);
 float turn=rainClock*.39+hash(id)*22.;
 float seed=hash(id+floor(turn)*6.547);
 if(seed<.69)return vec4(0.);
 float age=fract(turn);
 float visible=smoothstep(.0,.14,age)*(1.-smoothstep(.58,1.,age));
 vec2 q=fract(tile)-.5-.60*(vec2(fract(seed*23.31),fract(seed*55.76))-.5);
 q.y+=.047*age;
 vec2 n=q/(.06+.091*fract(seed*38.13));
 float r=length(n);
 float body=1.-smoothstep(.53,1.09,r);
 float highlight=(1.-smoothstep(0.,.31,abs(r-.69)))*max(.06,-n.y*.44);
 return vec4(n*body*.016,highlight,body)*visible;
}

void main(){
 vec2 uv=vUv-.5;
 float r=dot(uv,uv);
 vec2 shift=uv*r*(.0022+boost*.01+impact*.044);
 vec4 drops=vec4(0.);
 if(wetGlass>.01&&r>.087){
   vec2 aspect=vec2(px.y/px.x,1.);
   vec2 screen=uv*aspect;
   drops=(rivulet(screen,speedGlass)+mistBeads(screen)*.68)*wetGlass*smoothstep(.087,.265,r);
   drops.xy/=aspect;
 }
 vec2 sampleUV=vUv+drops.xy;
 vec3 c=texture2D(base,sampleUV).rgb;
 c.r=texture2D(base,sampleUV+shift).r;c.b=texture2D(base,sampleUV-shift).b;
 if(edgeAA>.5)c=softenEdges(c,sampleUV);

 float dist=texture2D(depth,vUv).r;
 if(menu>.5 && dist>.99999){
   // The aircraft has its own depth pass. Soften only the city behind it.
   vec2 p=px*1.32;
   vec3 bg=texture2D(base,vUv+vec2(.33,1.)*p).rgb+texture2D(base,vUv+vec2(-.33,-1.)*p).rgb;
   bg+=texture2D(base,vUv+vec2(1.,-.33)*p).rgb+texture2D(base,vUv+vec2(-1.,.33)*p).rgb;
   bg+=texture2D(base,vUv+vec2(.77,.77)*p).rgb+texture2D(base,vUv-vec2(.77,.77)*p).rgb;
   c=mix(c,bg/6.,.74)*vec3(.76,.83,.98);
 }
 float linearZ=nearPlane*farPlane/(farPlane-dist*(farPlane-nearPlane));
 if(campusPass>1.5){
    c*=contact(vUv,linearZ);
    c=lastLight(c,vUv);
 }
 if(aperture>.0)c=defocusScene(c,linearZ);
 if(blur>.0){
   vec3 m=vec3(0.);
   for(int i=1;i<6;i++){m+=texture2D(base,vUv-uv*(float(i)*blur*.012)).rgb;}
   c=mix(c,m*.2,min(.78,r*blur*2.));
 }
 if(glow>0.){
   vec3 wide=texture2D(b4,vUv).rgb;
   vec3 bright=texture2D(b1,vUv).rgb*.15+texture2D(b2,vUv).rgb*.26+texture2D(b3,vUv).rgb*.44+wide*.68;
   c+=bright*glow;
 }
 // Short, depth-bounded ray integration. More samples through the damp morning layer.
 if(weather>.01 && linearZ>3.){
  vec4 ray=unproject*vec4(uv*2.,1.,1.);
  vec3 v=mat3(worldMat)*ray.xyz/(-ray.z);
  float path=min(linearZ,390.);
  float f=0.;float jitter=.45+.1*hash(gl_FragCoord.xy);
  for(int i=0;i<8;i++){
    vec3 p=worldMat[3].xyz+v*((float(i)+jitter)*path/8.);
    float haze=ns(p.xz*.016+p.y*.007+vec2(t*.033,0.));
    f+=haze*exp(-max(0.,p.y-8.)*.047);
  }
  c=mix(c,vec3(.31,.382,.54),1.-exp(-weather*path*f*.00049));
 }
 if(drops.w>.001){
   vec3 source=texture2D(base,vUv-drops.xy*1.56+vec2(.01,.038)).rgb;
   c=c*(1.-.32*drops.w)+drops.z*(vec3(.38,.58,.89)+min(source,vec3(2.))*.79);
 }
 if(filmMode>.5)c=develop(c,r);
 if(automatic>.5)c*=texture2D(iris,vec2(.5)).r*2.;
 c*=expose*(1.-smoothstep(.04,.6,r)*(.46+boost*.49));
 c+=vec3(1.,.018,.002)*impact*r*1.2+(.14+.86*tint)*boost*pow(2.*r,3.)*.44;
 c+=flash*vec3(.4,.25,.048)*r;
 if(campusPass>.5)c=campusStock(c);
 c=pow(max(vec3(0.),c),vec3(1.061));
 c=c/(1.+c*.23);
 c=clamp(c,0.,1.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(hash(gl_FragCoord.xy+fract(t)*19.)-.5)*(filmMode>2.5?.049:.013);
}`
export const climates={
 clear:[0x58558b,.00166,0x9f85a8,0x071435,0,0,0,1.05],
 rain:[0x354564,.0027,0x51648a,0x071224,0,1,.45,.87],
 dusk:[0xaf7884,.00186,0xf8ae8b,0x362555,1,0,.12,1.08],
 mist:[0x8797ad,.0045,0xeadaca,0x50699b,.48,.2,1.75,1.05]
}
const palettes=Object.fromEntries(Object.entries(climates).map(([name,values])=>[
 name,values.map((v,index)=>[0,2,3].includes(index)?new T.Color(v):v)
]))
const coolMoon=new T.Color(0xb3caff),warmMoon=new T.Color(0xffb77a)
function makeShader(vertexShader,fragmentShader,data,extra={}){
 const uniforms={}
 for(const [k,value] of Object.entries(data))uniforms[k]={value}
 return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,...extra})
}
export class Cinema{
  constructor(canvas){
    const r=this.r=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance',antialias:false,stencil:false})
    r.info.autoReset=false
    const s=this.scene=new T.Scene()
    this.cam=new T.PerspectiveCamera(68,1,.12,2450)
    this.planeCam=this.cam.clone()
    s.fog=new T.FogExp2(0x4e598d,.0018)
    const light=this.light=new T.HemisphereLight(0xcddaff,0x706078,.68)
    const moon=this.moon=new T.DirectionalLight(0xb2caff,1.05);moon.position.set(100,140,-100)
    s.add(light,moon)
    this.grade='auto';this.scale=1;this.frames=0
    this.handheld=matchMedia('(pointer:coarse)').matches
    const hdr=r.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
    this.buffer=new T.WebGLRenderTarget(8,8,{type:hdr,depthTexture:new T.DepthTexture(8,8,T.UnsignedIntType)})
    this.mirror=new T.WebGLRenderTarget(8,8,{type:hdr})
    this.blur=[1,2,3,4].map(()=>new T.WebGLRenderTarget(8,8,{type:hdr,depthBuffer:false}))
    const sky=this.sky=new T.Mesh(new T.SphereGeometry(2080,36,20),makeShader(
      'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',skyFS,
      {t:0,horizon:new T.Color(),zenith:new T.Color(),rain:0,day:0,relief:1,mist:s.fog.color},{depthWrite:false,side:T.BackSide}))
    sky.renderOrder=-100;s.add(sky)
    const water=this.water=new T.Mesh(new T.PlaneGeometry(104,3150).rotateX(-Math.PI/2),makeShader(
      'varying vec4 ref;varying vec3 world; uniform mat4 coord; void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;ref=coord*p;gl_Position=projectionMatrix*viewMatrix*p;}',waterFS,
      {coord:new T.Matrix4(),surface:this.mirror.texture,t:0,rain:0,showers:0,lake:0,lakeAir:0,mist:s.fog.color}))
    water.position.z=-500;s.add(water)
    const extra={depthTest:false,depthWrite:false}
    this.filter=makeShader(quadVS,blurFS,{px:new T.Vector2(),src:null,thresh:0},extra)
    this.eyes=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{type:hdr,depthBuffer:false}))
    this.measure=makeShader(quadVS,meterFS,{settle:1,imageTex:this.buffer.texture,history:this.eyes[0].texture},extra)
    this.final=makeShader(quadVS,gradeFS,{base:this.buffer.texture,depth:this.buffer.depthTexture,b1:this.blur[0].texture,b2:this.blur[1].texture,b3:this.blur[2].texture,b4:this.blur[3].texture,
      campusPass:0,sunLens:new T.Vector3(),iris:this.eyes[1].texture,automatic:0,filmMode:0,aperture:0,focal:3,wetGlass:0,speedGlass:0,rainClock:0,edgeAA:0,
      px:new T.Vector2(),glow:.7,boost:0,impact:0,flash:0,expose:1,t:0,blur:0,weather:0,rate:0,tint:new T.Color(),menu:0,nearPlane:0,farPlane:0,unproject:this.cam.projectionMatrixInverse,worldMat:this.cam.matrixWorld},extra)
    this.defocus=makeShader(quadVS,`varying vec2 vUv;
      uniform sampler2D src;
      uniform vec3 tint;
      uniform vec2 center;
      void main(){
        vec2 r=vUv-center;
        float glow=exp(-dot(r,r)*11.);
        vec3 c=texture2D(src,vUv).rgb;
        c=c/(1.+c*.8)*vec3(.25,.32,.52);
        gl_FragColor=vec4(c+(.018+.068*tint)*glow,1.);
      }`,{src:this.blur[2].texture,tint:new T.Color(),center:new T.Vector2()},extra)
    this.post=new T.Mesh(new T.PlaneGeometry(2,2),this.final);this.post.frustumCulled=false
    this.flatCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
    this.setWeather('clear');this.resize()
  }
  resize(w=innerWidth,h=innerHeight,exact=false){
    const factor=exact?1:Math.min(devicePixelRatio,(this.grade==='high'?1.65:this.grade==='low'?.88:1.28),Math.sqrt((this.grade==='high'?4550000:this.grade==='low'?1110000:this.handheld?1350000:2400000)/(w*h)))*this.scale
    const columns=this.split&&w>h?2:1,rows=this.split&&w<=h?2:1
    const x=Math.max(4,Math.round(w*factor/columns)),y=Math.max(4,Math.round(h*factor/rows))
    this.rows=rows
    this.cam.aspect=(w/columns)/(h/rows);this.cam.updateProjectionMatrix()
    this.r.setSize(x*columns,y*rows,false)
    this.buffer.setSize(x,y)
    this.final.uniforms.px.value.set(1/x,1/y)
    this.blur.forEach((b,i)=>b.setSize(Math.max(2,x>>(i+1)),Math.max(2,y>>(i+1))))
    this.mirror.setSize(x>>1,y>>1)
  }
  setWeather(name){
    this.mixWeather({from:name,to:name,blend:0,weather:name,rain:+(name==='rain'),mist:+(name==='mist')})
  }
  mixWeather({from,to,blend,weather,rain,mist}){
    this.climate=weather;this.precipitation=rain
    const a=palettes[from],b=palettes[to],u=this.sky.material.uniforms
    const levels=this.lightLevels??=(new Float32Array(8))
    for(let i=1;i<8;i++)if(i!==2&&i!==3)levels[i]=a[i]+(b[i]-a[i])*blend
    const day=levels[4]
    this.variation=.042+.178*mist+.128*rain
    this.campusAir=levels[1]*(.86-.192*mist)
    this.scene.fog.color.lerpColors(a[0],b[0],blend);this.scene.fog.density=levels[1]
    u.horizon.value.lerpColors(a[2],b[2],blend)
    u.zenith.value.lerpColors(a[3],b[3],blend)
    u.day.value=day;u.rain.value=levels[5]
    this.water.material.uniforms.rain.value=levels[5];this.final.uniforms.weather.value=levels[6]
    this.moon.color.lerpColors(coolMoon,warmMoon,Math.min(1,day/.48))
    this.moon.intensity=1.05+day;this.light.intensity=.68+day*.45
    this.expose=levels[7]
  }
  campusDensity(t){
    return this.campusAir*(1+Math.sin(t*.21+this.cam.position.z*.002)*this.variation*.61)
  }
  draw(t,opts={}){
    const {r,cam,planeCam:mirror,scene:s,water}=this
    r.info.reset();cam.updateMatrixWorld()
    const climate=this.lightLevels
    const variation=this.variation
    const breath=Math.sin(t*.21+cam.position.z*.002)*variation
    s.fog.density=opts.campus?this.campusDensity(t):climate[1]*(1+breath)
    water.material.uniforms.lakeAir.value=s.fog.density
    this.water.material.uniforms.lake.value=+!!opts.campus
    this.final.uniforms.weather.value=climate[6]*(1+breath)
    this.water.material.uniforms.rain.value=climate[5]*(1+breath)
    this.sky.material.uniforms.rain.value=climate[5]*(.91+breath*.5)
    water.material.uniforms.showers.value=this.precipitation*(this.grade==='low'? .22:opts.gentle? .43:1+breath)
    const flash=this.precipitation>0&&!opts.gentle?this.precipitation*Math.pow(Math.max(0,Math.cos(t*.43)),190)*(.75+.25*Math.sin(t*30)):0
    this.light.intensity=.68+climate[4]*.45+flash*1.2
    this.sky.material.uniforms.t.value=t;water.material.uniforms.t.value=t
    const shore=Math.abs(cam.position.x)
    const overlooksRiver=opts.campus?opts.lakeInView:shore<190||cam.position.y>55
    const refresh=this.split?true:opts.hero?this.frames%2===0:this.grade!=='low'||this.frames%3===0
    const updateLake=opts.campusView?.probe?.refresh(this,overlooksRiver&&opts.reflect!==false,opts.flying,opts.photo)??true
    if(opts.reflect!==false&&overlooksRiver&&refresh&&updateLake){
      mirror.position.copy(cam.position);mirror.position.y*=-1
      mirror.up.set(0,1,0).applyQuaternion(cam.quaternion);mirror.up.y*=-1
      const target=new T.Vector3(0,0,-1).applyQuaternion(cam.quaternion);target.y*=-1
      mirror.lookAt(target.add(mirror.position));mirror.projectionMatrix.copy(cam.projectionMatrix)
      mirror.updateMatrixWorld()
      water.material.uniforms.coord.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
      water.visible=false;this.sky.position.copy(mirror.position)
      opts.campusView?.tiles.cull(mirror)
      r.setRenderTarget(this.mirror);r.render(s,mirror);water.visible=true
    }
    this.sky.position.copy(cam.position)
    opts.campusView?.tiles.cull(cam)
    r.setRenderTarget(this.buffer);r.render(s,cam)
    // Reuse three downsample passes for a soft city backdrop, then render the airframe in focus.
    if(opts.hangar){
      let src=this.buffer
      this.post.material=this.filter
      const f=this.filter.uniforms
      f.thresh.value=-.32
      for(let i=0;i<3;i++){
        f.src.value=src.texture;f.px.value.set(1.65/src.width,1.65/src.height)
        src=this.blur[i];r.setRenderTarget(src);r.render(this.post,this.flatCam)
      }
      this.post.material=this.defocus
      this.defocus.uniforms.tint.value.setHex(opts.tint)
      this.defocus.uniforms.center.value.set(cam.aspect>1?.7:.5,cam.aspect>1?.56:.78)
      r.setRenderTarget(this.buffer);r.render(this.post,this.flatCam)
    }
    if(opts.hero){
      r.autoClear=false;r.clearDepth();r.render(opts.hero.scene,opts.hero.cam);r.autoClear=true
    }
    const u=this.final.uniforms,f=this.filter.uniforms
    u.glow.value=this.grade==='low'?0:(opts.glow??.8)*(opts.campus?.55:1)
    if(u.glow.value){
      let src=this.buffer;this.post.material=this.filter
      for(const target of this.blur){
        const first=src===this.buffer
        f.thresh.value=first?(opts.campus?.52:.29):-.32;f.src.value=src.texture;f.px.value.set(1.1/src.width,1.1/src.height)
        r.setRenderTarget(target);r.render(this.post,this.flatCam);src=target
      }
    }
    this.frames++
    u.tint.value.setHex(opts.tint??0x249bff)
    u.menu.value=opts.hero?1:0;u.t.value=t;u.boost.value=opts.boost||0;u.impact.value=opts.impact||0;u.flash.value=opts.flash||0
    u.nearPlane.value=cam.near;u.farPlane.value=cam.far;u.expose.value=this.expose*(opts.exposure||1)*(1+flash*.23)
    const auto=!this.split&&this.grade!=='low'&&!!opts.flying
    u.automatic.value=+auto
    if(auto){
      const dt=t-(this.meterTime??-10)
      this.meterTime=t
      this.measure.uniforms.settle.value=dt<0||dt>.33?1:1-Math.exp(-dt*2.6)
      this.measure.uniforms.history.value=this.eyes[0].texture
      this.post.material=this.measure;r.setRenderTarget(this.eyes[1]);r.render(this.post,this.flatCam)
      u.iris.value=this.eyes[1].texture
      this.eyes.reverse()
    }else this.meterTime=null
    u.filmMode.value=opts.photo?.filter??0
    u.aperture.value=opts.photo?.aperture??0
    u.focal.value=opts.photo?.hideDrone?-1:opts.focal||3
    u.edgeAA.value=+(this.grade==='high'||!!opts.photo||opts.campus&&this.grade!=='low')
    u.campusPass.value=opts.campus?(this.grade==='low'||(this.handheld&&this.grade!=='high')?1:2):0
    if(opts.campus){
      const lens=u.sunLens.value
      lens.set(-.267,.128,-1.).transformDirection(cam.matrixWorldInverse)
      const behind=lens.z>-.3
      lens.applyMatrix4(cam.projectionMatrix)
      lens.x=.5+lens.x*.5;lens.y=.5+lens.y*.5
      lens.z=behind?0:Math.max(0,2*climate[4]-1)
    }
    // Integrate airflow instead of multiplying absolute time by speed.
    // Acceleration changes drift continuously, even after an orbiting photo.
    const wet=!opts.gentle&&opts.flying&&!opts.photo&&this.grade!=='low'?this.precipitation:0
    u.wetGlass.value=wet*(1-.91*(opts.cover||0))
    if(wet>.01){
      const delta=t-(this.glassTime??-1), air=Math.min(1,(opts.speed||0)*.015+(opts.boost||0)*.29)
      if(delta<0||delta>.33){
        u.rainClock.value=t;u.speedGlass.value=air
      }else{
        u.speedGlass.value+=(air-u.speedGlass.value)*(1-Math.exp(-delta*5))
        u.rainClock.value+=delta*(.79+.69*u.speedGlass.value)
      }
      this.glassTime=t
    }else if(this.precipitation<=.01||opts.gentle||this.grade==='low')this.glassTime=null
    u.blur.value=opts.motion||0
    this.post.material=this.final;r.setRenderTarget(null)
    // Share geometry and all intermediate render targets between the two
    // cameras. Only the final pass owns a sub-rectangle of the main surface.
    if(this.split){
      const width=this.buffer.width,height=this.buffer.height
      const x=this.rows===1?width*this.player:0,y=this.rows===2?height*(1-this.player):0
      r.setViewport(x,y,width,height);r.setScissor(x,y,width,height);r.setScissorTest(true)
      r.render(this.post,this.flatCam)
      r.setScissorTest(false);r.setViewport(0,0,r.domElement.width,r.domElement.height)
    }else r.render(this.post,this.flatCam)
  }
}
