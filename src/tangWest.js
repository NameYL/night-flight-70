// The old playing fields open out to a low neighbourhood of brick
// courtyard houses. Compact distant elevations keep the skyline varied
// from directly overhead as well as from the lectern steps.
import {pave,reserve} from './tangPaths.js'
import {rng,stone,paper,ink} from './campusKit.js'
import {faces,roof,wall,wood,sash,tile} from './tangArchitecture.js'

const pi=Math.PI,tau=2*pi
const chalk=0xefddad
const strip=(k,x,z,w,d,h,c)=>k.box(x,h,z,w,.033,d,c)
const gravel=(k,x,z,w,d)=>pave(k,x,z,w,d,0x987856,1,'earth')

function pitch(k){
 const x=-248,z=-24,rad=39.2
 reserve(k,x,z,85.41,150.51)
 k.stamp('box','lawn',x,-.055,z,75.81,.22,129.3,0x657436)
 for(const s of faces){
   k.stamp('box','earth',x+s*rad,.024,z,6.54,.123,66.12,0x904731)
   const end=z+33*s
   for(let lane=0;lane<=4;lane++)strip(k,x+(rad-3.13+lane*1.56)*s,z,.12,66.21,.111,chalk)
   for(let i=0;i<24;i++){
     const point=(j,R,H)=>[x+Math.cos(pi*j/24)*R,H,end+Math.sin(pi*j/24)*R*s]
     k.path(point(i,rad,.04),point(i+1,rad,.04),6.54,.13,0x954b31)
     for(const R of [36.09,39.24,42.31])k.path(point(i,R,.131),point(i+1,R,.131),.119,.046,chalk)
   }
   strip(k,x+26.3*s,z,.19,98,.087,chalk)
   strip(k,x,z+49*s,52.62,.18,.087,chalk)
   const Z=z+49*s
   strip(k,x,Z-14*s,34.4,.21,.087,chalk)
   for(const j of faces){
     strip(k,x+17.17*j,Z-7*s,.21,14,.087,chalk)
     wood(k,x+3.58*j,1.21,Z,.184,2.46,.16,paper)
     k.rod([x+3.58*j,2.42,Z],[x+3.58*j,0,Z+s*2.12],.078,stone)
   }
   wood(k,x,2.42,Z,7.37,.17,.17,paper)
   for(let j=-6;j<=6;j++)k.rod([x+.54*j,2.42,Z],[x+.54*j,.08,Z+s*2.12],.017,stone)
   for(let j=0;j<5;j++)strip(k,x,Z+j*s*.42,7.29,.033,2.42-.477*j,stone)
 }
 strip(k,x,z,52.71,.17,.08,chalk)
 for(let j=0;j<24;j++){
   const p=i=>[x+8.7*Math.sin(i*tau/24),.085,z+8.7*Math.cos(i*tau/24)]
   k.path(p(j),p(j+1),.17,.038,chalk)
 }
 // Slatted wooden bleachers and a corrugated cantilever, well away from
 // today's racing gates. There are no tall modern floodlights.
 for(let i=0;i<7;i++){
   const u=x-48.32-i*.78
   wood(k,u,i*.23+.26,z,.79,i*.43+.39,54.11,0x694436)
   wood(k,u,i*.46+.49,z,.81,.119,54.23,0xa6673c)
 }
 k.body(x-50.6,1.16,z,5.61,2.25,53.97)
 for(let j=-4;j<=4;j++){
   const Z=z+6.62*j
   wood(k,x-53.74,4.26,Z,.38,8.55,.41)
   wood(k,x-50,8.75,Z,9.37,.36,.29,0x4d332a,[0,0,.126])
   k.rod([x-53.78,5.69,Z],[x-48.61,8.71,Z],.128,0x412c29)
 }
 tile(k,x-50,9,z,9.37,.32,57.88,0x55423b,[0,0,.126])
 k.body(x-50,8.73,z,9.38,.78,57.89)
 gravel(k,-296,55,84,8.21)
 for(let i=0;i<=12;i++){
   const z=-106.7+i*12.27
   k.post(-196,1.33,z,.126,2.81,ink)
   if(i===12)break
   for(const y of [.67,1.54,2.41])k.box(-196,y,z+6.11,.089,.086,12.32,0x67442a)
 }
}
function netball(k,x,z){
 reserve(k,x,z,18,31)
 k.stamp('box','earth',x,-.035,z,18,.208,31,0x946544)
 for(const side of faces){
   strip(k,x+7.39*side,z,.16,27.24,.094,chalk)
   strip(k,x,z+13.6*side,14.85,.16,.094,chalk)
   strip(k,x,z+8.71*side,4.48,.14,.093,chalk)
   for(const a of faces)strip(k,x+a*2.17,z+11.13*side,.14,4.9,.094,chalk)
   const Z=z+13.38*side
   wood(k,x,1.85,Z,.21,3.78,.24)
   wood(k,x,3.51,Z,1.91,1.18,.15,0xb7a57e)
   k.stamp('tire','solid',x,3.13,Z-.33*side,.9,.89,1,0xc2441d,[pi/2,0,0])
 }
 strip(k,x,z,14.83,.176,.091,chalk)
}
function cottage(k,x,z,w,d,c,t,flip=false){
 const H=3.93
 wall(k,x,H*.5,z,w,H,d,c)
 k.body(x,H*.5,z,w,H,d)
 roof(k,x,z,w,d,H,(flip?w:d)*.245,c,!flip,t)
 const side=flip?w:d
 for(const s of faces){
   k.stamp('plane','glass',x,H*.5,z+s*(d/2+.042),w-.09,H-.09,1,c,s>0?0:pi)
   k.stamp('plane','glass',x+s*(w/2+.043),H*.5,z,d-.09,H-.09,1,c,s*pi/2)
 }
 wood(k,x-w*.12,1.39,z+d*.5+.11,1.43,2.79,.21)
 k.box(x-w*.12,.12,z+d*.5+.68,2.61,.27,1.13,stone)
 wall(k,x+w*.27,H+.42,z-d*.06,.94,side*.57,.83,0x774833)
 k.ao(x,z,w*1.37,d*1.49)
}
function courtyardHouses(k,x,z,r){
 const c=[0x894935,0xa75a41,0x775746,0x967059,0x73503d]
 const t=[0x5a4e49,0x753731,0x64473d,0x9a4c2c]
 const pick=v=>v[Math.floor(v.length*r())]
 cottage(k,x,z-13,29+r()*6.2,9+r()*2,pick(c),pick(t))
 for(const s of faces){
   cottage(k,x+s*14.44,z+3.21,8.14,18+r()*3.71,pick(c),pick(t),true)
   wall(k,x+s*10,.93,z+15,15.7,1.84,.54,pick(c))
   tile(k,x+s*10,1.94,z+15,16.11,.21,.91,pick(t))
   k.body(x+s*10,.93,z+15,15.7,1.84,.54)
 }
 gravel(k,x,z+1.3,18.86,17.12)
 gravel(k,x,z+15.63,4.3,16.29)
 for(const s of faces)wall(k,x+2.11*s,1.64,z+15,.79,3.29,.87,0x7c3b2c)
 tile(k,x,3.35,z+15,6.23,.31,2.61,0x5a3f38)
}
function trees(k,x,z,n,step,dx,r){
 // Distant rows use three interlocking alpha cards and a trunk instead of
 // building detailed articulated branches for every perimeter tree.
 for(let i=0;i<n;i++){
   const y=5.51+r()*6.32
   const X=x+i*dx+(r()-.5)*4,Z=z+i*step+(r()-.5)*4
   const c=[0x715c25,0x9f6d1a,0x5f732f,0x495422,0x966021][Math.floor(r()*5)]
   wood(k,X,.31*y,Z,.29,.66*y,.29)
   k.body(X,y*.28,Z,.35,y*.59,.36,'tree')
   for(const a of [0,pi/3,2*pi/3])k.stamp('plane','crown',X,.72*y,Z,y*.83,y*.76,1,c,[a===0?.71:-.29,a+r()*.25,.09,'YXZ'],.9+r()*.33)
   k.stamp('plane','crown',X,.74*y,Z,y*.77,y*.69,1,c,[-pi*.49,r()*pi,0,'YXZ'])
   k.ao(X,Z,y,y*.95)
 }
}
function laboratory(k){
 const x=-142,z=-201
 wall(k,x,4.61,z,29.22,9.25,39.1,0x894337)
 k.body(x,4.63,z,29.22,9.26,39.1)
 roof(k,x,z,29.21,39.08,9.25,6.17,0x8c4639)
 for(const s of faces){
   for(let j=0;j<7;j++){
     const Z=z-16+j*5.33
     sash(k,x+14.68*s,1.48,Z,2.62,5.29,j%3===1,s*pi/2)
     k.box(x+14.71*s,7.01,Z,.62,.26,3.41,stone)
   }
   for(const i of [6.76,11.61])sash(k,x+i*s,1.6,z+19.61,2.61,5.67,true)
   wood(k,x+2.11*s,3.4,z+19.78,4.21,6.74,.31,0x594138)
   k.rod([x+.25*s,.25,z+20],[x+3.88*s,6.61,z+20],.122,0x875c3a)
 }
 k.post(x-13.2,13.2,z-10.4,1.36,26.44,0x873626)
 for(const h of [19.74,24.01,26.33])k.post(x-13.2,h,z-10.4,1.49,.33,stone)
 k.ao(x,z,43,61)
 gravel(k,-141,-160,42,41)
}

