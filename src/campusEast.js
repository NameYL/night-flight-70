import {rng,ink,light} from './campusKit.js'
import {square,seat,bikes,zebra} from './campusLife.js'
import {features} from './eastSurfaces.js'
import {metal,glass,bed,buildings} from './eastBuildings.js'
import {promenade,northDeck} from './eastWalks.js'
import {airfield} from './eastField.js'
import {eastGardens} from './eastGreen.js'
import {metro} from './eastTransit.js'

const pi=Math.PI,sides=[-1,1],champagne=0xdebc8d,navy=0x203e57,grey=0x96a6ac,pearl=0xc8d9de

// Outside the flight corridor two low ribbon sculptures echo the ring
// in plan. Their canted free edges produce a second profile from above.
function loop(k,A,x,z,a){
 const R=4.51
 const P=(j,v)=>{
   const u=j*pi/32
   const radius=R+.71*v*Math.cos(u)
   const px=radius*Math.sin(u)
   const pz=.59*R*Math.sin(2*u)+.81*v*Math.sin(u)
   const h=6.31+radius*Math.cos(u)+.74*v*Math.sin(u)
   return [x+px*Math.cos(a)-pz*Math.sin(a),h,z+px*Math.sin(a)+pz*Math.cos(a)]
 }
 for(let i=0;i<64;i++){
   A.quad(P(i,-1),P(i+1,-1),P(i+1,.86),P(i,.86),i>31?0xf0bb6e:0xe3d6bf,5)
   A.quad(P(i,.86),P(i+1,.86),P(i+1,1),P(i,1),0xffce89,0,null,1.52)
 }
 k.disc(x,.54,z,13.47,.92,13.47,0x637789)
 k.disc(x,1.15,z,10.75,.23,10.75,0x374c60)
 k.box(x,1.59,z,4.22,.93,3.52,0x354455)
 k.pool(x,z,17,17,light,.73,1.29)
 k.ao(x,z,29,21)
 // Approximate the swept ribbon, leaving the opening flyable.
 for(let i=0;i<64;i+=2){
   const points=[P(i,-1),P(i,1),P(i+1,-1),P(i+1,1),P(i+2,-1),P(i+2,1)]
   const lo=[0,1,2].map(axis=>Math.min(...points.map(p=>p[axis])))
   const hi=[0,1,2].map(axis=>Math.max(...points.map(p=>p[axis])))
   k.body(...lo.map((v,a)=>(v+hi[a])*.5),...lo.map((v,a)=>hi[a]-v+.05))
 }
 k.body(x,1.07,z,4.22,2.11,3.52)
}
function entry(k,A){
 k.stamp('box','pave',0,.01,182,283,.037,42.28,0xa59c8f)
 k.stamp('box','pave',0,.028,204.57,283,.05,2.96,0x89979a)
 // A fan of inlaid basalt and brass echoes the elevated circular walk.
 // Its centre is flush with the cycleways to keep the entrance open.
 const rim=(r,w,color,light=0)=>A.arc(0,166,r,r+w,.074,.074,-1.02,1.02,color,light?0:5,light||1)
 rim(18.06,.23,0xd5ab72)
 rim(18.33,1.54,0x465764)
 rim(19.94,.19,0xeec682,.92)
 rim(27.4,.31,0xb6aba4)
 rim(28,.71,0x465764)
 rim(28.86,.19,0xb49264)
 for(let i=-17;i<=17;i++){
   const a=i*.058,len=i%5===0?4.23:1.56
   const at=20.41+len*.5
   k.box(at*Math.sin(a),.066,166+at*Math.cos(a),i%5===0?.19:.093,.024,len,i%5===0?0xd2b274:0x53616a,a)
   if(i%2===0)k.box(19.11*Math.sin(a),.093,166+19.11*Math.cos(a),.48,.043,.21,0xffd88c,a,1.31)
 }
 for(let i=-6;i<=6;i++)k.box(i*1.11,.112,214,.64,.031,15.26,0xd8d8d0)
 for(const s of sides){
   for(let i=0;i<9;i++){
     const x=s*(10.9+i*3.09)
     k.post(x,.49,201.04,.18,.9,navy)
     k.post(x,.87,201.04,.187,.12,0xffd18b,1.77)
     k.post(x,.97,201.04,.2,.08,grey)
     if(i%2===0)k.pool(x,201.04,5.1,6.82,0xffc686,.37,.14)
   }
 }
 for(const s of sides){
   const x=s*64
   k.box(x,.16,167,91.31,.25,13.58,0x65737b)
   k.box(x,.23,166,83.49,.29,10.37,0x8d9ca3)
   for(let i=0;i<8;i++)k.box(x,.48-i*.057,170.31+.41*i,81.33,.15,.61,grey)
   for(let j=0;j<5;j++){
     bed(k,s*(37+19*j),.1,193,16.81,3.5,j%2?0xd57646:0)
     if(j%2===0)k.tree(s*(37+19*j),193,j===2?6.88:5.57,j===2?'pink':'leaf',.82)
     seat(k,s*(37+19*j),189.96,-1)
     k.lamp(s*(46.5+19*j),192,6.74,0xffca77)
   }
   loop(k,A,25*s,172,s*.34)
   for(let n=0;n<6;n++){
     const x=s*(35.4+n*14.29)
     k.box(x,.34,167,.26,.41,11.7,0xc3b291)
     k.pool(x,172,16,14,light,.52,.58)
   }
 }
 metal(k,-61,2.97,167.9,53.5,5.01,2.2,0x958372)
 k.body(-61,2.97,167.9,53.5,5,2.2)
 k.box(-61,2.94,169.06,52.66,4.56,.29,0x58595d)
 A.label('西南交通大学',-70.45,3.1,169.26,26.44,4.57,0,0xffe0a2,'SOUTHWEST JIAOTONG UNIVERSITY')
 A.label('东部（国际）校区',-45.54,3.08,169.27,18.43,3.29,0,0xfff0ce,'EASTERN CAMPUS')
 k.box(-55.84,2.87,169.29,.075,3.5,.13,champagne,0,1.28)
 k.box(-61,.67,169.28,52.71,.11,.29,0xffc788,0,1.51)
 for(let i=0;i<6;i++){
   k.box(43.4+i*3.21,4.31,167.2,1.67,7.48,1.9,0x816851,[0,0,-.24])
   k.box(43.4+i*3.21,4.31,168.21,.19,7.48,.23,0xffd397,[0,0,-.24],1.37)
 }
 k.block(76.9,3.26,167.24,33.61,5.28,2.06,0x303c48)
 A.label('SWJTU',77.2,3.28,168.37,33,5.69,0,0xffdbac)
 for(const x of [-121,120]){
   k.box(x,3.49,171,19,.42,9.26,grey)
   for(const side of sides)for(const v of sides)
     k.post(x+8.09*side,1.77,171+3.37*v,.14,3.6,navy)
   k.box(x,3.17,175.3,18.88,.11,.13,0xffd893,0,1.43)
   bikes(k,x-5.9,171.8,9)
 }
}
// Tall brass luminaires for the pedestrian boulevard. The low handrail
// lights face the path rather than glowing through a tree crown.
function lightPost(k,x,z,s,n){
 metal(k,x,4.09,z,.17,8.11,.22,navy)
 metal(k,x,.72,z,.36,1.43,.35,grey)
 k.box(x-s*.45,7.88,z,1.86,.14,.48,grey,[0,0,-s*.18])
 k.box(x-s*.54,7.73,z,1.29,.12,.39,0xffdaa1,[0,0,-s*.18],2.76)
 k.box(x+s*.16,4.96,z,.14,2.98,.31,0xffdd9b,0,1.26)
 k.glows.push(x-s*.67,7.66,z)
 k.pool(x-s*2.62,z,14,20,0xffd294,.69,.16)
 if(!(n%3)){
   k.box(x-s*.91,5.13,z,1.58,3.25,.079,0x164a7d)
   k.box(x-s*.91,6.81,z,2.02,.071,.18,champagne)
   for(let i=0;i<3;i++)k.box(x-s*.91,4.17+i*.32,z+.061,1.43,.09,.065,0xffd399,[0,0,.38*s],.82)
 }
}

