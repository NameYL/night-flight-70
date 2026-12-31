import {panel,curve,lettering} from './campusCraft.js'
import {light,ink,rng} from './campusKit.js'
import {seat,zebra} from './campusLife.js'
const pi=Math.PI,pair=[-1,1]
const oak=0xb99779,lime=0xd1b596,sand=0xc4a487,cream=0xe0caae,shade=0x775b46,earth=0x8d7059
const granite=0x8b7a72,char=0x463d40

// The archivolts follow the same circle as the opening. Narrow collision
// slices follow its underside instead of closing off the interior quadrants.
function opening(k,z,name,x,r,spring,top,depth,bands){
 const span=(key,profile,d,c)=>{
   if(!k.geos[key])panel(k,key,profile)
   k.stamp(key,'solid',x,spring,z,1,1,d,c)
 }
 const n=r>5?56:36,h=top-spring
 span(name,[[-r,h],...curve(0,0,r,r,pi,0,n),[r,h]],depth,sand)
 for(let i=0;i<32;i++){
   const u=(i+.5)*r/16-r,y=spring+Math.sqrt(r*r-u*u)
   k.body(x+u,(y+top)*.5,z,r/16,top-y,depth+.1,'bridge')
 }
 let outer=r-.008
 for(let j=0;j<bands.length;j++){
   const [w,e,c]=bands[j],next=outer+w
   span(name+j,[...curve(0,0,outer,outer,pi,0,n),...curve(0,0,next,next,0,pi,n)],depth+e,c)
   outer=next
 }
 const key=outer-r
 for(const side of pair){
   const Z=z+side*(depth*.5+.229)
   for(let i=1;i<16;i++)if(i!==8){
      const a=pi*i/16
      k.box(x+Math.cos(a)*(r+key*.55),spring+Math.sin(a)*(r+key*.55),Z,key*.74,.023,.112,earth,[0,0,a])
   }
 }
 const f=r/7.4
 span(name+'key',[[-.34*f,r-.11],[.34*f,r-.11],[.58*f,r+key+.22],[-.58*f,r+key+.22]],depth+.93,lime)
 for(const s of pair){
   const X=x+s*(r+.29)
   k.box(X,spring-.041,z,1.14,.202,depth+.69,lime)
   k.box(X,spring-.239,z,.84,.146,depth+.44,oak)
 }
}

