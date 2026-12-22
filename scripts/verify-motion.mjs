import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve,extname,sep } from 'node:path';
import assert from 'node:assert/strict';
const base=resolve('.');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpeg':'image/jpeg'};
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');const f=resolve(base,'.'+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname)));if(!f.startsWith(base+sep))throw Error('invalid path');const bytes=await readFile(f);res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream'});res.end(bytes)}catch{res.writeHead(404);res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const spec of [{width:1440,height:900,reducedMotion:'no-preference'},{width:390,height:844,reducedMotion:'no-preference'},{width:1440,height:900,reducedMotion:'reduce'}]){
   const page=await browser.newPage({viewport:{width:spec.width,height:spec.height},reducedMotion:spec.reducedMotion});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   // The motion layer must also work without network-hosted fonts.
   await page.route(/^https?:\/\//,r=>r.request().url().startsWith(url)?r.continue():r.abort());
   await page.goto(url,{waitUntil:'load'});
   await page.waitForFunction(()=>document.querySelector('.hero-person').complete);
   assert.equal(await page.locator('.hero-person').evaluate(e=>e.naturalWidth>0),true);
   assert.equal(await page.locator('.selected-feature,.selected-project').count(),8);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true,'page overflow at '+spec.width);
   const motion=spec.reducedMotion==='no-preference';
   assert.equal(await page.locator('html').evaluate(e=>e.classList.contains('motion-ready')),motion);
   assert.equal(await page.locator('.motion-footer-signature').textContent(),'SAQIBKAKAR.COM');
   assert.equal(await page.locator('.footer-brand').textContent(),'Saqib Kakar.com');
   assert.equal(await page.locator('.right-copy h2').textContent(),'Freelance Projects.');
   if(motion){
     assert.ok(['running','complete'].includes(await page.locator('html').getAttribute('data-hero-typing')));
     assert.equal(await page.locator('.hero-type-character,.hero-type-token').count(),0);
     assert.equal(await page.locator('.orange-intro p').textContent(),'Software engineering. Practical ideas. Real-world impact.');
     assert.equal(await page.evaluate(()=>{const h=CSS.highlights.get('hero-untyped');return document.documentElement.dataset.heroTyping==='complete'||!!h&&h.size>0}),true);
     await page.waitForFunction(()=>document.documentElement.dataset.heroTyping==='complete',{},{timeout:1800});
     assert.equal(await page.evaluate(()=>CSS.highlights.has('hero-untyped')),false);
   }else assert.equal(await page.locator('.hero-type-character').count(),0);
   assert.equal(await page.getByRole('heading',{level:1,name:'Saqib Kakar — Software Engineer and Web Developer in Quetta'}).count(),1);
   for(const name of ['Think.','Build.','Deliver.'])assert.equal(await page.getByRole('button',{name,exact:true}).count(),1);
   const headline=page.locator('.hero-rotating-word');
   assert.equal(await headline.textContent(),'BUILD');
   if(motion){await page.waitForFunction(()=>document.querySelector('.hero-word-window').dataset.state==='rolling',{},{timeout:9000});assert.equal(await headline.textContent(),'BUILD');assert.equal(await page.locator('.hero-next-word').textContent(),'CODE');await page.waitForFunction(()=>document.querySelector('.hero-rotating-word').textContent==='CODE'&&document.querySelector('.hero-word-window').dataset.state==='idle',{},{timeout:9000});assert.equal(await headline.count(),1);}
   else{await page.waitForTimeout(3700);assert.equal(await headline.textContent(),'BUILD');}
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true,'headline overflow');
   if(motion){await page.waitForFunction(()=>document.documentElement.dataset.heroTyping==='complete');assert.equal(await page.locator('.hero-type-character').count(),0);}
   // The process illustration must follow native scrolling in both directions,
   // including the intermediate crossfade, rather than replaying a timed animation.
   if(motion){
     const stage=page.locator('.creative-stage');
     await page.waitForFunction(()=>document.querySelector('.creative-stage').classList.contains('is-scroll-linked'));
     for(const position of [0,.5,1,1.5,2,1.5,1,.5,0]){
       await page.evaluate(position=>{
         const stage=document.querySelector('.creative-stage'),top=parseFloat(getComputedStyle(stage).top)||0,height=stage.offsetHeight,bottom=top+height;
         const anchor=innerWidth<=980?Math.min(innerHeight-24,bottom+Math.max(0,innerHeight-bottom)*.44):Math.max(innerHeight*.34,Math.min(innerHeight*.62,top+height/2));
         const centers=[...document.querySelectorAll('.creative-chapter')].map(e=>{const r=e.getBoundingClientRect();return scrollY+(r.top+r.bottom)/2});
         const lo=Math.floor(position),hi=Math.min(centers.length-1,lo+1);
         window.scrollTo({top:centers[lo]+(centers[hi]-centers[lo])*(position-lo)-anchor,behavior:'instant'});
       },position);
       await page.waitForFunction(position=>Math.abs(Number(document.querySelector('.creative-stage').style.getPropertyValue('--process-progress'))-(position+1)/3)<.015,position);
       const state=await stage.evaluate(el=>({step:Number(el.dataset.step),opacity:[...el.querySelectorAll('.creative-scene')].map(scene=>Number(getComputedStyle(scene).opacity)),rect:el.getBoundingClientRect().toJSON(),viewportHeight:innerHeight,pressed:[...document.querySelectorAll('.creative-chapter-button')].map(button=>button.getAttribute('aria-pressed'))}));
       assert.ok(Math.abs(state.opacity.reduce((sum,opacity)=>sum+opacity,0)-1)<.01,'scene fades overlap correctly');
       if(Number.isInteger(position)){
         assert.equal(state.step,position);
         assert.ok(state.opacity[position]>.98);
         assert.equal(state.pressed[position],'true');
       }else{
         assert.ok(state.opacity[Math.floor(position)]>.35&&state.opacity[Math.ceil(position)]>.35,'both scenes visible during crossfade');
       }
       assert.ok(state.rect.top>=-2&&state.rect.bottom<=state.viewportHeight+2,'process illustration remains visible at '+spec.width+' / '+position);
     }
   }else assert.equal(await page.locator('.creative-stage').evaluate(e=>e.classList.contains('is-scroll-linked')),false);
   const chapter=page.locator('.creative-chapter-button').nth(2);
   await chapter.scrollIntoViewIfNeeded();await chapter.click();
   await page.waitForFunction(()=>document.querySelector('.creative-stage').dataset.step==='2');
   assert.equal(await chapter.getAttribute('aria-pressed'),'true');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true,'process overflow');
   const card=page.locator('.motion-id');await card.scrollIntoViewIfNeeded();await card.click();assert.equal(await card.getAttribute('aria-pressed'),'true');await card.click();assert.equal(await card.getAttribute('aria-pressed'),'false');
   if(motion){
     const pause=page.locator('.motion-marquee-toggle');await pause.scrollIntoViewIfNeeded();await pause.click();assert.equal(await pause.getAttribute('aria-pressed'),'true');await pause.click();assert.equal(await pause.getAttribute('aria-pressed'),'false');
   }
   if(spec.width>980&&motion){
     const gallery=page.locator('#motion-gallery'),next=page.locator('.motion-gallery-next');await next.scrollIntoViewIfNeeded();await next.click();await page.waitForFunction(()=>document.querySelector('#motion-gallery').scrollLeft>100&&document.querySelector('.motion-gallery-count').textContent.startsWith('02'));await page.waitForFunction(()=>!document.querySelector('#motion-gallery').classList.contains('is-moving'));await gallery.focus();await page.keyboard.press('End');await page.waitForFunction(()=>document.querySelector('.motion-gallery-count').textContent.startsWith('06')&&!document.querySelector('#motion-gallery').classList.contains('is-moving'));
     await page.waitForFunction(()=>document.querySelector('.motion-gallery-next').disabled);
   }else assert.equal(await page.locator('.motion-gallery-tools').isVisible(),false);
   await page.locator('footer').scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('.motion-footer-signature').classList.contains('is-visible'));
   assert.deepEqual(errors,[]);await page.close();console.log('Motion browser checks passed:',spec);
 }
}finally{if(browser)await browser.close();server.close()}
