import { chromium } from 'playwright';
import fs from 'node:fs/promises';
const root = '.swarm/report';
const url = 'http://127.0.0.1:4179/';
await fs.mkdir(`${root}/screenshots`, {recursive:true});
await fs.mkdir(`${root}/videos`, {recursive:true});
const browser = await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const resume=process.argv.includes('--resume');
const evidence = resume ? JSON.parse(await fs.readFile(`${root}/evidence.json`,'utf8')) : {capturedAt:new Date().toISOString(),browser:browser.version(),errors:[],sections:[],checks:[],videos:[]};
const watch = page => {page.on('pageerror', e=>evidence.errors.push(String(e))); page.on('requestfailed', r=>evidence.errors.push(`${r.url()}: ${r.failure()?.errorText}`));};
const pause = (page, ms)=>page.waitForTimeout(ms);
async function ready(page) {await page.evaluate(()=>document.fonts.ready); await pause(page,3500);}
async function settled(page,id) {await page.waitForFunction(id=>document.querySelector('.sec.is-active')?.id===id,id); await pause(page,3500);}
async function sweep(page,x1,y1,x2,y2,duration=3000) {await page.mouse.move(x1,y1); const n=40; for(let i=1;i<=n;i++){await page.mouse.move(x1+(x2-x1)*i/n,y1+(y2-y1)*i/n,{steps:3});await pause(page,duration/n);}}
async function shot(page,name,extra={}) {await page.screenshot({path:`${root}/screenshots/${name}.png`,...extra});}
try {
 if(!resume){
 const desktop=await browser.newContext({viewport:{width:1440,height:900},permissions:['clipboard-read','clipboard-write'],recordVideo:{dir:`${root}/videos`,size:{width:1440,height:900}}});
 const page=await desktop.newPage();watch(page);const start=Date.now();
 await page.goto(url);await ready(page);await pause(page,2000);
 const head=await page.locator('#home .sec-headline').boundingBox();
 await sweep(page,head.x,head.y+head.height/2,head.x+head.width*.85,head.y+head.height/2,4500);
 await shot(page,'desktop-magnet-mid-swirl');await page.mouse.move(1400,850,{steps:30});await pause(page,3000);
 const box=await page.locator('#home .diagram-slot').boundingBox();
 await sweep(page,box.x+20,box.y+box.height/2,box.x+box.width-20,box.y+box.height/2,5000);await pause(page,1500);
 await page.locator('.topbar-nav a[href="#work"]').click();await pause(page,400);await shot(page,'desktop-mid-dissolve');await settled(page,'work');
 await page.mouse.move(1300,700,{steps:30});await pause(page,2000);await page.mouse.wheel(0,700);await settled(page,'sre-govcloud');await pause(page,3000);
 await page.mouse.wheel(0,700);await settled(page,'sre-mesh');await pause(page,3000);
 await page.locator('.topbar-nav a[href="#work"]').click();await settled(page,'work');
 await page.locator('#work a[href="#codesnap"]').click();await settled(page,'codesnap');
 await page.locator('#codesnap .pill').hover();await pause(page,2000);await shot(page,'desktop-button-hover');
 await page.locator('.topbar-nav a[href="#contact"]').click();await settled(page,'contact');
 await page.locator('#contact [data-action="copy-email"]').click();await pause(page,1000);
 const copied=await page.locator('#contact [data-action="copy-email"]').innerText();const clipboard=await page.evaluate(()=>navigator.clipboard.readText());
 evidence.checks.push({check:'clipboard success',label:copied,clipboard,pass:copied.includes('Copied')&&clipboard==='maanavdamaraju@gmail.com'});
 await shot(page,'desktop-copy-email');await page.mouse.move(1350,800,{steps:40});
 await pause(page,Math.max(2000,68000-(Date.now()-start)));
 const video=page.video();await desktop.close();await video.saveAs(`${root}/videos/desktop-walkthrough.webm`);await video.delete();
 evidence.videos.push({file:'desktop-walkthrough.webm',wallSeconds:(Date.now()-start)/1000});console.log('desktop video complete');
 const phone=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,recordVideo:{dir:`${root}/videos`,size:{width:390,height:844}}});
 const mobile=await phone.newPage();watch(mobile);const phoneStart=Date.now();await mobile.goto(url);await ready(mobile);await pause(mobile,2000);
 const cdp=await phone.newCDPSession(mobile);
 async function drag(x1,y1,x2,y2){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x1,y:y1}]});for(let i=1;i<=25;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x1+(x2-x1)*i/25,y:y1+(y2-y1)*i/25}]});await pause(mobile,45);}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 await drag(70,190,310,190);await pause(mobile,1800);
 await mobile.locator('#home .pill').tap();await settled(mobile,'work');
 await mobile.locator('.topbar-menu-btn').tap();await pause(mobile,1000);await shot(mobile,'phone-menu');
 await mobile.locator('#mobile-nav-sheet a[data-sheet-section="sre-govcloud"]').tap();await settled(mobile,'sre-govcloud');
 const card=await mobile.locator('#sre-govcloud .cards').boundingBox();await drag(330,card.y+60,70,card.y+60);await pause(mobile,Math.max(1500,22000-(Date.now()-phoneStart)));
 const phoneVideo=mobile.video();await phone.close();await phoneVideo.saveAs(`${root}/videos/phone-walkthrough.webm`);await phoneVideo.delete();evidence.videos.push({file:'phone-walkthrough.webm',wallSeconds:(Date.now()-phoneStart)/1000});console.log('phone video complete');
 }
 for(const [name,viewport] of [['desktop',{width:1440,height:900}],['phone',{width:390,height:844}]]) {
  const context=await browser.newContext({viewport,hasTouch:name==='phone',isMobile:name==='phone',deviceScaleFactor:1});const p=await context.newPage();watch(p);await p.goto(url);await ready(p);
  const sections=await p.locator('.sec').evaluateAll(els=>els.map(e=>({id:e.id,title:e.querySelector('.sec-headline').textContent})));
  if(!evidence.sections.length)evidence.sections=sections;
  for(const sec of sections){if(resume&&evidence.checks.some(c=>c.check==='section layout'&&c.viewport===name&&c.id===sec.id))continue;await p.evaluate(id=>location.hash=id,sec.id);await settled(p,sec.id);await p.mouse.move(viewport.width-2,viewport.height-2);await pause(p,300);await shot(p,`${name}-${sec.id}`);
   evidence.checks.push(await p.locator(`#${sec.id}`).evaluate((s,name)=>{const b=s.querySelector('.pill')?.getBoundingClientRect();const copy=s.querySelector('.sec-copy');return {check:'section layout',viewport:name,id:s.id,copyOverflow:copy.scrollHeight>copy.clientHeight+1,buttonInViewport:!b||(b.top>=0&&b.bottom<=innerHeight)};},name));console.log(`captured ${name}-${sec.id}`);
  }
  await p.goto(`${url}?debug=sample#sre-govcloud`);await ready(p);evidence.checks.push({check:'debug overlay',viewport:name,pass:await p.locator('#sample-debug-overlay').count()===1});await shot(p,`${name}-debug-sample`);
  await context.close();
  const reduced=await browser.newContext({viewport,reducedMotion:'reduce'});const r=await reduced.newPage();await r.goto(`${url}#sre-govcloud`);await ready(r);await shot(r,`${name}-reduced-motion`);await reduced.close();
  const nojs=await browser.newContext({viewport,javaScriptEnabled:false});const n=await nojs.newPage();await n.goto(url);await pause(n,2000);await shot(n,`${name}-no-js`);evidence.checks.push({check:'no JS visible sections',viewport:name,count:await n.locator('.sec:visible').count()});await nojs.close();
 }
} finally {await fs.writeFile(`${root}/evidence.json`,JSON.stringify(evidence,null,2));await browser.close();}
