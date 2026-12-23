import {$} from "./shared.js?v=5";
import {initCarousel} from "./carousel.js?v=5";
import {initMenu} from "./menu.js?v=5";
import {initBuilder} from "./builder.js?v=5";

initCarousel();
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
let catalogueReady=false, catalogueObserver;
function initCatalogue(){
 if(catalogueReady)return;
 catalogueReady=true;
 catalogueObserver?.disconnect();
 initMenu();initBuilder();
 // The carousel and CSS reveals operate independently of GSAP. Only load
 // the larger desktop scroll effects when visiting the lower sections.
 if(!reduced&&!matchMedia("(max-width:820px)").matches)loadScrollEffects();
}
function loadScript(src){
 return new Promise((resolve,reject)=>{
  const script=document.createElement("script");script.src=src;script.async=true;
  script.onload=resolve;script.onerror=reject;document.head.append(script);
 });
}
async function loadScrollEffects(){
 try{
  if(!window.gsap)await loadScript("vendor/gsap.min.js");
  if(!window.ScrollTrigger)await loadScript("vendor/ScrollTrigger.min.js");
  gsap.registerPlugin(ScrollTrigger);
  gsap.fromTo(".story-visual",{clipPath:"inset(12% 8% 12% 8% round 40%)"},{clipPath:"inset(0% 0% 0% 0% round 12px)",ease:"none",scrollTrigger:{trigger:".story-visual",start:"top 90%",end:"center 48%",scrub:1}});
  gsap.fromTo(".builder .basket",{y:35,opacity:.65},{y:0,opacity:1,duration:.8,ease:"power3.out",scrollTrigger:{trigger:".basket",start:"top 88%",once:true}});
 }catch(e){ /* CSS reveals and ordering remain usable if these optional scripts fail. */ }
}
document.addEventListener("click",e=>{
 const link=e.target.closest('a[href="#story"],a[href="#menu"],a[href="#builder"],a[href="#basket"]');
 if(link)initCatalogue();
},{capture:true});
if(["#story","#menu","#builder","#basket"].includes(location.hash))initCatalogue();
window.addEventListener("hashchange",()=>{if(["#story","#menu","#builder","#basket"].includes(location.hash))initCatalogue()});
if(!catalogueReady){
 if("IntersectionObserver" in window){
  catalogueObserver=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))initCatalogue()},{threshold:.05});
  for(const id of ["story","menu","builder"])catalogueObserver.observe($(id));
 }else initCatalogue();
}
try{if(Object.keys(JSON.parse(localStorage.getItem("4brothers-order-v2")||"{}")).length)initCatalogue()}catch{}
$("navToggle").addEventListener("click",()=>{let open=$("navlinks").classList.toggle("open");$("navToggle").setAttribute("aria-expanded",String(open))});
$("navlinks").addEventListener("click",e=>{if(e.target.closest("a")){$("navlinks").classList.remove("open");$("navToggle").setAttribute("aria-expanded","false")}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){$("navlinks").classList.remove("open");$("navToggle").setAttribute("aria-expanded","false")}});
if("IntersectionObserver" in window&&!reduced){
 document.documentElement.classList.add("js");
 let io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add("visible");io.unobserve(e.target)}}),{threshold:.1});
 document.querySelectorAll(".reveal").forEach(n=>io.observe(n));
 let ticking=false;
 window.addEventListener("scroll",()=>{
  if(ticking)return;ticking=true;
  requestAnimationFrame(()=>{let s=$("storyArt"),r=s.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight){let t=Math.max(-1,Math.min(1,(innerHeight/2-r.top-r.height/2)/innerHeight));s.style.setProperty("--lift",(t*35)+"px");s.style.setProperty("--tilt",(t*8)+"deg")}ticking=false})
 },{passive:true});
}
$("year").textContent=new Date().getFullYear();
