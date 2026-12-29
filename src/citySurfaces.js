import * as THREE from 'three';

// Every block and facade is seeded independently so an art change to one block
// cannot move the rest of the city or invalidate a recorded flight.
export function randomStream(seed) {
  return () => {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function canvas(size) {
  const el = document.createElement('canvas');
  el.width = el.height = size;
  return el.getContext('2d', {alpha:false});
}

function texture(ctx) {
  const tex = new THREE.CanvasTexture(ctx.canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

// 16 facade families in one atlas, 16 storeys and 16 bays per tile.
// Each interior is built from walls, suspended lights, blinds, partitions,
// furniture silhouettes and window frames. A mip pyramid filters them at speed.
function storefronts() {
  const c = canvas(2048), r = randomStream(0x903713);
  const rect = (x,y,w,h,col) => { c.fillStyle=col; c.fillRect(x,y,w,h); };
  const dark = ['#0f1930','#172742','#122042','#15213a','#202545','#142441'];
  const gold = ['#f49b5b','#f6c48a','#ffd5a5','#ffdfa7','#ffe1bf'];
  const cold = ['#63ceff','#9cacfe','#c8e7ff','#97ddee','#dfedfc'];
  const violet = ['#d992ff','#ee92dc','#9c99fc','#ffbbcb','#d3b9ff'];
  const muted = ['#435775','#7b808a','#615352','#50506b','#2d486b'];
  const neutral = ['#d6d5ce','#a2aaba','#868d9c','#e8dccf','#5a6b8f'];
  const retail = ['#ffd690','#f26f41','#ffe6a6','#ffe9bb','#9cc5d8'];
  const pick = a => a[(a.length*r())|0];
  for(let i=0;i<16;i++) {
    const x0=(i%4)*512,y0=1536-512*(i>>2);
    rect(x0,y0,512,512,'#11192a');
    for(let j=0;j<16;j++) {
      const y=y0+j*32, sector=r(), floorDim=r()<.2;
      const palette = (i===12||i===13) ? retail : i===6||i===11 ? violet : (i===1||i===5||i===8||i===10||i===15) ? gold :
        (i===0||i===2||i===4||i===11) ? cold : sector>.5?neutral:gold;
      const hotel = i===5||i===6||i===10||i===14, glass = i<5||i===8||i===9;
      const hop = r()>.5 ? 4:3;
      let rowLit=0, ceiling, color;
      for(let k=0;k<16;k++) {
        const x=x0+32*k;
        if(i===7) { // plant-room louvres
          rect(x,y,31,31,pick(dark));
          for(let a=2;a<31;a+=5) rect(x+1,y+a,29,2,'#344359');
          continue;
        }
        if(i===3) { // panel joints on service decks
          rect(x,y,31,31,pick(dark));
          rect(x,y,31,1,'#304461');
          if(r()>.85) rect(x+4,y+6,11,8,'#12192a');
          continue;
        }
        const bx=hotel?6:i===2?3:1, by=hotel?5:glass?2:3;
        const w=32-bx*2,h=32-by*2-(hotel?3:glass?6:1);
        if((k%hop===0)||hotel) {
          rowLit=r();
          color=pick(palette);
          ceiling=r();
        }
        const lit = (i===12||i===13)?rowLit<.82:
                   i===11?rowLit<.44:i===14?rowLit<.22:
                   (i===8||i===9)?(rowLit<.53&&sector>.24):
                   rowLit<(floorDim?.15:hotel?.47:.39);
        const bright = lit&&r()>.11;
        rect(x,y,31,31,hotel?'#344159':i===9?'#172b4b':'#243455');
        rect(x+bx-1,y+by-1,w+2,h+2,'#0b1122');
        if(glass) {
          rect(x+1,y+27,30,3,'#101f39');
          rect(x+1,y+26,30,1,'#435475');
        }
        rect(x+bx,y+by,w,h,bright?color:lit?pick(muted):pick(dark));
        if(bright) {
          rect(x+bx,y+by,w,h*.27,'rgba(67,24,22,.35)');
          rect(x+bx,y+by+h*.27,w,h*.57,'rgba(0,5,22,.15)');
          rect(x+bx,y+by+h*.66,w,h*.34,'rgba(0,5,22,.37)');
          if (ceiling<.81) rect(x+bx+3,y+by+3,w-6,1.6,'#fff8da');
          for(let a=0;a<2;a++) {
            const ht=2+Math.floor(r()*h*.33);
            rect(x+bx+Math.floor(r()*(w-6)),y+by+h-ht,3+r()*4,ht,'rgba(0,7,23,.64)');
          }
          const blind = Math.floor(r()*r()*h);
          rect(x+bx,y+by,w,blind,'rgba(15,26,58,.51)');
          for(let b=1;b<blind;b+=3) rect(x+bx,y+b+by,w,1,'rgba(10,20,41,.35)');
          if(hotel||r()<.23) rect(x+bx,y+by,w*.31,h,'rgba(8,12,28,.5)');
        } else if(r()>.58) rect(x+bx,y+by,w,h*.24,'#293a59');
        rect(x+15,y+by,1.5,h,'rgba(5,13,29,.82)');
        rect(x,y,1,32,i===2||i===10?'#6386af':'#10162b');
        if(i===4) rect(x+1,y,1.5,32,'#61bcde');
        if(i===8) rect(x,y+30,32,1.4,'#e3b783');
        if(i===13) rect(x,y+1,32,2,'#fc6e46');
        if(i===15) rect(x+1,y,1.6,32,'#fcb577');
      }
    }
  }
  return texture(c);
}

// Originals for enamel shop signs and architectural LED displays.
// Left half: 8 marquees. Right half: 8 portrait signs.
function signs() {
  const c=canvas(2048);
  const font='"PingFang SC","Noto Sans CJK SC","Microsoft YaHei",sans-serif';
  const mk=[
    ['锦 江 剧 场','JINJIANG   /   THEATRE','#ffbe73','#c92923'],
    ['夜 航  70','NIGHT FLIGHT    •    70','#a5fdff','#1353b8'],
    ['山 水 之 间','WESTERN   HILLS   ·   成都','#ffdfc4','#8c3733'],
    ['蓉 城 百 货','RONGCHENG     24 / 7','#ffe1aa','#b31c38'],
    ['蜀 锦','SILK   OF   SHU','#ffa0bd','#8c1d5f'],
    ['东 门 码 头','DONGMEN    WHARF','#9affd7','#035467'],
    ['蜀 都 饭 店','SHUDU    HOTEL','#ffffd4','#bb450b'],
    ['锦 江 里','JINJIANG    QUARTER','#fff2c4','#133f82']
  ];
  const upright=['火锅','夜航','茶馆','锦江','蜀锦','成都','叁叁玖','西岭'];
  const write=(str,x,y,size,color,shadow)=>{
    c.shadowBlur=shadow; c.shadowColor=color; c.fillStyle=color;
    c.textAlign='center'; c.textBaseline='middle'; c.font='800 '+size+'px '+font;
    c.fillText(str,x,y); c.shadowBlur=0;
  };
  for(let j=0;j<8;j++) {
    const [han,eng,col,bg]=mk[j];
    for(const vertical of [false,true]) {
      const x=vertical?1024+(j%4)*256:0,y=vertical?Math.floor(j/4)*1024:j*256;
      const w=vertical?256:1024,h=vertical?1024:256;
      c.save(); c.translate(x,y); c.beginPath(); c.rect(0,0,w,h); c.clip();
      const g=c.createLinearGradient(0,0,w,h);
      g.addColorStop(0,bg);g.addColorStop(.53,'#0d1733');g.addColorStop(1,bg);
      c.fillStyle=g; c.fillRect(0,0,w,h);
      c.strokeStyle=col; c.lineWidth=4; c.strokeRect(13,13,w-26,h-26);
      c.globalAlpha=.33; c.lineWidth=2;
      for(let k=0;k<9;k++) {
        c.beginPath(); c.arc(w*.1,h*.9,24+k*13,0,Math.PI*2); c.stroke();
        c.beginPath(); c.arc(w*.9,h*.1,24+k*13,0,Math.PI*2); c.stroke();
      }
      c.globalAlpha=1;
      if(!vertical) {
        write(han,512,104,133,col,14); write(eng,512,205,34,col,6);
      } else {
        const n=upright[j].length;
        for(let k=0;k<n;k++) write(upright[j][k],128,512+(k-(n-1)*.5)*226,176,col,21);
        write('蓉  /  0'+(j+1),128,904,30,col,6);
      }
      c.restore();
    }
  }
  return texture(c);
}

export function makeMaterial() {
  const uniforms = THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
  uniforms.faces = {value:storefronts()};
  uniforms.signs = {value:signs()};
  uniforms.t = {value:0};
  uniforms.sky = {value:new THREE.Color(0x4c6192)};
  uniforms.haze = {value:0};
  return new THREE.ShaderMaterial({
    name:'Jinjiang facades', uniforms, fog:true,
    vertexShader:`
      #include <fog_pars_vertex>
      attribute vec3 tint;
      attribute float style;
      varying vec3 vPos;
      varying vec3 vNormal;
      varying vec3 vTint;
      varying vec2 vST;
      varying float vStyle;
      void main(){
        vPos=position;
        vNormal=normal;
        vTint=tint;
        vST=uv;
        vStyle=style;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        #include <fog_vertex>
        #ifdef USE_FOG
          // Above the river inversion the air is clearer. This preserves
          // readable silhouettes on the far skyline without lifting the quay.
          vFogDepth *= mix(1.,.73,smoothstep(26.,162.,position.y));
        #endif
        gl_Position=projectionMatrix*mvPosition;
      }
    `,
    fragmentShader:`
      #include <fog_pars_fragment>
      uniform sampler2D faces;
      uniform sampler2D signs;
      uniform float t;
      uniform vec3 sky;
      uniform float haze;
      varying vec3 vPos;
      varying vec3 vNormal;
      varying vec3 vTint;
      varying vec2 vST;
      varying float vStyle;
      void main(){
        vec3 eye=normalize(cameraPosition-vPos);
        vec3 N=normalize(vNormal);
        float facing=abs(dot(eye,N));
        float bevel=.83+.12*N.z-.09*N.x;
        float level=smoothstep(5.,84.,vPos.y);
        float index=floor(vStyle+.5);
        vec3 col=vTint;
        if(index>=0. && index<16.) {
          vec2 cell=vec2(mod(index,4.),floor(index*.25));
          vec2 tile=(cell+fract(vST))*.25;
          col *= textureGrad(faces,tile,dFdx(vST)*.25,dFdy(vST)*.25).rgb;
          vec3 ray=reflect(-eye,N);
          float fres=pow(1.-min(facing,1.),3.);
          float mask=1.-smoothstep(.025,.38,max(max(col.x,col.y),col.z));
          float street=1.-smoothstep(3.,36.,vPos.y);
          vec3 refl=sky*(.035+level*.13+fres*.22)*(.5+clamp(ray.y,0.,1.));
          refl+=vec3(.070,.023,.014)*street;
          col=col*bevel*(1.+(1.-mask)*.42) + mask*refl*(.60+haze);
          col*=.72+.28*smoothstep(2.5,14.,vPos.y);
        } else if(index==16.) {
          col *= texture2D(signs,vST).rgb;
          float scan=sin(vPos.y*28.);
          col *= 1. + .07*scan*(1.-smoothstep(.02,.10,fwidth(vPos.y)))
              + .16*pow(max(sin((vPos.x+vPos.z)*.15+vPos.y*.21-t*1.2),0.),10.);
        } else if(index==-2.) {
          // Aircraft obstacle light and antenna strobes.
          col *= .32+1.7*smoothstep(.75,.95,sin(t*4.5+vPos.y*.024));
        } else if(index==-3.) {
          // Chaser on the steel shaft.
          col *= .75+.94*smoothstep(.78,.99,sin(.104*vPos.y-t*1.8));
        } else if(index==-4.) {
          // Twin towers' pixel curtain. Two interference waves sweep
          // the fins, with a narrow champagne crest over indigo glass.
          float arg=vPos.y*.051+vPos.x*.036+t*.39;
          float pulse=sin(arg+sin(vPos.z*.071-vPos.y*.022-t*.55)*1.48);
          vec2 led=abs(fract(vST)-.5);
          vec2 aa=min(fwidth(vST),vec2(.48));
          vec2 strip=1.-smoothstep(vec2(.17,.39)-aa,vec2(.17,.39)+aa,led);
          float brightness=1.24*strip.x*strip.y+.18;
          vec3 wave=mix(vec3(.009,.018,.18),vec3(.012,.46,1.62),.50+.5*pulse);
          wave=mix(wave,vec3(2.4,.88,.29),smoothstep(.54,.94,pulse));
          float silk=abs(sin(arg*.96+sin(vPos.z*.071-vPos.y*.024-t*.55)*1.4)-.77);
          wave+=vec3(2.4,1.4,.65)*(1.-smoothstep(.02,.086,silk));
          col=brightness*wave+sky*(.09+.13*(1.-facing));
        } else if(index==-5.) {
          col *= bevel*.9+N.y*.15;
          col += sky*.045;
        }
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `
  });
}
