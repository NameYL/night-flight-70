import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {mkdirSync} from 'node:fs'
const tmp=resolve('.tools/tmp')
mkdirSync(tmp,{recursive:true})
process.env.TMPDIR=tmp
export async function launch(viewport={width:1440,height:900},{throughput=false,...options}={}){
const ctx=await chromium.launchPersistentContext(resolve('.tools',/^[-\w]+$/.test(process.env.NF_PROFILE||'')?process.env.NF_PROFILE:'chrome'),{
  executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless:true,viewport,acceptDownloads:true,downloadsPath:tmp,
  env:{...process.env,TMPDIR:tmp,HOME:resolve('.tools')},
  args:['--enable-gpu','--use-angle=metal','--disable-crash-reporter','--disable-crashpad','--no-first-run','--disable-sync','--disable-background-networking','--disable-component-update','--no-default-browser-check','--disable-default-apps','--no-pings','--disable-domain-reliability','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--mute-audio',...(throughput?['--disable-frame-rate-limit','--disable-gpu-vsync']:[])],...options
})
const page=ctx.pages()[0]||await ctx.newPage()
page.on('pageerror',e=>console.error('Page error:',e))
page.on('console',m=>{if(m.type()!=='debug') console.log(m.type(),m.text().slice(0,2000))})
return {page,ctx}
}
