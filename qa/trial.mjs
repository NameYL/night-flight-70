export async function run({test,ctx,page,key,click,mode,wait,snap,bench,assert}){
 const input=page.keyboard
 const go=async(weather)=>{
   await click('weather');await click('weather-'+weather)
 }
 await click('settings')
 await page.locator('[data-tab=keys]').click();await page.locator('[data-bind=roll]').click()
 await key('b')
 assert.equal(await page.evaluate(()=>nf.keys.roll),'KeyB')
 await snap('keys');await click('defaults');await key('Escape')
 await go('mist');await click('free');await input.down('w');await wait(500)
 await bench('morning mist',90);await snap('mist');await input.up('w')
 await key('Escape');await click('menu');await go('dusk');await click('control');await click('acro')
 await click('free');await input.down('Space');await wait(800);await input.up('Space')
 await input.down('d');await wait(420);await input.up('d');await snap('inverted')
 await key('f');await wait(250);await snap('reset')
 await key('Escape');await click('menu');await click('control');await click('arcade')
 await go('rain');await click('free');await input.down('w');await wait(380)
 await bench('rain',105);await snap('rain');await input.up('w')
 await key('Escape');await click('menu');await go('clear')
 await click('training');await click('school-basic')
 await input.down('w');await wait(1000);await snap('training')
 await page.waitForFunction(()=>nf.flight.passed>=3,null,{timeout:9200})
 await input.down('Shift');await wait(250);await input.up('Shift');await key('r')
 await mode('training');await snap('learned');await input.up('w');await click('menu')
 await page.setViewportSize({width:390,height:844});await wait(550);await snap('portrait')
 await page.setViewportSize({width:852,height:393});await wait(550);await snap('landscape')
 await page.setViewportSize({width:1440,height:900});await wait(360);await snap('menu')
}
