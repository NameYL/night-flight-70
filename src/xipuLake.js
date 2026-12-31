import * as T from 'three'
import {rng,light} from './campusKit.js'
import {bridgeHeight} from './xipuTraffic.js'
import {plate} from './campusCraft.js'
import {seat} from './campusLife.js'
const duo=[-1,1],pi=Math.PI
const railing=0x484a48,cap=0xa48b73,cream=0xe1ceb1,slab=0xa59888

// A single concave basin with a neck leading to a smaller lake and island.
// The library occupies the southern scoop. Draw its deck over the water.
function edge(){
 const pts=[[-280,-264],[-251,-246],[-211,-247],[-169,-232],[-128,-232],[-92,-220],[-75,-217],[-65.4,-220]]
 for(let i=-10;i<=10;i++)pts.push([70.61*Math.sin(i*.108),-242+70.61*Math.cos(i*.108)])
 pts.push([65,-220],[76,-221],[93,-216],[112,-224],[134,-225],[151,-242],[168,-244],[185,-216],[211,-207],
    [240,-212],[273,-201],[299,-215],[307,-237],[295,-256],[295,-291],[270,-310],[235,-297],[198,-299],
    [174,-285],[155,-273],[136,-285],[107,-300],[81,-296],[57,-304],[23,-303],[4,-291],[-33,-290],
    [-79,-302],[-105,-291],[-112,-284],[-140,-279],[-169,-281],[-204,-270],[-231,-277],[-266,-286])
 const path=new T.CatmullRomCurve3(pts.map(([x,z])=>new T.Vector3(x,0,z)),true)
 path.arcLengthDivisions=1584
 return path
}
function rushes(k,x,z,rnd,n){
 for(let i=0;i<n;i++){
   const px=x+(rnd()-.5)*5.16,pz=z+(rnd()-.5)*4.75
   const h=.494+rnd()*.75,a=rnd()*6.283
   for(const t of [0,1.55])k.stamp('plane','grass',px,.298*h,pz,h,1.16*h,1,i%3?0x769236:0x94a845,[.24,a+t,.18,'YXZ'],1.39)
   if(i%6===0){
     k.rod([px,0,pz],[px+.12,h+.11,pz],.014,0x749648)
     k.post(px+.12,h+.122,pz,.054,.32,0x774728)
   }
 }
}
function rock(k,x,z,sz,a,rnd){
 k.stamp('leaf','solid',x,.092,z,sz,sz*(.483+rnd()*.331),sz*.764,[0x998772,0x737164,0x99987f,0x666962][Math.floor(rnd()*4)],
  [a*.22,a,rnd()*.57,'YXZ'])
}
function grove(k,x,z,n,h,rnd){
 for(let i=0;i<n;i++){
   const X=x+(rnd()-.5)*12,Z=z+(rnd()-.5)*9.2
   k.tree(X,Z,h*(.61+rnd()*.55),i===0?'willow':i%4===0?'gold':'leaf')
 }
}
function shoreline(k,rnd){
 const ring=edge(),N=242,shape=[]
 const point=(i,offset=0,y=0)=>{
   const t=((i/N)%1+1)%1,p=ring.getPointAt(t),a=ring.getTangentAt(t)
   return [p.x-offset*a.z,y,p.z+offset*a.x]
 }
 for(let i=0;i<N;i++){
   const [x,,z]=point(i)
   // ShapeUtils uses the XY convention. Negate Z to keep the top face up.
   shape.push(new T.Vector2(x,-z))
   const next=point(i+1)
   if(Math.max(Math.abs(x),Math.abs(next[0]))<72&&z>-232)continue
   const bridge=[-236,-108,108,236].some(u=>Math.abs(u-x)<11)
   const jetty=z<-264&&[[85,13],[36,11],[-10.7,12]].some(([u,w])=>Math.abs(x-u)<w)
   const west=z<-245&&x<=-132
   const wild=Math.abs(x)>88&&((z>-251&&x>168&&x<230)||x<-160||x>252||x>136&&x<197)
   const wall=(u,y,w,h,c,join=0)=>{
     const a=point(i,u,y),b=point(i+1,u,y),l=Math.hypot(b[2]-a[2],b[0]-a[0])
     k.stamp('box',u>1?'pave':'solid',(a[0]+b[0])/2,y,(a[2]+b[2])/2,w,h,l+join,c,Math.atan2(b[0]-a[0],b[2]-a[2]))
   }
   // Joins of the promenade share the same outer and inner control
   // points. No long straight curb runs through the middle of the water.
   if(wild&&!bridge){
     for(let j=0;j<4;j++){
       const [X,,Z]=point(i+j*.25,rnd()*.98-.52)
       rock(k,X,Z,1+rnd()*1.71,rnd()*3.68,rnd)
     }
     if(!(i%2)){
       const [X,,Z]=point(i,-1.29)
       rushes(k,X,Z,rnd,11)
     }
   }else{
     wall(.229,.101,1.37,.631,slab,.29)
     wall(.216,.441,1.416,.122,0xbdb5a7,.219)
     if(!jetty&&!bridge&&i%6<=3){
       for(const y of [.848,1.352])wall(.538,y,.102,.099,y<1?railing:cap,.061)
       for(let n=0;n<=2;n++){
         if(n===2&&i%6!==3)continue
         const p=point(i+n/2,.531,.914)
         k.post(...p,.059,.91,railing)
       }
     }
   }
   if(bridge)continue
   if(!wild||west){
     wall(2.945,.034+(i%2)*.008,4.87,.181,0x958d80,.67)
     wall(5.393,.167,.281,.186,0xab9988,.45)
   }
   if(!jetty&&i%4===1){
     const [x,,z]=point(i,wild?6.7:5.916)
     k.lamp(x,z,3.91,0xffca77)
   }
   const [X,,Z]=point(i,wild?4.917:7.58)
   if(jetty||Math.abs(X)<87&&Z>-234||Math.abs(X-124)<9&&Z>-216||Math.abs(X+116)<11&&Z< -285||
     Math.abs(X-18)<17&&Z<-277||[108,236].some(u=>Math.abs(u-Math.abs(X))<9.8))continue
   if(i%2===1||wild){
      const H=6.1+rnd()*6.46
      k.tree(X,Z,H,(i%4===3||wild&&i%5===0)?'willow':i%7?'leaf':'gold')
      if(i%4===1&&!wild){
        const p=point(i+.43,8.771)
        k.tree(p[0],p[2],H*.617,'leaf')
      }
   }
 }
 for(const tri of T.ShapeUtils.triangulateShape(shape,[])){
   for(const i of tri)k.lakeVertices.push(shape[i].x,0,-shape[i].y)
 }
 // Granite facing around the outer concrete stair towers.
 for(const s of duo){
   const corners=[[58.085,-210.049],[62.95,-221.39],[78.021,-220.429],[87.993,-215.899],[91.93,-204.741],[79.334,-191.625]]
   if(!k.geos.libraryIsland)plate(k,'libraryIsland',corners)
   k.stamp('libraryIsland','pave',0,.23,0,1,.773,1,0xb1a393,s<0?[0,0,pi]:0)
   k.hedge(79.3*s,-217.362,8.471,2.77,false,.565)
   k.hedge(67.31*s,-217.491,9.011,2.941,false,.561)
   for(let i=0;i<3;i++){
     k.tree(s*(90.281+3.52*i),-214.219+rnd()*3.16,9.89+rnd()*3,i?'leaf':'willow',.429)
   }
   k.hedge(s*50.629,-197.203,7.087,2.066,false,.958)
   for(let i=0;i<5;i++){
     const z=-314.247+(rnd()-.5)*4.1,h=7.45+rnd()*4.87
     const x=s>0?[48,57,66,74,97][i]:-(43.87+i*9.92)
     k.tree(x,z,h,i%2?'gold':'leaf')
   }
 }
}

