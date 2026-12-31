import {valley} from './emeiVale.js'
import {seat,square,bikes,entrance,stair,zebra} from './campusLife.js'
import {light,brick,paper,ink,stone,rng} from './campusKit.js'
import {stadium} from './campusDetails.js'
import {windows,lettering} from './campusCraft.js'
import {relief,eastGate} from './emeiCraft.js'
import {minghu} from './emeiMinghu.js'
import {trialLine} from './emeiRail.js'
import {dormitories,climbingWalk} from './emeiTerrace.js'

const pi=Math.PI
function walk(k,width,points,y=.071,stone=0xaeaa9d){
 for(let j=1;j<points.length;j++){
   const [x,z]=points[j-1],[a,b]=points[j],angle=Math.atan2(a-x,b-z)
   const length=Math.hypot(a-x,b-z)+(j>1||j<points.length-1?width*.36:.032)
   k.stamp('box','pave',(x+a)*.5,y-.22+j*.001,(z+b)*.5,width,.44,length,stone,angle)
 }
}

function parterre(k,x,z,w,d,flowers=true){
 k.hedge(x,z,w,d,flowers)
 k.box(x,.213,z,w+.63,.46,d+.63,0xa3917d)
 k.box(x,.461,z,w+.74,.096,d+.74,0xcdc0a3)
 k.box(x,.55,z,w+.15,.095,d+.15,0x234a35)
}

function promenade(k){
 const random=rng(1888)
 k.road(0,54,12.78,309)
 k.road(-15,62,338,13)
 k.road(40,-58,177,8,'path')
 for(const s of [-1,1]){
   for(const [a,b] of [[-95,-62],[-54,55],[69,208]]){
     walk(k,6.73,[[s*9.83,a],[s*9.83,b]])
     k.box(9.84*s,.086,(a+b)*.5,.33,.02,b-a,0xdca655)
     k.box(13.11*s,.127,(a+b)*.5,.23,.22,b-a,0xa89c85)
   }
   // Leave both side bays of the arch open for pedestrian traffic.
   for(const d of [-1,1]){
     const center=142+d*6.41
     k.box(7.76*s,.158,center,2.39,.25,9.21,0xafa797)
     k.box(7.77*s,.318,center,2.07,.08,8.57,0x3c582d)
     k.hedge(7.77*s,center,1.91,8.43,true)
     parterre(k,16.14*s,142+d*8.68,3.96,8.8)
   }
   k.box(15.3*s,.03,142,5.36,.23,7.7,0xa59b89)
   for(const z of [166,182,197,114,95,77,-19,-41]){
     parterre(k,s*12.11,z,1.91,8.76,Math.abs(z)%3>0)
     k.box(11.34*s,.43,z+4.22,1.87,.64,.18,ink)
     k.box(11.34*s,.49,z+4.327,1.49,.146,.08,0xffdbc7,0,1.24)
   }
   for(const z of [194,176,158,126,105,85,47,27,8,-12,-34,-71]){
     k.lamp(s*12.49,z,5.52,light,true)
   }
   for(let i=0;i<25;i++){
     const z=191-i*11.54
     if(Math.abs(z-142)<8||Math.abs(z-62)<9||Math.abs(z+58)<5||Math.abs(z-119)<3.6||Math.abs(z-s*5)<3.81||z< -71)continue
     const byGate=Math.abs(z-142)<28
     k.tree(s*((byGate?21:15.69)+random()),z,byGate?10+random()*3:12.42+random()*5,i%5===1?'pink':'leaf')
     if(i%2===0)k.tree(s*(byGate?29:24),z+2,12+random()*6,'pine')
   }
   k.tree(s*17.75,159.77,s>0?15.75:16.42,s>0?'pink':'leaf')
   for(const z of [36,20,-15,-33,103,184])seat(k,s*15.5,z)
   // White side rails return into the compound wall, framing the approach.
   for(const sign of [-1,1])for(let j=0;j<5;j++){
     const x=13.33*s,z=142+sign*(2.1+j*1.89)
     k.box(x,.63,z,.23,1.13,.24,0xb3aa94)
     k.box(x,1.2,z,.39,.16,.36,paper)
     for(const h of [.36,1.01])k.box(x,h,z+sign*.94,.14,.17,1.95,0xccc6b2)
   }
 }
 zebra(k,0,51,12);zebra(k,0,72,12);zebra(k,0,-49,12)
 walk(k,7,[[0,-99],[11.3,-99],[15,-94]])
 walk(k,8,[[15,-199],[15,-229]])
 walk(k,4,[[-61,-203],[-61,-221],[-57,-229]])
 walk(k,6,[[-6,119],[-155,119],[-183,106]])
 walk(k,5,[[6,119],[131,119],[177,107]])
 for(const x of [-16.6,16.6]){
   // Direction boards are readable at human height, off the optical axis.
   const z=x<0?129:113
   k.box(x,1.51,z,.34,3.03,.33,ink)
   for(const [j,name] of (x<0?['明湖　↑','试验铁道　←']:['图书馆　↑','田径场　→']).entries()){
     k.box(x,2.76-j*.75,z,3.92,.63,.21,ink)
     k.sign(name,x,2.77-j*.75,z+.12,3.81,.54,{border:false,base:'#143d36',ink:'#e2e5ca',glow:.98})
   }
 }
}

