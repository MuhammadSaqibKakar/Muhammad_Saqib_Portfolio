// Opening-only typewriter. Keep the existing text, links, line breaks, and layout.
(() => {
 'use strict';
 const root=document.documentElement, reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(reduced.matches)return;
 const targets=[
  ['.site-header .brand',100,34],
  ['.site-header .header-contact',260,29],
  ['.site-header .menu-toggle',340,29],
  ['.splash .orange-intro p',440,33],
  ['.splash .orange-intro > a',1850,34],
  ['.splash .splash-name strong',850,32],
  ['.splash .splash-name small',1250,25],
  ['.splash .right-kicker',280,31],
  ['.splash .right-copy h2',650,48],
  ['.splash .right-copy p',1150,25],
  ['.splash .right-copy > a',2280,28],
  ['.splash .right-credential > span',750,29],
  ['.splash .right-credential > strong',1250,30],
  ['.splash .right-credential > small',1720,24]
 ];
 const originals=[];
 let end=0, timer=0, firstTimer=0, finished=false;
 const reel=document.querySelector('.hero-word-window');
 function finish(){
   if(finished)return;finished=true;clearTimeout(timer);clearTimeout(firstTimer);
   for(const entry of originals){
     for(const token of entry.tokens)if(token.isConnected)token.replaceWith(document.createTextNode(token.textContent));
     entry.el.normalize();
   }
   reel?.classList.remove('hero-first-typing');
   // Retain the entrance class so the old fade animation cannot restart.
   root.dataset.heroTyping='complete';
 }
 try{
   root.classList.add('hero-typing-active');root.dataset.heroTyping='running';
   for(const [selector,start,step] of targets){
     const el=document.querySelector(selector);if(!el||!el.getClientRects().length)continue;
     const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode(n){return n.parentElement?.closest('[aria-hidden="true"],svg,script,style')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT}});
     const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
     let time=start;const tokens=[];originals.push({el,tokens});
     for(const node of nodes){
       const frag=document.createDocumentFragment();
       for(const part of node.textContent.split(/(\s+)/u)){
         if(!part)continue;
         if(/^\s+$/u.test(part)){frag.append(document.createTextNode(part));time+=step*.45;continue}
         const token=document.createElement('span');token.className='hero-type-token';
         for(const char of Array.from(part)){
           const span=document.createElement('span');span.className='hero-type-character';span.textContent=char;span.style.setProperty('--type-delay',Math.round(time)+'ms');token.append(span);time+=step;
         }
         frag.append(token);tokens.push(token);
       }
       node.replaceWith(frag);
     }
     end=Math.max(end,time);
   }
   if(reel){reel.classList.add('hero-first-typing');firstTimer=setTimeout(()=>reel.classList.remove('hero-first-typing'),850)}
   // Clean the temporary spans away after the final letter appears.
   timer=setTimeout(finish,end+120);
   document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()});
   const onReduce=()=>{if(reduced.matches)finish()};if(reduced.addEventListener)reduced.addEventListener('change',onReduce);else reduced.addListener(onReduce);
   window.addEventListener('pagehide',finish,{once:true});
 }catch(e){finish()}
})();