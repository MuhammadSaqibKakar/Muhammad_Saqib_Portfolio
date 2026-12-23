import {products, themes, $, priceLabel} from "./shared.js?v=5";

// Outer shade, saturated midtone and studio light behind each dish.
const lighting = {
 pizza:["#16130e","#88411b","#ffb237"],
 tikka:["#24140c","#a53913","#ffb13e"],
 malai:["#20190d","#6d5223","#f6d181"],
 crown:["#22120d","#ad3c17","#ffc146"],
 burger:["#171410","#7a441d","#ffb83e"],
 beef:["#21110e","#a93419","#f08a36"],
 zinger:["#20170e","#9a5620","#ffd15b"],
 shawarma:["#20170d","#604720","#dca951"],
 sandwich:["#22190d","#86501d","#ffc45f"],
 pasta:["#1c160e","#725027","#ffdc88"],
 fettuccine:["#1c160e","#735225","#ffda89"],
 wings:["#210f0c","#a62c18","#ff7139"],
 fries:["#25190c","#a05a14","#ffdd56"],
 loaded:["#21160e","#995018","#ffc64c"],
 garlic:["#211a0f","#7e5b2e","#ffe293"],
 combo:["#20100d","#a22d17","#ffb63b"]
};

function lightStage(product, direction){
 const backdrop = $("heroLighting");
 const layer = document.createElement("div");
 const [base,accent] = themes[product.category];
 const [shade,middle,light] = lighting[product.art] ?? [base, product.color || accent, "#ffce88"];
 layer.style.setProperty("--shade",shade);
 layer.style.setProperty("--middle",middle);
 layer.style.setProperty("--light",light);
 if(!direction){
  backdrop.replaceChildren(layer);
  return;
 }
 // The incoming light follows the dish. Only transform and opacity animate,
 // so the gradients don't need to be repainted on each frame.
 // Bound GPU memory when several inputs arrive in a single frame.
 if(backdrop.childElementCount===3) backdrop.children[1].remove();
 backdrop.append(layer);
 const fade = layer.animate([
  {opacity:0,transform:"translateX("+Math.sign(direction)*12+"%)"},
  {opacity:1,transform:"translateX(0)"}
 ],{duration:680,easing:"cubic-bezier(.22,.72,.23,1)"});
 fade.onfinish = () => {
  // A second swipe may already be painting a newer layer.
  while(layer.previousElementSibling) layer.previousElementSibling.remove();
 };
}

