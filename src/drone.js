import * as THREE from 'three';
import {skinById,hex} from './skins.js';
import {ribbons} from './ribbons.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = THREE.Vector3, PI = Math.PI, TAU = 2*PI;
const MX = .363, MZ = .288, R = .251;
const corners = [[1,-1],[-1,-1],[1,1],[-1,1]];
const both = [-1,1];
const gold=0xffc410, mango=0xff9700, coal=0x131822, dark=0x090c12, alloy=0x8698ad, steel=0xc8d2de, copper=0xef6b27;

// Local softboxes and a cool horizon. This small environment only lights the airframe.
function studio() {
  const w=256,h=128,data=new Uint8Array(w*h*4);
  for (let j=0;j<h;j++) for (let i=0;i<w;i++) {
    const u=i/w,v=j/h,offset=(j*w+i)*4;
    const rim = Math.exp(-Math.pow((v-.52)*13,2));
    const overhead = v>.68 && v<.93 && ((u>.50&&u<.76)||(u>.12&&u<.36));
    const edge = v>.25&&v<.69&& (Math.abs(u-.28)<.018 || Math.abs(u-.89)<.026);
    const fill = overhead||edge ? 250 : 22+v*65+rim*82;
    data[offset] = fill*(edge?.75:.88);
    data[offset+1]=fill*.95;
    data[offset+2]=Math.min(255,fill*1.22);
    data[offset+3]=255;
  }
  const map = new THREE.DataTexture(data,w,h);
  map.mapping=THREE.EquirectangularReflectionMapping;
  map.minFilter=map.magFilter=THREE.LinearFilter;
  map.colorSpace=THREE.SRGBColorSpace;
  map.needsUpdate=true;
  return map;
}

function painted(w,h,fn) {
  if(typeof document==='undefined') return null;
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  fn(canvas.getContext('2d'),w,h);
  const tex=new THREE.CanvasTexture(canvas);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}

function weave() {
  const map=painted(128,128,ctx=>{
    for(let i=0;i<8;i++) for(let j=0;j<8;j++) {
      ctx.save();ctx.translate(i*16+8,j*16+8);
      if(((i+j)%4)<2)ctx.rotate(PI/2);
      const grad=ctx.createLinearGradient(-8,0,8,0);
      grad.addColorStop(0,'#212630');grad.addColorStop(.46,'#485163');grad.addColorStop(1,'#141921');
      ctx.fillStyle=grad;ctx.fillRect(-8,-8,16,16);
      ctx.fillStyle='#090c1455';
      for(let m=-7;m<8;m+=3)ctx.fillRect(m,-8,1,16);
      ctx.restore();
    }
  });
  if(map){map.wrapS=map.wrapT=THREE.RepeatWrapping;map.rotation=.69;map.repeat.set(3,8)}
  return map;
}

