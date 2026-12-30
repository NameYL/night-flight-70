import * as THREE from 'three';
import { makeMaterial, randomStream } from './citySurfaces.js';

const TAU = Math.PI*2;
const white = new THREE.Color(1,1,1);
const C = (hex,k=1) => new THREE.Color(hex).multiplyScalar(k);
const panel = C(0x293858), mullion = C(0x40516c), shadow = C(0x101a2d);
const ice = C(0xadeeff,2.1), honey = C(0xffb863,2.4), ember = C(0xff3924,3.2);
const identityUV=[0,0,1,1];

// All architecture is static in world space. Each district is one indexed
// mesh so both the main view and river reflection can frustum-cull districts.
class District {
  constructor() {
    this.pos=[]; this.uv=[]; this.col=[]; this.style=[]; this.idx=[];
  }
  point(p,st,c,s) {
    this.pos.push(...p); this.uv.push(...st);
    this.col.push(c.r,c.g,c.b); this.style.push(s);
  }
  quad(a,b,c,d,color=white,style=-1,uv=identityUV) {
    const n=this.style.length, [u,v,U,V]=uv;
    this.point(a,[u,v],color,style); this.point(b,[U,v],color,style);
    this.point(c,[U,V],color,style); this.point(d,[u,V],color,style);
    this.idx.push(n,n+1,n+2,n,n+2,n+3);
  }
  // Clockwise in the XZ plane, with outward normals.
  skin(lo,hi,color,style=-1,du=60,dv=60,off=0) {
    let u=off;
    for(let i=0;i<lo.length;i++) {
      const j=(i+1)%lo.length;
      const span=Math.hypot(lo[j][0]-lo[i][0],lo[j][2]-lo[i][2]);
      let U=u+Math.max(1,Math.round(span*16/du))/16;
      const V=Math.max(1,Math.round(Math.abs(hi[i][1]-lo[i][1])*16/dv))/16;
      if(style===-4) U=u+Math.round(span/du);
      this.quad(lo[i],lo[j],hi[j],hi[i],color,style,[u,0,U,style===-4?V*16:V]);
      u=U;
    }
  }
  lid(ring,color,style=-5,under=false) {
    const start=this.style.length;
    for(const p of ring) this.point(p,[p[0]/64,p[2]/64],color,style);
    for(let j=1;j<ring.length-1;j++) {
      if(under) this.idx.push(start,start+j+1,start+j);
      else this.idx.push(start,start+j,start+j+1);
    }
  }
  slab(x,y,z,w,h,d,col,style=-5,b=0,cover=true) {
    const lo=rect(x,y,z,w,d,b),hi=rect(x,y+h,z,w,d,b);
    this.skin(lo,hi,col,style);
    if(cover) {
      this.lid(hi,col,style);
      this.lid(lo,col,style,true);
    }
  }
  cone(x,y,z,rad,h,top,col,style=-5,sides=24,cap=false) {
    const lo=circle(x,y,z,rad,sides),hi=circle(x,y+h,z,top,sides);
    this.skin(lo,hi,col,style);
    if(cap) {
      this.lid(hi,col,style);
      this.lid(lo,col,style,true);
    }
  }
  rod(a,b,w,col,style=-5) {
    const axis=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
    const u=axis.clone().cross(Math.abs(axis.y)<.95?new THREE.Vector3(0,1,0):new THREE.Vector3(0,0,1)).normalize().multiplyScalar(w);
    const v=axis.clone().cross(u);
    const ring=p=>[u,v,u.clone().negate(),v.clone().negate()].map(q=>[q.x+p[0],q.y+p[1],q.z+p[2]]);
    this.skin(ring(a),ring(b),col,style);
  }
  addTo(scene,material,name) {
    const g = new THREE.BufferGeometry();
    for(const [key,data,size] of [['position',this.pos,3],['uv',this.uv,2],['tint',this.col,3],['style',this.style,1]]) {
      g.setAttribute(key,new THREE.Float32BufferAttribute(data,size));
    }
    g.setIndex(this.idx);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g,material);
    mesh.name=name;
    mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    return mesh;
  }
}

function rect(x,y,z,w,d,b=0) {
  const l=x-w*.5,r=x+w*.5,a=z+d*.5,c=z-d*.5;
  if(b<=.01) return [[l,y,a],[r,y,a],[r,y,c],[l,y,c]];
  b=Math.min(b,w*.46,d*.46);
  return [[l+b,y,a],[r-b,y,a],[r,y,a-b],[r,y,c+b],[r-b,y,c],[l+b,y,c],[l,y,c+b],[l,y,a-b]];
}
function circle(x,y,z,r,n) {
  const p=[];
  for(let i=0;i<n;i++) p.push([x+r*Math.cos(i*TAU/n),y,z-r*Math.sin(i*TAU/n)]);
  return p;
}

