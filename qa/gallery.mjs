import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {ctx,page}=await launch()
try{
 await ctx.setOffline(true)
 await page.goto(pathToFileURL(resolve('reports/index.html')).href)
 for(const button of await page.locator('nav button').all()){
  await button.click()
  await page.evaluate(async()=>{await Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode()}))})
  const row=await page.evaluate(()=>[document.querySelector('.picked').textContent,document.getElementById('before').naturalWidth,document.getElementById('after').naturalWidth])
  assert(row[1]>0&&row[2]>0);console.log(row)
 }
 await page.locator('input').fill('32')
 assert.equal(await page.locator('#handle').evaluate(el=>el.style.left),'32%')
 await page.locator('header a').click()
 await page.waitForSelector('#home:visible')
 console.log('Gallery and game launch PASS')
}finally{await ctx.close()}