function gate(k,z){
 opening(k,z,'mainArch',0,7.4,7.25,19.85,3.34,
    [[.108,.24,cream],[.101,.12,earth],[.185,.43,lime],[.308,.32,sand],[.116,.52,cream],[.083,.59,lime]])
 for(const [y,w,h,d,c] of [[15.79,15.4,.18,3.65,shade],[15.97,16,.21,4.01,lime],[16.11,15.1,.108,3.79,earth],
   [19.12,18,.19,3.89,lime],[19.34,24,.32,4.16,sand],[19.53,25,.23,4.44,shade],[19.78,25,.36,4.86,lime],
   [20.53,19.7,1.18,3.88,oak],[21.14,18.52,.18,4,sand],[21.61,9.4,.83,3.25,sand],[22.05,9.66,.154,3.49,lime]]){
   k.box(0,y,z,w,h,d,c)
 }
 k.body(0,20.87,z,18,1.7,3.91)
 k.body(0,21.71,z,9.4,.81,3.34)
 const plaque={ink:'#332726',depth:'#794e3f',shine:'#6c5b4c',shade:'#1f2025',tracking:.858}
 for(const front of pair){
   k.box(0,17.61,z+front*1.678,14.95,2.96,.13,0xf6eacb)
   for(const s of pair){
     k.box(s*7.282,17.61,z+front*1.809,.28,2.94,.17,oak)
     k.box(0,17.61+s*1.381,z+front*1.761,14.49,.088,.092,0xc59e74)
   }
   lettering(k,front>0?'交通大学':'唐山路矿学堂',0,17.57,z+front*1.773,front>0?12.57:13.45,2.81,{...plaque,angle:front>0?0:pi})
 }
 for(const s of pair){
   const base=9.97*s
   const stack=(x,rings)=>{
     for(const [y,w,h,d,c] of rings)k.box(x,y,z,w,h,d,c)
   }
   // End piers are backed by a double-height stone pedestal and paired
   // round shafts on each face, with independent moulded capitals.
   k.block(base,10,z,5.163,20,4.6,oak)
   k.body(base,9.7,z,4.86,19.4,6.13)
   k.body(base,20.52,z,5.49,1.39,5.63)
   stack(base,[[.19,5.89,.38,6.87,granite],[.46,5.8,.16,6.64,lime],[1.25,5.56,1.49,6.41,oak],[2.045,5.62,.12,6.56,sand],[2.225,5.74,.24,6.76,lime],[2.49,5.12,.29,6.19,sand],
     [14.375,5.25,.21,5.49,shade],[14.56,5.69,.19,6.37,oak],[14.801,5.91,.31,6.65,lime],[15.04,5.71,.17,6.41,earth],
     [16.92,5.42,3.648,6.06,sand],[18.91,5.84,.33,6.48,oak],[19.21,6.08,.22,6.73,shade],[19.43,6.36,.22,6.97,sand],
     [19.632,6.53,.187,7.21,earth],[19.902,6.84,.36,7.55,lime],[20.546,4.3,.95,5.37,sand],[21.11,3.64,.19,5.14,lime]])
   for(const front of pair){
     k.box(base,16.88,z+3.028*front,4.596,2.84,.064,0xb89778)
     for(const t of pair){
       const x=base+1.007*t,Z=z+front*2.45
       k.disc(x,8.49,Z,1.581,10.82,1.581,lime)
       for(let j=1;j<=8;j++)k.post(x,3.142+1.19*j,Z,.8,.043,0xa18261)
       for(const [Y,r,h,c] of [[2.73,.928,.246,lime],[2.94,.867,.21,sand],[3.089,.909,.112,cream],[3.252,.83,.183,oak],
            [13.566,.834,.111,earth],[13.73,.885,.19,lime],[13.931,.934,.19,sand],[14.08,.95,.112,cream]]){
         k.post(x,Y,Z,r,h,c)
       }
       k.box(x,14.235,Z,2.01,.211,1.98,lime)
       const foot=z+3.67*front
       k.box(x,.147,foot,.78,.18,.417,ink)
       k.box(x,.232,foot,.633,.05,.238,light,0,1.75)
       k.pool(x,foot,5.54,6.6,0xffc76d,.527)
     }
   }
   // The side openings have a lower springing line and a swept stone
   // scroll which winds in towards the ornamental cap of each outer pier.
   opening(k,z,'sideArch',s*15.884,3.345,4.4,9.79,2.82,[[.105,.37,lime],[.31,.27,sand],[.091,.52,lime]])
   k.block(s*20.56,4.93,z,2.71,9.86,3.42,oak)
   k.body(s*16.15,10.8,z,7.54,2.2,2.86)
   stack(20.571*s,[[.273,3.14,.55,3.74,granite],[.626,2.97,.236,3.6,sand],[4.341,2.88,.204,3.69,lime],[5.739,2.946,.167,3.73,lime],
      [9.421,3.021,.236,3.81,sand],[9.818,3.23,.46,4.126,lime]])
   for(const face of pair){
      for(const [Y,w,h,depth] of [[8.357,1.291,1.93,.51],[7.34,.955,.216,.6],[7.07,.64,.34,.2],[8.58,1.444,.23,.59],[8.918,1.526,.32,.74]]){
         k.box(s*20.58,Y,z+face*1.721,w,h,depth,sand)
      }
   }
   k.box(s*15.804,9.788,z,7.21,.361,3.31,lime)
   const sweep=Array.from({length:18},(_,i)=>[12.484+i*.421,10.694+3.434*(1-i/17)**2.29])
   if(!k.geos.gable){
     panel(k,'gable',[[12.48,9.708],...sweep,[19.79,9.708]])
     panel(k,'coping',[...sweep,...sweep.map(([x,y])=>[x,y+.374]).reverse()])
   }
   k.stamp('gable','solid',0,0,z,1,1,2.75,oak,s<0?pi:0)
   k.stamp('coping','solid',0,0,z,1,1,3.05,lime,s<0?pi:0)
   for(const [r,D,C] of [[2.03,3.25,lime],[1.58,3.34,earth],[1.38,3.43,sand],[.617,3.58,lime]]){
      k.disc(s*20.17,10.515,z,r,D,r,C,0,[pi/2,0,0])
   }
   for(const face of pair){
     let prev
     for(let i=0;i<=26;i++){
       const a=.127+i*.297,r=.869-i*.027
       const p=[s*(20.17+Math.cos(a)*r),10.515+Math.sin(a)*r,z+1.788*face]
       if(prev)k.rod(prev,p,.087,cream)
       prev=p
     }
   }
   k.block(31*s,1.615,z,18.55,3.23,1.86,sand)
   k.box(31*s,.45,z,18.51,.63,2.02,earth)
   k.box(31*s,3.306,z,18.59,.173,2.12,earth)
   k.box(31*s,3.491,z,18.791,.229,2.31,lime)
   for(let i=0;i<3;i++){
     const x=s*(24.37+7.57*i)
     k.box(x,2.04,z,1.47,4.1,2.36,sand)
     k.box(x,4.16,z,1.78,.25,2.72,lime)
     k.pool(x,z+2.2,6.1,6.1,light,.471)
   }
   k.pool(7*s,z,14,22,0xffb771,.46)
   k.hedge(31*s,z+2.76,17.1,2.8,true)
   k.hedge(30*s,z-2.89,16.1,3.1)
   k.lamp(22.34*s,z+4.83,5.315,light,true)
 }
 k.ao(0,z,57,17)
}

