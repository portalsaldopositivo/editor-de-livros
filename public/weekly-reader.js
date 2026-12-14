(()=>{"use strict";
const API="https://the-digital-book-library-api.portalsaldopositivo.workers.dev";
const params=new URLSearchParams(location.search),selectedId=params.get("livro");
const config=location.pathname.endsWith("destaques-financas.html")?{category:"finance",title:"Finanças e Renda Extra",description:"Explore os livros infantis disponíveis nesta coleção. Os títulos permanecem aqui até serem retirados pela administração."}:{category:"children",title:"Livros Infantis",description:"Explore as histórias infantis disponíveis nesta coleção. Abra um livro para folhear e conhecer a sua amostra."};
const $=s=>document.querySelector(s),esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let books=[];
function cover(b){return b.cover?'<img src="'+esc(b.cover)+'" alt="Capa de '+esc(b.title)+'">':'<div class="weekly-reader-fallback">'+esc(b.title)+'</div>'}
function render(){
 const list=$("#weeklyReaderList");
 if(!books.length){list.innerHTML='<p>Não há livros selecionados nesta categoria nos Destaques da Semana neste momento.</p>';return}
 const ordered=[...books].sort((a,b)=>String(b.id===selectedId)-String(a.id===selectedId));
 const card=b=>'<article class="weekly-reader-card '+(String(b.id)===selectedId?'is-current':'')+'"><div class="weekly-reader-cover" style="--book-cover-width:'+Math.max(50,Math.min(500,Number(b.coverWidth)||120))+'px;--book-cover-height:'+Math.max(70,Math.min(700,Number(b.coverHeight)||180))+'px">'+cover(b)+'</div><h2>'+esc(b.title)+'</h2><p>'+esc(b.author||"Autor independente")+'</p><p>'+esc(b.description||"")+'</p><button class="weekly-reader-button" type="button" data-read="'+esc(b.id)+'">Abrir e folhear ↗</button></article>';
 const rows=[];for(let i=0;i<ordered.length;i+=3)rows.push(ordered.slice(i,i+3));
 list.innerHTML=rows.map(row=>'<div class="weekly-reader-shelf"><div class="weekly-reader-shelf-books">'+row.map(card).join("")+'</div></div>').join("");
}
function openReader(book){
 const chapters=Array.isArray(book.chapters)?book.chapters:[];
 const pdfUrl=book.pdfAssetUrl||book.pdfUrl||"";
 if(pdfUrl){const dialog=document.createElement("dialog");dialog.className="weekly-reader-dialog";const preview=book.pdfContentType==="preview";dialog.innerHTML='<header class="weekly-reader-dialog-head"><div><small>'+(preview?"PRÉVIA GRATUITA":"LIVRO COMPLETO") +'</small><h2>'+esc(book.title)+'</h2><span>'+esc(book.author||"") +'</span></div><button class="weekly-reader-close" type="button" aria-label="Fechar">×</button></header><iframe title="Leitor PDF" src="'+esc(pdfUrl)+'" style="width:100%;height:70vh;border:0;background:#fff"></iframe><p class="weekly-reader-note"><a class="weekly-reader-button" href="'+esc(pdfUrl)+'" target="_blank" rel="noopener noreferrer">'+(preview?"Abrir prévia":"Baixar livro completo") +' ↗</a></p>'+(preview?'<p class="weekly-reader-note">Esta é uma amostra gratuita. Para ler o livro completo, adquire-o na plataforma indicada.</p><p class="weekly-reader-note"><a class="weekly-reader-button" href="'+esc(book.url)+'" target="_blank" rel="noopener noreferrer">Comprar livro completo ↗</a></p>':"");document.body.append(dialog);dialog.querySelector(".weekly-reader-close").addEventListener("click",()=>dialog.close());dialog.addEventListener("close",()=>dialog.remove());dialog.showModal();return}
 let page=0;
 const dialog=document.createElement("dialog");dialog.className="weekly-reader-dialog";
 const content=()=>chapters.length?'<article class="weekly-reader-page"><small>PÁGINA '+(page+1)+' DE '+chapters.length+'</small><h3>'+esc(chapters[page].title)+'</h3><p>'+esc(chapters[page].content)+'</p></article>':'<article class="weekly-reader-page"><h3>'+esc(book.title)+'</h3><p>Esta amostra ainda não tem capítulos de leitura publicados.</p></article>';
 dialog.innerHTML='<header class="weekly-reader-dialog-head"><div><small>PRÉVIA GRATUITA</small><h2>'+esc(book.title)+'</h2><span>'+esc(book.author||"")+'</span></div><button class="weekly-reader-close" type="button" aria-label="Fechar">×</button></header><div class="weekly-reader-content">'+content()+'</div><footer class="weekly-reader-controls"><button type="button" data-prev>← Anterior</button><span class="weekly-page-number"></span><button type="button" data-next>Seguinte →</button></footer><p class="weekly-reader-note">Esta é uma amostra gratuita. Para ler o livro completo, utiliza o link de compra indicado na página.</p><div class="weekly-reader-note"><a class="weekly-reader-button" href="'+esc(book.url)+'" target="_blank" rel="noopener noreferrer">Comprar livro completo ↗</a></div>';
 document.body.append(dialog);
 const update=()=>{dialog.querySelector(".weekly-reader-content").innerHTML=content();dialog.querySelector(".weekly-page-number").textContent=chapters.length?(page+1)+" / "+chapters.length:"0 / 0";dialog.querySelector("[data-prev]").disabled=page<=0;dialog.querySelector("[data-next]").disabled=page>=chapters.length-1};
 dialog.querySelector(".weekly-reader-close").addEventListener("click",()=>dialog.close());
 dialog.querySelector("[data-prev]").addEventListener("click",()=>{if(page>0){page--;update()}});
 dialog.querySelector("[data-next]").addEventListener("click",()=>{if(page<chapters.length-1){page++;update()}});
 dialog.addEventListener("close",()=>dialog.remove());update();dialog.showModal();
}
$("#weeklyReaderTitle").textContent=config.title;$("#weeklyReaderDescription").textContent=config.description;document.title=config.title+" | Destaques da Semana";
$("#weeklyReaderList").innerHTML="<p>A carregar os livros publicados…</p>";
fetch(API+"/api/public/books",{headers:{accept:"application/json"},cache:"no-store"}).then(r=>{if(!r.ok)throw new Error("Falha ao carregar");return r.json()}).then(data=>{books=(data.books||[]).filter(b=>b.published!==false&&!b.isFree&&b.category===config.category&&(config.category==="children"?b.previewChildren===true:b.previewFinance===true));render();if(selectedId){const selected=books.find(b=>String(b.id)===selectedId);if(selected)openReader(selected)}}).catch(()=>{$("#weeklyReaderList").innerHTML="<p>Não foi possível carregar os livros. Tenta novamente mais tarde.</p>"});
$("#weeklyReaderList").addEventListener("click",e=>{const b=e.target.closest("[data-read]");if(!b)return;const book=books.find(x=>String(x.id)===b.dataset.read);if(book)openReader(book)});
})();