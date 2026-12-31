import * as T from 'three'
import {rng} from './campusKit.js'
const sat=x=>Math.max(0,Math.min(1,x)),ease=x=>x*x*(3-2*x)
const smooth=(x,a,b)=>ease(sat((x-a)/(b-a)))
function lattice(x,y){
 let v=(Math.imul(x,134825111)+Math.imul(y,846373143))|0
 v=Math.imul(v^(v>>>14),1857842463)
 return ((v^(v>>>13))>>>0)/4294967296
}
function field(x,z){
 const X=Math.floor(x),Z=Math.floor(z),u=ease(x-X),v=ease(z-Z)
 return (lattice(X,Z)*(1-u)+lattice(X+1,Z)*u)*(1-v)+(lattice(X,Z+1)*(1-u)+lattice(X+1,Z+1)*u)*v
}
function relief(x,z){
 const a=field(x*.0058+27,z*.0059+11)
 const b=field(x*.0054+99,z*.0047+3)
 let u=x*.00326+a*.683+29,v=z*.00306+b*.647+71
 let f=0,n=1,weight=1
 for(let j=0;j<5;j++){
   const t=field(u,v)
   const ridge=1-Math.abs(t*2-1)
   const signal=weight*ridge*ridge
   f+=n*(.48*t+.52*signal)
   weight=sat(signal*1.746+.283)
   const tmp=u
   u=u*1.673-v*1.329+12.2;v=tmp*1.329+v*1.673-7.425;n*=.489
 }
 return f*.524
}
// The metro enters two spurs of the outer ridge. Leave the valley
// flat at each abutment, then bury the last metres of track in the hill.
export const railMouths=[-600,383]
function subwayHill(x,z){
 const portal=z<0?railMouths[0]:railMouths[1]
 const t=(z-portal)*Math.sign(portal)
 if(t<=-4.1)return 0
 const u=Math.abs(x-198)
 const side=smooth(u,13.5,42)
 const ridge=38+field(x*.018,z*.024)*25
 const shoulder=smooth(u,27,105)
 const pocket=smooth(t,-1+11*(1-side)+shoulder*10,23+8*(1-side)+shoulder*71)
 const baffle=(1-smooth(u,46,118))*(.91+.09*side)
 return ridge*pocket*baffle*(1-smooth(t,206,468))
}
// A wooded cutting encloses both far ends of the historic line. At
// the south works, the carriage shed covers the first part of this cut.
export const oldMouths=[-580,376]
function railwayCut(x,z){
 const a=Math.abs(x-193)
 const q=(z<0?-1:1)*(z-(z<0?oldMouths[0]:oldMouths[1]))
 if(q<-20||a>191)return 0
 const edge=smooth(a,9,64),m=field(.018*x,.021*z)
 const profile=smooth(q,(z<0?23:11)-18*edge,(z<0?39:29)+24*edge)
 return (21+27*m)*profile*(1-smooth(a,24,172))*(1-smooth(q,246,468))
}
function altitude(x,z,dem){
 const {mountain,old,city,rail,coreX,south,north}=dem
 const X=Math.max(0,Math.abs(x)-coreX),Z=Math.max(0,z-south,north-z)
 const d=Math.sqrt(X*X+Z*Z)
 const metro=old?railwayCut(x,z):rail?subwayHill(x,z):0
 if(!d)return metro
 const railBase=rail?smooth(Math.abs(x-(old?193:198)),old?46:22,old?145:112):1
 const hills=relief(x,z)
 const lift=mountain?177:old?58:city?108:139
 const mask=mountain?smooth(d,0,295):smooth(d,0,styleRadius(city,old))
 const level=lift*(.173+.976*hills)*mask
 return Math.max(level*railBase,metro)
}
const styleRadius=(city,old)=>old?521:city?563:437
function ground(k,dem){
 const X=182,Z=226,w=2420,d=3028,cz=-426
 const mountains=new T.PlaneGeometry(w,d,X,Z).rotateX(-Math.PI/2)
 const position=mountains.attributes.position,tints=[],H=new Float32Array(position.count)
 const {mountain,old}=dem
 const c=new T.Color(),dark=new T.Color(old?0x73703e:mountain?0x183828:0x284139)
 const mid=new T.Color(old?0xb49150:mountain?0x627540:0x597242)
 const cliff=new T.Color(mountain?0x737774:0x887655)
 for(let i=0;i<position.count;i++){
   const x=position.getX(i),z=position.getZ(i)+cz
   const h=H[i]=altitude(x,z,dem)
   position.setXYZ(i,x,h-(h<.115?.368:.155),z)
 }
 mountains.computeVertexNormals()
 for(let i=0;i<position.count;i++){
   const x=position.getX(i),z=position.getZ(i),h=H[i]
   const moisture=field(x*.022,z*.024)*.461+field(x*.008,z*.008)*.54
   const steep=1-mountains.attributes.normal.getY(i)
   c.copy(dark).lerp(mid,smooth(moisture,.262,.872))
   c.lerp(cliff,smooth(steep,.081,.296)*.573)
   c.multiplyScalar(.811+.246*field(x*.072,z*.057)+.19*smooth(h,55,140))
   tints.push(c.r,c.g,c.b)
 }
 mountains.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 const mass=new T.Mesh(mountains,k.materials.hillside);mass.name='山脊 · 坡林'
 k.group.add(mass)
 // Match the actual two triangles of each terrain cell. A pilot far
 // beyond the campus never sinks into an analytic approximation.
 const sample=(x,z)=>{
    const fx=sat(x/w+.5)*X,fz=sat((z-cz)/d+.5)*Z
    const i=Math.min(X-1,Math.floor(fx)),j=Math.min(Z-1,Math.floor(fz)),dx=fx-i,dz=fz-j
    const at=j*(X+1)+i
    if(dx+dz<=1)return H[at]*(1-dx-dz)+H[at+1]*dx+H[at+X+1]*dz
    return H[at+X+2]*(dx+dz-1)+H[at+1]*(1-dz)+H[at+X+1]*(1-dx)
 }
 k.grid.ground=p=>sample(p.x,p.z)
 return sample
}

