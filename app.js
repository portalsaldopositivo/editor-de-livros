const $=s=>document.querySelector(s);let savedEditorRange=null;const state={projects:[],current:null,lang:"pt"};const copy={pt:{saved:"Guardado neste dispositivo",saving:"A guardar…",title:"Novo livro",empty:"Ainda não tens livros guardados. Cria o teu primeiro projeto."},en:{saved:"Saved on this device",saving:"Saving…",title:"New book",empty:"No books yet. Create your first project."}};function load(){try{state.projects=JSON.parse(localStorage.getItem("editorLivros.projects")||"[]")}catch{state.projects=[]}renderProjects()}function persist(){if(!state.current)return;const p=state.projects.find(x=>x.id===state.current);if(!p)return;p.title=$("#bookTitle").value.trim()||copy[state.lang].title;p.author=$("#authorName").value;p.subtitle=$("#bookSubtitle").value;p.publisher=$("#publisherName").value;p.year=$("#publicationYear").value;p.design=$("#designStyle").value;p.format=$("#pageFormat").value;p.fontFamily=$("#fontFamily").value||"auto";p.html=$("#editor").innerHTML;p.updated=Date.now();localStorage.setItem("editorLivros.projects",JSON.stringify(state.projects));$("#saveStatus").textContent=copy[state.lang].saved;renderProjects()}let saveTimer;function scheduleSave(){$("#saveStatus").textContent=copy[state.lang].saving;clearTimeout(saveTimer);saveTimer=setTimeout(persist,450)}function renderProjects(){const box=$("#projectList");if(!state.projects.length){box.innerHTML='<p class="empty">'+copy[state.lang].empty+'</p>';return}box.innerHTML=state.projects.slice().sort((a,b)=>b.updated-a.updated).map(p=>'<div class="project-item"><div><strong>'+escapeHtml(p.title||copy[state.lang].title)+'</strong><div class="muted">'+escapeHtml(p.author||"Autor não indicado")+'</div></div><button data-open="'+p.id+'">Abrir</button></div>').join("");box.querySelectorAll("[data-open]").forEach(b=>b.addEventListener("click",()=>openProject(b.dataset.open)))}function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function rememberEditorSelection(){
 const editor=$("#editor"),sel=window.getSelection();
 if(!editor||!sel||!sel.rangeCount)return;
 const range=sel.getRangeAt(0);
 if(editor.contains(range.startContainer)&&editor.contains(range.endContainer))savedEditorRange=range.cloneRange();
}
function restoreEditorSelection(){
 const editor=$("#editor");editor.focus();
 const sel=window.getSelection();
 if(savedEditorRange&&editor.contains(savedEditorRange.startContainer)&&editor.contains(savedEditorRange.endContainer)){
  sel.removeAllRanges();sel.addRange(savedEditorRange);
 }else if(!sel.rangeCount||!editor.contains(sel.anchorNode)){
  const range=document.createRange();range.selectNodeContents(editor);range.collapse(false);sel.removeAllRanges();sel.addRange(range);
 }
}
document.addEventListener("selectionchange",rememberEditorSelection);
document.querySelectorAll(".paper-toolbar button,.paper-toolbar select,[data-template]").forEach(el=>el.addEventListener("pointerdown",rememberEditorSelection));

