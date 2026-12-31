import * as T from 'three'
import {stadium} from './campusPitch.js'
import {lettering,plate,curve,slabBody} from './campusCraft.js'
import {landscape} from './xipuGarden.js'
import {ink,light} from './campusKit.js'
import {seat,entrance,bikes} from './campusLife.js'
const pi=Math.PI,tau=pi*2,duo=[-1,1]
const pearl=0xeadac4,slate=0x3e5567,upper=0xd9d9ce,frame=0xaeb6b9,bright=0xeae7db,stone=0xb8a998,dark=0x3b5260,zinc=0x92979a
// Build the fabric skin in strips. Separate side walls keep the thin
// membrane legible both from the grandstand and from a steep dive.
function shell(k,key,rings,mat,color,x,y,z){
 const v=[],idx=[]
 for(const [i,points] of rings.entries()){
   const n=points.length
   for(let j=0;j<n;j++){
     v.push(...points[j])
     const a=i*n+j
     if(i>0&&j>0)idx.push(a-n-1,a-1,a,a,a-n,a-n-1)
   }
 }
 const g=k.geos[key]=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(v.length/3*2),2))
 g.setIndex(idx)
 g.computeVertexNormals()
 k.stamp(key,mat,x,y,z,1,1,1,color)
}
function grandstand(k){
 const C=-470,W=-43
 const local=(u,v,a)=>[W-u,v,C+a]
 const X=t=>t*6.93-41.58
 for(let l=0;l<12;l++){
   const d=51.612+1.208*l,Y=.855+.626*l
   k.box(...local(d,Y/2,0),1.29,Y,84.8,l%2?0xa9aa9c:0xbab2a3)
   k.body(...local(d,Y/2,0),1.225,Y,84.78)
   for(let j=0;j<12;j++){
     if(j===5&&l<6)continue
     const paint=[0x496980,0x3d637d,0x823f36,0xa14639,0xa98257,0xac8663,0xac8862,0x996959,0x94352e,0x923127,0x2e576c,0x3a6178][j]
     const t=X(j+.5)
     k.box(...local(d,Y+.306,t),.677,.187,5.721,paint)
     k.box(...local(d+.317,Y+.581,t),.158,.643,5.721,paint)
     for(let n=0;n<6;n++)k.box(...local(d+.307,Y+.636,t-2.043+n*.822),.194,.583,.057,0x737276)
   }
 }
 k.block(-109.314,3.961,C,2.421,7.913,85.21,0x625e58)
 k.box(-109.314,8.116,C,2.756,.421,85.66,upper)
 k.box(-108.61,9.94,C,3.722,3.117,19.77,0x837263)
 k.stamp('plane','atrium',-106.733,10.012,C,19.33,2.724,1,0x45565c,pi/2)
 k.body(-108.61,9.947,C,3.77,3.111,19.771)
 const top=(u,t)=>{
    const f=(t-6)/6
    const rise=Math.sqrt(Math.max(.001,1-f*f))
    return local(67.041-u*20.523,12.859+3.933*rise+1.864*u+1.02*Math.sin(pi*u)+1.053*Math.abs(Math.cos(pi*t)),X(t))
 }
 const roof=[]
 for(let i=0;i<=8;i++){
   const u=i/8
   const ring=[]
   for(let j=0;j<=96;j++)ring.push(top(u,j/8))
   roof.push(ring)
 }
 // X grows over each strip and Z along it. Explicit winding avoids a
 // paper-thin roof disappearing from one side when the drone banks.
 shell(k,'stadiumSkin',roof.slice().reverse(),'solid',0xe1dfd0,0,0,0)
 const lining=roof.map(row=>row.map(([x,y,z])=>[x,y-.164,z]))
 shell(k,'stadiumLining',lining,'solid',0x9ca9a9,0,0,0)
 for(let n=0;n<=12;n++){
   const z=C+X(n),head=top(0,n)
   const mast=[head[0]-1.178,head[1]+4.671,z]
   k.rod([mast[0],0,z],mast,.178,upper)
   k.rod([mast[0],10.136,z],top(.351,n),.136,bright)
   k.rod(mast,top(.733,n),.079,zinc)
   k.rod(mast,[mast[0]-4.981,.14,z],.086,dark)
   k.body(mast[0],mast[1]*.5,z,.437,mast[1],.437)
   for(let j=0;j<8;j++){
     const p=top(j/8,n),q=top((j+1)/8,n)
     k.rod(p,q,.173,bright)
     k.rod([p[0],p[1]-.961,p[2]],[q[0],q[1]-.961,q[2]],.083,zinc)
     k.rod(j%2?[q[0],q[1]-.986,q[2]]:[p[0],p[1]-.986,p[2]],j%2?p:q,.057,zinc)
     if(!n||n===12)k.rod(p,q,.289,upper)
   }
   if(n===12)continue
   for(let j=0;j<4;j++){
     const u=n+j/4,v=u+.25
     for(const r of [0,1])k.rod(top(r,u),top(r,v),.218,bright)
   }
   for(let j=0;j<4;j++){
      const p=top((j+.5)*.25,n+.5)
      k.body(p[0],p[1]-.144,p[2],5.112,1.128,6.932,'bridge')
   }
   k.box(-94.01,1.29,z+3.448,.241,1.926,6.918,dark)
   k.box(-93.786,2.191,z+3.448,.309,.081,6.944,0xffcd87,0,1.169)
 }
 for(const [i,name] of ['1896','交通大学','西南交通大学','SWJTU'].entries()){
   lettering(k,name,-93.832,1.271,-500.811+i*20.79,17.624,1.87,{angle:pi/2,ink:'#f3d4a0'})
 }
 k.pool(-96,C,33,111,light,.371)
 // Long-jump and substitution areas flank the playing field.
 for(const s of duo){
   const Z=C+s*35.217
   k.box(-10,.399,Z,3.517,.111,9.744,0xbf986b)
   k.box(-10,.394,C+13.93*s,3.474,.084,32.941,0x9a392d)
   k.box(-10,.451,C+28.787*s,3.127,.05,.531,bright)
   for(const t of duo){
     k.box(-10+t*1.721,.464,C+s*18.641,.081,.056,42.667,bright)
     k.box(-75.555,1.193,C+15.721*s+6.271*t,2.764,1.871,.11,dark)
   }
   k.box(-75.617,2.495,C+15.721*s,3.11,.166,12.842,0x305961,[0,0,.181])
   for(let j=0;j<8;j++){
     const t=C+s*15.72+1.421*j-4.971
     k.box(-75.813,1.026,t,.841,.328,1.04,0xbc4f36)
     k.box(-76.164,1.381,t,.142,.766,1.049,0xbb5132)
   }
 }
}
function gym(k,g){
 const x=88,z=-373,at=(a,r,y)=>[x+Math.sin(a)*r,y,z+Math.cos(a)*r*.961]
 function skin(name,profile,c,mat='metal'){
    const v=profile.map(([r,y])=>new T.Vector2(r,y))
    k.geos[name]=new T.LatheGeometry(v,96)
    k.stamp(name,mat,x,0,z,1,1,.961,c)
 }
 skin('sportsBowl',[[.01,-.211],[29.841,-.211],[29.841,7.819],[34.661,13.256],[34.661,14.57],[31.3,16.011],[0,16.011]],0x91918a,'sheet')
 skin('sportsBand',[[29.97,7.052],[31.327,8.671],[34.141,12.263],[34.745,12.419],[34.745,13.072],[33.391,13.102]],0xd2cfbf,'sheet')
 skin('sportsEaves',[[31.731,15.586],[36.511,15.68],[36.775,15.933],[36.73,16.427],[36.06,16.622]],upper)
 const height=r=>16.311+7.126*Math.sqrt(Math.max(.001,1-(r/36.672)**2))
 const profile=Array.from({length:24},(_,j)=>{const r=36.604*Math.cos(j*pi/46);return [r,height(r)]})
 skin('arenaDome',profile,0xc8c6bd)
 skin('roofLantern',[[11.361,22.966],[11.189,23.837],[10.541,24.484],[8.616,25.408],[6.718,25.909],[3.341,26.427],[0,26.583]],0x64615d)
 for(let i=0;i<40;i++){
   const a=tau*(i+.5)/40
   const col=at(a,29.992,3.491)
   k.stamp('plane','atrium',...col,4.834,6.814,1,0x42606b,a)
   k.stamp('plane','atrium',...at(a,34.848,14.452),5.652,2.872,1,0x42596a,a)
   k.box(...at(a,34.994,14.366),.179,2.792,.336,upper,a)
   k.box(...at(a,36.663,16.249),5.984,.074,.291,0xffdaa6,a,1.32)
   if(i%2===0){
      k.rod(at(a,32.894,.021),at(a,30.144,8.103),.267,pearl)
      k.body(...at(a,31.737,3.981),1.092,7.955,1.142)
   }
   if(i%2===0)for(let j=0;j<19;j++){
      const [r0,h0]=profile[j],[r1,h1]=profile[j+1]
      k.rod(at(a,r0,h0+.083),at(a,r1,h1+.081),.062,i%4===0?0x80857c:0xb9b7ae)
   }
 }
 for(const j of [0,1,2]){
   const r=11.446+j*.384
   k.geos['skylightRim'+j]=new T.TorusGeometry(r,.097,6,64)
   k.stamp('skylightRim'+j,'metal',x,23.116,z,1,.961,1,j?frame:bright,[pi/2,0,0])
 }
 for(let i=-10;i<=10;i++){
   const X=i*3.41
   for(const [radius,bottom,H] of [[29.58,0,12.75],[34.246,11.58,5.225],[36.4,15.92,1.41]]){
     if(Math.abs(X)>radius)continue
     const depth=Math.sqrt(radius*radius-X*X)*.961
     k.body(x+X,bottom+H/2,z,3.41,H,depth*2)
   }
   for(let j=-4;j<=4;j++){
     const depth=j*7.892,r=Math.hypot(X,depth/.961)
     if(r>36.308)continue
     const h=r<11.66?25.861:height(r)
     k.body(x+X,8.36+h*.5,z+depth,3.417,h-16.718,7.926)
   }
 }
 g.weave(x,-372,76.15,92.774,0x988f82,.092)
 // Entrance portico and steps face the water, under the overhanging rim.
 entrance(k,x,-343.114,15.216,1.049)
 for(let i=0;i<7;i++){
   const H=1.132-.146*i
   k.box(x,H*.5,-341.774+i*1.264,22.64+i*.659,H,1.466,stone)
   k.box(x,H-.08,-341.052+i*1.264,22.42+i*.659,.073,.055,0xbfb5a1)
 }
 k.stamp('box','metal',x,6.919,-339.332,24.446,.442,13.425,upper)
 k.body(x,6.984,-339.232,24,.535,13.38,'bridge')
 for(const s of duo){
   k.block(x+s*10.816,3.541,-335.115,.312,6.618,.421,bright)
   k.box(x+s*10.816,7.376,-339.132,.197,.516,12.371,zinc)
   for(let i=0;i<10;i++)k.box(x+s*(.561+i*1.06),7.239,-339.132,.146,.271,12.38,frame)
   g.garden(x+s*17.951,-336.46,7.744,7.49,s>0)
 }
 k.box(x,8.34,-334.173,20.462,2.727,.823,0x315164)
 lettering(k,'体育馆',x,8.366,-333.724,13.412,2.847,{ink:'#fceccd',power:1.3})
 k.pool(x,-337,32,24,light,.631,1.178)
 // Four radial training halls spread out beside the arena. Each has a
 // folded roof and its own clerestory, with a covered link at the base.
 for(let i=0;i<4;i++){
   const a=.965+i*.48,t=.203,H=[12.682,14.227,16.526,18.836][i]
   const r=44,R=68.913
   const polygon=[[Math.sin(-t)*r,Math.cos(t)*r],[Math.sin(t)*r,Math.cos(t)*r],[Math.sin(t)*R,Math.cos(t)*R],[Math.sin(-t)*R,Math.cos(t)*R]]
   const key='fanHall'+i
   plate(k,key,polygon)
   k.stamp(key,'sheet',x,H*.5,z,1,H,1,i%2?0xd5d3c5:0xc8c6bb,a)
   k.stamp(key,'metal',x,H+.24,z,1.064,.698,1.017,upper,a)
   const pos=(u,v,w)=>[x+Math.sin(a)*w+Math.cos(a)*u,v,z+Math.cos(a)*w-Math.sin(a)*u]
   for(const s of duo){
     for(let n=0;n<2;n++){
       const u=a+t*s
       k.stamp('plane','atrium',x+56.17*Math.sin(u)+Math.cos(u)*s*.077,H-(n?9.392:2.49),
         z+56.17*Math.cos(u)-Math.sin(u)*s*.077,24.419,3.56,1,0x4d6470,u+s*pi/2)
     }
   }
   for(let j=0;j<3;j++){
     if(j===2&&H<15.2)continue
     k.stamp('plane','atrium',...pos(0,H-(2.624+j*5.45),67.617),26.922,3.55,1,0x425661,a)
   }
   for(let j=-4;j<=4;j++)k.box(...pos(j*3.344,H*.5,67.73),.32,H,.411,bright,a)
   for(let n=-1;n<2;n++)for(let j=0;j<3;j++){
      const r=47+j*8.369
      k.body(...pos(n*r*.131,H*.5,r),8.242,H+.791,8.661)
   }
   k.box(...pos(0,4.39,38.652),6.922,8.82,12.719,slate,a)
   k.body(...pos(0,4.421,38.683),8.71,8.941,9.241)
   k.box(...pos(0,8.844,38.635),7.843,.353,13.464,upper,a)
   const points=polygon.map(([u,w])=>pos(u*1.062,H+.64,w*1.015))
   const mid=pos(0,H+3.068,54.417)
   const tiers=[]
   for(let j=0;j<2;j++){
     const t=j*.99841
     tiers.push([...points,points[0]].map(P=>P.map((x,i)=>x+(mid[i]-x)*t)))
   }
   shell(k,'hipPanel'+i,tiers,'metal',0xbcc5c7,0,0,0)
   for(const P of points)k.rod(P,mid,.127,bright)
 }
 g.row(166,-342,216,-341,8,9.282,'green',2)
}

