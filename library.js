(()=>{"use strict";
const $=s=>document.querySelector(s),KEY="tdbl.catalog.v1";
const library=$("#libraryView"),studio=$("#homeView");
const starter=[{id:"planner-poupanca-inteligente",title:"Planner de Poupança Inteligente",author:"Saldo Positivo",category:"finance",topic:"Saving",age:"",description:"A practical planner to organise savings goals, track progress and build more intentional money habits. A digital resource for personal saving plans.",cover:"",platform:"Gumroad",url:"https://saldopositivo.gumroad.com/l/planner-poupanca-inteligente",price:"",featured:true}];
const API_BASE="https://the-digital-book-library-api.portalsaldopositivo.workers.dev";
let books=[];
let catalogueSource="loading";
async function load(){
 const status=$("#saveStatus");
 if(status)status.textContent="Loading catalogue…";
 try{
  const res=await fetch(API_BASE+"/api/public/books",{method:"GET",headers:{accept:"application/json"},cache:"no-store"});
  if(!res.ok)throw new Error("Catalogue API returned "+res.status);
  const data=await res.json();
  if(!data||!Array.isArray(data.books))throw new Error("Invalid catalogue response");
  books=data.books.map(book=>book.id==="planner-poupanca-inteligente"?{...book,url:"https://saldopositivo.gumroad.com/l/planner-poupanca-inteligente"}:book);
  catalogueSource="online";
  if(status)status.textContent="Live catalogue";
 }catch(error){
  try{const x=JSON.parse(localStorage.getItem(KEY));books=Array.isArray(x)?x:starter.slice()}catch{books=starter.slice()}
  catalogueSource="local";
  if(status)status.textContent="Offline preview";
  console.warn("The Digital Book Library: using local catalogue fallback.",error);
 }
 render();
}
function save(){localStorage.setItem(KEY,JSON.stringify(books));if(catalogueSource==="online"){catalogueSource="local";const status=$("#saveStatus");if(status)status.textContent="Local draft"}render()}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function slug(v){return String(v).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}
function card(b){const cover=b.cover?'<img src="'+esc(b.cover)+'" alt="Cover of '+esc(b.title)+'" loading="lazy">':'<div class="book-cover-fallback '+(b.category==="children"?"kids-fallback":"money-fallback")+'"><span>'+esc(b.title)+'</span><small>'+esc(b.author||"Digital book")+'</small></div>';return '<article class="book-card '+(b.featured?"is-featured":"")+'"><button class="book-open" type="button" data-details="'+esc(b.id)+'" aria-label="View '+esc(b.title)+'">'+cover+'</button><div class="book-card-copy">'+(b.featured?'<span class="featured-label">FEATURED</span>':'')+'<span class="book-topic">'+esc(b.topic||"DIGITAL BOOK")+'</span><h3>'+esc(b.title)+'</h3><p class="book-byline">'+esc(b.author||"Independent author")+'</p><p class="book-description">'+esc(b.description)+'</p><div class="book-card-bottom">'+(b.price?'<strong>'+esc(b.price)+'</strong>':'<span>'+esc(b.platform)+'</span>')+'<button type="button" class="book-buy" data-buy="'+esc(b.id)+'">View book ↗</button></div></div></article>'}
function empty(msg){return '<div class="catalog-empty"><span>✧</span><h3>'+msg+'</h3><p>New titles will appear here as they are added to the library.</p></div>'}
function render(){
 const children=books.filter(b=>b.category==="children"),finance=books.filter(b=>b.category==="finance");
 $("#childrenCount").textContent=children.length+" TITLES";$("#financeCount").textContent=finance.length+" TITLES";
 const cs=$("#childrenSearch").value.toLowerCase(),ca=$("#childrenAge").value,cg=$("#childrenGenre").value;
 const fs=$("#financeSearch").value.toLowerCase(),ft=$("#financeTopic").value,fp=$("#financePlatform").value;
 const c=children.filter(b=>(!cs||(b.title+" "+b.author+" "+b.description+" "+b.topic).toLowerCase().includes(cs))&&(!ca||b.age===ca)&&(!cg||b.topic===cg));
 const f=finance.filter(b=>(!fs||(b.title+" "+b.author+" "+b.description+" "+b.topic).toLowerCase().includes(fs))&&(!ft||b.topic===ft)&&(!fp||b.platform===fp));
 $("#childrenCatalog").innerHTML=c.length?c.sort((a,b)=>Number(b.featured)-Number(a.featured)).map(card).join(""):empty(children.length?"No books match these filters yet.":"Our first children's books are on their way.");
 $("#financeCatalog").innerHTML=f.length?f.sort((a,b)=>Number(b.featured)-Number(a.featured)).map(card).join(""):empty(finance.length?"No books match these filters yet.":"Our finance and extra income collection is growing.");
 $("#managerBookCount").textContent=books.length+" books";
 $("#managerBookList").innerHTML=books.length?books.map(b=>'<div class="manager-book"><div><strong>'+esc(b.title)+'</strong><small>'+esc(b.category==="children"?"Children's Books":"Finance & Extra Income")+' · '+esc(b.platform)+'</small></div><div><button type="button" data-edit="'+esc(b.id)+'">Edit</button><button type="button" data-delete="'+esc(b.id)+'">Delete</button></div></div>').join(""):'<p class="empty">No books added yet.</p>';
}
function resetForm(){ $("#bookForm").reset();$("#bookId").value="";$("#bookCategory").value="children";$("#bookPlatform").value="Gumroad"}
function openManager(){render();$("#catalogManager").showModal()}
function showDetails(id){const b=books.find(x=>x.id===id);if(!b)return;const cover=b.cover?'<img class="detail-cover" src="'+esc(b.cover)+'" alt="Cover of '+esc(b.title)+'">':'<div class="detail-cover detail-fallback">'+esc(b.title)+'</div>';$("#bookDetailsContent").innerHTML='<div class="detail-layout">'+cover+'<div><p class="library-eyebrow">'+esc(b.category==="children"?"CHILDREN’S BOOKS":"FINANCE & EXTRA INCOME")+'</p><h2>'+esc(b.title)+'</h2><p class="detail-author">By '+esc(b.author||"Independent author")+'</p><p>'+esc(b.description)+'</p><div class="detail-meta">'+(b.age?'<span>Age: '+esc(b.age)+'</span>':'')+'<span>'+esc(b.platform)+'</span>'+(b.price?'<strong>'+esc(b.price)+'</strong>':'')+'</div><a class="library-cta" href="'+esc(b.url)+'" target="_blank" rel="noopener noreferrer">Buy this book ↗</a><p class="external-note">You will continue to the platform where this book is sold.</p></div></div>';$("#bookDetails").showModal()}
$("#openCatalogManager").addEventListener("click",openManager);$("#closeCatalogManager").addEventListener("click",()=>$("#catalogManager").close());$("#closeBookDetails").addEventListener("click",()=>$("#bookDetails").close());
$("#bookCategory").addEventListener("change",()=>{$("#bookAge").disabled=$("#bookCategory").value!=="children"});
$("#bookForm").addEventListener("submit",e=>{e.preventDefault();const id=$("#bookId").value||slug($("#bookName").value)+"-"+Date.now();const old=books.find(b=>b.id===id);const b={id,title:$("#bookName").value.trim(),author:$("#bookAuthor").value.trim(),category:$("#bookCategory").value,topic:$("#bookTopic").value.trim(),age:$("#bookCategory").value==="children"?$("#bookAge").value:"",description:$("#bookDescription").value.trim(),cover:$("#bookCover").value.trim(),platform:$("#bookPlatform").value,url:$("#bookLink").value.trim(),price:$("#bookPrice").value.trim(),featured:$("#bookFeatured").checked};if(old)books=books.map(x=>x.id===id?b:x);else books.push(b);save();resetForm()});
$("#resetBookForm").addEventListener("click",resetForm);
$("#managerBookList").addEventListener("click",e=>{const edit=e.target.closest("[data-edit]")?.dataset.edit,del=e.target.closest("[data-delete]")?.dataset.delete;if(edit){const b=books.find(x=>x.id===edit);if(!b)return;$("#bookId").value=b.id;$("#bookName").value=b.title;$("#bookAuthor").value=b.author;$("#bookCategory").value=b.category;$("#bookTopic").value=b.topic;$("#bookAge").value=b.age;$("#bookAge").disabled=b.category!=="children";$("#bookDescription").value=b.description;$("#bookCover").value=b.cover;$("#bookPlatform").value=b.platform;$("#bookLink").value=b.url;$("#bookPrice").value=b.price;$("#bookFeatured").checked=!!b.featured;$("#catalogManager").scrollTo({top:0,behavior:"smooth"})}if(del&&confirm("Delete this book from the local catalogue?")){books=books.filter(b=>b.id!==del);save();resetForm()}});
$("#exportCatalog").addEventListener("click",()=>{const blob=new Blob([JSON.stringify(books,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="the-digital-book-library-catalog.json";a.click();URL.revokeObjectURL(url)});
$("#importCatalog").addEventListener("click",()=>$("#catalogFile").click());
$("#catalogFile").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!Array.isArray(data)||data.some(b=>!b.id||!b.title||!b.url||!["children","finance"].includes(b.category)))throw Error("Invalid catalogue structure");if(confirm("Replace the current local catalogue with "+data.length+" imported books?")){books=data;save();resetForm()}}catch(err){alert("Could not import catalogue: "+err.message)}e.target.value=""});
document.addEventListener("click",e=>{const detail=e.target.closest("[data-details]")?.dataset.details,buy=e.target.closest("[data-buy]")?.dataset.buy;if(detail)showDetails(detail);if(buy){const b=books.find(x=>x.id===buy);if(b)window.open(b.url,"_blank","noopener,noreferrer")}});
["#childrenSearch","#childrenAge","#childrenGenre","#financeSearch","#financeTopic","#financePlatform"].forEach(s=>$(s).addEventListener("input",render));
function showLibrary(){library.hidden=false;studio.hidden=true;$("#editorView").hidden=true;window.scrollTo(0,0)}
function showStudio(){library.hidden=true;studio.hidden=false;$("#editorView").hidden=true;window.scrollTo(0,0)}
$("#openStudioBtn").addEventListener("click",showStudio);$("#studioBackBtn").addEventListener("click",showLibrary);$("#newProjectBtn").addEventListener("click",()=>{library.hidden=true});$("#backBtn").addEventListener("click",()=>setTimeout(showLibrary,0));
document.querySelectorAll(".library-nav a,.collection-card,.library-cta").forEach(a=>a.addEventListener("click",()=>{const href=a.getAttribute("href");if(href&&href.startsWith("#")){const target=$(href);if(target)setTimeout(()=>target.scrollIntoView({behavior:"smooth",block:"start"}),30)}}));
const year=$("#currentYear");if(year)year.textContent=new Date().getFullYear();load();
})();