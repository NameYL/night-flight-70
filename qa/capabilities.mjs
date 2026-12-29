import {launch} from './browser.mjs'
const {page,ctx}=await launch()
console.log(await page.evaluate(()=>{
 const c=document.createElement('canvas'),gl=c.getContext('webgl2')
 if(!gl)return 'No WebGL'
 const ext=gl.getExtension('WEBGL_debug_renderer_info')
 return [gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),navigator.hardwareConcurrency,navigator.userAgent]
}))
await ctx.close()