function cycad(k,m,x,z,scale=1){
 k.post(x,.89,z,.28*scale,1.78,0x634025)
 for(let i=0;i<22;i++){
   const a=i*2.399,r=(1.33+.29*Math.sin(i))*scale
   const at=(t,s=0)=>[x+r*t*Math.sin(a)+s*Math.cos(a),1.47+scale*(1.99*Math.sin(2.33*t)-1.13*t+.49*Math.sin(i*.9)*t),z+r*t*Math.cos(a)-s*Math.sin(a)]
   const c=i%3?0x3a743c:0x608934
   for(const s of [-1,1]){
     m.tri(at(.03),at(.56,s*.166),at(.56),c)
     m.tri(at(.56),at(.56,s*.166),at(1),c)
   }
 }
}

// Recessed lending desk between two glazed room bays. The central doors are
// parked either side of the entrance. The veranda and entry remain flyable.
function readingRoom(k){
 const glass=windows(k),random=rng(175)
 const metal=0x525459,walnut=0x915937
 const swatches=[0x2d4a64,0x4b6456,0xb56e4c,0xe3cd8e,0xd19f72,0x813e2f,0xc97542]
 const desk=61.96
 k.body(61,.43,-13.27,35,.86,11.63)
 k.box(65,3.87,-14.33,26,.21,7.43,0xb1946e)
 k.stamp('box','wood',64.87,.896,-13.71,26.1,.084,7.91,0xc79466)
 k.block(65,2.34,-17.56,25.63,3.11,.24,0x624230)
 k.box(desk,2.71,-17.31,5.83,1.97,.27,0x394942)
 k.box(desk,3.62,-17.05,5.92,.08,.16,0xffdda0,0,1.66)
 lettering(k,'借阅服务',desk,2.98,-17.128,4.17,.74,{ink:'#fff1c8',power:1.16})
 k.block(desk,1.41,-15.79,5.7,1.14,1.12,walnut)
 k.box(desk,2.01,-15.79,5.91,.14,1.21,0xdca776)
 for(let j=-11;j<=11;j++)k.box(desk+j*.235,1.48,-15.2,.084,.92,.085,0xb98055)
 for(const s of [-1,1]){
   const X=desk+s*1.96
   k.box(X,2.24,-15.69,.14,.32,.12,metal)
   k.box(X,2.42,-15.69,.84,.48,.09,ink)
   k.box(X,2.42,-15.64,.79,.44,.015,0x437475,0,.86)
   k.box(X,2.49,-15.62,.59,.055,.016,0xa9ccc4,0,1.23)
   for(let j=0;j<3;j++)k.box(X-.11,2.39-j*.043,-15.62,.37,.022,.016,paper,0,.95)
   for(let j=0;j<4;j++)k.box(desk+s*.96,2.12+j*.079,-15.55,.54,.074,.41,swatches[2+j],s*.089*j)
   k.box(desk+s*3.19,2.34,-13.96,.22,3.24,7.01,0x8e5c40)
   k.body(desk+s*3.19,2.34,-13.96,.22,3.24,7.01)
   k.box(desk+s*2.61,2.29,-10.19,.12,2.85,.16,metal)
   k.stamp('plane',glass,desk+s*2.88,2.24,-10.17,.55,2.61,1,0xf5e9da)
   k.box(desk+s*2.68,2.21,-10.064,.058,.78,.08,paper)
   for(const y of [1.91,2.51])k.box(desk+s*2.68,y,-10.11,.075,.059,.158,metal)
 }
 for(const [a,b] of [[52.19,58.76],[65.14,77.89]]){
   const span=b-a,x=(a+b)/2,z=-10.51
   k.body(x,2.36,-13.93,span,2.98,6.94)
   k.stamp('plane',glass,x,2.28,z,span,2.81,1,0xf2dfb6)
   for(const y of [.99,3.21,3.72])k.box(x,y,z+.06,span,.11,.14,metal)
   const n=Math.round(span/1.62)
   for(let j=0;j<=n;j++)k.box(a+span*j/n,2.28,z+.08,.088,2.81,.13,metal)
   const outer=a<60?a:b
   k.box(outer,2.34,-13.91,.27,3.18,7.02,walnut)
   for(let j=0;j<n/2;j++){
     const X=a+(j+.5)*span/(n/2)
     k.box(X,3.71,-13.34,2.63,.062,.22,0xffecb5,0,1.69)
     k.box(X,3.71,-16.26,2.66,.062,.22,0xffe6b0,0,1.97)
     k.pool(X,-13.63,4.73,8.52,0xffc56b,.49,1.03)
     k.box(X,2.17,-16.63,2.96,2.37,.67,0x452b21)
     for(let row=0;row<5;row++){
       const y=1.06+row*.44
       k.box(X,y,-16.37,3,.056,.8,0xc79061)
       for(let column=0;column<17;column++){
         const x1=X+(column-8)*.166
         const h=.218+random()*.169
         const hue=swatches[Math.floor(random()*swatches.length)]
         k.box(x1,y+.024+h*.5,-16.16,.134,h,.27,hue,0,.43)
       }
     }
     for(const s of [-1,1]){
       k.box(X+s*1.42,2.17,-16.42,.089,2.36,.81,0xa5663a)
       k.box(X+s*.84,1.27,-12.76,.096,.72,.73,metal)
       k.box(X+s*.68,1.2,-13.72,.56,.54,.5,0x505c49)
       k.box(X+s*.68,1.67,-13.93,.59,.45,.136,0x728375)
     }
     k.box(X,1.68,-12.76,2.42,.13,1.04,0xb87e4a)
     k.box(X,1.78,-12.56,.55,.058,.41,paper,[0,-.17,0])
     k.box(X+.7,1.96,-12.72,.046,.53,.056,metal)
     k.box(X+.57,2.23,-12.72,.47,.15,.27,0xeabc76,0,1.32)
   }
 }
 k.box(desk,3.72,-10.19,6.78,.29,.24,metal)
 k.box(desk,3.61,-10.07,6.67,.071,.12,0xffe1ac,0,1.76)
 k.pool(desk,-11.89,7,12,light,.51,.93)
 for(const s of [-1,1]){
   const xx=desk+s*11.37
   for(const z of [-7.55,-6.43,-5.24]){
     const y=.94-(z+7.55)*.284
     k.post(xx,y+.41,z,.058,.95,metal)
   }
   k.rod([xx,1.81,-7.66],[xx,1.12,-5.02],.076,walnut)
 }
}