function decals(skin) {
  // One atlas, eight panels. The tilted stencil is drawn as outlines to stay
  // consistent between the menu close-up and the small chase camera view.
  return painted(1024,2048,c=>{
    const black='#0a0f18',sun=skin?.index?hex(skin.primary):'#ffc30e',paper='#f3f5fb';
    function panel(n,color=black){
      c.setTransform(1,0,0,1,0,n*256);
      c.fillStyle=color;c.fillRect(0,0,1024,256)
    }
    function number(x,y,width,height,color){
      c.save();c.translate(x,y);c.scale(width/400,height/200);
      c.transform(1,0,-.18,1,36,0);
      c.fillStyle=color;
      c.beginPath();c.moveTo(0,0);c.lineTo(170,0);c.lineTo(170,49);c.lineTo(78,200);
      c.lineTo(6,200);c.lineTo(105,51);c.lineTo(0,51);c.fill();
      c.beginPath();c.moveTo(219,0);c.lineTo(333,0);c.lineTo(364,31);
      c.lineTo(364,169);c.lineTo(333,200);c.lineTo(219,200);c.lineTo(188,169);c.lineTo(188,31);
      c.rect(250,50,52,100);c.fill('evenodd');c.restore()
    }
    function stripes(x,y,n,width,height,color){
      c.save();c.translate(x,y);c.transform(1,0,-.22,1,0,0);c.fillStyle=color;
      for(let i=0;i<n;i++)c.fillRect(i*width,0,width*.54,height);
      c.restore()
    }
    function barcode(x,y,w,h){
      c.fillStyle=paper;
      for(let i=0;i<w;i+=9)c.fillRect(x+i,y,2+4*Math.sin(i)**2,h)
    }
    c.textBaseline='middle';
    panel(0);number(30,34,350,188,paper);stripes(432,34,2,47,188,sun);
    c.fillStyle=sun;c.font='italic 1000 63px Arial,sans-serif';c.fillText('NIGHT FLIGHT',522,84);
    c.fillStyle=paper;c.font='bold 39px monospace';c.fillText('6S  /  RACING   FPV',522,173);
    panel(1);number(36,28,374,200,sun);
    c.fillStyle=paper;c.font='italic 900 91px Arial,sans-serif';c.fillText(skin?.index?skin.en:'CHENGDU',458,79,540);
    c.font='bold 39px monospace';c.fillText('22.2V   1500mAh   130C',452,185);
    c.fillStyle=sun;c.fillRect(454,129,502,9);
    panel(2);
    c.fillStyle=paper;c.font='bold 48px monospace';c.fillText('CHENGDU   /   30°40′ N',32,58);
    c.fillStyle=sun;c.font='italic 900 104px Arial,sans-serif';c.fillText('NIGHT FLIGHT',24,170);
    barcode(796,39,195,171);
    panel(3);number(238,22,548,212,paper);
    stripes(65,32,2,81,192,sun);stripes(837,32,2,81,192,sun);
    panel(4,sun);stripes(79,14,3,97,228,black);
    c.fillStyle=black;c.font='italic 1000 176px Arial,sans-serif';c.fillText('NF',362,143);
    number(624,61,350,135,black);
    panel(5);c.fillStyle=paper;c.font='bold 64px monospace';c.fillText('N F   /   0 7 0',32,68);
    barcode(37,120,686,102);stripes(808,39,3,72,186,sun);
    panel(6);stripes(65,30,13,72,196,sun);
    panel(7);number(222,24,580,208,sun);
    c.fillStyle=paper;c.fillRect(40,88,120,68);c.fillRect(864,88,120,68)
  });
}

function glass() {
  return painted(512,512,c=>{
    const fill=c.createRadialGradient(239,239,4,256,256,250);
    for(const [u,s] of [[0,'#01030b'],[.4,'#010414'],[.44,'#082139'],[.65,'#042745'],[.77,'#234276'],[.79,'#060715'],[.91,'#25345d'],[1,'#060609']])fill.addColorStop(u,s);
    c.fillStyle=fill;c.fillRect(0,0,512,512);
    for(const [r,a,b,w,s] of [[216,.34,2.14,12,'#9447bc'],[216,.44,1.22,5,'#ff80d6'],[190,3.25,5.5,9,'#5bdbf7'],[176,3.95,5.87,22,'#1572af'],[115,.94,2.17,8,'#298979'],[133,3.5,4.2,25,'#0a436b']]){
      c.strokeStyle=s;c.lineWidth=w;c.beginPath();c.arc(256,256,r,a,b);c.stroke();
    }
    c.translate(256,256);c.rotate(-.45);c.fillStyle='#c9fcffdb';c.fillRect(-77,-139,77,34);
    c.fillStyle='#a2e3ff77';c.fillRect(6,-139,43,34);c.fillRect(-79,-98,125,13);
    c.fillStyle='#55cff9bb';c.beginPath();c.arc(86,53,14,0,TAU);c.fill();
  });
}

