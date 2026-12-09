(()=> {
"use strict";
const $=s=>document.querySelector(s);
const esc=s=>String(s||"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const style=document.createElement("style");
style.textContent=String.raw`
#coverStudio{width:min(97vw,1100px);max-width:1100px;max-height:95vh;overflow:auto;padding:18px}
.cv-head{display:flex;justify-content:space-between;align-items:center;gap:10px}.cv-head h2{font:600 23px Georgia,serif;color:#173c35}
.cv-layout{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:15px;margin-top:12px}
.cv-preview{background:#e9eeea;border-radius:12px;padding:12px;display:grid;place-items:center;min-height:340px;overflow:auto}.cv-preview canvas{cursor:crosshair}
#cvCanvas{max-width:100%;max-height:65vh;width:auto;height:auto;box-shadow:0 6px 20px #172b2230}
.cv-controls{display:grid;gap:9px;align-content:start}.cv-controls label{display:grid;gap:4px;font-size:12px;font-weight:700;color:#59675f}
.cv-controls input,.cv-controls select,.cv-controls textarea{width:100%;padding:9px;border:1px solid #dce4dd;border-radius:8px;background:white;color:#26332f}
.cv-controls textarea{min-height:80px;resize:vertical}.cv-pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.cv-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.cv-actions button{border:0;border-radius:9px;padding:11px 13px;background:#edf2ee;color:#173c35;font-weight:700}
.cv-actions .primary{background:#c69b52;color:#1f2b26}.cv-note{font-size:11px;line-height:1.5;color:#687570;background:#f7f9f7;padding:9px;border-radius:8px}
.cv-metrics{font-size:12px;line-height:1.65;background:#eef4ef;border-radius:9px;padding:10px;color:#25483d}.cv-check{font-size:11px;line-height:1.6;color:#52645a}
.cv-hidden{display:none!important}
@media(max-width:720px){.cv-layout{grid-template-columns:1fr}.cv-preview{min-height:250px}#cvCanvas{max-height:45vh}.cv-controls{grid-template-columns:1fr 1fr}.cv-controls label,.cv-note,.cv-metrics,.cv-check{grid-column:1/-1}}
@media(max-width:430px){.cv-controls{grid-template-columns:1fr}}
`;
document.head.append(style);
const dlg=document.createElement("dialog");dlg.id="coverStudio";
dlg.innerHTML=`
<div class="cv-head"><div><p class="eyebrow">ESTÚDIO DE CAPAS</p><h2 id="cvHeading">Capa comum KDP</h2></div><button id="cvClose" class="ghost" type="button">✕</button></div>
<div class="cv-layout">
 <div class="cv-preview"><canvas id="cvCanvas" width="900" height="650"></canvas></div>
 <div class="cv-controls">
  <label>Modelo visual<select id="cvTemplate"><option value="editorial">Editorial elegante</option><option value="modern">Moderno minimalista</option><option value="bold">Impacto / destaque</option><option value="workbook">Guia / planner</option></select></label>
  <label>Título do livro<input id="cvTitle" maxlength="100" placeholder="Título do livro"></label>
  <label>Subtítulo<input id="cvSubtitle" maxlength="150" placeholder="Subtítulo"></label>
  <label>Autor / marca<input id="cvAuthor" maxlength="80" placeholder="Nome do autor"></label>
  <label>Descrição / sinopse do livro<textarea id="cvBack" maxlength="900" placeholder="Apresenta o tema, o conteúdo e o que o leitor vai encontrar."></textarea></label>
  <label>Sobre o autor<textarea id="cvBio" maxlength="450" placeholder="Uma breve apresentação do autor."></textarea></label>
  <label>Layout da contracapa<select id="cvBackLayout"><option value="editorial">Descrição + caixa Sobre o autor</option><option value="divided">Duas secções com divisor</option><option value="minimal">Minimalista — texto e assinatura</option></select></label>
  <div class="cv-pair"><label>Tipo de letra<select id="cvFontFamily"><option value="Georgia">Georgia — editorial</option><option value="Arial">Arial — moderno</option><option value="Times New Roman">Times New Roman — clássico</option><option value="Trebuchet MS">Trebuchet MS — contemporâneo</option></select></label><label>Cor das letras<input id="cvInk" type="color" value="#ffffff"></label></div>
  <label>Imagem da frente (opcional)<input id="cvImage" type="file" accept="image/png,image/jpeg,image/webp"></label>
  <label class="cv-check"><input id="cvImageHasText" type="checkbox" checked style="width:auto"> A imagem já contém título, subtítulo e autor</label>
  <p class="cv-note">Na contracapa podes separar a sinopse da apresentação do autor e escolher um dos três layouts. O tipo de letra e a cor aplicam-se aos textos da capa. Clica na frente para escolher/ajustar a imagem.</p>
  <label>Zoom da imagem <span id="cvZoomValue">100%</span><input id="cvImageZoom" type="range" min="100" max="250" step="1" value="100"></label>
  <label>Posição horizontal <span id="cvXValue">50%</span><input id="cvImageX" type="range" min="0" max="100" step="1" value="50"></label>
  <label>Posição vertical <span id="cvYValue">50%</span><input id="cvImageY" type="range" min="0" max="100" step="1" value="50"></label>
  <button id="cvImageCenter" type="button">Centrar imagem</button>
  <div class="cv-pair"><label>Cor de fundo<input id="cvBg" type="color" value="#173c35"></label><label>Cor de destaque<input id="cvAccent" type="color" value="#c69b52"></label></div>
  <div id="cvPrintFields">
   <label>Formato / tamanho<select id="cvTrim"></select></label>
   <div class="cv-pair"><label>Tipo de impressão<select id="cvInterior"><option value="bw">Preto e branco</option><option value="standard">Cor padrão</option><option value="premium">Cor premium</option></select></label><label>Papel<select id="cvPaper"><option value="white">Branco</option><option value="cream">Creme</option></select></label></div>
   <div class="cv-pair"><label>Número de páginas<input id="cvPages" type="number" min="24" max="830" value="120"></label><label>Direção<select id="cvDirection"><option value="ltr">Esquerda para direita</option><option value="rtl">Direita para esquerda</option></select></label></div>
   <div id="cvHardcoverMeasures" class="cv-hidden">
    <p class="cv-note">Para a capa dura, calcula primeiro as medidas no <a href="https://kdp.amazon.com/cover-templates" target="_blank" rel="noopener">calculador oficial da KDP</a>. Copia os valores da largura total, altura total e lombada abaixo. Não uses medidas estimadas.</p>
    <div class="cv-pair"><label>Largura total (pol.)<input id="cvHardWidth" type="number" min="10" max="25" step="0.001" placeholder="Ex.: 14.439"></label><label>Altura total (pol.)<input id="cvHardHeight" type="number" min="8" max="16" step="0.001" placeholder="Ex.: 10.417"></label></div>
    <label>Largura da lombada (pol.)<input id="cvHardSpine" type="number" min="0.2" max="2.5" step="0.001" placeholder="Valor indicado pela KDP"></label>
   </div>
   <label class="cv-check"><input id="cvGuides" type="checkbox" checked style="width:auto"> Mostrar linhas de orientação na pré-visualização</label>
  </div>
  <div id="cvUniversalFields" class="cv-hidden">
   <label>Formato<select id="cvSize"><option value="kindle">Kindle — 1600 × 2560</option><option value="ebook">E-book vertical — 1200 × 1800</option><option value="social">Social — 1080 × 1350</option><option value="square">Quadrado — 1600 × 1600</option></select></label>
   <label>Posição do texto<select id="cvAlign"><option value="center">Centrada</option><option value="left">À esquerda</option><option value="bottom">Parte inferior</option></select></label>
  </div>
  <div id="cvMetrics" class="cv-metrics"></div>
  <p id="cvNote" class="cv-note"></p>
 </div>
</div>
<div class="cv-actions"><button id="cvJpg" class="primary" type="button">Descarregar JPG</button><button id="cvPdf" type="button">Preparar PDF de impressão</button><button id="cvSave" type="button">Guardar configuração</button><button id="cvReset" type="button">Repor</button></div>
`;
document.body.append(dlg);
const canvas=$("#cvCanvas"),ctx=canvas.getContext("2d");
let mode="paperback-cover",image=null,projectId=null;
const trimPaperback=[["5 × 8 pol. (12,7 × 20,32 cm)",5,8],["5,25 × 8 pol.",5.25,8],["5,5 × 8,5 pol.",5.5,8.5],["6 × 9 pol. (15,24 × 22,86 cm)",6,9],["6,14 × 9,21 pol.",6.14,9.21],["7 × 10 pol.",7,10],["8 × 10 pol.",8,10],["8,5 × 11 pol. (A4 aprox.)",8.5,11],["A5 — 14,8 × 21 cm",5.8268,8.2677]];
const trimHardcover=[["5,5 × 8,5 pol.",5.5,8.5],["6 × 9 pol.",6,9],["6,14 × 9,21 pol.",6.14,9.21],["7 × 10 pol.",7,10],["8,25 × 11 pol.",8.25,11]];
function fillTrims(){
 const list=mode==="hardcover-cover"?trimHardcover:trimPaperback;
 $("#cvTrim").innerHTML=list.map((v,i)=>'<option value="'+i+'">'+v[0]+'</option>').join("");
 $("#cvTrim").value=mode==="hardcover-cover"?"1":"3";
}
function dimensions(){
 const list=mode==="hardcover-cover"?trimHardcover:trimPaperback;
 const t=list[Number($("#cvTrim").value)]||list[0],pages=Math.max(1,Number($("#cvPages").value)||1);
 let factor=0.002252;
 if($("#cvInterior").value==="premium")factor=0.002347;
 if($("#cvInterior").value==="standard")factor=0.002252;
 if($("#cvPaper").value==="cream")factor=0.0025;
 const spine=pages*factor;
 if(mode==="paperback-cover"){
  const bleed=.125,w=2*t[1]+spine+2*bleed,h=t[2]+2*bleed;
  return {w,h,spine,pages,trimW:t[1],trimH:t[2],bleed,boardW:t[1],boardH:t[2],wrap:0,hinge:0,exact:true};
 }
 const wrap=15/25.4,manualW=Number($("#cvHardWidth").value),manualH=Number($("#cvHardHeight").value),manualSpine=Number($("#cvHardSpine").value);
 const exact=manualW>0&&manualH>0&&manualSpine>0;
 const hardSpine=exact?manualSpine:spine+4.8/25.4;
 const hinge=10/25.4;
 const boardW=exact?(manualW-2*wrap-hardSpine-2*hinge)/2:t[1]+5/25.4;
 const boardH=exact?manualH-2*wrap:t[2]+6/25.4;
 return {w:exact?manualW:2*boardW+hardSpine+2*hinge+2*wrap,h:exact?manualH:boardH+2*wrap,spine:hardSpine,pages,trimW:t[1],trimH:t[2],boardW,boardH,bleed:0,wrap,hinge,exact};
}
function drawText(c,text,x,y,maxWidth,font,color,align="center",lineHeight=1.2,maxLines=8){
 c.fillStyle=color;c.font=font;c.textAlign=align;c.textBaseline="top";
 const words=String(text||"").split(/\s+/),lines=[];let line="";
 words.forEach(word=>{const test=line?line+" "+word:word;if(c.measureText(test).width>maxWidth&&line){lines.push(line);line=word}else line=test});
 if(line)lines.push(line);
 lines.slice(0,maxLines).forEach((v,i)=>c.fillText(v,x,y+i*parseFloat(font.match(/[\d.]+px/)?.[0]||"20")*lineHeight,maxWidth));
}
function drawCover(target,scale=1,withGuides=false){
 const m=dimensions(),ratio=scale*96;
 const W=Math.round(m.w*ratio),H=Math.round(m.h*ratio);
 target.width=W;target.height=H;
 const c=target.getContext("2d"),old=ctx; // drawing is routed through the requested context below
 const bg=$("#cvBg").value,ink=$("#cvInk").value;
 c.fillStyle=bg;c.fillRect(0,0,W,H);
 const unit=ratio,wrap=m.wrap*unit,bleed=m.bleed*unit,backW=m.boardW*unit,frontW=backW,sp=m.spine*unit,boardH=m.boardH*unit;
 const panelH=boardH,outer=mode==="hardcover-cover"?wrap:bleed;
 const backX=outer,hinge=m.hinge*unit,spineX=backX+backW+(mode==="hardcover-cover"?hinge:0),frontX=spineX+sp+(mode==="hardcover-cover"?hinge:0),frontY=outer;
 c.fillStyle=bg;c.fillRect(backX,frontY,backW,panelH);c.fillRect(frontX,frontY,frontW,panelH);
 // A imagem ocupa exclusivamente a frente e a respetiva zona exterior de sangria/dobra.
 if(image){
  const ix=frontX;
  const iy=0;
  // A imagem começa exatamente na frente: só avança para a sangria exterior direita.
  const iw=mode==="hardcover-cover"?frontW+wrap:frontW+bleed;
  const ih=H;
  const fit=Math.max(iw/image.width,ih/image.height);
  const zoom=Number($("#cvImageZoom").value||100)/100;
  const dw=image.width*fit*zoom,dh=image.height*fit*zoom;
  const px=Number($("#cvImageX").value||50)/100,py=Number($("#cvImageY").value||50)/100;
  const dx=ix+(iw-dw)*px,dy=iy+(ih-dh)*py;
  c.save();c.beginPath();c.rect(ix,iy,iw,ih);c.clip();
  c.globalCompositeOperation="source-over";c.drawImage(image,dx,dy,dw,dh);c.restore();
 }
 const template=$("#cvTemplate").value;
 // Identidade visual consistente em toda a extensão da capa: contracapa, lombada e frente.
 const panels=[{x:backX,w:backW},{x:frontX,w:frontW}];
 const gold=$("#cvAccent").value||"#c69b52";
 c.save();
 if(template==="editorial"){
  c.strokeStyle=gold;c.globalAlpha=.96;c.lineWidth=Math.max(1,unit*.018);
  const inset=unit*.22;
  panels.forEach(p=>{
   c.strokeRect(p.x+inset,frontY+inset,p.w-2*inset,panelH-2*inset);
   // Cantos ornamentais duplos, discretos e adequados a vários géneros.
   const k=unit*.22;
   c.lineWidth=Math.max(1,unit*.012);
   [[p.x+inset,frontY+inset,1,1],[p.x+p.w-inset,frontY+inset,-1,1],[p.x+inset,frontY+panelH-inset,1,-1],[p.x+p.w-inset,frontY+panelH-inset,-1,-1]].forEach(([x,y,sx,sy])=>{
    c.beginPath();c.moveTo(x+sx*k,y);c.lineTo(x,y);c.lineTo(x,y+sy*k);c.stroke();
   });
  });
  const si=Math.min(unit*.045,sp*.12);
  if(sp>unit*.12){
   c.lineWidth=Math.max(1,unit*.015);c.strokeRect(spineX+si,frontY+unit*.22,Math.max(1,sp-2*si),panelH-unit*.44);
   c.lineWidth=Math.max(1,unit*.012);c.beginPath();
   c.moveTo(spineX+sp*.25,frontY+unit*.34);c.lineTo(spineX+sp*.75,frontY+unit*.34);
   c.moveTo(spineX+sp*.25,frontY+panelH-unit*.34);c.lineTo(spineX+sp*.75,frontY+panelH-unit*.34);c.stroke();
  }
 }else if(template==="modern"){
  panels.forEach(p=>{
   c.fillStyle=ink;c.globalAlpha=.10;c.fillRect(p.x,frontY+panelH*.12,p.w,panelH*.76);
   c.globalAlpha=.8;c.fillStyle=gold;c.fillRect(p.x+unit*.18,frontY+panelH*.12,unit*.045,panelH*.76);
   c.globalAlpha=.45;c.fillRect(p.x+unit*.18,frontY+panelH*.12,p.w-unit*.36,unit*.018);
   c.fillRect(p.x+unit*.18,frontY+panelH*.88,p.w-unit*.36,unit*.018);
  });
  if(sp>unit*.12){c.globalAlpha=.75;c.fillStyle=gold;c.fillRect(spineX+sp*.42,frontY+panelH*.2,Math.max(1,sp*.16),panelH*.6)}
 }else if(template==="bold"){
  panels.forEach((p,i)=>{
   c.globalAlpha=.16;c.fillStyle=ink;c.fillRect(p.x,frontY+panelH*.14,p.w,panelH*.72);
   c.globalAlpha=.9;c.fillStyle=gold;
   c.fillRect(p.x,frontY+panelH*.14,p.w,unit*.055);
   c.fillRect(p.x,frontY+panelH*.86,p.w,unit*.055);
   c.globalAlpha=.65;c.fillRect(p.x+unit*.16,frontY+panelH*.14,unit*.035,panelH*.72);
   c.fillRect(p.x+p.w-unit*.195,frontY+panelH*.14,unit*.035,panelH*.72);
  });
  if(sp>unit*.12){c.globalAlpha=.9;c.fillStyle=gold;c.fillRect(spineX+sp*.38,frontY+panelH*.14,Math.max(1,sp*.24),panelH*.72)}
 }else if(template==="workbook"){
  panels.forEach(p=>{
   c.globalAlpha=.16;c.fillStyle=ink;c.fillRect(p.x+unit*.15,frontY+panelH*.12,p.w-unit*.3,panelH*.76);
   c.globalAlpha=.85;c.strokeStyle=gold;c.lineWidth=Math.max(1,unit*.014);
   c.setLineDash([unit*.07,unit*.035]);
   c.strokeRect(p.x+unit*.19,frontY+panelH*.16,p.w-unit*.38,panelH*.68);
   c.setLineDash([]);
   c.fillStyle=gold;c.globalAlpha=.9;
   c.beginPath();c.arc(p.x+p.w/2,frontY+panelH*.16,unit*.075,0,Math.PI*2);c.fill();
  });
  if(sp>unit*.12){c.globalAlpha=.8;c.fillStyle=gold;c.fillRect(spineX+sp*.3,frontY+panelH*.2,Math.max(1,sp*.4),panelH*.6)}
 }
 c.restore();
 const title=$("#cvTitle").value.trim()||"Título do livro",sub=$("#cvSubtitle").value.trim(),author=$("#cvAuthor").value.trim(),back=$("#cvBack").value.trim();
 const frontCenter=frontX+frontW/2,backCenter=backX+backW/2,margin=frontW*.13;
 const titleSize=Math.max(18,Math.min(frontW*.105,frontW/(Math.max(8,title.length)*.52))),fontFamily=$("#cvFontFamily").value||"Georgia";
 if(!image||!$("#cvImageHasText").checked){
  drawText(c,title,frontCenter,frontY+panelH*.29,frontW*.76,"700 "+titleSize+"px \""+fontFamily+"\"",ink,"center",1.16,5);
  if(sub)drawText(c,sub,frontCenter,frontY+panelH*.53,frontW*.72,"400 "+Math.max(14,titleSize*.34)+"px \""+fontFamily+"\"",ink,"center",1.35,4);
  if(author)drawText(c,author,frontCenter,frontY+panelH*.86,frontW*.72,"600 "+Math.max(14,titleSize*.3)+"px \""+fontFamily+"\"",ink,"center",1.2,2);
 }
 if(back||$("#cvBio").value.trim()){
  const bio=$("#cvBio").value.trim(),layout=$("#cvBackLayout").value||"editorial";
  const pad=backW*.105,contentX=backX+pad,contentW=backW-pad*2;
  const fs=Math.max(11,backW*.031),line=1.42;
  const reservedW=backW*.30,reservedH=panelH*.18;
  const bioY=frontY+panelH*.66,bioH=panelH*.20;
  const bioW=layout==="minimal"?contentW:contentW-reservedW*.45;
  if(layout==="editorial"){
   if(back)drawText(c,back,contentX,frontY+panelH*.15,contentW,"400 "+fs+"px \""+fontFamily+"\"",ink,"left",line,14);
   if(bio){
    const boxX=contentX,boxY=bioY,boxW=bioW,boxH=bioH;
    c.save();c.strokeStyle=gold;c.globalAlpha=.95;c.lineWidth=Math.max(1,unit*.012);c.strokeRect(boxX,boxY,boxW,boxH);
    c.fillStyle=gold;c.font="700 "+Math.max(10,fs*.82)+"px \""+fontFamily+"\"";c.textAlign="left";c.textBaseline="top";c.fillText("SOBRE O AUTOR",boxX+unit*.12,boxY+unit*.10);
    drawText(c,bio,boxX+unit*.12,boxY+unit*.10+fs*1.35,boxW-unit*.24,"400 "+Math.max(10,fs*.88)+"px \""+fontFamily+"\"",ink,"left",1.35,5);
    c.restore();
   }
  }else if(layout==="divided"){
   if(back)drawText(c,back,contentX,frontY+panelH*.15,contentW,"400 "+fs+"px \""+fontFamily+"\"",ink,"left",line,12);
   if(bio){
    const y=bioY;
    c.save();c.strokeStyle=gold;c.lineWidth=Math.max(1,unit*.012);c.beginPath();c.moveTo(contentX,y-unit*.12);c.lineTo(contentX+bioW,y-unit*.12);c.stroke();
    c.fillStyle=gold;c.font="700 "+Math.max(10,fs*.82)+"px \""+fontFamily+"\"";c.textAlign="left";c.textBaseline="top";c.fillText("SOBRE O AUTOR",contentX,y);
    drawText(c,bio,contentX,y+fs*1.35,bioW,"400 "+Math.max(10,fs*.88)+"px \""+fontFamily+"\"",ink,"left",1.35,5);c.restore();
   }
  }else{
   if(back)drawText(c,back,contentX,frontY+panelH*.17,contentW,"400 "+fs+"px \""+fontFamily+"\"",ink,"left",1.5,17);
   if(bio)drawText(c,"Sobre o autor — "+bio,contentX,frontY+panelH*.72,contentW,"400 "+Math.max(10,fs*.9)+"px \""+fontFamily+"\"",ink,"left",1.35,5);
  }
 }
 if(m.pages>79&&sp>unit*.24){
  c.save();c.translate(spineX+sp/2,frontY+panelH/2);c.rotate(-Math.PI/2);
  c.fillStyle=ink;c.font="600 "+Math.max(11,Math.min(sp*.35,24))+"px Georgia";c.textAlign="center";c.textBaseline="middle";
  c.fillText(title.slice(0,48),0,0,Math.max(10,panelH*.78));c.restore();
 }
 if(withGuides){
  c.save();c.strokeStyle="#e04b45";c.lineWidth=Math.max(1,unit*.008);c.setLineDash([unit*.05,unit*.035]);
  c.strokeRect(outer,outer,backW+sp+frontW,panelH);
  c.strokeStyle="#f0b43c";c.strokeRect(frontX+unit*.125,frontY+unit*.125,frontW-unit*.25,panelH-unit*.25);
  if(mode==="hardcover-cover"){
   c.strokeStyle="#3c9a72";c.strokeRect(backX+unit*.635,frontY+unit*.635,backW-unit*1.27,panelH-unit*1.27);
   c.strokeRect(frontX+unit*.635,frontY+unit*.635,frontW-unit*1.27,panelH-unit*1.27);
   c.strokeStyle="#4c86c6";c.strokeRect(spineX-unit*.394,frontY,unit*.394,panelH);c.strokeRect(spineX+sp,frontY,unit*.394,panelH);
  }
  // Reserva visual de código de barras; nenhum código fictício é criado.
  const bw=2*unit,bh=1.2*unit;
  const bx=mode==="hardcover-cover"?backX+backW-bw-unit*.15:backX+backW-bw-unit*.15;
  const by=frontY+panelH-bh-unit*.15;
  c.setLineDash([]);c.fillStyle="#fff";c.fillRect(bx,by,bw,bh);c.strokeStyle="#a4aaa5";c.strokeRect(bx,by,bw,bh);
  c.fillStyle="#333";c.font=Math.max(8,unit*.035)+"px Arial";c.textAlign="center";c.fillText("ÁREA DO CÓDIGO DE BARRAS",bx+bw/2,by+bh/2);
  c.restore();
 }
 if($("#cvDirection").value==="rtl"&&mode!=="universal-cover"){
  // Espelha a disposição dos painéis para leitura da direita para a esquerda.
  const temp=document.createElement("canvas");temp.width=W;temp.height=H;temp.getContext("2d").drawImage(target,0,0);c.save();c.clearRect(0,0,W,H);c.translate(W,0);c.scale(-1,1);c.drawImage(temp,0,0);c.restore();
 }
 return {w:W,h:H,dimensions:m};
}
function refresh(){
 const m=mode==="universal-cover"?null:dimensions();
 if(mode!=="universal-cover"&&$("#cvInterior").value!=="bw")$("#cvPaper").value="white";
 $("#cvPaper").disabled=mode!=="universal-cover"&&$("#cvInterior").value!=="bw";
 const hardReady=mode!=="hardcover-cover"||(m&&m.exact&&m.boardW>0&&m.boardH>0);
 $("#cvPdf").disabled=mode==="universal-cover"||!hardReady;
 $("#cvJpg").disabled=mode==="hardcover-cover"&&!hardReady;
 $("#cvPdf").textContent=mode==="hardcover-cover"?"Gerar PDF com medidas KDP":"Preparar PDF de impressão";
 $("#cvHardcoverMeasures").classList.toggle("cv-hidden",mode!=="hardcover-cover");
 if(mode==="universal-cover"){drawUniversal();return}
 const out=drawCover(canvas,1,$("#cvGuides").checked);
 $("#cvMetrics").innerHTML=(mode==="paperback-cover"?"<strong>Dimensão calculada:</strong> ":"<strong>"+(m.exact?"Medidas copiadas do calculador KDP:":"Prévia estimada — não exportável:")+"</strong> ")+m.w.toFixed(3)+" × "+m.h.toFixed(3)+" pol. ("+(m.w*25.4).toFixed(1)+" × "+(m.h*25.4).toFixed(1)+" mm)<br><strong>Lombada:</strong> "+m.spine.toFixed(3)+" pol. ("+(m.spine*25.4).toFixed(1)+" mm)<br><strong>Exportação:</strong> 300 DPI";
 $("#cvNote").textContent=mode==="paperback-cover"?"Capa comum: PDF completo com contracapa, lombada e frente. Sangria de 0,125 pol. e lombada calculada segundo as regras publicadas pela KDP.":"Capa dura: introduz as três medidas fornecidas pelo calculador oficial para desbloquear JPG e PDF. A prévia sem essas medidas é apenas ilustrativa.";
}
function drawUniversal(){
 const sizes={kindle:[1600,2560],ebook:[1200,1800],social:[1080,1350],square:[1600,1600]},d=sizes[$("#cvSize").value]||sizes.ebook;
 canvas.width=600;canvas.height=Math.round(600*d[1]/d[0]);const w=canvas.width,h=canvas.height,c=canvas.getContext("2d"),bg=$("#cvBg").value,ink=$("#cvInk").value,t=$("#cvTemplate").value,a=$("#cvAlign").value;
 c.fillStyle=bg;c.fillRect(0,0,w,h);if(image){const sc=Math.max(w/image.width,h/image.height),iw=image.width*sc,ih=image.height*sc;c.save();c.globalAlpha=.42;c.drawImage(image,(w-iw)/2,(h-ih)/2,iw,ih);c.restore()}
 if(t==="editorial"){c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(35,35,w-70,h-70)}else{c.fillStyle=ink;c.globalAlpha=t==="modern"?.13:.18;c.fillRect(0,h*.14,w,h*.7);c.globalAlpha=1}
 const title=$("#cvTitle").value.trim()||"Título do livro",sub=$("#cvSubtitle").value.trim(),author=$("#cvAuthor").value.trim(),x=a==="left"?w*.13:w/2,y=a==="bottom"?h*.59:t==="editorial"?h*.34:h*.32,max=w*.76;
 const fs=Math.min(58,Math.max(29,Math.floor(w/(Math.max(10,title.length)*.55))));
 const words=title.split(/\s+/);let line="",lines=[];words.forEach(word=>{const test=line?line+" "+word:word;if(c.measureText(test).width>max&&line){lines.push(line);line=word}else line=test});if(line)lines.push(line);
 c.fillStyle=ink;c.textAlign=a==="left"?"left":"center";c.textBaseline="top";c.font="700 "+fs+"px "+(t==="editorial"?"Georgia":"Arial");
 let yy=y;lines.slice(0,5).forEach(v=>{c.fillText(v,x,yy,max);yy+=fs*1.16});
 if(sub){c.font="400 "+Math.max(18,fs*.38)+"px Arial";c.fillText(sub,x,yy+20,max)}
 if(author){c.font="600 "+Math.max(17,fs*.34)+"px Arial";c.fillText(author,x,h*.86,max)}
 $("#cvMetrics").textContent="Formato digital: "+d[0]+" × "+d[1]+" px. Capa frontal apenas.";
 $("#cvNote").textContent="Criador independente para capas digitais e materiais gráficos. Não é um modelo de impressão KDP.";
}
function loadProject(){
 const list=JSON.parse(localStorage.getItem("editorLivros.projects")||"[]");
 const p=list.slice().sort((a,b)=>(b.updated||0)-(a.updated||0))[0];projectId=p?.id||null;
 $("#cvTitle").value=p?.title||"";$("#cvSubtitle").value=p?.subtitle||"";$("#cvAuthor").value=p?.author||"";
}
function open(kind){
 mode=kind;image=null;$("#cvImage").value="";loadProject();
 const print=kind!=="universal-cover";
 $("#cvPrintFields").classList.toggle("cv-hidden",!print);$("#cvUniversalFields").classList.toggle("cv-hidden",print);
 $("#cvHeading").textContent=kind==="paperback-cover"?"Capa comum KDP":kind==="hardcover-cover"?"Capa dura KDP":"Criador Universal";
 $("#cvBg").value="#173c35";$("#cvInk").value="#ffffff";$("#cvAccent").value="#c69b52";$("#cvBack").value="";$("#cvBio").value="";$("#cvBackLayout").value="editorial";$("#cvFontFamily").value="Georgia";
 if(print){fillTrims();$("#cvInterior").value="bw";$("#cvPaper").value="white";$("#cvPages").value="120";$("#cvPages").min=kind==="hardcover-cover"?"76":"24";$("#cvPages").max=kind==="hardcover-cover"?"550":"830";$("#cvDirection").value="ltr";$("#cvGuides").checked=true;$("#cvHardWidth").value="";$("#cvHardHeight").value="";$("#cvHardSpine").value=""}
 else $("#cvSize").value="ebook";
 refresh();dlg.showModal();
}
document.addEventListener("click",e=>{const card=e.target.closest("[data-module]");if(!card||!["paperback-cover","hardcover-cover","universal-cover"].includes(card.dataset.module))return;e.preventDefault();e.stopImmediatePropagation();open(card.dataset.module)},true);
$("#cvClose").addEventListener("click",()=>dlg.close());
$("#cvCanvas").addEventListener("click",e=>{
 if(mode==="universal-cover")return;
 const rect=canvas.getBoundingClientRect();
 const x=(e.clientX-rect.left)*canvas.width/rect.width;
 const y=(e.clientY-rect.top)*canvas.height/rect.height;
 const m=dimensions(),u=96,outer=mode==="hardcover-cover"?m.wrap*u:m.bleed*u;
 const backX=outer,backW=m.boardW*u,hinge=m.hinge*u,sp=m.spine*u;
 const spineX=backX+backW+(mode==="hardcover-cover"?hinge:0);
 const frontX=spineX+sp+(mode==="hardcover-cover"?hinge:0),frontW=backW;
 const panelTop=outer,panelH=m.boardH*u;
 if(x>=backX&&x<backX+backW&&y>=panelTop&&y<=panelTop+panelH){
  $("#cvBack").focus();$("#cvNote").textContent="Contracapa selecionada. Escreve ou altera o texto no campo Texto da contracapa.";
  return;
 }
 if(x>=spineX&&x<spineX+sp&&y>=panelTop&&y<=panelTop+panelH){
  $("#cvTitle").focus();$("#cvNote").textContent="Lombada selecionada. Altera o título no campo Título do livro.";
  return;
 }
 if(x>=frontX&&x<=frontX+frontW+(mode==="hardcover-cover"?m.wrap*u:m.bleed*u)&&y>=0&&y<=canvas.height){
  if(image){
   $("#cvImageZoom").focus();$("#cvNote").textContent="Imagem da frente selecionada. Ajusta o zoom e as posições horizontal e vertical.";
  }else{
   const rel=(y-panelTop)/panelH;
   const field=rel<.48?"#cvTitle":rel<.78?"#cvSubtitle":"#cvAuthor";
   $(field).focus();$("#cvNote").textContent=field==="#cvTitle"?"Título selecionado: escreve no campo Título do livro.":field==="#cvSubtitle"?"Subtítulo selecionado: escreve no campo Subtítulo.":"Autor selecionado: escreve no campo Autor / marca.";
  }
 }
});
["#cvTitle","#cvSubtitle","#cvAuthor","#cvBack","#cvBio","#cvBackLayout","#cvFontFamily","#cvTemplate","#cvBg","#cvInk","#cvAccent","#cvTrim","#cvInterior","#cvPaper","#cvPages","#cvDirection","#cvGuides","#cvHardWidth","#cvHardHeight","#cvHardSpine","#cvSize","#cvAlign","#cvImageHasText","#cvImageZoom","#cvImageX","#cvImageY"].forEach(sel=>$(sel).addEventListener("input",()=>{if(sel==="#cvImageZoom")$("#cvZoomValue").textContent=$("#cvImageZoom").value+"%";if(sel==="#cvImageX")$("#cvXValue").textContent=$("#cvImageX").value+"%";if(sel==="#cvImageY")$("#cvYValue").textContent=$("#cvImageY").value+"%";refresh()}));
$("#cvImageCenter").addEventListener("click",()=>{$("#cvImageZoom").value="100";$("#cvImageX").value="50";$("#cvImageY").value="50";$("#cvZoomValue").textContent="100%";$("#cvXValue").textContent="50%";$("#cvYValue").textContent="50%";refresh()});
$("#cvTrim").addEventListener("change",refresh);$("#cvSize").addEventListener("change",refresh);
$("#cvImage").addEventListener("change",e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>12*1024*1024){alert("Escolhe uma imagem inferior a 12 MB.");return}const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{image=im;refresh()};im.src=r.result};r.readAsDataURL(f)});
function slug(){return ($("#cvTitle").value||"capa").trim().replace(/[^\p{L}\p{N}-]+/gu,"-")||"capa"}
function exportCanvas(){
 if(mode==="universal-cover"){
  const d={kindle:[1600,2560],ebook:[1200,1800],social:[1080,1350],square:[1600,1600]}[$("#cvSize").value]||[1200,1800];
  const out=document.createElement("canvas");out.width=d[0];out.height=d[1];const temp=canvas;const c=out.getContext("2d");c.drawImage(temp,0,0,d[0],d[1]);return out;
 }
 const m=dimensions(),dpi=300,out=document.createElement("canvas");
 const result=drawCover(out,dpi/96,false);return out;
}
$("#cvJpg").addEventListener("click",()=>{const out=exportCanvas();out.toBlob(blob=>{if(!blob){alert("Não foi possível gerar o JPG. Tenta reduzir o tamanho do livro.");return}const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=slug()+"-"+(mode==="paperback-cover"?"capa-comum":mode==="hardcover-cover"?"capa-dura":"capa-digital")+".jpg";a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)},"image/jpeg",.94)});
$("#cvPdf").addEventListener("click",()=>{
 if(mode==="universal-cover"){alert("O PDF de impressão está disponível nas ferramentas KDP. Para esta capa digital, usa o JPG.");return}
 if(mode==="hardcover-cover"&&!dimensions().exact){alert("Introduz primeiro as medidas exatas do calculador oficial KDP.");return}
 const m=dimensions(),out=exportCanvas(),url=out.toDataURL("image/jpeg",.96),win=window.open("","_blank");
 if(!win){alert("Permite abrir pop-ups para preparar o PDF.");return}
 win.document.write('<!doctype html><html><head><meta charset="utf-8"><title>'+esc($("#cvTitle").value||"Capa KDP")+'</title><style>@page{size:'+m.w+'in '+m.h+'in;margin:0}html,body{margin:0;padding:0;width:'+m.w+'in;height:'+m.h+'in}img{display:block;width:'+m.w+'in;height:'+m.h+'in}</style></head><body><img src="'+url+'"><script>window.onload=()=>{setTimeout(()=>window.print(),350)};<\\/script></body></html>');
 win.document.close();
});
$("#cvSave").addEventListener("click",()=>{
 const list=JSON.parse(localStorage.getItem("editorLivros.projects")||"[]"),p=list.find(x=>x.id===projectId);
 if(!p){alert("Cria ou abre um livro primeiro para associar a configuração.");return}
 p.coverConfig={mode,template:$("#cvTemplate").value,bg:$("#cvBg").value,ink:$("#cvInk").value,title:$("#cvTitle").value,subtitle:$("#cvSubtitle").value,author:$("#cvAuthor").value,back:$("#cvBack").value,bio:$("#cvBio").value,backLayout:$("#cvBackLayout").value,fontFamily:$("#cvFontFamily").value,accent:$("#cvAccent").value,trim:$("#cvTrim").value,pages:$("#cvPages").value,interior:$("#cvInterior").value,paper:$("#cvPaper").value,direction:$("#cvDirection").value,updated:Date.now()};
 localStorage.setItem("editorLivros.projects",JSON.stringify(list));alert("Configuração guardada neste dispositivo.");
});
$("#cvReset").addEventListener("click",()=>{image=null;$("#cvImage").value="";$("#cvImageHasText").checked=true;$("#cvImageZoom").value="100";$("#cvImageX").value="50";$("#cvImageY").value="50";$("#cvZoomValue").textContent="100%";$("#cvXValue").textContent="50%";$("#cvYValue").textContent="50%";$("#cvTemplate").value="editorial";$("#cvSubtitle").value="";$("#cvBack").value="";$("#cvBio").value="";$("#cvBackLayout").value="editorial";$("#cvFontFamily").value="Georgia";$("#cvBg").value="#173c35";$("#cvInk").value="#ffffff";$("#cvAccent").value="#c69b52";refresh()});
})();