function library(k,m){
 // The sign tower stands between the original close-set vertical sun fins
 // and the exposed steel X braces of the later stair bay.
 const sand=0xdcd2bf,clay=0xa36252,steel=0x404a4c
 k.hall(61,-30,59,22,5,0xa97465)
 k.block(48.44,10.54,-16.22,8.91,21.08,7.62,clay)
 k.box(48.44,12.52,-12.33,7.36,15.69,.42,0xa19f93)
 k.sign('图书馆',48.44,12.64,-12.069,7.18,14.99,{vertical:true,base:'#eadfcc',ink:'#1c2631',border:false,glow:.58,font:'"Kaiti SC", STKaiti, KaiTi, serif'})
 for(const s of [-1,1]){
   k.box(48.44+s*4.11,10.38,-12.03,.54,20.61,.84,clay)
   k.box(48.44+s*3.69,12.53,-12.06,.123,15.92,.31,sand)
 }
 k.box(48.44,20.85,-16.44,9.37,.63,8.84,clay)
 for(const [start,width,count] of [[31.68,12.28,5],[53.4,6.14,3],[67.97,22.34,9]]){
   k.box(start+width/2,19.98,start>65?-18.03:-17.37,width+.32,.47,start>65?2.48:3.94,clay)
   k.box(start+width/2,17.8,-17.85,width,.14,2.36,sand)
   for(let i=0;i<=count;i++){
     const X=start+width*i/count
     const fin=start>65?1.36:2.47,z=-19.11+fin*.5
     const base=start<44?0:4
     k.stamp('box','sheet',X,10.13+base*.5,z,.34,20.41-base,fin,sand)
     k.box(X,10.35+base*.5,z+fin*.5,.246,20.11-base,.27,0xeee0c9)
     k.body(X,10.13+base*.5,z,.34,20.41-base,fin)
     // Align the window mullions with these narrow bays. The ground-floor
     // counter projects into the middle and east bays below the sun shades.
     if(i<count){
       const span=width/count
       k.stamp('plane','glass',X+span*.5,10+base*.5,-18.52,span-.018,19.82-base,1,0xc6b7a4)
     }
     if(!(i%3))k.box(X,20.43,-17.11,.39,.42,2.29,clay)
   }
   for(let j=1;j<5;j++)k.box(start+width/2,j*4,-17.89,width,.22,start>65?1.86:2.31,0xc5b29c)
 }
 const bay=63.71
 k.block(bay,12.21,-16.5,8.11,16.77,4.9,0x394958)
 k.stamp('plane','glass',bay,12.14,-14,7.84,15.76,1,0x77504a)
 for(let i=0;i<2;i++){
   const y=8.12+i*8.03
   for(const s of [-1,1]){
     k.stamp('box','metal',bay,y,-13.67+s*.12,10.77,.4,.31,steel,[0,0,s*.79])
     k.box(bay+s*3.93,y,-14.2,.46,8.12,1.4,sand)
     k.box(bay+s*3.51,y+3.43,-13.39,.61,.71,.17,steel)
   }
   k.box(bay,y+3.99,-14.19,8,.31,1.38,clay)
 }
 k.box(bay,20.59,-16.6,8.59,.44,6.36,steel)
 // Projecting roof, drip edge, soffit lights and recessed doors.
 k.block(58.81,4.31,-13.41,45,.59,10.39,paper,'bridge')
 k.box(58.81,4.28,-8.11,45.26,.63,.23,sand)
 k.stamp('box','metal',58.81,4.15,-7.96,45.26,.093,.11,steel)
 k.box(61,.43,-13.27,35,.86,11.63,stone)
 readingRoom(k)
 stair(k,62,-7.36,24)
 for(let i=0;i<8;i++){
   const X=37.4+i*6.14
   if(i!==4){
     k.box(X,2.14,-9.67,.42,4.26,.52,steel)
     k.box(X,2.16,-9.33,.33,4.29,.13,sand)
     k.body(X,2.14,-9.57,.44,4.26,.72)
   }
   if(i===7)break
   k.box(X+3.05,3.97,-8.81,4.87,.14,.14,0xffeba6,0,1.47)
   k.pool(X+3.05,-8.17,8,9,light,.58,.92)
 }
 walk(k,54,[[61,-9.1],[61,14.5]],.045)
 square(k,61,-.21,66,28,0x938d88)
 for(const s of [-1,1]){
   parterre(k,61+23.71*s,-6.17,13,3.4,true)
   k.tree(61+27.99*s,-5.41,8.89,'pink')
   cycad(k,m,61+18.96*s,-6.46)
   cycad(k,m,61+21.85*s,-5.49,.82)
   parterre(k,61+21*s,12.36,14,2.31,false)
   seat(k,61+17.5*s,8.36,-1)
   k.lamp(61+s*17.33,-3.61,4.11,light,true)
 }
 walk(k,6.12,[[12,5],[30,5]])
 walk(k,4.42,[[61,14],[61,55]])
 walk(k,5,[[92,5],[122,5]])
 bikes(k,71,6,8)
}

