// The downloaded HTML must stay completely self-contained. Avoid even creating
// URL-bearing elements outside the published app or its loopback test server.
export function enableOffline(){
 const {origin,hostname,protocol,pathname}=location
 const local=['localhost','127.0.0.1','[::1]'].includes(hostname)&&['http:','https:'].includes(protocol)
 if(!local&&origin!=='https://nameyl.github.io')return
 const scope='/night-flight-70/'
 if(pathname!==scope&&pathname!==scope+'index.html')return
 if(document.querySelector('link[rel="manifest"]'))return
 for(const [rel,path,sizes] of [
   ['manifest','manifest.webmanifest'],
   ['apple-touch-icon','apple-touch-icon.png','180x180'],
   ['icon','nf70-192.png','192x192']
 ]){
   const link=document.createElement('link')
   link.rel=rel;link.href=scope+path
   if(sizes){link.sizes=sizes;link.type='image/png'}
   document.head.append(link)
 }
 try{
   if(!isSecureContext||!navigator.serviceWorker)return
   navigator.serviceWorker.register(scope+'sw.js',{scope,updateViaCache:'none'}).then(registration=>{
     // A new worker switches the next launch to the new version. An active
     // run is never reloaded, even if an update arrives during the last lap.
     const update=()=>registration.update().catch(()=>{})
     if(navigator.onLine&&registration.active&&!registration.installing)update()
     addEventListener('online',update)
   }).catch(()=>{})
 }catch{/* Storage restrictions must not prevent playing the online game. */}
}
