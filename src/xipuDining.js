import * as T from 'three'
import {kitchen} from './xipuKitchen.js'
import {panel,plate,roundRect,curve,windows,lettering,slabBody} from './campusCraft.js'
import {bikes,seat} from './campusLife.js'
import {rng} from './campusKit.js'

const CX=177,FRONT=-44
const pi=Math.PI, q=pi/2, metal=0x79503d,rust=0xa95639,iron=0x312e32,zinc=0xbe9d7c
const led=0xffd183,concrete=0xdad0bc,oak=0xb37046,clay=0x9d4931
const world=(x,y,z)=>[CX-x,y,FRONT-z]
const outline=[[26,0],...curve(26,-9,9,9,q,-.53,16).slice(1),[16,-44],...curve(10,-41,6.6,6.6,-.54,-q,7).slice(1),
 ...curve(-10,-41,6.6,6.6,-q,-pi+.54,7),...curve(-26,-9,9,9,pi+.53,q,16)]
const plus=[-1,1]
function tools(k){
 const stamp=(g,m,x,y,z,w,h,d,c,rot=0,p=1)=>k.stamp(g,m,...world(x,y,z),w,h,d,c,typeof rot==='number'?pi+rot:rot,p)
 const box=(x,y,z,w,h,d,c,m='solid',angle=0,p=1)=>stamp('box',m,x,y,z,w,h,d,c,angle,p)
 const body=(x,y,z,w,h,d,style='building')=>k.body(...world(x,y,z),w,h,d,style)
 const lamp=(x,y,z,w,h,d,c=led,p=1.53)=>box(x,y,z,w,h,d,c,'light',0,p)
 const post=(x,y,z,r,h,c,p=0)=>stamp('pole',p?'light':'metal',x,y,z,r*2,h,2*r,c,0,p||1)
 const rod=(a,b,r,c,p=0)=>k.rod(world(...a),world(...b),r,c,p)
 const sign=(t,x,y,z,w,h,options={})=>lettering(k,t,...world(x,y,z),w,h,{angle:pi,...options})
 const cone=(x,y,z,r,c)=>stamp('pine','metal',x,y,z,2*r,.52,2*r,c)
 return {stamp,box,body,lamp,post,rod,sign,cone}
}
// A folded copper hood above every arch. Sweep the actual elliptical
// opening to the parapet in vertical strips. The cap catches the sky at
// a different angle to the reveals and casts a rounded shadow on the glass.
function copper(k){
 const count=28,points=[],indices=[]
 for(let i=0;i<=count;i++){
    const a=pi*(1-i/count),u=Math.cos(a),v=Math.sin(a)
    const x=u*1.792,y=7.931+2.742*v
    const lip=.41*v
    points.push(x,y,3.532,x,y,3.661+lip,x,y+.086,3.694+lip,
      x,y+.132,3.665+lip,x,12.247,3.665+lip,x,12.36,3.686+lip,x,12.525,3.683+lip)
    if(i<count){
       for(let j=0;j<6;j++){
         const n=i*7+j
         indices.push(n,n+7,n+8,n+8,n+1,n)
       }
    }
 }
 const mesh=new T.BufferGeometry()
 mesh.setAttribute('position',new T.Float32BufferAttribute(points,3))
 mesh.setIndex(indices)
 mesh.computeVertexNormals()
 k.geos.refBrow=mesh
}
function fabricate(k){
 copper(k)
 // The curved red-brick reveals carry the projecting gallery. Cross
 // sections are built from arcs, including the undersides and jambs.
 const border=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]
 const head=(rx,ry)=>[[-rx,-.495],...curve(0,.095,rx,ry,pi,0,14),[rx,-.495]]
 panel(k,'refBrick',border,[head(.395,.334)])
 panel(k,'refFrame',border,[head(.374,.317)])
 panel(k,'refCopper',border,[roundRect(0,0,.855,.894,.217,8)])
 panel(k,'refGasket',border,[roundRect(0,0,.827,.866,.21,8)])
 panel(k,'refBracket',[[0,0],[.34,0],[.37,.29],...curve(2.17,.25,1.81,2.64,pi,q,17),[2.28,3.1],[0,3.13]])
 k.geos.refBracket.rotateY(-q)
 plate(k,'refDeck',outline)
 plate(k,'refCoping',outline,[outline.map(([x,z])=>[x*.984,z*.979-.37])])
 panel(k,'refShield',[[-.5,.49],[.5,.49],[.5,-.06],[0,-.52],[-.5,-.06]])

 windows(k)
}
function arcades(k,t){
 const {stamp,box,body,lamp,post,sign,rod}=t
 const plateAt=(lev,thickness,extra,c,mat='sheet')=>stamp('refDeck',mat,0,lev,extra,1+extra*.027,thickness,1+extra*.039,c)
 plateAt(.57,1.14,.39,0xafa092,'pave')
 plateAt(7.15,.42,.38,zinc)
 plateAt(7.36,.079,.41,0xaa6e4a,'metal')
 plateAt(6.935,.075,.44,0xdd975c,'metal')
 plateAt(12.68,.5,1.45,0x6e4938,'wood')
 plateAt(12.93,.063,1.56,0xf7c388,'light')
 plateAt(13.22,.51,1.72,0xc5ae99)
 plateAt(13.54,.19,1.79,0xe0d5bf)
 stamp('refCoping','sheet',0,13.83,1.53,1.041,.56,1.059,0xc9b79f)
 for(const [level,h,extra] of [[.57,1.14,.39],[7.15,.506,.41],[13.04,1.201,1.68]]){
   const plan=outline.map(([x,z])=>[CX-x*(1+extra*.027),FRONT-extra-z*(1+extra*.039)])
   slabBody(k,plan,level,h,level<1?'building':'bridge',.658)
 }
 // The side wings wrap around the street corners. Each bay is oriented
 // along the local tangent. The sunken frames sit behind genuine holes.
 function bay(s,X,Z,theta,span){
   const sn=Math.sin(theta),cs=Math.cos(theta)
   const P=(x,y,z)=>world(s*(X+cs*x+sn*z),y,Z+cs*z-sn*x)
   const slab=(form,mat,x,y,z,w,h,d,c,p=1)=>k.stamp(form,mat,...P(x,y,z),w,h,d,c,pi+s*theta,p)
   for(let j=0;j<2;j++){
     const y=j?9.904:4.047,H=j?5.01:5.82
     const r=j?.191:-1.34
     slab(j?'refCopper':'refBrick',j?'metal':'brick',0,y,r,span+.069,H,.38,j?0xa46547:rust)
     slab(j?'refGasket':'refFrame','metal',0,y,r-.23,span+.019,H,.13,iron)
     slab('plane','clearWall',0,y,r-.34,span,H,1,0xc7e5ee)
     for(const dx of j?[0]:[-.202,.202]){
       slab('box','metal',dx*span,y,r-.259,.066,H*.875,.062,0x372e2a)
     }
     slab('box','metal',0,y+.62,r-.247,span-.43,.061,.103,iron)
     if(!j)slab('box','brick',0,1.28,r+.08,span,.34,.31,0x84442d)
   }
   slab('refBracket','brick',-.5*span,3.83,-1.46,1,.97,span*.172,clay)
   slab('box','brick',-.5*span,2.54,-1.323,span*.172,2.84,.58,clay)
   slab('box','metal',-.5*span,9.9,.387,.091,5.07,.117,zinc)
   slab('box','light',0,11.94,-.72,span*.79,.085,.167,led,1.21)
   // Step along the tangent rather than filling the empty corners of one
   // diagonal bounding box. A low side pass can trace the curved wall.
   const slices=Math.abs(sn*cs)>.054?Math.ceil(span/.64):1
   const w=Math.abs(cs)*span/slices,d=Math.abs(sn)*span/slices
   for(let i=0;i<slices;i++){
     const dx=span*((i+.5)/slices-.5)
     k.body(...P(dx,3.98,-1.43),w+Math.abs(sn)*.51+.036,5.77,d+Math.abs(cs)*.51+.036)
     k.body(...P(dx,9.93,.103),w+Math.abs(sn)*.55+.036,5.12,d+Math.abs(cs)*.55+.036)
   }
 }
 for(const s of plus){
   for(let j=0;j<4;j++)bay(s,12.6+(j+.5)*3.35,0,0,3.35)
   for(let j=0;j<6;j++){
     const a=(j+.5)*2.10/6
     bay(s,26+9*Math.sin(a),-9+9*Math.cos(a),a,3.22)
   }
   const x0=26+Math.sin(2.1)*9,z0=-9+Math.cos(2.1)*9
   const L=Math.hypot(16-x0,-44-z0)
   const theta=Math.atan2(z0+44,16-x0)
   for(let j=0;j<10;j++){
     const f=(j+.5)/10
     bay(s,x0+(16-x0)*f,z0+(-44-z0)*f,theta,L/10)
   }
   box(s*15,6.85,-44.47,7.9,11.51,.64,clay,'brick',s*(pi-.73))
   box(s*7.71,6.8,-47.31,9.9,11.57,.67,rust,'brick')
   body(s*9.21,6.78,-46.23,12.62,11.43,3.2)
 }

 // The garden side has a second identity. A canopy and recessed timber
 // lattice wrap the service bays while leaving the exit completely open.
 for(const side of plus){
    const x=side*7.61
    box(x,3.717,-47.725,8.267,4.048,.194,iron,'metal')
    stamp('plane','atrium',x,3.717,-47.846,7.953,3.757,1,0x536977,pi)
    for(let j=-6;j<=6;j++){
      const u=x+j*.591
      if(j%3!==0)box(u,3.83,-47.974,.081,3.824,.22,zinc,'wood',side*.291)
    }
    for(let i=0;i<2;i++){
      const X=side*(5.514+i*4.19)
      stamp('plane','atrium',X,9.906,-47.838,3.987,4.516,1,0x47626c,pi)
      stamp('refCopper','metal',X,9.908,-48.129,4.204,4.911,.531,zinc,pi)
      box(X,9.712,-47.972,.102,4.13,.129,iron,'metal')
      box(X,10.621,-47.989,3.547,.099,.102,iron,'metal')
    }
    box(x,1.319,-48.11,8.784,.555,1.19,0x69432f,'wood')
    box(x,1.66,-48.11,8.933,.137,1.327,zinc,'metal')
    for(let j=0;j<9;j++)stamp('plane','crown',x-3.77+j*.94,1.862,-48.28,1.868,.932,1,j%2?0x648239:0x48743e,[-.51,j*.488,0,'YXZ'],1.39)
    box(x,6.618,-47.899,9.648,.121,.695,metal,'metal')
    lamp(x,6.502,-48.139,9.549,.053,.098,led,1.211)
    post(side*3.221,3.472,-50.211,.103,4.886,metal)
    k.hedge(CX-x,5.56,7.381,1.816)
 }
 box(0,6.209,-49.53,7.18,.544,4.165,metal,'metal')
 lamp(0,5.894,-51.011,6.599,.055,.167,0xffe9a9,1.718)
 body(0,6.164,-49.463,7.219,.621,4.003,'bridge')
 box(0,9.436,-47.806,5.916,3.682,.464,0x81432f,'brick')
 sign('六食堂',0,9.999,-48.086,5.116,1.854,{angle:0,ink:'#ffdc98',power:1.426})
 sign('花园入口',0,8.612,-48.086,3.563,.816,{angle:0,ink:'#ffebc6'})
 // A seven-bay copper entrance. The central doors are slid apart to
 // leave a continuous flight aisle to the rear garden.
 for(let i=-3;i<=3;i++){
   const x=i*3.6
   const ribs=[[-.502,.5],[.502,.5],[.502,-.254],...curve(0,-.256,.495,.458,0,pi,16),[-.502,-.254]]
   if(!k.geos.refShell)panel(k,'refShell',ribs)
   stamp('refShell','metal',x,9.487,1.55,3.619,6,3.94,i%2?0x8c4f34:metal)
   stamp('refBrow','metal',x,0,0,1,1,1,i%2?0xa65c39:0x955337)
   if(i){
     stamp('plane','clearWall',x,4.67,-.518,3.64,6.81,1,0xbddde5)
     for(const a of [2.13,4.52,5.94])box(x,a,-.48,3.6,.052,.155,iron,'metal')
     box(x,3.7,-.381,.082,5.16,.083,iron,'metal')
     body(x,4,-.56,3.58,6.53,.18)
   }else{
     box(0,5.823,-.44,3.64,.61,.36,iron,'metal')
     body(0,5.94,-.44,3.64,.86,.36,'bridge')
     lamp(0,5.488,-.202,3.51,.053,.064)
     sign('一层入口',0,5.844,-.245,2.652,.612,{ink:'#ffe1a1',power:1.419})
   }
   const rim=[...curve(0,0,1.801,2.761,0,pi,22),...curve(0,0,1.719,2.679,pi,0,22)]
   if(!k.geos.mouldedHead)panel(k,'mouldedHead',rim)
   stamp('mouldedHead','metal',x,7.945,3.625,1,1,.126,0xb47852)
   stamp('plane','clearWall',x,8.66,3.346,3.6,4.29,1,0x8fbaed)
   box(x,7.039,3.242,3.612,1.338,.135,0x603c32,'metal')
   box(x,7.692,3.384,3.603,.085,.232,0xce9a6f,'metal')
   box(x,8.421,2.497,3.491,.138,.234,0x724731,'wood')
   for(let j=-2;j<=2;j++){
      const dx=j*.511
      rod([x,8.071,3.493],[x+1.716*Math.sin(dx),7.961+2.674*Math.cos(dx),3.493],.031,0xad7354)
   }
   lamp(x,11.116,1.317,2.794,.062,.106,0xffce8a,1.611)
   box(x,8.2,3.452,.064,4.13,.126,0x241f21,'metal')
   box(x,8.06,3.425,3.64,.073,.064,0x312329,'metal')
   for(const dx of [-1.78,1.78])box(x+dx,7.06,3.55,.101,1.81,.162,metal,'metal')
   lamp(x,6.417,3.43,3.43,.024,.058,0xfbc87b,1.42)
 }
 box(0,6.278,1.62,25.27,.187,3.78,0x513c34,'wood')
 for(let i=-12;i<=12;i++)box(i,6.145,1.62,.079,.104,3.75,0xbd8665,'wood')
 for(let j=-4;j<=4;j++)post(j*2.81,6.087,2.63,.117,.073,0xffddaa,2.3)
 // Portal overhang, downlights, fluted copper mullions.
 box(0,12.998,2.63,26.66,.994,4.51,0xbaa28c,'sheet')
 box(0,12.54,2.58,26.54,.19,4.56,0x714833,'wood')
 lamp(0,12.611,4.919,26.6,.064,.068,0xffe5ba,1.38)
 box(0,13.529,2.72,26.83,.19,4.53,0xddceb4,'sheet')
 for(let i=-3;i<=4;i++){
   const x=(i-.5)*3.6
   box(x,4.07,-.27,.18,6.02,.43,iron,'metal')
   box(x,10.14,3.63,.148,4.66,.27,metal,'metal')
   post(x,12.39,4.12,.12,.055,led,2.7)
   for(const dx of [-.17,.17])box(x+dx,10.37,3.61,.038,4.18,.13,0xc58755,'metal')
 }
 for(const s of plus){
   box(s*12.61,6.83,1.6,.37,11.52,4.05,clay,'brick')
   for(const n of [0,1,2]){
     const x=s*(9.32+n*1.14)
     post(x,1.61,1.05,.414,.927,0xa57958)
     for(let j=0;j<6;j++)stamp('plane','grass',x,2.52,1,1.36+.137*n,1.42-.16*n,1,j%2?0x58823d:0x3f7b50,j*pi/6,1.67)
   }
   post(s*13.18,3.9,1.89,.29,5.89,0xbdbab3)
   box(s*13.3,7.08,1.82,1.6,.31,3.66,metal,'metal')
 }
 body(0,9.68,2,25.43,6.21,4,'bridge')
 body(0,6.247,1.66,25.32,.32,3.88,'bridge')
 for(const side of plus){
   body(side*12.61,6.83,1.6,.37,11.52,4.05)
   body(side*13.18,3.9,1.89,.58,5.89,.58)
   body(side*3.221,3.472,-50.211,.206,4.886,.206)
 }
 stamp('refShield','metal',0,11.054,4.159,1.93,2.12,.23,zinc)
 stamp('refShield','metal',0,11.054,4.312,1.78,1.922,.14,0x243847)
 box(0,7.013,3.694,7.226,1.327,.256,0x4a2824,'wood')
 for(const h of [6.412,7.589])box(0,h,3.861,7.189,.056,.072,0xd7a466,'metal')
 sign('六食堂',0,7.028,3.907,5.179,1.353,{power:1.83,ink:'#ffda85',shine:'#fff3c7'})
 // Rail, open book and a rising sun form an original enamel medallion.
 for(const s of plus){
   rod([s*.39,11.52,4.42],[s*.2,10.41,4.42],.049,0xffeba8,1.28)
   rod([s*.65,11.01,4.42],[0,10.83,4.42],.042,0xffeba8,1.28)
 }
 for(let j=0;j<4;j++)lamp(0,10.62+j*.193,4.42,.51+j*.085,.035,.045,0xffebb0,1.15)
 lamp(0,11.56,4.42,.96,.083,.066,0xffebb0,1.15)
}
function seating(k,t){
 const {stamp,box,lamp,post,body,cone,sign}=t
 const random=rng(6972)
 const chairs=[0x9b4b2d,0xaca38a,0x2b6666,0xb07734]
 // Seating clusters, grouped for collision under table height. The centre
 // lane is clear all the way to the rear arch, including the pendant lights.
 for(const s of plus){
   for(let i=0;i<7;i++){
     const z=-5.4-i*4.27
     for(let j=0;j<(i<4?5:i<6?3:0);j++){
       const x=(4.93+j*4.81)*s
       const c=chairs[(i+3*j+(s>0?2:0))%4]
       box(x,1.94,z,2.28,.109,1.02,0xd79b5b,'wood')
       for(const end of plus){
         box(x+end*.8,1.54,z,.109,.762,.78,0x56504b,'metal')
         for(const q of plus){
           const dx=x+end*.591,dz=z+q*.874+(random()-.5)*.19
           box(dx,1.54,dz,.56,.082,.555,c,'wood')
           box(dx,1.8,dz+q*.234,.56,.52,.096,c,'wood')
           box(dx,1.34,dz,.18,.414,.18,0x443935,'metal')
         }
       }
       box(x,2.091,z,.252,.182,.163,j%2===0?0xa33828:0x705044,'wood')
       box(x,2.192,z,.143,.024,.069,0xffedcf)
       box(x-.029,2.219,z,.105,.077,.037,0xfff7df,'sheet',.126)
       if((i+j)%3===1){
         post(x+.224,2.104,z,.059,.231,0x377371)
         post(x+.224,2.238,z,.051,.047,0xfafce7)
       }
       if(random()<.71){
         post(x-.57,2.047,z,.18,.096,0xeee2c6)
         post(x-.57,2.102,z,.148,.027,0xd18431)
         for(let n=0;n<7;n++)stamp('leaf','solid',x-.57+Math.sin(n)*.093,2.116,z+Math.cos(n)*.091,.082,.054,.078,n%3?0x669134:0xb44425,n)
         for(const offset of [-.183,-.219])box(x-.52,2.01,z+offset,.332,.025,.021,0x6b4326,'wood',-.087)
         box(x+.55,2.015,z,.57,.061,.447,0x6e4440)
         post(x+.561,2.076,z,.143,.089,0xebdebc)
       }
       body(x,1.61,z,2.34,1.13,2.31)
       k.ao(CX-x,FRONT-z,4.89,3.94,1.19)
       if(i%2===0)k.pool(CX-x,FRONT-z,6.1,6.38,0xffcf82,.64,1.183)
       if(i%2===0){
         post(x,5.948,z,.021,2.01,iron)
         cone(x,4.972,z,.48,c)
         body(x,4.987,z,.8,.548,.8,'bridge')
         body(x,5.994,z,.054,1.89,.054)
         post(x,4.739,z,.371,.061,0xffecc1,1.93)
         lamp(x,2,z,1.73,.016,.79,0xf5bb7e,.38)
       }
     }
     const width=i<4?54:i===6?35:43
     box(0,6.8,z,width,.203,.26,0x584033,'wood')
     for(const x of [2.54,11.73])lamp(s*x,6.616,z,.082,.064,3.81,0xffe2a8,2.)
   }
   for(let i=0;i<5;i++){
     const z=-4-i*7.57
     post(s*3.63,4.02,z,.182,5.91,0xa5815b)
     body(s*3.63,4.02,z,.36,5.91,.36)
     lamp(s*3.61,1.184,z,.132,.029,7.39,0xf8a049,.97)
   }
   for(const dx of [4.3,9.72,15.16,20.47,25.91]){
     const x=s*dx
     const length=dx>23?19:dx>17?25:34
     box(x,7.66,-length*.56,1.26,.56,length,oak,'wood')
     for(let j=0;j<3;j++){
       box(x,10.52,-2.92-j*length/3,1.12,4.97,.28,iron,'metal')
       lamp(x,12.22,-(j+.59)*length/3,.123,.09,length/3-.19,0xffc476,1.86)
     }
   }
   for(let n=0;n<7;n++){
     const x=s*(3.01+n*3.95)
     box(x,8.63,-3.1,2.75,.51,1.37,0xbd8759,'wood')
     for(const d of plus)box(x+d*1.116,8.21,-3.1,.118,1.49,1.18,iron,'metal')
   }
 }
 for(let n=0;n<26;n++){
   const x=n*1.95-24.37
   box(x,12.174,-9.97,.27,.52,19.81,metal,'wood')
   if(n%3===1)lamp(x,11.881,-9.97,.081,.067,18.7,0xffd67e,1.6)
 }
 box(0,6.19,-47.1,6.81,1.54,.77,metal,'wood')
 body(0,6.19,-47.1,6.81,1.54,.77,'bridge')
 box(0,9.87,-47.25,5.51,5.47,.55,clay,'brick')
 body(0,9.87,-47.25,5.51,5.47,.55)
 sign('花 园 出 口',0,6.08,-46.639,4.98,1.01,{ink:'#e7d398'})
 for(let j=0;j<34;j++){
   box(0,1.157,-j*1.337,5.95,.014,.023,0x9a8a75)
   if(j%4===1)k.pool(CX,FRONT+j*1.337,11.32,12.8,0xffce84,.47,1.183)
   if(j%3===0)lamp(0,6.83,-j*1.337,2.95,.064,.183,0xffedd0,1.18)
 }
 for(const s of plus){
   box(s*2.764,4,-47.17,.24,5.67,.69,metal,'metal')
   body(s*2.764,4,-47.17,.24,5.67,.69)
   for(let j=0;j<7;j++){
     const z=-48.61-j*.68
     box(s*1.27,1.039-.14*j,z,2.57,.219,.77,concrete)
     const step=1.144-.14*j
     body(s*1.27,step*.5,z,2.57,step,.77)
   }
 }
 for(let i=0;i<6;i++){
   const x=(i%3-1)*12,z=-14-Math.floor(i/3)*10
   body(x,14.23,z,7.684,1.232,5.67)
   box(x,14.08,z,7.63,.97,5.69,0xab9986,'sheet')
   box(x,14.56,z,7.21,.136,5.28,0x394357)
   for(let j=-2;j<=2;j++)box(x+j*1.379,14.76,z,1.34,.156,5,0x516179,'metal',0)
   for(let j=-1;j<=1;j++)box(x,14.84,z+j*1.41,7.15,.079,.068,concrete)
 }
 for(const s of plus){
   box(s*19.81,14.81,-9.4,4.1,2.28,8,metal,'metal')
   body(s*19.81,14.81,-9.4,4.1,2.28,8)
   for(let i=0;i<10;i++)box(s*19.8,13.92+i*.215,-9.4,4.33,.09,8.37,zinc,'metal')
   for(let j=0;j<2;j++){
     post(s*19.81,16.38,-11.51+j*4.17,1.3,1.03,iron)
     post(s*19.81,17,-11.51+j*4.17,1.51,.31,zinc)
   }
   body(s*10.47,14.34,-32.52,4.684,1.41,8.946)
   box(s*10.47,14.34,-32.52,4.66,1.44,8.99,0x946f52,'metal')
   for(let j=0;j<4;j++)box(s*10.47,14.43,-31.62+j*1.22,5.16,.13,.38,0x413536,'metal')
 }
}
function surroundings(k,t){
 const {box,lamp,post,body,sign,rod}=t
 const extra=rng(4919)
 box(0,.034,13.881,90,.104,31.43,0xa29681,'pave')
 box(0,.057,-49,72,.146,24,0x978c7f,'pave')
 box(0,.056,46.13,78.712,.121,6.33,0x9b978b,'pave')
 box(0,.074,-63,16,.116,20.6,0x9a9187,'pave')
 for(const s of plus){
   for(let n=0;n<6;n++)k.pool(CX+s*(6.6+3.95*n),FRONT-1.48,8.31,8.48,0xffb463,.69,1.19)
 }
 for(const s of plus){
   box(s*41,.038,-17,9,.097,57,0xa19682,'pave')
   // Stepped seating with wood nosings flanks the sunken performance apron.
   for(let j=0;j<6;j++){
      const y=1.155-j*.176,z=4.29+j*1.467
      box(s*17.72,y*.5,z,22.926,y,2.05,0xa19280,'solid')
      box(s*17.72,y,z+.55,22.94,.076,.97,0xb5794c,'wood')
      box(s*17.72,y-.141,z+1.062,22.94,.094,.07,metal,'metal')
      lamp(s*17.72,y-.095,z+1.104,22.91,.029,.049,0xffb662,1.19)
   }
   k.hedge(CX-s*35.05,FRONT-15.79,14.6,4.66,true)
   k.hedge(CX-s*19,FRONT-28.31,14,3.02)
   for(let j=0;j<3;j++){
      seat(k,CX-s*(14.66+j*4.76),FRONT-26.13,-1)
      k.lamp(CX-s*(9.84+j*14.68),FRONT-25.2,4.54,0xffdf99)
   }
   for(let j=0;j<6;j++){
      const x=33.14+extra()*7.74,z=8.58+j*3.87
      k.tree(CX-s*x,FRONT-z,7.4+extra()*4,j%4===0?'gold':'leaf')
   }
   for(let i=0;i<9;i++){
      k.tree(CX-s*(46+extra()*4),FRONT+6*i,7+extra()*5,i%5?'leaf':'gold')
      if(i%3===0)k.lamp(CX-s*44,FRONT+6*i,4.31)
   }
   for(let i=0;i<6;i++)k.tree(CX-s*(12+i*5.8),FRONT+57+extra()*2,9+extra()*3)
   for(let n=0;n<6;n++){
     box(s*6.113,.23,4.26+n*.71,.22,.46,.243,metal,'metal')
     box(s*4.4,.103,23.2+n*5.01,.41,.052,2.21,0x948369)
   }
   body(s*17.72,.56,5.93,22.91,1.12,5.38)
   for(let i=0;i<4;i++)post(s*(4.22+i*1.16),.47,31.7,.096,.811,iron)
   bikes(k,CX+s*32.1-4.66,FRONT-22.11,9)
   // Distinct parallel planting strips lead all the way to the entrance.
   for(let i=0;i<4;i++)box(s*(5+i*7.68),.084,23.5,.19,.02,19.66,0x534845)
   box(s*19,.088,30.61,32.9,.031,.21,0x634f45)
 }
 box(0,.601,2.25,59,1.125,4.89,0xb5a99a,'pave')
 body(0,.601,2.25,59,1.125,4.89)
 for(let n=0;n<7;n++){
    const H=1.119-n*.148
    box(0,H*.5,5.16+.68*n,12.73,H,.73,concrete,'solid')
    body(0,H*.5,5.16+.68*n,12.73,H,.73)
    lamp(0,H-.063,5.547+.68*n,12.57,.022,.063,led,1.03)
 }
 // A small freestanding entrance marker leaves the building silhouette clear.
 box(8.79,2.89,4.04,1.29,3.522,.47,0x674232,'metal')
 body(8.79,2.89,4.04,1.29,3.522,.47)
 sign('六食堂',8.79,3.08,4.301,1.07,2.94,{ink:'#ffedb9',vertical:true,power:1.48})
 const X=-20.54,Z=21.42
 box(X,.27,Z,10.29,.36,3.82,0x60534e)
 box(X,.622,Z,9.32,.38,2.49,0x8b7d73)
 box(X,1.804,Z,8.42,2.31,1.06,0x5c514c)
 body(X,1.61,Z,8.42,2.91,1.06)
 sign('饮水思源',X,1.87,Z+.55,7.2,1.96,{ink:'#deb683',power:1.18})
 for(let i=-4;i<=4;i++)post(X+i,.289,Z+1.98,.106,.35,led,1.67)
 for(let i=0;i<3;i++){
   const x=20.36+i*4.17,z=18.33
   post(x,1.51,z,.041,2.97,iron)
   t.cone(x,3.08,z,1.92,i===1?0xd2aa78:0x813d31)
   post(x,.837,z,.82,.084,0xc48352)
   for(let j=0;j<4;j++){
     const a=j*q
     box(x+1.07*Math.sin(a),.46,z+1.07*Math.cos(a),.54,.8,.46,0x8c6250,'wood')
   }
   body(x,1.38,z,.15,2.7,.15)
 }
 // Tactile paving, studio-facing approach, and a cycle shelter in the garden.
 for(let j=0;j<3;j++){
    const x=14.58+j*7.12
    box(x,3.66,-52.67,7.09,.18,5.25,0x9bb0b4,'metal')
    for(const s of plus)post(x+3.37*s,1.8,-53.42,.082,3.77,iron)
    lamp(x,3.478,-52.55,6.22,.041,.12,0xffe6b8,1.15)
    bikes(k,CX-x-2.66,FRONT+52.2,6)
    body(x,3.647,-52.67,7.055,.223,5.161,'bridge')
 }
 for(let j=0;j<6;j++)box(0,.104,15.66+j*2.499,11.27,.018,.103,0x705847)

 k.lights(CX,FRONT+54,21,7,8,4)
 k.ao(CX,FRONT+18,86,65)
}
export function diningHall(k){
 fabricate(k)
 const t=tools(k),keep=k.rng
 k.rng=rng(1886)
 arcades(k,t);seating(k,t);kitchen(k,t);surroundings(k,t)
 k.rng=keep
}
