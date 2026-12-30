import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {deflateSync} from 'node:zlib'

// 3× supersampled artwork, free of fonts, external images and native addons.
const W=1536,S=W/512
const rgb=n=>[n>>16,(n>>8)&255,n&255]
function artwork(maskable){
 const data=new Uint8ClampedArray(W*W*3)
 for(let j=0,i=0;j<W;j++){
   const y=j/S
   for(let k=0;k<W;k++){
     const x=k/S
     const sky=Math.max(0,1-((x-178)/465)**2-((y-201)/314)**2)**2
     const dusk=Math.max(0,1-((x-438)/354)**2-((y-337)/242)**2)**2
     const horizon=Math.max(0,1-Math.abs(y-373)/84)**2
     data[i++]=4+9*sky+68*dusk+14*horizon
     data[i++]=10+38*sky+8*dusk+30*horizon
     data[i++]=29+67*sky+75*dusk+53*horizon
   }
 }
 // Even-odd scanlines leave an aperture in the zero. Apply the maskable
 // safe zone to the mark only, keeping the skyline full bleed.
 function paint(paths,top,bottom=top,alpha=1){
   const a=rgb(top),b=rgb(bottom),edges=[]
   let min=Infinity,max=-Infinity
   for(const path of paths){
     let [x0,y0]=path.at(-1)
     for(const [x,y] of path){
       min=Math.min(min,y*S);max=Math.max(max,y*S)
       if(y0!==y)edges.push([x0*S,y0*S,y*S,(x-x0)/(y-y0)])
       x0=x;y0=y
     }
   }
   for(let y=Math.max(0,Math.ceil(min));y<Math.min(W,max);y++){
     const xs=[]
     for(const [x,y1,y2,m] of edges)if((y1<=y)!==(y2<=y))xs.push(x+(y-y1)*m)
     xs.sort((p,q)=>p-q)
     const t=(y-min)/(max-min)
     const c=a.map((v,k)=>(v+(b[k]-v)*t)*alpha)
     for(let k=0;k<xs.length;k+=2){
       const x0=Math.max(0,Math.ceil(xs[k])),x1=Math.min(W,Math.ceil(xs[k+1]))
       for(let i=(y*W+x0)*3;i<(y*W+x1)*3;i+=3){
         data[i]=data[i]*(1-alpha)+c[0]
         data[i+1]=data[i+1]*(1-alpha)+c[1]
         data[i+2]=data[i+2]*(1-alpha)+c[2]
       }
     }
   }
 }
 const shape=(p,...ink)=>paint([p],...ink)
 const rect=(x,y,w,h,...ink)=>shape([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],...ink)
 shape([[0,0],[182,0],[0,309]],0x195c9e,0x0c1937,.32)
 shape([[512,0],[512,315],[367,388]],0x162b64,0x4e4294,.4)
 for(const [x,w,h,ink] of [[53,9,242,0x37dcff],[78,3,307,0x39d1ff],[536,4,280,0x657ff6],[560,17,369,0xbb70ff]]){
   shape([[x,0],[x+w,0],[x+w-h*.46,h],[x-h*.46,h]],ink,0x1a2364,.65)
 }
 // A slim TV tower, twin crowns and river lights frame the flight number.
 const city=0x08132d
 for(const [x,y,w] of [[0,321,17],[18,354,14],[34,339,24],[60,307,13],[74,361,21],[93,353,29],[120,333,15],[343,343,42],[386,313,22],[410,365,30],[437,345,25],[475,340,21],[498,320,15]]){
   rect(x,y,w,390-y,city)
   rect(x,y,w,1.4,0x76dffe,0x5d9eff,.8)
   for(let j=y+7;j<380;j+=9)rect(x+3,j,w*.34,2,0x729bf4,0x306ab1,.55)
 }
 for(const [x,y] of [[9,262],[31,249]]){
   shape([[x,y+10],[x+16,y],[x+16,359],[x,359]],0x10366b,city)
   shape([[x,y+10],[x+16,y],[x+16,y+4],[x+2,y+12],[x+2,337],[x,337]],0x69e3ff,0x234d98)
 }
 shape([[459,378],[468,258],[471,183],[474,258],[483,378]],0xff9add,city)
 shape([[456,249],[461,244],[482,244],[486,249],[480,266],[462,266]],0xfa8dea,0x572565)
 rect(457,249,28,3,0xffdbed)
 rect(469.5,186,3,16,0xffb1db)
 rect(0,383,512,129,0x0a1630,0x050a1d)
 for(const [x,w,b,ink] of [[-42,54,148,0x009cef],[94,7,194,0x50c0ff],[212,16,245,0x207dff],[381,11,308,0xff4797],[490,54,359,0x7022f3]]){
   shape([[x,512],[x+w,512],[b+3,384],[b,384]],0x0b1c40,ink,.57)
 }
 for(const [x,y,w] of [[14,389,130],[359,394,154],[25,402,73],[378,412,108],[0,418,47]]){
   rect(x,y,w,2,0x97d9ff,0x5a88fc,.46)
 }
 const scale=maskable ? .81 : 1
 function mark(paths,dx,dy,s,slant=0){
   return paths.map(path=>path.map(([x,y])=>[
     256+(dx-256+(x-slant*y)*s)*scale,256+(dy-256+y*s)*scale
   ]))
 }
 const label=mark([
   [[0,3],[104,3],[104,29],[58,119],[18,119],[67,32],[0,32]],
   [[134,3],[194,3],[208,18],[208,103],[192,119],[124,119],[110,104],[110,21]],
   [[151,30],[170,30],[173,34],[173,87],[168,92],[151,92],[146,87],[146,35]]
 ],99,202,1.69,.205)
 const wing=mark([
   [[0,5],[16,5],[26,18],[42,1],[54,1],[28,32],[22,32]],
   [[1,16],[10,16],[22,32],[13,32]],
   [[24,4],[34,4],[27,12],[21,4]]
 ],149,65,3.98)
 const drop=(paths,amount)=>paths.map(path=>path.map(([x,y])=>[x,y+amount*scale]))
 for(const mark of [label,wing]){
   paint(drop(mark,15),0x040722,0x030616,.75)
   paint(drop(mark,7),mark===wing?0x5085ce:0xcf6f0f)
 }
 paint(label,0xfff578,0xffbf07)
 paint(wing,0xffffff,0x9beaff)
 return data
}

