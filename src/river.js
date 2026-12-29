// The riverfront uses real metre-scale geometry. The amber light falloff is
// baked into vertex colours so an entire bridge needs only one opaque draw.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const colorTable = new Map();
function tint(c, f = 1) {
  if (Array.isArray(c)) return f === 1 ? c : c.map(x => f * x);
  if (!colorTable.has(c)) colorTable.set(c, new THREE.Color(c).toArray());
  return tint(colorTable.get(c), f);
}
const amber = [3.25, 1.18, .17], honey = [1.56, .49, .066], cream = [3.6,2.05,.62];
const jade = [0.04,.94,1.65], ember = [2.18,.075,.005], pearl = [.56,1.55,2.12];

class Batch {
  constructor() {
    this.p = []; this.c = []; this.i = []; this.uv = [];
  }
  quad(a,b,c,d,col,bottom=col) {
    const i = this.p.length/3;
    this.p.push(...a,...b,...c,...d);
    const u=tint(col), v=tint(bottom);
    this.c.push(...u,...u,...v,...v);
    this.i.push(i,i+1,i+2,i,i+2,i+3);
  }
  box(x,y,z,w,h,d,col) {
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,a=z-d/2,f=z+d/2;
    this.quad([l,t,f],[r,t,f],[r,b,f],[l,b,f],col,tint(col,.69));
    this.quad([r,t,a],[l,t,a],[l,b,a],[r,b,a],col,tint(col,.69));
    const side = tint(col,.62);
    this.quad([r,t,f],[r,t,a],[r,b,a],[r,b,f],side,tint(col,.43));
    this.quad([l,t,a],[l,t,f],[l,b,f],[l,b,a],side,tint(col,.43));
    this.quad([r,t,f],[l,t,f],[l,t,a],[r,t,a],tint(col,1.15));
    this.quad([l,b,f],[r,b,f],[r,b,a],[l,b,a],tint(col,.36));
  }
  // Beam between arbitrary endpoints, square cross section.
  rod(a,b,w,color) {
    const t = new THREE.Vector3().subVectors(new THREE.Vector3(...b),new THREE.Vector3(...a)).normalize();
    const n = new THREE.Vector3(0,1,0);
    if (Math.abs(t.y)>.975) n.set(1,0,0);
    n.cross(t).normalize().multiplyScalar(w/2);
    const v = n.clone().cross(t);
    const off = (p,k) => {
      const u=k===0||k===3?-1:1, s=k<2?-1:1;
      return [p[0]+u*n.x+s*v.x,p[1]+u*n.y+s*v.y,p[2]+u*n.z+s*v.z];
    };
    for (let j=0;j<4;j++) this.quad(off(a,j),off(b,j),off(b,(j+1)%4),off(a,(j+1)%4),tint(color,j===2?.48:j===1?.8:1));
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
    if(this.uv.length) g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
}
function canvasMap(width,height,draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d'),width,height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}

// Tile repeats exactly at the city street grid. Street illumination and
// contact shadows near the kerbs read at any altitude, including at night.
function streetTile(random) {
  const tex=canvasMap(1024,1152,(c,w,h)=>{
    c.scale(w/80,h/90);
    c.fillStyle='#111728'; c.fillRect(0,0,80,90);
    for(let k=0;k<2;k++) {
      c.fillStyle='#202c40'; c.fillRect(0,35.5,90,19);
      c.fillStyle='#4a5c71'; c.fillRect(0,36.8,90,.2); c.fillRect(0,53,90,.2);
      c.fillStyle='#121b2b'; c.fillRect(0,37,90,16);
      c.fillStyle='#304055';
      for(const y of [37.5,52.5]) c.fillRect(0,y,90,.1);
      for(const x of [0,80]){
        const g=c.createRadialGradient(x,45,0,x,45,39);
        g.addColorStop(0,'#5b749044'); g.addColorStop(1,'#02091c00');
        c.fillStyle=g; c.fillRect(x-40,20,80,50);
      }
      for(const y of [38,52]) for(let x=13;x<80;x+=25) {
        const g=c.createRadialGradient(x,y,0,x,y,15);
        g.addColorStop(0,'#ff9c4c62');g.addColorStop(.45,'#ca693333');g.addColorStop(1,'#8d4e2700');
        c.fillStyle=g; c.fillRect(x-15,y-15,30,30);
      }
      c.translate(80,0); c.rotate(Math.PI/2); c.translate(0,-5);
    }
    c.setTransform(w/80,0,0,h/90,0,0);
    for(let k=0;k<2;k++){
      c.fillStyle='#a18355';
      for(const y of [44.8,45.2]) {c.fillRect(0,y,27,.09); c.fillRect(53,y,37,.09);}
      c.fillStyle='#778591';
      for(const y of [41,49]) for(let x=-3;x<90;x+=6) if(x<26||x>52)c.fillRect(x,y,2,.1);
      for(const x of [29,51]) for(let y=38;y<52;y+=1.1) c.fillRect(x-1.35,y,2.7,.55);
      for(const x of [27,53])c.fillRect(x,37.5,.15,15);
      c.translate(80,0); c.rotate(Math.PI/2); c.translate(5,-5);
    }
    for(let i=0;i<31000;i++) {
      c.fillStyle=random()>.56?'#22273135':'#8094ae1b';
      c.fillRect(random()*80,random()*90,.045+random()*.19,.07+random()*.2);
    }
  });
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  return tex;
}

function foliage(random){
  // Irregular leaf sprays are cut out instead of blended. This keeps both
  // the drawing order and the depth sampled by the river mirror correct.
  return canvasMap(512,512,c=>{
    function limb(x,y,a,len,w) {
      const X=x+Math.cos(a)*len, Y=y+Math.sin(a)*len;
      c.strokeStyle='#221d23'; c.lineWidth=w; c.beginPath(); c.moveTo(x,y); c.lineTo(X,Y);c.stroke();
      if(w>3) {
        limb(X,Y,a+.19+random()*.67,len*.72,w*.57);
        limb(X,Y,a-.19-random()*.67,len*.78,w*.61);
      }
    }
    limb(256,512,-Math.PI/2,144,22);
    for(let i=0;i<85;i++) {
      const a=random()*TAU, r=Math.sqrt(random());
      const x=256+177*Math.cos(a)*r, y=201+158*Math.sin(a)*r;
      const sat=19+random()*34, hue=y>256?83+random()*45:148+random()*25;
      const val=4+random()*10+(y<160?6:y>294?8:0);
      for(let j=0;j<140;j++) {
        const A=random()*TAU, d=Math.sqrt(random())*(36+random()*27);
        c.fillStyle='hsl('+hue+','+sat+'%,'+(val+random()*7-4*Math.sin(A))+'%)';
        c.beginPath(); c.ellipse(x+Math.cos(A)*d,y+Math.sin(A)*d,random()*8+1,random()*5+2,A,0,TAU); c.fill();
      }
    }
    c.strokeStyle='#c7986444'; c.lineWidth=4;
    c.beginPath(); c.moveTo(249,512); c.lineTo(250,391); c.stroke();
  });
}

// Stone joints and grain are stored in one mipmapped tile. At low angles the
// camera can see the masonry both on the facade and inside the vault.
function masonry(random) {
  const surface=canvasMap(512,512,(c,w,h)=>{
    c.fillStyle='#656270';c.fillRect(0,0,w,h);
    for(let j=0;j<10;j++)for(let i=-1;i<5;i++) {
      const x=(i+(j%2)*.5)*w/5, y=j*h/10;
      c.fillStyle='hsl(31, 8%, '+(82+random()*13)+'%)';
      c.fillRect(x+1,y+1,w/5-1.7,h/10-1.4);
      c.fillStyle='#fffada89'; c.fillRect(x+1,y+1,w/5-2.3,1.9);
      c.fillStyle='#51405672'; c.fillRect(x+2,y+h/10-1.7,w/5-2,.98);
    }
    for(let i=0;i<7200;i++){
      c.fillStyle=random()>.6?'#ffffff37':'#64585b1a';
      c.fillRect(random()*w,random()*h,.4+random()*14,.3+random()*3);
    }
  });
  surface.wrapS=surface.wrapT=THREE.RepeatWrapping;
  const mat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  const clock={value:0};
  mat.onBeforeCompile=shader=>{
    shader.uniforms.stone={value:surface}; shader.uniforms.riverClock=clock;
    shader.vertexShader='varying vec3 bridgePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bridgePoint = position;');
    shader.fragmentShader='varying vec3 bridgePoint; uniform sampler2D stone; uniform float riverClock;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 q=bridgePoint;
      if(q.y<18.29 && diffuseColor.r<.93){
        vec3 n=abs(cross(dFdx(q),dFdy(q)));
        vec2 tile=n.y>max(n.x,n.z)?q.xz:(n.z>n.x?q.xy:q.zy);
        vec3 pat=texture2D(stone,tile*.116).rgb;
        diffuseColor.rgb*=mix(vec3(1.),pat,0.78);
        // Reflected streaks of the water's gold light below the arch.
        float rip=sin(q.z*2.3+sin(q.x*2.7+riverClock*1.3)+q.y*6.1+riverClock);
        rip=pow(.5+.5*sin(rip*3.4+q.x*1.6+q.y*4.2-riverClock*1.3),5.);
        diffuseColor.rgb+=vec3(.23,.092,.018)*rip*(1.-smoothstep(.0,4.8,q.y));
      }
    `);
  };
  return {mat,clock};
}

export function createRiver(scene,box) {
  let seed=7024;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const group=new THREE.Group();
  group.name='锦江 · 滨江公园与桥梁';
  scene.add(group);
  const opaque=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  const stone=masonry(random);
  const glowP=[],glowC=[];
  const glow=(x,y,z,col)=>{glowP.push(x,y,z);glowC.push(...tint(col));};
  // Group faces by importance in the same index buffer. Subpixel trim and
  // struts disappear first. Structural shells, roof tiles and luminous bands
  // remain at distance. Both render passes share this selection.
  const detail=[];
  function classify(batch){
    const major=[],mid=[],fine=[];
    const {p,c,i}=batch;
    const a=new THREE.Vector3(), b=new THREE.Vector3(), origin=new THREE.Vector3();
    for(let j=0;j<i.length;j+=6) {
      const offset=i[j]*3;
      origin.fromArray(p,offset);
      a.fromArray(p,offset+3).sub(origin);
      b.fromArray(p,offset+9).sub(origin);
      const area=a.cross(b).length();
      const bright=Math.max(c[offset],c[offset+1],c[offset+2])>.46;
      const tile=origin.y>23&&c[offset+2]>c[offset]&&area>.115;
      const rank=tile||area>(bright?.33:1.26)?major:area>(bright?.042:.15)?mid:fine;
      rank.push(i[j],i[j+1],i[j+2],i[j+3],i[j+4],i[j+5]);
    }
    batch.i=major.concat(mid,fine);
    return [major.length,major.length+mid.length,i.length];
  }
  function mount(b,name,material=opaque){
    if(!b.p.length) return;
    const lod=b.i.length>5000&&!b.uv.length?classify(b):null;
    const m=new THREE.Mesh(b.geometry(),material);
    if(lod) {
      m.geometry.computeBoundingBox();
      detail.push({geometry:m.geometry,lod});
    }
    m.matrixAutoUpdate=false;
    m.name=name; group.add(m); return m;
  }
  function barrier(x,y,z,w,h,d) {box(x,y,z,w,h,d,'bridge');}
  function structure(b,x,y,z,w,h,d,color) {
    b.box(x,y,z,w,h,d,color); barrier(x,y,z,w,h,d);
  }
  // Painted stone voussoirs, illuminated mouldings and recessed arches.
  function arches(b,z,deck,depth,width,openings,old) {
    const face=old?0x8d6042:0x554e57;
    const band=old?0xd88b48:0xb3997b;
    const neon=old?[2.25,.72,.12]:[1.85,.54,.17];
    let left=-width;
    function pier(l,r){
      if(r-l<.02) return;
      const x=(r+l)/2,w=r-l;
      structure(b,x,(deck-2)/2,z,w,deck+2,depth,face);
      for(const s of [-1,1]) {
        let f=z+s*depth/2;
        b.box(x,3.1,f,w*.92,7.2,1.65,0x584033);
        b.box(x,6.72,f,w,.55,1.91,band);
        b.box(x,6.96,f,w,.09,2,neon);
        b.box(x,1,f,w+.36,.39,2,0x826651);
        b.box(x,(7+deck)/2,f,w*.74,deck-7,.48,old?0xae7951:0x605358);
        b.box(x,deck-2,f+s*.35,w*.59,1.6,.48,0x684534);
        b.box(x,deck-2,f+s*.62,.42,1.45,.16,cream);
        glow(x,deck-2,f+s*.8,tint(neon,.4));
        for(let y=1.6;y<deck-1;y+=1.28) b.box(x,y,f+s*(y<6.5?.84:.25),w*(y<6.5?.9:.72),.047,.03,0x3f332d);
      }
    }
    for(const [cx,rx,base,peak] of openings){
      pier(left,cx-rx); left=cx+rx;
      const n=rx>10?36:24;
      const point=(k,h,f) => {
        const a=k*Math.PI/n;
        return [cx-rx*Math.cos(a),base+(peak-base)*Math.sin(a)+h,f];
      };
      for(let j=0;j<n;j++) {
        const [x1,y1]=point(j,0,0),[x2,y2]=point(j+1,0,0);
        const low=Math.min(y1,y2);
        barrier((x1+x2)/2,(low+deck)/2,z,x2-x1,deck-low,depth);
        for(const s of [-1,1]) {
          const f=z+s*depth/2;
          b.quad([x1,deck,f],[x2,deck,f],[x2,y2,f],[x1,y1,f],tint(face,.58),band);
          const strip=(h1,h2,offset,color,k=0) => {
            const f1=f+s*offset;
            b.quad(point(j+k,h2,f1),point(j+1-k,h2,f1),point(j+1-k,h1,f1),point(j+k,h1,f1),color,tint(color,.83));
          };
          strip(.03,1.43,.013,0x4f362d);
          strip(.23,1.23,.04,tint(band,.51+.82*random()),.047);
          strip(.02,.22,.09,neon);
          strip(1.27,1.41,.085,neon);
          if(j%4===1){
            const p=point(j+.5,.16,f+s*.24);
            glow(...p,tint(neon,.29));
          }
          b.quad(point(j,0,z),point(j+1,0,z),point(j+1,0,f),point(j,0,f),old?0x302633:0x251f2a,old?0x9d5f3a:0x986341);
          const d=z+s*depth*.32;
          b.quad(point(j,-.033,d),point(j+1,-.033,d),point(j+1,-.033,d+s*.17),point(j,-.033,d+s*.17),honey);
        }
      }
      for(const s of [-1,1]) {
        const x=cx+s*rx;
        b.quad([x,base,z-depth/2],[x,base,z+depth/2],[x,-2,z+depth/2],[x,-2,z-depth/2],old?0x87502d:0x66554d,0x322e34);
        for(const t of [-1,1]) b.box(x-s*.025,base*.5,z+t*depth*.34,.05,base,.13,honey);
      }
    }
    pier(left,width);
    for(const s of [-1,1]) {
      b.box(0,deck-.48,z+s*depth*.5,width*2+.2,.7,.64,band);
      b.box(0,deck-.77,z+s*(depth*.5+.31),width*2+.2,.17,.1,neon);
      b.box(0,deck-.11,z+s*depth*.5,width*2+.6,.28,.87,0xffc682);
      b.box(0,deck+.11,z+s*depth*.5,width*2+.7,.11,.91,cream);
    }
    b.box(0,deck-.06,z,width*2,.12,depth,0x67534d);
  }
  const vermilion=0x992f1c, wood=0x422024;
  function lantern(b,x,y,z,k=1) {
    b.box(x,y+.86*k,z,.06*k,.67*k,.06*k,wood);
    for(let j=0;j<8;j++) {
      function p(t,dy,r){
        return [x+Math.cos(t*TAU/8)*r*k,y+dy*k,z+Math.sin(t*TAU/8)*r*k];
      }
      const c=j%2?ember:[2.96,.19,.009];
      b.quad(p(j,.46,.28),p(j+1,.46,.28),p(j+1,.29,.41),p(j,.29,.41),honey,c);
      b.quad(p(j,.29,.41),p(j+1,.29,.41),p(j+1,-.3,.41),p(j,-.3,.41),c,tint(c,.78));
      b.quad(p(j,-.3,.41),p(j+1,-.3,.41),p(j+1,-.46,.28),p(j,-.46,.28),c,honey);
    }
    b.box(x,y-.5*k,z,.43*k,.12*k,.43*k,cream);
    b.box(x,y-.79*k,z,.078*k,.52*k,.078*k,ember);
    glow(x,y,z,tint(ember,.55));
  }
  // A family of hip-and-gable roofs. The ridge does not reach the corners;
  // the hip slopes towards four separately lifted eaves.
  function roof(b,cx,y,cz,w,d,h) {
    const a=w/2, q=d/2, steps=18, layers=6;
    const corner=Math.min(2.3,h*.53), ridge=Math.max(1,a-q*.78);
    for(let side=0;side<4;side++) {
      const dir=side<2?1:-1, end=side%2;
      function point(u,v,rise=0){
        const x=end?dir*(a+(ridge-a)*v):u*(a+(ridge-a)*v);
        const z=end?u*q*(1-v):dir*q*(1-v);
        const lift=corner*Math.pow(Math.abs(u),4.2)*Math.pow(1-v,2);
        return [cx+x,y+h*(.52*v+.48*v*v)+lift+rise,cz+z];
      }
      const tile=end?0x182836:0x1f3845;
      const n=end?12:steps;
      for(let j=0;j<n;j++) {
        const u=-1+2*j/n, u2=-1+2*(j+1)/n;
        for(let k=0;k<layers;k++){
          const v=k/layers,v2=(k+1)/layers;
          b.quad(point(u,v),point(u2,v),point(u2,v2),point(u,v2),tint(tile,j%2?.58:.72),tint(tile,1.35));
          if(!end || j%2===0) b.quad(point(u,v,.013),point(u+.009,v,.013),point(u+.009,v2,.013),point(u,v2,.013),0x627c78,0x354957);
        }
        b.quad(point(u,0),point(u2,0),point(u2,0,-.68),point(u,0,-.68),0xc67532,wood);
        b.quad(point(u,0,.026),point(u2,0,.026),point(u2,0,-.15),point(u,0,-.15),[2.14,.83,.17]);
        b.quad(point(u,.03,-.37),point(u2,.03,-.37),point(u2,.03,-.61),point(u,.03,-.61),0xbd5d1b);
        b.quad(point(u,0,-.68),point(u2,0,-.68),[cx,y-.75,cz],[cx,y-.75,cz],0x944626,wood);
        const eave=point(u,0,-.68);
        b.rod(eave,[cx+.68*(eave[0]-cx),y-1.01,cz+.68*(eave[2]-cz)],.114,j%3===0?0xc58246:wood);
        if(j%3===0) glow(...point(u,0,.05),tint(honey,.115));
      }
      if (!end) {
        for(const s of [-1,1]) {
          for(let k=0;k<layers;k++) b.rod(point(s,k/layers,.08),point(s,(k+1)/layers,.08),.15,0xe29d50);
          const p=point(s,0,.01);
          b.rod(p,[p[0]+s*.83,p[1]+.92,p[2]+dir*.5],.16,amber);
          b.rod([p[0]+s*.83,p[1]+.92,p[2]+dir*.5],[p[0]+s*.83,p[1]+1.27,p[2]+dir*.54],.13,honey);
          glow(...p,tint(cream,.145));
        }
      }
    }
    b.box(cx,y+h,cz,2*ridge+.5,.52,.61,0xc47223);
    b.box(cx,y+h+.29,cz,2*ridge+.66,.11,.72,cream);
    for(const s of [-1,1]) {
      const p=[cx+s*(ridge+.28),y+h+.2,cz];
      b.rod(p,[p[0]+s*.74,p[1]+.81,cz],.37,amber);
      b.box(p[0]+s*.7,p[1]+1.1,cz,.2,.74,.28,honey);
    }
  }
  function hall(b,x,y,z,w,d,h,cols) {
    const step=w/cols;
    structure(b,x,y+h*.48,z,w,h*.96,d,wood);
    b.box(x,y+.35,z,w+.55,.68,d+.55,vermilion);
    b.box(x,y+.53,z,w+.76,.12,d+.83,honey);
    for(const s of [-1,1]){
      const f=z+s*d*.5;
      for(let j=0;j<cols;j++) {
        const q=x-w/2+j*step;
        const warm=tint([1.63,.61,.13],.115+random()*.48);
        b.quad([q,y+h-.78,f+s*.14],[q+step,y+h-.78,f+s*.14],[q+step,y+.82,f+s*.14],[q,y+.82,f+s*.14],0x4b241e,warm);
        for(let k=1;k<=5;k++) {
          const u=q+step*k/6, t=f+s*.2;
          b.quad([u-.047,y+.73,t],[u+.047,y+.73,t],[u+.047,y+h-.62,t],[u-.047,y+h-.62,t],wood);
        }
        if(j%2===0)lantern(b,q+step/2,y+h-2.19,f+s*1.52,1.07);
      }
      for(let j=0;j<=cols;j++){
        const q=x-w*.5+j*step;
        b.box(q,y+h/2,f+s*.44,.34,h,.44,vermilion);
        b.box(q,y+h*.47,f+s*.67,.075,h*.86,.025,0xe06726);
        b.box(q,y+h-.83,f+s*.59,.64,.4,.78,0xcf6025);
        b.box(q,y+h-.58,f+s*.61,1.04,.19,1.2,0xc87c31);
      }
      for(const h1 of [1.27,h-1.8,h-1.42])b.box(x,y+h1,f+s*.25,w,.14,.15,wood);
      b.box(x,y+h-.38,f+s*.69,w+.88,.48,.88,vermilion);
      b.box(x,y+h-.54,f+s*1.14,w+.88,.095,.095,honey);
      b.box(x+s*(w/2+.17),y+h*.46,z,.35,h*.68,d*.94,0xbc6d2b);
      for(let j=0;j<10;j++) b.box(x+s*(w/2+.33),y+h*.5,z+(j/9-.5)*d,.23,h,.14,wood);
    }
  }
  function anshun(){
    const b=new Batch(), z=-95, deck=19;
    arches(b,z,deck,18,56,[[-33,11.45,4.4,14.8],[0,19.3,4.6,16.8],[33,11.45,4.4,14.8]],true);
    for(const s of [-1,1]){
      for(let j=-55;j<=55;j+=2.5){
        const f=z+s*8.95;
        b.box(j,deck+.68,f,.3,1.45,.43,0xc59059);
        b.box(j,deck+1.4,f,.42,.19,.5,0xffd58c);
        if(j%5===0){
          b.box(j,deck+1.78,f,.4,.55,.4,amber);
          b.box(j,deck+2.13,f,.55,.15,.55,0x4f3430);
          glow(j,deck+1.84,f+s*.2,tint(honey,.3));
        }
      }
      b.box(0,deck+1.11,z+s*8.95,111,.21,.35,0xb78051);
      b.box(0,deck+.43,z+s*8.95,111,.29,.29,0x9e623d);
      hall(b,s*18,deck,z,13.5,9.5,5.25,5);
      roof(b,s*18,deck+5.2,z,17,14,3.05);
      hall(b,s*33,deck,z,16,11.2,6.1,6);
      roof(b,s*33,deck+6.1,z,20,16.2,3.33);
      hall(b,s*33,deck+8.3,z,9.5,7.9,3.33,4);
      roof(b,s*33,deck+11.65,z,14,12,3.31);
      barrier(s*33,deck+11.6,z,12,6.8,10.5);
      hall(b,s*47.5,deck,z,12.6,8.9,5.3,5);
      roof(b,s*47.5,deck+5.3,z,15.5,12.2,3.31);
      structure(b,s*60.2,deck-.55,z,8.4,1.1,18,0x8d624d);
      for (const dir of [-1,1]){
        const tx=s*60.25;
        // Four broad staircases enter the gallery from the two promenades.
        for(let j=0;j<32;j++){
          const top=deck-.5*j, f=z+dir*(9+j*.92+.46);
          b.box(tx,top-.83,f,8.25,1.66,.93,0x604744);
          b.box(tx,top-.05,f+dir*.39,8.1,.095,.14,j%3===0?honey:0xe5a867);
          if(j%4===0) barrier(tx,top-1.7,f+dir*1.38,8.25,3.4,3.68);
          if(j===8||j===20)b.box(tx,(top+2)/2,f,4.6,top-4,1.2,0x594040);
        }
        for(const side of [-1,1]) {
          const x=tx+side*4.08;
          b.rod([x,deck+1,z+dir*9],[x,4.21,z+dir*38.4],.21,honey);
          for(let j=0;j<16;j++) b.box(x,deck+.44-j,z+dir*(9+j*1.84),.2,1.6,.26,0xbb8a62);
        }
      }
    }
    hall(b,0,deck,z,22,12.3,7,8);
    roof(b,0,deck+7,z,26.2,17,4.48);
    hall(b,0,deck+9.65,z,14,9.4,5,6);
    roof(b,0,deck+14.65,z,19.7,14.8,5);
    barrier(0,deck+12.9,z,18,12.6,13);
    b.box(0,deck+20,z,.42,2.05,.42,honey);
    b.box(0,deck+21.13,z,.52,.48,.52,amber);
    for(const s of [-1,1]) {
      for(const x of [-8.2,8.2]) lantern(b,x,deck+4.75,z+s*8,1.63);
    }
    mount(b,'安顺 · 悬山重檐与琉璃拱券',stone.mat);
    const plaque=canvasMap(1024,288,(c,w,h)=>{
      c.fillStyle='#201922'; c.fillRect(0,0,w,h);
      c.lineWidth=9;c.strokeStyle='#ffae39';c.strokeRect(7,7,w-14,h-14);
      c.lineWidth=2;c.strokeStyle='#ed8640';c.strokeRect(24,24,w-48,h-48);
      c.fillStyle='#ffce6b';c.textAlign='center';c.textBaseline='middle';
      c.shadowBlur=13;c.shadowColor='#ff7028';
      c.font='bold 190px "Kaiti SC",STKaiti,"Songti SC",serif';
      [...'安顺廊桥'].forEach((ch,k)=>c.fillText(ch,185+214*k,149));
      c.fillStyle='#d33d1f'; c.fillRect(905,156,44,63);
      c.font='26px serif';c.fillStyle='#ffcc84';c.fillText('锦',927,174);c.fillText('江',927,201);
    });
    const mat=new THREE.MeshBasicMaterial({map:plaque,color:new THREE.Color(1.56,1.42,1.27)});
    for(const s of [-1,1]){
      const mesh=new THREE.Mesh(new THREE.PlaneGeometry(9.3,2.615),mat);
      mesh.position.set(0,deck+4.89,z+s*8.25);
      mesh.rotation.y=s>0?0:Math.PI;
      group.add(mesh);
    }
  }
  // A short sigmoid bend shifts each riverside road onto the city grid.
  function profile(x,z) {
    const u=Math.max(0,Math.min(1,(Math.abs(x)-52)/48));
    const v=Math.max(0,Math.min(1,(Math.abs(x)-76)/136));
    return [x,(z===-520?18.5:17)*(1-v)+3.085*v,z-25*u*u*(3-2*u)];
  }
  function bridgeLane(b,z) {
    const road=(x,d=0,h=0)=>{const p=profile(x,z);p[1]+=h;p[2]+=d;return p;};
    const ancient=z===-520, width=ancient?8.6:10.5;
    for(let x=-212;x<212;x+=4){
      const from=road(x),to=road(x+4);
      const strip=(d,w,h,c)=>b.quad(road(x,d-w/2,h),road(x,d+w/2,h),road(x+4,d+w/2,h),road(x+4,d-w/2,h),c);
      const aboveOld=ancient&&Math.abs(x+2)<=52;
      if(!aboveOld) {
        strip(0,2*width,-1.99,0x222132);
        if(Math.abs(x+2)>=52 || !ancient) barrier(x+2,(from[1]+to[1])/2-.62,(from[2]+to[2])/2,4,3.05,width*2+Math.abs(from[2]-to[2]));
      }
      strip(0,width*2,.024,0x1b2435);
      strip(0,.22,.053,0xd1a358);
      for(const s of [-1,1]){
        const d=width*s;
        b.quad(road(x,d,.03),road(x+4,d,.03),road(x+4,d,-2),road(x,d,-2),0x515364,0x252333);
        if(Math.abs(x+2)>=52 || !ancient) b.quad(road(x,d+s*.04,-.37),road(x+4,d+s*.04,-.37),road(x+4,d+s*.04,-.61),road(x,d+s*.04,-.61),ancient?honey:jade);
        strip(s*7,.14,.065,0x8998a4);
        if(x%8===0)strip(s*3.6,.13,.064,0xa4abb6);
        const railing=ancient?0xb69a76:0x737a8b;
        b.rod(road(x,d,1.09),road(x+4,d,1.09),.19,railing);
        b.rod(road(x,d,.54),road(x+4,d,.54),.09,railing);
        const [X,Y,Z]=road(x,d,.63);
        b.box(X,Y,Z,.27,1.26,.34,railing);
        if(ancient && x%8===0) {
          b.box(X,Y+1.03,Z,.45,.78,.47,cream);
          b.box(X,Y+1.49,Z,.73,.14,.7,0x64483e);
          glow(X,Y+1,Z,honey);
        }
        if((!ancient||Math.abs(x)>76)&&x%24===0){
          b.box(X,Y+2.92,Z,.11,6.8,.16,0x656377);
          b.rod([X,Y+6.14,Z],[X,Y+6.68,Z-s*1.6],.14,0xa8a1ac);
          b.box(X,Y+6.62,Z-s*1.62,.44,.16,1.44,pearl);
          glow(X,Y+6.62,Z-s*1.62,tint(pearl,.55));
        }
      }
    }
    for(const s of [-1,1]) for(const x of [61,103,137,176]){
      const [X,Y,Z]=road(x*s);
      for(const u of [-1,1])structure(b,X,(Y+1)/2,Z+u*5,1.6,Y-5,1.63,0x494453);
      b.box(X,Y-2.38,Z,2,.88,16,0x665d64);
    }
  }
  function otherBridges(){
    const old=new Batch();
    arches(old,-520,18.5,17.2,52,[[-46,5.3,4,11.9],[-39.2,.94,2.8,6.8],[-29.5,8.3,5.9,16.35],[-19.3,1.2,4.7,9.2],[0,17.5,5.3,17],[19.3,1.2,4.7,9.2],[29.5,8.3,5.9,16.35],[39.2,.94,2.8,6.8],[46,5.3,4,11.9]],false);
    bridgeLane(old,-520);
    mount(old,'九眼 · 长堤古渡',stone.mat);
    const b=new Batch();
    bridgeLane(b,-970);
    for(const side of [-1,1]){
      const x=24*side;
      structure(b,x,6.5,-970,5.5,17,21,0x526580);
      b.box(x,2.13,-970,6.8,1.27,22.5,0x91abbb);
      for(const s of [-1,1]){
        const z=-970+s*10.25;
        const apex=[x+side*7.5,57,-970+s*5];
        b.rod([x,13.6,z],apex,1.75,0x8eb0c8);
        b.rod([x-side*.6,15,z+s*.9],[apex[0]-.6,57,apex[2]+s*.91],.21,jade);
        for(let j=0;j<5;j++)barrier(x+side*(j+.5)*1.5,21+j*8,-970+s*(9.73-j*1.05),2.78,8,2.6);
        for(let j=0;j<8;j++) {
          for(const sign of [-1,1]){
            const ax=side*(24+sign*(5+j*2.58));
            const h=28+j*3.75;
            const p=[x+side*7.5*(h-14)/43,h,z-s*5.25*(h-14)/43];
            b.rod([ax,17.5,z],p,.15,j%3===0?jade:0x86bad1);
          }
        }
        b.box(apex[0],57.9,apex[2],.56,.62,.54,ember);
        glow(apex[0],57.9,apex[2],ember);
      }
      b.box(x+side*7.5,56,-970,1.85,2.1,11.7,0x466983);
    }
    mount(b,'锦江 · 斜拉桥');
  }
  function streets() {
    const tile=streetTile(random);
    const groundMat=new THREE.MeshBasicMaterial({map:tile,vertexColors:true,side:THREE.DoubleSide});
    const treeMat=new THREE.MeshBasicMaterial({map:foliage(random),side:THREE.DoubleSide,alphaTest:.44,vertexColors:true});
    const pavement=canvasMap(512,512,(c,w,h)=>{
      c.fillStyle='#27344a';c.fillRect(0,0,w,h);
      for(let i=0;i<8;i++)for(let j=0;j<11;j++) {
        c.fillStyle='rgba(11,17,34,'+(.06+.32*random())+')';
        c.fillRect(i*64+1,j*51.2+1,63,50.2);
      }
      for(const x of [0,486]){
        const g=c.createRadialGradient(x,h*.5,0,x,h*.5,h*.64);
        g.addColorStop(0,'#ec8e4975');g.addColorStop(.35,'#e9863736');g.addColorStop(1,'#f1822500');
        c.fillStyle=g; c.fillRect(0,0,w,h);
      }
      for(const x of [31,39,467,475]){
        c.fillStyle='#d6ac7c54';c.fillRect(x,0,2,h);
      }
    });
    pavement.wrapT=THREE.RepeatWrapping;
    const walkMat=new THREE.MeshBasicMaterial({map:pavement,side:THREE.DoubleSide,vertexColors:true});
    const trees=new Batch(), shadows=new Batch();
    function footprint(x,z,r) {
      const y=Math.abs(x)<70.5?3.103:3.037;
      const l=r*1.2;
      shadows.quad([x-r,y,z-l],[x+r,y,z-l],[x+r,y,z+l],[x-r,y,z+l],0x060712);
      shadows.uv.push(0,0,1,0,1,1,0,1);
    }
    function tree(x,z,h){
      footprint(x,z,Math.min(h*.51,3.7));
      const a=random()*TAU;
      const half=h*(.38+.18*random());
      for(let i=0;i<3;i++){
        const dx=Math.cos(a+i*Math.PI/3)*half, dz=Math.sin(a+i*Math.PI/3)*half;
        trees.quad([x-dx,3+h,z-dz],[x+dx,3+h,z+dz],[x+dx,3,z+dz],[x-dx,3,z-dz],tint(0x98c6ec,.72+random()*.55),0xe1b475);
        trees.uv.push(0,1,1,1,1,0,0,0);
      }
    }
    for(const s of [-1,1]){
      const land=new Batch(), walk=new Batch();
      const far=-1850,near=670;
      land.quad([s*52,3,far],[s*1012,3,far],[s*1012,3,near],[s*52,3,near],0xffffff);
      const u=.15;
      land.uv.push(u,28,u+12,28,u+12,0,u,0);
      walk.quad([s*52,3.085,far],[s*70.15,3.085,far],[s*70.15,3.085,near],[s*52,3.085,near],0xffffff);
      walk.uv.push(0,105,1,105,1,0,0,0);
      mount(land,'市区路网',groundMat);
      mount(walk,'滨江步道',walkMat);
      for(let chunk=0;chunk<7;chunk++) {
        const b=new Batch(), start=far+360*chunk;
        b.box(s*52.9,.51,start+180,1.8,4.99,360,0x645045);
        b.box(s*52.6,2.9,start+180,2,.28,360,0xa77d62);
        b.box(s*51.63,2.76,start+180,.17,.14,360,honey);
        b.box(s*52.12,4.07,start+180,.22,.21,360,0xbc8963);
        b.box(s*52.12,3.54,start+180,.14,.12,360,0x754738);
        for(let z=start;z<start+359;z+=6){
          b.box(s*52.14,3.58,z,.29,1.13,.28,0x866351);
          if((z-start)%12===0) {
            b.box(s*51.91,1.13,z,.63,3.21,.67,0x77573e);
            b.box(s*51.57,1.87,z,.16,1.18,.28,cream);
            glow(s*51.36,1.84,z,tint(honey,.49));
          }
          if ((z-start)%24!==0) continue;
          const f=z+12;
          if([-1175,175,-95,-520,-970].some(t=>Math.abs(f-t)<15))continue;
          tree(s*57,f-4,6+random()*5);
          tree(s*68,f+4,8+random()*5);
          tree(s*67,f,6+random()*4);
          footprint(s*53.7,f,1.1);
          b.box(s*53.7,5.95,f,.17,5.85,.17,0x495060);
          b.box(s*53.7,3.65,f,.48,1.1,.48,0x5d5861);
          b.box(s*53.7,8.52,f,.54,1.19,.54,cream);
          b.box(s*53.7,9.15,f,.75,.16,.75,0x58423d);
          glow(s*53.53,8.55,f,honey);
          b.box(s*70.4,7.07,f,.14,8.13,.14,0x515a6a);
          b.rod([s*70.4,10.62,f],[s*72.88,11.93,f],.14,0x60768b);
          b.box(s*73.2,11.82,f,1.72,.21,.48,pearl);
          glow(s*73.2,11.77,f,tint(pearl,.4));
        }
        mount(b,'锦江 · 暖光河堤');
      }
      const urban=new Batch();
      for(let i=1;i<7;i++)for(let j=-19;j<=6;j++) {
        const x=s*(80+i*80), z=-5+90*j;
        if(i===2) continue;
        for(let k=0;k<3;k++){
          const X=x+s*(k===1?-9.4:9.4), Z=z+16+k*27;
          urban.box(X,7.04,Z,.15,8,.15,0x414d63);
          urban.box(X,11.05,Z,1.78,.16,.53,k%2===0?amber:pearl);
          glow(X,11.09,Z,tint(k%2===0?amber:pearl,.34));
          tree(X+(i===3?Math.sign(X-x)*2.3:0),Z+9,i===3?5+random()*2:5+random()*5.8);
        }
      }
      mount(urban,'环城街灯');
    }
    mount(trees,'沿岸香樟与街树',treeMat);
    const penumbra=canvasMap(128,128,(c,w,h)=>{
      const shade=c.createRadialGradient(64,64,0,64,64,64);
      for(const [r,alpha] of [[0,.85],[.085,.77],[.22,.42],[.54,.28],[1,0]])
        shade.addColorStop(r,'rgba(255,255,255,'+alpha+')');
      c.fillStyle=shade;c.fillRect(0,0,w,h);
    });
    const cast=new THREE.MeshBasicMaterial({vertexColors:true,map:penumbra,transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true});
    mount(shadows,'街树 · 接触阴影',cast);
  }
  function viaduct(){
    for(const s of [-1,1]){
      const b=new Batch(), X=s*240;
      structure(b,X,14.18,-575,19,2.36,2520,0x374155);
      b.box(X,15.39,-575,18.95,.095,2520,0x1b2334);
      b.box(X,15.77,-575,.43,.72,2520,0x777c88);
      for(const u of [-1,1]){
        b.box(X+u*8.28,15.465,-575,.12,.05,2520,0xa8a8ab);
        b.box(X+u*.73,15.465,-575,.12,.05,2520,0xc19f47);
        b.box(X+u*9.19,15.71,-575,.61,1.31,2520,0x556473);
        b.box(X+u*9.55,15.23,-575,.21,.2,2520,[.18,.47,1.18]);
        b.box(X+u*9.55,13.44,-575,.21,.21,2520,0x698493);
        for(let z=-1835;z<685;z+=9){
          const x=X+u*4.46;
          b.quad([x-.072,15.467,z],[x+.072,15.467,z],[x+.072,15.467,z+3.9],[x-.072,15.467,z+3.9],0x929395);
        }
        for(let z=-1782.5;z<680;z+=45) {
          const x=X+u*6;
          structure(b,x,8,z,1.26,10,2.03,0x414256);
          b.box(x,12.51,z,6.29,.97,2.93,0x5d6171);
          b.box(x+u*.66,8,z,.064,7,.38,[.076,.52,1.12]);
          b.box(X+u*9.23,18.53,z,.16,5.98,.18,0x595b6a);
          b.rod([X+u*9.23,21.3,z],[X+u*7.8,22.31,z],.15,0x9295a6);
          b.box(X+u*7.58,22.29,z,1.51,.14,.61,cream);
          glow(X+u*7.5,22.14,z,tint(honey,.77));
        }
      }
      mount(b,'城市高架');
    }
  }
  // An approaching pair of headlights, body and rear lights share a single
  // instance matrix. Front of each model is -Z.
  function traffic(){
    const body=new Batch();
    body.box(0,.58,0,1.83,.75,4.29,0x435369);
    body.box(0,.22,0,1.64,.28,4.06,0x131624);
    body.box(0,1.4,.09,1.48,.11,1.84,0x8293a3);
    for(const s of [-1,1]){
      const x=s*.91;
      body.quad([x,.97,-1.64],[x,.97,1.55],[s*.73,1.37,.99],[s*.73,1.37,-.81],0x111f32,0x35405c);
      body.box(s*.61,.71,-2.17,.54,.19,.081,[2.85,3.72,4.28]);
      body.box(s*.62,.73,2.17,.55,.21,.081,[4.31,.046,.002]);
      body.box(s*.89,.31,-1.35,.18,.52,.61,0x0c101d);
      body.box(s*.89,.31,1.39,.18,.52,.61,0x0c101d);
    }
    body.quad([-.91,.96,-1.64],[.91,.96,-1.64],[.73,1.38,-.81],[-.73,1.38,-.81],0x243445,0x627589);
    body.quad([.91,.96,1.55],[-.91,.96,1.55],[-.73,1.38,.99],[.73,1.38,.99],0x273448,0x485975);
    const lanes=[];
    function lane(x,z,y,len,count,v,bridge=false) {
      const seed=len*random();
      for(let j=0;j<count;j++)lanes.push({x,z,y,len,v,bridge,shift:seed+(j+random()*.65)*len/count});
    }
    for(const s of [-1,1]){
      for(const d of [-1,1]){
        lane(s*80+d*2,-575,3.02,2480,35,d*14);
        lane(s*80+d*5.8,-575,3.02,2480,27,d*10);
        lane(s*240+d*2.41,-575,15.5,2480,38,d*28);
        lane(s*240+d*6.45,-575,15.5,2480,34,d*23);
        for(const x of [160,320,400,480])lane(s*x+d*2.22,-575,3.02,2480,15,d*13);
      }
      for(const z of [-520,-970])for(const d of [1.85,5.47])lane(0,z,d*s,1270,17,s*(d>3?11:15),true);
    }
    const cars=new THREE.InstancedMesh(body.geometry(),opaque,lanes.length);
    cars.name='车流 · 川流不息'; cars.frustumCulled=false;
    cars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(cars);
    const paint=[new THREE.Color(.77,.84,1),new THREE.Color(1.62,1.74,1.68),new THREE.Color(.35,.38,.47),new THREE.Color(1.82,.43,.31),new THREE.Color(.54,.69,1.07)];
    // Headlight spill rides the same instance transforms as the nearby cars.
    const headlights=canvasMap(64,96,(c,w,h)=>{
      for(let i=0;i<2;i++){
        const x=i===0?20:44;
        const light=c.createRadialGradient(x,92,1,x,92,94);
        light.addColorStop(0,'#f8fcffbe');light.addColorStop(.33,'#daedff56');
        light.addColorStop(1,'#d5eeff00');
        c.fillStyle=light;
        c.beginPath();c.moveTo(x,92);c.lineTo(x-31,0);c.lineTo(x+31,0);c.fill();
      }
    });
    const spillMat=new THREE.MeshBasicMaterial({transparent:true,blending:THREE.AdditiveBlending,map:headlights,color:0x597da3,fog:false,depthWrite:false});
    const spill=new THREE.InstancedMesh(new THREE.PlaneGeometry(4.5,8.5).rotateX(-Math.PI*.5).translate(0,.125,-6.3),spillMat,lanes.length);
    spill.frustumCulled=false;spill.name='车灯投影';spill.instanceMatrix=cars.instanceMatrix;
    group.add(spill);
    const m = new THREE.Object3D();
    const lights = new THREE.BufferGeometry();
    const pos = new THREE.BufferAttribute(new Float32Array(lanes.length*6),3).setUsage(THREE.DynamicDrawUsage);
    const colors = [];
    for(let i=0;i<lanes.length;i++)colors.push(.46,.64,.82,1.17,.035,.005);
    lights.setAttribute('position',pos);
    lights.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    function update(t,observer) {
      let visible=0;
      for(let j=0;j<lanes.length;j++){
        const {x,z,y,len,v,bridge,shift}=lanes[j];
        const p=(shift+t*v+len*256)%len-len*.5, d=Math.sign(v);
        if(bridge){
          const a=profile(p,z), b=profile(p+d,z);
          m.position.set(a[0],a[1]+.04,a[2]+y);
          m.rotation.set(0,Math.atan2(-d,a[2]-b[2]),0,'YXZ');
          m.rotateX(Math.atan2(b[1]-a[1],Math.hypot(1,b[2]-a[2])));
        } else {
          m.position.set(x,y,z-p);
          m.rotation.set(0,d===1?0:Math.PI,0);
        }
        m.updateMatrix();
        // Beyond 215 m the projected body is smaller than the light scatter.
        // Preserve its two animated lights but drop the 140 body triangles.
        if(m.position.distanceToSquared(observer)<215*215) {
          cars.setColorAt(visible,paint[j%paint.length]);
          cars.setMatrixAt(visible++,m.matrix);
        }
        const e=m.matrix.elements;
        for(let k=0;k<2;k++) {
          const r=k===0?-2.56:2.59;
          pos.setXYZ(j*2+k,e[12]+e[8]*r,e[13]+e[9]*r+.69,e[14]+e[10]*r);
        }
      }
      cars.count=spill.count=visible;
      cars.instanceMatrix.needsUpdate=true;
      if(cars.instanceColor)cars.instanceColor.needsUpdate=true;
      pos.needsUpdate=true;
    }
    update(0,new THREE.Vector3(0,8,120));
    return {lights,update,spillMat};
  }
  // Tianfu pedestrian galleries. A pair of independent lift cores keeps
  // each deck supported even at the recessed facades of the taller towers.
  function skywalks(){
    const b=new Batch(),panes=new Batch(),led=new Batch(),pixels=[];
    const x=-320;
    for(const [z,y,neon,dir] of [[-860,14,[3.1,.16,.043],1],[-680,26,[.03,1.78,2.85],-1],[-410,22,[1.48,.14,3.28],1]]){
      barrier(x,y,z,48,4.13,7.36);
      b.box(x,y-1.75,z,48,.54,7.15,0x485269);
      b.box(x,y+1.72,z,48,.41,7.26,0x293650);
      b.box(x,y+1.98,z,48,.15,5.8,0x56647e);
      for(const s of [-1,1]){
        const X=x+s*15.85;
        structure(b,X,(y+5.25)/2,z,3.42,y-.75,7.14,0x263049);
        b.box(X,y+2.28,z,4.8,.39,8.2,0x64728a);
        b.box(X,y+2.52,z,4.96,.12,8.37,neon);
        b.box(X-s*1.75,(y+1.63)/2,z,.13,y-4.4,3.97,0x344266);
        for(const sign of [-1,1]){
          b.box(X-s*1.8,(y+1.63)/2,z+sign*2.06,.13,y-4.4,.13,neon);
          b.rod([X,y-6.1,z+sign*2.7],[X-s*3.7,y-1.91,z+sign*2.7],.43,0x73879a);
          b.rod([X-s*.27,y-6.1,z+sign*2.94],[X-s*3.95,y-1.91,z+sign*2.94],.095,neon);
          glow(X-s*1.97,y-3,z+sign*2.09,tint(neon,.42));
        }
        const f=z+s*3.55;
        for(let j=-8;j<8;j++){
          const u=x+j*3;
          panes.quad([u,y+1.54,f],[u+3,y+1.54,f],[u+3,y-1.52,f],[u,y-1.52,f],0x254058,0x82bfd6);
          b.box(u,y,f,.105,3.24,.14,0x7f99ad);
          const h=j%2===0?1.55:-1.55;
          b.rod([u,y-h,f+s*.05],[u+3,y+h,f+s*.05],.155,0x9ab2c6);
          if(j%2===0)b.box(u+1.5,y+1.46,z+s*2.63,2.58,.11,.23,pearl);
        }
        // A central illuminated direction marker, with a smaller diverging
        // chevron at the entrance to the violet shortcut.
        b.box(x,y,f+s*.14,7,2.73,.19,0x14253d);
        for(const k of [-1,0,1])for(const v of [-1,1]){
          const d=z===-410&&k===1?-1:dir;
          b.rod([x+k*2.05+v*.87,y-d*.52,f+s*.33],[x+k*2.05,y+d*.53,f+s*.33],.26,d===dir?neon:[2.4,.08,1.55]);
        }
        glow(x,y,f+s*.51,tint(neon,.38));
        for(const h of [-1.76,1.78]) {
          const Y=y+h,F=f+s*.113;
          for(let i=-24;i<24;i++) {
            const X=x+i;
            pixels.push([led.p.length/3,neon,Math.abs(i+.5),h]);
            led.quad([X,Y+.115,F],[X+.91,Y+.115,F],[X+.91,Y-.115,F],[X,Y-.115,F],neon);
          }
          for(let i=-12;i<=12;i+=6)glow(x+i,Y,F+s*.08,tint(neon,.29));
        }
        // Slightly lifted eaves echo the roofline of the covered bridge.
        for(const v of [-1,1]){
          b.rod([x+v*9,y+1.97,f],[x+v*16,y+2.12,f+s*.27],.19,neon);
          b.rod([x+v*16,y+2.12,f+s*.27],[x+v*19,y+2.96,f+s*.84],.16,neon);
        }
        b.box(x,y-2.03,z+s*2.64,48,.08,.17,neon);
      }
    }
    mount(b,'天府街 · 空中连廊');
    mount(panes,'彩釉玻璃',new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true,opacity:.54,depthWrite:false,forceSinglePass:true}));
    const attr=mount(led,'天府街 · 霓虹导向').geometry.attributes.color;
    attr.setUsage(THREE.DynamicDrawUsage);
    return (t,cam)=>{
      if(Math.abs(cam.position.x-x)>450)return;
      for(const [n,c,d,h] of pixels){
        const gain=.19+1.21*Math.pow(.5+.5*Math.cos(d*.71+t*5.83+h*.66),4);
        for(let k=n;k<n+4;k++)attr.setXYZ(k,c[0]*gain,c[1]*gain,c[2]*gain);
      }
      attr.needsUpdate=true;
    };
  }
  const updateWalks=skywalks();
  streets();
  anshun();
  otherBridges();
  viaduct();
  const cars=traffic();
  const halo=canvasMap(96,96,(c,w,h)=>{
    const gradient=c.createRadialGradient(48,48,0,48,48,48);
    for(const [r,a] of [[0,1],[.08,.79],[.18,.39],[.42,.102],[.78,.024],[1,0]])gradient.addColorStop(r,'rgba(255,255,255,'+a+')');
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
  });
  function sparks(geo,size){
    const mat=new THREE.PointsMaterial({map:halo,vertexColors:true,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,size});
    const points=new THREE.Points(geo,mat);
    points.name='都市光晕'; points.frustumCulled=false;
    group.add(points);
    return mat;
  }
  const glows=new THREE.BufferGeometry();
  glows.setAttribute('position',new THREE.Float32BufferAttribute(glowP,3));
  glows.setAttribute('color',new THREE.Float32BufferAttribute(glowC,3));
  const lamps=sparks(glows,10.7), headlights=sparks(cars.lights,7.1);
  let tick=-1, lastWeather;
  return {
    update(t,dt,camera,weather) {
      stone.clock.value=t;
      updateWalks(t,camera);
      for(const {geometry,lod} of detail) {
        const d=geometry.boundingBox.distanceToPoint(camera.position);
        geometry.setDrawRange(0,lod[d>405?0:d>165?1:2]);
      }
      if(t!==tick) {
        cars.update(t,camera.position);
        tick=t;
      }
      if(weather!==lastWeather) {
        lamps.opacity=weather==='mist'?.58:weather==='rain'?.95:.79;
        headlights.size=weather==='rain'?10:7.1;
        cars.spillMat.opacity=weather==='rain'?.93:.52;
        lastWeather=weather;
      }
    }
  };
}
