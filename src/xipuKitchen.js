import * as T from 'three'
import {rng} from './campusKit.js'

// Hand-painted game menus, not real campus prices or a live schedule.
const specials=[
 ['麻婆豆腐','鱼香肉丝','回锅肉','宫保鸡丁'],
 ['叶儿粑','豆腐脑','凉糕','咔饼'],
 ['番茄炒蛋','豌豆肉末','土豆牛肉','清炒时蔬'],
 ['红油抄手','海味抄手','鸡汤抄手','钟水饺'],
 ['豌杂面','担担面','肥肠粉','牛肉面'],
 ['干煸四季豆','木耳肉片','香菇油菜','南瓜粥']
]
const inks=['#963b2c','#295352','#734526','#864628','#204456','#913b2f']
const wall=['#f3cd70','#d9864d','#b5472e','#71944e','#6a3525','#fff3c9']
const palettes=[
 [0xf9d787,0xd86a3a,0xb3281a,0x5c8919],[0x638937,0xb9d569,0xe7d894,0xffffff],
 [0x964527,0x7d3724,0xe39738,0xcf6e2a],[0xe4bc5f,0xdb6a32,0xeebc3d,0xda4431]
]
function menu(k,index,x,z){
 const canvas=document.createElement('canvas')
 const w=canvas.width=1024,h=canvas.height=192
 const ctx=canvas.getContext('2d'),r=rng(1906+index),ink=inks[index]
 ctx.textAlign='center';ctx.textBaseline='middle'
 const oval=(x,y,a,b,c)=>{
    ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,Math.PI*2);ctx.fill()
 }
 ctx.fillStyle='#f6e6bc';ctx.fillRect(0,0,w,h)
 ctx.fillStyle=ink;ctx.fillRect(0,0,w,11)
 for(let i=0;i<4;i++){
   const X=128+i*256
   ctx.fillStyle='#d6b580';if(i)ctx.fillRect(i*256,24,3,144)
   oval(X,78,81,42,'#cda76c');oval(X,74,81,42,'#fffdf3')
   oval(X,72,68,33,'#f7d9ad')
   oval(X,71,59,28,wall[(i+index)%4])
   for(let j=0;j<27;j++){
      const a=r()*Math.PI*2,b=Math.sqrt(r())
      oval(X+Math.cos(a)*53*b,71+Math.sin(a)*23*b,5+r()*12,2+r()*7,wall[(j+index*3+i*5)%6])
   }
   for(let j=0;j<7;j++)oval(X-30+r()*60,65+r()*15,3+r()*4,1.6+r()*2,'#558a27')
   ctx.fillStyle=ink;ctx.font='bold 37px system-ui, sans-serif'
   ctx.fillText(specials[index][i],X,151,228)
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const m=new T.MeshBasicMaterial({map,color:new T.Color().setScalar(.83)})
 const card=new T.Mesh(new T.PlaneGeometry(3.71,.68),m)
 card.position.set(x,3.702,z);card.rotation.y=Math.PI;card.userData.noBake=true
 k.group.add(card)
}
function vapour(k,positions){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   uniforms:{time:k.rig.u.time},
   vertexShader:`
    uniform float time;
    varying float age,seed;
    void main(){
      seed=position.y*683.+position.x*2.12;
      age=fract(seed+time*(.421+.077*cos(seed)));
      vec3 p=position;
      p.y+=.64*age;
      p.x+=.067*sin(age*5.+seed+time)+.083*age;
      p.z+=sin(seed+time*.31)*.11*age;
      vec4 v=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*v;
      gl_PointSize=clamp((83.+190.*age)/max(1.,-v.z),1.,106.);
    }`,fragmentShader:`
    varying float age,seed;
    void main(){
      vec2 v=gl_PointCoord-.5;
      v.x+=.116*sin(age*6.+v.y*8.+seed);
      float w=1.-smoothstep(.031,.5,length(v*vec2(1.85,1.)));
      float a=w*.111*smoothstep(.0,.14,age)*(1.-smoothstep(.38,1.,age));
      gl_FragColor=vec4(.98,.87,.72,a);
    }`
 })
 const mist=new T.Points(geo,mat)
 mist.userData.noBake=true;k.group.add(mist)
 k.dynamic.push((t,cam)=>{mist.visible=Math.abs(cam.position.x-177)<39&&Math.abs(cam.position.z+12)<41&&cam.position.y<8})
}