// Fitted furniture and garden types vary from bay to bay. The open
// middle of the walk is also used by the demonstration flight.
function readingGarden(k,A,s,z){
 const x=s*23.43
 const angle=-s*pi*.5
 k.box(x,.31,z,7.56,.53,12.44,0x786856)
 k.box(x,.54,z,7.87,.17,12.7,0xd1bb92)
 for(const a of sides){
   metal(k,x+s*2.81,2.57,z+a*5.29,.36,4.41,.29,grey)
   k.rod([x+s*2.81,2.72,z+a*5.29],[x-s*2.17,4.46,z+a*5.29],.143,grey)
   k.box(x,4.8,z+a*2.95,9.51,.19,5.9,0x9ec1cb,[0,0,-s*.13])
   seat(k,x,z+a*4,-a,.64)
 }
 metal(k,x+2.72*s,2.53,z,.16,4.09,10.53,navy)
 k.box(x+2.61*s,2.47,z,.23,3.29,9.14,0xa35e38)
 for(let j=0;j<6;j++)k.box(x+2.43*s,1.12+.48*j,z,.51,.073,9.72,0xd2b386)
 for(let j=-3;j<=3;j++)k.box(x+2.39*s,2.41,z+j*1.45,.4,2.82,.11,0xc39a6e)
 for(let j=0;j<6;j++){
   metal(k,x,5.02,z-5.71+j*2.28,9.62,.22,.12,champagne,[0,0,-s*.13])
   k.box(x,4.59,z-5.51+j*2.22,8.94,.11,.13,0xffdb98,[0,0,-s*.13],1.27)
 }
 k.box(x-s*4.73,5.29,z,.33,.84,12.26,navy)
 A.label('阅读角',x-s*4.96,5.32,z,5.12,.88,angle)
 k.box(x,4.71,z+5.99,6.26,.91,.15,navy)
 A.label('阅读角',x,4.71,z+6.15,5.04,.98)
 k.pool(x,z,18,18,0xffc478,.73,.69)
 k.body(x+s*2.64,2.5,z,.48,4.34,11.1)
 k.body(x,4.84,z,9.5,.59,12,'bridge')
}
function avenueDetails(k,A){
 for(const s of sides){
   const z=s===1?107.9:44
   readingGarden(k,A,s,z)
   for(const [v,c] of [[117,0xdd6945],[91,0x376197],[-33,0xfa894e]]){
     // A pair of back-to-back printed pennants is fixed to the arm.
     const x=s*15.52
     metal(k,x,4.51,v,.15,8.82,.16,navy)
     metal(k,x-s*.84,8.83,v,2.31,.11,.19,champagne)
     k.box(x-1.06*s,6.26,v,1.84,4.86,.086,c)
     k.box(x-1.06*s,4.16,v+.057,1.69,.16,.076,0xd9be90)
     k.box(x-1.06*s,4.45,v+.057,1.69,.065,.076,0xd9be90)
     for(let j=0;j<4;j++){
       const y=7.72-j*.64
       k.box(x-1.06*s,y,v+.056,.55,.55,.033,0xe1bc81,[0,0,pi/4])
     }
     k.pool(x,v,8,12,0xffd290,.36,.12)
   }
   for(const v of [129,107,46,15,-25,-61,-171,-204]){
     const x=8.74*s
     for(const a of sides){
       k.stamp('tire','light',x,.138,v+a*.65,1,1,.79,0xc9cbc3,[pi*.5,0,0],.69)
       k.box(x+a*.19,.137,v+.22*a,.051,.03,.78,0xc9cbc3,[0,.79,0],.72)
     }
     k.box(x-.2,.137,v,.047,.03,1.29,0xc9cbc3,0,.72)
     k.box(x,.137,v+2.66*s,.11,.022,1.25,0xc9cbc3,0,.68)
     for(const a of sides)k.box(x+.24*a,.142,v+3.08*s,.11,.026,.68,0xc9cbc3,[0,-s*a*.74,0],.68)
   }
 }
}

