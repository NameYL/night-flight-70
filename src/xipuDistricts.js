import {bay,vaultWalk,landscape} from './xipuGarden.js'
import {tower,link} from './xipuAcademics.js'
import {seat,bikes} from './campusLife.js'
import {plate,curve} from './campusCraft.js'
import {light,stone,ink} from './campusKit.js'

const pi=Math.PI,pair=[-1,1],brick=0x984731,clay=0xad674e,concrete=0xbfb9a9,stoneRed=0x93452e
function diagonal(k,x0,z0,x1,z1,w,c=0xa39a8b,y=.04){
 const angle=Math.atan2(x1-x0,z1-z0)
 k.stamp('box','pave',(x0+x1)*.5,y-.089,(z0+z1)*.5,w,.178,Math.hypot(x0-x1,z0-z1)+.049,c,angle)
}
function poolGarden(k,g,x,z){
 const {weave,row,garden,shrub}=g
 weave(x,z,100.58,108.68,0x9e9180,.017)
 k.hall(x,z+35,73.111,18.823,5,clay)
 k.hall(x-30.83,z+2.605,11.323,46.493,5,0xb98062)
 tower(k,x+30.712,z+2.617,5,12.213,46.415,brick)
 tower(k,x+11.618,z-29.645,12,50.011,18.022,brick,'7号教学楼')
 k.hall(x-24.006,z-29.745,20.935,18.163,6,clay)
 vaultWalk(k,x,z+20.901,43.614,4.932,8.087)
 link(k,x,z-5.813,50.414,9.197,5.126,5.327,1)
 bay(k,x,z+44.526,15.311,'七号教学楼')
 for(const s of pair){
   garden(x+15.771*s,z+7.284,8.911,10.213,s===1)
   k.stamp('box','lawn',x+s*9.38,.136,z-11.976,15.671,.361,9.397,0x778844)
   row(x+s*43.432,z-40.81,x+s*43.432,z+40.714,8,10.769,'green',4)
   shrub(x+s*21.363,z+46.875,18.277,2.347)
   seat(k,x+s*15.8,z+1.128,-1)
   k.lamp(x+s*7.719,z+11.318,4.671)
   k.lamp(x+s*15.771,z+50.818,5.377)
 }
}
function cloister(k,g,x,z,wide,theme){
 const {weave,row,shrub}=g,s=theme%2?1:-1
 const c=[0x8e4836,0xb3694e,0xb39273,0xac6449][theme%4],h=4+theme%3
 weave(x,z,wide+8.23,72.488,0x9b9284,.041)
 k.hall(x,z-19.66,wide-8.411,15.979,h,c)
 k.hall(x+s*(wide*.5-9.391),z+1.961,10.321,27.041,h-1,c)
 if(theme%3===0){
    k.hall(x-s*3.338,z+22.811,wide-14.2,15.113,4,0x95533c)
    bay(k,x,z+30.497,9.021)
 }else{
    const w=wide*.5-10.879
    k.hall(x+s*(wide*.238),z+22.972,w,14.913,h,0xba835f)
    k.hall(x-s*(wide*.241),z+22.941,w,14.926,h,clay)
    link(k,x,z+22.734,wide*.5-w+1.317,6.911,6.952,9.812)
 }
 if(!(theme%2))k.hall(x-s*(wide*.5-9.849),z+1.924,11.071,26.863,h,c)
 else k.road(x-s*(wide*.5-8.761),z+3.611,7.216,31.519,'path')
 for(const side of pair){
   const X=x+side*wide*.157
   shrub(X,z+8.334,wide*.174,2.763)
   row(X-4.829,z+1.598,X+4.829,z+1.598,3,6.829,theme%3?'green':'pink')
   k.lamp(x+side*7.884,z-9.335,4.722)
 }
}
function mainAxisGardens(k,g){
 const {row,parkTree,shrub,weave}=g
 for(const s of pair){
   k.road(s*61.819,112.124,73.316,6.143,'path')
   k.road(s*64.267,204.647,81.36,5.116,'path')
   k.road(s*94.831,156.184,5.232,95.226,'path')
   diagonal(k,s*25.483,114.826,s*93.641,153.712,6.76)
   diagonal(k,s*29.453,203.229,s*89.042,157.113,6.323)
   if(s>0){
      k.hall(70.6,128.62,38.93,13.41,3,0xc49669)
      k.hall(85.409,152.179,10.952,33.273,3,0xa16c54)
      bay(k,69.94,135.445,7.76)
      row(41.122,113.364,41.122,145.068,5,10.86,'green',3)
      k.hedge(58.212,184.889,24.804,4.73,true)
      for(let n=0;n<=8;n++){
        const A=n*pi/8
        parkTree(63.664+22.536*Math.cos(A),169.431+21.213*Math.sin(A),8.117,n%2?6:2)
      }
      seat(k,56.29,188.771);seat(k,62.113,188.72)
   }else{
      // A low sunken sculpture garden keeps the return leg open. All
      // tree groups are separated from the 23–24 diagonal racing line.
      for(const z of [126.291,148.89,191.229]){
        const x=z<130?-58.022:z<171?-43.973:-80.853
        weave(x,z,19.448,13.35,0xa69583,.057)
        k.disc(x,.276,z,8.37,.476,8.31,0xa7967f)
        k.disc(x,.548,z,7.528,.132,7.539,stone)
        k.box(x,1.269,z,3.68,1.446,3.491,0x544843)
        k.body(x,1.026,z,3.83,2.198,3.597)
        for(let j=-3;j<=3;j++){
           const h=2.592+Math.cos(j*.854+z*.04)*.922
           k.stamp('box','metal',x+.417*j,1.91+h/2,z+.221*j,.28,h,.817,0xc08f51,[0,.53,j*.046,'YXZ'])
        }
        k.body(x,3.441,z,3.026,3.04,2.11)
        k.pool(x,z,15,12,0xffb153,.563)
      }
      row(-95.45,154.641,-94.66,189.382,6,9.732,'green',2)
      row(-32.117,105.131,-32.201,136.972,5,10.13,'gold',3)
      row(-60.831,195.499,-86.764,195.453,5,7.55)
      for(let i=0;i<4;i++)shrub(-57.698+i*4.91,161.412+i*3.921,4.176,3.257)
   }
   for(let j=0;j<5;j++){
     const Z=106.848+j*23.289
     k.lamp(s*96.788,Z,5.013)
     k.lamp(s*37.419,Z,4.736)
   }
   row(55*s,105.195,79*s,105.146,4,8.966)
 }
}
function innovation(k,g){
 // Residential and teaching buildings follow separate quadrangles on
 // either side of the cultural axis. No random scatter of towers.
 const {row,weave,shrub}=g
 poolGarden(k,g,-171,-5)
 cloister(k,g,-170,-151,95.145,3)
 cloister(k,g,-172,155.727,87.166,5)
 cloister(k,g,174.417,150.184,88.711,2)
 k.road(171.131,195.21,109.136,6.51,'path')
 k.road(-170.821,193.632,111.148,6.426,'path')
 for(const s of pair){
   const X=s*166
   row(s*127.356,111.129,s*209,111.196,10,10.441,'green',4)
   row(s*123.811,123.461,s*123.482,193.233,8,9.4,'green',4)
   row(s*218.39,124.312,s*218.44,190.121,7,10.726,'gold',3)
   row(s*123.313,201.941,s*215.419,201.233,10,8.213)
   for(const t of pair){
      weave(X+26.845*t,104.616,45.21,10.222,0x938d81,.035)
      shrub(X+26.621*t,100.239,38.213,1.614)
      k.lamp(X+t*26.678,106.6,6.072)
   }
   k.road(s*174.22,-204.163,104.664,6.747,'path')
 }
 k.hall(-168.371,65.192,76.781,16.344,3,0xb67958)
 bay(k,-169.621,73.526,10.852)
 k.road(-170.946,50.28,112.269,7.412,'path')
 row(-207.146,81.003,-183.599,81.141,4,8.99,'pink')
 row(-156.252,80.174,-124.119,80.265,4,10.217)
 row(-213.524,-98.469,-131.166,-98.039,10,8.246,'gold')
 for(const s of pair){
    const X=s*297.267
    k.road(348.7*s,-173.623,12.41,776.822)
    k.road(X,-204.711,97.724,9.092)
    k.road(X,9.25,100.771,8.867)
    k.road(X,193.648,103.671,8.22)
    for(const [i,Z] of [-149.725,-39.684,48.55,146.113].entries()){
       cloister(k,g,X,Z,82.456,(i+(s>0?1:3))%6)
       row(s*251.589,Z-31.946,s*251.719,Z+29.748,7,10.517,i%2?'green':'gold')
       row(s*339.164,Z-31.436,s*339.171,Z+30.519,7,9.186)
    }
    row(s*260.951,203.683,s*335.467,203.69,9,9.741)
    row(s*258.233,-91.532,s*332.452,-91.498,9,9.414,'gold')
    for(const t of [-1,1])k.lights(X,t===1?96:-83,93,5.81,22.51)
    row(s*136.577,-211.381,s*166.411,-211.451,4,7.881)
 }
}

