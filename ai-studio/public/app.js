(() => {
"use strict";
const API_URL="https://editor-ia-api.portalsaldopositivo.workers.dev/api/";
const $=s=>document.querySelector(s), notice=$("#notice");
let currentPlan=null, currentBook=null, referenceImageData=null, imageDownloadUrl=null;
function msg(t,err=false){notice.textContent=t;notice.classList.toggle("error",err)}
function busy(btn,on,label){if(on){btn.dataset.old=btn.textContent;btn.textContent=label;btn.disabled=true}else{btn.textContent=btn.dataset.old||btn.textContent;btn.disabled=false}}
async function askAI(payload){const r=await fetch(API_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});const raw=await r.text();let d;try{d=JSON.parse(raw)}catch{throw new Error("Resposta não JSON (HTTP "+r.status+"). "+raw.slice(0,180))}if(!r.ok||!d.success)throw new Error(d.details||d.error||"Erro HTTP "+r.status);recordAIUsage(payload.action,d.usage||null);return d}
function dataUrlBlob(dataUrl){const parts=dataUrl.split(",");const bin=atob(parts[1]);const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return bytes}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
const USAGE_KEY="estudio-ia-neurons-v1", DAILY_NEURON_REFERENCE=10000;
const usageLabels={review:"Revisor IA",translate:"Tradutor IA",image:"Image Studio",create_outline:"Plano de e-book",create_chapter:"Escrita de capítulos"};
function readUsageLog(){try{const v=JSON.parse(localStorage.getItem(USAGE_KEY)||"[]");return Array.isArray(v)?v:[]}catch{return []}}
function recordAIUsage(action,usage){
  const neurons=Number(usage?.neurons);
  const hasNeurons=usage?.neurons!==null&&usage?.neurons!==undefined&&Number.isFinite(neurons)&&neurons>=0;
  const rows=readUsageLog();
  rows.push({at:new Date().toISOString(),action:String(action||"outra"),neurons:hasNeurons?neurons:null,model:usage?.model||"",inputTokens:Number(usage?.inputTokens)||null,outputTokens:Number(usage?.outputTokens)||null});
  try{localStorage.setItem(USAGE_KEY,JSON.stringify(rows.slice(-1000)))}catch(e){console.warn("Não foi possível guardar o histórico de consumo",e)}
  renderUsagePanel();
}
function renderUsagePanel(){
  const root=$("#usageSpent");if(!root)return;
  const today=new Date().toISOString().slice(0,10),all=readUsageLog(),rows=all.filter(x=>String(x.at||"").slice(0,10)===today);
  const confirmed=rows.filter(x=>Number.isFinite(x.neurons)),unknown=rows.length-confirmed.length;
  const spent=confirmed.reduce((n,x)=>n+x.neurons,0),remaining=Math.max(0,DAILY_NEURON_REFERENCE-spent),complete=unknown===0;
  root.textContent=Math.round(spent).toLocaleString("pt-PT");
  $("#usageCalls").textContent=rows.length.toLocaleString("pt-PT");
  $("#usageUnknown").textContent=unknown+" sem consumo reportado";
  $("#usageRemaining").textContent=complete?Math.round(remaining).toLocaleString("pt-PT"):"—";
  $("#usageRemainingNote").textContent=complete?"Saldo calculado pelas operações registadas":"Há operações sem dados de Neurons";
  const pct=Math.min(100,spent/DAILY_NEURON_REFERENCE*100);
  $("#usageBar").style.width=pct+"%";
  $("#usagePercent").textContent=rows.length?(complete?pct.toFixed(1).replace(".",",")+"%":"Parcial: "+pct.toFixed(1).replace(".",",")+"% confirmado"):"Sem dados suficientes";
  $("#usageStatus").textContent=!rows.length?"Ainda não há operações registadas hoje.":unknown?"A Cloudflare não reportou Neurons em "+unknown+" operação(ões); o consumo total pode ser superior.":"Valores confirmados apenas para as chamadas registadas neste navegador.";
  const groups={};for(const row of rows){const key=usageLabels[row.action]||row.action;groups[key]??={calls:0,neurons:0,unknown:0};groups[key].calls++;if(Number.isFinite(row.neurons))groups[key].neurons+=row.neurons;else groups[key].unknown++}
  const breakdown=$("#usageBreakdown");breakdown.replaceChildren();
  if(!Object.keys(groups).length){const p=document.createElement("p");p.className="hint";p.textContent="Ainda não existem operações registadas.";breakdown.append(p)}
  Object.entries(groups).forEach(([name,g])=>{const row=document.createElement("div");row.className="usage-row";const left=document.createElement("span");left.textContent=name+" · "+g.calls+" operação(ões)";const right=document.createElement("strong");right.textContent=g.unknown?Math.round(g.neurons).toLocaleString("pt-PT")+" + por apurar":Math.round(g.neurons).toLocaleString("pt-PT")+" Neurons";row.append(left,right);breakdown.append(row)});
  const history=$("#usageHistory");history.replaceChildren();
  rows.slice(-8).reverse().forEach(item=>{const row=document.createElement("div");row.className="usage-history-row";const left=document.createElement("span");left.textContent=(usageLabels[item.action]||item.action)+" · "+new Date(item.at).toLocaleTimeString("pt-PT",{hour:"2-digit",minute:"2-digit"});const right=document.createElement("strong");right.textContent=Number.isFinite(item.neurons)?Math.round(item.neurons).toLocaleString("pt-PT")+" N":"Neurons não reportados";row.append(left,right);history.append(row)});
  if(!rows.length){const p=document.createElement("p");p.className="hint";p.textContent="As operações aparecerão aqui.";history.append(p)}
}
document.querySelectorAll("[data-tab]").forEach(tab=>tab.addEventListener("click",()=>{document.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("active",x===tab));document.querySelectorAll("[data-panel]").forEach(x=>x.hidden=x.dataset.panel!==tab.dataset.tab);if(tab.dataset.tab==="usage")renderUsagePanel();msg("Ferramenta selecionada. O teu conteúdo só é enviado quando solicitares o processamento.")}));
function counter(id,out){const el=$(id),target=$(out);const update=()=>target.textContent=id==="#reviewInput"?el.value.length.toLocaleString("pt-PT")+" caracteres":el.value.length.toLocaleString("pt-PT")+" / 12.000 caracteres";el.addEventListener("input",update);update()}
counter("#reviewInput","#reviewCount");counter("#translateInput","#translateCount");
$("#refreshUsageBtn")?.addEventListener("click",renderUsagePanel);
$("#cloudflareUsageBtn")?.addEventListener("click",()=>window.open("https://dash.cloudflare.com/","_blank","noopener,noreferrer"));
renderUsagePanel();
$("#reviewBtn").addEventListener("click",async()=>{const b=$("#reviewBtn"),text=$("#reviewInput").value.trim();if(!text)return msg("Cola primeiro o texto que pretendes rever.",true);if(text.length>12000)return msg("O limite por pedido é de 12.000 caracteres.",true);busy(b,true,"A rever texto…");try{const d=await askAI({action:"review",text});$("#reviewOutput").value=d.result||"";$("#reviewResultWrap").hidden=!d.result;msg("Revisão concluída. Confere o resultado antes de o utilizares.")}catch(e){msg(e.message,true)}finally{busy(b,false)}});
$("#translateBtn").addEventListener("click",async()=>{const b=$("#translateBtn"),text=$("#translateInput").value.trim();if(!text)return msg("Cola primeiro o texto que pretendes traduzir.",true);if(text.length>12000)return msg("O limite por pedido é de 12.000 caracteres.",true);busy(b,true,"A traduzir…");try{const d=await askAI({action:"translate",text,language:$("#targetLanguage").value});$("#translateOutput").value=d.result||"";$("#translateResultWrap").hidden=!d.result;msg("Tradução concluída. Confere o resultado.")}catch(e){msg(e.message,true)}finally{busy(b,false)}});
async function resizeReferenceImage(file){
  if(!file||!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("Escolhe uma imagem JPG, PNG ou WEBP.");
  if(file.size>12*1024*1024)throw new Error("A imagem deve ter menos de 12 MB.");
  const bitmap=await createImageBitmap(file);
  const scale=Math.min(1,512/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));
  canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext("2d");
  ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();
  return canvas.toDataURL("image/jpeg",0.86);
}
$("#referenceFile").addEventListener("change",async e=>{
  const file=e.target.files?.[0];if(!file)return;
  try{referenceImageData=await resizeReferenceImage(file);$("#referencePreview").src=referenceImageData;$("#referenceFileName").textContent=file.name;$("#referencePreviewWrap").hidden=false;msg("Imagem de referência carregada e otimizada. A IA poderá usá-la para criar a nova imagem.");}
  catch(err){referenceImageData=null;e.target.value="";$("#referencePreviewWrap").hidden=true;msg(err.message,true)}
});
$("#removeReference").addEventListener("click",()=>{$("#referenceFile").value="";referenceImageData=null;$("#referencePreviewWrap").hidden=true;msg("Imagem de referência removida. Podes gerar uma imagem de raiz.")});
$("#imageBtn").addEventListener("click",async()=>{
  const b=$("#imageBtn"),text=$("#imagePrompt").value.trim();
  if(!text)return msg("Escreve uma descrição para a imagem.",true);
  busy(b,true,"A criar imagem…");$("#imageResultWrap").hidden=true;
  try{
    const d=await askAI({action:"image",text,referenceImage:referenceImageData||undefined});
    const src=d.dataUrl||"data:image/jpeg;base64,"+d.image;
    const img=$("#generatedImage");img.onload=()=>{
      const canvas=document.createElement("canvas");canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
      const ctx=canvas.getContext("2d");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0);
      canvas.toBlob(blob=>{if(!blob)return msg("Não foi possível preparar o JPG.",true);if(imageDownloadUrl)URL.revokeObjectURL(imageDownloadUrl);imageDownloadUrl=URL.createObjectURL(blob);const a=$("#downloadImage");a.href=imageDownloadUrl;a.download="imagem-estudio-ia.jpg";},"image/jpeg",0.92);
    };
    img.src=src;$("#imageResultWrap").hidden=false;
    msg(referenceImageData?"Imagem criada a partir da tua referência. Podes descarregar em JPG.":"Imagem criada. Podes descarregar em JPG.");
  }catch(e){msg(e.message,true)}finally{busy(b,false)}
});
document.querySelectorAll("[data-copy]").forEach(b=>b.addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("#"+b.dataset.copy).value);msg("Resultado copiado.")}catch{const el=$("#"+b.dataset.copy);el.select();msg("Texto selecionado. Usa a opção Copiar do dispositivo.")}}));
document.querySelectorAll("[data-use]").forEach(b=>b.addEventListener("click",()=>{$("#"+b.dataset.input).value=$("#"+b.dataset.use).value;msg("Resultado colocado no campo original.")}));
$("#bookType").addEventListener("change",()=>{$("#bookAudience").placeholder=$("#bookType").value==="children"?"Ex.: crianças dos 5 aos 8 anos":"Ex.: iniciantes, famílias, estudantes";$("#bookBrief").placeholder=$("#bookType").value==="children"?"Descreve a história, personagens e mensagem que queres transmitir...":"Indica o tema, tipo de cozinha, refeições ou receitas que pretendes incluir..."});
function parsePlanValue(value){
  if(typeof value==="string"){
    const cleaned=value.replace(/^﻿/,"").trim();
    try{return JSON.parse(cleaned)}catch{}
    const first=cleaned.indexOf("{"),last=cleaned.lastIndexOf("}");
    if(first>=0&&last>first){try{return JSON.parse(cleaned.slice(first,last+1))}catch{}}
    return null;
  }
  return value&&typeof value==="object"?value:null;
}
function normalizePlanResponse(data){
  let candidate=data?.plan??data?.result??data?.output??data?.data??data;
  candidate=parsePlanValue(candidate);
  if(candidate?.plan)candidate=parsePlanValue(candidate.plan);
  if(candidate?.response&&!Array.isArray(candidate.chapters))candidate=parsePlanValue(candidate.response);
  if(!candidate||!candidate.title||!Array.isArray(candidate.chapters))throw new Error("A IA respondeu, mas o plano não chegou no formato esperado. Tenta gerar o plano novamente.");
  return candidate;
}
function renderPlan(plan){$("#plannedTitle").value=plan.title||"";$("#plannedSubtitle").value=plan.subtitle||"";$("#plannedDescription").value=plan.description||"";const list=$("#chapterPlanList");list.replaceChildren();(plan.chapters||[]).forEach((ch,i)=>{const card=document.createElement("div");card.className="chapter-plan";const title=document.createElement("strong");title.textContent="Capítulo "+(i+1);const titleLabel=document.createElement("label");titleLabel.textContent="Título";const titleInput=document.createElement("input");titleInput.value=ch.title||"";titleInput.maxLength=160;titleInput.dataset.chapterTitle=""+i;const summaryLabel=document.createElement("label");summaryLabel.textContent="O que acontece neste capítulo";const summary=document.createElement("textarea");summary.rows=3;summary.value=ch.summary||"";summary.dataset.chapterSummary=""+i;const imgLabel=document.createElement("label");imgLabel.textContent="Ideia para ilustração";const image=document.createElement("textarea");image.rows=2;image.value=ch.illustration_prompt||"";image.dataset.chapterImage=""+i;card.append(title,titleLabel,titleInput,summaryLabel,summary,imgLabel,image);list.append(card)})}
$("#outlineBtn").addEventListener("click",async()=>{const brief=$("#bookBrief").value.trim();if(brief.length<12)return msg("Descreve o teu livro com pelo menos 12 caracteres.",true);const b=$("#outlineBtn");busy(b,true,"A preparar o plano…");msg("A IA está a estruturar o livro. Aguarda…");try{const d=await askAI({action:"create_outline",type:$("#bookType").value,title:$("#bookTitle").value.trim(),audience:$("#bookAudience").value.trim(),brief,chapterCount:Number($("#chapterCount").value),language:$("#bookLanguage").value});currentPlan=normalizePlanResponse(d);renderPlan(currentPlan);$("#ebookForm").hidden=true;$("#planArea").hidden=false;$("#step1").classList.remove("current");$("#step2").classList.add("current");msg("Plano criado. Podes editar o título, os capítulos e as propostas de ilustração antes de aprovar.")}catch(e){msg(e.message,true)}finally{busy(b,false)}});
$("#revisePlanBtn").addEventListener("click",()=>{$("#planArea").hidden=true;$("#ebookForm").hidden=false;$("#step2").classList.remove("current");$("#step1").classList.add("current")});
function readApprovedPlan(){currentPlan.title=$("#plannedTitle").value.trim();currentPlan.subtitle=$("#plannedSubtitle").value.trim();currentPlan.description=$("#plannedDescription").value.trim();currentPlan.chapters=currentPlan.chapters.map((ch,i)=>({...ch,title:$('[data-chapter-title="'+i+'"]').value.trim(),summary:$('[data-chapter-summary="'+i+'"]').value.trim(),illustration_prompt:$('[data-chapter-image="'+i+'"]').value.trim()}));if(!currentPlan.title||currentPlan.chapters.some(c=>!c.title||!c.summary))throw new Error("Preenche o título e o resumo de todos os capítulos.");return currentPlan}
async function makeImage(prompt){if(!prompt)return null;const d=await askAI({action:"image",text:prompt.slice(0,2048)});return d.dataUrl||"data:image/jpeg;base64,"+d.image}
function setProgress(percent,title,detail){$("#progressTitle").textContent=title;$("#progressText").textContent=detail;$("#progressBar").style.width=percent+"%"}
$("#approvePlanBtn").addEventListener("click",async()=>{const b=$("#approvePlanBtn");let plan;try{plan=readApprovedPlan()}catch(e){return msg(e.message,true)}busy(b,true,"A criar o livro…");$("#planArea").hidden=true;$("#bookProgress").hidden=false;$("#step2").classList.remove("current");$("#step3").classList.add("current");const includeImages=$("#includeImages").checked;currentBook={title:plan.title,subtitle:plan.subtitle,description:plan.description,type:$("#bookType").value,language:$("#bookLanguage").value,coverImage:null,chapters:[]};try{
if(includeImages&&plan.cover_prompt){setProgress(3,"A criar a capa…","A IA está a preparar a ilustração da capa.");try{currentBook.coverImage=await makeImage(plan.cover_prompt)}catch(e){console.warn(e)}}
for(let i=0;i<plan.chapters.length;i++){const ch=plan.chapters[i];setProgress(Math.round((i/plan.chapters.length)*85)+5,"A escrever capítulo "+(i+1)+" de "+plan.chapters.length,"A IA está a desenvolver: "+ch.title);const previousSummary=currentBook.chapters.slice(-2).map(x=>x.title+": "+x.content.slice(0,500)).join("\n");const d=await askAI({action:"create_chapter",type:currentBook.type,bookTitle:currentBook.title,brief:$("#bookBrief").value.trim(),audience:$("#bookAudience").value.trim(),chapterTitle:ch.title,chapterSummary:ch.summary,previousSummary});const item={title:ch.title,content:d.chapter.content,illustrationPrompt:ch.illustration_prompt||d.chapter.illustration_prompt||"",image:null};if(includeImages&&item.illustrationPrompt){setProgress(Math.round(((i+.5)/plan.chapters.length)*85)+5,"A ilustrar capítulo "+(i+1),"A criar a imagem de "+ch.title);try{item.image=await makeImage(item.illustrationPrompt)}catch(e){console.warn("Imagem omitida",e)}}currentBook.chapters.push(item)}
setProgress(100,"Livro criado!","O texto foi produzido. As imagens que falharam podem ser acrescentadas mais tarde.");renderBook();$("#bookProgress").hidden=true;$("#bookReady").hidden=false;msg("O teu livro foi criado. Escolhe DOCX, PDF ou EPUB para exportar.")}catch(e){$("#bookProgress").hidden=true;$("#planArea").hidden=false;$("#step2").classList.add("current");$("#step3").classList.remove("current");msg("A criação foi interrompida: "+e.message+". Podes tentar novamente.",true)}finally{busy(b,false)}});
function renderBook(){const root=$("#bookPreview");root.replaceChildren();const cover=document.createElement("div");cover.className="book-cover";if(currentBook.coverImage){const im=document.createElement("img");im.src=currentBook.coverImage;im.alt="Ilustração da capa";cover.append(im)}const h=document.createElement("h2");h.textContent=currentBook.title;const sub=document.createElement("p");sub.textContent=currentBook.subtitle||currentBook.description;cover.append(h,sub);root.append(cover);currentBook.chapters.forEach((ch,i)=>{const el=document.createElement("article");el.className="preview-chapter";const title=document.createElement("h3");title.textContent=(i+1)+". "+ch.title;el.append(title);if(ch.image){const im=document.createElement("img");im.src=ch.image;im.alt="Ilustração: "+ch.title;el.append(im)}const p=document.createElement("p");p.textContent=ch.content;el.append(p);root.append(el)})}
function paragraphs(text){return text.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean)}
async function exportDocx(){if(!window.docx)throw new Error("A biblioteca DOCX não carregou. Verifica a ligação à internet e tenta novamente.");const {Document,Packer,Paragraph,TextRun,HeadingLevel,ImageRun,AlignmentType}=window.docx;const children=[new Paragraph({text:currentBook.title,heading:HeadingLevel.TITLE,alignment:AlignmentType.CENTER}),new Paragraph({text:currentBook.subtitle||"",alignment:AlignmentType.CENTER}),new Paragraph({text:" "})];if(currentBook.coverImage){children.push(new Paragraph({children:[new ImageRun({data:dataUrlBlob(currentBook.coverImage),transformation:{width:420,height:280}})],alignment:AlignmentType.CENTER}))}for(const ch of currentBook.chapters){children.push(new Paragraph({text:ch.title,heading:HeadingLevel.HEADING_1,spacing:{before:360,after:180}}));if(ch.image)children.push(new Paragraph({children:[new ImageRun({data:dataUrlBlob(ch.image),transformation:{width:420,height:280}})],alignment:AlignmentType.CENTER}));paragraphs(ch.content).forEach(p=>children.push(new Paragraph({children:[new TextRun(p)],spacing:{after:160,line:360}})))}const doc=new Document({sections:[{properties:{page:{size:{width:8391,height:11906},margin:{top:900,right:850,bottom:900,left:850}}},children}]});download(await Packer.toBlob(doc),safeName(currentBook.title)+".docx")}
function safeName(s){return(s||"ebook").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"ebook"}
async function exportPdf(){if(!window.jspdf?.jsPDF)throw new Error("A biblioteca PDF não carregou. Verifica a ligação à internet e tenta novamente.");const {jsPDF}=window.jspdf;const pdf=new jsPDF({unit:"mm",format:"a5"});const w=148,h=210,margin=16;let y=24;pdf.setFont("helvetica","bold");pdf.setFontSize(22);const titleLines=pdf.splitTextToSize(currentBook.title,w-2*margin);pdf.text(titleLines,w/2,35,{align:"center"});y=35+titleLines.length*10;if(currentBook.subtitle){pdf.setFont("helvetica","normal");pdf.setFontSize(12);pdf.text(pdf.splitTextToSize(currentBook.subtitle,w-2*margin),w/2,y+5,{align:"center"});y+=18}if(currentBook.coverImage){pdf.addPage();addPdfImage(pdf,currentBook.coverImage,margin,20,w-2*margin,100);y=130}else y+=15;for(const ch of currentBook.chapters){pdf.addPage();y=22;pdf.setFont("helvetica","bold");pdf.setFontSize(17);const lines=pdf.splitTextToSize(ch.title,w-2*margin);pdf.text(lines,margin,y);y+=lines.length*8+5;if(ch.image){addPdfImage(pdf,ch.image,margin,y,w-2*margin,75);y+=82}pdf.setFont("helvetica","normal");pdf.setFontSize(10.5);for(const para of paragraphs(ch.content)){const ls=pdf.splitTextToSize(para,w-2*margin);for(const line of ls){if(y>h-17){pdf.addPage();y=20}pdf.text(line,margin,y);y+=5.2}y+=3}}pdf.save(safeName(currentBook.title)+".pdf")}
function addPdfImage(pdf,src,x,y,w,h){const fmt=src.includes("image/png")?"PNG":"JPEG";try{pdf.addImage(src,fmt,x,y,w,h,undefined,"FAST")}catch(e){console.warn(e)}}
async function exportEpub(){if(!window.JSZip)throw new Error("A biblioteca EPUB não carregou. Verifica a ligação à internet e tenta novamente.");const zip=new JSZip();zip.file("mimetype","application/epub+zip",{compression:"STORE"});zip.folder("META-INF").file("container.xml",'<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');const o=zip.folder("OEBPS"),imgs=o.folder("images");let manifest="",spine="",nav="";const chapters=[];if(currentBook.coverImage){imgs.file("cover.jpg",dataUrlBlob(currentBook.coverImage));manifest+='<item id="cover-image" href="images/cover.jpg" media-type="image/jpeg" properties="cover-image"/>'; }for(let i=0;i<currentBook.chapters.length;i++){const ch=currentBook.chapters[i],id="chapter"+(i+1),imageId="image"+(i+1);let imageHtml="";if(ch.image){imgs.file(id+".jpg",dataUrlBlob(ch.image));manifest+='<item id="'+imageId+'" href="images/'+id+'.jpg" media-type="image/jpeg"/>';imageHtml='<img src="images/'+id+'.jpg" alt="Ilustração de '+xml(ch.title)+'"/>'}const body=paragraphs(ch.content).map(p=>"<p>"+xml(p).replace(/\n/g,"<br/>")+"</p>").join("");const xhtml='<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" lang="pt"><head><title>'+xml(ch.title)+'</title><link rel="stylesheet" type="text/css" href="style.css"/></head><body><h1>'+xml(ch.title)+'</h1>'+imageHtml+body+'</body></html>';o.file(id+".xhtml",xhtml);manifest+='<item id="'+id+'" href="'+id+'.xhtml" media-type="application/xhtml+xml"/>';spine+='<itemref idref="'+id+'"/>';nav+='<li><a href="'+id+'.xhtml">'+xml(ch.title)+'</a></li>';chapters.push(id)}o.file("style.css","body{font-family:serif;line-height:1.55;margin:5%;}h1{text-align:center;}img{display:block;max-width:100%;height:auto;margin:1em auto;}p{text-align:justify;}");o.file("nav.xhtml",'<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>Índice</title></head><body><nav epub:type="toc"><h1>Índice</h1><ol>'+nav+'</ol></nav></body></html>');manifest+='<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="style" href="style.css" media-type="text/css"/>';o.file("content.opf",'<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="pt"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="bookid">urn:uuid:'+crypto.randomUUID()+'</dc:identifier><dc:title>'+xml(currentBook.title)+'</dc:title><dc:language>pt</dc:language><dc:creator>Estúdio IA</dc:creator></metadata><manifest>'+manifest+'</manifest><spine>'+spine+'</spine></package>');const blob=await zip.generateAsync({type:"blob",mimeType:"application/epub+zip",compression:"DEFLATE"});download(blob,safeName(currentBook.title)+".epub")}
function xml(s){return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]))}
async function exportWith(btn,fn,label){busy(btn,true,label);try{await fn();msg("Ficheiro preparado para descarregar.")}catch(e){msg(e.message,true)}finally{busy(btn,false)}}
$("#docxBtn").addEventListener("click",()=>exportWith($("#docxBtn"),exportDocx,"A preparar DOCX…"));$("#pdfBtn").addEventListener("click",()=>exportWith($("#pdfBtn"),exportPdf,"A preparar PDF…"));$("#epubBtn").addEventListener("click",()=>exportWith($("#epubBtn"),exportEpub,"A preparar EPUB…"));
$("#newBookBtn").addEventListener("click",()=>{currentPlan=null;currentBook=null;$("#bookReady").hidden=true;$("#ebookForm").hidden=false;$("#step1").classList.add("current");$("#step2").classList.remove("current");$("#step3").classList.remove("current");$("#bookBrief").value="";$("#bookTitle").value="";msg("Podes começar um novo e-book.")});

