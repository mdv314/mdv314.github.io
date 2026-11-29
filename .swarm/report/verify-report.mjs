import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
const base=path.resolve('.swarm/report');
const browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const checks=[];
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 await page.goto('http://127.0.0.1:4179/');await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(3500);
 const bounds=await page.locator('#home .sec-headline').evaluate(el=>{const r=document.createRange();r.selectNodeContents(el);const b=r.getBoundingClientRect();return{x:b.x,y:b.y,width:b.width,height:b.height}});
 await page.mouse.move(bounds.x+bounds.width*.5,bounds.y+bounds.height*.5,{steps:40});await page.waitForTimeout(800);
 await page.screenshot({path:`${base}/screenshots/desktop-headline-swirl.png`});
 await page.goto(`file://${base}/index.html`);await page.waitForTimeout(500);
 const missing=await page.locator('[src],a[href]').evaluateAll(els=>els.map(el=>el.getAttribute('src')||el.getAttribute('href')).filter(x=>x&&!x.startsWith('#')&&!x.startsWith('http')));
 for(const link of missing){await fs.access(path.join(base,link));}
 checks.push({check:'all relative assets and links exist',count:missing.length,pass:true});
 await page.screenshot({path:`${base}/report-desktop.png`});
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:`${base}/report-phone.png`});
 checks.push({check:'phone report width',pass:await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)});
 for(const video of await page.locator('video').all()) {await video.evaluate(async v=>{v.load();await new Promise((resolve,reject)=>{v.onloadedmetadata=resolve;v.onerror=()=>reject(Error('video failed'));setTimeout(()=>reject(Error('video metadata timeout')),10000)})});checks.push(await video.evaluate(v=>({check:'video metadata',source:v.querySelector('source').getAttribute('src'),duration:v.duration,width:v.videoWidth,height:v.videoHeight})));}
 await fs.writeFile(`${base}/report-validation.json`,JSON.stringify(checks,null,2));console.log(checks);
}finally{await browser.close()}