function dorm(k,g,x,z,w,mode){
 const h=(mode===1?5:6)*3.616,c=[0xb47253,0xbfb09a,0x96533d,0xb78369][mode]
 k.block(x,h/2,z,w,h,15.857,c)
 k.ao(x,z,w*1.562,29.664)
 for(const s of pair){
   k.stamp('plane','glass',x,h/2,z+s*7.989,w-.27,h-.27,1,c,s<0?pi:0)
   k.stamp('plane','glass',x+s*(w/2+.062),h/2,z,15.742,h-.27,1,c,s*pi/2)
   k.box(x,h+.694,z+s*7.966,w+.313,.863,.216,concrete)
   const count=Math.round(w/12)
   for(let i=0;i<=count;i++){
     const X=x+w*(i/count-.5)
     k.box(X,h*.5,z+s*8.176,.629,h,.83,mode===1?stone:clay)
   }
   for(const j of pair){
     const X=x+w*j*.284
     k.box(X,h*.504,z+s*8.616,4.214,h,1.788,c)
     k.stamp('plane','atrium',X,h*.5,z+s*9.564,2.377,h-.351,1,0x435569,s<0?pi:0)
   }
   if(s>0){
     for(let i=0;i<h/3.61;i++){
        k.box(x,.182+i*3.616,z+8.779,w,.302,2.229,concrete)
        k.box(x,1.173+i*3.616,z+9.894,w,.291,.19,0x876e63)
        k.box(x,1.428+i*3.616,z+9.916,w,.089,.097,ink)
     }
     for(let i=0;i<=count*2;i++)k.box(x+w*(i/(count*2)-.5),h*.5,z+9.983,.148,h,.129,stone)
   }
 }
 k.stamp('box','sheet',x,h+.216,z,w+.728,.451,16.953,0xaaa194)
 k.block(x-w*.213,h+1.547,z,7.777,2.348,4.892,0x837d72)
 k.box(x-w*.213,h+2.811,z,8.306,.211,5.136,concrete)
 for(let j=0;j<4;j++){
   k.stamp('box','metal',x+w*.113+j*3.226,h+1.313,z,3.051,.127,4.151,0x3b505c,[.347,0,0])
   k.box(x+w*.113+j*3.226,h+.787,z-1.479,2.923,1.12,.147,0x999289)
 }
}