/* FICHEIROS COMPLETOS: DOCX/EPUB, processamento por blocos e exportação */
let reviewImportedBook=null, translateImportedBook=null;
async function readBookFile(file){
  if(!file)throw new Error("Seleciona primeiro um ficheiro.");
  if(file.size>30*1024*1024)throw new Error("O ficheiro deve ter menos de 30 MB.");
  if(!window.JSZip)throw new Error("A biblioteca EPUB não carregou. Atualiza a página.");
  const zip=await JSZip.loadAsync(file);
  if(zip.file("META-INF/container.xml")){
    const container=await zip.file("META-INF/container.xml").async("text");
    const cdoc=new DOMParser().parseFromString(container,"application/xml");
    const opfPath=cdoc.querySelector("rootfile")?.getAttribute("full-path");
    if(!opfPath||!zip.file(opfPath))throw new Error("Não foi possível localizar o conteúdo deste EPUB.");
    const opf=new DOMParser().parseFromString(await zip.file(opfPath).async("text"),"application/xml");
    const base=opfPath.split("/").slice(0,-1).join("/");
    const meta=opf.querySelector("metadata");
    const title=meta?.getElementsByTagNameNS("*","title")[0]?.textContent?.trim()||file.name.replace(/\.epub$/i,"");
    const manifest=new Map([...opf.querySelectorAll("manifest item")].map(x=>[x.id,{href:x.getAttribute("href"),type:x.getAttribute("media-type")}]));
    const chapters=[];
    for(const ref of opf.querySelectorAll("spine itemref")){
      const item=manifest.get(ref.getAttribute("idref"));
      if(!item?.href||!item.type?.includes("xhtml"))continue;
      const entry=zip.file((base?base+"/":"")+decodeURIComponent(item.href).split("#")[0]);if(!entry)continue;
      const doc=new DOMParser().parseFromString(await entry.async("text"),"text/html"),body=doc.body||doc.documentElement;
      const heading=body.querySelector("h1,h2,h3"),chapterTitle=heading?.textContent?.trim()||doc.title||"Secção "+(chapters.length+1);
      let content=[...body.querySelectorAll("p,li,blockquote")].map(n=>n.textContent.trim()).filter(Boolean).join("\n\n");
      if(!content)content=body.textContent.trim();
      let image=null;const img=body.querySelector("img");
      if(img?.getAttribute("src")){const p=(base?base+"/":"")+decodeURIComponent(img.getAttribute("src")).split("#")[0],fimg=zip.file(p);if(fimg){const ext=p.split(".").pop().toLowerCase(),mime=ext==="png"?"image/png":"image/jpeg";image="data:"+mime+";base64,"+await fimg.async("base64")}}
      if(content)chapters.push({title:chapterTitle,content,image,illustrationPrompt:""});
    }
    if(!chapters.length)throw new Error("Não encontrei texto neste EPUB.");
    return {title,subtitle:"",description:"Importado de EPUB",language:opf.documentElement.getAttribute("xml:lang")||"pt",coverImage:null,chapters};
  }
  if(!window.mammoth)throw new Error("A biblioteca Word não carregou. Atualiza a página.");
  if(!zip.file("word/document.xml"))throw new Error("Formato não reconhecido. Envia um DOCX ou EPUB válido.");
  const html=await mammoth.convertToHtml({arrayBuffer:await file.arrayBuffer()},{convertImage:mammoth.images.imgElement(img=>img.read("base64").then(data=>({src:"data:"+img.contentType+";base64,"+data})))});
  const doc=new DOMParser().parseFromString("<div>"+html.value+"</div>","text/html"),root=doc.body.firstElementChild,chapters=[];
  let active={title:"Texto principal",content:"",image:null,illustrationPrompt:""};
  const flush=()=>{if(active.content.trim()||active.image)chapters.push({...active,content:active.content.trim()})};
  for(const node of [...root.children]){
    const tag=node.tagName.toLowerCase();
    if(/^h[1-3]$/.test(tag)){flush();active={title:node.textContent.trim()||"Capítulo "+(chapters.length+1),content:"",image:null,illustrationPrompt:""}}
    else if(tag==="img"){if(!active.image)active.image=node.getAttribute("src")}
    else if(["p","ul","ol","blockquote","table"].includes(tag)){const t=node.innerText||node.textContent||"";if(t.trim())active.content+=(active.content?"\n\n":"")+t.trim();const im=node.querySelector("img");if(im&&!active.image)active.image=im.getAttribute("src")}
  }
  flush();if(!chapters.length)throw new Error("Não foi encontrado texto no documento Word.");
  return {title:file.name.replace(/\.docx$/i,""),subtitle:"",description:"Importado de Word",language:"pt",coverImage:null,chapters};
}
function splitForAI(text,max=9000){
  const chunks=[];let part="";
  for(const p of String(text||"").split(/\n\s*\n/)){const v=p.trim();if(!v)continue;if(v.length>max){if(part){chunks.push(part);part=""}for(let i=0;i<v.length;i+=max)chunks.push(v.slice(i,i+max));continue}if(part&&part.length+v.length+2>max){chunks.push(part);part=v}else part+=(part?"\n\n":"")+v}
  if(part)chunks.push(part);return chunks;
}
async function processImportedBook(kind){
  let source=kind==="review"?reviewImportedBook:translateImportedBook;
  if(kind==="review"&&!source){const manuscript=$("#reviewInput").value.trim();if(!manuscript)throw new Error("Escreve o manuscrito ou importa um ficheiro antes de rever.");source={title:$("#reviewTitle").value.trim()||"Manuscrito",subtitle:"",description:"Manuscrito escrito no Estúdio IA",language:"pt",coverImage:null,chapters:[{title:"Texto",content:manuscript,image:null,illustrationPrompt:""}]};}
  if(!source)throw new Error("Carrega primeiro um ficheiro.");
  const result={...source,chapters:[]},total=source.chapters.reduce((n,c)=>n+splitForAI(c.content).length,0);let done=0;
  for(const ch of source.chapters){const output=[];for(const part of splitForAI(ch.content)){done++;msg((kind==="review"?"A corrigir":"A traduzir")+" bloco "+done+" de "+total+" — "+ch.title);const payload={action:kind==="review"?"review":"translate",text:part};if(kind==="translate")payload.language=$("#targetLanguage").value;const d=await askAI(payload);output.push(d.result||"")}result.chapters.push({...ch,content:output.join("\n\n")})}
  const finalTitle=kind==="review"&&$("#reviewTitle").value.trim()?$("#reviewTitle").value.trim():result.title;
  currentBook={title:finalTitle+(kind==="review"?" — revisto":" — "+$("#targetLanguage").value),subtitle:result.subtitle,description:result.description,type:"document",language:kind==="review"?result.language:$("#targetLanguage").value,coverImage:result.coverImage,chapters:result.chapters};
  renderBook();$("#bookReady").hidden=false;const all=result.chapters.map(c=>c.title+"\n\n"+c.content).join("\n\n");
  const output=kind==="review"?"#reviewOutput":"#translateOutput";$(output).value=all;
  $(kind==="review"?"#reviewResultWrap":"#translateResultWrap").hidden=false;
  $(kind==="review"?"#reviewFileExports":"#translateFileExports").hidden=false;
  msg((kind==="review"?"Correção":"Tradução")+" concluída. O documento completo está pronto para exportação.");
}
function setupDocumentTool(kind){
  const input=$(kind==="review"?"#reviewFile":"#translateFile");
  input.addEventListener("change",async()=>{const file=input.files?.[0];if(!file)return;try{msg("A ler e organizar o documento…");const book=await readBookFile(file);if(kind==="review"){reviewImportedBook=book;$("#reviewTitle").value=book.title||"";$("#reviewInput").value=book.chapters.map(c=>c.content).filter(Boolean).join("\n\n");}else{translateImportedBook=book;$("#translateInput").value="Documento carregado: "+file.name+" ("+book.chapters.length+" secções). Clica no botão para processar o livro completo.";}msg("Documento carregado. "+book.chapters.length+" secções encontradas. Podes rever o conteúdo antes de iniciar.")}catch(e){if(kind==="review")reviewImportedBook=null;else translateImportedBook=null;input.value="";msg(e.message,true)}});
  if(kind==="review")$("#reviewInput").addEventListener("input",()=>{if(reviewImportedBook)reviewImportedBook=null;});
  const btn=$(kind==="review"?"#reviewBtn":"#translateBtn");
  btn.addEventListener("click",e=>{const source=kind==="review"?reviewImportedBook:translateImportedBook;if(kind==="translate"&&!source)return;e.preventDefault();e.stopImmediatePropagation();busy(btn,true,kind==="review"?"A rever manuscrito…":"A traduzir livro…");processImportedBook(kind).catch(err=>msg(err.message,true)).finally(()=>busy(btn,false))},true);
}
setupDocumentTool("review");setupDocumentTool("translate");
$("#reviewDocxBtn").addEventListener("click",()=>exportWith($("#reviewDocxBtn"),exportDocx,"A preparar Word…"));
$("#reviewEpubBtn").addEventListener("click",()=>exportWith($("#reviewEpubBtn"),exportEpub,"A preparar EPUB…"));
$("#translateDocxBtn").addEventListener("click",()=>exportWith($("#translateDocxBtn"),exportDocx,"A preparar Word…"));
$("#translateEpubBtn").addEventListener("click",()=>exportWith($("#translateEpubBtn"),exportEpub,"A preparar EPUB…"));