// Three staggered landings join the north paths to the water. The
// center of each terrace remains open to an approach across the lake.
function landings(k){
 for(const [x,shore,w] of [[-10.71,-289.76,16.122],[36.56,-303.863,13.079],[85.038,-295.924,17.96]]){
   const z=shore+.214
   k.stamp('box','pave',x,.218,z-4.191,w+.731,.692,6.855,0xb5aa9c)
   k.stamp('box','wood',x,.352,z+3.331,w,.657,9.038,0x90644d)
   k.body(x,.344,z+.141,w,.709,14.682)
   k.box(x,.353,z+7.812,w+.37,.644,.238,0x694635)
   for(let i=0;i<3;i++)k.box(x,.428-i*.152,z-7.782-.613*i,w+.864,.271,.666,cream)
   for(const s of duo){
     const X=x+s*(w/2-.237)
     k.box(X,1.536,z+2.423,.132,.115,10.715,cap)
     k.box(X,1.134,z+2.423,.092,.093,10.715,railing)
     for(let j=0;j<=5;j++){
        const Z=z-2.932+j*2.114
        k.post(X,.858,Z,.088,1.423,railing)
        if(j===0||j===5){
           k.post(X,1.638,Z,.19,.167,0xffc084,1.622)
           k.pool(X,Z,5.72,7.812,light,.697,.734)
        }
     }
     k.post(X-s*.384,-.325,z+6.765,.326,1.484,cap)
     k.box(X-s*1.528,1.531,z+7.589,3.197,.119,.178,cap)
     k.post(X-s*3.087,.801,z+7.592,.089,1.532,railing)
     seat(k,x+s*(w*.5-2.562),z-.448,1,.699)
     k.hedge(x+s*(w*.5-1.341),z-4.805,2.15,3.36,true,.551)
   }
 }
}

