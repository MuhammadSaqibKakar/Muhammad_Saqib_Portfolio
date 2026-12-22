// Creative motion: lightweight, opt-in visual storytelling with ordinary page scrolling.
(() => {
 'use strict';
 const root=document.documentElement, reduced=matchMedia('(prefers-reduced-motion: reduce)'), pointer=matchMedia('(hover:hover) and (pointer:fine)'), sticky=matchMedia('(min-height:620px)');
 const grid=document.querySelector('.creative-process-grid'), stage=document.querySelector('.creative-stage'), chapters=Array.from(document.querySelectorAll('.creative-chapter')), scenes=Array.from(document.querySelectorAll('.creative-scene')), number=document.querySelector('.creative-stage-number');
 const hero=document.querySelector('.splash-shell'), light=document.querySelector('.creative-hero-light');
 const magnets=Array.from(document.querySelectorAll('.orange-intro a,.header-contact,.contact-actions a'));
 let enabled=false, active=0, visible=false, raf=0, last=0, scrollDirty=true, previousPosition=NaN, lx=0,ly=0,tx=0,ty=0;
 const motionNodes=magnets.map(el=>({el,x:0,y:0,tx:0,ty:0}));
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const request=()=>{if(!raf)raf=requestAnimationFrame(tick)};
 // A single scroll coordinate drives both directions; no timers or scroll hijacking.
 const linked=()=>enabled&&sticky.matches&&!!grid&&!!stage&&chapters.length>1;
 const smoothstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
 function activate(i){
   if(!stage||!chapters.length)return;
   i=clamp(i,0,chapters.length-1);
   if(i===active&&stage.dataset.step===String(i))return;
   active=i;stage.dataset.step=String(i);
   if(number)number.textContent=String(i+1).padStart(2,'0')+' / '+String(chapters.length).padStart(2,'0');
   chapters.forEach((c,j)=>{c.classList.toggle('is-active',i===j);c.querySelector('button')?.setAttribute('aria-pressed',String(i===j))});
 }
 function paint(position,scrollLinked){
   if(!stage||!chapters.length)return;
   position=clamp(position,0,chapters.length-1);
   activate(Math.round(position));
   if(position===previousPosition)return;
   previousPosition=position;
   stage.style.setProperty('--process-progress',((position+1)/chapters.length).toFixed(4));
   if(!scrollLinked)return;
   // Crossfade only around the midpoint of adjacent chapters. Outside that
   // interval the current scene is fully readable, even while scrolling slowly.
   const lower=Math.floor(position),blend=smoothstep(.24,.76,position-lower);
   scenes.forEach((scene,i)=>{
     const weight=i===lower?1-blend:i===lower+1?blend:0;
     const shift=clamp(i-position,-1,1)*18*(1-weight);
     scene.style.setProperty('--scene-opacity',weight.toFixed(4));
     scene.style.setProperty('--scene-shift',shift.toFixed(2)+'px');
     scene.style.setProperty('--scene-visibility',weight>0?'visible':'hidden');
     scene.style.setProperty('--scene-detail',(.65+.35*weight).toFixed(4));
   });
 }
 function scrollAnchor(){
   // Align the active chapter with the sticky illustration on desktop, or
   // with the readable space below it on stacked mobile/tablet layouts.
   const top=parseFloat(getComputedStyle(stage).top)||0;
   const height=stage.offsetHeight;
   if(innerWidth<=980){
     const bottom=top+height;
     return Math.min(innerHeight-24,bottom+Math.max(0,innerHeight-bottom)*.44);
   }
   return clamp(top+height/2,innerHeight*.34,innerHeight*.62);
 }
 function updateScroll(){
   scrollDirty=false;
   if(!linked())return;
   const anchor=scrollAnchor(), bounds=grid.getBoundingClientRect();
   if(bounds.top>=anchor){paint(0,true);return}
   if(bounds.bottom<=anchor){paint(chapters.length-1,true);return}
   const centers=chapters.map(c=>{const r=c.getBoundingClientRect();return (r.top+r.bottom)/2});
   let position=0;
   while(position<centers.length-1&&anchor>=centers[position+1])position++;
   if(position<centers.length-1)position+=clamp((anchor-centers[position])/Math.max(1,centers[position+1]-centers[position]),0,1);
   paint(position,true);
 }
 function resetScroll(){
   previousPosition=NaN;
   stage?.classList.toggle('is-scroll-linked',linked());
   if(!linked())paint(active,false);
   scrollDirty=true;request();
 }
 function tick(now){
   raf=0;const dt=clamp((now-(last||now-16.7))/1000,.001,.04);last=now;const k=1-Math.exp(-dt*11);
   if(scrollDirty)updateScroll();if(!enabled)return;
   let moving=false;
   // Do not rewrite pointer-only styles during ordinary touch or scroll frames.
   if(pointer.matches){
     if(light&&(lx!==tx||ly!==ty)){
       lx+=(tx-lx)*k;ly+=(ty-ly)*k;
       if(Math.abs(tx-lx)+Math.abs(ty-ly)>.15)moving=true;else{lx=tx;ly=ty}
       light.style.setProperty('--light-x',lx.toFixed(2)+'px');light.style.setProperty('--light-y',ly.toFixed(2)+'px');
     }
     for(const n of motionNodes){
       if(n.x===n.tx&&n.y===n.ty)continue;
       n.x+=(n.tx-n.x)*k;n.y+=(n.ty-n.y)*k;
       if(Math.abs(n.tx-n.x)+Math.abs(n.ty-n.y)>.05)moving=true;else{n.x=n.tx;n.y=n.ty}
       n.el.style.setProperty('--mag-x',n.x.toFixed(2)+'px');n.el.style.setProperty('--mag-y',n.y.toFixed(2)+'px');
     }
   }
   if(moving)request();
 }
 function reset(){
   enabled=!reduced.matches;root.classList.toggle('creative-ready',enabled);tx=ty=lx=ly=0;last=0;
   hero?.classList.remove('is-illuminated');if(light){light.style.removeProperty('--light-x');light.style.removeProperty('--light-y')}
   motionNodes.forEach(n=>{n.x=n.y=n.tx=n.ty=0;n.el.classList.toggle('creative-magnetic',enabled&&pointer.matches);n.el.style.removeProperty('--mag-x');n.el.style.removeProperty('--mag-y')});
   resetScroll();
 }
 if(hero&&light){
   hero.addEventListener('pointermove',e=>{if(!enabled||!pointer.matches||e.pointerType==='touch')return;const r=hero.getBoundingClientRect();tx=clamp((e.clientX-r.left-r.width*.28)*.18,-130,130);ty=clamp((e.clientY-r.top-r.height*.55)*.20,-110,110);hero.classList.add('is-illuminated');request()},{passive:true});
   hero.addEventListener('pointerleave',()=>{tx=ty=0;hero.classList.remove('is-illuminated');request()});
 }
 for(const n of motionNodes){
   n.el.addEventListener('pointermove',e=>{if(!enabled||!pointer.matches||e.pointerType==='touch')return;const r=n.el.getBoundingClientRect();n.tx=clamp((e.clientX-r.left-r.width/2)*.13,-8,8);n.ty=clamp((e.clientY-r.top-r.height/2)*.16,-5,5);request()},{passive:true});
   const clear=()=>{n.tx=n.ty=0;request()};n.el.addEventListener('pointerleave',clear);n.el.addEventListener('blur',clear);
 }
 chapters.forEach((c,i)=>c.querySelector('button')?.addEventListener('click',()=>{
   if(linked()){
     const r=c.getBoundingClientRect();
     window.scrollTo({top:scrollY+(r.top+r.bottom)/2-scrollAnchor(),behavior:'smooth'});
   }else{
     paint(i,false);
     if(stage&&innerWidth<=980){const r=stage.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)stage.scrollIntoView({block:'center',behavior:enabled?'smooth':'instant'})}
   }
 }));
 if(stage&&grid){
   if('IntersectionObserver'in window){new IntersectionObserver(es=>{visible=es[0].isIntersecting;stage.classList.toggle('is-inview',visible);scrollDirty=true;request()},{rootMargin:'120px'}).observe(grid)}
   else{visible=true;stage.classList.add('is-inview')}
 }
 window.addEventListener('scroll',()=>{if(linked()){scrollDirty=true;request()}},{passive:true});
 window.addEventListener('resize',()=>{scrollDirty=true;request()},{passive:true});
 window.addEventListener('pageshow',()=>{scrollDirty=true;request()});
 if(grid&&'ResizeObserver'in window)new ResizeObserver(()=>{scrollDirty=true;request()}).observe(grid);
 document.fonts?.ready.then(()=>{scrollDirty=true;request()});
 const watch=(m,f)=>m.addEventListener?m.addEventListener('change',f):m.addListener(f);watch(reduced,reset);watch(pointer,reset);watch(sticky,resetScroll);reset();
})();