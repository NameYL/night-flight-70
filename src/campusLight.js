import * as T from 'three'

// Static campus geometry shares a directionally lit depth atlas. Build once
// on the GPU, never read it back, and rebuild it after a WebGL context loss.
// Moving train cars and pilots receive the light without baking their poses.
export const shadowGLSL=`
uniform highp sampler2DShadow occluders;
uniform mat4 lightSpace;
uniform vec2 shadowStep;
uniform vec3 key;
uniform float dusk,wet,dawn,air;
uniform sampler2D grain,streets,canopy;
uniform vec4 parcel;
uniform vec3 mist;
float shadowAt(vec3 p,vec3 n){
 vec3 proj=(lightSpace*vec4(p+n*shadowStep.y,1.)).xyz;
 vec3 u=proj*.5+.5;
 if(any(lessThan(u,vec3(.002)))||any(greaterThan(u,vec3(.998))))return 1.;
 u.z-=.000075;
 vec2 v=vec2(shadowStep.x)*vec2(.33,.77);
 float s=texture(occluders,u+vec3(v,0.))+texture(occluders,u-vec3(v,0.));
 s+=texture(occluders,u+vec3(-v.y,v.x,0.))+texture(occluders,u+vec3(v.y,-v.x,0.));
 return s*.25;
}
float rnd(vec2 p){
 vec3 a=fract(p.xyx*vec3(.213,.153,.121));
 a+=dot(a,a.yzx+19.19);
 return fract((a.x+a.y)*a.z);
}
vec3 fogged(vec3 c,float d){
 return mix(c,mist,1.-exp(-air*air*d*d));
}
// The denser basin layer thins above the tree line. The terrain and
// the trees rooted in it use the same continuous optical depth.
vec3 highFog(vec3 c,float d,float y){
 float altitude=smoothstep(19.,135.,.74*y+.26*cameraPosition.y);
 float density=air*(1.-altitude*(.135+.172*dawn));
 float rim=smoothstep(80.,250.,d)*altitude;
 vec3 veil=mist*mix(vec3(1.),vec3(.91,.951,1.043),rim);
 return mix(c,veil,1.-exp(-density*density*d*d));
}
vec3 firmament(vec3 r){
 float horizon=exp(-abs(r.y)*6.);
 float sun=max(0.,dot(r,normalize(vec3(-.267,.128,-1.))));
 vec3 sky=mix(vec3(.025,.066,.17),vec3(.32,.195,.31),dusk)+dawn*vec3(.16,.19,.26);
 sky+=mix(vec3(.144,.121,.24),vec3(.78,.341,.18),dusk)*horizon;
 sky+=vec3(1.1,.32,.087)*pow(sun,12.)*dusk;
 return sky*(1.-wet*.47);
}
vec4 field(vec3 p){
 return texture2D(streets,(p.xz+parcel.xy)*parcel.zw);
}
vec3 irradiance(vec3 p,vec3 n,float s,vec4 l){
 float hemi=.47+.53*n.y;
 vec3 ambient=mix(vec3(.093,.081,.12),vec3(.231,.298,.47),hemi);
 ambient*=.82+.67*dusk+.93*dawn;
 float ground=1.-smoothstep(.2,7.,p.y);
 float ao=1.-l.a*ground*.78;
 vec3 keyLight=mix(vec3(.24,.32,.47),vec3(1.17,.646,.31),dusk);
 keyLight=mix(keyLight,vec3(.62,.65,.74),dawn);
 float h=max(.0,dot(key,n));
 vec3 light=ambient*(.85+.15*s)*ao + keyLight*h*(.11+.89*s)*(1.-.68*wet-.37*dawn);
 // Soft bounce keeps undercrofts readable. Low light pools carry their
 // actual hue onto stone, tree trunks, benches, and glazed entrances.
 float w=.035+.35*max(0.,dot(n,vec3(.4,.18,.79)));
 light+=vec3(.51,.39,.32)*(.46+dusk)*w*ao;
 light+=l.rgb*(.14+.86*ground)*(1.45-.64*dusk-.48*dawn);
 return light;
}
`

