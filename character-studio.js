(()=>{"use strict";
const KEY="editorLivros.characterStudio.v1", $=s=>document.querySelector(s), dialog=$("#characterStudioDialog");
if(!dialog)return;
let data={series:[],characters:[]},tab="series";
const uid=()=>window.crypto&&crypto.randomUUID?crypto.randomUUID():"id-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,9);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function load(){try{const x=JSON.parse(localStorage.getItem(KEY)||"{}");data={series:Array.isArray(x.series)?x.series:[],characters:Array.isArray(x.characters)?x.characters:[]}}catch{data={series:[],characters:[]}}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(data));$("#characterSaveStatus").textContent="Guardado neste dispositivo";return true}catch(e){$("#characterSaveStatus").textContent="Não foi possível guardar. Verifica o espaço disponível.";return false}}
function seriesName(id){return data.series.find(x=>x.id===id)?.name||"Sem série associada"}
function switchTab(next){tab=next;$("#characterTabSeries").classList.toggle("active",tab==="series");$("#characterTabPeople").classList.toggle("active",tab==="characters");$("#seriesPanel").hidden=tab!=="series";$("#charactersPanel").hidden=tab!=="characters";$("#newSeriesBtn").hidden=tab!=="series";$("#newCharacterBtn").hidden=tab!=="characters";$("#characterSearch").value="";render()}
function render(){
 const list=tab==="series"?data.series:data.characters,q=$("#characterSearch").value.trim().toLocaleLowerCase();
 const filtered=list.filter(x=>(x.name+" "+(x.description||"")+" "+(x.personality||"")+" "+(x.appearance||"")).toLocaleLowerCase().includes(q));
 const host=$("#characterItems");
 if(!filtered.length){host.innerHTML='<div class="cs-empty">'+(list.length?"Nenhum resultado encontrado.":"Ainda não há registos. Cria a tua primeira "+(tab==="series"?"série.":"personagem."))+'</div>';return}
 host.innerHTML=filtered.map(x=>{
  if(tab==="series")return '<article class="cs-item"><div class="cs-avatar cs-series-avatar">✦</div><div class="cs-item-copy"><strong>'+esc(x.name)+'</strong><p>'+esc(x.audience||"Público não definido")+' · '+esc(x.style||"Estilo não definido")+'</p><small>'+esc(x.description||"Sem descrição")+'</small></div><div class="cs-actions"><button type="button" data-edit="'+esc(x.id)+'">Editar</button><button type="button" class="danger" data-delete="'+esc(x.id)+'">Excluir</button></div></article>';
  return '<article class="cs-item">'+(x.image?'<img class="cs-avatar" src="'+esc(x.image)+'" alt="">':'<div class="cs-avatar">♡</div>')+'<div class="cs-item-copy"><strong>'+esc(x.name)+'</strong><p>'+esc(seriesName(x.seriesId))+' · '+esc(x.role||"Personagem")+'</p><small>'+esc(x.personality||"Personalidade não definida")+'</small></div><div class="cs-actions"><button type="button" data-edit="'+esc(x.id)+'">Editar</button><button type="button" class="danger" data-delete="'+esc(x.id)+'">Excluir</button></div></article>';
 }).join("");
}
function resetSeries(){const f=$("#seriesForm");f.reset();$("#seriesId").value="";$("#seriesFormTitle").textContent="Criar série";$("#saveSeriesBtn").textContent="Guardar série"}
function resetCharacter(){const f=$("#characterForm");f.reset();$("#characterId").value="";$("#characterFormTitle").textContent="Criar personagem";$("#saveCharacterBtn").textContent="Guardar personagem";fillSeries()}
function fillSeries(selected=""){const s=$("#characterSeries");s.innerHTML='<option value="">Sem série associada</option>'+data.series.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join("");s.value=selected}
function edit(id){
 if(tab==="series"){const x=data.series.find(v=>v.id===id);if(!x)return;$("#seriesId").value=x.id;$("#seriesName").value=x.name;$("#seriesAudience").value=x.audience||"";$("#seriesStyle").value=x.style||"";$("#seriesDescription").value=x.description||"";$("#seriesFormTitle").textContent="Editar série";$("#saveSeriesBtn").textContent="Atualizar série"}
 else{const x=data.characters.find(v=>v.id===id);if(!x)return;fillSeries(x.seriesId);$("#characterId").value=x.id;$("#characterName").value=x.name;$("#characterRole").value=x.role||"";$("#characterAppearance").value=x.appearance||"";$("#characterPersonality").value=x.personality||"";$("#characterVoice").value=x.voice||"";$("#characterStyle").value=x.style||"";$("#characterImage").value=x.image||"";$("#characterNotes").value=x.notes||"";$("#characterFormTitle").textContent="Editar personagem";$("#saveCharacterBtn").textContent="Atualizar personagem"}
}
function remove(id){
 if(tab==="series"){const x=data.series.find(v=>v.id===id);if(!x||!confirm('Excluir a série "'+x.name+'"? As personagens serão mantidas, mas ficarão sem série.'))return;data.series=data.series.filter(v=>v.id!==id);data.characters=data.characters.map(c=>c.seriesId===id?{...c,seriesId:""}:c);resetSeries()}
 else{const x=data.characters.find(v=>v.id===id);if(!x||!confirm('Excluir a personagem "'+x.name+'"?'))return;data.characters=data.characters.filter(v=>v.id!==id);resetCharacter()}
 save();render()
}
$("#openCharacterStudio").addEventListener("click",()=>{load();switchTab("series");dialog.showModal()});
$("#closeCharacterStudio").addEventListener("click",()=>dialog.close());
$("#characterTabSeries").addEventListener("click",()=>switchTab("series"));
$("#characterTabPeople").addEventListener("click",()=>switchTab("characters"));
$("#characterSearch").addEventListener("input",render);
$("#newSeriesBtn").addEventListener("click",resetSeries);
$("#newCharacterBtn").addEventListener("click",resetCharacter);
$("#seriesForm").addEventListener("submit",e=>{e.preventDefault();const name=$("#seriesName").value.trim();if(!name)return;const id=$("#seriesId").value||uid(),old=data.series.find(x=>x.id===id),item={id,name,audience:$("#seriesAudience").value,style:$("#seriesStyle").value,description:$("#seriesDescription").value.trim(),createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};data.series=old?data.series.map(x=>x.id===id?item:x):[item,...data.series];if(!save())return;resetSeries();render()});
$("#characterForm").addEventListener("submit",e=>{e.preventDefault();const name=$("#characterName").value.trim();if(!name)return;const id=$("#characterId").value||uid(),old=data.characters.find(x=>x.id===id),item={id,name,seriesId:$("#characterSeries").value,role:$("#characterRole").value,appearance:$("#characterAppearance").value.trim(),personality:$("#characterPersonality").value.trim(),voice:$("#characterVoice").value.trim(),style:$("#characterStyle").value,image:$("#characterImage").value.trim(),notes:$("#characterNotes").value.trim(),createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};data.characters=old?data.characters.map(x=>x.id===id?item:x):[item,...data.characters];if(!save())return;resetCharacter();render()});
$("#characterItems").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.edit)edit(b.dataset.edit);if(b.dataset.delete)remove(b.dataset.delete)});
$("#exportCharacterData").addEventListener("click",()=>{const blob=new Blob([JSON.stringify({...data,exportedAt:new Date().toISOString(),format:"editor-livros-character-library-v1"},null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="biblioteca-personagens-series.json";a.click();URL.revokeObjectURL(url)});
$("#importCharacterData").addEventListener("click",()=>$("#characterImportFile").click());
$("#characterImportFile").addEventListener("change",async e=>{const f=e.target.files?.[0];if(!f)return;try{const x=JSON.parse(await f.text());if(!Array.isArray(x.series)||!Array.isArray(x.characters))throw Error("Formato inválido");if(!confirm("A importação substituirá a biblioteca atual de séries e personagens. Queres continuar?"))return;data={series:x.series,characters:x.characters};save();switchTab("series")}catch{alert("Não foi possível importar. Seleciona um ficheiro JSON exportado por esta ferramenta.")}finally{e.target.value=""}});
$("#characterSaveStatus").textContent="Os dados ficam guardados neste dispositivo.";
})();