const $=s=>document.querySelector(s);let savedEditorRange=null;const state={projects:[],current:null,lang:"pt"};const copy={pt:{saved:"Guardado neste dispositivo",saving:"A guardar…",title:"Novo livro",empty:"Ainda não tens livros guardados. Cria o teu primeiro projeto."},en:{saved:"Saved on this device",saving:"Saving…",title:"New book",empty:"No books yet. Create your first project."}};function load(){try{state.projects=JSON.parse(localStorage.getItem("editorLivros.projects")||"[]")}catch{state.projects=[]}renderProjects()}function persist(){if(!state.current)return;const p=state.projects.find(x=>x.id===state.current);if(!p)return;p.title=$("#bookTitle").value.trim()||copy[state.lang].title;p.author=$("#authorName").value;p.subtitle=$("#bookSubtitle").value;p.publisher=$("#publisherName").value;p.year=$("#publicationYear").value;p.design=$("#designStyle").value;p.format=$("#pageFormat").value;p.fontFamily=$("#fontFamily").value||"auto";p.typography=getTypographySettings();p.html=$("#editor").innerHTML;p.updated=Date.now();localStorage.setItem("editorLivros.projects",JSON.stringify(state.projects));$("#saveStatus").textContent=copy[state.lang].saved;renderProjects()}let saveTimer;function scheduleSave(){$("#saveStatus").textContent=copy[state.lang].saving;clearTimeout(saveTimer);saveTimer=setTimeout(persist,450)}function renderProjects(){const box=$("#projectList");if(!state.projects.length){box.innerHTML='<p class="empty">'+copy[state.lang].empty+'</p>';return}box.innerHTML=state.projects.slice().sort((a,b)=>b.updated-a.updated).map(p=>'<div class="project-item"><div class="project-info"><strong>'+escapeHtml(p.title||copy[state.lang].title)+'</strong><div class="muted">'+escapeHtml(p.author||"Autor não indicado")+'</div></div><div class="project-actions"><button data-open="'+p.id+'" type="button">Abrir</button><button data-delete="'+p.id+'" class="delete-project" type="button" aria-label="Excluir '+escapeHtml(p.title||"livro")+'">Excluir</button></div></div>').join("");box.querySelectorAll("[data-open]").forEach(b=>b.addEventListener("click",()=>openProject(b.dataset.open)));box.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>deleteProject(b.dataset.delete)))}function deleteProject(id){const p=state.projects.find(x=>x.id===id);if(!p)return;if(!confirm('Queres excluir o livro "'+(p.title||"Sem título")+'"? Esta ação não pode ser desfeita. Se quiseres guardar uma cópia, cancela e descarrega primeiro o ficheiro.'))return;state.projects=state.projects.filter(x=>x.id!==id);localStorage.setItem("editorLivros.projects",JSON.stringify(state.projects));renderProjects()}function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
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

function newProject(){const p={id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),title:copy[state.lang].title,author:"",html:"<h1>Introdução</h1><p>Começa a escrever aqui…</p>",updated:Date.now()};state.projects.push(p);localStorage.setItem("editorLivros.projects",JSON.stringify(state.projects));openProject(p.id)}function openProject(id){state.current=id;const p=state.projects.find(x=>x.id===id);if(!p)return;$("#bookTitle").value=p.title||"";$("#authorName").value=p.author||"";$("#bookSubtitle").value=p.subtitle||"";$("#publisherName").value=p.publisher||"";$("#publicationYear").value=p.year||"";$("#designStyle").value=p.design||"classic";$("#pageFormat").value=p.format||"a5";$("#fontFamily").value=p.fontFamily||"auto";applyDesign();applyTypographySettings(p.typography||{});$("#editor").innerHTML=p.html||"";resetHistory();refreshSectionJump();savedEditorRange=null;$("#homeView").hidden=true;$("#editorView").hidden=false;$("#saveStatus").textContent=copy[state.lang].saved;window.scrollTo(0,0)}function closeEditor(){persist();state.current=null;$("#editorView").hidden=true;$("#homeView").hidden=false;renderProjects()}$("#newProjectBtn").addEventListener("click",newProject);$("#backBtn").addEventListener("click",closeEditor);$("#editor").addEventListener("input",()=>{scheduleSave();queueHistory();refreshSectionJump()});$("#bookTitle").addEventListener("input",scheduleSave);$("#authorName").addEventListener("input",scheduleSave);["#bookSubtitle","#publisherName","#publicationYear"].forEach(s=>$(s).addEventListener("input",scheduleSave));document.querySelectorAll("[data-command]").forEach(b=>b.addEventListener("click",()=>{const cmd=b.dataset.command;restoreEditorSelection();document.execCommand(cmd,false,b.dataset.value||null);if(cmd==="formatBlock"){const sel=window.getSelection();const node=sel&&sel.anchorNode?(sel.anchorNode.nodeType===1?sel.anchorNode:sel.anchorNode.parentElement):null;const block=node&&node.closest("#editor h1,#editor h2,#editor h3,#editor p");if(block){if(block.tagName==="H1")block.classList.add("chapter-title");else block.classList.remove("chapter-title");}}rememberEditorSelection();scheduleSave();queueHistory();refreshSectionJump();refreshChapterManager()}));$("#templateBtn").addEventListener("click",()=>$("#templateDialog").showModal());
$("#pageBreakBtn").addEventListener("click",()=>{insertAtCursor('<div class="page-break" contenteditable="false"></div><p><br></p>');scheduleSave();queueHistory()});
$("#organizeBtn").addEventListener("click",()=>{organizeManuscript();scheduleSave();queueHistory();$("#importMessage").textContent="Manuscrito organizado: parágrafos, espaços e títulos uniformizados. Confere o resultado antes de exportar."});
function insertAtCursor(markup){restoreEditorSelection();document.execCommand("insertHTML",false,markup);rememberEditorSelection();queueHistory()}

