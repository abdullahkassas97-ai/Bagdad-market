let lang="ar", products=[];
const $=id=>document.getElementById(id), form=$("productForm");
const T={
 ar:{login:"تسجيل دخول الإدارة",dash:"إدارة المنتجات",add:"إضافة منتج جديد",list:"المنتجات الحالية",save:"حفظ المنتج",reset:"تفريغ الحقول",logout:"تسجيل الخروج",back:"الموقع",featured:"عرض مميز",active:"ظاهر للزبائن",edit:"تعديل",del:"حذف",confirm:"هل تريد حذف هذا المنتج؟",saved:"تم الحفظ بنجاح",error:"حدث خطأ، حاول مرة أخرى",empty:"لا توجد منتجات بعد",fr:"Français",ar:"العربية"},
 fr:{login:"Connexion administrateur",dash:"Gestion des produits",add:"Ajouter un produit",list:"Produits actuels",save:"Enregistrer",reset:"Vider le formulaire",logout:"Déconnexion",back:"Voir le site",featured:"À la une",active:"Visible aux clients",edit:"Modifier",del:"Supprimer",confirm:"Supprimer ce produit ?",saved:"Enregistré avec succès",error:"Une erreur est survenue",empty:"Aucun produit",fr:"العربية",ar:"العربية"}
};
const t=k=>T[lang][k]||k;
async function api(url,opts={}){const r=await fetch(url,opts);if(!r.ok){let e={};try{e=await r.json()}catch{}throw Error(e.error||"Request failed")}return r.json()}
function setLang(){document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";$("loginTitle").textContent=t("login");$("dashTitle").textContent=t("dash");$("formTitle").textContent=t("add");$("listTitle").textContent=t("list");$("saveBtn").textContent=t("save");$("resetBtn").textContent=t("reset");$("logout").textContent=t("logout");$("back").textContent=t("back");$("featuredLabel").textContent=t("featured");$("activeLabel").textContent=t("active");$("langAdmin").textContent=t("fr")}
async function check(){try{const m=await api("/api/me");if(m.authenticated){$("loginBox").classList.add("hidden");$("dashboard").classList.remove("hidden");await load()}else{$("loginBox").classList.remove("hidden");$("dashboard").classList.add("hidden")}}catch{}}
$("loginForm").onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));try{await api("/api/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(d)});$("loginError").textContent="";await check()}catch(err){$("loginError").textContent=err.message}};
$("logout").onclick=async()=>{await api("/api/logout",{method:"POST"});check()};
$("langAdmin").onclick=()=>{lang=lang==="ar"?"fr":"ar";setLang();render()};
$("resetBtn").onclick=()=>reset();
function reset(){form.reset();form.elements.id.value="";form.elements.image.value="";form.elements.active.checked=true;$("formTitle").textContent=t("add");$("formMsg").textContent=""}
form.onsubmit=async e=>{e.preventDefault();const fd=new FormData(form);const id=fd.get("id");fd.delete("imageFile");const file=form.elements.imageFile.files[0];if(file)fd.append("image",file);else fd.delete("image");
fd.set("featured",form.elements.featured.checked?"1":"0");fd.set("active",form.elements.active.checked?"1":"0");
try{await api(id?"/api/admin/products/"+id:"/api/admin/products",{method:id?"PUT":"POST",body:fd});$("formMsg").textContent=t("saved");reset();await load()}catch(err){$("formMsg").textContent=err.message||t("error")}};
async function load(){products=await api("/api/admin/products");render()}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function render(){$("list").innerHTML=products.length?products.map(p=>`<div class="admin-item"><img src="${p.image||"/logo.jpg"}"><div class="grow"><b>${esc(lang==="ar"?p.name_ar:p.name_fr)}</b><div class="hint">${esc(p.price)} ${p.active?"":" • Hidden"}</div></div><div class="row"><button class="btn light" data-edit="${p.id}">${t("edit")}</button><button class="btn danger" data-del="${p.id}">${t("del")}</button></div></div>`).join(""):`<p class="hint">${t("empty")}</p>`;
$("list").querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>edit(+b.dataset.edit));$("list").querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>del(+b.dataset.del))}
function edit(id){const p=products.find(x=>x.id===id);if(!p)return;for(const k of ["id","name_ar","name_fr","description_ar","description_fr","category_ar","category_fr","price","old_price","image"])form.elements[k].value=p[k]||"";form.elements.featured.checked=!!p.featured;form.elements.active.checked=!!p.active;$("formTitle").textContent=t("edit");window.scrollTo({top:0,behavior:"smooth"})}
async function del(id){if(!confirm(t("confirm")))return;await api("/api/admin/products/"+id,{method:"DELETE"});await load()}
setLang();check();