function court(k,x,z,tennis=false){
 const tint=tennis?0x3f8073:0x98513b
 k.stamp('box','earth',x,.053,z,17.496,.239,31.974,tint)
 const b=(u,v,w,d)=>k.box(x+u,.193,z+v,w,.027,d,0xe3decc)
 if(!k.geos.centerCircle)plate(k,'centerCircle',curve(0,0,1.896,1.896,0,pi*2,36).slice(1),[curve(0,0,1.777,1.777,0,pi*2,36).slice(1)])
 const w=tennis?10.83:14.17,d=tennis?23.78:27.51
 for(const s of pair){
    b(w*.5*s,0,.129,d)
    b(0,d*.5*s,w,.126)
    if(tennis){
      b(0,s*6.39,8.243,.094);b(s*4.11,0,.101,23.789)
      k.post(x+s*6.422,.782,z,.061,1.16,ink)
    }else{
      k.box(x,.175,z+s*11.126,4.912,.024,5.18,0x31655e)
      b(0,s*8.48,4.927,.129);b(2.481*s,11.107,.105,5.371);b(2.481*s,-11.107,.105,5.358)
      k.stamp('centerCircle','solid',x,.197,z+s*8.483,1,.023,1,0xe9d9bb)
      k.box(x,1.862,z+s*15.061,.216,3.632,.308,ink)
      k.box(x,3.615,z+s*14.093,.179,.171,2.247,ink)
      k.box(x,3.732,z+s*13.065,1.981,1.321,.187,0xe0e1d8)
      k.stamp('centerCircle','light',x,3.249,z+s*12.631,.191,.069,.191,0xeb5129,0,1.163)
    }
 }
 if(tennis){
   b(0,0,.099,12.734)
   k.box(x,1.239,z,12.918,.078,.091,0xdfd9bf)
   k.stamp('plane','clearWall',x,.741,z,12.774,.989,1,0x3a5964)
 }else{
   b(0,0,w,.102)
   k.stamp('centerCircle','solid',x,.197,z,1,.021,1,0xeee3cf)
 }
}

