// Reveal intact text using native text ranges; preserve font shaping, spacing,
// line wrapping, markup, and accessibility throughout the entrance.
(() => {
 'use strict';
 const root=document.documentElement, reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(reduced.matches||document.hidden||!window.CSS?.highlights||typeof window.Highlight!=='function'){
   root.dataset.heroTyping='complete';return;
 }
 const targets=[
  ['.site-header .brand',20,12],
  ['.site-header .header-contact',60,11],
  ['.site-header .menu-toggle',80,11],
  ['.splash .hero-word-current .hero-rotating-word',55,48],
  ['.splash .orange-intro p',100,12],
  ['.splash .orange-intro > a',380,13],
  ['.splash .splash-name strong',130,13],
  ['.splash .splash-name small',240,11],
  ['.splash .right-kicker',45,12],
  ['.splash .right-copy h2',110,24],
  ['.splash .right-copy p',230,10],
  ['.splash .right-copy > a',460,12],
  ['.splash .right-credential > span',130,12],
  ['.splash .right-credential > strong',220,12],
  ['.splash .right-credential > small',320,10]
 ];
 const entries=[];
 let end=0,frame=0,finished=false,start=0;
 const name='hero-untyped', highlight=new Highlight();
 function finish(){
   if(finished)return;finished=true;
   cancelAnimationFrame(frame);
   CSS.highlights.delete(name);
   root.dataset.heroTyping='complete';
 }
 function tick(now){
   if(finished)return;
   try{
     const elapsed=now-start;
     for(const e of entries){
       if(e.done)continue;
       const shown=Math.max(0,Math.min(e.length,Math.floor((elapsed-e.start)/e.step)));
       if(shown===e.shown)continue;
       e.shown=shown;
       if(shown>=e.length){highlight.delete(e.range);e.done=true}
       else e.range.setStart(e.node,e.offsets[shown]);
     }
     if(elapsed>=end||highlight.size===0)finish();else frame=requestAnimationFrame(tick);
   }catch(e){finish()}
 }
 try{
   root.classList.add('hero-typing-active');
   for(const [selector,delay,step] of targets){
     const el=document.querySelector(selector);
     if(!el||!el.getClientRects().length||getComputedStyle(el).visibility==='hidden')continue;
     // Walk the real text nodes: no temporary spans, duplicate copy, or layout changes.
     const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode(n){
       const parent=n.parentElement;
       if(!parent||parent.closest('svg,script,style'))return NodeFilter.FILTER_REJECT;
       if(parent.closest('[aria-hidden="true"]')&&!parent.closest('.hero-rotating-word'))return NodeFilter.FILTER_REJECT;
       return n.data.trim()?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT;
     }});
     let time=delay;
     while(walker.nextNode()){
       const node=walker.currentNode, offsets=[0];
       for(const ch of Array.from(node.data))offsets.push(offsets[offsets.length-1]+ch.length);
       const length=offsets.length-1;
       if(!length)continue;
       const range=document.createRange();
       range.setStart(node,0);range.setEnd(node,node.length);
       highlight.add(range);
       entries.push({node,range,offsets,length,start:time,step,shown:0,done:false});
       time+=length*step;
     }
     end=Math.max(end,time);
   }
   if(!entries.length){finish();return}
   CSS.highlights.set(name,highlight);
   root.dataset.heroTyping='running';
   start=performance.now();
   frame=requestAnimationFrame(tick);
   // Fail open if animation frames are interrupted or the user changes preferences.
   setTimeout(finish,Math.min(1450,end+100));
   document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()});
   const onReduce=()=>{if(reduced.matches)finish()};
   if(reduced.addEventListener)reduced.addEventListener('change',onReduce);else reduced.addListener(onReduce);
   window.addEventListener('pagehide',finish,{once:true});
 }catch(e){finish()}
})();