function sign(g,x,y,z,w,h,dx,dz,id,portrait=false) {
  const u=portrait?.5+id%4*.125:0;
  const v=portrait?.5-Math.floor(id/4)*.5:1-(id+1)*.125;
  const uv=[u+.001,v+.001,u+(portrait?.125:.5)-.001,v+(portrait?.5:.125)-.001];
  const p=[x+dz*w*.5,y,z-dx*w*.5], q=[x-dz*w*.5,y,z+dx*w*.5];
  g.quad(q,p,[p[0],y+h,p[2]],[q[0],y+h,q[2]],C(0xffffff,1.65),16,uv);
}

// Landmark clusters define the silhouette along the river bend. Values are
// roof level, facade family, LED colour and crown treatment. Their angular
// heights leave the observation decks and the twin sails in clear view.
const skyline = new Map([
  ['-440/-590',[171,11,0xc465ff,1]], ['-292/-590',[154,4,0x62d2ff,2]],
  ['-188/-410',[136,11,0xff4eb8,1]], ['-360/-770',[176,9,0xc750ff,0]],
  ['-120/-860',[163,2,0x7aa0ff,2]], ['-120/-1040',[143,11,0xff58bd,0]],
  ['120/-1130',[163,0,0x7f72ff,0]], ['120/-770',[144,11,0xfa4efe,2]],
  ['120/-590',[147,2,0x4aeaff,1]], ['120/-410',[100,9,0x805eff,0]],
  ['188/-410',[136,11,0xe55dff,2]], ['292/-680',[173,4,0x63d6ff,0]],
  ['440/-500',[181,11,0xf05cff,1]], ['440/-410',[130,0,0xaa82ff,2]],
  ['-440/-950',[168,11,0xff50b0,1]], ['-440/-1310',[179,2,0x67daff,2]],
  ['-120/-1310',[168,4,0x6b8aff,1]], ['120/310',[162,11,0xeb59ff,2]],
  ['-188/310',[172,9,0x7d81ff,0]], ['292/-1310',[182,0,0x4acfff,1]]
]);

function crown(g,x,z,w,d,y,accent,style,box) {
  const h=[15,20,12][style], slope=style===2;
  const foot=rect(x,y+.1,z,w*.92,d*.91,2.4);
  const top=rect(x,y+h,z,w*(style===1?.47:.87),d*.72,2);
  if(slope) for(const p of top) p[1]+=((p[0]-x)/w)*18;
  const band=top.map(([x,y,z])=>[x,y-1.1,z]);
  g.skin(foot,band,C(0xd9f3ff),7,30,56);
  g.skin(band,top,accent,-1);
  g.lid(top,panel);
  for(let j=0;j<8;j++) {
    const k=(j+1)%8;
    g.rod(foot[j],top[j],.34,accent,-1);
    if(j%2===0) for(let a=1;a<6;a++) {
      const lerp=ring=>ring[j].map((v,i)=>v+(ring[k][i]-v)*a/6);
      g.rod(lerp(foot),lerp(top),.24,accent,-1);
    }
  }
  const parts=slope?4:1;
  for(let i=0;i<parts;i++) {
    const u=(i+.5)/parts-.5;
    const size=h+(slope?u*18:0);
    box(x+w*.86*u,y+size*.5,z,w*.86/parts,size,d*.85);
  }
}

