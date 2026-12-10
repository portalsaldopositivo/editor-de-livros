/* Assistente IA do Editor de Livros — integração Cloudflare Workers */
(() => {
  "use strict";
  const API_URL = "https://editor-ia-api.portalsaldopositivo.workers.dev/";
  const $ai = (selector) => document.querySelector(selector);
  let selectionRange = null;
  let pendingImageData = "";

  function status(message, isError = false) {
    const node = $ai("#aiAssistantStatus");
    if (node) {
      node.textContent = message;
      node.style.color = isError ? "#a12d2d" : "";
    }
  }

  function setBusy(button, busy, label) {
    if (!button) return;
    if (busy) {
      button.dataset.originalLabel = button.textContent;
      button.textContent = label || "A processar…";
      button.disabled = true;
    } else {
      button.textContent = button.dataset.originalLabel || button.textContent;
      button.disabled = false;
    }
  }

  async function requestAI(payload) {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    let data;
    try { data = await response.json(); }
    catch { throw new Error("A resposta do serviço não é válida."); }
    if (!response.ok || !data.success) {
      throw new Error(data.error || data.details || "Não foi possível concluir o pedido.");
    }
    return data;
  }

  function getSelectedText() {
    const editor = document.querySelector("#editor");
    const selection = window.getSelection();
    if (!editor || !selection || selection.isCollapsed || !selection.rangeCount) return "";
    const range = selection.getRangeAt(0);
    if (!editor.contains(range.commonAncestorContainer)) return "";
    selectionRange = range.cloneRange();
    return selection.toString().trim();
  }

  function fillTextInputs(text) {
    $ai("#aiReviewInput").value = text;
    $ai("#aiTranslateInput").value = text;
    $ai("#aiReviewOutput").value = "";
    $ai("#aiTranslateOutput").value = "";
    $ai("#applyAiReview").disabled = true;
    $ai("#applyAiTranslate").disabled = true;
  }

  function openAssistant() {
    const dialog = $ai("#aiAssistantDialog");
    const selected = getSelectedText();
    fillTextInputs(selected);
    if (!selected) status("Antes de rever ou traduzir, seleciona um trecho do manuscrito e volta a abrir o Assistente IA.", true);
    else status("Trecho selecionado carregado. Escolhe Revisor ou Tradutor.");
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }

  function applyText(outputSelector) {
    const editor = $ai("#editor");
    const output = $ai(outputSelector).value.trim();
    if (!output || !selectionRange || !editor.contains(selectionRange.commonAncestorContainer)) {
      status("Não encontrei a seleção original. Seleciona novamente o trecho no manuscrito.", true);
      return;
    }
    const fragment = document.createDocumentFragment();
    const pieces = output.split(/\n{2,}/);
    pieces.forEach((piece) => {
      const p = document.createElement("p");
      p.textContent = piece.replace(/\n/g, " ").trim();
      if (p.textContent) fragment.appendChild(p);
    });
    if (!fragment.childNodes.length) return;
    selectionRange.deleteContents();
    selectionRange.insertNode(fragment);
    selectionRange = null;
    if (typeof scheduleSave === "function") scheduleSave();
    if (typeof queueHistory === "function") queueHistory();
    status("Texto atualizado no manuscrito. A alteração será guardada automaticamente.");
  }

  function setTab(tab) {
    document.querySelectorAll("[data-ai-tab]").forEach((button) => {
      button.classList.toggle("active", button.dataset.aiTab === tab);
    });
    document.querySelectorAll("[data-ai-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.aiPanel !== tab;
    });
  }

  $ai("#openAiAssistantBtn")?.addEventListener("click", openAssistant);
  $ai("#closeAiAssistant")?.addEventListener("click", () => $ai("#aiAssistantDialog").close());
  document.querySelectorAll("[data-ai-tab]").forEach((button) => {
    button.addEventListener("click", () => setTab(button.dataset.aiTab));
  });

  $ai("#runAiReview")?.addEventListener("click", async () => {
    const button = $ai("#runAiReview");
    const text = $ai("#aiReviewInput").value.trim();
    if (!text) return status("Seleciona um trecho do manuscrito ou escreve o texto a rever.", true);
    if (text.length > 12000) return status("O limite por pedido é de 12.000 caracteres. Divide o trecho.", true);
    setBusy(button, true, "A rever…");
    status("A IA está a rever o texto. Aguarda…");
    try {
      const data = await requestAI({ action: "review", text });
      $ai("#aiReviewOutput").value = data.result || "";
      $ai("#applyAiReview").disabled = !data.result;
      status("Revisão concluída. Lê o resultado e escolhe se queres substituir o trecho.");
    } catch (error) { status(error.message, true); }
    finally { setBusy(button, false); }
  });

  $ai("#applyAiReview")?.addEventListener("click", () => applyText("#aiReviewOutput"));

  $ai("#runAiTranslate")?.addEventListener("click", async () => {
    const button = $ai("#runAiTranslate");
    const text = $ai("#aiTranslateInput").value.trim();
    if (!text) return status("Seleciona um trecho do manuscrito ou escreve o texto a traduzir.", true);
    if (text.length > 12000) return status("O limite por pedido é de 12.000 caracteres. Divide o trecho.", true);
    setBusy(button, true, "A traduzir…");
    status("A IA está a traduzir o texto. Aguarda…");
    try {
      const data = await requestAI({ action: "translate", text, language: $ai("#aiTranslateLanguage").value });
      $ai("#aiTranslateOutput").value = data.result || "";
      $ai("#applyAiTranslate").disabled = !data.result;
      status("Tradução concluída. Confirma o resultado antes de substituir o trecho.");
    } catch (error) { status(error.message, true); }
    finally { setBusy(button, false); }
  });

  $ai("#applyAiTranslate")?.addEventListener("click", () => applyText("#aiTranslateOutput"));

  $ai("#runAiImage")?.addEventListener("click", async () => {
    const button = $ai("#runAiImage");
    const prompt = $ai("#aiImagePrompt").value.trim();
    if (!prompt) return status("Escreve uma descrição para a imagem.", true);
    setBusy(button, true, "A gerar imagem…");
    $ai("#insertAiImage").disabled = true;
    $ai("#aiImageResult").replaceChildren();
    pendingImageData = "";
    status("A imagem está a ser gerada. Este processo pode demorar um pouco…");
    try {
      const data = await requestAI({ action: "image", text: prompt });
      pendingImageData = data.dataUrl || "";
      if (!pendingImageData) throw new Error("A IA não devolveu uma imagem utilizável.");
      const image = document.createElement("img");
      image.src = pendingImageData;
      image.alt = prompt.slice(0, 180);
      $ai("#aiImageResult").appendChild(image);
      $ai("#insertAiImage").disabled = false;
      status("Imagem criada. Podes inseri-la no manuscrito quando estiveres satisfeita.");
    } catch (error) { status(error.message, true); }
    finally { setBusy(button, false); }
  });

  $ai("#insertAiImage")?.addEventListener("click", () => {
    if (!pendingImageData) return;
    if (typeof insertFigureData !== "function") return status("A função de inserção de imagem do editor não está disponível.", true);
    insertFigureData(pendingImageData, $ai("#aiImagePrompt").value.trim().slice(0, 180), "", 1024, 1024);
    pendingImageData = "";
    $ai("#insertAiImage").disabled = true;
    status("Imagem inserida no manuscrito e guardada automaticamente.");
    $ai("#aiAssistantDialog").close();
  });
})();
