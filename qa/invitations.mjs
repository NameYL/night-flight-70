// Changing the URL fragment must never cancel a race, overwrite an edit or hide a key prompt.
import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {blueprints,routeLink} from '../src/blueprint.js'
import assert from 'node:assert/strict'
const dir=process.argv[2]||'.tools/invitations'
mkdirSync(dir,{recursive:true})
const {page,ctx}=await launch(undefined,{offline:true})
const base=pathToFileURL(resolve('game/NightFlight70.html')).href
const errors=[],checks=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))})
const hit=id=>page.locator('[data-action="'+id+'"]:visible').first().click({timeout:5000})
const ready=()=>page.waitForFunction(()=>window.nf?.world?.cine?.frames>6)
const hash=async s=>{await page.evaluate(h=>location.hash=h,s);await page.waitForTimeout(160)}
const expect=async(mode,dialog='')=>{
 assert.deepEqual(await page.evaluate(()=>[nf.mode,nf.ui.dialog]),[mode,dialog])
 assert.equal(await page.evaluate(()=>nf.world.cine.r.getContext().getError()),0)
}
const check=m=>{console.log('pass',m);checks.push(m)}
const shot=name=>page.screenshot({path:dir+'/'+name+'.jpg',quality:93})
try{
 await page.goto(base+'#qa');await ready()
 await page.evaluate(()=>{sessionStorage.clear();localStorage.clear()});await page.reload();await ready()
 await hit('race');await hash('#fly/sky/dusk/arcade/8473');await expect('count')
 await hit('pause');await hit('menu');await page.waitForTimeout(190);await expect('menu','invite')
 assert.equal(await page.evaluate(()=>nf.guest.score),8473)
 await hit('back')
 check('Accept a new invite after a running countdown and pause, without interrupting either')
 await hit('settings')
 await page.locator('[data-tab="keys"]').click()
 await page.locator('[data-bind]').first().click()
 await hash('#fly/lantern/rain/acro/1961')
 assert.ok(await page.evaluate(()=>nf.ui.binding))
 await page.keyboard.press('Escape');await hit('back')
 await page.waitForTimeout(180);await expect('menu','invite')
 assert.deepEqual(await page.evaluate(()=>[nf.guest.course,nf.guest.score,nf.ui.binding]),['lantern',1961,null])
 await hit('back')
 check('Deferred invite during keyboard remapping')
 const link=i=>new URL(routeLink(blueprints[i],7231)).hash
 await hash(link(0));await expect('workshop')
 await page.locator('#draftName').fill('朋友的航线')
 await page.locator('#draftName').blur()
 const draft=await page.evaluate(()=>nf.workshop.code)
 await hash(link(2));await expect('workshop','replacePlan');await shot('keep')
 await page.keyboard.press('Escape');await expect('workshop')
 assert.equal(await page.evaluate(()=>nf.workshop.code),draft)
 await hash('qa');await page.reload();await ready();await hit('daily');await hit('make-list');await hit('make-resume')
 await expect('workshop')
 assert.equal(await page.evaluate(()=>nf.workshop.code),draft)
 check('Unfinished work survives same-tab link, cancel and reload')
 await hit('make-exit');await hit('make-sample3');await expect('menu','replacePlan')
 await hit('make-cancel');await expect('menu','worklist')
 await hit('make-resume')
 await hash(link(1));await hit('make-replace');await expect('workshop')
 assert.deepEqual(await page.evaluate(()=>[nf.workshop.plan.name,nf.workshop.target]),[blueprints[1].name,7231])
 check('Explicit confirmation required to replace a draft with a template or a friend’s course')
 await hash('#fly/undertow/clear/arcade/68734');await expect('workshop');await hit('make-exit')
 await page.waitForTimeout(130);await expect('menu','invite')
 assert.equal(await page.evaluate(()=>nf.guest.score),68734)
 await hit('back')
 await hit('race');await hash(link(1));await hash('#run/invalid');await hit('pause');await hit('menu')
 await page.waitForTimeout(130);await expect('menu')
 check('Opening a later malformed link clears an obsolete invitation')
 assert.deepEqual(errors,[])
}catch(e){
 await shot('failed');errors.push(e.message);throw e
}finally{
 writeFileSync(dir+'/test.json',JSON.stringify({checks,errors},null,2)+'\n')
 await ctx.close()
}
