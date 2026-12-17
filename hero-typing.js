// Reveal complete words in reading order using native text ranges; preserve font shaping, spacing,
// line wrapping, markup, and accessibility throughout the entrance.
(() => {
 'use strict';
 const root=document.documentElement, reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(reduced.matches||document.hidden||!window.CSS?.highlights||typeof window.Highlight!=='function'){
   root.dataset.heroTyping='complete';return;
 }
 // Each visual group reads from its first line to its last; groups run in parallel.
 const targets=[
  [['.site-header .brand'],0,34],
  [['.site-header .header-contact'],50,34],
  [['.site-header .menu-toggle'],70,34],
  [['.splash .hero-word-current .hero-rotating-word'],45,34],
  [['.splash .orange-intro p','.splash .orange-intro > a'],70,38],
  [['.splash .splash-name strong','.splash .splash-name small'],105,34],
  [['.splash .right-kicker','.splash .right-copy h2','.splash .right-copy p','.splash .right-copy > a'],40,32],
  [['.splash .right-credential > span','.splash .right-credential > strong','.splash .right-credential > small'],95,32]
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
   for(const [selectors,delay,step] of targets){
     let time=delay;
     for(const selector of selectors){
     const el=document.querySelector(selector);
     if(!el||!el.getClientRects().length||getComputedStyle(el).visibility==='hidden')continue;
     // Walk the real text nodes: no temporary spans, duplicate copy, or layout changes.
     const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode(n){
       const parent=n.parentElement;
       if(!parent||parent.closest('svg,script,style'))return NodeFilter.FILTER_REJECT;
       if(parent.closest('[aria-hidden="true"]')&&!parent.closest('.hero-rotating-word'))return NodeFilter.FILTER_REJECT;
       return n.data.trim()?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT;
     }});
     while(walker.nextNode()){
       const node=walker.currentNode, offsets=[0];
       // Reveal whole words, including their trailing whitespace, not partial glyphs.
       for(const match of node.data.matchAll(/\S+\s*/gu))offsets.push(match.index+match[0].length);
       const length=offsets.length-1;
       if(!length)continue;
       const range=document.createRange();
       range.setStart(node,0);range.setEnd(node,node.length);
       highlight.add(range);
       entries.push({node,range,offsets,length,start:time,step,shown:0,done:false});
       time+=length*step;
     }
     }
     end=Math.max(end,time);
   }
   if(!entries.length){finish();return}
   CSS.highlights.set(name,highlight);
   root.dataset.heroTyping='running';
   start=performance.now();
   frame=requestAnimationFrame(tick);
   // Fail open if animation frames are interrupted or the user changes preferences.
   setTimeout(finish,Math.min(900,end+80));
   document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()});
   const onReduce=()=>{if(reduced.matches)finish()};
   if(reduced.addEventListener)reduced.addEventListener('change',onReduce);else reduced.addListener(onReduce);
   window.addEventListener('pagehide',finish,{once:true});
 }catch(e){finish()}
})();
