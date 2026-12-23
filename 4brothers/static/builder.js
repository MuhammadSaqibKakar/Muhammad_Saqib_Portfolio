import {products,themes,escapeHTML,byId,money,priceLabel,$,artwork} from "./shared.js";
export function initBuilder(){
let builderCategory="All";
const builderCategories=["All",...Object.keys(themes)].filter(c=>c==="All"||products.some(p=>p.category===c));
builderCategories.forEach(c=>{const b=document.createElement("button");b.type="button";b.className="builder-filter";b.textContent=c;b.dataset.category=c;b.addEventListener("click",()=>{builderCategory=c;renderPicker()});$("builderFilters").append(b)});
function renderPicker(){
 const shown=products.filter(p=>builderCategory==="All"||p.category===builderCategory);
 $("pickCount").textContent=shown.length+" product"+(shown.length===1?"":"s");
 [...$("builderFilters").children].forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.category===builderCategory)));
 $("pickGrid").innerHTML=shown.map((p,i)=>'<button type="button" style="--delay:'+Math.min(i,8)*38+'ms" class="pick" data-add="'+p.id+'" aria-label="Add '+escapeHTML(p.name)+' to your order"><div class="pick-image">'+artwork(p)+'<span class="pick-qty" data-pick-qty="'+p.id+'" hidden></span></div><div class="pick-details"><span class="pick-name">'+escapeHTML(p.name)+'</span><span class="pick-price">'+priceLabel(p)+'</span><span class="pick-add" aria-hidden="true">+</span></div></button>').join("");
 updatePickerQuantities();
}
function updatePickerQuantities(){document.querySelectorAll("[data-pick-qty]").forEach(el=>{const q=Object.entries(cart).filter(([id])=>id===el.dataset.pickQty||id.startsWith(el.dataset.pickQty+"-")).reduce((n,[id,q])=>n+q,0);el.hidden=!q;el.textContent=q+" in order";const card=el.closest(".pick");if(card)card.classList.toggle("is-selected",q>0)})}

let cart=Object.create(null),submitting=false,requestKey=null;try{let saved=JSON.parse(localStorage.getItem("4brothers-order-v1")||"{}");for(const [id,q] of Object.entries(saved||{}))if(byId[id]&&Number.isInteger(q)&&q>0&&q<=99)cart[id]=q}catch{}
renderPicker();
let toastTimer;function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),1800)}
const dialog=$("selectionDialog");dialog.querySelector(".dialog-close").onclick=()=>dialog.close();
function openDialog(title,body){$("dialogTitle").textContent=title;$("dialogBody").innerHTML=body;dialog.showModal()}
function chooseSize(p){openDialog("Choose a size",'<p class="demo-note">'+escapeHTML(p.name)+'</p><div class="variant-options">'+p.options.map(([size,amount])=>'<button class="pill" data-size-id="'+p.id+'-'+size+'"><span>'+size+'</span><strong>'+money(amount)+'</strong></button>').join("")+'</div>')}
dialog.addEventListener("click",e=>{const b=e.target.closest("[data-size-id]");if(b){change(b.dataset.sizeId,1);dialog.close()}});
function change(id,delta){if(submitting||!byId[id])return;requestKey=null;const old=cart[id]||0;if(old+delta>99){toast("Maximum 99 units per product");return}if(!old&&delta>0&&Object.keys(cart).length>=50){toast("Select up to 50 different products");return}const q=Math.max(0,old+delta);if(q)cart[id]=q;else delete cart[id];renderCart();
 if(!matchMedia("(prefers-reduced-motion: reduce)").matches){
  const row=$("cartLines").querySelector('[data-add="'+CSS.escape(id)+'"]')?.closest(".cart-line");
  row?.animate([{transform:"translateX(8px)",opacity:.5},{transform:"none",opacity:1}],{duration:310,easing:"ease-out"});
  for(const el of [$("total"),$("mobileTotal"),$("pickGrid").querySelector('[data-add="'+CSS.escape(id)+'"] .pick-qty')]){
   el?.animate([{transform:"scale(.9)"},{transform:"scale(1.06)"},{transform:"none"}],{duration:330,easing:"ease-out"});
  }
 }
 if(delta>0)toast(byId[id].name+" added to your order")}
function renderCart(){
 try{localStorage.setItem("4brothers-order-v1",JSON.stringify(cart))}catch{}
 const entries=Object.entries(cart),count=entries.reduce((n,[id,q])=>n+q,0),total=entries.reduce((n,[id,q])=>n+byId[id].price*q,0);
 $("total").textContent=money(total);$("order").disabled=!count||submitting;$("clearCart").disabled=!count||submitting;$("mobileBox").hidden=!count;$("mobileCount").textContent=count;$("mobileTotal").textContent=money(total);document.body.classList.toggle("has-mobile-box",Boolean(count));
 $("basketSummary").textContent=entries.length?entries.length+" selected product"+(entries.length===1?"":"s"):"No products selected";
 updatePickerQuantities();
 $("cartLines").innerHTML=entries.length?entries.map(([id,q])=>{const p=byId[id];return '<div class="cart-line"><div class="cart-product"><div class="cart-thumb">'+artwork(p)+'</div><div class="cart-product-name"><strong>'+escapeHTML(p.name)+'</strong><small>'+priceLabel(p)+'</small></div></div><div class="stepper"><button type="button" data-minus="'+id+'" aria-label="Remove one '+escapeHTML(p.name)+'">−</button><span aria-label="Quantity">'+q+(p.unit==="kg"?' kg':'')+'</span><button type="button" data-add="'+id+'" aria-label="Add one '+escapeHTML(p.name)+'">+</button></div><span class="line-total">'+money(p.price*q)+'</span></div>'}).join(""):'<div class="basket-empty"><svg aria-hidden="true" width="56" height="56" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M6 16 24 6l18 10-18 10L6 16Z"/><path d="M6 16v16l18 10 18-10V16M24 26v16M15 11l18 10"/></svg><strong>Your order awaits</strong><p>Add a favourite to get started.</p></div>';
}
document.addEventListener("click",e=>{let add=e.target.closest("[data-add]"),minus=e.target.closest("[data-minus]");if(add){const p=byId[add.dataset.add];if(p?.options?.length)chooseSize(p);else change(add.dataset.add,1);}if(minus)change(minus.dataset.minus,-1)});$("clearCart").addEventListener("click",()=>{if(submitting)return;cart=Object.create(null);requestKey=null;renderCart();toast("Your order has been cleared")});$("order").addEventListener("click",()=>{const entries=Object.entries(cart);if(!entries.length)return;openDialog("Your order preview",'<div class="preview-lines">'+entries.map(([id,q])=>'<p>'+escapeHTML(byId[id].name)+' × '+q+' <strong>'+money(byId[id].price*q)+'</strong></p>').join("")+'</div><p class="preview-total">Estimated total: <strong>'+money(entries.reduce((n,[id,q])=>n+byId[id].price*q,0))+'</strong></p><label for="demoBranch">Choose your branch</label><select id="demoBranch"><option>Spinny Road</option><option>Millennium Mall</option><option>Nawa Killi</option><option>Shahbaz Town</option><option>Cantt</option></select><p class="demo-note">This is a website concept; nothing is sent to the restaurant.</p>')});renderCart();
}
