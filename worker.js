const json = (data, status=200) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8" }
});
const corsHeaders = { "cache-control": "no-store" };

function b64url(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
function fromB64url(s) {
  s=s.replace(/-/g,"+").replace(/_/g,"/");
  while(s.length%4)s+="=";
  return Uint8Array.from(atob(s),c=>c.charCodeAt(0));
}
async function sign(value, secret) {
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(value))));
}
async function makeToken(env) {
  const payload=b64url(new TextEncoder().encode(JSON.stringify({exp:Date.now()+8*60*60*1000})));
  return payload+"."+await sign(payload,env.SESSION_SECRET);
}
async function authorized(request,env) {
  const cookie=request.headers.get("Cookie")||"";
  const token=(cookie.match(/(?:^|;\s*)bm_admin=([^;]+)/)||[])[1];
  if(!token)return false;
  const [payload,sig]=token.split(".");
  if(!payload||!sig||sig!==await sign(payload,env.SESSION_SECRET))return false;
  try{return JSON.parse(new TextDecoder().decode(fromB64url(payload))).exp>Date.now()}catch{return false}
}
const authError=()=>json({error:"Unauthorized"},401);
function cookie(value,maxAge=28800) {
  return `bm_admin=${value}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}
async function readForm(request) {
  const form=await request.formData();
  const obj={};
  for(const [k,v] of form.entries()) if(typeof v==="string") obj[k]=v;
  return {form,obj};
}
async function handle(request,env) {
  const url=new URL(request.url), path=url.pathname, method=request.method;
  if(path==="/api/config" && method==="GET") return json({phone:env.SHOP_PHONE||"33754039608"});
  if(path==="/api/products" && method==="GET") {
    const {results}=await env.DB.prepare("SELECT * FROM products WHERE active=1 ORDER BY featured DESC,id DESC").all();
    return json(results);
  }
  if(path==="/api/login" && method==="POST") {
    const body=await request.json().catch(()=>({}));
    if(body.username!==env.ADMIN_USERNAME || body.password!==env.ADMIN_PASSWORD)
      return json({error:"Identifiants incorrects"},401);
    const token=await makeToken(env);
    return new Response(JSON.stringify({ok:true,username:env.ADMIN_USERNAME}),{
      headers:{"content-type":"application/json","set-cookie":cookie(token)}
    });
  }
  if(path==="/api/logout" && method==="POST")
    return new Response(JSON.stringify({ok:true}),{headers:{"content-type":"application/json","set-cookie:":"" ,"set-cookie":cookie("",0)}});
  if(path==="/api/me" && method==="GET") return json({authenticated:await authorized(request,env),username:env.ADMIN_USERNAME});
  if(path.startsWith("/api/admin/")) {
    if(!await authorized(request,env)) return authError();
    if(path==="/api/admin/products" && method==="GET") {
      const {results}=await env.DB.prepare("SELECT * FROM products ORDER BY id DESC").all(); return json(results);
    }
    if(path==="/api/admin/products" && method==="POST") {
      const {form,obj}=await readForm(request);
      if(!obj.name_ar?.trim()||!obj.name_fr?.trim()) return json({error:"اسم المنتج مطلوب باللغتين"},400);
      let image=obj.image||"";
      const file=form.get("image");
      if(file && typeof file!=="string" && file.size) {
        if(file.size>5*1024*1024)return json({error:"الصورة أكبر من 5MB"},400);
        const ext=(file.type==="image/png"?"png":file.type==="image/webp"?"webp":file.type==="image/gif"?"gif":"jpg");
        const key=crypto.randomUUID()+"."+ext;
        await env.IMAGES.put(key,file.stream(),{httpMetadata:{contentType:file.type}});
        image="/img/"+key;
      }
      const result=await env.DB.prepare(`INSERT INTO products
      (name_ar,name_fr,description_ar,description_fr,category_ar,category_fr,price,old_price,image,featured,active)
      VALUES(?,?,?,?,?,?,?,?,?,?,?)`).bind(obj.name_ar,obj.name_fr,obj.description_ar||"",obj.description_fr||"",obj.category_ar||"",obj.category_fr||"",obj.price||"",obj.old_price||"",image,obj.featured==="1"?1:0,obj.active==="0"?0:1).run();
      return json(await env.DB.prepare("SELECT * FROM products WHERE id=?").bind(result.meta.last_row_id).first());
    }
    const match=path.match(/^\/api\/admin\/products\/(\d+)$/);
    if(match) {
      const id=Number(match[1]);
      if(method==="DELETE") {
        const old=await env.DB.prepare("SELECT image FROM products WHERE id=?").bind(id).first();
        if(old?.image?.startsWith("/img/")) await env.IMAGES.delete(old.image.slice(5));
        await env.DB.prepare("DELETE FROM products WHERE id=?").bind(id).run(); return json({ok:true});
      }
      if(method==="PUT") {
        const {form,obj}=await readForm(request);
        const old=await env.DB.prepare("SELECT * FROM products WHERE id=?").bind(id).first();
        if(!old)return json({error:"Product not found"},404);
        let image=obj.image||old.image;
        const file=form.get("image");
        if(file && typeof file!=="string" && file.size) {
          if(file.size>5*1024*1024)return json({error:"الصورة أكبر من 5MB"},400);
          const ext=(file.type==="image/png"?"png":file.type==="image/webp"?"webp":file.type==="image/gif"?"gif":"jpg");
          const key=crypto.randomUUID()+"."+ext;
          await env.IMAGES.put(key,file.stream(),{httpMetadata:{contentType:file.type}});
          if(old.image?.startsWith("/img/")) await env.IMAGES.delete(old.image.slice(5));
          image="/img/"+key;
        }
        await env.DB.prepare(`UPDATE products SET name_ar=?,name_fr=?,description_ar=?,description_fr=?,category_ar=?,category_fr=?,price=?,old_price=?,image=?,featured=?,active=? WHERE id=?`)
        .bind(obj.name_ar||old.name_ar,obj.name_fr||old.name_fr,obj.description_ar??old.description_ar,obj.description_fr??old.description_fr,obj.category_ar??old.category_ar,obj.category_fr??old.category_fr,obj.price??old.price,obj.old_price??old.old_price,image,obj.featured==="1"?1:0,obj.active==="0"?0:1,id).run();
        return json(await env.DB.prepare("SELECT * FROM products WHERE id=?").bind(id).first());
      }
    }
  }
  if(path.startsWith("/img/") && method==="GET") {
    const object=await env.IMAGES.get(path.slice(5));
    if(!object)return new Response("Not found",{status:404});
    const headers=new Headers(); object.writeHttpMetadata(headers); headers.set("etag",object.httpEtag); headers.set("cache-control","public, max-age=31536000, immutable");
    return new Response(object.body,{headers});
  }
  return env.ASSETS.fetch(request);
}
export default { async fetch(request,env) {
  try {
    const response=await handle(request,env);
    if(response.headers.get("content-type")?.includes("application/json")) {
      const h=new Headers(response.headers); h.set("cache-control","no-store");
      return new Response(response.body,{status:response.status,headers:h});
    }
    return response;
  } catch(e) { return json({error:"Server error",detail:env.ENVIRONMENT==="development"?String(e):undefined},500); }
}};