// The low frieze is modelled in relief. Repeated arcades cast real shadows
// when the sun is low and remain readable against the much darker plaque.
function motto(k){
 const z=-17
 k.block(0,3.134,z,29.36,6.27,2.08,0xb19475)
 const crown=[[-14.7,6.13],[-14.7,6.41],[-4.72,7.23],[4.72,7.23],[14.7,6.41],[14.7,6.13]]
 panel(k,'reliefTop',crown)
 k.stamp('reliefTop','solid',0,0,z,1,1,2.105,lime)
 k.body(0,6.566,z,28.8,.54,2.07)
 k.body(0,6.93,z,10,.49,2.07)
 k.box(0,.36,z,30,.75,2.61,0x857266)
 const arcade=[[-.355,.946],...curve(0,.51,.355,.355,pi,0,12),[.355,.946]]
 panel(k,'arcadeFrieze',arcade)
 panel(k,'herringbone',[[-2.3,.02],[0,1.07],[2.3,.02]])
 const rz=-15.918
 for(let bay=-11;bay<=11;bay++){
   const x=.922*bay
   for(let row=0;row<2;row++){
     const y=.759+row*1.127
     k.box(x,y+.413,rz,.85,.925,.15,earth)
     for(const t of pair)k.box(x+.399*t,y+.481,rz+.076,.116,1.05,.206,cream)
     k.stamp('arcadeFrieze','solid',x,y,rz+.077,1,1,.208,lime)
     k.box(x,y+.361,rz+.086,.06,.811,.086,sand)
     k.box(x,y+.572,rz+.097,.746,.054,.114,lime)
     k.box(x,y+.94,rz+.11,.958,.11,.289,cream)
     if(row){
       k.box(x,y+.178,rz+.226,1,.05,.23,sand)
       for(let i=-1;i<=1;i++)k.box(x+i*.23,y+.022,rz+.233,.042,.417,.067,lime)
     }
   }
 }
 for(const j of [-1,0,1]){
   const x=j*9.49
   k.box(x,1.824,-15.631,1.76,2.471,.279,sand)
   k.box(x,1.628,-15.479,1.086,1.82,.069,earth)
   for(const s of pair)k.box(x+s*.706,1.687,-15.426,.184,2.12,.186,cream)
   k.stamp('herringbone','solid',x,2.531,-15.544,.452,.491,.54,lime)
 }
 for(const s of pair){
   const x=s*10.77
   k.stamp('herringbone','solid',x,4.928,-15.822,1.22,1,.341,lime)
   k.stamp('herringbone','solid',x,4.941,-15.629,.91,.77,.077,oak)
   k.box(x,4.874,-15.733,5.86,.211,.45,lime)
   for(let i=-3;i<=3;i++)k.box(x+i*.79,3.769,-15.711,.227,2.06,.31,lime)
   for(let j=0;j<7;j++)k.box(x,2.21+j*.105,-15.578,5.27-.162*j,.104,.779-.063*j,sand)
   for(let i=0;i<4;i++)k.box(0,.79+.577*i,-18.065,27,.056,.09,earth)
 }
 k.box(0,4.289,-15.818,13.29,2.83,.452,0x423f40)
 k.box(0,4.289,-15.59,12.99,2.629,.054,0x53514f)
 lettering(k,'華揚實竢',0,4.29,-15.531,12.43,2.804,{ink:'#978e81',depth:'#262326',shine:'#d1b695',shade:'#766d63',power:1.19,tracking:.931})
 lettering(k,'西南交通大学',0,4.12,-18.142,19,3.17,{angle:pi,ink:'#604638',depth:'#342620',shine:'#927664',tracking:.956})
 for(const [w,d,col] of [[1.612,.46,earth],[1.471,.54,0x44504e],[1.288,.568,0xae8550],[1.192,.596,0x363d3b]]){
   k.disc(0,6.476,-15.896,w,d,w,col,0,[pi/2,0,0])
 }
 // A miniature railway wheel and open book at the centre of the roundel.
 for(const s of pair){
   k.box(s*.181,6.43,-15.571,.36,.076,.07,0xe4c08c,[0,0,s*.313])
   k.box(s*.292,6.53,-15.58,.076,.34,.09,0xe4c08c,[0,0,-s*.36])
 }
 k.box(0,6.704,-15.58,.647,.079,.09,0xe4c08c)
 k.box(0,6.391,-15.58,.091,.57,.09,0xe4c08c)
 lettering(k,'竢实扬华',0,.721,-11.766,4.764,.71,{ink:'#ddbc85',power:1.22})
 k.box(0,.66,-11.964,5.4,.914,.345,0x56403a)
 for(const s of pair){
   k.hedge(s*16.84,-17.36,3.63,9.03)
   k.pool(s*9,-14,10,7,0xffc87a,.76)
   k.lamp(s*16.16,-10.151,4.81)
 }
 k.hedge(0,-13.824,29.93,3.434,true)
 k.hedge(0,-20.31,28.86,3.46)
 const rand=rng(698)
 for(let j=0;j<3;j++)for(let i=0;i<89;i++){
   const x=i*.327-14.4,z=-14.86+.986*j+.23*Math.cos(x*.83)
   const col=j===2?0xffbd2c:j===0?0xe9202a:0xff5441
   k.stamp('plane','crown',x,1.31+.117*rand()-.09*j,z,.831,.591,1,col,[-.49,rand()*.64,.131,'YXZ'],1.86)
 }
 k.pool(0,-14,29,7,0xffbe71,.44)
 k.ao(0,-17,39,9)
}

