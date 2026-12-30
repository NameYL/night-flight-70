// Each renderer generation owns its own GL handles and 'dispose' listeners.
// Remove them while the context is lost, before Three creates a fresh set on
// restoration. The CPU geometry, textures, canvases and game state stay alive.
export function releaseGraphics(world){
 const {cine:c,hero}=world,geometries=new Set(),materials=new Set(),textures=new Set()
 const material=m=>{
   if(!m||materials.has(m))return
   materials.add(m)
   for(const v of Object.values(m))if(v?.isTexture)textures.add(v)
   if(m.uniforms)for(const param of Object.values(m.uniforms)){
      const v=param?.value
      if(v?.isTexture)textures.add(v)
      if(Array.isArray(v))for(const item of v)if(item?.isTexture)textures.add(item)
   }
 }
 const gather=node=>{
   if(node.geometry)geometries.add(node.geometry)
   if(node.isInstancedMesh)node.dispose()
   if(Array.isArray(node.material))node.material.forEach(material)
   else if(node.material)material(node.material)
 }
 for(const tree of [c.scene,hero.scene,c.post])tree.traverse(gather)
 for(const m of [c.filter,c.final,c.defocus,c.measure])material(m)
 for(const surface of [c.buffer,c.mirror,...c.blur,...c.eyes])surface.dispose()
 for(const m of materials)m.dispose()
 for(const geometry of geometries)geometry.dispose()
 for(const tex of textures)if(!tex.isRenderTargetTexture&&!tex.isDepthTexture)tex.dispose()
 c.meterTime=null;c.glassTime=null
}
