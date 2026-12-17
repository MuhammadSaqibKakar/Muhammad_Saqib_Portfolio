// One visible headline at a time. Timers stop offscreen, in inactive tabs or on request.
(() => {
 'use strict';
 const title=document.querySelector('.hero-word'), word=title?.querySelector('.hero-rotating-word');
 if(!title||!word)return;
 const words=['BUILD','CODE','DESIGN','SOLVE','CREATE','DEPLOY','LEARN','THINK'];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const marquee=document.querySelector('.motion-marquee'), pause=document.querySelector('.motion-marquee-toggle');
 const measure=document.createElement('span');
 measure.className='hero-word-measure';measure.setAttribute('aria-hidden','true');title.append(measure);
 let index=0,timer=0,animation=null,version=0,visible=true;
 const permitted=()=>!reduced.matches&&!document.hidden&&visible&&!marquee?.classList.contains('is-paused');
 function fit(){
   measure.textContent='BUILD';const original=measure.getBoundingClientRect().width;
   measure.textContent=word.textContent;const current=measure.getBoundingClientRect().width;
   word.style.setProperty('--word-size',Math.min(1,original/Math.max(1,current)).toFixed(4)+'em');
 }
 function display(i){index=i;word.textContent=words[index];fit()}
 function cancel(){version++;clearTimeout(timer);timer=0;if(animation){animation.cancel();animation=null}}
 function schedule(delay=3100){clearTimeout(timer);if(permitted())timer=setTimeout(advance,delay)}
 async function advance(){
   timer=0;if(!permitted())return;
   const stamp=++version;
   try{
     if(typeof word.animate==='function'){
       animation=word.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-14px)'}],{duration:330,easing:'cubic-bezier(.4,0,.7,.3)',fill:'forwards'});
       await animation.finished;
       if(stamp!==version||!permitted())return;
       const outgoing=animation;
       display((index+1)%words.length);
       animation=word.animate([{opacity:0,transform:'translateY(17px)'},{opacity:1,transform:'translateY(0)'}],{duration:660,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'});
       outgoing.cancel();await animation.finished;
       if(stamp!==version)return;
       animation.cancel();animation=null;
     }else display((index+1)%words.length);
   }catch(e){if(stamp!==version)return;if(animation){animation.cancel();animation=null}}
   if(stamp===version)schedule();
 }
 function refresh(){cancel();if(reduced.matches)display(0);else fit();if(pause){const paused=marquee?.classList.contains('is-paused');pause.setAttribute('aria-label',paused?'Resume moving text and headline':'Pause moving text and headline')}schedule()}
 window.addEventListener('resize',fit,{passive:true});
 if(document.fonts?.ready)document.fonts.ready.then(fit);
 document.addEventListener('visibilitychange',refresh);
 if(reduced.addEventListener)reduced.addEventListener('change',refresh);else reduced.addListener(refresh);
 if(marquee){let was=marquee.classList.contains('is-paused');new MutationObserver(()=>{const now=marquee.classList.contains('is-paused');if(now!==was){was=now;refresh()}}).observe(marquee,{attributes:true,attributeFilter:['class']})}
 // Observe hero visibility without reacting to the marquee's own offscreen state.
 if('IntersectionObserver' in window)new IntersectionObserver(entries=>{const next=entries[0].isIntersecting;if(next!==visible){visible=next;refresh()}},{threshold:.05}).observe(title);
 fit();schedule(3500);
})();