export function kitchen(k,tools){
 const {box,lamp,post,body,stamp,sign}=tools
 const r=rng(1906),steam=[]
 const names=['川味小炒','峨眉小吃','家常小碗','鲜汤抄手','特色粉面','自选餐台']
 for(const s of [-1,1])for(let n=0;n<3;n++){
   const x=(5.62+n*4.08)*s,z=-34.9,id=n+(s<0?0:3)
   const hue=[0x926138,0x36686b,0xa44332][(n+(s===1?0:1))%3]
   // Recessed serving niche, white tiles and a lit opening.
   box(x,3.98,z-.641,4.05,5.62,.331,0x432d26,'wood')
   box(x,3.42,z-.427,3.98,3.27,.112,0xdfd9bb,'sheet')
   for(let i=0;i<5;i++)box(x,2.164+i*.457,z-.357,3.948,.021,.021,0xa08e78)
   for(const a of [-1,1])box(x+a*1.948,3.27,z+1.29,.11,4.18,3.696,0x613826,'metal')
   box(x,2.216,z-.164,3.98,.168,.62,0x96918b,'metal')
   box(x,1.592,z+2.46,3.98,.891,1.307,hue,'wood')
   box(x,1.194,z+.717,3.804,.111,1.931,0x626058,'metal')
   box(x,1.213,z+2.54,3.972,.19,1.316,0x433531)
   for(let i=0;i<21;i++)box(x+(i-10)*.184,1.616,z+3.125,.044,.728,.052,0x5a3928,'wood')
   box(x,2.063,z+2.42,4.026,.108,1.71,0xdad0bc)
   box(x,1.908,z+3.304,4.026,.092,.289,0xced1c9,'metal')
   box(x,4.82,z+2.5,4.02,1.49,1.58,hue,'wood')
   lamp(x,4.095,z+3.23,3.91,.063,.103)
   lamp(x,3.883,z+1.471,3.66,.086,.219,0xffdf94,1.06)
   sign(names[id],x,4.84,z+3.318,3.495,.827,{power:1.413,font:'system-ui',ink:'#fff4d2'})
   box(x,3.699,z+2.97,3.854,.787,.122,0x49392b,'metal')
   menu(k,id,177-x,-44-z-3.043)
   stamp('plane','clearWall',x,2.887,z+3.041,3.753,.949,1,0xc3e4f5)
   for(const j of [-1,1])post(x+j*1.852,2.811,z+3.047,.027,1.414,0xbebeb7)
   box(x,2.403,z+3.044,3.77,.03,.058,0x938876,'metal')
   // Steel wells with distinct food, serving spatulas and a thin plume.
   for(let i=0;i<4;i++){
     const xx=x+i*.826-1.21
     box(xx,2.172,z+2.42,.706,.071,.682,0xb5bdba,'metal')
     box(xx,2.207,z+2.42,.632,.036,.592,0x664331,'metal')
     const mix=palettes[(i+id)%4]
     box(xx,2.226,z+2.42,.599,.032,.562,mix[0])
     for(let j=0;j<13;j++){
        stamp('leaf','solid',xx+(r()-.5)*.497,2.234+r()*.084,z+2.42+(r()-.5)*.422,.106+r()*.091,.087+r()*.049,.121+r()*.066,mix[j%4],r()*3,1.31)
     }
     box(xx-.142,2.307,z+2.181,.042,.041,.346,0x9f9b91,'metal',-.321)
     if(i%2===0)for(let j=0;j<10;j++)steam.push(177-xx+(r()-.5)*.36,2.262+r()*.054,-44-z-2.341)
   }
   const X=x+s*1.647
   box(X,2.326,z+3.251,.11,.4,.133,0x324448,'metal')
   box(X,2.486,z+3.27,.317,.422,.122,0x263235,'metal')
   lamp(X,2.564,z+3.336,.216,.133,.016,0x8bd9ce,1.227)
   lamp(X,2.415,z+3.336,.109,.033,.016,0xffbe75,1.19)
   body(x,3.96,z+1.323,4,5.61,4.243)
 }
 vapour(k,steam)
}