function propGeometry(skin) {
  // Vary pitch, camber and chord along the span. The tip is swept back and clipped.
  const positions=[],colors=[],indices=[],col=new THREE.Color();
  const nx=28, nz=5;
  for(let b=0;b<3;b++){
    const a=TAU*b/3,ca=Math.cos(a),sa=Math.sin(a);
    const base=positions.length/3;
    for(let i=0;i<=nx;i++){
      const u=i/nx,r=.019+(R-.019)*u;
      const chord=.017+.039*Math.pow(Math.sin(u*PI*.95),.54);
      const pitch=.66-u*.52;
      const sweep=.038*u*u-.012*Math.sin(u*PI);
      col.set(i===nx?dark:i>=nx-3?(skin?.primary??gold):i===nx-5?(skin?.trim??steel):(skin?.secondary??0x283442));
      for(let j=0;j<=nz;j++){
        const v=j/nz-.5,z=sweep+v*chord*Math.cos(pitch);
        const y=v*chord*Math.sin(pitch)+(.25-v*v)*.009;
        positions.push(r*ca+z*sa,y,-r*sa+z*ca);colors.push(col.r,col.g,col.b);
        if(i<nx&&j<nz){
          const k=base+i*(nz+1)+j;
          indices.push(k,k+1,k+nz+1,k+1,k+nz+2,k+nz+1);
        }
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);
  g.computeVertexNormals();return g;
}

function motionDisc(skin) {
  const map=painted(256,256,c=>{
    c.translate(128,128);
    for(let i=0;i<720;i++){
      const a=i*TAU/720;
      const u=(i%240)/240;
      const opacity=(.24+.74*Math.pow(1-u,1.8));
      c.globalAlpha=opacity;
      for(const [r,width,s] of [[71,105,'#859ebb77'],[115,12,skin?.index?hex(skin.glow)+'bc':'#fbb929bc'],[107,1.3,'#f2faff99'],[126,2,'#d8e8f588']]){
        c.strokeStyle=s;c.lineWidth=width;c.beginPath();c.arc(0,0,r,a,a+.010);c.stroke()
      }
    }
  });
  return new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide,transparent:true,depthWrite:false,opacity:0,forceSinglePass:true});
}

function parts(group) {
  // Batch the hardware by material once. Only the four moving rotors stay independent.
  const batches = new Map(), runs=[];
  // Save offsets of colored panels in the merged geometry, never rebuild the chassis on selection.
  const accents = new Map([[gold,'primary'],[mango,'trim'],[0xb98a25,'trim'],[0x303947,'secondary'],
    [0x677184,'secondary'],[0x607082,'secondary'],[0x465566,'trim'],[0x252f39,'secondary']]);
  function part(mat,color,g,x,y,z,rx=0,ry=0,rz=0) {
    if(g.index) g=g.toNonIndexed();
    g.clearGroups();
    if(rx||ry||rz)g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')));
    g.translate(x,y,z);
    const data=new Float32Array(g.attributes.position.count*3);
    const c=typeof color==='number'?new THREE.Color(color):color;
    for(let i=0;i<data.length;i+=3){data[i]=c.r;data[i+1]=c.g;data[i+2]=c.b}
    g.setAttribute('color',new THREE.BufferAttribute(data,3));
    if(!batches.has(mat))batches.set(mat,[]);
    const batch=batches.get(mat);
    const role=accents.get(color)||color?.isColor&&color.r>3&&'glow'
    if(role)runs.push({batch,offset:batch.size||0,count:data.length,role,initial:c})
    batch.size=(batch.size||0)+data.length
    batch.push(g);
  }
  function block(m,c,x,y,z,w,h,d,r=0,ry=0,rx=0,rz=0){
    part(m,c,r?new RoundedBoxGeometry(w,h,d,1,r):new THREE.BoxGeometry(w,h,d),x,y,z,rx,ry,rz)
  }
  function hub(m,c,x,y,z,r,h,sides=24,rx=0,rz=0,rb=r){
    part(m,c,new THREE.CylinderGeometry(r,rb,h,sides),x,y,z,rx,0,rz)
  }
  function cable(m,c,r,points,n=18){
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new V(...p)));
    part(m,c,new THREE.TubeGeometry(curve,n,r,7,false),0,0,0);
  }
  function finish(){
    for(const [m,geos] of batches){
      m.vertexColors=true;
      const geo=mergeGeometries(geos,false);
      for(const run of runs)if(run.batch===geos){
        run.attr=geo.attributes.color
        delete run.batch
      }
      group.add(new THREE.Mesh(geo,m));
    }
  }
  function paintSkin(s){
    const c=new THREE.Color()
    for(const {attr,offset,count,role,initial} of runs){
      if(!s.index)c.copy(initial)
      else c.setHex(s[role]).multiplyScalar(role==='glow'?3.5:1)
      for(let i=offset;i<offset+count;i+=3)c.toArray(attr.array,i)
      attr.needsUpdate=true
    }
  }
  return {part,block,hub,cable,finish,paintSkin};
}