// Compress the tree belts, courtyards and cultivated plots beyond the
// north wall into the last strip of level ground before the distant hills.
function outskirts(k){
 const r=rng(1947)
 // Join the gateways of the northern compounds to the service lanes.
 gravel(k,-2,-321.61,52.5,4.36)
 gravel(k,-222.1,-371,140.5,8.74)
 gravel(k,-143.1,-320.9,6.37,105)
 gravel(k,-243,-253.9,191,5.32)
 gravel(k,-267.1,-125.5,7.31,25.11)
 gravel(k,-234.7,-143.2,88.45,6.12)
 gravel(k,122.1,-369.64,6.19,148)
 gravel(k,.41,-414.81,6.72,81.25)
 gravel(k,-31.29,-460,311.11,5.88)
 for(const [x,z] of [[-210,-349],[-261,-338],[-185,-395],[-235,-400],[-66,-437],[34.8,-436]]){
   courtyardHouses(k,x,z,r)
   gravel(k,x,z+21,5.34,13)
 }
 const plots=[
   [-128,-411,36,68,0x838141],[-84,-395,43,32,0x87743d],
   [-28,-413,42,66,0x877833],[35,-394,48,28,0x6d7430],
   [89,-411,52,68,0x787a3b],[-269,-305,84,17,0x917639],
   [-253,-206,75,22,0x7b8132],[-166,-238,24,18,0x886038]
 ]
 for(const [x,z,w,d,c] of plots){
   pave(k,x,z,w,d,c,.5,'lawn')
   const across=w>d,span=across?d:w
   for(let i=1;i<Math.floor(span/2.47);i++){
     const a=i*2.47-span*.5
     k.stamp('box','earth',x+(across?0:a),.061,z+(across?a:0),
       across?w-3.2:.63,.063,across?.63:d-3.2,i%3?0x907849:0x75653c)
   }
 }
 trees(k,-307,-315,10,0,12.91,r)
 trees(k,-288,-430,14,0,12.8,r)
 trees(k,-279,-469,26,0,15.31,r)
 trees(k,134,-446,12,10.83,0,r)
 trees(k,-313,-392,6,0,8.77,r)
 trees(k,-139,-264,14,-7.87,0,r)
}