function cityBlock(g,side,col,row,box,lamps) {
  const seed=side*97957+col*950923+row*258917;
  const r=randomStream(seed),pick=a=>a[Math.floor(r()*a.length)];
  const narrow=col===1||col===2;
  // Recess the two arcade corners at the entrance and the exit of the
  // westbound straight. A banked drone can clip the apex without snagging
  // a shop canopy when aiming directly between the two angled gates.
  const apex=side===-1&&col===2&&(row===-13||row===1);
  const x=[120,188,292,360,440,520,600,680][col]*side+(apex?3:0);
  const z=40+90*row+(apex?(row===1?-10:10):0);
  const near = col<=3;
  const baseW=apex?32:(narrow?37:49)+r()*(narrow?2.8:5), baseD=apex?38:50+r()*12;
  const radius = Math.hypot((col-2)*.36,(row+5)*.16);
  const premium = r()<.13 && col>0;
  const h=col===0 ? (row===0||row===-1?29+r()*14:19+r()**1.38*53)
    : 32+Math.pow(r(),1.35)*(premium?145:84)+Math.max(0,1.4-radius)*16;
  const landmark=skyline.get(x+'/'+z);
  const total=landmark?landmark[0]:4*Math.ceil(h/4);
  const floors=pick([8,9,11.5,14]);
  const sy=3+floors;
  const variant=landmark?landmark[1]:pick([0,1,2,4,5,6,8,9,10,11,14,15]);
  const accent = C(landmark?landmark[2]:pick([0x39cfff,0x7fddff,0xbe83ff,0xffae58,0xff754b,0xff3a98,0x725fff,0xffc387]),1.6+r()*.9);
  const tint = C(pick([0xfff6f1,0xdde5ff,0xf5fcff,0xdbd9fa]),.91+r()*.57);
  const b=pick([.9,1.6,3.2,5.0]);
  // Arcade, shop windows, canopy and a recessed spandrel at street level.
  g.skin(rect(x,3,z,baseW-1,baseD-1,b),rect(x,7.4,z,baseW-1,baseD-1,b),tint,pick([12,13]),53,68);
  g.slab(x,7.4,z,baseW,.7,baseD,shadow,-5,b);
  if(near) g.slab(x,7.82,z,baseW+.07,.13,baseD+.07,accent,-1,b,false);
  g.skin(rect(x,8.1,z,baseW-.4,baseD-.4,b),rect(x,sy,z,baseW-.4,baseD-.4,b),tint,pick([0,1,7,9,12]),54,72,.25);
  g.slab(x,sy-.1,z,baseW,.36,baseD,panel,-5,b);
  box(x,3+floors*.5,z,baseW,floors+.3,baseD);
  if(near) {
    // The busiest streets face the river and the elevated westbound circuit.
    if(r()<.68) sign(g,x-side*(baseW*.5-.12),8,z,Math.min(26,(floors-5.5)*4.8),floors-5.5,-side,0,pick([0,1,2,3,4,5,6,7]));
    if(r()<.51) sign(g,x,7.98,z+baseD*.5-.12,Math.min(24,(floors-5.5)*4),floors-5.5,0,1,pick([0,1,2,3,4,6]));
    for(const s of [-1,1]) {
      for(let j=-2;j<=2;j++) {
        g.slab(x+s*(baseW*.5-.45),3,z+j*8,.66,4.4,.81,mullion);
      }
    }
  }

  const form=landmark?[2,0,4][landmark[3]]:Math.floor(r()*5), height=total-sy;
  const w=baseW*(.68+.21*r()),d=baseD*(.59+.3*r());
  const cut=form===0?0:form===2?Math.min(w,d)*.26:pick([.9,1.4,2.7,4.5]);
  let cx=x, cz=z, tw=w, td=d, roof=sy+.26;
  const tiers=(height>48&&form!==2&&form!==4) ? (height>88&&form===1?3:2) : 1;
  const finCount=near&&form===4?4:(form===1||form===3?2:0);
  for(let i=0;i<tiers;i++) {
    const bottom=roof;
    roof = i===tiers-1 ? total : sy+height*(i+2)/(tiers+1);
    if(i>0) {
      const nextW=tw*.76,nextD=td*.85;
      cx+=side*.36*(tw-nextW);
      cz+=(form===3?.44:-.3)*(td-nextD);
      tw=nextW;td=nextD;
    }
    const lo=rect(cx,bottom,cz,tw,td,cut), hi=rect(cx,roof,cz,tw,td,cut);
    g.skin(lo,hi,tint,variant,variant===5?72:55,62,(seed&15)/16);
    g.lid(hi,white,3);
    box(cx,(bottom+roof)/2,cz,tw,roof-bottom,td);
    const cap=near||premium||r()>.5;
    if(cap) g.slab(cx,roof-.72,cz,tw+.24,.46,td+.24,accent,-1,cut,false);
    if(landmark) {
      for(let y=roof-6;y>bottom+5;y-=landmark[3]===0?16:32) {
        g.slab(cx,y,cz,tw+.42,.41,td+.42,accent,-1,cut,false);
      }
      if(landmark[3]===2) {
        for(const sign of [-1,1]) {
          const X=cx+sign*(tw/2+.3), span=td/2-cut;
          let y=bottom;
          for(let k=0;k<5;k++) {
            const z1=cz+(k%2===0?span:-span),z2=2*cz-z1, y2=y+(roof-bottom)/5;
            g.rod([X,y,z1],[X,y2,z2],.48,accent,-1);
            g.rod([X,y,z2],[X,y2,z1],.21,ice,-1);
            y=y2;
          }
        }
      }
    }
    if(finCount) {
      for(let j=0;j<finCount;j++) {
        const dz=(j/(finCount-1)-.5)*(td-cut*2-.9);
        const xx=cx-side*(tw*.5+.15);
        g.slab(xx,bottom,cz+dz,.46,roof-bottom+.55,.72,mullion,-5);
        if(near&&j%2===0&&form!==3) {
          g.slab(xx-side*.22,bottom,cz+dz,.12,roof-bottom+.55,.32,accent,-1,0,false);
        }
      }
    }
    if(i===0&&form===2) {
      // Paired glass ribs on two diagonal faces.
      for(const j of [1,3,5,7]) {
        const k=(j+1)%8;
        const strip=p=>[p[j],p[k]].map(v=>[v[0]+Math.sign(v[0]-cx)*.12,v[1],v[2]+Math.sign(v[2]-cz)*.12]);
        const [a,b]=strip(lo),[c,d]=strip(hi);
        const mid=(p,q,t)=>p.map((v,m)=>v+(q[m]-v)*t);
        for(const u of [.19,.81]) g.quad(mid(a,b,u),mid(a,b,u+.038),mid(c,d,u+.038),mid(c,d,u),accent,-1);
      }
    }
    if(i===0&&near&&roof-bottom>17&&r()<.59) {
      const ht=Math.min(27,roof-bottom-2);
      const dz=cz+(td*.5-cut-ht*.13-2)*(r()<.5?1:-1);
      const xside=cx-side*(tw*.5+.28);
      g.slab(xside,bottom+.6,dz,.85,ht,ht*.25+.9,shadow);
      sign(g,xside-side*.47,bottom+.95,dz,ht*.25-.04,ht-.7,-side,0,pick([0,1,2,3,4,5,6,7]),true);
    }
  }

  // Lift core, cooling banks, communications mast and aviation lights.
  if(landmark) {
    crown(g,cx,cz,tw,td,roof,accent,landmark[3],box);
    return;
  }
  const rh=near?2.6+r()*5:3+r()*7;
  const capW=tw*.54, capD=td*.39;
  g.slab(cx,roof,cz,capW,rh,capD,white,7);
  g.slab(cx,roof+rh,cz,capW+.42,.36,capD+.42,panel,-5);
  box(cx,roof+rh*.5,cz,capW,rh+.6,capD);
  if(near) {
    for(let i=-1;i<=1;i++) {
      const xp=cx+i*tw*.18;
      g.slab(xp,roof,cz-td*.34,tw*.14,1.23,2.65,mullion);
      g.cone(xp,roof+1.23,cz-td*.34,1,.3,1,shadow,-5,8,true);
    }
    if(height>25&&r()<.55) {
      g.slab(cx,roof-.03,cz+td*.43,tw*.58,tw*.153,.6,shadow);
      sign(g,cx,roof+.25,cz+td*.43+.37,tw*.56,tw*.14,0,1,pick([0,1,2,3,4,5,6,7]));
    }
  }
  if(height>60&&r()<.64) {
    const mastY=roof+rh+.3,mastH=7+r()*14;
    g.cone(cx,mastY,cz,.62,mastH,.16,mullion,-5,6);
    g.cone(cx,mastY+mastH-.2,cz,.53,.7,.36,ember,-2,6,true);
    lamps.push([cx,mastY+mastH+.42,cz,11,0xff3a26,.56,1]);
  }
}

