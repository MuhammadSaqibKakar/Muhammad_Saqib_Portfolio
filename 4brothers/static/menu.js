import {products,themes,escapeHTML,byId,priceLabel,$,artwork} from "./shared.js?v=5";
export function initMenu(){
$("storyArt").innerHTML=artwork(products.find(p=>p.image)||products[0]);
$("catalogueCount").textContent="The signature collection / "+products.length+" selections";let active="All";const categories=["All",...Object.keys(themes)].filter(c=>c==="All"||products.some(p=>p.category===c));categories.forEach(c=>{let b=document.createElement("button");b.type="button";b.className="filter";b.textContent=c;b.dataset.category=c;b.setAttribute("aria-pressed",c===active?"true":"false");b.addEventListener("click",()=>{active=c;renderMenu()});$("filters").append(b)});
function renderMenu(){[...$("filters").children].forEach(b=>b.setAttribute("aria-pressed",b.dataset.category===active?"true":"false"));$("productGrid").innerHTML=products.filter(p=>active==="All"||p.category===active).map(p=>'<article class="product"><div class="product-image" style="--tile:'+themes[p.category][2]+'"><small>'+p.category+'</small>'+artwork(p)+(p.imageSource==="campaign"?'<span class="photo-note">Serving suggestion</span>':'')+'</div><div class="product-content"><h3>'+escapeHTML(p.name)+'</h3>'+(p.desc?'<p class="menu-item-desc">'+escapeHTML(p.desc)+'</p>':'')+'<div class="product-bottom"><span class="product-price">'+priceLabel(p)+'</span><button type="button" class="add" data-add="'+p.id+'" aria-label="Add '+escapeHTML(p.name)+' to your order">+</button></div></div></article>').join("")}
renderMenu();

}