let insertElementsRange=null;
function insertFigureData(dataUrl,alt,caption,width,height){
 const editor=$("#editor"),figure=document.createElement("figure"),img=document.createElement("img");
 img.src=dataUrl;img.alt=alt||"";img.setAttribute("width",String(width||1200));img.setAttribute("height",String(height||800));
 figure.appendChild(img);
 if(caption){const cap=document.createElement("figcaption");cap.textContent=caption;figure.appendChild(cap)}
 let range=null;
 if(insertElementsRange&&editor.contains(insertElementsRange.startContainer)&&editor.contains(insertElementsRange.endContainer))range=insertElementsRange.cloneRange();
 else if(savedEditorRange&&editor.contains(savedEditorRange.startContainer)&&editor.contains(savedEditorRange.endContainer))range=savedEditorRange.cloneRange();
 if(!range){range=document.createRange();range.selectNodeContents(editor);range.collapse(false)}
 editor.focus({preventScroll:true});
 const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
 range.deleteContents();range.insertNode(figure);
 const spacer=document.createElement("p");spacer.appendChild(document.createElement("br"));
 figure.parentNode.insertBefore(spacer,figure.nextSibling);
 const caret=document.createRange();caret.selectNodeContents(spacer);caret.collapse(true);
 selection.removeAllRanges();selection.addRange(caret);savedEditorRange=caret.cloneRange();insertElementsRange=caret.cloneRange();
 scheduleSave();queueHistory();refreshSectionJump();if(typeof refreshChapterManager==="function")refreshChapterManager();
}
function optimizeImageFile(file){
 return new Promise((resolve,reject)=>{
  if(!file||!/^image\/(png|jpeg|webp|gif)$/i.test(file.type)){reject(new Error("Escolhe uma imagem PNG, JPG, WEBP ou GIF."));return}
  if(file.size>10*1024*1024){reject(new Error("A imagem ultrapassa o limite de 10 MB."));return}
  const reader=new FileReader();reader.onerror=()=>reject(new Error("Não foi possível ler a imagem."));
  reader.onload=()=>{const image=new Image();image.onerror=()=>reject(new Error("O ficheiro de imagem não pôde ser aberto."));
   image.onload=()=>{const scale=Math.min(1,1800/Math.max(image.naturalWidth,image.naturalHeight)),canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    const ctx=canvas.getContext("2d");if(!ctx){reject(new Error("Não foi possível preparar a imagem neste navegador."));return}
    ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
    try{resolve({data:canvas.toDataURL("image/png"),width:canvas.width,height:canvas.height})}catch(err){reject(new Error("Não foi possível converter a imagem."))}
   };image.src=reader.result;
  };reader.readAsDataURL(file);
 });
}
function makeBookChart(type,title,raw){
 const rows=raw.split(/\r?\n/).map(line=>{const match=line.trim().match(/^(.+?)[,;\t]\s*(-?\d+(?:[.,]\d+)?)$/);if(!match)return null;return {label:match[1].trim(),value:Number(match[2].replace(",", "."))}}).filter(x=>x&&x.label&&Number.isFinite(x.value)&&x.value>=0);
 if(rows.length<2)throw new Error("Introduz pelo menos dois itens válidos, por exemplo: Janeiro, 120.");
 if(rows.length>12)throw new Error("Usa no máximo 12 itens por gráfico para manter a leitura.");
 if(rows.every(x=>x.value===0))throw new Error("Os valores não podem ser todos zero.");
 const canvas=document.createElement("canvas");canvas.width=1400;canvas.height=900;const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Não foi possível criar o gráfico.");
 const W=canvas.width,H=canvas.height,palette=["#246b55","#d5a64a","#4f83a5","#9b6a9f","#d47b54","#6c8f75","#63708d","#b18b48","#4e9992","#a85c68","#83934c","#7b6a58"];
 ctx.fillStyle="#fff";ctx.fillRect(0,0,W,H);ctx.fillStyle="#253b32";ctx.font="bold 42px Arial";ctx.textAlign="center";if(title)ctx.fillText(title.slice(0,60),W/2,72);
 const max=Math.max(...rows.map(x=>x.value),1);
 if(type==="pie"){
  const total=rows.reduce((s,x)=>s+x.value,0);let angle=-Math.PI/2;const cx=470,cy=475,r=285;
  rows.forEach((item,i)=>{const next=angle+(item.value/total)*Math.PI*2;ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,r,angle,next);ctx.closePath();ctx.fillStyle=palette[i%palette.length];ctx.fill();angle=next});
  rows.forEach((item,i)=>{const y=245+i*49;ctx.fillStyle=palette[i%palette.length];ctx.fillRect(850,y-23,28,28);ctx.fillStyle="#253b32";ctx.font="28px Arial";ctx.textAlign="left";ctx.fillText(item.label.slice(0,25)+" — "+item.value,895,y)});
 }else{
  const left=145,right=1250,top=175,bottom=690,plotH=bottom-top,plotW=right-left,step=plotW/rows.length;
  ctx.strokeStyle="#dfe6e1";ctx.lineWidth=2;ctx.font="24px Arial";ctx.fillStyle="#52645a";ctx.textAlign="right";
  for(let k=0;k<=5;k++){const y=bottom-plotH*k/5;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();ctx.fillText(String(Math.round(max*k/5*10)/10),left-18,y+8)}
  if(type==="line"){ctx.beginPath();rows.forEach((item,i)=>{const x=left+step*(i+.5),y=bottom-(item.value/max)*plotH;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.strokeStyle="#246b55";ctx.lineWidth=8;ctx.stroke();rows.forEach((item,i)=>{const x=left+step*(i+.5),y=bottom-(item.value/max)*plotH;ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);ctx.fillStyle="#d5a64a";ctx.fill()})}
  else{const bw=Math.min(110,step*.62);rows.forEach((item,i)=>{const bh=(item.value/max)*plotH,x=left+step*(i+.5)-bw/2,y=bottom-bh;ctx.fillStyle=palette[i%palette.length];ctx.fillRect(x,y,bw,bh);ctx.fillStyle="#253b32";ctx.font="22px Arial";ctx.textAlign="center";ctx.fillText(String(item.value),x+bw/2,y-12)})}
  rows.forEach((item,i)=>{const x=left+step*(i+.5);ctx.save();ctx.translate(x,bottom+38);ctx.rotate(-.28);ctx.fillStyle="#34463d";ctx.font="22px Arial";ctx.textAlign="right";ctx.fillText(item.label.slice(0,18),0,0);ctx.restore()});
 }
 return {data:canvas.toDataURL("image/png"),width:canvas.width,height:canvas.height,alt:(title||"Gráfico")+" — "+type+" — "+rows.map(x=>x.label+": "+x.value).join("; ")};
}
function setupInsertElements(){
 const dialog=$("#insertElementsDialog");if(!dialog)return;
 $("#insertElementsBtn").addEventListener("pointerdown",rememberEditorSelection);
 $("#insertElementsBtn").addEventListener("click",()=>{rememberEditorSelection();insertElementsRange=savedEditorRange?savedEditorRange.cloneRange():null;dialog.showModal()});
 $("#closeInsertElements").addEventListener("click",()=>dialog.close());
 let preparedImage=null;
 $("#bookImageFile").addEventListener("change",async e=>{const file=e.target.files&&e.target.files[0],status=$("#bookImageStatus"),button=$("#insertBookImageBtn");preparedImage=null;button.disabled=true;if(!file){status.textContent="Escolhe uma imagem para continuar.";return}status.textContent="A preparar imagem…";try{preparedImage=await optimizeImageFile(file);button.disabled=false;status.textContent="Imagem pronta: "+preparedImage.width+" × "+preparedImage.height+" px."}catch(err){status.textContent=err.message}});
 $("#insertBookImageBtn").addEventListener("click",()=>{if(!preparedImage)return;try{insertFigureData(preparedImage.data,$("#bookImageAlt").value.trim(),$("#bookImageCaption").value.trim(),preparedImage.width,preparedImage.height);$("#bookImageStatus").textContent="Imagem inserida no manuscrito.";$("#bookImageFile").value="";$("#bookImageAlt").value="";$("#bookImageCaption").value="";preparedImage=null;$("#insertBookImageBtn").disabled=true;dialog.close()}catch(err){$("#bookImageStatus").textContent="Não foi possível inserir a imagem: "+err.message}});
 $("#insertBookChartBtn").addEventListener("click",()=>{const status=$("#bookChartStatus");try{const chart=makeBookChart($("#bookChartType").value,$("#bookChartTitle").value.trim(),$("#bookChartData").value);insertFigureData(chart.data,chart.alt,$("#bookChartTitle").value.trim(),chart.width,chart.height);status.textContent="Gráfico criado e inserido no manuscrito.";$("#bookChartTitle").value="";$("#bookChartData").value="";dialog.close()}catch(err){status.textContent=err.message}});
}
setupInsertElements();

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
}$("#closeDialog").addEventListener("click",()=>$("#templateDialog").close());const templates={"copyright":"<section class=\"preliminary-page copyright-page\"><h2>Direitos autorais</h2><p>© 2026 — Nome do autor</p><p>Todos os direitos reservados.</p><p>Nenhuma parte desta publicação pode ser reproduzida, distribuída ou transmitida por qualquer forma ou meio sem autorização prévia do titular dos direitos, exceto nos casos permitidos por lei.</p><p>1.ª edição</p><p>Publicado por: Nome da editora</p><p>ISBN: (se aplicável)</p></section>","dedication":"<section class=\"preliminary-page dedication-page\"><h1>Dedicatória</h1><p>Dedico este livro a…</p></section>","acknowledgements":"<section class=\"preliminary-page acknowledgements-page\"><h1>Agradecimentos</h1><p>Quero agradecer a…</p></section>","epigraph":"<section class=\"preliminary-page epigraph-page\"><blockquote>“Insere aqui uma frase que represente a essência do livro.”</blockquote><p class=\"epigraph-source\">— Autor da citação</p></section>","chapter":"<h1 class=\"chapter-title\">Capítulo 1 — Título do capítulo</h1><p>Escreve o conteúdo deste capítulo…</p>","intro":"<h1>Introdução</h1><p>Apresenta aqui o tema, os objetivos e o percurso do livro.</p>","conclusion":"<h1>Conclusão</h1><p>Resume as principais ideias e termina com uma mensagem para o leitor.</p>","references":"<h1>Referências</h1><p>Insere aqui as fontes consultadas.</p>","exercise":"<h2>Exercício prático</h2><p><strong>Objetivo:</strong> </p><p><strong>Instruções:</strong> </p><p><strong>As minhas notas:</strong></p>"};document.querySelectorAll("[data-template]").forEach(b=>b.addEventListener("click",()=>{insertAtCursor(templates[b.dataset.template]);$("#templateDialog").close();scheduleSave();queueHistory();refreshSectionJump()}));$("#downloadHtmlBtn").addEventListener("click",()=>{persist();const m=bookMeta(),root=cleanBookClone(),design=$("#designStyle").value||"classic",fontKey=$("#fontFamily").value||"auto",fonts={georgia:"Georgia,serif",garamond:"Garamond,Georgia,serif",palatino:"Palatino Linotype,Book Antiqua,serif",times:"Times New Roman,serif",arial:"Arial,Helvetica,sans-serif",verdana:"Verdana,Arial,sans-serif"},font=fonts[fontKey]||(design==="modern"||design==="workbook"?"Arial,Helvetica,sans-serif":"Georgia,serif"),colors=design==="modern"?["#26313a","#174c49","#24736b","#f1f7f6"]:design==="workbook"?["#303b35","#205744","#34765e","#f4f9f4"]:["#302c27","#493b2d","#695338","#f7f2e9"],marginMap={narrow:"15mm",normal:"20mm",wide:"25mm"},margin=marginMap[$("#pageMargins").value]||"20mm",css="*{box-sizing:border-box}.page-editor{font-family:"+font+";font-size:"+($("#bodyFontSize").value||"17")+"px;line-height:"+($("#lineSpacing").value||"1.8")+";text-align:"+($("#textAlignment").value||"justify")+";color:"+colors[0]+"}.page-editor h1,.page-editor h2,.page-editor h3{font-family:"+font+";break-after:avoid}.page-editor h1{font-size:1.9em;color:"+colors[1]+"}.page-editor h2,.page-editor h3{color:"+colors[2]+"}.page-editor.design-classic h1{text-align:center}.page-editor.design-modern h1{border-left:5px solid "+colors[2]+";padding-left:.5em}.page-editor.design-workbook h1{border-bottom:3px solid #c69b52;padding-bottom:.3em}.page-editor blockquote,.page-editor .workbook-box{padding:1em;border-left:4px solid "+colors[2]+";background:"+colors[3]+"}.page-editor .preliminary-page,.page-editor .title-page,.page-editor .toc-page{break-after:page;page-break-after:always;min-height:220mm;display:flex;flex-direction:column;justify-content:center}.page-editor .chapter-title{break-before:page;page-break-before:always}.page-editor .page-break{break-before:page;page-break-before:always;height:0}.page-editor img{max-width:100%;height:auto}.page-editor table{width:100%;border-collapse:collapse}.page-editor td,.page-editor th{border:1px solid #cbd5cc;padding:8px}";root.classList.add("page-editor","design-"+design);const cover="<section class=\"title-page\"><h1>"+escapeHtml(m.title)+"</h1><p>"+escapeHtml(m.author)+"</p>"+(m.subtitle?"<p>"+escapeHtml(m.subtitle)+"</p>":"")+"</section>",out="<!doctype html><html lang=\"pt\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>"+escapeHtml(m.title)+"</title><style>@page{size:"+($("#pageFormat").value==="a4"?"A4":"A5")+";margin:"+margin+"}body{max-width:760px;margin:30px auto;padding:0 20px}@media print{body{max-width:none;margin:0;padding:0}}"+css+"</style></head><body>"+cover+root.outerHTML+"</body></html>";download(new Blob([out],{type:"text/html;charset=utf-8"}),safeName(m.title)+".html")});$("#printBtn").addEventListener("click",()=>{persist();setPrintPageSize();window.print()});

