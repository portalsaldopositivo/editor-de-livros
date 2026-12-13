(()=>{"use strict";
const API="https://the-digital-book-library-api.portalsaldopositivo.workers.dev";
const categories={
 infantis:{title:"Infantil",kicker:"",description:"Um cantinho de histórias para crianças, famílias e todos os que gostam de imaginar.",api:"children"},
 financas:{title:"Finanças",kicker:"",description:"Livros para aprender sobre poupança, organização financeira, negócios e novas possibilidades.",api:"finance"},
 romances:{title:"Romance",kicker:"",description:"Um espaço para histórias de amor, relações, encontros e emoções.",api:"romance"},
 ficcao:{title:"Ficção",kicker:"",description:"Entre em mundos imaginários com fantasia, aventura, mistério e ficção.",api:"fiction"}
};
const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const key=new URLSearchParams(location.search).get("categoria");
const item=categories[key];
if(!item)return;
document.title=item.title+" | Clube de Livros";
$("#clubCategoryPage").classList.add("club-page-"+key);
$("#clubHome").hidden=true;$("#clubCategories").hidden=true;$("#clubCategoryPage").hidden=false;
$("#categoryKicker").textContent=item.kicker;$("#categoryKicker").hidden=!item.kicker;
$("#categoryTitle").textContent=item.title;$("#categoryDescription").textContent=item.description;
function card(book){
 const cover=book.cover?'<img src="'+esc(book.cover)+'" alt="Capa de '+esc(book.title)+'" loading="lazy">':'<div class="club-cover-fallback"><span>'+esc(book.title)+'</span><small>'+esc(book.author||"Livro digital")+'</small></div>';
 return '<article class="club-book"><button class="club-book-cover" type="button" data-details="'+esc(book.id)+'" aria-label="Ver amostra de '+esc(book.title)+'">'+cover+'</button><div class="club-book-info"><span class="'+(book.isFree?"club-free-label":"club-paid-label")+'">'+(book.isFree?"TOTALMENTE GRÁTIS":"PRÉVIA DE LIVRO PAGO")+'</span><h3>'+esc(book.title)+'</h3><p class="club-book-author">'+esc(book.author||"Autor independente")+'</p><p class="club-book-description">'+esc(book.description||"")+'</p><button class="club-read-button" type="button" data-details="'+esc(book.id)+'">'+(book.isFree?"Ler livro completo":"Ler amostra")+' ↗</button></div></article>';
}
function empty(text){return '<div class="club-shelf-empty">'+esc(text)+'</div>'}
function shelves(books,targetId,emptyText){
 const target=$("#"+targetId);
 if(!books.length){target.innerHTML=empty(emptyText);return}
 const rows=[books.slice(0,3),books.slice(3,6)];
 target.innerHTML=rows.map((row,index)=>'<div class="club-book-shelf-row" aria-label="Prateleira '+(index+1)+'"><div class="club-book-grid">'+row.map(card).join("")+'</div><div class="club-wood-shelf" aria-hidden="true"></div></div>').join("");
}
let books=[];
async function load(){
 $("#clubPaidShelves").innerHTML=empty("A carregar livros publicados…");
 $("#clubFreeShelves").innerHTML=empty("A carregar livros publicados…");
 try{
  const response=await fetch(API+"/api/public/books",{headers:{accept:"application/json"},cache:"no-store"});
  if(!response.ok)throw new Error("Falha ao carregar catálogo ("+response.status+")");
  const data=await response.json();if(!Array.isArray(data.books))throw new Error("Catálogo inválido");
  books=data.books.filter(b=>!b.isFree&&b.category===item.api);
  const free=data.books.filter(b=>b.isFree===true&&b.category===item.api);\n  window.clubFreeBooks=free;
  $("#paidBooksCount").textContent=books.length+" LIVROS";
  $("#freeBooksCount").textContent=free.length+" LIVROS";
  shelves(books,"clubPaidShelves","Ainda não há prévias publicadas nesta categoria.");
  shelves(free,"clubFreeShelves","Ainda não há livros completos gratuitos nesta categoria.");
 }catch(error){
  console.error("Não foi possível carregar os livros do clube:",error);
  $("#clubPaidShelves").innerHTML=empty("Não foi possível carregar os livros. Tente novamente mais tarde.");
  $("#clubFreeShelves").innerHTML=empty("Não foi possível carregar os livros. Tente novamente mais tarde.");
 }
}
document.addEventListener("click",event=>{
 const trigger=event.target.closest("[data-details]");if(!trigger)return;
 const id=trigger.dataset.details;const book=books.concat(window.clubFreeBooks||[]).find(b=>String(b.id)===String(id));
 if(!book)return;
 const chapters=Array.isArray(book.chapters)?book.chapters:[];
 const content=chapters.map((ch,i)=>'<article class="club-reader-chapter"><h3>'+ (i+1)+'. '+esc(ch.title)+'</h3><div>'+esc(ch.content).replace(/\n/g,"<br>")+'</div></article>').join("");
 const dialog=document.createElement("dialog");dialog.className="club-reader-dialog";
 dialog.innerHTML='<div class="club-reader-head"><div><span class="club-kicker">'+(book.isFree?"LIVRO COMPLETO":"AMOSTRA GRATUITA")+'</span><h2>'+esc(book.title)+'</h2><p>'+esc(book.author||"")+'</p></div><button type="button" class="club-reader-close" aria-label="Fechar">×</button></div><div class="club-reader-content">'+(content||'<p>Esta publicação ainda não tem capítulos de leitura disponíveis.</p>')+'</div>'+(book.isFree?'':'<a class="club-read-button club-buy-link" href="'+esc(book.url)+'" target="_blank" rel="noopener noreferrer">Adquirir livro completo ↗</a>');
 document.body.append(dialog);dialog.querySelector(".club-reader-close").addEventListener("click",()=>dialog.close());
 dialog.addEventListener("close",()=>dialog.remove());dialog.showModal();
});
load();
})();