// Keep the original layout stream independent of the resolution of the
// terrain, so previous saved flights still find trees in the same places.
function layoutStream(k,dem){
 const {mountain,city,rail}=dem,mx=mountain?280:city?365:335
 const south=mountain?215:234,north=mountain?-336:city?-612:-485
 const r=k.rng
 for(let i=0;i<161*181;i++)r()
 for(let j=0;j<(mountain?1610:790);j++){
   const a=r()*2*Math.PI,rad=1+r()**2*.51
   const x=Math.cos(a)*mx*rad,z=Math.sin(a)*(south-north)*.5*rad+(south+north)*.5
   if(rail&&Math.abs(x-195)<30)continue
   if(Math.abs(x)<mx-10&&z>north-10&&z<south+10)continue
   r();r();r()
 }
}
function silva(k,sample,dem){
 const {mountain,old,rail,city,coreX,south,north}=dem
 const r=rng(mountain?84103:old?3721:city?1284:9187)
 const trees=mountain?6253:old?3371:2401
 for(let j=0;j<trees;j++){
   const flank=r()>.45,sgn=r()>.5?1:-1
   const f=r()**1.565,dist=mountain?8+f*411:old?12+f*554:16+f*466
   const x=flank?(coreX+dist)*sgn:(r()-.5)*2*(coreX+dist)
   const z=flank?north+(south-north+2*dist)*r()-dist:sgn<0?north-dist:south+dist
   if(rail&&Math.abs(x-(old?193:198))<16)continue
   if(old&&Math.abs(x-193)<48&&z>=251&&z<422)continue
   if(old&&z>-609&&z<-560&&Math.abs(x-193)<36)continue
   if(mountain&&z>190&&z<257&&Math.abs(x)<88)continue
   if(mountain&&z<-345&&z>-476&&Math.abs(x+96)<(z<-453?5:z<-415?23:10))continue
   if(mountain&&Math.abs(x+193)<12&&z>-340&&z<270)continue
   const h=sample(x,z),m=field(x*.011,z*.012)
   if(mountain&&m<.15+.324*smooth(h,61,129)&&r()<.75)continue
   const age=r(),tall=(mountain?14.56:10)*(1+age*.71)*(.633+.617*m)*(1-.28*smooth(h,74,140))
   const pine=mountain&&r()<.647
   const a=r()*3.14,y=h+tall*(pine?.41:.539)-.41
   const c=pine?(m>.55?0x366349:0x29513e):old&&m>.52?0x9c692e:mountain?0x476a3c:0x476841
   const w=tall*(pine?.722:1.181),F=pine?'fir':'crown',V=(.648+r()*.571)*(pine?1.329:1.17)
   for(let n=0;n<2;n++)k.stamp('plane',F,x,y,z,w,tall*(pine?1.36:1.211),1,c,[n===0?.127:-.157,a+n*1.57,n*.118,'YXZ'],V)
   if(!pine||j%3!==1)k.stamp('plane','crown',x,y+tall*(pine?.045:.122),z,w*(pine?.813:1),w*.873,1,c,[-1.23,a,.293,'YXZ'],V*1.12)
   k.stamp('branch','wood',x,h+tall*.245,z,.509,tall*.739,.516,old?0x624735:0x4e4335)
   if(dist<132){
     k.stamp('plane',F,x,y+.063*tall,z,w*.861,tall*(pine?1.33:1.082),1,c,[-.133,a+.865,-.131,'YXZ'],V*1.136)
     if(j%3===0)k.stamp('plane','crown',x,h+tall*.241,z,w*.846,tall*.53,1,c,[-.283,a-.66,.271,'YXZ'],V*.87)
   }
   if(mountain&&j%5===0&&dist<190){
     k.body(x,h+tall*.251,z,.423,tall*.591,.428,'tree')
   }
 }
}
export function ridges(k){
 const mountain=k.id==='emei',old=k.id==='tangshan',city=k.id==='xipu'
 const dem={mountain,old,city,rail:k.id==='east'||old,
   coreX:mountain?291:old?382:city?611:496,
   south:mountain?236:old?277:city?415:339,
   north:mountain?-366:old?-576:city?-825:-626}
 layoutStream(k,dem)
 ground(k,dem)
 // Pick up the final ground profile after the campus-specific relief.
 return ()=>silva(k,(x,z)=>k.grid.ground({x,z}),dem)
}