function newProject(){const p={id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),title:copy[state.lang].title,author:"",html:"<h1>Introdução</h1><p>Começa a escrever aqui…</p>",updated:Date.now()};state.projects.push(p);localStorage.setItem("editorLivros.projects",JSON.stringify(state.projects));openProject(p.id)}function openProject(id){state.current=id;const p=state.projects.find(x=>x.id===id);if(!p)return;$("#bookTitle").value=p.title||"";$("#authorName").value=p.author||"";$("#bookSubtitle").value=p.subtitle||"";$("#publisherName").value=p.publisher||"";$("#publicationYear").value=p.year||"";$("#designStyle").value=p.design||"classic";$("#pageFormat").value=p.format||"a5";$("#fontFamily").value=p.fontFamily||"auto";applyDesign();$("#editor").innerHTML=p.html||"";resetHistory();refreshSectionJump();savedEditorRange=null;$("#homeView").hidden=true;$("#editorView").hidden=false;$("#saveStatus").textContent=copy[state.lang].saved;window.scrollTo(0,0)}function closeEditor(){persist();state.current=null;$("#editorView").hidden=true;$("#homeView").hidden=false;renderProjects()}$("#newProjectBtn").addEventListener("click",newProject);$("#backBtn").addEventListener("click",closeEditor);$("#editor").addEventListener("input",()=>{scheduleSave();queueHistory();refreshSectionJump()});$("#bookTitle").addEventListener("input",scheduleSave);$("#authorName").addEventListener("input",scheduleSave);["#bookSubtitle","#publisherName","#publicationYear"].forEach(s=>$(s).addEventListener("input",scheduleSave));document.querySelectorAll("[data-command]").forEach(b=>b.addEventListener("click",()=>{const cmd=b.dataset.command;restoreEditorSelection();document.execCommand(cmd,false,b.dataset.value||null);if(cmd==="formatBlock"){const sel=window.getSelection();const node=sel&&sel.anchorNode?(sel.anchorNode.nodeType===1?sel.anchorNode:sel.anchorNode.parentElement):null;const block=node&&node.closest("#editor h1,#editor h2,#editor h3,#editor p");if(block){if(block.tagName==="H1")block.classList.add("chapter-title");else block.classList.remove("chapter-title");}}rememberEditorSelection();scheduleSave();queueHistory();refreshSectionJump();refreshChapterManager()}));$("#templateBtn").addEventListener("click",()=>$("#templateDialog").showModal());
$("#pageBreakBtn").addEventListener("click",()=>{insertAtCursor('<div class="page-break" contenteditable="false"></div><p><br></p>');scheduleSave();queueHistory()});
$("#organizeBtn").addEventListener("click",()=>{organizeManuscript();scheduleSave();queueHistory();$("#importMessage").textContent="Manuscrito organizado: parágrafos, espaços e títulos uniformizados. Confere o resultado antes de exportar."});
function insertAtCursor(markup){restoreEditorSelection();document.execCommand("insertHTML",false,markup);rememberEditorSelection();queueHistory()}
function organizeManuscript(){
 const root=$("#editor");
 root.querySelectorAll("p,div,h1,h2,h3,li").forEach(el=>{
   if(el.classList.contains("page-break"))return;
   el.innerHTML=el.innerHTML.replace(/&nbsp;/g," ").replace(/\s{2,}/g," ").trim();
 });
 root.querySelectorAll("div:not(.page-break)").forEach(div=>{
   const p=document.createElement("p");p.innerHTML=div.innerHTML;div.replaceWith(p);
 });
 root.querySelectorAll("p").forEach(p=>{
   if(!p.textContent.trim()&&!p.querySelector("img,br"))p.remove();
   else if(p.innerHTML.trim()==="<br>")p.innerHTML="";
 });
 root.querySelectorAll("br").forEach(br=>{if(br.parentElement&&br.parentElement.tagName==="P"&&br.parentElement.childNodes.length>1)br.replaceWith(document.createTextNode(" "))});
 root.querySelectorAll("h1,h2,h3,p").forEach(el=>{el.innerHTML=el.innerHTML.replace(/\s+/g," ").trim()});
 root.querySelectorAll("h1").forEach(h=>{if(/^cap[ií]tulo\b/i.test(h.textContent.trim()))h.classList.add("chapter-title")});
 root.querySelectorAll(".page-break + .page-break").forEach(el=>el.remove());
}$("#closeDialog").addEventListener("click",()=>$("#templateDialog").close());const templates={"copyright":"<section class=\"preliminary-page copyright-page\"><h2>Direitos autorais</h2><p>© 2026 — Nome do autor</p><p>Todos os direitos reservados.</p><p>Nenhuma parte desta publicação pode ser reproduzida, distribuída ou transmitida por qualquer forma ou meio sem autorização prévia do titular dos direitos, exceto nos casos permitidos por lei.</p><p>1.ª edição</p><p>Publicado por: Nome da editora</p><p>ISBN: (se aplicável)</p></section>","dedication":"<section class=\"preliminary-page dedication-page\"><h1>Dedicatória</h1><p>Dedico este livro a…</p></section>","acknowledgements":"<section class=\"preliminary-page acknowledgements-page\"><h1>Agradecimentos</h1><p>Quero agradecer a…</p></section>","epigraph":"<section class=\"preliminary-page epigraph-page\"><blockquote>“Insere aqui uma frase que represente a essência do livro.”</blockquote><p class=\"epigraph-source\">— Autor da citação</p></section>","chapter":"<h1 class=\"chapter-title\">Capítulo 1 — Título do capítulo</h1><p>Escreve o conteúdo deste capítulo…</p>","intro":"<h1>Introdução</h1><p>Apresenta aqui o tema, os objetivos e o percurso do livro.</p>","conclusion":"<h1>Conclusão</h1><p>Resume as principais ideias e termina com uma mensagem para o leitor.</p>","references":"<h1>Referências</h1><p>Insere aqui as fontes consultadas.</p>","exercise":"<h2>Exercício prático</h2><p><strong>Objetivo:</strong> </p><p><strong>Instruções:</strong> </p><p><strong>As minhas notas:</strong></p>"};document.querySelectorAll("[data-template]").forEach(b=>b.addEventListener("click",()=>{insertAtCursor(templates[b.dataset.template]);$("#templateDialog").close();scheduleSave();queueHistory();refreshSectionJump()}));$("#downloadHtmlBtn").addEventListener("click",()=>{persist();const title=$("#bookTitle").value||"manuscrito";const html='<!doctype html><html lang="pt"><head><meta charset="utf-8"><title>'+escapeHtml(title)+'</title><style>body{font:16px Georgia,serif;line-height:1.7;max-width:760px;margin:40px auto;padding:0 20px}h1,h2{break-after:avoid}.page-break{break-before:page;page-break-before:always}.chapter-title{break-before:page;page-break-before:always}p{orphans:3;widows:3}</style></head><body><h1>'+escapeHtml(title)+'</h1><p>'+escapeHtml($("#authorName").value)+'</p>'+$("#editor").innerHTML+'</body></html>';download(new Blob([html],{type:"text/html;charset=utf-8"}),safeName(title)+".html")});$("#printBtn").addEventListener("click",()=>{persist();setPrintPageSize();window.print()});function safeName(s){return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9-_]+/gi,"-").replace(/^-|-$/g,"").toLowerCase()||"manuscrito"}function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}$("#importFile").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;const ext=f.name.split(".").pop().toLowerCase();if(ext==="txt"){const t=await f.text();$("#editor").innerHTML=t.split(/\n{2,}/).map(x=>"<p>"+escapeHtml(x).replace(/\n/g,"<br>")+"</p>").join("");$("#importMessage").textContent="Texto importado. Revê a formatação antes de guardar."}else{$("#importMessage").textContent=ext.toUpperCase()+" ainda não está ativo. Estamos a integrar leitores próprios para preservar melhor o conteúdo. O ficheiro original não foi alterado."}scheduleSave();e.target.value=""});$("#languageBtn").addEventListener("click",()=>{state.lang=state.lang==="pt"?"en":"pt";$("#languageBtn").textContent=state.lang.toUpperCase();$("#saveStatus").textContent=copy[state.lang].saved;renderProjects()});document.querySelectorAll("[data-module]").forEach(b=>b.addEventListener("click",()=>{
 if(b.dataset.module==="manuscript"){newProject();return}
 const isKindle=b.dataset.module==="ebook-cover";
 $("#moduleDialogTitle").textContent=isKindle?"Capa Kindle":"Capa impressa";
 $("#moduleDialogText").textContent=isKindle?"A área de criação da capa Kindle ainda está a ser construída. Por enquanto, podes continuar a preparar o interior do livro.":"A área de capa impressa ainda está a ser construída. Primeiro vamos concluir a edição e paginação do interior.";
 $("#moduleDialogAction").textContent="Abrir interior do livro";
 $("#moduleDialog").showModal();
}));
$("#closeModuleDialog").addEventListener("click",()=>$("#moduleDialog").close());
$("#moduleDialogAction").addEventListener("click",()=>{$("#moduleDialog").close();newProject()});if("serviceWorker"in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}))}load();
function makeSlug(text){return String(text||"secao").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"secao"}
function insertOrUpdateFrontPage(){
 const root=$("#editor"), title=$("#bookTitle").value.trim()||"Título do livro";
 let page=root.querySelector(".title-page");
 if(!page){page=document.createElement("section");page.className="title-page";page.setAttribute("contenteditable","false");root.prepend(page)}
 page.innerHTML='<div class="title-page-inner"><p class="title-author">'+escapeHtml($("#authorName").value.trim())+'</p><h1>'+escapeHtml(title)+'</h1>'+(($("#bookSubtitle").value.trim())?'<p class="title-subtitle">'+escapeHtml($("#bookSubtitle").value.trim())+'</p>':'')+'<div class="title-page-bottom">'+($("#publisherName").value.trim()?'<p>'+escapeHtml($("#publisherName").value.trim())+'</p>':'')+($("#publicationYear").value.trim()?'<p>'+escapeHtml($("#publicationYear").value.trim())+'</p>':'')+'</div></div>';
 scheduleSave();queueHistory();$("#importMessage").textContent="Folha de rosto criada/atualizada no início do manuscrito.";
}
function generateTableOfContents(){
 const root=$("#editor");
 let toc=root.querySelector(".toc-page");
 if(!toc){toc=document.createElement("section");toc.className="toc-page";toc.setAttribute("contenteditable","false");const cover=root.querySelector(".title-page");if(cover)cover.after(toc);else root.prepend(toc)}
 const headings=[...root.querySelectorAll("h1,h2")].filter(h=>!h.closest(".title-page,.toc-page"));
 const used=new Set();const entries=headings.map((h,i)=>{let id=h.id||("sec-"+makeSlug(h.textContent)+"-"+(i+1));while(used.has(id))id+="-x";used.add(id);h.id=id;return '<li class="'+(h.tagName==="H2"?"toc-sub":"")+'"><a href="#'+id+'">'+escapeHtml(h.textContent.trim()||"Secção sem título")+'</a></li>'});
 toc.innerHTML='<h1>Índice</h1>'+(entries.length?'<ol>'+entries.join("")+'</ol>':'<p>Adiciona títulos H1 ou H2 aos capítulos para preencher o índice.</p>');
 scheduleSave();queueHistory();$("#importMessage").textContent="Índice criado/atualizado. Usa H1 para capítulos e H2 para secções.";
}
$("#frontPageBtn").addEventListener("click",insertOrUpdateFrontPage);
$("#tocBtn").addEventListener("click",generateTableOfContents);

