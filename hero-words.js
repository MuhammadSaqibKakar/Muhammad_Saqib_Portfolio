// Continuous word reel: outgoing and incoming words move simultaneously, never a blank fade.
(() => {
 'use strict';
 const title=document.querySelector('.hero-word');
 const reel=title?.querySelector('.hero-word-window'), current=reel?.querySelector('.hero-word-current'), incoming=reel?.querySelector('.hero-word-incoming');
 const word=current?.querySelector('.hero-rotating-word'), nextWord=incoming?.querySelector('.hero-next-word');
 if(!title||!reel||!current||!incoming||!word||!nextWord)return;
 const words=['BUILD','CODE','DESIGN','SOLVE','CREATE','DEPLOY','LEARN','THINK'];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'), marquee=document.querySelector('.motion-marquee'), pause=document.querySelector('.motion-marquee-toggle');
 const measure=document.createElement('span');measure.className='hero-word-measure';measure.setAttribute('aria-hidden','true');measure.setAttribute('data-nosnippet','');title.append(measure);
 const HOLD=1450, ROLL=480;
 let index=0,timer=0,animations=[],version=0,visible=true,rolling=false;
 const permitted=()=>!reduced.matches&&!document.hidden&&visible&&!marquee?.classList.contains('is-paused');
 function fit(){
   measure.textContent='BUILD';
   const width=Math.min(measure.getBoundingClientRect().width,title.clientWidth-2);
   if(width<=0)return;
   reel.style.setProperty('--reel-width',(width+2).toFixed(2)+'px');
   for(const el of [word,nextWord]){measure.textContent=el.textContent;const actual=measure.getBoundingClientRect().width;el.style.setProperty('--word-size',Math.min(1,width/Math.max(1,actual)).toFixed(4)+'em')}
 }
 function settle(i){
   index=i;word.textContent=words[index];nextWord.textContent=words[(index+1)%words.length];fit();reel.dataset.state='idle';rolling=false;
 }
 function cancel(){version++;clearTimeout(timer);timer=0;for(const a of animations)a.cancel();animations=[];settle(index)}
 function schedule(delay=HOLD){clearTimeout(timer);if(permitted())timer=setTimeout(advance,delay)}
 async function advance(){
   timer=0;if(!permitted()||rolling)return;
   const target=(index+1)%words.length, stamp=++version;
   nextWord.textContent=words[target];fit();
   if(typeof current.animate!=='function'){settle(target);schedule();return}
   rolling=true;reel.dataset.state='rolling';
   try{
     const options={duration:ROLL,easing:'cubic-bezier(.4,0,.16,1)',fill:'both'};
     const center={transform:'translateY(0%)',opacity:1};
     animations=[
       current.animate([center,{transform:'translateY(-100%)',opacity:.35}],options),
       incoming.animate([{transform:'translateY(100%)',opacity:.35},center],options)
     ];
     await Promise.all(animations.map(a=>a.finished));
     if(stamp!==version)return;
     // Commit content and remove both animations in the same task to avoid a flash.
     settle(target);for(const a of animations)a.cancel();animations=[];
   }catch(e){if(stamp!==version)return;for(const a of animations)a.cancel();animations=[];settle(index)}
   if(stamp===version)schedule();
 }
 function refresh(){cancel();if(reduced.matches)settle(0);if(pause){const paused=marquee?.classList.contains('is-paused');pause.setAttribute('aria-label',paused?'Resume moving text and headline':'Pause moving text and headline')}schedule()}
 window.addEventListener('resize',fit,{passive:true});
 if(document.fonts?.ready)document.fonts.ready.then(fit);
 document.addEventListener('visibilitychange',refresh);
 if(reduced.addEventListener)reduced.addEventListener('change',refresh);else reduced.addListener(refresh);
 if(marquee){let was=marquee.classList.contains('is-paused');new MutationObserver(()=>{const now=marquee.classList.contains('is-paused');if(now!==was){was=now;refresh()}}).observe(marquee,{attributes:true,attributeFilter:['class']})}
 if('IntersectionObserver'in window)new IntersectionObserver(entries=>{const now=entries[0].isIntersecting;if(now!==visible){visible=now;refresh()}},{threshold:.05}).observe(title);
 settle(0);schedule(1900);
})();