// A tileable data texture with independent octaves, instead of a noisy
// screen-space overlay. Mips keep the tarmac stable on long low passes.
function textureNoise(){
 const N=512
 let seed=810077
 const bytes=new Uint8Array(N*N*4)
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>24}
 const tile=new Uint8Array(128*128)
 for(let i=0;i<tile.length;i++)tile[i]=rand()
 function wave(x,y,k){
   const a=x/k,b=y/k,i=a|0,j=b|0
   const ax=a-i,ay=b-j,dx=ax*ax*(3-2*ax),dy=ay*ay*(3-2*ay)
   const row=j%128*128,next=(j+1)%128*128,u=i%128,v=(i+1)%128
   return (tile[row+u]*(1-dx)+tile[row+v]*dx)*(1-dy)+(tile[next+u]*(1-dx)+tile[next+v]*dx)*dy
 }
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const i=(y*N+x)*4
   bytes[i]=rand()
   bytes[i+1]=.64*wave(x,y,4)+.36*wave(x+27,y+14,2)
   bytes[i+2]=.68*wave(x*.25,y*.25,4)+.32*wave(x,y,4)
   bytes[i+3]=rand()
 }
 const t=new T.DataTexture(bytes,N,N)
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
 t.generateMipmaps=true;t.needsUpdate=true
 return t
}
function fieldMap(k,parcel){
 const width=928,height=1040
 parcel.set(width/2,height/2+(k.id==='xipu'?175:85),1/width,1/height)
 const data=new Uint8Array(width*height*4)
 const col=new T.Color()
 for(const [x,z,w,d,color,power] of k.spots){
   const u=x+parcel.x,v=z+parcel.y,rx=Math.max(1.5,.56*w),ry=Math.max(1.5,.56*d)
   const left=Math.max(0,Math.floor(u-rx)),right=Math.min(width,Math.ceil(u+rx))
   const top=Math.max(0,Math.floor(v-ry)),end=Math.min(height,Math.ceil(v+ry))
   const shade=color===null
   if(!shade)col.set(color).multiplyScalar(power*267)
   for(let j=top;j<end;j++){
     const t=((j+.5-v)/ry)**2
     for(let i=left;i<right;i++){
       const factor=1-t-((i+.5-u)/rx)**2
       if(factor<=0)continue
       const a=factor*factor*factor,n=(j*width+i)*4
       if(shade)data[n+3]=Math.min(238,data[n+3]+a*power*193)
       else{
         data[n]=Math.min(255,data[n]+a*col.r)
         data[n+1]=Math.min(255,data[n+1]+a*col.g)
         data[n+2]=Math.min(255,data[n+2]+a*col.b)
       }
     }
   }
 }
 k.spots.length=0
 const t=new T.DataTexture(data,width,height)
 t.minFilter=T.LinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
 return t
}

// One packed height sample per square metre is enough to keep showers,
// windblown leaves and wet reflections out of the interior. It is built
// from this map's static geometry and disposed with it.
function coverMap(k,parcel){
 const W=Math.round(1/parcel.z),H=Math.round(1/parcel.w),data=new Uint8Array(W*H)
 for(const [x,y,z,w,h,d,kind] of k.solids){
   if(kind==='tree'||w*d<3.1||y+h*.5<1.2)continue
   const top=Math.min(255,Math.round((y+h*.5)*2))
   const x0=Math.max(0,Math.floor(x-w*.5+parcel.x+.25))
   const x1=Math.min(W,Math.ceil(x+w*.5+parcel.x-.25))
   const z0=Math.max(0,Math.floor(z-d*.5+parcel.y+.25))
   const z1=Math.min(H,Math.ceil(z+d*.5+parcel.y-.25))
   for(let j=z0;j<z1;j++){
      const row=W*j
      for(let i=x0;i<x1;i++)data[row+i]=Math.max(top,data[row+i])
   }
 }
 const t=new T.DataTexture(data,W,H,T.RedFormat)
 t.needsUpdate=true
 return t
}

