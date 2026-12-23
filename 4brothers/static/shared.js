const products=JSON.parse(document.getElementById("catalogue-data").textContent);
const themes={Pizza:["#390b20","#8f2948","#f1dfd2"],Burgers:["#43201c","#a95b35","#f1e0cb"],Rolls:["#102f29","#427c63","#e7dfc7"],Pasta:["#30201f","#88574a","#e5d3c1"],Sides:["#192f24","#6a8050","#e2e6d1"],Deals:["#562605","#ba620e","#ffda77"],Drinks:["#2f170b","#bd8b19","#fbe3a8"],"Hot drinks":["#37251a","#bf8d53","#f2e1c8"]};
const escapeHTML=s=>String(s).replace(/[&<>"\x27]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","\x27":"&#39;"}[c]));const byId=Object.assign(Object.create(null),Object.fromEntries(products.map(p=>[p.id,p])));for(const p of products)for(const opt of p.options||[])byId[p.id+"-"+opt[0]]={...p,id:p.id+"-"+opt[0],name:p.name+" · "+opt[0],price:opt[1],unit:"",options:[]};const money=n=>"PKR "+n.toLocaleString("en-PK");const priceLabel=p=>(p.options?.length?"From ":"")+money(p.price)+(p.unit?" / "+p.unit:"");const $=id=>document.getElementById(id);let serial=0;
// All product illustrations are original procedural SVGs; replace with transparent shop photographs for launch.
function artwork(p, eager=false){
 if(!p)return '<div class="food-placeholder">Photography coming soon</div>';
 if(p.image)return '<img class="food-art photo" src="'+escapeHTML(p.image)+'" alt="" decoding="async" fetchpriority="low" loading="'+(eager?'eager':'lazy')+'" width="720" height="540">';
 return '<div class="food-placeholder" aria-hidden="true"><span class="placeholder-mark">4B</span><span>'+escapeHTML(p.category)+'</span><small>Photography coming soon</small></div>';
}

export {products,themes,escapeHTML,byId,money,priceLabel,$,artwork};