// The 339 beacon is modelled as a lathed stack of terraces on a fluted,
// tapered shaft. The observation decks overhang it by more than 13 metres.
function televisionTower(g,box,lamps) {
  const x=120,z=-320;
  const ring=(y,r,h,s,col,style=-5,cap=false)=>g.cone(x,y,z,r,h,s,col,style,48,cap);
  const red=C(0xff2315,2.05), blush=C(0xff641f,2.1), pearl=C(0xffddad,2.45);
  const copper=C(0x88302a),aluminium=C(0x95777a);
  const polar=(r,y,th)=>[x+r*Math.cos(th),y,z-r*Math.sin(th)];
  g.slab(x,3,z,52,6,53,white,12,8);
  g.slab(x,9,z,52.5,.4,53.5,honey,-1,8);
  box(x,6.2,z,52,6.4,53);
  ring(9.4,19,7,14,aluminium,-5,true);
  ring(12,17.6,.75,17.2,pearl,-1,true);
  ring(16.4,10,36,6.1,copper);
  ring(52.4,6.1,75.6,4.8,copper);
  box(x,13,z,31,7,31);
  box(x,35,z,16,37,16);
  box(x,90,z,11,75,11);
  for(let i=0;i<20;i++) {
    const th=i*TAU/20;
    const color=i%5===0?pearl:i%2?red:blush;
    const a=polar(12,16.3,th),b=polar(6.52,52.4,th),c=polar(5.2,128,th);
    g.rod(a,b,.38,color,-3); g.rod(b,c,.27,color,-3);
    if(i%2===0) g.rod(polar(17.5,9.5,th),polar(10,29,th),.64,aluminium);
  }
  for(const y of [25,38,56,82,108,122]) {
    const r=y<52?12.5-(y-16)*.15:7.05-(y-52)*.017;
    ring(y,r,.62,r,red,-1,true);
  }
  // Restaurant and antenna terraces.
  const stack=[
    [127,5.4],[130,9.0,blush,-1],[133,11.2,copper],
    [135,15.4,red,-1],[136,15.8,pearl,-1],[139,16.6,white,2],
    [139.6,17.8,blush,-1],[140.6,17.8,shadow],[142,18.4,red,-1],
    [143,18.4,pearl,-1],[147,17.6,white,11],[147.7,18.2,honey,-1],
    [150,14.8,copper],[150.8,14.8,red,-1],[153.6,13.7,white,9],
    [154.5,14.5,pearl,-1],[155.7,10.8,red,-1],[157.3,9.6,aluminium],
    [158.5,9.3,blush,-1],[159.2,4.5,shadow]
  ];
  for(let i=1;i<stack.length;i++) {
    const [y,r,col,style]=stack[i];
    ring(stack[i-1][0],stack[i-1][1],y-stack[i-1][0],r,col,style);
  }
  box(x,143,z,30,31,30);
  for(let i=0;i<36;i++) {
    const a=i*TAU/36;
    g.rod(polar(5.5,125,a),polar(16.4,136,a),.29,i%3===0?pearl:red,-1);
    g.rod(polar(18.7,142,a),polar(18.,147.5,a),.16,blush,-3);
    if(i%3===0) {
      lamps.push([...polar(19,143,a),20,0xff451d,.46,0]);
      g.rod(polar(12,155,a),polar(12,159.5,a),.11,aluminium);
    }
  }
  ring(159.2,4.4,18,2.9,copper);ring(177.2,2.9,18,1.5,aluminium);
  for(let i=0;i<8;i++) {
    const a=i*TAU/8;
    g.rod(polar(5.4,159,a),polar(1.55,195,a),.21,i%2===0?red:blush,-3);
    for(let j=0;j<8;j++) {
      g.rod(polar(5.4-j*.48,159+j*4.5,a),polar(4.92-j*.48,163.5+j*4.5,a+TAU/8),.13,pearl,-1);
    }
  }
  for(let i=0;i<3;i++) {
    const y=166+i*10,r=7-i*1.4;
    ring(y,r,.65,r,pearl,-1,true);ring(y+.65,r,1,r-.6,red,-1,true);
  }
  box(x,177,z,7,36,7);
  for(let i=0;i<8;i++) ring(195+i*3.3,1.62-i*.16,3.3,1.46-i*.16,i%2===0?pearl:red,-1);
  ring(221.4,.77,1,.47,ember,-2,true);
  box(x,208,z,2.3,27,2.3);
  lamps.push([x,222.2,z,35,0xff4935,1.55,1]);
}