function avenue(k,A,r){
 avenueDetails(k,A)
 // The upper and lower through-routes are deliberately kept clear.
 // Recessed cycle strips and tree wells replace the old centreline road.
 k.road(0,-39,31,420,'path')
 for(const s of sides){
   k.road(s*30,-34,8.71,390,'path')
   k.road(s*21,-35,11.02,390,'path')
   for(const [z,len] of [[47.4,241.3],[-194.89,107.21]]){
     const stripe=(x,w,h,c,lit=0)=>k.box(s*x,.078+h,z,w,.027,len,c,0,lit)
     stripe(8.64,3.18,.0,0x557e83)
     stripe(6.81,.16,.016,0xd3b97d)
     stripe(10.51,.14,.016,0xa29688)
     stripe(14.52,.42,.018,0x6c726f)
     stripe(1.58,.21,.009,0x937f67)
     stripe(1.97,.083,.009,0x977a58)
     for(let i=5;i<len-1;i+=7.31){
       k.box(s*8.58,.107,z-len/2+i,.12,.044,2.74,0xbebdab)
       k.box(s*14.52,.132,z-len/2+i,.22,.066,.87,0xffd48f,0,1.4)
     }
   }
   let n=0
   for(let i=0;i<37;i++){
     const z=151-i*10.72
     if(Math.abs(z+108)<36||[77,-53,northDeck].some(a=>Math.abs(z-a)<6.22))continue
     if(Math.abs(z-(s>0?107.9:44))<10.41)continue
     const x=20.7*s
     const winter=i%6===1
     k.box(x,.19,z,6.7,.32,8.7,0xb7ab93)
     k.box(x,.37,z,6.26,.14,8.36,0x4c663f)
     k.tree(x,z,7.91+r()*2.53,winter||i===2?'pink':i%11===0?'gold':'leaf',.44)
     if(i%2)seat(k,x,z+4.96)
     if(i%3!==1)k.hedge(x-s*2.23,z,1.19,6.86,i%2===0,.42)
     if(!winter)k.box(x,.37,z+3.96,6.18,.21,.51,0xb4936a)
     for(let j=-1;j<=1;j++){
       k.stamp('plane','crown',x+j*1.91,.84,z-3.41,2.57,1.47,1,j?0x568253:0x80a93f,[.23,j*.49,0,'YXZ'])
     }
     if(i%2===0)lightPost(k,s*15.99,z+4.17,s,n++)
     if(i%3===0)k.pool(x,z,10.2,9.81,winter?0xffb684:0x90c973,.49,.51)
   }
   // The bridge area carries the same department lettering as the
   // entrances. Letters are separate from the sign plates.
   for(const [z,port,lbl] of [[138,'C','教学中心'],[43,'C','教学中心'],[-33,'B','学生会堂'],[-159,'A','图书馆']]){
     const x=s*15.97
     const east=s>0
     const key=east?({A:'F',B:'E',C:'D'})[port]:port
     const name=east?({A:'科研楼',B:'体育中心',C:'实验中心'})[port]:lbl
     k.box(x,2.11,z,2.75,4.15,.36,navy)
     k.box(x,3.41,z,2.91,1.46,.42,0x316386)
     k.box(x,4.21,z,2.95,.19,.47,0xffdcaa,0,1.69)
     A.label(key,x,3.37,z+.257,5.64,1.14)
     A.label(name,x,2.15,z+.23,2.77,.64)
     for(let i=0;i<3;i++)k.box(x,.67+i*.32,z+.23,1.46-i*.27,.061,.11,champagne,0,.68)
   }
 }
 for(const n of [-213,-173,82,62,2,-67,124]){
   k.box(0,.103,n,29.3,.023,.22,0x696d6c)
   k.box(0,.103,n+.42,29.3,.023,.16,0xd0b073)
 }
 for(const z of [77,-53,northDeck]){
   for(const s of sides)k.pool(7*s,z,17,27,0xffd7a6,.47,.18)
 }
}
function shuttle(k,x,z,body,long=false){
 const len=long?9.6:4.72,w=long?2.46:1.98,h=long?2.78:1.54
 k.body(x,h*.5,z,w,h,len)
 k.ao(x,z,w*2.21,len*1.66)
 metal(k,x,.63,z,w,.81,len,body)
 metal(k,x,1.12,z,w*.96,.39,len-.34,body)
 k.box(x,h*.5+.57,z,w*.91,h-1.08,len*(long?.96:.66),0x203447)
 metal(k,x,h+.08,z,w*.93,.16,len*(long?.95:.6),body)
 for(const s of sides){
   for(const d of sides){
     k.post(x+s*w*.46,.43,z+d*len*.32,long?.38:.34,.31,ink,0,[0,0,pi*.5])
     k.box(x+s*w*.314,.85,z+d*(len*.5+.03),w*.21,.17,.13,d===1?0xe3402a:0xffe39f,0,d===1?1.03:1.74)
   }
   if(long)for(let j=0;j<5;j++){
     k.box(x+s*w*.468,1.88,z-3.48+j*1.73,.036,1.01,1.57,0x68889b)
   }
 }
 k.pool(x,z-3.1,5,6,0xffdaa0,.25)
}
function streets(k,A,r){
 for(const x of [-155,170,222]){
   const w=x===170?15:17
   k.road(x,-105,w,692)
   for(const s of sides){
     k.box(x+s*6.59,.079,-105,.16,.032,684,0xb6c7cb)
     for(let i=0;i<26;i++){
       const z=-433+26*i
       if(Math.abs(z+108)<13||z>196||Math.abs(z+247)<13||z< -414)continue
       k.lamp(x+s*(w*.5+1.04),z,x===222?5.76:7.65,x===170?0xffcf87:0xbde5fe)
     }
   }
   for(const z of [169,212,-125,-231,-274])zebra(k,x,z,w)
 }
 for(const s of sides){
   const x=s*141
   k.road(x,-43,8,435,'path')
   for(let i=0;i<30;i++){
     const z=152-i*13.37
     if(Math.abs(z+108)<27||Math.abs(z+205)<17)continue
     k.tree(x-s*(5.86+r()),z,6.52+r()*3.85,i%7?'leaf':'pink')
   }
   for(const z of [70,-108,-235.6]){
     const x=s===1?147:-141,w=s===1?31:14
     k.road(x,z,w,8.32,'path')
   }
   // Pocket lawns between the sports deck, roads and lower slopes.
   for(let j=0;j<21;j++){
     const z=-264-j*9.29
     k.tree(s*(83.1+r()*7.9),z,6.34+r()*4.91,j%4?'pine':'leaf')
     k.tree(s*(140+r()*4.69),z,9.88+r()*3.66,j%6?'pine':'gold')
   }
   k.road(s*80,-357,6,219,'path')
   k.lights(s*79,-354,7,195,22,4.5,0xffeca4)
 }
 k.road(155,-84,8,550,'path')
 k.road(211,-85,4.31,541,'path')
 k.road(26.5,214,589.4,16)
 // Both ends of the boulevard meet a local street and a planted verge.
 for(const side of sides){
   const x=side<0?-274.6:327.6
   bed(k,x,.08,213,4.8,36.41)
   for(let n=0;n<4;n++){
     k.tree(x,198.54+n*9.38,8.81+n*.48,n===2?'gold':'leaf',.82)
     k.lamp(x-side*3.32,195.42+n*10.81,6.42,light)
   }
 }
 k.road(0,-247,529,13)
 for(const x of [-183,149,234]){
   const park=x===149
   square(k,x,-37,park?6.57:7.76,195,0x596267)
   for(let n=-11;n<=11;n++){
     const z=-37+8.03*n
     if(Math.abs(z+108)<8)continue
     k.box(x,.1,z-3.84,park?6.33:7.17,.033,.11,0xc6bfb5)
     if(n%3===0)shuttle(k,x+r()-.5,z,[0x9c3829,0xb9c8cb,0x173357,0x678899][Math.floor(r()*4)])
   }
 }
 square(k,185,138,12,76,0x797876)
 for(const z of [108,129,159]){
   shuttle(k,184,z,0x2a819a,true)
   k.pool(184,z,12,17,0xffdc89,.35)
 }
 // Shelters at both ends of the greenway.
 for(const x of [-169,155,235]){
   const z=x===155?139:-108
   for(const t of sides){
     metal(k,x,1.94,z+7*t,.23,3.79,.21,ink)
     metal(k,x,3.61,z+7*t,3.51,.3,.22,grey)
     seat(k,x,z+4*t,-t)
   }
   k.box(x,3.79,z,4.44,.31,17,0x5b6c74)
   glass(k,x-1.64,1.73,z,.12,3.21,15)
   k.box(x,3.5,z,3.66,.11,14.81,0xffce73,0,.84)
   k.box(x,2.93,z+7.96,4.62,1.24,.17,navy)
   A.label('校园巴士',x,2.95,z+8.13,4.44,1.1)
 }
}
// The distant neighbourhoods stay inexpensive. Row houses, paired
// blocks and detached towers sit on service streets instead of a grid
// of identical skyscrapers protruding straight through the hillside.
function edge(k,A,r){
 const horizon=(x,z,w,d,h,tint,type)=>{
   const y=k.grid.ground({x,z})
   const strip=type%3===0||type===4
   const shell=type%3===1?'atrium':'glass'
   k.block(x,y+h*.5-2,z,w,h+4,d,tint)
   for(const s of sides){
     k.stamp('plane',shell,x,y+h*.5,z+s*(d/2+.12),w,h-.37,1,tint,s===1?0:pi)
     k.stamp('plane',shell,x+s*(w/2+.12),y+h*.5,z,d,h-.38,1,tint,s*pi/2)
     metal(k,x+s*w*.43,y+h*.5,z,.88,h-.21,d+.75,strip?pearl:grey)
     if(type===3||type===4){
       metal(k,x+s*(w/2+.91),y+h*.5,z,2.04,h,d*.39,0x58727e)
       k.box(x+s*(w/2+1.98),y+h*.5,z-d*.18,.08,h*.91,.28,0x96d3f6,0,.81)
     }
   }
   if(strip)for(let j=4;j<h-.99;j+=8){
     metal(k,x,y+j,z,w+1.28,.35,d+1.39,0xa8abac)
   }
   metal(k,x,y+h,z,w+1.4,.66,d+1.6,grey)
   metal(k,x-w*.2,y+h+1.47,z,w*.36,2.5,d*.53,0x46525b)
   for(let t=0;t<4;t++)k.box(x+w*.24,y+h+.92,z+d*(t-1.5)*.17,3.61,1.24,2.94,0x8b9398)
   if(type===2){
     k.box(x,y+h+3,z,w*.7,6,d*.67,0x52697b)
     k.box(x,y+h+6.1,z,w*.75,.61,d*.72,pearl)
   }
   if(h>50)k.box(x,y+h-.78,z,w+.63,.21,d+.63,0xffd093,0,1.16)
 }
 for(const s of sides){
   const row=s>0?268:-215
   for(let n=0;n<8;n++){
     const z=173-87*n
     const tint=[0x70818b,0x586b77,0x8a9394,0x8d8c87][n%4]
     if(n!==3){
       const h=17+4*Math.floor(r()*8)
       horizon(row,z,37,34,h,tint,n%5)
       if(n%2)horizon(row+24*s,z-32.2,22,23,h*.66,tint,2)
       else horizon(row+8*s,z-29.5,55,18,12,0x678490,1)
     }
     if(n%2===0)horizon(row+81*s,z+21,32,46,48+4*Math.floor(r()*11),0x557280,n%5)
     if(n%3!==1)horizon(row+117*s,z-36,36,32,32+4*Math.floor(r()*15),0x788c96,(n+1)%4)
     k.road(row+s*49,z,8.4,87)
   }
   // Both ends of the greenway lead to small gardens. Lit, radial
   // pergolas remain legible beyond the tram line in aerial views.
   const X=row+9*s,Z=-108,entry=s>0?231:-163.5,exit=row+44*s
   const ring=(r0,r1,h,tint)=>A.arc(X,Z,r0,r1,h,h,0,2*pi,tint,5)
   ring(19,24,.084,0xb6aa93)
   ring(19.2,19.48,.104,0x785b4a)
   ring(23.27,23.56,.104,0x785b4a)
   ring(.01,12.6,.17,0xa6a19c)
   ring(11,11.86,.21,0x69594d)
   k.stamp('box','pave',(entry+exit)/2,.04,Z,Math.abs(exit-entry),.053,7,0xbeb6a6)
   for(let j=0;j<12;j++){
     const a=pi*j/6
     const pt=(rad,h)=>[X+rad*Math.sin(a),h,Z+rad*Math.cos(a)]
     if(j%2===0){
       k.post(...pt(6.8,2.59),.22,5.07,0x99755a)
       k.rod(pt(6.8,3.11),pt(9.1,4.69),.104,champagne)
       k.body(...pt(6.8,2.6),.41,5.16,.41)
       k.pool(X+6.8*Math.sin(a),Z+6.8*Math.cos(a),15,15,light,.65,.26)
     }
     const q=a+pi*.163
     A.arc(X,Z,3.6,10,6.2,4.41,a,q,0xcfb488,5,1,8)
     A.arc(X,Z,10,10,4.41,4.2,a,q,0xffdda4,0,1.41,8)
     A.arc(X,Z,3.6,3.6,6.2,6.53,a,q,0xffe4bd,0,1.41,8)
     k.rod(pt(3.57,6.24),pt(9.97,4.44),.12,0x916f57)
     k.body(...pt(6.83,5.29),5.51,1.54,5.51,'bridge')
     if(j%6===3)continue
     const [x,,z]=pt(j%2?28:30,0)
     const h=6.5+j%4
     k.stamp('bough','wood',x,.26*h,z,.38,.54*h,.4,0x604635)
     for(let m=0;m<4;m++)k.stamp('plane','crown',x,.81*h,z,h*.96,h*.89,1,j%4?0x4a7342:0xe08c9b,[m===3?-1.31:.13,m*.99,0,'YXZ'])
     k.body(x,.33*h,z,.38,.59*h,.38,'tree')
     if(j%2===0){
       const [u,,v]=pt(18.03,0)
       k.lamp(u,v,4.7,light)
     }
     if(j%2===1){
       A.arc(X,Z,13.2,16.7,.53,.53,a-.27,a+.27,0x5a7948,5)
       A.arc(X,Z,13.2,13.2,.53,.01,a-.27,a+.27,0x9e8974,5)
       A.arc(X,Z,16.7,16.7,.53,.01,a-.27,a+.27,0x9e8974,5)
       for(const edge of [a-.27,a+.27]){
         const end=(r,h)=>[X+r*Math.sin(edge),h,Z+r*Math.cos(edge)]
         A.quad(end(13.2,0),end(16.7,0),end(16.7,.53),end(13.2,.53),0x9e8974,5)
       }
     }
   }
 }
 for(let i=-4;i<=4;i++){
   if(i===0||i===4)continue
   const x=i*51,z=-496-r()*49
   horizon(x,z,32,26,14+4*Math.floor(r()*8),0x5d787e,i%3)
 }
 // Low-cost canopy cards for the outer streets. They never carry a
 // collision volume into either race lane.
 for(let j=0;j<156;j++){
   const s=j%2?1:-1
   const x=(s>0?245:-187)+r()*7-3.5,z=-460+r()*640
   const y=k.grid.ground({x,z}),h=4.6+r()*7.81
   if(Math.abs(z+108)<5.97)continue
   k.stamp('bough','wood',x,y+h*.29,z,.26,h*.58,.27,0x56413c)
   for(let n=0;n<3;n++)k.stamp('plane','crown',x,y+h*.81,z,h*.94,h*.81,1,n?0x447636:0x6d9948,[.31,n*1.044,0,'YXZ'],.92)
 }
}
export function east(k){
 const A=features(k),r=rng(86188)
 // Keep independent streams so planting edits never move a distant
 // block, change a stage gate or reshuffle the return by the rail line.
 entry(k,A)
 avenue(k,A,r)
 buildings(k,A,rng(22076))
 promenade(k,A,rng(1896))
 airfield(k,A)
 metro(k,A)
 streets(k,A,rng(6114))
 edge(k,A,rng(3812))
 eastGardens(k,A)
 A.finish()
}
