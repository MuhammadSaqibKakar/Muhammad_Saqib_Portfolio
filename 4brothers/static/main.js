import {$} from "./shared.js";
import {initCarousel} from "./carousel.js";
import {initMenu} from "./menu.js";
import {initBuilder} from "./builder.js";
initCarousel();initMenu();initBuilder();
$("navToggle").addEventListener("click",()=>{let open=$("navlinks").classList.toggle("open");$("navToggle").setAttribute("aria-expanded",String(open))});$("navlinks").addEventListener("click",e=>{if(e.target.closest("a")){$("navlinks").classList.remove("open");$("navToggle").setAttribute("aria-expanded","false")}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){$("navlinks").classList.remove("open");$("navToggle").setAttribute("aria-expanded","false")}});
if("IntersectionObserver" in window&&!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.classList.add("js");let io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add("visible");io.unobserve(e.target)}}),{threshold:.1});document.querySelectorAll(".reveal").forEach(n=>io.observe(n));let ticking=false;window.addEventListener("scroll",()=>{if(ticking)return;ticking=true;requestAnimationFrame(()=>{let s=$("storyArt"),r=s.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight){let t=Math.max(-1,Math.min(1,(innerHeight/2-r.top-r.height/2)/innerHeight));s.style.setProperty("--lift",(t*35)+"px");s.style.setProperty("--tilt",(t*8)+"deg")}ticking=false})},{passive:true})}
$("year").textContent=new Date().getFullYear();
if(window.gsap&&window.ScrollTrigger&&!matchMedia("(prefers-reduced-motion: reduce)").matches){gsap.registerPlugin(ScrollTrigger);gsap.fromTo(".story-visual",{clipPath:"inset(12% 8% 12% 8% round 40%)"},{clipPath:"inset(0% 0% 0% 0% round 12px)",ease:"none",scrollTrigger:{trigger:".story-visual",start:"top 90%",end:"center 48%",scrub:1}});gsap.fromTo(".builder .basket",{y:35,opacity:.65},{y:0,opacity:1,duration:.8,ease:"power3.out",scrollTrigger:{trigger:".basket",start:"top 88%",once:true}});gsap.fromTo(".product",{opacity:0,y:22},{opacity:1,y:0,stagger:.035,duration:.55,ease:"power2.out",scrollTrigger:{trigger:"#productGrid",start:"top 88%",once:true},clearProps:"opacity,transform"});}