function ghostDrone(){
  const root=new THREE.Group(),mat=new THREE.MeshBasicMaterial({transparent:true,opacity:.55,depthWrite:false});
  const {block,hub,part,finish}=parts(root);
  const ice=new THREE.Color(2.38,2.38,2.38);
  block(mat,ice,0,.04,0,.23,.14,.58,.04);
  block(mat,0xeeeeee,0,.15,0,.16,.09,.38,.02);
  for(const [sx,sz] of corners){
    const x=sx*MX,z=sz*MZ;
    block(mat,ice,x*.5,0,z*.5,.065,.04,.47,0,Math.atan2(x,z));
    hub(mat,ice,x,.055,z,.071,.145,8);
    part(mat,ice,new THREE.TorusGeometry(R,.009,4,32),x,.135,z,PI/2);
  }
  finish();root.name='Ghost 70';
  return {root,tint(hex){mat.color.setHex(hex)},update(t,fade=1){mat.opacity=(.4+.06*Math.sin(t*5))*fade}};
}

export function createDrone(ghost=false,studioLight=true){
  if(ghost)return ghostDrone();
  const root=new THREE.Group();root.name='NF70 • Jinjiang';
  const envMap=studioLight?studio():null;
  const material=(metalness,roughness,extras={})=>new THREE.MeshStandardMaterial({envMap,envMapIntensity:1.25,metalness,roughness,...extras});
  const metal=material(.78,.31),paint=material(.22,.44),poly=material(.15,.62),carbon=material(.39,.56,{map:weave(),envMapIntensity:.86});
  // Matte vinyl must remain legible when the studio rim lights hit it broadside.
  const labels=new THREE.MeshLambertMaterial({color:0xe7e9ec,map:decals()});
  const bright=new THREE.MeshBasicMaterial();
  const tail=new THREE.MeshBasicMaterial();
  const optic=new THREE.MeshBasicMaterial({map:glass()});
  const snow=new THREE.Color(2.8,3.6,4),hot=new THREE.Color(4,.043,.018),amber=new THREE.Color(3.7,.9,.03);
  const {block,hub,cable,part,finish,paintSkin}=parts(root);
  function label(idx,x,y,z,w,h,ry=0,rx=0,rz=0){
    const g=new THREE.PlaneGeometry(w,h);
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setY(i,(7-idx+.012+uv.getY(i)*.976)*.125);
    part(labels,0xffffff,g,x,y,z,rx,ry,rz)
  }
  function bolt(x,y,z,r=.008,axis=0){
    hub(metal,steel,x,y,z,r,.004,10,0,-axis*PI*.5);
    hub(poly,dark,x+axis*.0023,y+(axis?0:.0023),z,r*.57,.001,6,0,-axis*PI*.5);
  }

  // Two carbon decks, a stack of avionics and anodized standoffs.
  block(carbon,0xffffff,0,-.028,0,.215,.032,.614,.012);
  block(metal,0x454e5b,0,-.006,0,.211,.018,.601,.007);
  block(carbon,0xffffff,0,.109,.028,.221,.018,.536,.007);
  for(let j=0;j<3;j++){
    block(poly,0x183637,0,.016+.026*j,.015,.188,.008,.273,.002);
    for(const sx of both)for(let k=0;k<7;k++)block(metal,k%2?coal:alloy,sx*.092,.026+.026*j,.117-.035*k,.012,.013,.019)
  }
  for(const sx of both)for(const z of [-.171,-.07,.09,.228]){
    const x=sx*.092;
    hub(metal,mango,x,.051,z,.012,.113,10);
    for(const y of [.003,.094])hub(metal,steel,x,y,z,.016,.01,12);
    bolt(x,.119,z);
  }
  for(const sx of both){
    block(poly,coal,sx*.106,.055,.017,.013,.078,.325,.006);
    block(carbon,0x9197a0,sx*.115,.051,.011,.006,.069,.29,.003);
    for(let k=0;k<6;k++)block(metal,0x465566,sx*.119,.053,-.092+.02*k,.004,.044,.006,0,0,.38);
    label(5,sx*.119,.052,.088,.129,.046,sx*PI*.5);
    block(paint,gold,sx*.114,.093,.012,.008,.008,.32,.002);
    for(const sz of both){
      cable(poly,sz===1?0xb3261b:0x202535,.006,[[sx*.093,.076,sz*.135],[sx*.129,.071,sz*.141],[sx*.145,.047,sz*.164],[sx*.162,.024,sz*.183]],8)
      hub(metal,copper,sx*.123,.074,sz*.14,.007,.012,8,0,PI*.5)
    }
    for(const z of [-.124,.166])bolt(sx*.117,.051,z,.007,sx)
  }
  // Carbon arms and protected motor leads.
  for(const [sx,sz] of corners){
    const x=sx*MX,z=sz*MZ;
    const yaw=Math.atan2(x,sz*.186),sin=Math.sin(yaw),cos=Math.cos(yaw);
    function arm(m,c,along,offset,y,w,h,d,r=0){
      block(m,c,along*sin+offset*cos,y,sz*.102+along*cos-offset*sin,w,h,d,r,yaw)
    }
    arm(carbon,0xffffff,.196,0,-.008,.102,.041,.416,.01);
    arm(metal,0x677184,.217,0,-.015,.104,.004,.356);
    arm(carbon,0xffffff,.23,0,.013,.082,.013,.315,.005);
    for(const offset of [-.014,0,.014]){
      const p=(l,h)=>[l*sin+offset*cos,h,sz*.102+l*cos-offset*sin];
      cable(poly,offset===0?0x991c29:dark,.005,[p(.066,.041),p(.109,.029),p(.24,.025),p(.333,.026),p(.39,.044)],9)
    }
    for(const t of [.145,.30])arm(poly,coal,t,0,.014,.107,.046,.024,.006);
    arm(paint,gold,.225,0,.033,.081,.016,.121,.006);
    label(4,.225*sin,.042,sz*.102+.225*cos,.103,.046,yaw+PI*.5,-PI*.5);
    for(const offset of both){
      arm(poly,coal,.226,offset*.049,.008,.009,.03,.127,.003);
      label(6,.226*sin+offset*.054*cos,.009,sz*.102+.226*cos-offset*.054*sin,.098,.016,yaw+offset*PI*.5);
      for(const along of [.145,.30])bolt(along*sin+offset*.034*cos,.038,sz*.102+along*cos-offset*.034*sin,.006)
    }
    for(const offset of [-.03,.03])bolt(.335*sin+offset*cos,.021,sz*.102+.335*cos-offset*sin,.007);
    // Motor bell, copper stator, machined lips and castellated rotor cap.
    hub(carbon,0xffffff,x,-.007,z,.082,.043,24);
    hub(poly,coal,x,-.045,z,.059,.041,16,0,0,.041);
    hub(poly,dark,x,-.066,z,.041,.012,16);
    hub(metal,alloy,x,.021,z,.064,.012,24);
    hub(metal,coal,x,.037,z,.059,.019);
    hub(metal,copper,x,.051,z,.055,.022);
    for(let k=0;k<12;k++){
      const a=TAU*k/12,sa=Math.sin(a),ca=Math.cos(a);
      block(metal,coal,x+sa*.055,.051,z+ca*.055,.008,.025,.008,0,a);
      block(metal,coal,x+sa*.035,.115,z+ca*.035,.012,.006,.038,0,a+.34)
    }
    hub(metal,0x303947,x,.083,z,.063,.048,32);
    for(let k=0;k<12;k++){
      const a=TAU*k/12;
      block(metal,dark,x+.063*Math.sin(a),.079,z+.063*Math.cos(a),.014,.016,.003,0,a,.0,.22)
    }
    hub(metal,steel,x,.065,z,.064,.006,32);
    hub(paint,gold,x,.095,z,.064,.011,32);
    hub(metal,alloy,x,.109,z,.052,.013,32,0,0,.063);
    hub(metal,dark,x,.124,z,.024,.019);
    hub(metal,coal,x,.142,z,.031,.021);
    hub(metal,steel,x,.159,z,.021,.014,6);
    hub(metal,dark,x,.167,z,.011,.01,12);
    hub(bright,sz<0?snow:hot,x,-.029,z,.068,.008,24);
  }

  // Battery tray, two fabric straps and the removable pack.
  block(poly,dark,0,.131,.018,.205,.026,.425,.011);
  block(paint,gold,0,.197,.021,.191,.127,.39,.024);
  for(const sz of both){
    block(poly,coal,0,.195,.021+sz*.192,.192,.128,.057,.016);
    block(metal,0x607082,0,.193,.021+sz*.216,.154,.081,.016,.007);
    for(let k=-2;k<=2;k++)block(poly,dark,.026*k,.195,.021+sz*.224,.012,.05,.003);
    for(const sx of both)bolt(sx*.077,.261,.021+sz*.188,.006)
  }
  for(const z of [-.112,.151]){
    block(poly,dark,0,.191,z,.207,.153,.04,.011);
    for(const d of both)block(poly,0xb98a25,0,.268,z+d*.016,.18,.001,.002);
    label(5,0,.269,z,.135,.026,PI,-PI*.5);
    block(metal,steel,.101,.194,z,.014,.065,.051,.006);
    block(poly,dark,.109,.194,z,.004,.038,.042);
    block(poly,0x252f39,.11,.194,z,.004,.011,.047);
    for(const side of both)bolt(.112,.194,z+side*.015,.005,1)
  }
  label(0,0,.2612,.02,.204,.094,PI*.5,-PI*.5);
  for(const sx of both){
    label(1,sx*.0963,.198,.02,.209,.075,sx*PI*.5);
    for(const d of both)block(poly,coal,sx*.096,.153,.021+d*.076,.003,.004,.047);
    for(const d of both)block(poly,0x1f2934,sx*.062,.261,.02+d*.066,.008,.002,.069);
  }
  // XT60 leads, balance port and receiver.
  for(const sx of both)cable(poly,sx>0?0xeb2535:dark,.011,[[sx*.026,.199,.234],[sx*.04,.199,.29],[sx*.028,.155,.319],[sx*.02,.115,.286]],14);
  block(paint,mango,0,.119,.28,.074,.043,.057,.009);
  block(poly,coal,0,.105,.273,.083,.016,.054,.005);
  for(let j=-2;j<=2;j++)block(metal,alloy,j*.014,.147,.244,.008,.011,.015);

  // Gimballed FPV camera, concentric lens, knurled focus ring and coated glass.
  block(poly,coal,0,.068,-.268,.185,.177,.162,.033);
  block(paint,gold,0,.125,-.273,.222,.084,.177,.025);
  block(poly,dark,0,.072,-.346,.181,.154,.031,.011);
  for(const sx of both){
    block(paint,gold,sx*.104,.054,-.265,.041,.15,.182,.018);
    block(poly,coal,sx*.126,.045,-.268,.009,.089,.139,.004);
    hub(metal,alloy,sx*.134,.05,-.274,.035,.014,20,0,PI/2);
    hub(poly,dark,sx*.141,.05,-.274,.024,.008,12,0,PI/2);
    bolt(sx*.146,.05,-.274,.012,sx);
    for(const z of [-.318,-.22])bolt(sx*.129,.104,z,.008,sx);
    block(poly,dark,sx*.107,.035,-.356,.022,.065,.009,.004);
    block(bright,snow,sx*.107,.035,-.361,.011,.047,.006,.002);
    block(poly,coal,sx*.081,.167,-.254,.016,.004,.104,.002);
    bolt(sx*.082,.168,-.324);
  }
  for(const [r,z,d,m,c] of [[.081,-.361,.018,metal,alloy],[.078,-.375,.021,poly,coal],[.079,-.389,.009,metal,mango],[.077,-.399,.015,metal,coal],[.069,-.407,.006,metal,steel],[.066,-.411,.007,poly,dark]]){
    hub(m,c,0,.067,z,r,d,48,PI*.5)
  }
  for(let k=0;k<48;k++){
    const a=k*TAU/48;
    block(metal,0x627487,.078*Math.sin(a),.067+.078*Math.cos(a),-.374,.004,.004,.014,0,0,0,-a)
  }
  part(optic,0xffffff,new THREE.CircleGeometry(.061,64),0,.067,-.415,0,PI);
  block(poly,coal,0,.171,-.274,.144,.012,.114,.005,0,-.16);
  label(3,0,.178,-.274,.133,.093,PI,-PI*.5+.16);
  block(poly,dark,0,-.025,-.302,.206,.032,.137,.01);
  // Tail fairing, ID panel, segmented stop light and two flexible antennas.
  block(paint,gold,0,.042,.242,.225,.122,.127,.025);
  block(poly,coal,0,.044,.302,.208,.106,.047,.014);
  label(7,0,.06,.326,.163,.042);
  block(tail,hot,0,.018,.327,.178,.012,.009,.003);
  for(const sx of both){
    label(2,sx*.113,.058,.238,.084,.032,sx*PI*.5);
    for(let k=0;k<4;k++)block(tail,k===3?amber:hot,sx*(.036+.017*k),.093,.321,.012,.007,.016);
    const base=new V(sx*.061,.085,.273),end=new V(sx*.127,.246,.461);
    const mid=base.clone().lerp(end,.54);
    cable(poly,coal,.007,[base.toArray(),mid.toArray(),end.toArray()],5);
    for(const [a,b,r,m,c] of [[.0,.22,.016,metal,alloy],[.21,.31,.012,poly,coal],[.72,1,.013,poly,dark],[.87,.93,.014,paint,gold]]){
      cable(m,c,r,[base.clone().lerp(end,a).toArray(),base.clone().lerp(end,b).toArray()],3)
    }
    hub(bright,hot,end.x,end.y,end.z,.009,.016,8)
  }
  finish();

  const blade=propGeometry(),disc=new THREE.CircleGeometry(R,64).rotateX(-PI/2);
  const propMat=material(.32,.42,{side:THREE.DoubleSide,vertexColors:true,transparent:true,forceSinglePass:true});
  const blur=motionDisc();
  const wheels=corners.map(([sx,sz],index)=>{
    const rotor=new THREE.Mesh(blade,propMat),trail=new THREE.Mesh(disc,blur);
    rotor.position.set(sx*MX,.143,sz*MZ);rotor.rotation.y=.49+index*.86;
    if(sx===sz)rotor.scale.z=-1;
    trail.position.copy(rotor.position);trail.position.y-=.002;
    root.add(rotor,trail);return rotor
  });
  const exhaust=ribbons(root)
  exhaust.set(skinById('classic'))
  let rpm=0,accessory,animate,active=skinById('classic')
  function equip(id){
    const next=skinById(id)
    if(next===active)return
    if(accessory){
      root.remove(accessory)
      const owned=new Set()
      accessory.traverse(o=>{
        if(o.geometry)owned.add(o.geometry)
        for(const m of [].concat(o.material||[])){
          owned.add(m)
          for(const v of Object.values(m))if(v?.isTexture)owned.add(v)
        }
        if(o.isInstancedMesh)owned.add(o)
      })
      for(const item of owned)item.dispose()
    }
    active=next
    paintSkin(next)
    labels.map?.dispose();labels.map=decals(next)
    const prop=propGeometry(next.index?next:null)
    wheels[0].geometry.dispose()
    for(const wheel of wheels)wheel.geometry=prop
    const newDisc=motionDisc(next)
    blur.map?.dispose();blur.map=newDisc.map;newDisc.dispose()
    accessory=new THREE.Group()
    accessory.name=next.id
    root.add(accessory)
    animate=next.build?.(accessory,next)
    exhaust.set(next)
  }
  function update(t,dt,throttle=.06,boost=false){
    if(root.visible){
      animate?.(t,dt,throttle,boost)
      exhaust.update(t,throttle,boost)
    }
    rpm+=((.04+Math.max(0,Math.min(1,throttle))*.88+(boost?.15:0))-rpm)*(1-Math.exp(-dt*11));
    const smear=THREE.MathUtils.smoothstep(rpm,.09,.53);
    for(let i=0;i<4;i++){
      const [sx,sz]=corners[i];
      wheels[i].rotation.y=(wheels[i].rotation.y+sx*sz*dt*rpm*(105+i*3))%TAU
    }
    propMat.opacity=.98-.81*smear;propMat.depthWrite=smear<.55;
    blur.opacity=smear*.9;
    tail.color.setScalar(boost?1.48:.83+Math.sin(t*5)*.12)
  }
  return {root,update,equip,accent:exhaust.accent,get skin(){return active}};
}