function chunk(name,bytes){
 const buf=Buffer.alloc(bytes.length+12)
 buf.writeUInt32BE(bytes.length,0);buf.write(name,4);bytes.copy(buf,8)
 let crc=0xffffffff
 for(const octet of buf.subarray(4,-4)){
   crc^=octet
   for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
 }
 buf.writeUInt32BE((~crc)>>>0,buf.length-4)
 return buf
}
function png(pixels,size){
 const raw=Buffer.alloc((size*3+1)*size)
 const at=x=>Math.round(x*W/size)
 let p=0
 for(let y=0;y<size;y++){
   raw[p++]=1 // PNG Sub filter
   const y0=at(y),y1=at(y+1),prev=[0,0,0]
   for(let x=0;x<size;x++){
     const x0=at(x),x1=at(x+1),count=(x1-x0)*(y1-y0)
     const sum=[0,0,0]
     for(let j=y0;j<y1;j++)for(let i=(j*W+x0)*3;i<(j*W+x1)*3;i+=3){
       sum[0]+=pixels[i];sum[1]+=pixels[i+1];sum[2]+=pixels[i+2]
     }
     for(let k=0;k<3;k++){
       const v=Math.round(sum[k]/count);raw[p++]=v-prev[k];prev[k]=v
     }
   }
 }
 const header=Buffer.alloc(13)
 header.writeUInt32BE(size,0);header.writeUInt32BE(size,4);header[8]=8;header[9]=2
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))])
}