function twins(g,box,lamps) {
  for(const s of [-1,1]) {
    const x=-154+s*34, z=-590;
    const w=s===-1?38:43;
    g.slab(x,3,z,w+.6,10,55,white,12,4);
    g.slab(x,13,z,w+1,.6,55.4,honey,-1,4);
    box(x,8.3,z,w,10.6,55);
    const rim=(f)=>{
      const bulge=Math.sin(f*Math.PI);
      const width=w*(.88+.09*bulge-.06*f);
      const cx=x+s*(Math.cos(f*Math.PI)*.9-1);
      const cz=z+Math.sin(f*TAU)*2;
      const y=13.6+150*f;
      // Subtly canted elliptical glass shell with two rising roof fins.
      const ring=[];
      for(let i=0;i<40;i++) {
        const th=TAU*i/40;
        const oval=Math.cos(th);
        const zz=-Math.sin(th);
        const px=cx+width*.5*Math.sign(oval)*Math.abs(oval)**.74;
        const pz=cz+24*Math.sign(zz)*Math.abs(zz)**.77;
        ring.push([px,y+Math.pow(f,4)*(7+s*oval*7+2*zz),pz]);
      }
      return ring;
    };
    let a=rim(0);
    for(let j=1;j<=14;j++) {
      const b=rim(j/14);
      g.skin(a,b,white,-4,1.32,19);
      const yy=13.6+(j-.5)*150/14;
      if(j%2===0) box(x,yy-5.357,z,w*.91,21.43,46);
      for(let k=0;k<40;k+=2) {
        const p=a[k],q=b[k];
        g.rod(p,q,.13,k%10===0?ice:mullion,k%10===0?-1:-5);
      }
      a=b;
    }
    g.lid(a,panel);
    g.skin(a,a.map(([x,y,z])=>[x,y+1.5,z]),ice,-1);
    for(let k=0;k<40;k+=10) lamps.push([...a[k],11,0x59caff,.5,0]);
    box(x,168,z,w*.75,10,38);
  }
}