function residence(k,g){
 const {row,weave,shrub,garden}=g
 k.road(0,-589.78,696,14.66)
 for(const s of pair){
   const X=s*292
   k.road(s*348.7,-571.641,12.41,45.76)
   k.road(s*273.19,-332,142.116,9.667)
   k.road(s*172.76,-493,5.921,165,'path')
   k.road(X,-463.968,6.79,228.86,'path')
   k.road(s*268.918,-461.928,148.78,7.212,'path')
   for(const [j,d] of [-364.031,-409.528,-488.255,-539.762].entries()){
     dorm(k,g,X,d,j%2===1?74.427:82.187,(j+(s>0?2:0))%4)
     const Z=d+16.529
     k.road(X,Z,92.863,5.674,'path')
     row(X-39.973,d+12.332,X+39.651,d+12.331,9,8.61,j%3?'green':'pink')
     for(const t of pair)k.lamp(X+t*30.648,Z-1.937,4.72)
   }
   k.road(s*291.071,-570.642,93.891,6.326,'path')
   row(s*251.103,-568.918,s*332.112,-568.918,9,8.996,'gold')
   for(const edge of [222.427,338.76]){
      row(s*edge,-342.78,s*edge,-578.418,19,10.132,'green',5)
   }
   for(const Z of [-477.761,-544.91]){
     const x=s*178.774
     dorm(k,g,x,Z,72.812,s>0?0:2)
     k.road(x,Z+17.887,88.83,6.68,'path')
     row(x-32.453,Z+12.721,x+31.82,Z+12.427,8,9.459)
     row(x-33.21,Z-14.43,x+33.461,Z-14.527,8,8.927)
     k.lights(x,Z+17.915,77.654,8.166,26.71,4.68)
   }
 }
 // Residence lawns and a court garden make distinct silhouettes north
 // of the gym, rather than repeating the teaching quadrangles.
 for(const s of pair){
    const x=s*182.472
    weave(x,-391,80.071,109.163,0xa69a87,.037)
    if(s<0){
       k.hall(-180.341,-360.719,69.14,22.812,5,0xa16647)
       k.hall(-208.719,-403.135,12.83,61.475,4,clay)
       k.hall(-149.41,-403.193,13.164,61.479,4,0xa46149)
       k.hall(-178.342,-427.109,47.521,14.991,5,0xa66f52)
       k.hedge(-177.559,-399.261,4.271,23.39)
       garden(-190.458,-396.778,12.99,27.411)
       garden(-165.437,-396.757,12.982,27.487,false)
       bay(k,-180,-349.121,14.199)
    }else{
       k.hall(192.116,-358.16,59.236,16.236,4,0xa9523f)
       k.hall(193.411,-428.78,57.667,17.872,4,0x91644d)
       k.road(192.529,-375.352,66.221,6.25,'path')
       for(let i=0;i<3;i++)court(k,171.162+i*20.862,-399.774,i===2)
       row(162.516,-373.133,218.234,-373.133,6,7.971)
    }
    row(s*120.833,-575.319,s*120.788,-439.616,13,10.163,'green',5)
 }
 k.road(83,-429.744,81.92,6.621,'path')
 k.road(82.638,-553.716,82.011,6.412,'path')
 for(let i=0;i<3;i++)for(let j=0;j<2;j++)court(k,60.577+i*21.199,-458.612-j*36.814,j===1&&i>0)
 for(let n=0;n<4;n++)k.lamp(49.11,-442.311-n*23.639,7.915,0xffdfaf)
 k.hall(83.461,-533.837,63.361,17.625,4,0x9f583d)
 row(62.42,-573.441,107.171,-573.466,6,11.513,'green',2)
 row(51.94,-518.421,114.398,-518.626,8,7.884)
}
function paths(k,g){
 const {row,parkTree,garden}=g
 // Follow the new banks. Each narrow spur lands on another path, a
 // raised doorstep or a small landing at the shoreline.
 k.road(5.336,-325.812,205.311,6.015,'path')
 diagonal(k,-11.312,-321.26,-10.71,-296.82,7.022)
 diagonal(k,35.47,-337.651,36.915,-306.291,11.267)
 diagonal(k,84.634,-327.959,84.818,-298.927,8.094)
 k.road(-113.221,-347.221,37.287,6.345,'path')
 k.road(-87.476,-351.478,8.427,52.463,'path')
 k.road(-84.236,-370.35,30.651,6.044,'path')
 k.road(161.367,-339.582,6.89,23.44,'path')
 k.road(6.116,-399.12,55.979,7.16,'path')
 diagonal(k,20.22,-401.796,17.254,-369.241,6.029)
 diagonal(k,30.471,-371.189,13.458,-371.189,6.142)
 diagonal(k,44.499,-345.791,71.419,-346.418,6.294)
 diagonal(k,-105.167,-312.911,-105.123,-340.111,10.7)
 for(const s of pair){
   row(s*27.908,211.393,s*101.923,211.443,8,7.861,'green')
   row(s*365.861,214.773,s*365.387,-580.629,58,12.63,'green')
   row(s*342.881,233.718,s*43.681,233.611,24,11.634,'green')
   k.lights(s*236.025,4.511,20.115,367.729,32.878)
   k.lights(s*236.121,-449.571,20.21,242.248,34.17)
   k.lights(s*349,-191,13,742,39.728)

 }
 k.road(0,247.869,20.118,45.629)
 k.road(0,-605.94,22.014,36.834)
 k.road(-301.801,-216.11,8.23,30.164,'path')
}
export function districts(k){
 const g=landscape(k,1996)
 mainAxisGardens(k,g)
 innovation(k,g)
 residence(k,g)
 paths(k,g)
}