// Innovation centre. A pair of folded white wings encloses a sunken
// forecourt. The colonnade turns with successive facets of the glazing.
function maker(k,g){
 const columns=(a,b,h,offset=1)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),n=Math.ceil(L/2.216)
    const angle=-Math.atan2(dz,dx)
    const u=(t,y,e)=>[a[0]+t*dx+Math.sin(angle)*e,y,a[1]+t*dz+Math.cos(angle)*e]
    k.stamp('plane','atrium',...u(.5,h*.486,.128),L,h-.441,1,0x537484,angle)
    for(let j=0;j<=n;j++){
       const f=j/n
       k.box(...u(f,h*.557,.919),.289,h*.913,1.582,upper,[0,angle,-.062,'YXZ'])
       if(j%3===0)k.box(...u(f,h*.488,.211),.481,h*.984,.473,frame,angle)
    }
    for(let j=1;j<h/4;j++)k.box(...u(.5,4.071*j,.247),L,.198,.584,stone,angle)
    k.box(...u(.5,h-.261,.622),L,.127,1.478,0xffce94,angle,1.382)
    k.box(...u(.5,h+.072,.944),L+1.284,.57,2.021,bright,angle)
 }
 const wing=(key,outline,h,c)=>{
   plate(k,key,outline)
   slabBody(k,outline,(h+.75)*.5,h+.75)
   k.stamp(key,'sheet',0,h*.5,0,1,h,1,c)
   k.stamp(key,'metal',0,h+.319,0,1,.78,1,bright)
   for(let i=0;i<outline.length;i++)columns(outline[i],outline[(i+1)%outline.length],h)
   const cx=outline.reduce((u,p)=>u+p[0],0)/outline.length
   const cz=outline.reduce((u,p)=>u+p[1],0)/outline.length
   const ring=outline.map(([x,z])=>[cx+(x-cx)*.847,cz+(z-cz)*.808])
   plate(k,key+'roof',ring)
   k.stamp(key+'roof','sheet',0,h+.759,0,1,.189,1,0x8f8b82)
   k.ao(cx,cz,54,37)
 }
 // Clockwise in the XZ plane as seen from below. Outward normals use
 // the left tangent, allowing both sides of the path to be read on approach.
 wing('incubator',[[-64,-339],[-49,-333],[-28,-337],[-14,-351],[-30,-361],[-60,-358]],18.62,0xbfc4c2)
 wing('atelier',[[-4,-348],[11,-334],[24,-347],[-16,-375],[-32,-375],[-30,-360],[-17,-359]],15.342,0xcec9b7)
 k.box(-39.2,18.131,-333.933,20.191,2.736,1.921,0xa96645,.187)
 lettering(k,'大学生创新创业教育中心',-39.007,18.26,-332.918,19.96,2.21,{angle:.187,ink:'#ffedc7'})
 k.box(-45.535,20.344,-345.873,15.89,3.386,9.123,0x747e7e,.117)
 k.body(-45.535,20.344,-345.873,15.89,3.386,9.136)
 for(let i=0;i<9;i++)k.box(-52.676+i*1.761,22.073,-345.69,.344,.159,8.65,frame,.117)
 k.stamp('box','pave',-26.128,.021,-352.42,103,.174,55,0xa2988c)
 for(let j=0;j<4;j++){
   k.box(-10.541,.486-.112*j,-344.344+j*.84,14.488+1.726*j,.332,1.013,stone)
 }
 for(const s of duo){
    k.box(-10.84+s*4.683,6.444,-353.53,1.24,12.864,11.947,0xf1e9da)
 }
 k.box(-10.1,12.592,-352.617,22.466,3.411,14.91,bright)
 k.body(-10.1,12.748,-352.611,22.402,3.263,14.872,'bridge')
 k.stamp('plane','atrium',-10.17,12.618,-345.122,22.46,2.428,1,0x497887)
 g.row(-72.412,-327.456,-31.706,-327.456,5,8.118,'green',2)
 for(const s of [-1,1]){
   g.garden(-9.643+s*11.61,-334.332,7.148,7.636)
   seat(k,-9.643+s*11.661,-329.238,1)
   k.lamp(-10.16+s*6.48,-335.628,5.74)
 }
 g.weave(-11.32,-312.316,13.236,26.14,0xaa9a84,.073)
 g.weave(-105.068,-339.327,11.99,41.788,0xb0a389,.056)
 g.weave(108,-326,10.26,12.161,0xb0a389,.055)
 k.road(36.86,-459.77,12.947,255.54)
 k.lights(36.86,-459.33,14.198,248.2,26.87)
 g.row(25.217,-397.78,25.217,-575.982,16,11.388,'gold',4)
 g.row(44.543,-347.31,44.543,-417.012,7,9.833)
 g.row(-77.889,-368.78,-77.889,-400.631,4,9.117)
 g.row(-121.64,-365.619,-121.64,-566.911,18,10.63,'green',4)
 k.road(-128.293,-469,7.286,227.886,'path')
 k.road(-44,-577.72,166.84,9.412,'path')
 g.weave(-43.8,-470,117.65,194.307,0x8c7e70,.033)
 g.row(-113.891,-568.181,12.497,-568.181,14,10.331,'green',4)
 g.row(17.795,-523.571,17.795,-409.756,11,9.911)
 for(const s of duo){
   k.hedge(-43.285+s*52.34,-543.127,3.183,27.92)
   g.weave(-43.235+s*56.244,-551.281,16.535,39.446,0xa1998c,.046)
   k.lights(-43+s*52.54,-475,3.231,144.911,26.25,4.247)
 }
 k.box(-43.21,9.256,-555.926,24.87,8.231,1.014,0x142335)
 k.body(-43.21,9.256,-555.926,24.87,8.231,1.016)
 for(const s of duo){
    k.box(-43.21+s*8.147,2.651,-555.938,1.23,5.302,1.376,dark)
    k.box(-43.21+s*7.616,8.386,-555.344,6.978,4.229,.291,s>0?0x8f452a:0x166189)
    k.body(-43.21+s*8.147,2.651,-555.938,1.197,5.302,1.375)
 }
 lettering(k,'西南交通大学',-43.212,11.778,-555.335,15.421,2.014,{ink:'#f9e3a8'})
 lettering(k,'02   ·   01',-43.233,8.503,-555.145,21.901,3.868,{font:'system-ui, sans-serif',ink:'#e7f8eb',power:1.36})
}
export function sportsPark(k){
 const g=landscape(k,1962)
 stadium(k,-43,-470)
 grandstand(k)
 gym(k,g)
 maker(k,g)
}