// Lanterns and roller shutters face the south approach. The old town
// stays low, with a deep eave in front of each shop-house and a wash
// yard behind, so the skyline is still set by the chimney and water tank.
function shophouse(k,x,z,i,r){
 const W=i%2?25.216:24.412,H=i%3===1?5.824:8.441,T=z-6.478
 const brick=[0x754937,0x907466,0x985747,0x7c5343][i%4]
 const tileInk=[0x484445,0x583e39,0x6b4337][i%3]
 wall(k,x,H*.5,z,W,H,12.924,brick)
 k.body(x,H*.5,z,W,H,12.923)
 roof(k,x,z,W,12.88,H,2.416,brick,true,tileInk)
 for(const s of faces){
   k.stamp('plane','glass',x+s*(W*.5+.044),H*.5,z,12.874,H,1,brick,s*pi/2)
 }
 k.stamp('plane','glass',x,H*.5,z+6.49,W-.07,H,1,brick)
 wall(k,x+5.062,H+1.311,z-2.017,1.211,4.273,1.229,0x693535)
 k.box(x+5.062,H+3.562,z-2.017,1.464,.31,1.49,stone)
 tile(k,x,3.845,T-1.269,W+.237,.226,3.651,tileInk,[-.179,0,0])
 k.box(x,3.489,T-3.128,W+.275,.117,.243,0x795139)
 k.box(x,.235,T-1.581,W,.393,3.924,0x988273)
 k.body(x,3.799,T-1.413,W,.325,3.177,'bridge')
 k.box(x,4.475,T-.099,W+.262,.226,.611,stone)
 for(let j=-2;j<=2;j++){
    const X=x+j*4.689
    if(H>7){
       sash(k,X,5.374,T-.036,2.419,2.389,r()>.55,pi)
       k.box(X,5.27,T-.133,2.755,.229,.419,stone)
       if(!j)k.box(X,7.938,T-.23,3.285,.183,.662,stone)
    }
    wood(k,X,1.691,T-.084,4.571,2.574,.23,0x5a3529)
    for(const side of faces){
       if(j!==0)sash(k,X+1.061*side,1.39,T-.247,1.93,1.728,r()>.21,pi)
       else wood(k,X+side*.897,1.692,T-.391,1.734,2.613,.268,0x642e20)
       wood(k,X+side*2.271,1.912,T-2.593,.176,3.147,.177)
    }
    wood(k,X,3.086,T-.288,4.628,.481,.244,0x472821)
    if(j%2===0){
       k.post(X,3.173,T-2.86,.035,.65,ink)
       k.post(X,2.802,T-2.86,.282,.596,0xee592b,1.289)
       for(const h of [2.482,3.132])k.post(X,h,T-2.857,.236,.063,0xaf7534)
       k.pool(X,T-3.54,6.31,7.13,0xff9943,.73,.482)
    }
 }
 k.ao(x,z,W*1.42,23.942)
 if(i===0||i===1||i===4||i===6){
   const names={0:'唐院书店',1:'文具纸张',4:'鸿记照相馆',6:'钟表修理'}
   k.sign(names[i],x,H>7?4.674:4.705,T-.716,8.174,1.563,{base:'#362921',ink:'#efcc87',angle:pi,glow:.842})
 }
}
function outerTown(k){
 const r=rng(19257)
 for(const s of faces){
   const end=s<0?5:4
   for(let i=0;i<end;i++){
      shophouse(k,s*(45.694+i*27.444),240.873+(i%2)*1.38,i+(s>0?4:0),r)
   }
   trees(k,s*23.288,226.48,14,0,9.383*s,r)
   gravel(k,s*93.371,229.151,156.33,8.529)
   trees(k,s*27.123,188.634,12,0,10.125*s,r)
   gravel(k,s*88.641,188.353,145.233,4.095)
   for(let j=0;j<7;j++){
     const X=s*(24.414+j*19.982)
     if(j%2===0)k.lamp(X,204.176,5.741,0xffbf72,true)
     wall(k,X,1.166,176.327,12.414,2.33,.501,0x845746)
     tile(k,X,2.391,176.327,12.718,.222,.88,0x604540)
     k.body(X,1.137,176.327,12.483,2.27,.49)
   }
 }
 gravel(k,-19.441,246.78,5.541,62)
 gravel(k,0,253.3,331,5.61)
 k.stamp('box','asphalt',-299.698,.011,214,75.476,.08,15,0x46474c)
 k.stamp('box','asphalt',171,.013,-410,13.4,.079,201,0x46474c)
 for(let i=-507;i<-310;i+=9)strip(k,171,i,.152,3.46,.062,0xaf9468)
 for(let i=-330;i<-262;i+=9)strip(k,i,214,3.46,.151,.062,0xaf9468)
 trees(k,160.33,-506,16,12.348,0,r)
 gravel(k,0,-507.5,341.65,6.82)
 gravel(k,-333.1,-143.3,6.676,708.28)
 gravel(k,239,-442,9.17,127)
 gravel(k,302.86,-506,132.754,8.556)
 gravel(k,301.456,199.91,117.545,6.76)
 gravel(k,346.561,-155.147,8.691,704.78)
 for(let i=0;i<8;i++){
   const Z=-419.667+i*82.913
   if(i<7)trees(k,337.586,Z,6,12.782,0,r)
   trees(k,-325.337,Z,6,12.781,0,r)
   if(i===4||i===6||i===3)continue
   cottage(k,-355.671,Z+12.33,22.49,40.533,0x8d665c,0x734438,true)
   gravel(k,-350.718,Z+39.6,36.17,4.435)
 }
 for(const x of [-278,-224,-144,-89,-19,88,138])courtyardHouses(k,x,-535.428,r)
 for(const x of [261,305,351])courtyardHouses(k,x,-471.628,r)
 for(const x of [265,309])courtyardHouses(k,x,235.668,r)
 for(const x of [-217,-285])courtyardHouses(k,x,248.437,r)
 trees(k,-303.54,-565.61,36,0,12.57,r)
 trees(k,228.471,-439.16,13,0,11.49,r)
 trees(k,-316.46,270.886,49,0,9.868,r)
 // Harvest strips and ditches around the silhouette of the kilns.
 for(const [X,Z,W,D] of [[61,-480,163,38],[287,-538,126,39],[-220,-478,172,25],[363,8,26,344],[-360,-99,26,152]]){
   const along=W>=D,n=Math.ceil((along?W:D)/12.77)
   for(let j=0;j<n;j++){
      const x=X+(along?W*((j+.5)/n-.5):0),z=Z+(along?0:D*((j+.5)/n-.5))
      pave(k,x,z,along?W/n-1:W,along?D:D/n-1,[0xa78839,0x796942,0x607130,0x735429][(j+2)%4],.4,'lawn')
   }
 }
}