function court(k,m,x,z){
 const white=0xe5dfca
 k.box(x,.12,z,31,.27,17.49,0x5a7c74)
 k.box(x,.261,z,28,.044,15,0xa76348)
 k.box(x,.297,z,.107,.02,15,white)
 for(const s of [-1,1]){
   const X=x+14*s
   k.box(x,.301,z+7.44*s,28,.02,.115,white)
   k.box(X,.301,z,.113,.02,15,white)
   k.box(X-s*2.5,.29,z,4.81,.03,4.3,0xd08b65)
   k.post(X+s*.81,1.96,z,.16,3.61,0x4b6867)
   k.body(X+s*.81,1.96,z,.31,3.61,.31)
   k.body(X-s*1.04,3.41,z,.13,1.14,1.77)
   k.box(X,3.49,z,2.17,.19,.17,0x3f605d)
   k.box(X-s*1.04,3.41,z,.13,1.14,1.77,white)
   k.stamp('tire','solid',X-s*1.44,3.19,z,.81,.81,.81,0xdd4c32,[pi/2,0,0])
   const point=i=>[X-s*(1.04+6.7*Math.cos(i*pi/16)),.307,z+6.7*Math.sin(i*pi/16)]
   for(let i=-8;i<8;i++)m.beam(point(i),point(i+1),.1,.017,white)
   for(let i=0;i<5;i++){
     const z1=z+(i-2)*4.27
     k.box(X+s*1.44,1.81,z1,.096,3.66,.099,0x39574b)
   }
   for(const y of [.5,1.32,2.24,3.35])k.box(X+s*1.44,y,z,.046,.054,17.13,0x315142)
 }
}
function quadrangles(k,m){
 // Courtyard classrooms sit on the west of the avenue. Colonnades and
 // walkways link their entrances to the avenue, library and playing fields.
 k.hall(-58,-46,48,21,4,0xe1bba1)
 k.hall(-58,11,48,13,3,0xba9b82)
 for(const s of [-1,1]){
   k.hall(-58+s*23.5,-15.5,13,39,3,s<0?0xbd856f:0xd6af8a)
   k.box(-58+s*14.18,4.21,-15.45,5.73,.48,40,stone)
   k.body(-58+s*14.18,4.21,-15.45,5.73,.48,40,'bridge')
   for(let j=0;j<8;j++)k.block(-58+s*12.72,2.11,-33+j*5.12,.43,4.23,.43,paper)
   parterre(k,-58+s*7,-13,6.89,21.54)
   for(let j=0;j<3;j++)k.tree(-58+s*7,-20+j*7.33,7.32+j*.86,j%2?'pink':'leaf')
 }
 walk(k,37,[[-58,-35],[-58,4]],.064)
 entrance(k,-58,-35.25,11,.16)
 walk(k,5.91,[[-13,-5],[-28,-5]])
 walk(k,5.91,[[-13,25],[-162,25]])
 walk(k,6.41,[[-60,19],[-60,55]])
 k.hall(-70,93,79,19,4,brick)
 k.box(-70,12,102.71,14.42,3.38,.62,0x633829)
 k.sign('明诚堂',-70,12,103.09,14,3.11)
 k.hall(68,96,59,23,4,stone)
 k.hall(140,-17,32,17,4,0xb77857)
 for(const [x,z] of [[-70,103],[68,108],[140,-8]]){
   entrance(k,x,z,11,.16)
   k.box(x,4.02,z+1.84,14,.41,4.77,paper)
   for(const s of [-1,1])k.box(x+s*5.82,2.01,z+3.37,.32,4.03,.34,0x785f51)
   walk(k,14,[[x,z],[x,z+17]])
 }
 k.hall(-154,96,37,14,2,0xc08f79)
 k.hall(176,96,53,24,3,0xa57a60)
 k.hall(196,11,38,19,3,0xb98b77)
 k.hall(224,43,47,18,4,0xba916d)
 k.hall(-123,-74,47,16,4,0xad7158)
 k.hall(-58,-78,54,15,4,0x8b6a5c)
 court(k,m,-121,-34)
 court(k,m,-121,-15)
 court(k,m,-121,4)
 walk(k,5.79,[[-146,-63],[-146,25]],.067)
 walk(k,5.73,[[-96,51],[-96,-61]])
 walk(k,6.24,[[-56,-61],[-149,-61]])
 walk(k,4.08,[[-121,-66],[-121,-44]])
 walk(k,5.86,[[122,-58],[122,116]])
 walk(k,6.1,[[122,-37],[221,-37],[221,31]])
 walk(k,5.17,[[122,5],[178,5]])
 walk(k,5.22,[[149,62],[191,62],[191,22]])
 walk(k,5.31,[[143,-35],[143,-217],[92,-225],[92,-236]])
 walk(k,5.14,[[-104,-236],[-176,-236],[-182,-182]])
 // Terraced low seating at the running track, open to the mountain skyline.
 for(let j=0;j<6;j++){
   const y=.69+j*.62
   k.box(155.12-j*1.51,y*.5,-129,1.62,y,76,0xa69e8a)
   for(let i=0;i<4;i++)k.box(155.21-j*1.51,y+.08,-159+i*20,.66,.16,16,j%2?0x4b7773:0x326663)
 }
 k.body(151.3,1,-129,7.78,2,76)
}
function gardens(k,m){
 const wood=0x794d36
 // A wisteria arbour links the library terrace to a sheltered reading walk.
 walk(k,6.29,[[78,12],[78,42]],.061)
 walk(k,4.6,[[62,41],[79,41],[97,32],[122,31]],.077)
 for(const s of [-1,1]){
   const x=78+s*2.47
   k.stamp('box','wood',x,3.77,27.9,.33,.35,25.97,wood)
   for(let j=0;j<6;j++){
     const z=16.42+j*4.64
     k.stamp('box','wood',x,1.87,z,.33,3.74,.33,wood)
     k.box(x,.39,z,.59,.78,.59,0x837d75)
     k.body(x,1.92,z,.39,3.81,.39)
     for(const d of [-1,1])k.rod([x,2.71,z],[x,3.66,z+d*.86],.119,wood)
     if(j%2===1){
       k.box(x-s*.34,3.16,z,.25,.55,.25,0xffba61,0,1.56)
       k.box(x-s*.34,3.53,z,.36,.19,.34,ink)
       k.pool(x-s*.42,z,7.83,8.77,light,.44)
     }
   }
 }
 for(const s of [-1,1])k.stamp('box','wood',78+s*3.08,3.87,27.9,.155,.204,25.97,wood)
 for(let j=0;j<=46;j++){
   const z=15.38+.55*j
   k.stamp('box','wood',78,4.03,z,6.42,.19,.18,0xa4724b)
   const s=j%2?1:-1
   const x=78+s*(2.1+.51*Math.sin(j*.43))
   k.stamp('plane','crown',x,4.26,z,3.81,3.41,1,0x608a39,[-1.37,j*.18,.1])
   k.stamp('plane','crown',x+s*.55,4.13,z,2.81,1.4,1,0x528047,[.4,pi*.5,-.25])
   k.stamp('plane','crown',x+s*.76,4.16,z,2.91,1.25,1,0x3b642c,[-.27,j*.79,.15])
   m.beam([78+s*2.24,4.17,z],[x+s*1.21,4.13,z+.48],.092,.081,0x43552e)
   for(let i=0;i<3;i++){
     const xx=x+s*(.94+.12*i),zz=z+i*.21,h=1.12+.47*Math.sin(j+i)**2
     k.stamp('plane','crown',xx,4.22-h*.43,zz,.48,h,1,i===1?0xa47bc1:0x926da8,pi*.34+i*1.41)
   }
 }
 k.body(78,3.97,27.92,6.47,.39,25.67,'bridge')
 const lane=(points,width)=>{
   for(let i=0;i<points.length-1;i++){
     const a=points[i],b=points[i+1]
     const p=[a[0],.033,a[1]],q=[b[0],.033,b[1]]
     m.beam(p,q,width,.147,0xb5a790)
     k.stamp('pole','solid',q[0],.005,q[2],width,.192,width,0xb5a790)
   }
 }
 lane([[-60,46],[-68,43],[-77,44],[-88,50],[-96,48]],2.68)
 lane([[-30,25],[-33,32],[-31,36],[-22,41],[-13,39]],2.75)
 lane([[101,-58],[104,-44],[101,-33],[107,-18],[106,-6],[111,6]],3.53)
 lane([[32,-58],[29,-66],[30,-77],[41,-90],[58,-100]],3.26)
 lane([[-130,119],[-127,110],[-121,105],[-122,91],[-116,70]],3.53)
 for(const [x,z] of [[87,26],[93,23],[71,26],[29,37],[-41,38],[-80,35],[103,-29],[37,-73],[-124,94]]){
   k.disc(x,.18,z,7.64,.45,7.64,0xac9982)
   k.disc(x,.41,z,6.82,.15,6.82,0x476034)
   k.tree(x,z,9.6+Math.sin(z),Math.abs(x)%3?'leaf':'pink',.32)
   seat(k,x,z+4.43)
   k.lamp(x+3.59,z+1.11,3.81,light,true)
 }
 // Cover the grandstand with shallow, tensioned bays. Each rib terminates
 // on a rear mast, leaving the front row open to the running track.
 for(let j=0;j<=7;j++){
   const z=-167.5+11*j
   k.post(147.22,6.5,z,.23,13,0x786b62)
   k.body(147.22,6.5,z,.56,13,.56)
   k.rod([147.22,12.87,z],[157.57,10.32,z],.062,0xa8a7a2)
   k.rod([147.22,7.11,z],[154.22,10.16,z],.13,0xb7b1a8)
   m.beam([146.11,9.73,z],[157.57,10.32,z],.21,.22,0x8d8b81)
   if(j===7)continue
   const roof=(u,v)=>[146.13+u*11.4,9.82+u*.57+.89*Math.sin(v*pi)*(.4+Math.abs(1-2*u)),z+11*v]
   for(let a=0;a<6;a++)for(let b=0;b<6;b++){
     const u=a/6,v=b/6
     m.quad(roof(u,v),roof(u+1/6,v),roof(u+1/6,v+1/6),roof(u,v+1/6),0xddd9cb)
   }
   k.box(152.7,9.96,z+5.5,.37,.33,11.1,0x807971)
   k.box(152.7,9.75,z+5.5,.22,.15,8.78,0xffecba,0,1.62)
   k.pool(153.41,z+5.51,16,16,0xffce85,.49,4.11)
 }
 k.body(151.84,10.34,-129,11.33,1.42,77.3,'bridge')
}

