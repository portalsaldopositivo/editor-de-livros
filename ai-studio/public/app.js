(() => {
  "use strict";
  const API_URL = "https://editor-ia-api.portalsaldopositivo.workers.dev/api/";
  const $ = (selector) => document.querySelector(selector);
  const notice = $("#notice");

  function showNotice(message, isError = false) {
    notice.textContent = message;
    notice.classList.toggle("error", isError);
  }

  function busy(button, isBusy, label) {
    if (isBusy) {
      button.dataset.label = button.textContent;
      button.textContent = label;
      button.disabled = true;
    } else {
      button.textContent = button.dataset.label || button.textContent;
      button.disabled = false;
    }
  }

  async function askAI(payload) {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const raw = await response.text();
    let data;
    try { data = JSON.parse(raw); }
    catch {
      const detail = raw.replace(/\\s+/g, " ").slice(0, 300);
      throw new Error("Resposta não JSON (HTTP " + response.status + "). " + (detail || "O serviço devolveu uma resposta vazia."));
    }
    if (!response.ok || !data.success) {
      throw new Error(data.details || data.error || ("Erro HTTP " + response.status + "."));
    }
    return data;
  }

  document.querySelectorAll("[data-tab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll("[data-tab]").forEach((item) => item.classList.toggle("active", item === tab));
      document.querySelectorAll("[data-panel]").forEach((panel) => {
        panel.hidden = panel.dataset.panel !== tab.dataset.tab;
      });
      showNotice("Ferramenta selecionada. O teu texto só será enviado à IA quando carregares no botão de processamento.");
    });
  });

  function counter(inputSelector, outputSelector) {
    const input = $(inputSelector);
    const output = $(outputSelector);
    const update = () => { output.textContent = input.value.length.toLocaleString("pt-PT") + " / 12.000 caracteres"; };
    input.addEventListener("input", update);
    update();
  }
  counter("#reviewInput", "#reviewCount");
  counter("#translateInput", "#translateCount");

  $("#reviewBtn").addEventListener("click", async () => {
    const button = $("#reviewBtn");
    const text = $("#reviewInput").value.trim();
    if (!text) return showNotice("Cola primeiro o texto que pretendes rever.", true);
    if (text.length > 12000) return showNotice("O limite por pedido é de 12.000 caracteres. Divide o texto em partes.", true);
    busy(button, true, "A rever texto…");
    showNotice("A IA está a analisar a escrita. Aguarda um momento…");
    try {
      const data = await askAI({ action: "review", text });
      $("#reviewOutput").value = data.result || "";
      $("#reviewResultWrap").hidden = !data.result;
      showNotice("Revisão concluída. Lê o resultado antes de o copiares para o teu manuscrito.");
    } catch (error) {
      showNotice(error.message, true);
    } finally {
      busy(button, false);
    }
  });

  $("#translateBtn").addEventListener("click", async () => {
    const button = $("#translateBtn");
    const text = $("#translateInput").value.trim();
    if (!text) return showNotice("Cola primeiro o texto que pretendes traduzir.", true);
    if (text.length > 12000) return showNotice("O limite por pedido é de 12.000 caracteres. Divide o texto em partes.", true);
    busy(button, true, "A traduzir…");
    showNotice("A tradução está a ser preparada. Aguarda um momento…");
    try {
      const data = await askAI({ action: "translate", text, language: $("#targetLanguage").value });
      $("#translateOutput").value = data.result || "";
      $("#translateResultWrap").hidden = !data.result;
      showNotice("Tradução concluída. Revê o resultado antes de o utilizares.");
    } catch (error) {
      showNotice(error.message, true);
    } finally {
      busy(button, false);
    }
  });

  $("#imageBtn").addEventListener("click", async () => {
    const button = $("#imageBtn");
    const prompt = $("#imagePrompt").value.trim();
    if (!prompt) return showNotice("Escreve uma descrição para a imagem.", true);
    if (prompt.length > 2048) return showNotice("A descrição não pode ultrapassar 2.048 caracteres.", true);
    busy(button, true, "A criar imagem…");
    $("#imageResultWrap").hidden = true;
    showNotice("A imagem está a ser gerada. Este processo pode demorar um pouco…");
    try {
      const data = await askAI({ action: "image", text: prompt });
      const imageData = data.dataUrl || (data.image ? "data:image/jpeg;base64," + data.image : "");
      if (!imageData) throw new Error("A IA não devolveu uma imagem utilizável.");
      $("#generatedImage").src = imageData;
      $("#downloadImage").href = imageData;
      $("#imageResultWrap").hidden = false;
      showNotice("Imagem criada. Podes visualizá-la e descarregá-la.");
    } catch (error) {
      showNotice(error.message, true);
    } finally {
      busy(button, false);
    }
  });

  document.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
      const text = $("#" + button.dataset.copy).value;
      try {
        await navigator.clipboard.writeText(text);
        showNotice("Resultado copiado. Já podes colá-lo no teu manuscrito.");
      } catch {
        const field = $("#" + button.dataset.copy);
        field.focus();
        field.select();
        showNotice("Selecionámos o resultado. Usa a opção Copiar do teu dispositivo.");
      }
    });
  });

  document.querySelectorAll("[data-use]").forEach((button) => {
    button.addEventListener("click", () => {
      const output = $("#" + button.dataset.use).value;
      const input = $("#" + button.dataset.input);
      input.value = output;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.scrollIntoView({ behavior: "smooth", block: "center" });
      showNotice("O resultado foi colocado no campo original. Podes continuar a editar.");
    });
  });
})();