// Serialized into sw.js. The app shell is one HTML document. Fetching a
// route never mutates a known-good snapshot; only a full install can replace it.
function worker(version,files){
 const scope=self.registration.scope
 const namespace='nf70:'+new URL(scope).pathname+':'
 const cacheName=namespace+version
 const entries=Object.entries(files).map(([file,integrity])=>
   new Request(scope+file,{cache:'no-store',credentials:'omit',redirect:'error',integrity}))
 const home=scope+'index.html'
 let pending
 function install(){
   // Cache.addAll commits the entire batch or nothing. Subresource integrity
   // keeps a half-propagated Pages deploy from replacing a playable version.
   return pending??=caches.open(cacheName).then(c=>c.addAll(entries)).finally(()=>{pending=null})
 }
 self.addEventListener('install',event=>event.waitUntil(install().then(()=>self.skipWaiting())))
 self.addEventListener('activate',event=>event.waitUntil((async()=>{
   const obsolete=(await caches.keys()).filter(k=>k.startsWith(namespace)&&k!==cacheName)
   await Promise.all(obsolete.map(k=>caches.delete(k)))
   await self.clients.claim()
 })()))
 async function recover(){
   // Some browsers evict Cache Storage independently of the registration.
   const keys=await (await caches.open(cacheName)).keys()
   if(keys.length<entries.length)await install()
 }
 async function navigate(){
   if(self.navigator.onLine!==false){
     const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),4500)
     try{
       const response=await fetch(home,{cache:'no-cache',redirect:'error',signal:abort.signal})
       if(response.status===200&&response.headers.get('content-type')?.includes('text/html')){
         // Check the complete body, including the end of the single-file bundle,
         // before accepting a slow, interrupted or captive-portal response.
         const body=await response.clone().arrayBuffer()
         const text=new TextDecoder()
         if(text.decode(body.slice(0,4096)).includes('NIGHT FLIGHT 70')&&
             text.decode(body.slice(-128)).includes('</html>'))return response
       }
     }catch{/* An offline launch uses the previous complete install. */}
     finally{clearTimeout(timer)}
   }
   return await caches.match(home,{cacheName})||fetch(home,{redirect:'error'})
 }
 self.addEventListener('fetch',event=>{
   const req=event.request
   if(req.method!=='GET'||!req.url.startsWith(scope))return
   const url=new URL(req.url),path=url.origin+url.pathname
   if(req.mode==='navigate'&&(path===scope||path===home)){
     event.respondWith(navigate())
     event.waitUntil(recover().catch(()=>{}))
   }else if(req.url!==home&&entries.some(item=>item.url===req.url)){
     event.respondWith(caches.match(req.url,{cacheName}).then(hit=>hit||fetch(req)))
   }
 })
}

const sha256=value=>createHash('sha256').update(value)
export function writeWebApp(dir,body){
 const full=artwork(false)
 const manifest={
   name:'夜航 70 · NIGHT FLIGHT 70',short_name:'夜航 70',lang:'zh-Hans',
   description:'夜幕下的成都 FPV 穿越机。70 秒竞速、分段练习与自由飞行。',
   id:'./',start_url:'./',scope:'./',display:'standalone',categories:['games'],
   background_color:'#080e1d',theme_color:'#080e1d',
   icons:[
     {src:'nf70-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
     {src:'nf70-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
     {src:'nf70-maskable.png',sizes:'512x512',type:'image/png',purpose:'maskable'}
   ]
 }
 const assets={
   'manifest.webmanifest':JSON.stringify(manifest,null,2)+'\n',
   'nf70-192.png':png(full,192),'nf70-512.png':png(full,512),
   'apple-touch-icon.png':png(full,180),'nf70-maskable.png':png(artwork(true),512)
 }
 mkdirSync(dir,{recursive:true})
 for(const [name,content] of Object.entries(assets))writeFileSync(join(dir,name),content)
 const hashes={}
 for(const [name,content] of Object.entries({'index.html':body,...assets})){
   hashes[name]='sha256-'+sha256(content).digest('base64')
 }
 const runtime=worker.toString(),files=JSON.stringify(hashes)
 const version=sha256(runtime+files).digest('hex').slice(0,20)
 writeFileSync(join(dir,'sw.js'),"("+runtime+")('"+version+"',"+files+")\n")
}