export function initCarousel(){
 const items = products.filter(p => p.featured && p.heroImage);
 const count = items.length;
 const stage = $("stage"), hero = $("home"), orbit = $("orbit");
 const motion = matchMedia("(prefers-reduced-motion: reduce)");
 if(count < 2){
  for(const id of ["prev","next","progress"]) $(id).hidden = true;
 }
 if(!count){
  stage.hidden = true;
  $("heroName").textContent = "Explore our signatures";
  $("heroPrice").textContent = "";
  return;
 }

 // Prioritise only the current slide. Nearby slides are prepared after it
 // decodes; a slow connection must never advance to an empty slot.
 const wrap = n => ((n % count) + count) % count;
 const mobile = matchMedia("(max-width: 820px)").matches;
 const radius = count === 1 ? 0 : mobile || count < 5 ? 2 : 3;
 const slots = new Map();
 orbit.classList.toggle("compact",count < 5);
 let position = 0, timer, playing = !motion.matches && count > 1, onScreen = true;
 let started = false, pending = false;
 let initial = orbit.querySelector("[data-initial]");
 function bindButton(button,key){
  button.addEventListener("click",()=>{
   if(key!==position)return navigate(key-position);
   if(count>1){playing=!playing;wheelSteps=0;schedule()}
  });
 }
 if(initial){slots.set(0,initial);bindButton(initial,0)}
 function place(key){
  const distance = key - position, depth = Math.abs(distance);
  const product = items[wrap(key)];
  let button = slots.get(key);
  if(!button){
   button = document.createElement("button");
   button.type = "button";
   button.className = "orbit-item has-cutout";
   bindButton(button,key);
   slots.set(key,button);
   orbit.append(button);
  }
  button.style.setProperty("--offset",distance);
  button.style.setProperty("--depth",depth);
  button.dataset.depth = depth;
  button.style.zIndex = 10 - depth;
  button.tabIndex = depth > 1 ? -1 : 0;
  button.setAttribute("aria-hidden",String(depth > 1));
  button.setAttribute("aria-current",String(!depth));
  button.classList.toggle("active",!depth);
  if(depth || count===1)button.setAttribute("aria-label","Feature " + product.name);
  else labelPlayback(button);
  return button;
 }
 function loadImage(src,priority){
  return new Promise((resolve,reject)=>{
   const image = new Image(440,440);
   image.className = "food-art hero-cutout";
   image.alt = "";
   image.draggable = false;
   image.decoding = "async";
   image.fetchPriority = priority;
   let settled=false;
   const finish=ok=>{if(settled)return;settled=true;clearTimeout(timeout);image.onload=image.onerror=null;ok?resolve(image):reject(new Error("Image unavailable"))};
   // Some mobile browsers leave a failed connection hanging indefinitely.
   const timeout=setTimeout(()=>finish(false),18000);
   image.onload=()=>{if(image.decode)image.decode().then(()=>finish(true),()=>finish(image.naturalWidth>0));else finish(true)};
   image.onerror=()=>finish(false);
   image.src=src;
  });
 }
 function ensureSlot(key,priority="low"){
  const button=slots.get(key)||place(key);
  if(button.dataset.ready==="true")return Promise.resolve(true);
  if(button.loadPromise)return button.loadPromise;
  const p=items[wrap(key)], small=p.heroImage.replace(/\.webp$/,"-mobile.webp");
  button.loadPromise=loadImage(mobile?small:p.heroImage,priority)
   .catch(err=>mobile?loadImage(p.heroImage,priority):Promise.reject(err))
   .then(image=>{button.replaceChildren(image);button.dataset.ready="true";return true},()=>false)
   .finally(()=>{button.loadPromise=null});
  return button.loadPromise;
 }
 function prepareNeighbours(){
  if(count<2)return;
  const at=position;
  // The next slide is requested first. Previous/outer slots cannot compete
  // with the initial image or the next automatic transition.
  ensureSlot(at+1,"auto").then(()=>{
   if(position!==at)return;
   ensureSlot(at-1,"low").then(()=>{
    if(position!==at||mobile||radius<2)return;
    ensureSlot(at+2,"low");ensureSlot(at-2,"low");
   });
  });
 }
 function labelPlayback(button){
  button.setAttribute("aria-label",(playing?"Pause":"Play")+" carousel, "+items[wrap(position)].name);
 }
 function show(step){
  position += step;
  for(const [key,button] of slots){
   if(Math.abs(key-position)>radius){
    button.remove();
    slots.delete(key);
   }
  }
  for(let k=position-radius;k<=position+radius;k++) place(k);
  const index = wrap(position), p = items[index];
  lightStage(p,motion.matches ? 0 : step);
  $("heroName").textContent = p.name;
  $("heroPrice").textContent = priceLabel(p);
  if(step && !motion.matches){
   $("caption").animate([{opacity:.35,transform:"translateY(9px)"},{opacity:1,transform:"none"}],
    {duration:420,easing:"cubic-bezier(.2,.75,.25,1)"});
  }
 }
 const interval = 4200;
 let progress;
 function schedule(){
  clearTimeout(timer);
  progress?.cancel();
  if(count>1&&slots.get(position))labelPlayback(slots.get(position));
  hero.classList.toggle("at-rest",!playing || document.hidden || !onScreen || pending);
  if(!started||pending||!playing||document.hidden||!onScreen)return;
  if(!motion.matches)progress=$("progress").animate(
   [{transform:"scaleX(0)"},{transform:"scaleX(1)"}],{duration:interval});
  timer=setTimeout(()=>transition(1),interval);
 }
 async function transition(step){
  if(!step||pending||count<2)return;
  pending=true;
  stage.setAttribute("aria-busy","true");
  schedule();
  let indicator;
  if(slots.get(position+step)?.dataset.ready!=="true"){
   indicator=setTimeout(()=>stage.classList.add("waiting-for-image"),300);
  }
  const ready=await ensureSlot(position+step,"high");
  clearTimeout(indicator);
  stage.classList.remove("waiting-for-image");
  stage.removeAttribute("aria-busy");
  // Keep the previous food, price and caption on a slow or failed download.
  if(ready)show(step);
  pending=false;
  if(ready)prepareNeighbours();
  schedule();
 }
 let wheelSteps=0;
 function navigate(step,wheel=false){
  if(!wheel)wheelSteps=0;
  playing=false;
  schedule();
  if(step)transition(step);
 }
 show(0);
 // The inline preview is visible before JavaScript, while the larger picture
 // loads. Automatic movement starts only after that request has settled.
 ensureSlot(0,"high").then(()=>{started=true;prepareNeighbours();schedule()});
 if(count===1)return;
 $("prev").addEventListener("click",()=>navigate(-1));
 $("next").addEventListener("click",()=>navigate(1));
 motion.addEventListener("change",()=>{if(motion.matches)navigate(0)});
 document.addEventListener("visibilitychange",schedule);
 new IntersectionObserver(([entry])=>{
  if(onScreen!==entry.isIntersecting){onScreen=entry.isIntersecting;schedule()}
 }).observe(stage);
 stage.addEventListener("keydown",e=>{
  if(e.key!=="ArrowRight" && e.key!=="ArrowLeft") return;
  e.preventDefault();
  if(e.target!==stage) stage.focus({preventScroll:true});
  navigate(e.key==="ArrowRight"?1:-1);
 });
 let touch;
 stage.addEventListener("touchstart",e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
 stage.addEventListener("touchcancel",()=>{touch=null});
 stage.addEventListener("touchend",e=>{
  if(!touch)return;
  const end=e.changedTouches[0], dx=end.clientX-touch.clientX, dy=end.clientY-touch.clientY;
  touch=null;
  if(Math.abs(dx)>36 && Math.abs(dx)>Math.abs(dy)*1.2) navigate(dx<0?1:-1);
 },{passive:true});

 // Horizontal swipes loop freely. Vertical wheels can scroll the page after
 // a complete circuit, or immediately when the stage is partly off screen.
 let lastStep=-Infinity, travel=0, lastEvent=-Infinity;
 stage.addEventListener("wheel",e=>{
  if(e.ctrlKey || e.metaKey || !e.cancelable)return;
  const horizontal=Math.abs(e.deltaX)>Math.abs(e.deltaY);
  const delta=(horizontal?e.deltaX:e.deltaY)*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
  if(!delta)return;
  const direction=Math.sign(delta), now=performance.now(), bounds=stage.getBoundingClientRect();
  if(!horizontal && (bounds.top<0 || bounds.bottom>innerHeight || wheelSteps*direction>=count)){
   travel=0;
   return;
  }
  e.preventDefault();
  if(playing) navigate(0);
  if(now-lastEvent>160 || Math.sign(travel)!==direction) travel=0;
  lastEvent=now;
  if(now-lastStep<410)return;
  travel+=delta;
  if(Math.abs(travel)<30)return;
  lastStep=now;
  travel=0;
  wheelSteps=horizontal?0:wheelSteps+direction;
  navigate(direction,true);
 },{passive:false});
 stage.addEventListener("pointerleave",()=>{wheelSteps=0;travel=0});
 schedule();
}