// View-facing halo cards add local scatter at the beacon and tower crowns.
// They write no depth and obey the same depth buffer as buildings.
function haloes(scene,lamps,time) {
  const pos=[],st=[],col=[],idx=[],param=[];
  for(const [x,y,z,d,rgb,k,pulse] of lamps) {
    const c=C(rgb,k),n=param.length/2;
    for(const p of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      pos.push(x,y,z);st.push(...p);col.push(c.r,c.g,c.b);param.push(d,pulse);
    }
    idx.push(n,n+1,n+2,n,n+2,n+3);
  }
  const geo=new THREE.BufferGeometry();
  for(const [name,v,k] of [['position',pos,3],['uv',st,2],['intensity',col,3],['params',param,2]]) {
    geo.setAttribute(name,new THREE.Float32BufferAttribute(v,k));
  }
  geo.setIndex(idx);
  const mat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    uniforms:{t:time},
    vertexShader:`
      attribute vec3 intensity;
      attribute vec2 params;
      varying vec2 vUv;
      varying vec3 glow;
      uniform float t;
      void main(){
        vUv=uv;
        vec4 p=modelViewMatrix*vec4(position,1.);
        float att=exp(-.0027*abs(p.z));
        float pulse=.26+1.32*smoothstep(.75,.95,sin(t*4.5+position.y*.024));
        glow=intensity*att*mix(1.,pulse,params.y);
        p.xy+=uv*params.x*.5;
        p.z+=min(1.,abs(p.z)*.04);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 vUv;
      varying vec3 glow;
      void main(){
        float a=max(0.,1.-length(vUv));
        gl_FragColor=vec4(glow, a*a*a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(geo,mat);
  mesh.name='Tower light scatter';
  scene.add(mesh);
}

export function createCity(scene,box) {
  const material=makeMaterial();
  const lamps=[];
  const hero=new District();
  televisionTower(hero,box,lamps);
  twins(hero,box,lamps);
  hero.addTo(scene,material,'339 · Tianfu');
  for(const s of [-1,1]) {
    for(let i=0;i<8;i+=4) {
      for(let j=-18;j<6;j+=6) {
        const g=new District();
        for(let c=i;c<i+4;c++) {
          for(let row=j;row<j+6;row++) {
            if((s===1&&c===0&&row===-4)||(s===-1&&c<=1&&row===-7)) continue;
            cityBlock(g,s,c,row,box,lamps);
          }
        }
        g.addTo(scene,material,'Jinjiang '+s+' / '+i+' / '+j);
      }
    }
  }
  haloes(scene,lamps,material.uniforms.t);
  const blend=C(0)
  const skies={clear:C(0x4c6192),dusk:C(0xf88978),mist:C(0xa3c6d7),rain:C(0x395689)};
  return {
    update(t,dt,camera,weather,sky) {
      const uniforms=material.uniforms;
      uniforms.t.value=t;
      if(sky)uniforms.sky.value.copy(blend.lerpColors(skies[sky.from],skies[sky.to],sky.blend));
      else uniforms.sky.value.lerp(skies[weather]||skies.clear,1-Math.exp(-dt*3));
      uniforms.haze.value=sky?.46*sky.rain+.25*sky.mist:weather==='rain'?.46:weather==='mist'?.25:0;
    }
  };
}
