// Motion v2: one animation frame scheduler, native page scrolling, damped card springs.
(() => {
 'use strict';
 const q=(s,p=document)=>p.querySelector(s), all=(s,p=document)=>Array.from(p.querySelectorAll(s));
 const root=document.documentElement, reduce=matchMedia('(prefers-reduced-motion: reduce)'), wide=matchMedia('(min-width:981px)'), fine=matchMedia('(hover:hover) and (pointer:fine)');
 const gallery=q('#motion-gallery'), projects=gallery?all(':scope > .selected-project',gallery):[], prev=q('.motion-gallery-prev'), next=q('.motion-gallery-next'), count=q('.motion-gallery-count'), bar=q('.motion-gallery-progress i');
 const progress=q('.motion-progress span'), marquee=q('.motion-marquee'), track=q('.motion-marquee-track'), group=q('.motion-marquee-group'), pause=q('.motion-marquee-toggle');
 const card=q('.motion-id'), strap=q('.motion-id-lanyard'), footer=q('.motion-footer-signature');
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)), lerp=(a,b,t)=>a+(b-a)*t, ease=t=>1-Math.pow(1-t,4);
 const state={on:false,raf:0,last:0,scrollTarget:0,scrollNow:0,scrollDirty:true,measureDirty:true,galDirty:true,stops:[],max:0,index:0,tween:null,gDrag:null,suppressGallery:0,cDrag:null,suppressCard:0,cardActive:false};
 const spring=Object.fromEntries(['x','y','rx','ry','rz'].map(k=>[k,{p:0,v:0,t:0}]));
 function request(){if(!state.raf)state.raf=requestAnimationFrame(tick)}
 function scrollValue(){return clamp(scrollY/Math.max(1,root.scrollHeight-innerHeight),0,1)}
 function measure(){
   state.measureDirty=false; state.scrollDirty=true; state.galDirty=true;
   if(gallery&&state.on&&wide.matches){
     const gr=gallery.getBoundingClientRect(),left=gallery.scrollLeft;
     state.max=Math.max(0,gallery.scrollWidth-gallery.clientWidth);
     state.stops=projects.map((p,i)=>i===projects.length-1?state.max:clamp(p.getBoundingClientRect().left-gr.left+left,0,state.max));
   }else{state.max=0;state.stops=[]}
   if(track&&group){const distance=group.getBoundingClientRect().width;if(distance>0)track.style.setProperty('--ticker-duration',Math.max(20,distance/47).toFixed(2)+'s')}
 }
 function nearest(left){let n=0,d=Infinity;state.stops.forEach((s,i)=>{const v=Math.abs(s-left);if(v<d){d=v;n=i}});if(state.max>2&&left>=state.max-3)n=projects.length-1;return n}
 function updateGallery(){
   state.galDirty=false;if(!gallery||!state.on||!wide.matches||!state.stops.length)return;
   const x=gallery.scrollLeft, n=nearest(x);state.index=n;
   if(prev)prev.disabled=x<=3&&!state.tween;
   if(next)next.disabled=x>=state.max-3&&!state.tween;
   if(count){const val=String(n+1).padStart(2,'0')+' / '+String(projects.length).padStart(2,'0');if(count.textContent!==val)count.textContent=val}
   if(bar)bar.style.setProperty('--gallery-progress',String((1+((state.max?x/state.max:0)*(projects.length-1)))/Math.max(1,projects.length)));
 }
 function stopTween(){state.tween=null;if(gallery)gallery.classList.remove('is-moving')}
 function go(i){
   if(!gallery||!state.on||!wide.matches||!state.stops.length)return;
   i=clamp(i,0,state.stops.length-1);
   const from=gallery.scrollLeft,to=state.stops[i],distance=Math.abs(to-from);
   if(distance<1){stopTween();state.galDirty=true;request();return}
   gallery.classList.add('is-moving');
   state.tween={from,to,i,start:performance.now(),duration:clamp(470+distance*.19,500,920)};
   request();
 }
 function setSpring(target){for(const k of Object.keys(spring))if(k in target)spring[k].t=target[k];state.cardActive=true;request()}
 function resetCard(){setSpring({x:0,y:0,rx:0,ry:0,rz:0})}
 function hardResetCard(){for(const s of Object.values(spring)){s.p=0;s.v=0;s.t=0}state.cardActive=false;if(card)for(const k of ['x','y','rx','ry','rz'])card.style.removeProperty('--id-'+k);if(strap)strap.style.removeProperty('--strap-rz')}
 function springStep(dt){
   let moving=false;
   // Substeps stabilize the spring across slower displays and missed frames.
   const steps=Math.max(1,Math.ceil(dt/.008));const d=dt/steps;
   for(const s of Object.values(spring)){
     for(let j=0;j<steps;j++){s.v+=(240*(s.t-s.p)-25*s.v)*d;s.p+=s.v*d}
     if(Math.abs(s.t-s.p)<.012&&Math.abs(s.v)<.035){s.p=s.t;s.v=0}else moving=true;
   }
   if(card){for(const k of Object.keys(spring))card.style.setProperty('--id-'+k,spring[k].p.toFixed(3)+(k==='x'||k==='y'?'px':'deg'));
     card.style.setProperty('--id-light-x',clamp(50+spring.ry.p*2,10,90)+'%');
     card.style.setProperty('--id-light-y',clamp(35-spring.rx.p*2,5,90)+'%')}
   if(strap)strap.style.setProperty('--strap-rz',(-spring.x.p*.32).toFixed(3)+'deg');
   state.cardActive=moving;
 }
 function tick(now){
   state.raf=0;const dt=clamp((now-(state.last||now-16.67))/1000,.001,.035);state.last=now;
   if(state.measureDirty)measure();
   if(state.scrollDirty){state.scrollDirty=false;state.scrollTarget=scrollValue()}
   if(state.on&&progress){state.scrollNow=lerp(state.scrollNow,state.scrollTarget,1-Math.exp(-dt*18));if(Math.abs(state.scrollNow-state.scrollTarget)<.0004)state.scrollNow=state.scrollTarget;progress.style.transform='scaleX('+state.scrollNow.toFixed(5)+')'}
   if(state.on&&state.tween&&gallery){const t=state.tween,p=clamp((now-t.start)/t.duration,0,1);gallery.scrollLeft=lerp(t.from,t.to,ease(p));state.galDirty=true;if(p>=1){gallery.scrollLeft=t.to;stopTween()}}
   if(state.galDirty)updateGallery();
   if(state.on&&state.cardActive)springStep(dt);
   if(state.on&&(state.tween||state.cardActive||Math.abs(state.scrollTarget-state.scrollNow)>.0004))request();
 }
 function refresh(){state.measureDirty=true;request()}
 function setMotion(){
   state.on=!reduce.matches;root.classList.toggle('motion-ready',state.on);
   if(!state.on||!wide.matches){stopTween();if(gallery)gallery.classList.remove('is-dragging');state.gDrag=null}
   if(!state.on){hardResetCard();state.cDrag=null;if(card)card.classList.remove('is-dragging');if(footer)footer.classList.add('is-visible')}
   if(gallery){if(state.on&&wide.matches)gallery.tabIndex=0;else gallery.removeAttribute('tabindex')}
   state.scrollTarget=state.scrollNow=scrollValue();refresh()
 }
 all('.hero-social-rail .rail-link').forEach((el,i)=>el.style.setProperty('--motion-order',String(i)));
 // Stagger related content, not entire unrelated sections.
 all('.section').forEach(section=>all('.reveal',section).forEach((el,i)=>el.style.setProperty('--reveal-delay',Math.min(i,3)*65+'ms')));
 if(prev)prev.addEventListener('click',()=>go((state.tween?state.tween.i:state.index)-1));
 if(next)next.addEventListener('click',()=>go((state.tween?state.tween.i:state.index)+1));
 if(gallery){
   gallery.addEventListener('scroll',()=>{state.galDirty=true;request()},{passive:true});
   gallery.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>0||e.shiftKey)stopTween()},{passive:true});
   gallery.addEventListener('keydown',e=>{if(e.target!==gallery||!state.on||!wide.matches)return;const i=state.tween?state.tween.i:state.index;const target={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:projects.length-1}[e.key];if(target!==undefined){e.preventDefault();go(target)}});
   gallery.addEventListener('pointerdown',e=>{if(!state.on||!wide.matches||!fine.matches||e.pointerType!=='mouse'||e.button!==0)return;stopTween();state.gDrag={id:e.pointerId,start:e.clientX,last:e.clientX,at:performance.now(),left:gallery.scrollLeft,v:0,moved:false}});
   gallery.addEventListener('pointermove',e=>{
     const d=state.gDrag;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.start;
     if(!d.moved&&Math.abs(dx)<7)return;
     if(!d.moved){d.moved=true;gallery.classList.add('is-dragging');try{gallery.setPointerCapture(e.pointerId)}catch{}}
     e.preventDefault();const now=performance.now(),delta=Math.max(8,now-d.at);d.v=lerp(d.v,(d.last-e.clientX)/delta,.45);d.last=e.clientX;d.at=now;
     gallery.scrollLeft=clamp(d.left-dx,0,state.max);state.galDirty=true;request();
   });
   function endGallery(e){
     const d=state.gDrag;if(!d||d.id!==e.pointerId)return;state.gDrag=null;
     if(d.moved){state.suppressGallery=performance.now()+250;gallery.classList.remove('is-dragging');if(gallery.hasPointerCapture(e.pointerId))gallery.releasePointerCapture(e.pointerId);const v=performance.now()-d.at>90?0:d.v;go(nearest(clamp(gallery.scrollLeft+v*140,0,state.max)))}
   }
   gallery.addEventListener('pointerup',endGallery);gallery.addEventListener('pointercancel',endGallery);
   gallery.addEventListener('lostpointercapture',endGallery);
   gallery.addEventListener('pointerleave',e=>{if(state.gDrag&&!state.gDrag.moved)endGallery(e)});
   gallery.addEventListener('dragstart',e=>{if(state.on&&wide.matches)e.preventDefault()});
   gallery.addEventListener('click',e=>{if(performance.now()<state.suppressGallery){e.preventDefault();e.stopPropagation()}},true);
 }
 if(pause&&marquee)pause.addEventListener('click',()=>{
   const paused=marquee.classList.toggle('is-paused');pause.setAttribute('aria-pressed',String(paused));pause.setAttribute('aria-label',paused?'Resume moving text':'Pause moving text');const symbol=q('span',pause);if(symbol)symbol.textContent=paused?'▶':'Ⅱ';if(!paused)pause.blur()
 });
 if(card){
   card.addEventListener('pointerdown',e=>{if(!state.on||!fine.matches||e.pointerType!=='mouse'||e.button!==0)return;state.cDrag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};try{card.setPointerCapture(e.pointerId)}catch{}});
   card.addEventListener('pointermove',e=>{
     if(!state.on||!fine.matches||e.pointerType==='touch')return;const d=state.cDrag;
     if(d&&d.id===e.pointerId){const x=e.clientX-d.x,y=e.clientY-d.y;if(!d.moved&&Math.hypot(x,y)<6)return;d.moved=true;card.classList.add('is-dragging');setSpring({x:clamp(x*.55,-55,55),y:clamp(y*.28,-24,35),rx:clamp(-y*.06,-12,12),ry:clamp(x*.08,-15,15),rz:clamp(x*.10,-11,11)});return}
     const rect=card.getBoundingClientRect(),x=clamp(2*(e.clientX-rect.left)/rect.width-1,-1,1),y=clamp(2*(e.clientY-rect.top)/rect.height-1,-1,1);setSpring({x:0,y:0,rx:-y*10,ry:x*13,rz:0});
   });
   function endCard(e){const d=state.cDrag;if(!d||d.id!==e.pointerId)return;state.cDrag=null;card.classList.remove('is-dragging');if(d.moved)state.suppressCard=performance.now()+260;if(card.hasPointerCapture(e.pointerId))card.releasePointerCapture(e.pointerId);resetCard()}
   card.addEventListener('pointerup',endCard);card.addEventListener('pointercancel',endCard);card.addEventListener('lostpointercapture',endCard);
   card.addEventListener('pointerleave',()=>{if(!state.cDrag)resetCard()});card.addEventListener('blur',resetCard);
   card.addEventListener('click',e=>{if(performance.now()<state.suppressCard&&e.detail!==0){e.preventDefault();return}resetCard();const flipped=card.classList.toggle('is-flipped');card.setAttribute('aria-pressed',String(flipped));card.setAttribute('aria-label',flipped?'Show portrait side of Saqib Kakar’s professional identity card':'Show credentials side of Saqib Kakar’s professional identity card')});
 }
 if('IntersectionObserver'in window){
   if(footer){const ob=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){footer.classList.add('is-visible');ob.disconnect()}},{threshold:.1});ob.observe(footer)}
   if(marquee){new IntersectionObserver(es=>{marquee.classList.toggle('is-offscreen',!es[0].isIntersecting)},{rootMargin:'80px'}).observe(marquee)}
 }else if(footer)footer.classList.add('is-visible');
 document.addEventListener('visibilitychange',()=>{if(marquee)marquee.classList.toggle('is-document-hidden',document.hidden);if(!document.hidden){state.last=0;refresh()}});
 window.addEventListener('scroll',()=>{state.scrollDirty=true;request()},{passive:true});
 window.addEventListener('resize',refresh,{passive:true});
 if('ResizeObserver'in window){const ro=new ResizeObserver(refresh);ro.observe(document.body);if(gallery)ro.observe(gallery)}
 const watch=(m,f)=>m.addEventListener?m.addEventListener('change',f):m.addListener(f);watch(reduce,setMotion);watch(wide,setMotion);
 setMotion();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(refresh);window.addEventListener('load',refresh,{once:true});
})();