export function west(k){
 const r=rng(1930)
 pitch(k)
 laboratory(k)
 k.hall(-61.51,-176,41.55,22.3,2,0xac674c,'old')
 k.hall(-79.24,-244,30.25,16.96,1,0x7d4432,'old')
 netball(k,-138,21)
 netball(k,-167,21)
 netball(k,-175,-23)
 k.hall(-174,-72,28.16,22,1,0x985b43,'old')
 gravel(k,-139,38.23,71.66,5.59)
 gravel(k,-151,23,6,66)
 gravel(k,-183,-163.55,9,212)
 gravel(k,-103.91,-187,6.39,151)
 gravel(k,-299,-113.57,78,7)
 gravel(k,-196,-221,114,6.74)
 gravel(k,13,-371,307,8.74)
 gravel(k,-195.09,170,122,7.88)
 gravel(k,-238,125.52,7,125)
 // Southern lane and west railway workers' cottages.
 for(const [x,z] of [[-273,92],[-273,138],[-216,89],[-216,137],[-170.88,95],[-271,-174],
   [-224,-168],[-207,-281],[-264,-275],[-164,-307],[-26,-346.6],[22,-345]]){
   courtyardHouses(k,x,z,r)
 }
 trees(k,-305,-97,14,11,0,r)
 trees(k,-198,-68,11,11,0,r)
 trees(k,-300,68.45,14,0,9,r)
 trees(k,-259,187,13,0,9,r)
 trees(k,-306,-134,13,0,10.2,r)
 // The central break keeps the alumni hall steps and garden entrance open.
 trees(k,-103.18,-279.5,5,0,14.2,r)
 trees(k,24.62,-279.5,5,0,14.2,r)
 trees(k,-160,-384,26,0,12,r)
 trees(k,144,-325,11,11,0,r)
 trees(k,-303,-295,17,10,0,r)
 trees(k,-158,-145,8,0,9,r)
 outskirts(k)
 outerTown(k)
}
