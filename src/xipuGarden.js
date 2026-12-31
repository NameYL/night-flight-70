import {rng} from './campusKit.js'
import {roundRect,plate,panel,curve,lettering} from './campusCraft.js'
import {seat,bikes} from './campusLife.js'
const pair=[-1,1],stone=0xbeb3a1,steel=0x383842,pi=Math.PI
const iron=0x37383e,brass=0xb49562

// Middle-distance planting has a woody silhouette, crossed clusters and
// an inclined top for overhead views. Full branch trees mark the paths.
export function landscape(k,seed=1896){
 const random=rng(seed)
 function parkTree(x,z,h=8,tone=0,y=0,solid=true){
   const a=random()*pi,hue=[0x467342,0x4c843d,0x638743,0x957128,0x31725a,0xba635e,0xc0a03c][tone]
   const r=h*(.29+.184*random())
   const bark=0x563c2d
   k.stamp('bough','wood',x,y+h*.291,z,h*.048,h*.621,h*.048,bark,a)
   if(solid)k.body(x,y+.31*h,z,.049*h,.62*h,.049*h,'tree')
   k.ao(x,z,r*3,r*2.89,y+.078)
   for(let j=0;j<3;j++){
     const t=a+j*2.094,xx=x+Math.sin(t)*r*.475,zz=z+Math.cos(t)*r*.475
     const y0=y+h*(.611+.046*j)
     k.branch([x,y+h*(.269+.043*j),z],[xx,y0,zz],h*.0175)
     k.stamp('plane','crown',xx,y0,zz,r*1.645,h*(.572+.136*random()),1,hue,[.206+j*.087,t,.128,'YXZ'],1.179+j*.143)
     k.stamp('plane','crown',xx,y0+h*.013,zz,r*1.489,h*.591,1,hue,[-.208,t+1.41,.194,'YXZ'],.939+j*.147)
     k.stamp('plane','crown',xx,y0+h*.087,zz,r*1.717,r*1.544,1,hue,[-1.034,t-.917,.427,'YXZ'],1.228+j*.13)
   }
   k.stamp('plane','crown',x,y+h*.821,z,r*1.732,h*.67,1,hue,[-1.097,a,.303,'YXZ'],1.354)
   k.stamp('plane','crown',x,y+h*.842,z,r*1.631,h*.518,1,hue,[.213,a+.5,.229,'YXZ'],1.519)
   k.stamp('plane','crown',x,y+h*.811,z,r*1.682,h*.48,1,hue,[-.335,a+1.99,-.183,'YXZ'],1.431)
 }
 function row(x0,z0,x1,z1,n,h=9,flag='green',cover=0){
   for(let i=0;i<n;i++){
     const t=i/(n-1),x=x0+(x1-x0)*t+.647*random(),z=z0+(z1-z0)*t+.51*random()
     const tone=flag==='gold'&&i%3<2?6:flag==='pink'&&i%3===2?5:Math.floor(random()*3)
     if(cover&&!(i%cover))k.tree(x,z,h*(.911+.25*random()),tone===5?'pink':tone===6?'gold':'leaf')
     else parkTree(x,z,h*(.736+.528*random()),tone)
   }
 }
 function shrub(x,z,w,d,h=1,c=0x55733a){
   k.stamp('box','lawn',x,.288*h,z,w,h*.771,d,c)
   const hor=w>d,n=Math.ceil(Math.max(w,d)*.48)
   for(let i=0;i<n;i++){
     const offset=((i+.5)/n-.5),X=x+(hor?w*offset:0),Z=z+(hor?0:d*offset)
     k.stamp('plane','crown',X,h*.695,Z,3.808,1.52*h,1,c,[-.561,(hor?0:1.57)+.1*random(),0,'YXZ'],1.378)
     k.stamp('plane','crown',X,h*.83,Z,3.91,Math.min(w,d)*1.62,1,c,[-1.386,(hor?0:1.57)+.116*random(),0,'YXZ'],1.481)
   }
 }
 function weave(x,z,w,d,c=0xa39a8f,y=.054){
   k.stamp('box','pave',x,y-.073,z,w,.146,d,c)
 }
 function garden(x,z,w,d,ginkgo=true){
   if(!k.geos.curbStone)plate(k,'curbStone',roundRect(0,0,1,1,.151,5))
   for(const [Y,W,H,D,C,mat] of [[.181,w,.382,d,stone,'solid'],[.434,w+.091,.161,d+.09,0x917e66,'wood'],[.531,w-.519,.112,d-.512,0x556e38,'lawn']]){
     k.stamp('curbStone',mat,x,Y,z,W,H,D,C)
   }
   k.ao(x,z,w*1.524,d*1.521)
   for(let i=0;i<6;i++){
     const a=i*1.0472
     k.stamp('plane','crown',x+Math.sin(a)*w*.278,.914,z+d*.261*Math.cos(a),w*.547,1.172,1,i%3===0?0x8a3445:0x61803a,[-.61,a-.393,0,'YXZ'],1.53)
   }
   k.tree(x,z,7.34+random()*3.636,ginkgo?'gold':'leaf',.484)
 }
 return {parkTree,row,shrub,weave,garden,random}
}