function medallion(k,x,z,R){
 k.disc(x,.087,z,R*2,.051,R*2,granite)
 for(const [r,y,c] of [[.971,.108,0xc3ae89],[.941,.114,0x70645e],[.723,.121,0xcdb17a],[.69,.131,0xafa091],[.422,.136,0x71635b]]){
    k.disc(x,y+.028,z,2*R*r,.01,2*R*r,c)
 }
 for(let i=0;i<48;i++){
   const a=i*pi/24,sa=Math.sin(a),ca=Math.cos(a),large=i%4===0
   k.box(x+sa*.833*R,.156,z+ca*.833*R,large?.104:.054,.017,(large?.181:.088)*R,0xe6c486,a)
   if(large)k.box(x+sa*.487*R,.182,z+ca*.487*R,.123,.014,.364*R,0xe1bd7c,a)
 }
 k.disc(x,.189,z,.683*R,.027,.683*R,0xc99d63)
 k.disc(x,.209,z,.629*R,.021,.629*R,0x67534b)
 for(const s of pair){
   k.box(x+s*R*.087,.226,z,R*.162,.009,R*.038,0xd7b272,s*.359)
   k.box(x+s*R*.149,.226,z-.051*R,R*.045,.009,R*.168,0xd7b272,s*.235)
 }
 k.box(x,.226,z-.166*R,.328*R,.009,.041*R,0xd7b272)
 k.box(x,.228,z+.021*R,.041*R,.008,.278*R,0xd7b272)
}
function flags(k){
 const templates=[]
 for(const s of pair){
   for(let j=0;j<12;j++){
     const z=131-j*22
     if(Math.abs(z-91)<10||Math.abs(z+80)<10||Math.abs(z+17)<8)continue
     const X=s*12.847,x=s*13.712
     k.lamp(X,z,6.21)
     k.box(x,5.815,z,1.908,.072,.096,ink)
     k.box(x,3.04,z,1.91,.067,.096,ink)
     k.box(x,4.427,z,1.431,2.73,.04,j%2?0x962f24:0x1e4363)
     for(const t of pair){
       k.box(x+.565*t,4.43,z,.035,2.6,.066,0xc89e68)
       k.box(x,4.43+t*1.185,z,1.256,.04,.069,0xc89e68)
     }
     const n=(j%2)*2+(s===1?1:0)
     for(const face of pair){
       const Z=z+.041*face
       if(templates[n]){
          const copy=templates[n].clone()
          copy.position.set(x,4.426,Z);copy.rotation.set(0,face===1?0:pi,0)
          k.group.add(copy)
       }else{
          templates[n]=lettering(k,['饮水思源','爱国荣校','竢实扬华','自强不息'][n],x,4.426,Z,1.158,2.46,{vertical:true,ink:'#ffce87',angle:face===1?0:pi})
       }
     }
   }
 }
}

