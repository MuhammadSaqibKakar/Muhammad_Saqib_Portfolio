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
   const credentialClear=innerWidth>=700
     ? credential.left>=Math.max(copy.right,social.right)-1 && credential.top>=top.bottom-1 && credential.bottom<=social.bottom+1
     : credential.top>=social.bottom-1;
   return {compactOrange:innerWidth>560||top.height<=391,portraitInside:portrait.left>=top.left-1&&portrait.right<=top.right+1&&portrait.bottom<=top.bottom+1,copyAfter:copy.top>=top.bottom-1,socialAfter:social.top>=copy.bottom-1,credentialClear,titleBeforeIntro:title.bottom<=intro.top+1,introBeforeName:intro.bottom<=name.top+2,icons:[...document.querySelectorAll('.hero-social-rail .rail-link')].every(x=>x.getBoundingClientRect().width>=43&&x.getBoundingClientRect().height>=43)};
  });
  for(const [k,v] of Object.entries(layout))assert.equal(v,true,k+' '+width);
  const menu=page.locator('.site-header .menu-toggle');await menu.click();assert.equal(await menu.getAttribute('aria-expanded'),'true');assert.equal(await page.locator('.nav-list').isVisible(),true);await menu.click();assert.equal(await menu.getAttribute('aria-expanded'),'false');
  await menu.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  assert.equal(await page.locator('.nav-list a').first().evaluate(el=>el===document.activeElement),true,'menu tab order '+width);
  await page.keyboard.press('Escape');
  assert.equal(await menu.getAttribute('aria-expanded'),'false');
  assert.equal(await menu.evaluate(el=>el===document.activeElement),true,'menu focus return '+width);
  assert.equal(await page.locator('.selected-feature,.selected-project').count(),8);
  assert.equal(await page.locator('.motion-gallery-tools').isVisible(),false);
  const card=page.locator('.motion-id');await card.scrollIntoViewIfNeeded();await card.tap();assert.equal(await card.getAttribute('aria-pressed'),'true');
  assert.deepEqual(errors,[]);await page.close();console.log('Mobile geometry, touch and navigation passed:',width,height);
 }
 // Resize a single page through the phone/tablet and laptop menu breakpoints.
 const sizes=[[320,568],[360,800],[375,667],[390,844],[412,915],[430,932],[560,780],
  [561,780],[699,1024],[700,1024],[768,1024],[820,1180],[844,390],[900,600],[980,660],
  [981,660],[1024,768],[1120,750],[1121,750],[1280,720],[1366,768],[1380,820],
  [1381,820],[1440,900],[1536,864],[1920,1080]];
 const responsive=await browser.newPage({reducedMotion:'reduce'});
 await responsive.route(/^https?:\/\//,r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await responsive.goto(url,{waitUntil:'load'});
 await responsive.locator('.hero-person').evaluate(img=>img.decode());
 for(const [width,height] of sizes){
  await responsive.setViewportSize({width,height});
  const issues=await responsive.evaluate(()=>{
   const problems=[];
   const box=sel=>document.querySelector(sel).getBoundingClientRect();
   const intersects=(a,b)=>a.left<b.right-1 && b.left<a.right-1 && a.top<b.bottom-1 && b.top<a.bottom-1;
   if(document.documentElement.scrollWidth>innerWidth+1)problems.push('horizontal scroll');
   const header=box('.site-header'), title=box('.hero-word-window'), intro=box('.orange-intro'), name=box('.splash-name');
   const copy=box('.right-copy'), social=box('.hero-social-rail'), credential=box('.right-credential');
   if(intersects(header,title)||intersects(intro,title)||intersects(intro,name))problems.push('hero text collision');
   if(intersects(social,credential)||intersects(copy,credential)||intersects(social,copy))problems.push('hero links collision');
   if(title.right>box('.hero-word').right+1)problems.push('headline exceeds its column');
   if(innerWidth<=980){
    const portrait=box('.hero-person');
    if([title,intro,name].some(b=>intersects(b,portrait)))problems.push('portrait obscures copy');
    if(intersects(box('.exp-left h2'),box('.motion-id-stage')))problems.push('experience overlap');
    for(const t of document.querySelectorAll('.selected-browser-title')){
     if(t.scrollWidth>t.clientWidth+1)problems.push('preview title clipped: '+t.textContent);
    }
   }
   return problems;
  });
  assert.deepEqual(issues,[],'responsive layout at '+width+'x'+height+' '+issues.join(', '));
 }
 await responsive.close();
 console.log('Responsive layout passed:',sizes.length,'sizes');
 for(const width of [320,390,768,820,1280]){
  const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true});
  await page.route(/^https?:\/\//,r=>r.request().url().startsWith(url)?r.continue():r.abort());
  for(const path of ['projects.html','experience.html','certificates.html','services.html','skills.html','contact.html','privacy.html','404.html']){
   await page.goto(url+path,{waitUntil:'load'});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true,path+' overflow '+width);
   if(path==='contact.html'){
    assert.equal(await page.locator('#contact-form').evaluate(form=>form.checkValidity()),false);
    // The offscreen anti-spam field must stay outside the form's visible controls.
    const fields=page.locator('#contact-form input:visible:not([tabindex="-1"]), #contact-form textarea:visible, .form-actions button');
    assert.equal(await fields.count(),9,'five fields, message and three actions');
    assert.ok(await fields.evaluateAll(nodes=>nodes.length>0 && nodes.every(el=>{
      const r=el.getBoundingClientRect();return r.left>=0 && r.right<=innerWidth+1 && r.width>0;
    })),'contact controls fit '+width);
   }
   if(path==='experience.html' && width===390){
    const menu=page.locator('.site-header .menu-toggle');
    await menu.click();
    await page.setViewportSize({width:1024,height:768});
    await page.locator('.menu-toggle[aria-expanded="false"]').waitFor({state:'attached',timeout:2500});
    await page.setViewportSize({width,height:844});
    assert.equal(await page.locator('.nav-links').isVisible(),false,'menu stays closed on return to phone');
   }
   if(path==='certificates.html' && (width===390||width===1280)){
    const cards=page.locator('.cert-card');
    assert.equal(await cards.count(),9);
    for(const card of await cards.all()){
     await card.click();
     await page.locator('#lightbox-image').evaluate(img=>img.decode());
     const fits=await page.locator('#lightbox-image').evaluate(img=>{
      const r=img.getBoundingClientRect(),close=document.querySelector('.lightbox-close').getBoundingClientRect();
      return r.width>0 && r.height>0 && r.top>=close.bottom-1 && r.bottom<=innerHeight+1 && r.left>=-1 && r.right<=innerWidth+1;
     });
     assert.ok(fits,'certificate and close control fit '+width);
     await page.keyboard.press('Escape');
     assert.equal(await card.evaluate(el=>el===document.activeElement),true,'certificate focus restored');
    }
   }
  }
  await page.close();console.log('Secondary pages fit:',width);
 }
}finally{if(browser)await browser.close();server.close()}