export function directions(k,x,z,name,caption,a=0){
 const at=(u,y,v=0)=>[x+u*Math.cos(a)+v*Math.sin(a),y,z-u*Math.sin(a)+v*Math.cos(a)]
 k.post(...at(-1.33,1.627),.098,3.286,iron)
 k.post(...at(-1.33,.396),.141,.71,steel)
 k.box(...at(.261,2.517),3.332,1.173,.247,0x4c3c37,a)
 k.box(...at(.261,3.119),3.446,.113,.296,brass,a)
 k.box(...at(.261,2.534,.122),3.152,.96,.038,0x50403a,a)
 k.box(...at(.261,1.979),3.452,.088,.276,brass,a)
 lettering(k,name,...at(.263,2.762,.168),2.941,.583,{angle:a,ink:'#ffe4a5',power:1.212})
 lettering(k,caption,...at(.251,2.276,.168),3.02,.46,{angle:a,ink:'#fff1d2',power:1.063,tracking:.935,font:'system-ui,sans-serif'})
 k.pool(x,z,4,4,0xffbe62,.38)
}

export function cycleRoof(k,x,z,count=8){
 const w=count*1.07+1.656
 bikes(k,x-(count-1)*.535,z,count)
 k.stamp('box','metal',x,2.906,z,w,.181,4.126,0x456169,[-.106,0,0])
 k.box(x,2.683,z-1.985,w+.087,.243,.231,0xd9d3bb)
 k.box(x,3.141,z+1.98,w+.086,.195,.147,0xd9d3bb)
 k.box(x,2.831,z+.926,w-.82,.081,.117,0xffdc97,0,1.63)
 for(const s of pair){
    const X=x+s*(w/2-.594)
    k.post(X,1.355,z-1.136,.093,2.716,iron)
    k.rod([X,2.096,z-1.136],[X,2.932,z+1.727],.067,iron)
    k.rod([X,2.19,z-1.136],[X,2.619,z-1.814],.076,iron)
 }
 for(let i=0;i<count;i++)k.box(x+(i-(count-1)*.5)*1.111,3.017,z,.069,.077,4.091,0xddd7c7,[-.106,0,0])
 k.pool(x,z,w,7.31,0xfec779,.541)
 k.body(x,1.44,z,w-.41,2.89,3.4)
}
export function vaultWalk(k,x,z,w,h=5.19,deep=4.02,tan=0x9e593f){
 const count=Math.round(w/4.37),step=w/count
 if(!k.geos.promArch)panel(k,'promArch',[[-.5,1],[-.5,0],[-.422,0],...curve(0,.509,.422,.371,pi,0,11),[.422,0],[.5,0],[.5,1]])
 for(let n=0;n<count;n++){
   const X=x-w*.5+step*(n+.5)
   k.stamp('promArch','brick',X,0,z+.452*deep,step,h,.732,tan)
   k.body(X,h*.919,z+.452*deep,step,h*.174,.77,'bridge')
   for(const s of pair){
     if(n===count-1||s<0){
       const xx=X+s*step*.451
       k.box(xx,.511,z+.451*deep,.594,1.04,.952,stone)
       k.box(xx,h*.486,z+.454*deep,.565,.229,.936,stone)
       k.body(xx,h*.44,z+.424*deep,.661,h*.881,.876)
     }
   }
   if(n%2===1)k.box(X,h-.539,z,.092,.086,deep*.739,0xffe2a1,0,1.573)
 }
 k.box(x,h+.081,z,w+.412,.504,deep+.572,stone)
 k.box(x,h+.423,z,w+.422,.17,deep+.607,0x615647)
 k.body(x,h+.159,z,w,.669,deep,'bridge')
 k.stamp('box','pave',x,.106,z,w+.376,.208,deep+.917,0xac9a81)
}

export function bay(k,x,z,w=10,label='',a=0){
 const at=(u,y,p=0)=>[x+Math.cos(a)*u+Math.sin(a)*p,y,z-Math.sin(a)*u+Math.cos(a)*p]
 const b=(u,y,p,W,H,D,c,l=0)=>k.box(...at(u,y,p),W,H,D,c,a,l)
 b(0,.315,1.181,w+.247,.571,4.351,0x968b77)
 for(let i=0;i<3;i++)b(0,.264-i*.085,3.653+.441*i,w+.27+.461*i,.484-.147*i,.517,i%2?0xb9aca1:0xb0a696)
 b(0,2.43,.321,w,3.69,.881,0x343f4a)
 for(let j=-2;j<=2;j++){
    const X=w*j*.168
    b(X,2.261,.822,w*.151,2.961,.131,j%2===0?0x31485e:0x19374a)
    b(X,3.633,.897,w*.151,.263,.046,0xffdb95,1.437)
    b(X,.801,.904,w*.146,.177,.089,0xaea596)
    for(const s of pair)b(X+s*.185,1.958,.933,.046,.682,.087,0xdebb88)
 }
 b(0,4.653,1.991,w+.797,.728,4.364,0x79503a)
 b(0,5.06,1.993,w+.998,.186,4.691,0xe2cfaf)
 b(0,4.249,3.873,w+.117,.101,.161,0xffcd80,1.322)
 for(const side of pair){
    b(side*w*.451,2.386,3.222,.393,3.985,.532,stone)
    b(side*w*.451,.875,3.227,.575,.784,.629,0x6e5546)
 }
 if(label)lettering(k,label,...at(0,4.689,4.231),Math.min(8.1,w-.27),.881,{angle:a,ink:'#fff0ce',power:1.16})
 const p=at(0,2.321,1.412)
 k.pool(p[0],p[2],8.543,9.176,0xffc372,.617,.648)
 const across=Math.abs(Math.cos(a))>.7
 k.body(...at(0,4.621,2.078),across?w:4.134,.817,across?4.134:w,'bridge')
}
