let lang="ar", all=[], category="all", phone="33754039608";
const $=id=>document.getElementById(id);
const tr=(ar,fr)=>lang==="ar"?ar:fr;
const wa=()=>`https://wa.me/${phone}`;
async function init(){
 const c=await fetch("/api/config").then(r=>r.json()); phone=c.phone;
 all=await fetch("/api/products").then(r=>r.json());
 $("contact").href=wa()+"?text="+encodeURIComponent(tr("مرحباً، أود الاستفسار عن منتجاتكم.","Bonjour, je souhaite avoir des informations sur vos produits."));
 $("phoneText").textContent="07 54 03 96 08";
 render();
}
function render(){
 document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";
 $("langBtn").textContent=lang==="ar"?"Français":"العربية";
 $("subtitle").textContent=tr("عروض ومنتجات مختارة لكم","Promotions et produits sélectionnés pour vous");
 $("promo").textContent=tr("اكتشفوا عروضنا ومنتجاتنا","Découvrez nos produits et promotions");
 $("search").placeholder=tr("ابحث عن منتج...","Rechercher un produit...");
 $("pickup").textContent=tr("الطلبات والاستفسارات عبر واتساب — الاستلام من المحل فقط","Commandes et renseignements par WhatsApp — retrait en magasin uniquement");
 $("contact").textContent=tr("تواصل معنا عبر WhatsApp","Contactez-nous sur WhatsApp");
 const q=$("search").value.toLowerCase();
 const cats=[...new Set(all.map(p=>lang==="ar"?p.category_ar:p.category_fr).filter(Boolean))];
 $("categories").innerHTML=`<button class="chip ${category==="all"?"active":""}" data-cat="all">${tr("الكل","Tout")}</button>`+cats.map(c=>`<button class="chip ${category===c?"active":""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("");
 $("categories").querySelectorAll("button").forEach(b=>b.onclick=()=>{category=b.dataset.cat;render()});
 const items=all.filter(p=>{
  const name=(lang==="ar"?p.name_ar:p.name_fr).toLowerCase();
  const cat=lang==="ar"?p.category_ar:p.category_fr;
  return (category==="all"||cat===category)&&(!q||name.includes(q)||(p.description_ar+" "+p.description_fr).toLowerCase().includes(q));
 });
 $("count").textContent=tr(`${items.length} منتج`,` ${items.length} produit(s)`);
 $("products").innerHTML=items.length?items.map(p=>{
  const name=lang==="ar"?p.name_ar:p.name_fr, desc=lang==="ar"?p.description_ar:p.description_fr;
  const msg=tr(`مرحباً، أريد الاستفسار عن ${name}.`,`Bonjour, je souhaite des informations sur ${name}.`);
  return `<article class="card">${p.featured?`<span class="badge">${tr("عرض مميز","À LA UNE")}</span>`:""}<img src="${p.image?esc(p.image):"/logo.jpg"}" alt="${esc(name)}"><div class="card-body"><h3>${esc(name)}</h3><div class="desc">${esc(desc||"")}</div><div class="price">${p.price?esc(p.price):""} ${p.old_price?`<span class="old">${esc(p.old_price)}</span>`:""}</div><a class="whatsapp" target="_blank" rel="noopener" href="${wa()}?text=${encodeURIComponent(msg)}">${tr("استفسر عبر واتساب","Demander sur WhatsApp")}</a></div></article>`;
 }).join(""):`<div class="empty">${tr("لا توجد منتجات حالياً","Aucun produit pour le moment")}</div>`;
}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("langBtn").onclick=()=>{lang=lang==="ar"?"fr":"ar";category="all";render()};
$("search").addEventListener("input",render);
init();