export function southAxis(k){
 gate(k,154)
 motto(k)
 k.road(0,44,35,374,'path')
 k.stamp('box','pave',0,.014,184,43,.124,58.128,0xb6a491)
 k.stamp('box','pave',0,.032,-7,46,.105,39,0xb3a18e)
 medallion(k,0,176,5.91)
 medallion(k,0,1.6,6.71)
 for(const s of pair){
   k.tree(36.5*s,193.5,12.5,"leaf")
   k.tree(32*s,214.5,11,"gold")
   for(const [a,b] of [[-118,-90],[-70,-25],[13,82],[100,150],[156,212]]){
     for(const X of [6.21,6.55,12.08,16.82]){
       k.box(X*s,.089,(a+b)/2,X===6.21?.184:.103,.013,b-a,X>10?0xd6c2a5:granite)
     }
     for(let i=a+2;i<b;i+=6.23){
       k.box(9.341*s,.087,i,5.451,.015,.128,0x726965)
       k.box(10.89*s,.094,i,.571,.021,.571,0xddc58d,pi/4)
     }
   }
   if(s===1)for(const j of [166.33,186.37,201.74]){
      k.box(0,.091,j,41,.017,.161,granite)
      k.box(0,.092,j+.37,41,.017,.053,granite)
   }
   for(let j=0;j<21;j++){
     const z=135-j*12.6
     if(Math.abs(z-91)<11||Math.abs(z+80)<11||Math.abs(z+17)<11||z<-110||Math.abs(z-44)<4)continue
     k.tree(s*19.91,z,9+k.rng()*3,'gold')
     k.tree(s*24.838,z+1.891,10+k.rng()*5)
     k.hedge(s*15.48,z,2.43,8.065,j%3!==1)
     if(j%3===0)seat(k,s*16.91,z-5)
   }
   for(let i=0;i<6;i++){
     const z=164+i*8.89
     if(s===1?i>=2&&i<=5:i>=3&&i<=4)continue
     k.tree(s*(24.049+k.rng()*1.68),z,10+k.rng()*4,i%2?'gold':'leaf')
     k.tree(s*(31.331+k.rng()*2.66),z+2.741,11+k.rng()*4)
   }
   k.hedge(s*22.87,186,2.5,43,true)
   for(let i=0;i<4;i++)k.lamp(s*21.083,167.41+i*12.645,5.082,0xffc16e,true)
 }
 flags(k)
 zebra(k,0,86.71,30);zebra(k,0,95.17,30);zebra(k,0,-76.427,29)
}