export function lightRig(k){
 const S=k.scene.fog
 const u={key:{value:new T.Vector3(-.63,.81,-.74).normalize()},dusk:{value:0},dawn:{value:0},wet:{value:0},air:{value:S.density},mist:{value:S.color},
   grain:{value:textureNoise()},parcel:{value:new T.Vector4()},streets:{value:null},canopy:{value:null},
   occluders:{value:null},shadowStep:{value:new T.Vector2()},lightSpace:{value:new T.Matrix4()},time:{value:0}}
 const center=new T.Vector3(0,4,k.id==='xipu'?-173:-85)
 const span=k.id==='xipu'?545:484
 const light=new T.OrthographicCamera(-span,span,span*.77,-span*.77,10,1990)
 light.position.copy(center).addScaledVector(u.key.value,1000)
 light.lookAt(center);light.updateMatrixWorld()
 u.lightSpace.value.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
 let target,element,dirty=true
 const onRestore=()=>{dirty=true}
 const materials=new Map()
 function getDepth(map){
   if(materials.has(map))return materials.get(map)
   const d=new T.MeshDepthMaterial({side:T.DoubleSide,map,alphaTest:map ? .45 : 0,colorWrite:false})
   materials.set(map,d)
   return d
 }
 k.spots=[]
 return {
   u,
   finish(){
     u.streets.value=fieldMap(k,u.parcel.value)
     u.canopy.value=coverMap(k,u.parcel.value)
   },
   update(t,weather,sky){
     u.time.value=t
     u.dusk.value=sky?.dusk??+(weather==='dusk')
     u.dawn.value=sky?.mist??+(weather==='mist')
     u.wet.value=sky?.rain??+(weather==='rain')
     u.air.value=S.density
   },
   prepare(cine){
     if(!dirty)return
     const r=cine.r
     if(!target){
       const n=Math.min(r.capabilities.maxTextureSize,cine.grade==='low'?1536:cine.handheld?2048:4096)
       const shadow=new T.DepthTexture(n,n,T.UnsignedIntType)
       shadow.minFilter=shadow.magFilter=T.LinearFilter
       shadow.compareFunction=T.LessEqualCompare
       target=new T.WebGLRenderTarget(n,n,{depthTexture:shadow,format:T.RedFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
       u.occluders.value=shadow
       u.shadowStep.value.set(1/n,1.02*span*2/n)
       element=r.domElement
       element.addEventListener('webglcontextrestored',onRestore)
     }
     k.tiles?.reset()
     const old=r.getRenderTarget(),list=[]
     k.group.traverse(obj=>{
        if(!obj.isMesh&&!obj.isPoints&&!obj.isLine)return
        const m=obj.material
        list.push([obj,obj.visible,m])
        if(!obj.isMesh||!obj.visible||obj.parent===k.train||obj.userData.noBake||m.transparent||m===k.materials.light||m===k.materials.glass||(m.map&&!m.alphaTest)){
          obj.visible=false;return
        }
        obj.material=getDepth(m.alphaTest?m.map:null)
     })
     try{
       r.setRenderTarget(target)
       r.render(k.group,light)
       dirty=false
     }finally{
       r.setRenderTarget(old)
       for(const [obj,visible,m] of list){obj.material=m;obj.visible=visible}
     }
   },
   dispose(){
     element?.removeEventListener('webglcontextrestored',onRestore)
     for(const mat of materials.values())mat.dispose()
     target?.dispose()
     u.grain.value.dispose();u.streets.value?.dispose();u.canopy.value?.dispose()
   }
 }
}