function woodland(k){
 const random=rng(3652)
 for(let i=0;i<26;i++){
   k.tree(-259+random()*18,-232+i*15,15+random()*13,'pine')
   const X1=-156+random()*4,Z1=-88+i*5.22
   if(Math.abs(Z1-25)>4&&!k.solids.some(b=>b[6]==='tree'&&Math.hypot(X1-b[0],Z1-b[2])<2.54))k.tree(X1,Z1,8+random()*7,i%2?'leaf':'pine')
   if(i%3)k.tree(159+random()*66,137+i*3,12+random()*8.4,'pine')
   const X=-141+random()*254
   const z=-212-random()*13
   if(Math.abs(X+61)>8&&Math.abs(X-15)>7&&X<86&&Math.abs(X+96)>9&&!k.solids.some(b=>b[6]==='tree'&&Math.hypot(X-b[0],z-b[2])<3.31))k.tree(X,z,7+random()*6,i%3?'pine':'pink')
 }
 for(const [x,z,count,direction] of [
   [-166,124,12,1],[62,131,9,1],[-162,79,14,1],[34,78,11,1],
   [-152,-92,12,1],[35,-76,8,1],[-80,36,7,1],[31,43,9,1],
   [53,186,12,1],[-172,190,12,1],[108,-50,14,0],[-170,17,9,0]
 ]){
   for(let j=0;j<count;j++){
     const X=x+(direction?j*10.29:0)+random()*4.32,Z=z+(direction?0:j*6.77)+random()*3.27
     if((X>91&&X<125&&Z<35)||Math.abs(Z-62)<9||Math.abs(Math.abs(X)-61)<3.6||Math.abs(Z-119)<4.24||(X>70&&X<96&&Z>14&&Z<50)||(X> -96&&X< -62&&Z>30&&Z<50))continue
     if(k.solids.some(([cx,,cz,w,,d,type])=>(type==='building'||type==='tree')&&Math.abs(X-cx)<w*.5+2.77&&Math.abs(Z-cz)<d*.5+2.77))continue
     k.tree(X,Z,7.8+random()*4.31,j%5?'leaf':'pink')
   }
 }
}
export function emei(k){
 const m=relief(k)
 eastGate(k,m)
 promenade(k)
 minghu(k,m)
 library(k,m)
 quadrangles(k,m)
 dormitories(k)
 climbingWalk(k,m)
 trialLine(k,m)
 stadium(k,206,-129)
 gardens(k,m)
 woodland(k)
 valley(k,m)
 m.finish()
}
