const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const corsHeaders = origin => ({
  "access-control-allow-origin": origin || "",
  "access-control-allow-methods": "GET, POST, PUT, DELETE, OPTIONS",
  "access-control-allow-headers": "content-type",
  "vary": "Origin"
});
function response(data,status=200,origin=""){return new Response(JSON.stringify(data),{status,headers:{...JSON_HEADERS,...corsHeaders(origin)}})}
function decodePart(value){return JSON.parse(atob(value.replace(/-/g,"+").replace(/_/g,"/")))}
function b64url(value){return Uint8Array.from(atob(value.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0))}
async function verifyAccess(request,env){
  const token=request.headers.get("cf-access-jwt-assertion");
  if(!token||!env.ACCESS_TEAM_DOMAIN||!env.ACCESS_AUD||!env.ADMIN_EMAIL)return false;
  try{
    const [head,body,signature]=token.split(".");
    const h=decodePart(head),p=decodePart(body);
    if(h.alg!=="RS256"||p.iss!==`https://${env.ACCESS_TEAM_DOMAIN}`||!(Array.isArray(p.aud)?p.aud:[p.aud]).includes(env.ACCESS_AUD))return false;
    const now=Math.floor(Date.now()/1000);
    if(!p.exp||p.exp<now||(p.nbf&&p.nbf>now)||String(p.email||"").toLowerCase()!==env.ADMIN_EMAIL.toLowerCase())return false;
    const certs=await fetch(`https://${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`).then(r=>r.json());
    const jwk=certs.keys.find(k=>k.kid===h.kid);
    if(!jwk)return false;
    const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
    return crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,b64url(signature),new TextEncoder().encode(head+"."+body));
  }catch{return false}
}
function validBook(b){
  return b&&typeof b.title==="string"&&b.title.trim().length>0&&b.title.length<=120&&
    ["children","finance"].includes(b.category)&&typeof b.description==="string"&&b.description.length<=500&&
    typeof b.url==="string"&&/^https:\/\//i.test(b.url)&&
    ["Gumroad","Hotmart","Amazon Kindle","Other"].includes(b.platform);
}
function mapBook(r){return {id:r.id,title:r.title,author:r.author||"",category:r.category,topic:r.topic||"",age:r.age||"",description:r.description,cover:r.cover||"",platform:r.platform,url:r.url,price:r.price||"",featured:!!r.featured,createdAt:r.created_at,updatedAt:r.updated_at}}
export default {
 async fetch(request,env){
  const url=new URL(request.url),origin=request.headers.get("origin")||"";
  if(request.method==="OPTIONS")return new Response(null,{status:204,headers:corsHeaders(origin)});
  if(url.pathname==="/api/health"&&request.method==="GET")return response({ok:true,service:"The Digital Book Library API"},200,origin);
  if(url.pathname==="/api/public/books"&&request.method==="GET"){if(env.ALLOWED_ORIGIN&&origin&&origin!==env.ALLOWED_ORIGIN)return response({error:"Origin not allowed"},403,origin);try{const {results}=await env.DB.prepare("SELECT * FROM books WHERE published = 1 ORDER BY featured DESC, created_at DESC").all();return response({books:results.map(mapBook)},200,origin)}catch{return response({error:"Catalogue database is not ready"},503,origin)}}if(url.pathname!=="/api/admin/books")return response({error:"Not found"},404,origin);
  if(env.ALLOWED_ORIGIN&&origin&&origin!==env.ALLOWED_ORIGIN)return response({error:"Origin not allowed"},403,origin);
  if(!await verifyAccess(request,env))return response({error:"Administrator authentication required"},401,origin);
  try{
    if(request.method==="POST"){
      const b=await request.json();if(!validBook(b))return response({error:"Invalid book data"},400,origin);
      const id=crypto.randomUUID();
      await env.DB.prepare("INSERT INTO books (id,title,author,category,topic,age,description,cover,platform,url,price,featured,published) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)")
        .bind(id,b.title.trim(),b.author||"",b.category,b.topic||"",b.age||"",b.description.trim(),b.cover||"",b.platform,b.url,b.price||"",b.featured?1:0,b.published===false?0:1).run();
      const row=await env.DB.prepare("SELECT * FROM books WHERE id=?").bind(id).first();return response({book:mapBook(row)},201,origin)
    }
    if(request.method==="PUT"){
      const b=await request.json();if(!b.id||!validBook(b))return response({error:"Invalid book data"},400,origin);
      const result=await env.DB.prepare("UPDATE books SET title=?,author=?,category=?,topic=?,age=?,description=?,cover=?,platform=?,url=?,price=?,featured=?,published=?,updated_at=CURRENT_TIMESTAMP WHERE id=?")
       .bind(b.title.trim(),b.author||"",b.category,b.topic||"",b.age||"",b.description.trim(),b.cover||"",b.platform,b.url,b.price||"",b.featured?1:0,b.published===false?0:1,b.id).run();
      if(!result.meta.changes)return response({error:"Book not found"},404,origin);
      const row=await env.DB.prepare("SELECT * FROM books WHERE id=?").bind(b.id).first();return response({book:mapBook(row)},200,origin)
    }
    if(request.method==="DELETE"){
      const id=url.searchParams.get("id");if(!id)return response({error:"Book id required"},400,origin);
      const result=await env.DB.prepare("DELETE FROM books WHERE id=?").bind(id).run();
      return result.meta.changes?response({ok:true},200,origin):response({error:"Book not found"},404,origin)
    }
    return response({error:"Method not allowed"},405,origin)
  }catch{return response({error:"Database operation failed"},500,origin)}
 }
};