function applyDesign(){
 const editor=$("#editor");
 editor.classList.remove("design-classic","design-modern","design-business","design-workbook");
 editor.classList.add("design-"+($("#designStyle").value||"classic"));
 const font=$("#fontFamily").value||"auto";
 const fontMap={georgia:"Georgia,serif",garamond:"Garamond,Georgia,serif",palatino:"Palatino Linotype,Book Antiqua,serif",times:"Times New Roman,serif",arial:"Arial,Helvetica,sans-serif",verdana:"Verdana,Arial,sans-serif"};
 editor.classList.toggle("font-custom",font!=="auto");
 if(fontMap[font])editor.style.setProperty("--chosen-font",fontMap[font]);else editor.style.removeProperty("--chosen-font");
 document.body.classList.toggle("format-a4",$("#pageFormat").value==="a4");
}
$("#designStyle").addEventListener("change",()=>{applyDesign();scheduleSave()});
$("#pageFormat").addEventListener("change",()=>{applyDesign();scheduleSave()});
$("#fontFamily").addEventListener("change",()=>{applyDesign();scheduleSave()});
applyDesign();

/* Desfazer e refazer: histórico local do conteúdo do editor */
let historyStack=[];
let historyIndex=-1;
let historyTimer=null;
let restoringHistory=false;
function updateHistoryButtons(){
 $("#undoBtn").disabled=historyIndex<=0;
 $("#redoBtn").disabled=historyIndex<0||historyIndex>=historyStack.length-1;
}
function resetHistory(){
 clearTimeout(historyTimer);
 historyStack=[$("#editor").innerHTML];
 historyIndex=0;
 updateHistoryButtons();
}
function queueHistory(){
 if(restoringHistory)return;
 clearTimeout(historyTimer);
 historyTimer=setTimeout(()=>{
  const current=$("#editor").innerHTML;
  if(historyStack[historyIndex]===current)return;
  historyStack=historyStack.slice(0,historyIndex+1);
  historyStack.push(current);
  if(historyStack.length>100)historyStack.shift();
  historyIndex=historyStack.length-1;
  updateHistoryButtons();
 },550);
}
function moveHistory(direction){
 clearTimeout(historyTimer);
 const next=historyIndex+direction;
 if(next<0||next>=historyStack.length)return;
 historyIndex=next;
 restoringHistory=true;
 $("#editor").innerHTML=historyStack[historyIndex];
 restoringHistory=false;
 scheduleSave();
 updateHistoryButtons();
}
$("#undoBtn").addEventListener("click",()=>moveHistory(-1));
$("#redoBtn").addEventListener("click",()=>moveHistory(1));
function setPrintPageSize(){
 let style=$("#dynamicPrintPage");
 if(!style){style=document.createElement("style");style.id="dynamicPrintPage";document.head.appendChild(style)}
 const format=$("#pageFormat").value==="a4"?"A4":"A5";
 const title=($("#bookTitle").value||"").replace(/["\\\\]/g,"");
 const author=($("#authorName").value||"").replace(/["\\\\]/g,"");
 style.textContent="@page{size:"+format+";margin:20mm 18mm 20mm;@top-left{content:"+JSON.stringify(title)+";font:8pt Arial,sans-serif;color:#777} @top-right{content:"+JSON.stringify(author)+";font:8pt Arial,sans-serif;color:#777} @bottom-center{content:counter(page);font:9pt Arial,sans-serif;color:#777}} @page:first{@top-left{content:none}@top-right{content:none}@bottom-center{content:none}}";
}


// Estilos automáticos de texto: o modelo escolhido define a aparência.
$("#textStyle").addEventListener("change",()=>{
 const kind=$("#textStyle").value;
 restoreEditorSelection();
 if(kind==="quote"){
  document.execCommand("formatBlock",false,"blockquote");
 }else if(kind==="box"){
  document.execCommand("formatBlock",false,"div");
  const sel=window.getSelection();
  const node=sel&&sel.anchorNode?(sel.anchorNode.nodeType===1?sel.anchorNode:sel.anchorNode.parentElement):null;
  const block=node&&node.closest("#editor > div");
  if(block)block.classList.add("workbook-box");
 }else{
  document.execCommand("formatBlock",false,kind);
  if(kind==="h1"){
   const sel=window.getSelection();
   const node=sel&&sel.anchorNode?(sel.anchorNode.nodeType===1?sel.anchorNode:sel.anchorNode.parentElement):null;
   const block=node&&node.closest("#editor h1");
   if(block)block.classList.add("chapter-title");
  }
 }
 scheduleSave();queueHistory();rememberEditorSelection();
});
function refreshPreview(mode){
 const host=$("#bookPreview");
 const clone=$("#editor").cloneNode(true);
 clone.removeAttribute("contenteditable");
 clone.className="preview-content "+$("#editor").className;
 const title=$("#bookTitle").value.trim();
 const author=$("#authorName").value.trim();
 if(!clone.querySelector(".title-page") && (title||author)){
  const cover=document.createElement("section");cover.className="title-page";
  cover.innerHTML="<div class='title-page-inner'><p class='title-author'>"+escapeHtml(author)+"</p><h1>"+escapeHtml(title)+"</h1>"+($("#bookSubtitle").value.trim()?"<p>"+escapeHtml($("#bookSubtitle").value.trim())+"</p>":"")+"</div>";
  clone.prepend(cover);
 }
 host.classList.toggle("kindle-preview",mode==="kindle");
 host.classList.toggle("print-preview",mode!=="kindle");
 clone.style.fontSize=$("#previewFontSize").value+"px";
 host.replaceChildren();
 if(mode==="kindle"){
  host.appendChild(clone);
  return;
 }
 // Divide os blocos em folhas aproximadas para dar uma noção do livro impresso.
 const blocks=[...clone.children];
 const pages=document.createElement("div");
 pages.className="preview-pages";
 host.appendChild(pages);
 const measure=document.createElement("div");
 measure.className="preview-measure";
 measure.style.cssText="position:fixed;visibility:hidden;pointer-events:none;left:-10000px;top:0;width:520px;max-width:calc(100vw - 40px)";
 measure.appendChild(clone);
 host.appendChild(measure);
 let page=null, content=null, used=0, pageNumber=1;
 const pageHeight=490;
 const beginPage=(special=false)=>{
  page=document.createElement("article");page.className="preview-sheet"+(special?" no-running":"");
  page.dataset.page=String(pageNumber++);
  const pageHeader=document.createElement("div");pageHeader.className="preview-running-header";
  pageHeader.innerHTML="<span>"+escapeHtml(title)+"</span><span>"+escapeHtml(author)+"</span>";
  const pageFooter=document.createElement("div");pageFooter.className="preview-running-footer";pageFooter.textContent=String(pageNumber-1);
  content=document.createElement("div");content.className="preview-sheet-content "+clone.className;
  content.style.fontSize=clone.style.fontSize;
  page.append(pageHeader,content,pageFooter);pages.appendChild(page);used=0;
 };
 beginPage(true);
 for(const block of blocks){
  const isBreak=block.classList.contains("page-break");
  // Ignora blocos vazios criados pelo editor: não devem gerar folhas em branco.
  const hasVisibleContent=!!(block.textContent.trim() || block.querySelector("img,table,hr,svg,video,iframe,audio,.workbook-box,.title-page-inner"));
  if(!isBreak && !hasVisibleContent && !block.matches(".title-page,.toc-page,.preliminary-page")) continue;
  const isStandalone=block.matches(".title-page,.toc-page,.preliminary-page");
  const forced=block.classList.contains("chapter-title")||isBreak||isStandalone;
  if(isBreak){if(content.children.length)beginPage();continue}
  if(forced&&content.children.length)beginPage(isStandalone);
  const copy=block.cloneNode(true);
  content.appendChild(copy);
  const height=copy.getBoundingClientRect().height;
  if(height>pageHeight && content.children.length>1){
   content.removeChild(copy);beginPage();content.appendChild(copy);
  }
  used+=height;
  if(isStandalone)beginPage();
  else if(used>pageHeight && content.children.length)beginPage();
 }
 if(page&&!content.children.length)page.remove();
 host.removeChild(measure);
}

function refreshSectionJump(){
 const select=$("#sectionJump");if(!select)return;
 const previous=select.value;
 const headings=[...$("#editor").querySelectorAll("h1,h2,h3")].filter(h=>!h.closest(".title-page,.toc-page,.copyright-page,.dedication-page,.acknowledgements-page,.epigraph-page"));
 select.innerHTML='<option value="">Ir para secção…</option><option value="__before_toc__">↥ Antes do índice</option><option value="__start__">Início do texto</option>';
 headings.forEach((h,i)=>{
  if(!h.id)h.id="jump-"+makeSlug(h.textContent)+"-"+(i+1);
  const option=document.createElement("option");option.value=h.id;
  option.textContent=(h.tagName==="H1"?"Capítulo: ":h.tagName==="H2"?"Secção: ":"Subtítulo: ")+(h.textContent.trim()||"Sem título");
  select.appendChild(option);
 });
 if([...select.options].some(o=>o.value===previous))select.value=previous;
}
function firstEditableBookBlock(editor){
 const excluded=".title-page,.toc-page,.copyright-page,.dedication-page,.acknowledgements-page,.epigraph-page,.page-break,[contenteditable='false']";
 const children=[...editor.children];
 for(const child of children){
  if(child.matches(excluded))continue;
  if(child.matches("p,h1,h2,h3,blockquote,ul,ol,table,figure,section,div"))return child;
  const nested=child.querySelector("p,h1,h2,h3,blockquote,ul,ol,table,figure");
  if(nested&&!nested.closest(excluded))return nested;
 }
 const walker=document.createTreeWalker(editor,NodeFilter.SHOW_TEXT,{
  acceptNode(node){
   if(!node.textContent.trim())return NodeFilter.FILTER_REJECT;
   const parent=node.parentElement;
   if(!parent||parent.closest(excluded)||parent.closest("script,style"))return NodeFilter.FILTER_REJECT;
   return NodeFilter.FILTER_ACCEPT;
  }
 });
 return walker.nextNode()?.parentElement||editor;
}
$("#sectionJump").addEventListener("change",()=>{
 const id=$("#sectionJump").value;
 const editor=$("#editor");
 const range=document.createRange();
 let target;
 if(id==="__before_toc__"){
  target=editor.querySelector(".toc-page");
  if(target){
   target.scrollIntoView({behavior:"smooth",block:"center"});
   range.setStartBefore(target);range.collapse(true);
  }else{
   target=firstEditableBookBlock(editor);
   target.scrollIntoView({behavior:"smooth",block:"center"});
   range.selectNodeContents(target);range.collapse(true);
  }
 }else if(id==="__start__"||!id){
  target=firstEditableBookBlock(editor);
  target.scrollIntoView({behavior:"smooth",block:"center"});
  range.selectNodeContents(target);range.collapse(true);
 }else{
  target=document.getElementById(id);if(!target||!editor.contains(target))return;
  target.scrollIntoView({behavior:"smooth",block:"center"});
  range.selectNodeContents(target);range.collapse(false);
 }
 editor.focus({preventScroll:true});
 const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);
 savedEditorRange=range.cloneRange();
});


let previewMode="print";
$("#previewBtn").addEventListener("click",()=>{
 persist();previewMode="print";
 $("#printPreviewMode").classList.add("active");$("#kindlePreviewMode").classList.remove("active");
 $("#previewDialog").showModal();
 requestAnimationFrame(()=>requestAnimationFrame(()=>refreshPreview(previewMode)));
});
$("#closePreview").addEventListener("click",()=>$("#previewDialog").close());
$("#printPreviewMode").addEventListener("click",()=>{previewMode="print";refreshPreview(previewMode);$("#printPreviewMode").classList.add("active");$("#kindlePreviewMode").classList.remove("active")});
$("#kindlePreviewMode").addEventListener("click",()=>{previewMode="kindle";refreshPreview(previewMode);$("#kindlePreviewMode").classList.add("active");$("#printPreviewMode").classList.remove("active")});
$("#previewFontSize").addEventListener("input",()=>refreshPreview(previewMode));

/* Gestor de capítulos: move cada capítulo completo, mantendo os seus blocos internos. */
function getChapterGroups(){
 const root=$("#editor"), children=[...root.children];
 const starts=[];
 children.forEach((el,index)=>{
  if(el.matches("h1")&&!el.closest(".title-page,.toc-page,.preliminary-page")&&!el.classList.contains("page-break"))starts.push(index);
 });
 return starts.map((start,n)=>({start,end:n+1<starts.length?starts[n+1]:children.length,title:children[start].textContent.trim()||"Capítulo sem título",nodes:children.slice(start,n+1<starts.length?starts[n+1]:children.length)}));
}
function refreshChapterManager(){
 const host=$("#chapterList");if(!host)return;
 const groups=getChapterGroups();
 if(!groups.length){host.innerHTML='<p class="empty">Adiciona títulos de capítulo (H1) para os organizar aqui.</p>';return}
 host.innerHTML=groups.map((g,index)=>'<div class="chapter-row" data-chapter-index="'+index+'"><button class="chapter-name" type="button" data-jump-chapter="'+index+'"><span class="chapter-number">'+String(index+1).padStart(2,"0")+'</span><span>'+escapeHtml(g.title)+'</span></button><div class="chapter-controls"><button type="button" data-move-chapter="'+index+'" data-direction="-1" '+(index===0?'disabled':'')+' aria-label="Mover capítulo para cima">↑</button><button type="button" data-move-chapter="'+index+'" data-direction="1" '+(index===groups.length-1?'disabled':'')+' aria-label="Mover capítulo para baixo">↓</button></div></div>').join("");
 host.querySelectorAll("[data-jump-chapter]").forEach(btn=>btn.addEventListener("click",()=>{
  const g=getChapterGroups()[Number(btn.dataset.jumpChapter)];if(!g)return;
  const first=g.nodes[0];first.scrollIntoView({behavior:"smooth",block:"center"});
  const range=document.createRange();range.selectNodeContents(first);range.collapse(true);
  const sel=window.getSelection();$("#editor").focus({preventScroll:true});sel.removeAllRanges();sel.addRange(range);savedEditorRange=range.cloneRange();
 }));
 host.querySelectorAll("[data-move-chapter]").forEach(btn=>btn.addEventListener("click",()=>{
  const index=Number(btn.dataset.moveChapter),direction=Number(btn.dataset.direction);
  const current=getChapterGroups(),target=index+direction;if(target<0||target>=current.length)return;
  const moving=current[index],other=current[target],fragment=document.createDocumentFragment();
  moving.nodes.forEach(node=>fragment.appendChild(node));
  if(direction<0)$("#editor").insertBefore(fragment,other.nodes[0]);
  else {
   const after=other.nodes[other.nodes.length-1].nextSibling;
   $("#editor").insertBefore(fragment,after);
  }
  scheduleSave();queueHistory();refreshSectionJump();refreshChapterManager();
  $("#importMessage").textContent="Capítulo movido. O conteúdo foi mantido; confirma a ordem na pré-visualização.";
 }));
}
$("#refreshChaptersBtn").addEventListener("click",refreshChapterManager);
const chapterObserver=new MutationObserver(()=>refreshChapterManager());
chapterObserver.observe($("#editor"),{childList:true,subtree:false});
refreshChapterManager();
