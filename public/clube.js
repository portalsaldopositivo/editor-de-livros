(()=>{"use strict";
const API="https://the-digital-book-library-api.portalsaldopositivo.workers.dev";
const categories={
 infantis:{title:"Infantil",description:"Um cantinho de histórias para crianças, famílias e todos os que gostam de imaginar.",api:"children"},
 financas:{title:"Finanças",description:"Livros para aprender sobre poupança, organização financeira, negócios e novas possibilidades.",api:"finance"},
 romances:{title:"Romance",description:"Um espaço para histórias de amor, relações, encontros e emoções.",api:"romance"},
 ficcao:{title:"Ficção",description:"Entre em mundos imaginários com fantasia, aventura, mistério e ficção.",api:"fiction"}
};
const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const key=new URLSearchParams(location.search).get("categoria"),category=categories[key];
if(!category)return;
document.title=category.title+" | Clube de Livros";
$("#clubCategoryPage").classList.add("club-page-"+key);
$("#clubHome").hidden=true;$("#clubCategories").hidden=true;$("#clubCategoryPage").hidden=false;
$("#categoryKicker").hidden=true;$("#categoryTitle").textContent=category.title;$("#categoryDescription").textContent=category.description;$("#clubCommunity").hidden=false;
function cover(book){return book.cover?'<img src="'+esc(book.cover)+'" alt="Capa de '+esc(book.title)+'" loading="lazy">':'<div class="club-cover-fallback"><strong>'+esc(book.title)+'</strong><small>'+esc(book.author||"Livro digital")+'</small></div>'}
function readerCard(book){return '<article class="club-featured-book"><div class="club-featured-cover">'+cover(book)+'</div><div class="club-featured-copy"><span class="club-reader-label">LEITURA ONLINE</span><h3>'+esc(book.title)+'</h3><p>'+esc(book.author||"Autor independente")+'</p><p class="club-featured-description">'+esc(book.description||"")+'</p><button type="button" class="club-read-button" data-open-reader="'+esc(book.id)+'">Abrir e folhear ↗</button></div></article>'}
function pdfCard(book){const url=book.pdfAssetUrl||book.pdfUrl||"";const preview=book.pdfContentType==="preview";return '<article class="club-pdf-book"><div class="club-pdf-cover">'+cover(book)+'</div><div class="club-pdf-copy"><span class="club-pdf-label">'+(preview?"PRÉVIA PDF":"LIVRO COMPLETO PDF")+'</span><h3>'+esc(book.title)+'</h3><p>'+esc(book.author||"Autor independente")+'</p><a class="club-read-button" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+(preview?"Abrir prévia ↗":"Abrir / baixar livro ↗")+'</a>'+(preview?'<p>Esta é uma amostra. Consulta as opções para adquirir a edição completa.</p><a class="club-read-button" href="'+esc(book.url)+'" target="_blank" rel="noopener noreferrer">Adquirir livro completo ↗</a>':"") +'</div></article>'}
function empty(message){return '<div class="club-shelf-empty">'+esc(message)+'</div>'}
function render(){
 const featured=books.filter(b=>b.clubPlacement==="reader");
 const pdf=books.filter(b=>b.clubPlacement==="pdf"&&(b.pdfAssetUrl||b.pdfUrl));
 $("#readerBooksCount").textContent=featured.length+" LIVROS";
 $("#pdfBooksCount").textContent=pdf.length+" LIVROS";
 $("#clubReaderBooks").innerHTML=featured.length?featured.map(readerCard).join(""):empty("Ainda não há livros escolhidos para a área central de leitura.");
 const rows=[pdf.slice(0,3),pdf.slice(3,6)];
 $("#clubPdfShelves").innerHTML=rows.map((row,i)=>{
   const slots=Array.from({length:3},(_,slot)=>row[slot]?pdfCard(row[slot]):'<div class="club-pdf-slot-empty" aria-hidden="true"></div>').join("");
   return '<div class="club-book-shelf-row" aria-label="Prateleira de PDF '+(i+1)+'"><div class="club-pdf-grid">'+slots+'</div><div class="club-wood-shelf" aria-hidden="true"></div></div>';
 }).join("");
}
function openReader(book){
 const chapters=Array.isArray(book.chapters)?book.chapters:[];
 const pdfUrl=book.pdfAssetUrl||book.pdfUrl||"";
 if(pdfUrl){const dialog=document.createElement("dialog");dialog.className="club-reader-dialog club-page-turner";const preview=book.pdfContentType==="preview";dialog.innerHTML='<header class="club-reader-head"><div><span class="club-kicker">'+(preview?"PRÉVIA GRATUITA":"LIVRO COMPLETO") +'</span><h2>'+esc(book.title)+'</h2><p>'+esc(book.author||"") +'</p></div><button type="button" class="club-reader-close" aria-label="Fechar">×</button></header><iframe title="Leitor PDF" src="'+esc(pdfUrl)+'" style="width:100%;height:min(70vh,760px);border:0;background:#fff"></iframe><div class="club-reader-controls"><a class="club-read-button" href="'+esc(pdfUrl)+'" target="_blank" rel="noopener noreferrer">'+(preview?"Abrir prévia":"Baixar / abrir PDF") +' ↗</a></div>'+(preview?'<a class="club-read-button club-buy-link" href="'+esc(book.url)+'" target="_blank" rel="noopener noreferrer">Adquirir livro completo ↗</a>':"");document.body.append(dialog);dialog.querySelector(".club-reader-close").addEventListener("click",()=>dialog.close());dialog.addEventListener("close",()=>dialog.remove());dialog.showModal();return}
 let page=0;
 const dialog=document.createElement("dialog");dialog.className="club-reader-dialog club-page-turner";
 const chapterMarkup=()=>chapters.length?'<article class="club-reader-page"><p class="club-reader-page-number">PÁGINA '+(page+1)+' DE '+chapters.length+'</p><h3>'+esc(chapters[page].title||"")+'</h3><div class="club-reader-page-text">'+esc(chapters[page].content||"").replace(/\n/g,"<br>")+'</div></article>':'<p>Este livro ainda não tem conteúdo de leitura adicionado.</p>';
 const renderPage=()=>{const body=dialog.querySelector(".club-reader-content");if(body)body.innerHTML=chapterMarkup();const counter=dialog.querySelector(".club-page-counter");if(counter)counter.textContent=chapters.length?(page+1)+" / "+chapters.length:"0 / 0";const prev=dialog.querySelector("[data-page-prev]"),next=dialog.querySelector("[data-page-next]");if(prev)prev.disabled=page<=0;if(next)next.disabled=page>=chapters.length-1};
 dialog.innerHTML='<header class="club-reader-head"><div><span class="club-kicker">LEITURA EM DESTAQUE</span><h2>'+esc(book.title)+'</h2><p>'+esc(book.author||"")+'</p></div><button type="button" class="club-reader-close" aria-label="Fechar">×</button></header><div class="club-reader-content">'+chapterMarkup()+'</div><footer class="club-reader-controls"><button type="button" data-page-prev>← Anterior</button><span class="club-page-counter"></span><button type="button" data-page-next>Seguinte →</button></footer>'+(book.isFree?"":'<a class="club-read-button club-buy-link" href="'+esc(book.url)+'" target="_blank" rel="noopener noreferrer">Adquirir livro completo ↗</a>');
 document.body.append(dialog);
 dialog.querySelector(".club-reader-close").addEventListener("click",()=>dialog.close());
 dialog.querySelector("[data-page-prev]").addEventListener("click",()=>{if(page>0){page--;renderPage()}});
 dialog.querySelector("[data-page-next]").addEventListener("click",()=>{if(page<chapters.length-1){page++;renderPage()}});
 dialog.addEventListener("close",()=>dialog.remove());renderPage();dialog.showModal();
}
let books=[];
async function load(){
 $("#clubReaderBooks").innerHTML=empty("A carregar livros selecionados…");
 $("#clubPdfShelves").innerHTML=empty("A carregar prateleiras…");
 try{
  const response=await fetch(API+"/api/public/books",{headers:{accept:"application/json"},cache:"no-store"});
  if(!response.ok)throw new Error("Falha ao carregar catálogo ("+response.status+")");
  const data=await response.json();if(!Array.isArray(data.books))throw new Error("Catálogo inválido");
  books=data.books.filter(b=>b.category===category.api&&["reader","pdf"].includes(b.clubPlacement));
  render();
 }catch(error){console.error("Não foi possível carregar o Clube de Livros:",error);$("#clubReaderBooks").innerHTML=empty("Não foi possível carregar os livros. Tente novamente mais tarde.");$("#clubPdfShelves").innerHTML=empty("Não foi possível carregar as prateleiras.")}
}
document.addEventListener("click",event=>{const trigger=event.target.closest("[data-open-reader]");if(!trigger)return;const book=books.find(b=>String(b.id)===String(trigger.dataset.openReader));if(book)openReader(book)});
async function loadComments(){try{const r=await fetch(API+"/api/public/community/comments?club="+encodeURIComponent(key),{cache:"no-store"});if(!r.ok)return;const d=await r.json();$("#clubApprovedComments").innerHTML=(d.comments||[]).map(c=>'<article class="club-public-comment"><strong>'+esc(c.name)+'</strong><p>'+esc(c.content)+'</p></article>').join("")||'<p class="club-community-note">Ainda não há comentários publicados.</p>'}catch{}}
$("#clubCommentForm").addEventListener("submit",async e=>{e.preventDefault();const status=$("#clubCommentStatus");status.textContent="A enviar…";try{const r=await fetch(API+"/api/public/community/comments",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({club:key,name:$("#clubCommentName").value.trim(),content:$("#clubCommentText").value.trim(),website:$("#clubWebsite").value})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Não foi possível enviar.");status.textContent="Comentário recebido. Ficará visível depois da aprovação.";$("#clubCommentForm").reset()}catch(err){status.textContent=err.message}});
$("#clubSubscribeForm").addEventListener("submit",async e=>{e.preventDefault();const status=$("#clubSubscribeStatus");status.textContent="A registar…";try{const r=await fetch(API+"/api/public/community/subscriptions",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({club:key,email:$("#clubEmail").value.trim(),consent:$("#clubConsent").checked})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Não foi possível inscrever.");status.textContent="Inscrição registada neste clube. Obrigada!";$("#clubSubscribeForm").reset()}catch(err){status.textContent=err.message}});
loadComments();load();
})();