function islet(k,rnd){
 const x=211,z=-250,N=29,p=[]
 for(let i=0;i<N;i++){
    const a=i*pi*2/N
    const xx=x+16.8*Math.cos(a)+1.78*Math.sin(5*a),zz=z+9.26*Math.sin(a)-4.53*Math.cos(a)
    p.push([xx,zz])
    rock(k,xx,zz,2.229+1.598*rnd(),a,rnd)
    if(i%3===0)rushes(k,xx,zz,rnd,14)
 }
 plate(k,'egretIsland',p)
 k.stamp('egretIsland','lawn',0,.191,0,1,.797,1,0x779047)
 k.body(x,.279,z,23.44,.921,10.96)
 grove(k,208,-250,8,10.71,rnd)
 grove(k,219,-252,4,7.1,rnd)
 for(let i=0;i<27;i++){
   const a=rnd()*6.28
   k.stamp('plane','crown',x+Math.cos(a)*13.81,1.097,z+Math.sin(a)*7.26,4.81,2.692,1,i%5?0x609549:0x9a8e36,[-.564,a,.22,'YXZ'],1.291)
 }
 // A small timber observation platform opposite the island.
 k.stamp('box','wood',209,.48,-291.897,18.426,.621,13.27,0xb08c65)
 k.body(209,.419,-291.87,18.3,.826,13.22)
 for(let i=0;i<9;i++){
    k.post(200.343+i*2.188,.932,-285.619,.092,1.843,railing)
    k.post(200.343+i*2.188,1.839,-285.619,.157,.105,0xeeb565,1.44)
 }
 k.box(209,1.77,-285.619,17.47,.119,.116,cap)
 for(const s of duo){
   k.box(209+s*8.71,1.796,-291.848,.115,.112,12.43,cap)
   for(let i=1;i<=6;i++)k.post(209+s*8.71,.922,-285.619-i*2.021,.087,1.843,railing)
   seat(k,209+s*4.811,-291.43,1,.79)
 }
}

