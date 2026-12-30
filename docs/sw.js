(function worker(version,files){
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
})('302f0b4f5ce6c4939902',{"index.html":"sha256-Qj+DdqKfReouW5F4k6GzJnqDn2D1jjHIiJagpZNeY4w=","manifest.webmanifest":"sha256-89/TWbMOUHAvcZOhI67KBbQ9qheZD9JELQ3xmcy0wkg=","nf70-192.png":"sha256-i+DZqyCJeotu7wCkPIZdvmxle3ruWc8C2hhbMC6Q0HM=","nf70-512.png":"sha256-N4D5o3Y2RPmsFCQwxMIEWZ4nuhjjHr0cWFs1ByaqWK8=","apple-touch-icon.png":"sha256-6p0xT9l7FprrVrr/oZhjb0nmu/PEESpV0sDbK5UFhPk=","nf70-maskable.png":"sha256-SS7bpaaaItJsaXVbcvjhcpeHwcU8oK624jVqzCFTWJw="})