const zipEncoder=new TextEncoder();
function zipCrc32(bytes){let crc=-1;for(let i=0;i<bytes.length;i++){crc^=bytes[i];for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xEDB88320:0)}return (crc^-1)>>>0}
function zipStore(files){
 const enc=zipEncoder,local=[],central=[];let offset=0;
 const u16=v=>{const b=new Uint8Array(2);new DataView(b.buffer).setUint16(0,v,true);return b},u32=v=>{const b=new Uint8Array(4);new DataView(b.buffer).setUint32(0,v>>>0,true);return b};
 for(const f of files){const name=enc.encode(f.name),data=typeof f.data==="string"?enc.encode(f.data):f.data,crc=zipCrc32(data);
 const lh=[u32(0x04034b50),u16(20),u16(0x0800),u16(0),u16(0),u16(0),u32(crc),u32(data.length),u32(data.length),u16(name.length),u16(0),name,data];local.push(...lh);
 const ch=[u32(0x02014b50),u16(20),u16(20),u16(0x0800),u16(0),u16(0),u16(0),u32(crc),u32(data.length),u32(data.length),u16(name.length),u16(0),u16(0),u16(0),u16(0),u32(0),u32(offset),name];central.push(...ch);offset+=lh.reduce((n,x)=>n+x.length,0)}
 const size=central.reduce((n,x)=>n+x.length,0),end=[u32(0x06054b50),u16(0),u16(0),u16(files.length),u16(files.length),u32(size),u32(offset),u16(0)];
 return new Blob([...local,...central,...end],{type:"application/zip"});
}
function cleanBookClone(){const root=$("#editor").cloneNode(true);root.querySelectorAll("script,iframe,object,embed").forEach(n=>n.remove());root.querySelectorAll("*").forEach(el=>[...el.attributes].forEach(at=>{if(/^on/i.test(at.name)||at.name==="contenteditable")el.removeAttribute(at.name)}));root.querySelectorAll(".workbook-box p").forEach(p=>p.classList.add("workbook-box-content"));return root}
function bookMeta(){return {title:$("#bookTitle").value.trim()||"Livro sem título",author:$("#authorName").value.trim()||"Autor não indicado",subtitle:$("#bookSubtitle").value.trim(),year:$("#publicationYear").value.trim(),publisher:$("#publisherName").value.trim()}}
function xmlEscape(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]))}
function exportEpub(){
 const m=bookMeta(),root=cleanBookClone(),uid="urn:uuid:"+(crypto.randomUUID?crypto.randomUUID():String(Date.now()));
 const imageFiles=[],imageItems=[];
 root.querySelectorAll("img").forEach((img,i)=>{
  const src=img.getAttribute("src")||"";
  const match=src.match(/^data:image\/(png|jpeg|jpg|gif|webp);base64,([\s\S]+)$/i);
  if(match){
   const ext=match[1].toLowerCase()==="jpeg"?"jpg":match[1].toLowerCase(),mime=ext==="jpg"?"image/jpeg":"image/"+ext;
   const raw=atob(match[2]),bytes=new Uint8Array(raw.length);for(let j=0;j<raw.length;j++)bytes[j]=raw.charCodeAt(j);
   const name="image-"+(i+1)+"."+ext;img.setAttribute("src","images/"+name);
   imageFiles.push({name:"OEBPS/images/"+name,data:bytes});
   imageItems.push('<item id="img'+(i+1)+'" href="images/'+name+'" media-type="'+mime+'"/>');
  }else if(src&&!/^https?:\/\//i.test(src)){img.remove()}
 });
 const epubTableCount=root.querySelectorAll("table").length;
 root.querySelectorAll("table").forEach((table,index)=>{
  table.classList.add("epub-table");
  const wrapper=document.createElement("div");
  wrapper.className="epub-table-wrap";
  wrapper.setAttribute("role","group");
  wrapper.setAttribute("aria-label","Tabela "+(index+1));
  table.parentNode.insertBefore(wrapper,table);
  wrapper.appendChild(table);
  table.querySelectorAll("tr").forEach((tr,rowIndex)=>{
   [...tr.children].forEach(cell=>{
    if(cell.tagName==="TH"&&!cell.hasAttribute("scope"))cell.setAttribute("scope",rowIndex===0?"col":"row");
   });
  });
 });
 let externalImageCount=0;
 root.querySelectorAll("img").forEach(img=>{
  const src=img.getAttribute("src")||"";
  if(src.startsWith("http://")||src.startsWith("https://"))externalImageCount++;
  if(!img.hasAttribute("alt"))img.setAttribute("alt","");
  img.removeAttribute("width");img.removeAttribute("height");
 });
 const headings=[...root.querySelectorAll("h1,h2,h3")];
 headings.forEach((h,i)=>{if(!h.id)h.id="chapter-"+(i+1)});
 const navLinks=headings.map(h=>'<li><a href="content.xhtml#'+xmlEscape(h.id)+'">'+xmlEscape(h.textContent.trim())+'</a></li>').join("");
 const body=[...root.childNodes].map(node=>new XMLSerializer().serializeToString(node)).join("")||"<p></p>";
 const design=$("#designStyle").value||"classic",fontKey=$("#fontFamily").value||"auto",fontMap={georgia:"Georgia,serif",garamond:"Garamond,Georgia,serif",palatino:"Palatino Linotype,Book Antiqua,serif",times:"Times New Roman,serif",arial:"Arial,Helvetica,sans-serif",verdana:"Verdana,Arial,sans-serif"},modelFonts={classic:"Georgia,serif",modern:"Arial,Helvetica,sans-serif",workbook:"Arial,Helvetica,sans-serif"},epubFontChoice=fontMap[fontKey]||modelFonts[design]||modelFonts.classic,ink=design==="modern"?"#26313a":design==="workbook"?"#303b35":"#302c27",accent=design==="modern"?"#24736b":design==="workbook"?"#34765e":"#695338",heading=design==="modern"?"#174c49":design==="workbook"?"#205744":"#493b2d",soft=design==="modern"?"#f1f7f6":design==="workbook"?"#f4f9f4":"#f7f2e9";
 const xhtml='<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="pt" xml:lang="pt"><head><title>'+xmlEscape(m.title)+'</title><link rel="stylesheet" type="text/css" href="styles.css"/></head><body class="page-editor design-'+design+'"><header epub:type="titlepage" class="title-page"><div class="title-page-inner"><h1>'+xmlEscape(m.title)+'</h1>'+(m.subtitle?'<p>'+xmlEscape(m.subtitle)+'</p>':'')+'<p>'+xmlEscape(m.author)+'</p></div></header><main>'+body+'</main></body></html>';
 const nav='<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="pt" xml:lang="pt"><head><title>Índice</title></head><body><nav epub:type="toc" id="toc"><h1>Índice</h1><ol>'+(navLinks||'<li><a href="content.xhtml">Início</a></li>')+'</ol></nav><nav epub:type="landmarks" hidden="hidden"><ol><li><a epub:type="bodymatter" href="content.xhtml">Início do livro</a></li></ol></nav></body></html>';
 const modified=new Date().toISOString().replace(/\.\d{3}Z$/,"Z");
 const opf='<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" version="3.0" unique-identifier="bookid" xml:lang="pt"><metadata><dc:identifier id="bookid">'+uid+'</dc:identifier><dc:title>'+xmlEscape(m.title)+'</dc:title><dc:language>pt</dc:language><dc:creator>'+xmlEscape(m.author)+'</dc:creator><meta property="dcterms:modified">'+modified+'</meta>'+(m.publisher?'<dc:publisher>'+xmlEscape(m.publisher)+'</dc:publisher>':'')+(m.year?'<dc:date>'+xmlEscape(m.year)+'</dc:date>':'')+'</metadata><manifest><item id="content" href="content.xhtml" media-type="application/xhtml+xml"/><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="css" href="styles.css" media-type="text/css"/>'+imageItems.join("")+'</manifest><spine><itemref idref="content"/></spine></package>';
 const chosenFont=$("#fontFamily").value||"auto",epubFonts={georgia:"Georgia,serif",garamond:"Garamond,Georgia,serif",palatino:"Palatino,serif",times:"Times New Roman,serif",arial:"Arial,sans-serif",verdana:"Verdana,sans-serif"},font=epubFonts[chosenFont]||"serif";const cssText="body{margin:5%;color:"+ink+"}.page-editor{font-family:"+epubFontChoice+";font-size:"+($("#bodyFontSize").value||"17")+"px;line-height:"+($("#lineSpacing").value||"1.8")+";text-align:"+($("#textAlignment").value||"justify")+";color:"+ink+"}.page-editor p{orphans:2;widows:2}.page-editor h1,.page-editor h2,.page-editor h3{font-family:"+epubFontChoice+";break-after:avoid;page-break-after:avoid}.page-editor h1{font-size:1.9em;color:"+heading+";margin-top:1.5em}.page-editor h2{font-size:1.35em;color:"+accent+";margin-top:1.4em}.page-editor h3{color:"+accent+"}.page-editor.design-classic h1{text-align:center}.page-editor.design-modern h1{border-left:5px solid "+accent+";padding-left:.55em}.page-editor.design-workbook h1{border-bottom:3px solid #c69b52;padding-bottom:.35em}.page-editor blockquote{margin:1em 5%;padding:.8em 1em;border-left:4px solid "+accent+";background:"+soft+";font-style:italic}.page-editor .workbook-box{border:1px solid #cbd9ce;background:"+soft+";border-radius:10px;padding:16px;margin:1.2em 0}.page-editor .preliminary-page,.page-editor .title-page,.page-editor .toc-page{break-after:page;page-break-after:always;min-height:220mm;display:flex;flex-direction:column;justify-content:center}.page-editor .chapter-title{break-before:page;page-break-before:always}.page-editor .page-break{break-before:page;page-break-before:always;height:0}.page-editor img{max-width:100%;height:auto}.page-editor table{width:100%;border-collapse:collapse}.page-editor td,.page-editor th{border:1px solid #cbd5cc;padding:8px}";
const epubResponsiveCss=".epub-table-wrap{display:block;max-width:100%;overflow-x:auto;margin:1.2em 0;-webkit-overflow-scrolling:touch}.epub-table{width:100%;max-width:100%;border-collapse:collapse;table-layout:auto;font-size:.86em;line-height:1.4;overflow-wrap:anywhere}.epub-table th,.epub-table td{border:1px solid #cbd5cc;padding:.45em .5em;vertical-align:top;text-align:left}.epub-table th{background:"+soft+";font-weight:bold}.page-editor img{display:block;max-width:100%;height:auto;object-fit:contain;margin:1em auto}.page-editor figure{max-width:100%;margin:1.4em auto;text-align:center;break-inside:avoid}.page-editor figcaption{font-size:.85em;color:#68716b;margin-top:.5em;text-align:center}.page-editor .page-break{break-before:page;page-break-before:always;height:0}.page-editor .workbook-box{break-inside:avoid;page-break-inside:avoid}";
 cssText+=epubResponsiveCss;
 const files=[{name:"mimetype",data:"application/epub+zip"},{name:"META-INF/container.xml",data:'<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'},{name:"OEBPS/content.opf",data:opf},{name:"OEBPS/content.xhtml",data:xhtml},{name:"OEBPS/nav.xhtml",data:nav},{name:"OEBPS/styles.css",data:cssText},...imageFiles];
 download(zipStore(files),safeName(m.title)+".epub");
 $("#importMessage").textContent="EPUB 3 criado com índice, tabelas adaptáveis e imagens incorporadas quando inseridas no manuscrito. "+epubTableCount+" tabela(s). "+(externalImageCount?externalImageCount+" imagem(ns) usam endereços externos e podem não aparecer offline; substitui-as por imagens carregadas no manuscrito. ":"")+"Revê no Kindle Previewer antes de publicar.";
}
let activeDocxImageIds=new WeakMap();
function wordRun(node,formatting=[]){
 if(node.nodeType===Node.TEXT_NODE){const value=node.nodeValue||"";if(!value)return "";const props=formatting.join("");return '<w:r>'+(props?'<w:rPr>'+props+'</w:rPr>':'')+'<w:t xml:space="preserve">'+xmlEscape(value)+'</w:t></w:r>'}
 if(node.nodeType!==Node.ELEMENT_NODE)return "";
 if(node.tagName==="BR")return "<w:r><w:br/></w:r>";
 if(node.tagName==="IMG"){const drawing=activeDocxImageIds.get(node)||"";return drawing?("<w:r>"+drawing+"</w:r>"):""}
 const next=formatting.slice();
 if(["STRONG","B"].includes(node.tagName))next.push("<w:b/>");
 if(["EM","I"].includes(node.tagName))next.push("<w:i/>");
 if(node.tagName==="U")next.push('<w:u w:val="single"/>');
 if(node.tagName==="SUP")next.push('<w:vertAlign w:val="superscript"/>');
 if(node.tagName==="SUB")next.push('<w:vertAlign w:val="subscript"/>');
 return [...node.childNodes].map(child=>wordRun(child,next)).join("");
}
function exportDocx(){
 const m=bookMeta(),root=cleanBookClone(),marginMap={narrow:850,normal:1134,wide:1417},margin=marginMap[$("#pageMargins").value]||1134;
 const docxImages=[];activeDocxImageIds=new WeakMap();
 root.querySelectorAll("img").forEach(img=>{
  const match=(img.getAttribute("src")||"").match(/^data:image\/(png|jpeg|jpg);base64,([\s\S]+)$/i);if(!match)return;
  const ext=match[1].toLowerCase()==="jpg"?"jpeg":match[1].toLowerCase(),raw=atob(match[2]),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  const id="rIdImage"+(docxImages.length+1),cxMax=($("#pageFormat").value==="a4"?6.3:4.3)*914400,iw=Number(img.getAttribute("width"))||1200,ih=Number(img.getAttribute("height"))||800;
  let cx=cxMax,cy=Math.round(cx*ih/iw);if(cy>7.2*914400){cy=7.2*914400;cx=Math.round(cy*iw/ih)}
  const alt=xmlEscape(img.getAttribute("alt")||"Imagem do livro"),n=docxImages.length+1;
  const drawing='<w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="'+n+'" name="Imagem '+n+'" descr="'+alt+'"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="'+n+'" name="Imagem '+n+'" descr="'+alt+'"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="'+id+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing>';
  activeDocxImageIds.set(img,drawing);docxImages.push({id,name:"media/image-"+n+"."+ext,bytes,ext});
 });
 const size=$("#pageFormat").value==="a4"?{w:11906,h:16838}:{w:8391,h:11906};
 const para=(el)=>{
  const tag=el.tagName.toLowerCase(),style=el.classList.contains("workbook-box-content")?"WorkbookBox":tag==="h1"?"Heading1":tag==="h2"?"Heading2":tag==="h3"?"Heading3":tag==="blockquote"?"Quote":"Normal";
  let content=[...el.childNodes].map(node=>wordRun(node)).join("");
  if(tag==="li")content='<w:r><w:t>• </w:t></w:r>'+content;
  if(!content&&tag!=="img")return "";
  const before=el.classList.contains("page-break")||el.classList.contains("chapter-title")&&tag==="h1"?"<w:pageBreakBefore/>":"";
  const align=tag==="blockquote"?"<w:jc w:val=\"left\"/>":'<w:jc w:val="'+($("#textAlignment").value==="left"?"left":$("#textAlignment").value==="center"?"center":"both")+'"/>';
  return '<w:p><w:pPr><w:pStyle w:val="'+style+'"/>'+before+align+'</w:pPr>'+content+'</w:p>';
 };
 const tableXml=el=>{
  const rows=[...el.querySelectorAll("tr")].map(tr=>'<w:tr>'+[...tr.children].map(cell=>'<w:tc><w:tcPr><w:tcW w:w="2400" w:type="dxa"/></w:tcPr><w:p>'+[...cell.childNodes].map(n=>wordRun(n)).join("")+'</w:p></w:tc>').join("")+'</w:tr>').join("");
  return '<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders><w:top w:val="single" w:sz="4"/><w:left w:val="single" w:sz="4"/><w:bottom w:val="single" w:sz="4"/><w:right w:val="single" w:sz="4"/><w:insideH w:val="single" w:sz="4"/><w:insideV w:val="single" w:sz="4"/></w:tblBorders></w:tblPr>'+rows+'</w:tbl>';
 };
 const blocksFrom=(el,inBox=false)=>{
  if(el.classList.contains("page-break"))return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
  if(el.tagName==="TABLE")return tableXml(el);
  if(["P","H1","H2","H3","H4","BLOCKQUOTE","LI"].includes(el.tagName)){if(inBox&&!el.classList.contains("workbook-box-content"))el.classList.add("workbook-box-content");return para(el)}
  if(["UL","OL"].includes(el.tagName))return [...el.children].map(blocksFrom).join("");
  if(["DIV","SECTION","ARTICLE","FIGURE"].includes(el.tagName)){const box=inBox||el.classList.contains("workbook-box");const inner=[...el.childNodes].map(n=>n.nodeType===Node.ELEMENT_NODE?blocksFrom(n,box):wordRun(n)).join("");const content=el.tagName==="FIGURE"&&inner?"<w:p>"+inner+"</w:p>":inner;return content+((el.classList.contains("preliminary-page")||el.classList.contains("title-page")||el.classList.contains("toc-page"))?'<w:p><w:r><w:br w:type="page"/></w:r></w:p>':"")}
  if(el.tagName==="HR")return '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1"/></w:pBdr></w:pPr></w:p>';
  return [...el.childNodes].map(n=>n.nodeType===Node.ELEMENT_NODE?blocksFrom(n):wordRun(n)).join("");
 };
 const blocks=[...root.children].map(blocksFrom).join("");
 const doc='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body><w:p><w:pPr><w:pStyle w:val="Title"/><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="40"/></w:rPr><w:t>'+xmlEscape(m.title)+'</w:t></w:r></w:p><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:t>'+xmlEscape(m.author)+'</w:t></w:r></w:p><w:p><w:r><w:br w:type="page"/></w:r></w:p>'+blocks+'<w:sectPr><w:pgSz w:w="'+size.w+'" w:h="'+size.h+'"/><w:pgMar w:top="'+margin+'" w:right="'+margin+'" w:bottom="'+margin+'" w:left="'+margin+'"/></w:sectPr></w:body></w:document>';
 const d=$("#designStyle").value||"classic",fontChoice=$("#fontFamily").value||"auto",fontNames={georgia:"Georgia",garamond:"Garamond",palatino:"Palatino Linotype",times:"Times New Roman",arial:"Arial",verdana:"Verdana"},wordFont=xmlEscape(fontNames[fontChoice]||(d==="classic"?"Georgia":"Arial")),fontSize=Math.round(Number($("#bodyFontSize").value||17)*1.5),lineSize=Math.round(Number($("#lineSpacing").value||1.8)*240),palette=d==="modern"?{ink:"26313A",heading:"174C49",accent:"24736B",soft:"F1F7F6"}:d==="workbook"?{ink:"303B35",heading:"205744",accent:"34765E",soft:"F4F9F4"}:{ink:"302C27",heading:"493B2D",accent:"695338",soft:"F7F2E9"};
 const styles='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:rFonts w:ascii="'+wordFont+'" w:hAnsi="'+wordFont+'"/><w:sz w:val="'+fontSize+'"/><w:color w:val="'+palette.ink+'"/></w:rPr><w:pPr><w:spacing w:after="160" w:line="'+lineSize+'" w:lineRule="auto"/><w:jc w:val="'+($("#textAlignment").value==="left"?"left":$("#textAlignment").value==="center"?"center":"both")+'"/></w:pPr></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:pageBreakBefore/></w:pPr><w:rPr><w:rFonts w:ascii="'+wordFont+'" w:hAnsi="'+wordFont+'"/><w:b/><w:sz w:val="30"/><w:color w:val="'+palette.heading+'"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/></w:pPr><w:rPr><w:rFonts w:ascii="'+wordFont+'" w:hAnsi="'+wordFont+'"/><w:b/><w:sz w:val="25"/><w:color w:val="'+palette.accent+'"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:rPr><w:rFonts w:ascii="'+wordFont+'" w:hAnsi="'+wordFont+'"/><w:b/><w:sz w:val="22"/><w:color w:val="'+palette.accent+'"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="360" w:right="360"/><w:shd w:fill="'+palette.soft+'"/></w:pPr><w:rPr><w:i/><w:color w:val="'+palette.accent+'"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="WorkbookBox"><w:name w:val="Caixa prática"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="180" w:right="180"/><w:shd w:fill="'+palette.soft+'"/><w:pBdr><w:top w:val="single" w:sz="5" w:color="CBD9CE"/><w:bottom w:val="single" w:sz="5" w:color="CBD9CE"/><w:left w:val="single" w:sz="5" w:color="CBD9CE"/><w:right w:val="single" w:sz="5" w:color="CBD9CE"/></w:pBdr></w:pPr></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:rPr><w:rFonts w:ascii="'+wordFont+'" w:hAnsi="'+wordFont+'"/><w:b/><w:sz w:val="36"/><w:color w:val="'+palette.heading+'"/></w:rPr></w:style></w:styles>';
 const imageTypes=[...new Set(docxImages.map(x=>x.ext))].map(ext=>'<Default Extension="'+ext+'" ContentType="image/'+(ext==="jpeg"?"jpeg":"png")+'"/>').join("");
 const imageRels=docxImages.map(x=>'<Relationship Id="'+x.id+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="'+x.name+'"/>').join("");
 const files=[{name:"[Content_Types].xml",data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+imageTypes+'<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'},{name:"_rels/.rels",data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'},{name:"word/document.xml",data:doc},{name:"word/styles.xml",data:styles},{name:"word/_rels/document.xml.rels",data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'+imageRels+'</Relationships>'},...docxImages.map(x=>({name:"word/"+x.name,data:x.bytes}))]; download(zipStore(files),safeName(m.title)+".docx");
 const hasImages=root.querySelector("img");
 $("#importMessage").textContent="Documento Word criado com títulos, estilos, formatação de texto, tabelas e "+docxImages.length+" imagem(ns). Abre-o no Word ou LibreOffice e revê a paginação antes de publicar.";
}
$("#downloadEpubBtn").addEventListener("click",()=>{
 const btn=$("#downloadEpubBtn"),message=$("#importMessage");btn.disabled=true;btn.textContent="A preparar EPUB…";message.textContent="A preparar o ficheiro EPUB. Aguarda um momento…";
 try{
  exportEpub();
  message.textContent="EPUB preparado. Se o descarregamento não começar, verifica se o navegador permite transferências deste site.";
 }catch(err){
  console.error("Erro ao exportar EPUB:",err);
  const reason=err&&err.message?err.message:String(err||"erro inesperado");
  message.textContent="Falha ao exportar EPUB: "+reason;
  alert("Não foi possível descarregar o EPUB.\n\n"+reason+"\n\nO teu manuscrito continua guardado.");
 }finally{btn.disabled=false;btn.textContent="Descarregar EPUB para Kindle"}
});$("#downloadDocxBtn").addEventListener("click",()=>{const btn=$("#downloadDocxBtn"),message=$("#importMessage");btn.disabled=true;btn.textContent="A criar Word…";try{exportDocx()}catch(err){console.error("Erro ao exportar DOCX:",err);message.textContent="Não foi possível criar o Word: "+(err?.message||"erro inesperado");alert("Não foi possível criar o ficheiro Word. "+(err?.message||"Verifica o espaço disponível e tenta novamente."))}finally{btn.disabled=false;btn.textContent="Descarregar Word (DOCX)"}});
function safeName(s){return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9-_]+/gi,"-").replace(/^-|-$/g,"").toLowerCase()||"manuscrito"}
function download(blob,name){
 if(!(blob instanceof Blob)||blob.size===0)throw new Error("O ficheiro foi criado vazio. Verifica se o manuscrito tem conteúdo e tenta novamente.");
 const ext=String(name).split(".").pop().toLowerCase(),mime=ext==="docx"?"application/vnd.openxmlformats-officedocument.wordprocessingml.document":ext==="epub"?"application/epub+zip":ext==="pdf"?"application/pdf":blob.type||"application/octet-stream";
 const file=new Blob([blob],{type:mime});
 if(navigator.msSaveOrOpenBlob){navigator.msSaveOrOpenBlob(file,name);return}
 const url=URL.createObjectURL(file),a=document.createElement("a");
 a.href=url;a.download=name;a.rel="noopener";a.style.position="fixed";a.style.left="-10000px";a.style.top="0";
 document.body.appendChild(a);
 try{a.click()}catch(error){window.open(url,"_blank");throw new Error("O navegador bloqueou o descarregamento. Permite transferências para este site e tenta novamente.")}
 finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
}
async function readZipFile(file){
 const bytes=new Uint8Array(await file.arrayBuffer()),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 let eocd=-1;for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65558);p--){if(view.getUint32(p,true)===0x06054b50){eocd=p;break}}
 if(eocd<0)throw new Error("O ficheiro não parece ser um ZIP válido.");
 const count=view.getUint16(eocd+10,true),centralOffset=view.getUint32(eocd+16,true),files=new Map();let pos=centralOffset;
 for(let i=0;i<count;i++){
  if(view.getUint32(pos,true)!==0x02014b50)throw new Error("Estrutura interna do ficheiro inválida.");
  const method=view.getUint16(pos+10,true),compressed=view.getUint32(pos+20,true),nameLen=view.getUint16(pos+28,true),extraLen=view.getUint16(pos+30,true),commentLen=view.getUint16(pos+32,true),localOffset=view.getUint32(pos+42,true);
  const name=new TextDecoder().decode(bytes.slice(pos+46,pos+46+nameLen));files.set(name,{method,compressed,localOffset});pos+=46+nameLen+extraLen+commentLen;
 }
 async function get(path){
  const entry=files.get(path);if(!entry)return null;
  const p=entry.localOffset;if(view.getUint32(p,true)!==0x04034b50)throw new Error("Entrada ZIP inválida.");
  const nameLen=view.getUint16(p+26,true),extraLen=view.getUint16(p+28,true),start=p+30+nameLen+extraLen,raw=bytes.slice(start,start+entry.compressed);
  if(entry.method===0)return raw;
  if(entry.method!==8)throw new Error("O ficheiro usa um método de compressão não suportado.");
  if(window.fflate&&typeof window.fflate.inflateSync==="function"){
   try{return window.fflate.inflateSync(raw)}catch(error){throw new Error("Não foi possível descomprimir este ficheiro ZIP. Confirma se o documento não está danificado.")}
  }
  if(typeof DecompressionStream!=="undefined"){
   try{const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"));return new Uint8Array(await new Response(stream).arrayBuffer())}
   catch(error){throw new Error("O navegador não suporta a descompressão deste DOCX/EPUB. Verifica a ligação à internet e tenta novamente.")}
  }
  throw new Error("Não foi possível carregar o módulo de descompressão. Verifica a ligação à internet e tenta novamente.");
 }
 return {files,get,text:async path=>{const b=await get(path);return b?new TextDecoder("utf-8").decode(b):null}};
}
function xmlDoc(source){const doc=new DOMParser().parseFromString(source,"application/xml");if(doc.querySelector("parsererror"))throw new Error("Não foi possível ler a estrutura XML do documento.");return doc}
function safeImportedHtml(source){
 const doc=new DOMParser().parseFromString(source,"text/html"),allowed=new Set(["P","H1","H2","H3","H4","STRONG","B","EM","I","U","S","SUP","SUB","UL","OL","LI","BLOCKQUOTE","TABLE","THEAD","TBODY","TFOOT","TR","TD","TH","IMG","HR","BR","DIV","SECTION","FIGURE","FIGCAPTION"]);
 function clean(node){
  if(node.nodeType===Node.TEXT_NODE)return document.createTextNode(node.nodeValue||"");
  if(node.nodeType!==Node.ELEMENT_NODE)return document.createDocumentFragment();
  if(["SCRIPT","STYLE","IFRAME","OBJECT","EMBED","FORM","INPUT","VIDEO","AUDIO"].includes(node.tagName))return document.createDocumentFragment();
  const tag=allowed.has(node.tagName)?node.tagName.toLowerCase():"span",el=document.createElement(tag);
  if(tag==="img"){const src=node.getAttribute("src")||"";if(src.startsWith("data:image/"))el.src=src;el.alt=node.getAttribute("alt")||"";for(const attr of ["width","height"])if(/^\d{1,5}$/.test(node.getAttribute(attr)||""))el.setAttribute(attr,node.getAttribute(attr));return el}
  if(["td","th"].includes(tag)){for(const attr of ["colspan","rowspan"])if(node.hasAttribute(attr))el.setAttribute(attr,node.getAttribute(attr))}
  if(tag==="span"){for(const child of node.childNodes)el.append(clean(child));return el}
  for(const child of node.childNodes)el.append(clean(child));
  return el;
 }
 const fragment=document.createDocumentFragment();const body=doc.body||doc.documentElement;
 for(const child of body.childNodes)fragment.append(clean(child));
 return fragment;
}
async function importDocx(file){
 const zip=await readZipFile(file);
 const xml=await zip.text("word/document.xml");
 if(!xml)throw new Error("O Word não contém word/document.xml. Confirma se o ficheiro é .docx e não .doc.");
 const doc=xmlDoc(xml);
 const byLocal=(root,name)=>[...root.getElementsByTagNameNS("*",name)];
 const body=byLocal(doc,"body")[0]||doc.documentElement;
 if(!body||body.localName!=="body")throw new Error("Não foi possível localizar o corpo do documento Word.");
 const styles={},stylesText=await zip.text("word/styles.xml");
 if(stylesText){
  const sd=xmlDoc(stylesText);
  byLocal(sd,"style").forEach(st=>{
   const id=st.getAttribute("styleId")||st.getAttribute("w:styleId");
   const name=byLocal(st,"name")[0]?.getAttribute("val")||byLocal(st,"name")[0]?.getAttribute("w:val");
   if(id)styles[id]=(name||id).toLowerCase();
  });
 }
 const children=(node)=>[...node.childNodes].filter(n=>n.nodeType===Node.ELEMENT_NODE);
 const child=(node,name)=>children(node).find(n=>n.localName===name);
 const val=(node,name)=>child(node,name)?.getAttribute("val")||child(node,name)?.getAttribute("w:val")||"";
 function inline(node){
  if(node.nodeType===Node.TEXT_NODE)return escapeHtml(node.nodeValue||"");
  if(node.nodeType!==Node.ELEMENT_NODE)return "";
  const n=node.localName;
  if(n==="pPr"||n==="rPr"||n==="sectPr"||n==="bookmarkStart"||n==="bookmarkEnd"||n==="proofErr"||n==="commentRangeStart"||n==="commentRangeEnd")return "";
  if(n==="t"||n==="delText")return escapeHtml(node.textContent||"");
  if(n==="tab")return "&#9;";
  if(n==="br"||n==="cr")return "<br>";
  if(n==="noBreakHyphen")return "&#8209;";
  if(n==="softHyphen")return "&#173;";
  if(n==="drawing"||n==="pict"||n==="object")return "";
  let content=children(node).map(inline).join("");
  if(n==="r"){
   const rp=child(node,"rPr");
   if(rp){
    if(child(rp,"b")||child(rp,"bCs"))content="<strong>"+content+"</strong>";
    if(child(rp,"i")||child(rp,"iCs"))content="<em>"+content+"</em>";
    if(child(rp,"u"))content="<u>"+content+"</u>";
    if(child(rp,"strike")||child(rp,"dstrike"))content="<s>"+content+"</s>";
    const va=val(rp,"vertAlign");
    if(va==="superscript")content="<sup>"+content+"</sup>";
    if(va==="subscript")content="<sub>"+content+"</sub>";
   }
  }
  if(n==="hyperlink"||n==="ins"||n==="moveTo"||n==="smartTag"||n==="sdtContent"||n==="customXml")return content;
  return content;
 }
 function paragraph(p){
  const pp=child(p,"pPr"),styleId=val(pp||p,"pStyle"),style=(styles[styleId]||styleId||"").toLowerCase();
  const outline=val(pp||p,"outlineLvl");
  let tag=/heading\s*1|título\s*1/.test(style)?"h1":/heading\s*2|título\s*2/.test(style)?"h2":/heading\s*3|título\s*3/.test(style)?"h3":/^(title|subtitle)$/.test(style)?"h1":outline==="0"?"h1":outline==="1"?"h2":outline==="2"?"h3":"p";
  const content=children(p).filter(n=>n.localName!=="pPr").map(inline).join("");
  if(!content.replace(/&nbsp;|&#9;|<br\s*\/?>/g,"").trim())return "";
  return "<"+tag+">"+content+"</"+tag+">";
 }
 function table(tbl){
  const rows=[];
  const collectRows=(node)=>{
   for(const el of children(node)){
    if(el.localName==="tr"){
     const cells=children(el).filter(c=>c.localName==="tc").map(tc=>{
      const inner=blocks(tc);
      const content=inner||children(tc).filter(x=>x.localName==="p").map(paragraph).join("")||"<p></p>";
      return "<td>"+content+"</td>";
     }).join("");
     rows.push("<tr>"+cells+"</tr>");
    }else if(el.localName==="sdt"||el.localName==="sdtContent"||el.localName==="customXml")collectRows(el);
   }
  };
  collectRows(tbl);
  return rows.length?"<table><tbody>"+rows.join("")+"</tbody></table>":"";
 }
 function blocks(container){
  let out="";
  for(const el of children(container)){
   if(el.localName==="p")out+=paragraph(el);
   else if(el.localName==="tbl")out+=table(el);
   else if(["sdt","sdtContent","customXml","ins","moveTo","smartTag"].includes(el.localName))out+=blocks(el);
  }
  return out;
 }
 const html=blocks(body);
 if(!html.trim())throw new Error("O Word foi aberto, mas não encontrei parágrafos ou tabelas reconhecíveis. O documento pode estar protegido, vazio ou usar uma estrutura especial.");
 const holder=document.createElement("div");
 holder.innerHTML=html;
 const clean=safeImportedHtml(holder.innerHTML);
 const count=holder.querySelectorAll("p,h1,h2,h3,td").length;
 if(!count)throw new Error("O documento foi lido, mas não foi possível converter o texto para o editor.");
 $("#editor").replaceChildren(clean);
 return {images:false,blocks:count};
}
async function importEpub(file){
 const zip=await readZipFile(file),container=await zip.text("META-INF/container.xml");if(!container)throw new Error("Este EPUB não contém o ficheiro de navegação interno.");
 const cdoc=xmlDoc(container),rootfile=cdoc.getElementsByTagNameNS("*","rootfile")[0],opfPath=rootfile?.getAttribute("full-path");if(!opfPath)throw new Error("Não foi possível localizar o pacote EPUB.");
 const opfText=await zip.text(opfPath);if(!opfText)throw new Error("O pacote EPUB está incompleto.");
 const opf=xmlDoc(opfText),base=opfPath.includes("/")?opfPath.slice(0,opfPath.lastIndexOf("/")+1):"",manifest=new Map();
 opf.getElementsByTagNameNS("*","item").forEach(item=>manifest.set(item.getAttribute("id"),{href:item.getAttribute("href"),type:item.getAttribute("media-type"),props:item.getAttribute("properties")||""}));
 const title=opf.getElementsByTagNameNS("http://purl.org/dc/elements/1.1/","title")[0]?.textContent?.trim();
 const spine=opf.getElementsByTagNameNS("*","itemref"),parts=[];
 const resolve=(path,rel)=>{const stack=path.split("/");for(const bit of rel.split("/")){if(bit===".." )stack.pop();else if(bit!=="."&&bit)stack.push(bit)}return stack.join("/")};
 for(const ref of spine){const item=manifest.get(ref.getAttribute("idref"));if(!item||!item.type?.includes("html"))continue;const path=resolve(base,item.href.split("#")[0]),source=await zip.text(path);if(!source)continue;
  const x=xmlDoc(source),body=x.getElementsByTagNameNS("http://www.w3.org/1999/xhtml","body")[0]||x.documentElement;
  const htmlSource=new XMLSerializer().serializeToString(body);
  const temp=new DOMParser().parseFromString(htmlSource,"text/html");
  for(const img of temp.querySelectorAll("img")){const src=img.getAttribute("src");if(!src||/^(https?:|data:)/i.test(src))continue;const imagePath=resolve(path.includes("/")?path.slice(0,path.lastIndexOf("/")+1):"",src.split("#")[0]),data=await zip.get(imagePath);if(data){const ext=imagePath.split(".").pop().toLowerCase(),mime=ext==="jpg"||ext==="jpeg"?"image/jpeg":ext==="png"?"image/png":ext==="gif"?"image/gif":ext==="webp"?"image/webp":"application/octet-stream";let binary="";for(let i=0;i<data.length;i+=0x8000)binary+=String.fromCharCode(...data.subarray(i,i+0x8000));img.src="data:"+mime+";base64,"+btoa(binary)}}
  parts.push(safeImportedHtml(temp.body.innerHTML));
 }
 if(!parts.length)throw new Error("Não encontrei capítulos ou texto importável neste EPUB.");
 const merged=document.createElement("div");parts.forEach((part,i)=>{if(i)merged.append(document.createElement("hr"));merged.append(part)});
 $("#editor").replaceChildren(merged);
 if(title&&!$("#bookTitle").value.trim())$("#bookTitle").value=title;
 return {images:!!$("#editor img").length};
}
window.importBookFile=async function(input){
 const file=input.files&&input.files[0],message=$("#importMessage");
 if(!file){message.textContent="Nenhum ficheiro foi recebido. Tenta selecionar novamente.";return}
 const ext=(file.name.split(".").pop()||"").toLowerCase();
 message.textContent="Ficheiro selecionado: "+file.name+". A preparar importação…";
 if(!["txt","docx","epub"].includes(ext)){message.textContent="Formato não suportado. Escolhe Word (.docx), EPUB (.epub) ou TXT (.txt).";input.value="";return}
 if($("#editor").textContent.trim()&&!confirm("A importação vai substituir o conteúdo atualmente aberto. O projeto guardado continuará disponível. Queres continuar?")){input.value="";message.textContent="Importação cancelada. O conteúdo atual foi mantido.";return}
 const button=$(".file-button");if(button)button.classList.add("loading");
 message.textContent="A importar "+file.name+"…";
 try{
  if(ext==="txt"){const t=await file.text();$("#editor").innerHTML=t.split(/\n{2,}/).map(x=>"<p>"+escapeHtml(x).replace(/\n/g,"<br>")+"</p>").join("");}
  else if(ext==="docx")await importDocx(file);
  else await importEpub(file);
  resetHistory();refreshSectionJump();if(typeof refreshChapterManager==="function")refreshChapterManager();scheduleSave();queueHistory();
  message.textContent=ext.toUpperCase()+" importado com sucesso. "+($("#editor").querySelectorAll("p,h1,h2,h3,table").length)+" blocos de conteúdo encontrados. Revê títulos, imagens e paginação antes de exportar."+(ext==="docx"?" As imagens incorporadas no Word ainda não são importadas nesta versão.":"");
 }catch(err){console.error(err);message.textContent="Falha na importação: "+(err&&err.message?err.message:"formato inválido")+". O conteúdo anterior foi mantido quando possível."}
 finally{if(button)button.classList.remove("loading");input.value=""}
};$("#languageBtn").addEventListener("click",()=>{state.lang=state.lang==="pt"?"en":"pt";$("#languageBtn").textContent=state.lang.toUpperCase();$("#saveStatus").textContent=copy[state.lang].saved;renderProjects()});document.querySelectorAll("[data-module]").forEach(b=>b.addEventListener("click",()=>{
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
 if(!page){page=document.createElement("section");page.className="title-page";page.setAttribute("contenteditable","true");root.prepend(page)}
 page.innerHTML='<div class="title-page-inner"><p class="title-author">'+escapeHtml($("#authorName").value.trim())+'</p><h1>'+escapeHtml(title)+'</h1>'+(($("#bookSubtitle").value.trim())?'<p class="title-subtitle">'+escapeHtml($("#bookSubtitle").value.trim())+'</p>':'')+'<div class="title-page-bottom">'+($("#publisherName").value.trim()?'<p>'+escapeHtml($("#publisherName").value.trim())+'</p>':'')+($("#publicationYear").value.trim()?'<p>'+escapeHtml($("#publicationYear").value.trim())+'</p>':'')+'</div></div>';
 scheduleSave();queueHistory();$("#importMessage").textContent="Folha de rosto criada/atualizada no início do manuscrito.";
}
function generateTableOfContents(){
 const root=$("#editor");
 let toc=root.querySelector(".toc-page");
 if(!toc){toc=document.createElement("section");toc.className="toc-page";toc.setAttribute("contenteditable","true");const cover=root.querySelector(".title-page");if(cover)cover.after(toc);else root.prepend(toc)}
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

function getTypographySettings(){return {fontSize:$("#bodyFontSize").value||"17",lineSpacing:$("#lineSpacing").value||"1.8",alignment:$("#textAlignment").value||"justify",margins:$("#pageMargins").value||"normal"}}
function applyTypographySettings(settings){
 const s=settings||{};$("#bodyFontSize").value=s.fontSize||"17";$("#lineSpacing").value=s.lineSpacing||"1.8";$("#textAlignment").value=s.alignment||"justify";$("#pageMargins").value=s.margins||"normal";
 const editor=$("#editor"),marginMap={narrow:"15mm",normal:"20mm",wide:"25mm"};
 editor.style.setProperty("--body-size",$("#bodyFontSize").value+"px");editor.style.setProperty("--body-leading",$("#lineSpacing").value);editor.style.setProperty("--body-align",$("#textAlignment").value);editor.style.setProperty("--page-margin",marginMap[$("#pageMargins").value]||"20mm");
}
["#bodyFontSize","#lineSpacing","#textAlignment","#pageMargins"].forEach(id=>$(id).addEventListener("change",()=>{applyTypographySettings(getTypographySettings());scheduleSave()}));

function setPrintPageSize(){
 let style=$("#dynamicPrintPage");
 if(!style){style=document.createElement("style");style.id="dynamicPrintPage";document.head.appendChild(style)}
 const format=$("#pageFormat").value==="a4"?"A4":"A5";
 const title=($("#bookTitle").value||"").replace(/["\\\\]/g,"");
 const author=($("#authorName").value||"").replace(/["\\\\]/g,"");
 const marginMap={narrow:"15mm",normal:"20mm",wide:"25mm"};const margin=marginMap[$("#pageMargins").value]||"20mm";
 style.textContent="@page{size:"+format+";margin:"+margin+";}";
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
 let started=false;
 for(const block of blocks){
  const isBreak=block.classList.contains("page-break");
  // Ignora blocos vazios criados pelo editor: não devem gerar folhas em branco.
  const hasVisibleContent=!!(block.textContent.trim() || block.querySelector("img,table,hr,svg,video,iframe,audio,.workbook-box,.title-page-inner"));
  if(!isBreak && !hasVisibleContent && !block.matches(".title-page,.toc-page,.preliminary-page")) continue;
  const isStandalone=block.matches(".title-page,.toc-page,.preliminary-page");
  const forced=block.classList.contains("chapter-title")||isBreak||isStandalone;
  if(isBreak){if(started&&content.children.length)beginPage();continue}
  if(!started){beginPage(isStandalone);started=true}
  else if(forced&&content.children.length)beginPage(isStandalone);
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
 if(!pages.children.length)beginPage(true);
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
function focusEditorTarget(target,atStart=true){
 const editor=$("#editor");if(!target||!editor.contains(target))return;
 editor.focus({preventScroll:true});
 target.scrollIntoView({behavior:"smooth",block:"center"});
 const range=document.createRange();
 if(target.matches("h1,h2,h3,p,li,figcaption")){range.selectNodeContents(target);range.collapse(atStart)}
 else {const first=target.querySelector("h1,h2,h3,p,li")||target;range.selectNodeContents(first);range.collapse(atStart)}
 const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
 savedEditorRange=range.cloneRange();
}
$("#sectionJump").addEventListener("change",()=>{
 const id=$("#sectionJump").value,editor=$("#editor");let target;
 if(id==="__before_toc__")target=editor.querySelector(".toc-page")||firstEditableBookBlock(editor);
 else if(id==="__start__"||!id)target=firstEditableBookBlock(editor);
 else target=document.getElementById(id);
 if(target&&editor.contains(target))focusEditorTarget(target,id!=="__before_toc__");
});
$("#editor").addEventListener("click",event=>{
 const link=event.target.closest('a[href^="#"]');if(!link)return;
 const id=decodeURIComponent((link.getAttribute("href")||"").slice(1)),target=document.getElementById(id);
 if(!target||!$("#editor").contains(target))return;
 event.preventDefault();focusEditorTarget(target,false);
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
