// Creative motion: lightweight, opt-in visual storytelling with ordinary page scrolling.
(() => {
 'use strict';
 const root=document.documentElement, reduced=matchMedia('(prefers-reduced-motion: reduce)'), pointer=matchMedia('(hover:hover) and (pointer:fine)'), sticky=matchMedia('(min-width:981px) and (min-height:650px)');
 const stage=document.querySelector('.creative-stage'), chapters=Array.from(document.querySelectorAll('.creative-chapter')), number=document.querySelector('.creative-stage-number');
 const hero=document.querySelector('.splash-shell'), light=document.querySelector('.creative-hero-light');
 const magnets=Array.from(document.querySelectorAll('.orange-intro a,.header-contact,.contact-actions a'));
 let enabled=false, active=0, visible=false, raf=0, last=0, scrollDirty=true, lx=0,ly=0,tx=0,ty=0;
 const motionNodes=magnets.map(el=>({el,x:0,y:0,tx:0,ty:0}));
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const request=()=>{if(!raf)raf=requestAnimationFrame(tick)};
 function activate(i){
   if(!stage||!chapters.length)return;i=clamp(i,0,chapters.length-1);if(i===active&&stage.dataset.step===String(i))return;
   active=i;stage.dataset.step=String(i);stage.style.setProperty('--process-progress',String((i+1)/chapters.length));
   if(number)number.textContent=String(i+1).padStart(2,'0')+' / 03';
   chapters.forEach((c,j)=>{c.classList.toggle('is-active',i===j);c.querySelector('button')?.setAttribute('aria-pressed',String(i===j))});
 }
 function updateScroll(){
   scrollDirty=false;if(!enabled||!sticky.matches||!visible)return;
   const target=innerHeight*.53;let closest=0,best=Infinity;
   chapters.forEach((c,i)=>{const r=c.getBoundingClientRect();const d=Math.abs((r.top+r.bottom)/2-target);if(d<best){closest=i;best=d}});
   activate(closest);
 }
 function tick(now){
   raf=0;const dt=clamp((now-(last||now-16.7))/1000,.001,.04);last=now;const k=1-Math.exp(-dt*11);
   if(scrollDirty)updateScroll();if(!enabled)return;
   let moving=false;
   if(light){lx+=(tx-lx)*k;ly+=(ty-ly)*k;if(Math.abs(tx-lx)+Math.abs(ty-ly)>.15)moving=true;light.style.setProperty('--light-x',lx.toFixed(2)+'px');light.style.setProperty('--light-y',ly.toFixed(2)+'px')}
   for(const n of motionNodes){n.x+=(n.tx-n.x)*k;n.y+=(n.ty-n.y)*k;if(Math.abs(n.tx-n.x)+Math.abs(n.ty-n.y)>.05)moving=true;n.el.style.setProperty('--mag-x',n.x.toFixed(2)+'px');n.el.style.setProperty('--mag-y',n.y.toFixed(2)+'px')}
   if(moving)request();
 }
 function reset(){
   enabled=!reduced.matches;root.classList.toggle('creative-ready',enabled);tx=ty=lx=ly=0;last=0;
   hero?.classList.remove('is-illuminated');if(light){light.style.removeProperty('--light-x');light.style.removeProperty('--light-y')}
   motionNodes.forEach(n=>{n.x=n.y=n.tx=n.ty=0;n.el.classList.toggle('creative-magnetic',enabled&&pointer.matches);n.el.style.removeProperty('--mag-x');n.el.style.removeProperty('--mag-y')});
   scrollDirty=true;request();
 }
 if(hero&&light){
   hero.addEventListener('pointermove',e=>{if(!enabled||!pointer.matches||e.pointerType==='touch')return;const r=hero.getBoundingClientRect();tx=clamp((e.clientX-r.left-r.width*.28)*.18,-130,130);ty=clamp((e.clientY-r.top-r.height*.55)*.20,-110,110);hero.classList.add('is-illuminated');request()},{passive:true});
   hero.addEventListener('pointerleave',()=>{tx=ty=0;hero.classList.remove('is-illuminated');request()});
 }
 for(const n of motionNodes){
   n.el.addEventListener('pointermove',e=>{if(!enabled||!pointer.matches||e.pointerType==='touch')return;const r=n.el.getBoundingClientRect();n.tx=clamp((e.clientX-r.left-r.width/2)*.13,-8,8);n.ty=clamp((e.clientY-r.top-r.height/2)*.16,-5,5);request()},{passive:true});
   const clear=()=>{n.tx=n.ty=0;request()};n.el.addEventListener('pointerleave',clear);n.el.addEventListener('blur',clear);
 }
 chapters.forEach((c,i)=>c.querySelector('button')?.addEventListener('click',()=>{activate(i);if(enabled&&sticky.matches)c.scrollIntoView({block:'center',behavior:'smooth'});else if(stage&&matchMedia('(max-width:980px)').matches){const r=stage.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)stage.scrollIntoView({block:'center',behavior:enabled?'smooth':'instant'})}}));
 if(stage){
   if('IntersectionObserver'in window){new IntersectionObserver(es=>{visible=es[0].isIntersecting;stage.classList.toggle('is-inview',visible);scrollDirty=true;request()},{rootMargin:'120px'}).observe(document.querySelector('.creative-process-grid'))}
   else{visible=true;stage.classList.add('is-inview')}
 }
 window.addEventListener('scroll',()=>{if(visible&&sticky.matches){scrollDirty=true;request()}},{passive:true});
 window.addEventListener('resize',()=>{scrollDirty=true;request()},{passive:true});
 const watch=(m,f)=>m.addEventListener?m.addEventListener('change',f):m.addListener(f);watch(reduced,reset);watch(pointer,reset);watch(sticky,()=>{scrollDirty=true;request()});reset();
})();