/* Biblioteca local guardada no navegador */
const LIB_DB="estudio-ia-biblioteca",LIB_STORE="livros";
function openBookDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(LIB_DB,1);req.onupgradeneeded=()=>req.result.createObjectStore(LIB_STORE,{keyPath:"id"});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function libraryRequest(mode,fn){const db=await openBookDB();return new Promise((resolve,reject)=>{const tx=db.transaction(LIB_STORE,mode),req=fn(tx.objectStore(LIB_STORE));req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);tx.oncomplete=()=>db.close();tx.onerror=()=>reject(tx.error)})}
async function showLocalLibrary(){
 const area=$("#localLibrary"),books=await libraryRequest("readonly",s=>s.getAll());area.replaceChildren();area.hidden=false;
 if(!books.length){area.textContent="Ainda não tens livros guardados neste navegador.";return}
 books.sort((a,b)=>b.savedAt.localeCompare(a.savedAt));
 books.forEach(book=>{const row=document.createElement("div");row.className="library-row";const info=document.createElement("div"),name=document.createElement("strong"),date=document.createElement("small");name.textContent=book.title;date.textContent=new Date(book.savedAt).toLocaleString("pt-PT")+" · "+book.chapters.length+" capítulos";info.append(name,date);const actions=document.createElement("div");actions.className="library-actions";const open=document.createElement("button");open.className="secondary-btn";open.textContent="Abrir";open.addEventListener("click",()=>{currentBook=book;renderBook();$("#bookReady").hidden=false;$("#ebookForm").hidden=true;$("#planArea").hidden=true;$("#bookProgress").hidden=true;msg("Livro aberto da biblioteca local.")});const del=document.createElement("button");del.className="text-btn";del.textContent="Eliminar";del.addEventListener("click",async()=>{if(!confirm("Eliminar este livro guardado neste navegador?"))return;await libraryRequest("readwrite",s=>s.delete(book.id));showLocalLibrary();msg("Livro eliminado.")});actions.append(open,del);row.append(info,actions);area.append(row)})
}
$("#saveBookBtn").addEventListener("click",async()=>{const b=$("#saveBookBtn");if(!currentBook)return msg("Não existe um livro para guardar.",true);busy(b,true,"A guardar…");try{await libraryRequest("readwrite",s=>s.put({...JSON.parse(JSON.stringify(currentBook)),id:crypto.randomUUID(),savedAt:new Date().toISOString()}));await showLocalLibrary();msg("Livro guardado nesta biblioteca local.")}catch(e){msg("Não foi possível guardar. O armazenamento pode estar cheio: "+e.message,true)}finally{busy(b,false)}});
$("#refreshLibraryBtn").addEventListener("click",()=>showLocalLibrary().catch(e=>msg(e.message,true)));

})();