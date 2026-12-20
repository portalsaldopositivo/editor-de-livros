(()=>{"use strict";
const PDFJS="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",WORKER="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js",FLIP="https://cdn.jsdelivr.net/npm/page-flip@2.0.7/dist/js/page-flip.browser.min.js";
let pending;
const esc=v=>String(v??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function load(src,test){return new Promise((ok,no)=>{if(test())return ok();const s=document.createElement("script");s.src=src;s.async=true;s.onload=()=>test()?ok():no(Error("Biblioteca indisponível"));s.onerror=()=>no(Error("Não foi possível carregar o leitor"));document.head.append(s)})}
function libs(){if(!pending)pending=Promise.all([load(PDFJS,()=>!!window.pdfjsLib),load(FLIP,()=>!!window.St?.PageFlip)]).then(()=>{pdfjsLib.GlobalWorkerOptions.workerSrc=WORKER});return pending}
function open(o){
 const d=document.createElement("dialog");d.className="digital-flip-dialog";const preview=!!o.preview;
 d.innerHTML='<header class="digital-flip-head"><div><span class="digital-flip-kicker">'+(preview?"PRÉVIA GRATUITA":"LIVRO COMPLETO")+'</span><h2>'+esc(o.title)+'</h2><p>'+esc(o.author)+'</p></div><button class="digital-flip-close" aria-label="Fechar">×</button></header><div class="digital-flip-stage"><div class="digital-flip-loading">A preparar o livro…</div><div class="digital-flip-book" hidden></div></div><footer class="digital-flip-footer"><button data-back disabled>← Anterior</button><span data-counter>—</span><button data-next disabled>Seguinte →</button><a class="digital-flip-download" href="'+esc(o.downloadUrl||o.pdfUrl)+'" target="_blank" rel="noopener noreferrer">Descarregar PDF ↓</a></footer>'+(preview&&o.buyUrl?'<p class="digital-flip-buy"><a href="'+esc(o.buyUrl)+'" target="_blank" rel="noopener noreferrer">Adquirir livro completo ↗</a></p>':"");
 document.body.append(d);d.querySelector(".digital-flip-close").onclick=()=>d.close();d.addEventListener("close",()=>{try{d._flip?.destroy()}catch{}d.remove()});d.showModal();
 const status=d.querySelector(".digital-flip-loading"),el=d.querySelector(".digital-flip-book"),back=d.querySelector("[data-back]"),next=d.querySelector("[data-next]"),counter=d.querySelector("[data-counter]");
 libs().then(async()=>{
  status.textContent="A carregar páginas…";const pdf=await pdfjsLib.getDocument({url:o.pdfUrl,withCredentials:false}).promise;if(!pdf.numPages)throw Error("PDF sem páginas.");
  el.innerHTML=Array.from({length:pdf.numPages},(_,n)=>'<div class="digital-flip-page" data-page="'+(n+1)+'"><span class="digital-flip-page-loading">Página '+(n+1)+'</span></div>').join("");el.hidden=false;status.hidden=true;
  const flip=new St.PageFlip(el,{width:420,height:560,size:"stretch",minWidth:260,maxWidth:900,minHeight:350,maxHeight:1200,showCover:true,usePortrait:true,drawShadow:true,maxShadowOpacity:.35,flippingTime:650,autoSize:true,showPageCorners:true,disableFlipByClick:false,mobileScrollSupport:false});d._flip=flip;flip.loadFromHTML(el.querySelectorAll(".digital-flip-page"));
  const done=new Set();async function render(n){if(n<1||n>pdf.numPages||done.has(n))return;done.add(n);const box=el.querySelector('[data-page="'+n+'"]');try{const page=await pdf.getPage(n),v0=page.getViewport({scale:1}),v=page.getViewport({scale:Math.min(1.5,Math.max(.5,780/v0.width))}),canvas=document.createElement("canvas"),ctx=canvas.getContext("2d",{alpha:false});canvas.width=Math.ceil(v.width);canvas.height=Math.ceil(v.height);canvas.style.width="100%";canvas.style.height="100%";await page.render({canvasContext:ctx,viewport:v}).promise;box.replaceChildren(canvas)}catch{done.delete(n);box.textContent="Não foi possível mostrar esta página."}}
  async function update(n){counter.textContent=(n+1)+" / "+pdf.numPages;back.disabled=n<=0;next.disabled=n>=pdf.numPages-1;await Promise.all([render(n+1),render(n+2)])}
  flip.on("flip",e=>update(Number(e.data)||0));back.onclick=()=>flip.flipPrev();next.onclick=()=>flip.flipNext();await update(0);
 }).catch(err=>{console.error(err);status.textContent="Não foi possível abrir o flipbook. Podes descarregar o PDF pelo botão abaixo."});
}
window.DigitalFlipbook={open};
})();