const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const allowedOrigins = env => String(env.ALLOWED_ORIGIN || "").split(",").map(x => x.trim()).filter(Boolean);
const originAllowed = (origin, env) => !origin || allowedOrigins(env).includes(origin);
const corsHeaders = origin => ({
  ...(origin ? { "access-control-allow-origin": origin, "access-control-allow-credentials": "true" } : {}),
  "access-control-allow-methods": "GET, POST, PUT, DELETE, OPTIONS",
  "access-control-allow-headers": "content-type, authorization",
  "vary": "Origin"
});
function response(data,status=200,origin=""){return new Response(JSON.stringify(data),{status,headers:{...JSON_HEADERS,...corsHeaders(origin)}})}
function b64url(bytes){let s="";for(const b of bytes)s+=String.fromCharCode(b);return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function fromB64url(value){const s=value.replace(/-/g,"+").replace(/_/g,"/");return Uint8Array.from(atob(s+"=".repeat((4-s.length%4)%4)),c=>c.charCodeAt(0))}
async function hmacKey(secret){return crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"])}
async function createSession(secret){const payload=b64url(new TextEncoder().encode(JSON.stringify({role:"admin",exp:Math.floor(Date.now()/1000)+8*60*60,nonce:crypto.randomUUID()})));const sig=await crypto.subtle.sign("HMAC",await hmacKey(secret),new TextEncoder().encode(payload));return payload+"."+b64url(new Uint8Array(sig))}
async function verifySession(request,env){try{if(!env.SESSION_SECRET||env.SESSION_SECRET.length<32)return false;const token=(request.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");const [payload,signature,...rest]=token.split(".");if(!payload||!signature||rest.length)return false;const valid=await crypto.subtle.verify("HMAC",await hmacKey(env.SESSION_SECRET),fromB64url(signature),new TextEncoder().encode(payload));if(!valid)return false;const p=JSON.parse(new TextDecoder().decode(fromB64url(payload)));return p.role==="admin"&&Number(p.exp)>Math.floor(Date.now()/1000)}catch{return false}}
async function safeEqual(a,b){const x=new TextEncoder().encode(a),y=new TextEncoder().encode(b);if(x.length!==y.length)return false;let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];return diff===0}
async function loginAllowed(request,env){const ip=request.headers.get("cf-connecting-ip")||"unknown";const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(ip));const key=b64url(new Uint8Array(hash));await env.DB.prepare("CREATE TABLE IF NOT EXISTS admin_login_attempts (ip_hash TEXT NOT NULL, attempted_at INTEGER NOT NULL)").run();const now=Math.floor(Date.now()/1000);await env.DB.prepare("DELETE FROM admin_login_attempts WHERE attempted_at < ?").bind(now-900).run();const row=await env.DB.prepare("SELECT COUNT(*) AS n FROM admin_login_attempts WHERE ip_hash=? AND attempted_at > ?").bind(key,now-900).first();if((row?.n||0)>=5)return false;await env.DB.prepare("INSERT INTO admin_login_attempts (ip_hash,attempted_at) VALUES (?,?)").bind(key,now).run();return true}
function cleanList(value,allowed){if(!Array.isArray(value))return [];return [...new Set(value.filter(x=>typeof x==="string"&&allowed.includes(x)))].slice(0,20)}
const CHANNELS=["Gumroad","Hotmart","Amazon Kindle","Other"];
const LANGUAGES=["Português","English","Español","Français","Deutsch","Italiano","Outro"];
const CURRENCIES=["USD","EUR","AOA","BRL","GBP","CAD","Outra"];
async function ensureBookMetadata(env){const info=await env.DB.prepare("PRAGMA table_info(books)").all();const names=new Set((info.results||[]).map(x=>x.name));for(const [name,definition] of [["languages","TEXT NOT NULL DEFAULT '[]'"],["currencies","TEXT NOT NULL DEFAULT '[]'"],["channels","TEXT NOT NULL DEFAULT '[]'"]])if(!names.has(name)){try{await env.DB.prepare("ALTER TABLE books ADD COLUMN "+name+" "+definition).run()}catch(error){if(!String(error).toLowerCase().includes("duplicate"))throw error}}}
function validBook(b){return b&&typeof b.title==="string"&&b.title.trim().length>0&&b.title.length<=120&&["children","finance"].includes(b.category)&&typeof b.description==="string"&&b.description.length<=500&&typeof b.url==="string"&&/^https:\/\//i.test(b.url)&&["Gumroad","Hotmart","Amazon Kindle","Other"].includes(b.platform)}
function parseList(value){try{const parsed=JSON.parse(value||"[]");return Array.isArray(parsed)?parsed:[]}catch{return []}}
function mapBook(r){return {id:r.id,title:r.title,author:r.author||"",category:r.category,topic:r.topic||"",age:r.age||"",description:r.description,cover:r.cover||"",platform:r.platform,url:r.url,price:r.price||"",languages:parseList(r.languages),currencies:parseList(r.currencies),channels:parseList(r.channels).length?parseList(r.channels):[r.platform],featured:!!r.featured,published:!!r.published,createdAt:r.created_at,updatedAt:r.updated_at}}
export default {
 async fetch(request,env){
  const url=new URL(request.url),origin=request.headers.get("origin")||"";
  if(request.method==="OPTIONS"){if(!originAllowed(origin,env))return new Response(null,{status:403});return new Response(null,{status:204,headers:corsHeaders(origin)})}
  if(!originAllowed(origin,env))return response({error:"Origin not allowed"},403,origin);
  if(url.pathname==="/api/health"&&request.method==="GET")return response({ok:true,service:"The Digital Book Library API"},200,origin);
  if(url.pathname==="/api/public/books"&&request.method==="GET"){try{await ensureBookMetadata(env);const {results}=await env.DB.prepare("SELECT * FROM books WHERE published = 1 ORDER BY featured DESC, created_at DESC").all();return response({books:results.map(mapBook)},200,origin)}catch{return response({error:"Catalogue database is not ready"},503,origin)}}
  if(url.pathname==="/api/admin/login"&&request.method==="POST"){
   if(!env.ADMIN_PASSWORD||!env.SESSION_SECRET||env.SESSION_SECRET.length<32)return response({error:"Admin authentication is not configured"},503,origin);
   try{if(!await loginAllowed(request,env))return response({error:"Too many attempts. Try again in 15 minutes."},429,origin);const body=await request.json();if(typeof body.password!=="string"||!await safeEqual(body.password,env.ADMIN_PASSWORD))return response({error:"Incorrect password"},401,origin);return response({token:await createSession(env.SESSION_SECRET),expiresIn:28800},200,origin)}catch{return response({error:"Login service unavailable"},503,origin)}
  }
  if(url.pathname!=="/api/admin/books")return response({error:"Not found"},404,origin);
  if(!await verifySession(request,env))return response({error:"Administrator authentication required"},401,origin);
  try{
   await ensureBookMetadata(env);
   if(request.method==="GET"){const {results}=await env.DB.prepare("SELECT * FROM books ORDER BY created_at DESC").all();return response({books:results.map(mapBook)},200,origin)}
   if(request.method==="POST"){const b=await request.json();if(!validBook(b))return response({error:"Invalid book data"},400,origin);const id=crypto.randomUUID();const channels=cleanList(b.channels,CHANNELS);const languages=cleanList(b.languages,LANGUAGES);const currencies=cleanList(b.currencies,CURRENCIES);await env.DB.prepare("INSERT INTO books (id,title,author,category,topic,age,description,cover,platform,url,price,featured,published,languages,currencies,channels) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(id,b.title.trim(),b.author||"",b.category,b.topic||"",b.age||"",b.description.trim(),b.cover||"",channels[0]||b.platform,b.url,b.price||"",b.featured?1:0,b.published===false?0:1,JSON.stringify(languages),JSON.stringify(currencies),JSON.stringify(channels)).run();const row=await env.DB.prepare("SELECT * FROM books WHERE id=?").bind(id).first();return response({book:mapBook(row)},201,origin)}
   if(request.method==="PUT"){const b=await request.json();if(!b.id||!validBook(b))return response({error:"Invalid book data"},400,origin);const channels=cleanList(b.channels,CHANNELS);const languages=cleanList(b.languages,LANGUAGES);const currencies=cleanList(b.currencies,CURRENCIES);const result=await env.DB.prepare("UPDATE books SET title=?,author=?,category=?,topic=?,age=?,description=?,cover=?,platform=?,url=?,price=?,featured=?,published=?,languages=?,currencies=?,channels=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(b.title.trim(),b.author||"",b.category,b.topic||"",b.age||"",b.description.trim(),b.cover||"",channels[0]||b.platform,b.url,b.price||"",b.featured?1:0,b.published===false?0:1,JSON.stringify(languages),JSON.stringify(currencies),JSON.stringify(channels),b.id).run();if(!result.meta.changes)return response({error:"Book not found"},404,origin);const row=await env.DB.prepare("SELECT * FROM books WHERE id=?").bind(b.id).first();return response({book:mapBook(row)},200,origin)}
   if(request.method==="DELETE"){const id=url.searchParams.get("id");if(!id)return response({error:"Book id required"},400,origin);const result=await env.DB.prepare("DELETE FROM books WHERE id=?").bind(id).run();return result.meta.changes?response({ok:true},200,origin):response({error:"Book not found"},404,origin)}
   return response({error:"Method not allowed"},405,origin)
  }catch{return response({error:"Database operation failed"},500,origin)}
 }
};
