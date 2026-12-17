import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve,extname,sep } from 'node:path';
import assert from 'node:assert/strict';
const base=resolve('.');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg'};
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');const f=resolve(base,'.'+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname)));if(!f.startsWith(base+sep))throw Error('invalid path');const bytes=await readFile(f);res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream'});res.end(bytes)}catch{res.writeHead(404);res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const [width,height] of [[320,568],[360,800],[390,844],[430,932],[768,1024],[844,390]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:\/\//,r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.goto(url,{waitUntil:'load'});
  await page.waitForFunction(()=>document.documentElement.dataset.heroTyping==='complete',{},{timeout:4000});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true,'overflow '+width);
  const layout=await page.evaluate(()=>{
   const rect=s=>document.querySelector(s).getBoundingClientRect();
   const top=rect('.splash-orange'),portrait=rect('.hero-person'),intro=rect('.orange-intro'),title=rect('.hero-word'),name=rect('.splash-name'),copy=rect('.right-copy'),social=rect('.hero-social-rail'),credential=rect('.right-credential');
   return {compactOrange:innerWidth>560||top.height<=391,portraitInside:portrait.left>=top.left-1&&portrait.right<=top.right+1&&portrait.bottom<=top.bottom+1,copyAfter:copy.top>=top.bottom-1,socialAfter:social.top>=copy.bottom-1,credentialAfter:credential.top>=social.bottom-1,titleBeforeIntro:title.bottom<=intro.top+1,introBeforeName:intro.bottom<=name.top+2,icons:[...document.querySelectorAll('.hero-social-rail .rail-link')].every(x=>x.getBoundingClientRect().width>=43&&x.getBoundingClientRect().height>=43)};
  });
  for(const [k,v] of Object.entries(layout))assert.equal(v,true,k+' '+width);
  const menu=page.locator('.site-header .menu-toggle');await menu.click();assert.equal(await menu.getAttribute('aria-expanded'),'true');assert.equal(await page.locator('.nav-list').isVisible(),true);await menu.click();assert.equal(await menu.getAttribute('aria-expanded'),'false');
  assert.equal(await page.locator('.selected-feature,.selected-project').count(),8);
  assert.equal(await page.locator('.motion-gallery-tools').isVisible(),false);
  const card=page.locator('.motion-id');await card.scrollIntoViewIfNeeded();await card.tap();assert.equal(await card.getAttribute('aria-pressed'),'true');
  assert.deepEqual(errors,[]);await page.close();console.log('Mobile geometry, touch and navigation passed:',width,height);
 }
 for(const width of [320,390,768]){
  const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true});
  await page.route(/^https?:\/\//,r=>r.request().url().startsWith(url)?r.continue():r.abort());
  for(const path of ['projects.html','experience.html','certificates.html','services.html','skills.html','contact.html','privacy.html']){
   await page.goto(url+path,{waitUntil:'load'});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true,path+' overflow '+width);
  }await page.close();console.log('Secondary pages fit:',width);
 }
}finally{if(browser)await browser.close();server.close()}