function bridge(k,x,from,to,h,veh){
 const w=veh?16.98:9.647,L=to-from,n=veh?36:32,gap=L/n
 const wood=veh?0x57626c:0x92705d,trim=veh?0x9c9993:0xd0be9e
 const deck=i=>bridgeHeight(i/n,h)
 for(let i=0;i<n;i++){
   const z=from+(i+.5)*gap,first=deck(i),last=deck(i+1)
   const slope=Math.atan2(first-last,gap),y=(first+last)*.5,len=Math.hypot(gap,first-last)
   const ang=[slope,0,0]
   k.box(x,y-.544,z,w-.05,.767,len+.043,trim,ang)
   k.stamp('box',veh?'asphalt':'pave',x,y-.082,z,w-.321,.207,len+.052,wood,ang)
   k.body(x,y-.411,z,w-.3,.912,gap+.015,'bridge')
   if(veh&&i%3!==1)k.box(x,y+.044,z,.141,.022,len,0xe6cd9b,ang)
   for(const s of duo){
      const X=x+s*(w/2-.261)
      k.box(X,y+.027,z,.511,.327,len+.066,slab,ang)
      k.box(X,y+1.223,z,.17,.112,len+.096,cap,ang)
      k.box(X,y+.567,z,.122,.09,len+.091,railing,ang)
      k.box(X,y-.457,z,.619,.216,len+.046,0xedcc8c,ang,1.13)
      k.body(X,y+.61,z,.32,1.286,gap,'bridge')
      for(let j=0;j<3;j++){
         const Z=from+(i+j/3)*gap,H=deck(i+j/3)
         k.box(X,H+.739,Z,j?.063:.171,1.113,j?.071:.206,j?railing:trim)
      }
      if(i%6===1){
         const Z=z-gap*.5
         k.box(X,first+1.395,Z,.51,2.776,.603,slab)
         k.box(X,first+3.044,Z,.47,.627,.47,light,0,2.166)
         k.box(X,first+3.404,Z,.621,.137,.621,railing)
         k.glows.push(X,first+2.983,Z)
         k.pool(X,Z,11,11,light,.59,first+.136)
      }
      if(i%6===0&&i>0){
         const Z=z-gap*.5,H=deck(i)
         k.box(X-s, .45*H,Z,veh?2.926:1.96,H*.942,1.71,slab)
         k.box(X-s,H-.958,Z,veh?3.701:2.314,.561,2.541,cap)
         k.body(X-s,.45*H,Z,veh?2.82:1.78,H*.931,1.711)
      }
   }
   if(!veh&&i%2===0){
     k.box(x,y+.032,z,8.775,.027,.126,0xae9780,ang)
   }
 }
 if(veh){
   // Steel through arches flank the roadway. The hangers stay off the lanes.
   for(const side of duo){
     const X=x+side*(w*.5+.31)
     let prev
     for(let i=6;i<=30;i++){
       const y=deck(i),z=from+i*gap,top=y+15.779*Math.sin((i-6)*pi/24)
       if(prev)k.rod(prev,[X,top,z],.328,cream)
       if(i%2===1){
          k.rod([X,top,z],[X,y-.236,z],.081,railing)
          k.box(X-side*.288,y-.102,z,.983,.286,.51,cream)
       }
       if(i>6)k.body(X,(prev[1]+top)/2,z-gap/2,.561,Math.abs(prev[1]-top)+.576,gap)
       prev=[X,top,z]
     }
   }
 }
}
export function xiLake(k){
 const rnd=rng(2017)
 shoreline(k,rnd)
 islet(k,rnd)
 landings(k)
 for(const x of [-108,108])bridge(k,x,-320,-198,3.132,false)
 bridge(k,-236,-317,-211,5.63,true)
 bridge(k,236,-323,-182,6.877,true)
 k.road(-236,6.5,19,435)
 k.road(236,21,19,406)
 k.road(-236,-453.5,18,273)
 k.road(236,-456.5,18,267)
 for(const s of duo){
   k.stamp('box','pave',s*166.33,.063,-326.23,112.534,.152,8,0x9a9083)
   k.lights(s*166.32,-326.227,105.32,7.83,21.41,4.7)
 }
}
