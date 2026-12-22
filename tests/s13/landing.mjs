import {chromium} from 'playwright';
import {AxeBuilder} from '@axe-core/playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const url=process.argv[2]||'http://127.0.0.1:5362/';
const dir='.taste-skill/landing';await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
try{
const context=await browser.newContext({reducedMotion:'reduce'}); const page=await context.newPage();
const errors=[];page.on('pageerror',error=>errors.push(error.message));
await page.goto(url);await page.getByTestId('product-hero').waitFor();await page.evaluate(()=>document.fonts.ready);
for(const width of [1440,1280,1024,768,390,320]){
await page.setViewportSize({width,height:900});await page.evaluate(()=>document.querySelector('.hero-picture img').decode());
await page.screenshot({path:`${dir}/landing-${width}.png`,fullPage:true});
assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
if(width===1440||width===390){const axe=await new AxeBuilder({page}).analyze();console.log(width,axe.violations.map(v=>[v.id,v.nodes.map(n=>n.target.join(' ')).join(',')]));assert.equal(axe.violations.length,0)}
}
const toggle=page.locator('.menu-toggle');await toggle.click();await page.keyboard.press('Escape');assert.equal(await toggle.getAttribute('aria-expanded'),'false');
await page.getByText('Khám phá tính năng').click();await page.getByRole('tab').first().focus();await page.keyboard.press('End');assert.equal(await page.getByRole('tab',{selected:true}).innerText(),'Toán học');
for(const tab of await page.getByRole('tab').all()){await tab.click();await page.locator('[role=tabpanel] img').evaluate(img=>img.decode())}
for(const s of await page.locator('summary').all()){await s.click();assert.ok(await s.evaluate(el=>el.parentElement.open))}
await page.locator('.hero .site-button').click();await page.locator('#lesson-title').waitFor();assert.deepEqual(errors,[]);console.log('Landing checks passed');
}finally{await browser.close()}
