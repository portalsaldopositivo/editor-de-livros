
function gatewayOptions(tool) {
  return {
    gateway: {
      id: "estudio-ia",
      metadata: { project: "estudio-ia", tool }
    }
  };
}

function extractUsage(result, model) {
  const usage = result?.usage || result?.meta?.usage || {};
  const rawNeurons = usage.neurons ?? result?.neurons ?? result?.meta?.neurons;
  const neurons = rawNeurons === undefined || rawNeurons === null ? null : Number(rawNeurons);
  return { model, neurons: Number.isFinite(neurons) ? neurons : null, inputTokens: Number(usage.prompt_tokens ?? usage.input_tokens ?? usage.inputTokens) || null, outputTokens: Number(usage.completion_tokens ?? usage.output_tokens ?? usage.outputTokens) || null };
}

function parseModelJson(value) {
  if (value && typeof value === "object" && !Array.isArray(value)) return value;
  if (typeof value !== "string") return null;
  const cleaned = value.trim().replace(/^\x60{3}(?:json)?\s*/i, "").replace(/\s*\x60{3}$/i, "");
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(cleaned.slice(start, end + 1)); }
  catch { return null; }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const requestOrigin = request.headers.get("Origin");
    // A interface pública e a API estão em subdomínios Workers diferentes.
    // Permitir apenas a origem real do Estúdio IA e a própria API.
    const allowedOrigins = new Set([
      "https://editor-de-livros.portalsaldopositivo.workers.dev",
      url.origin
    ]);
    const originAllowed = !requestOrigin || allowedOrigins.has(requestOrigin);
    const corsHeaders = {
      "Access-Control-Allow-Origin": requestOrigin && allowedOrigins.has(requestOrigin) ? requestOrigin : url.origin,
      "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    };

    const jsonHeaders = {
      ...corsHeaders,
      "Content-Type": "application/json; charset=utf-8"
    };

    const json = (data, status = 200) =>
      Response.json(data, { status, headers: jsonHeaders });

    // Preflight CORS
    if (request.method === "OPTIONS") {
      if (!originAllowed) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    // Estado da API (a página principal fica em "/")
    if (request.method === "GET" && url.pathname === "/api/health") {
      return json({
        message: "Editor IA API ativa.",
        functions: ["review", "translate", "image", "image_reference", "create_outline", "create_chapter"]
      });
    }

    // Servir a interface e os ficheiros estáticos do GitHub
    if (request.method === "GET" || request.method === "HEAD") {
      if (!env.ASSETS) {
        return new Response(
          "Os ficheiros da interface ainda não estão configurados no Worker.",
          { status: 500, headers: { "Content-Type": "text/plain; charset=utf-8" } }
        );
      }
      return env.ASSETS.fetch(request);
    }

    if (request.method !== "POST") {
      return json({ error: "Método não permitido." }, 405);
    }
    if (!originAllowed) return json({ error: "Origem não autorizada para utilizar o Estúdio IA." }, 403);

    try {
      const payload = await request.json();
      const { action, text, language } = payload;

      // PLANEAMENTO ORIENTADO DE E-BOOK
      if (action === "create_outline") {
        const bookType = payload.type === "recipes" ? "livro de receitas" : "livro infantil";
        if (!payload.brief || typeof payload.brief !== "string" || payload.brief.trim().length < 12 || payload.brief.length > 5000) {
          return json({ error: "Descreve o livro em pelo menos 12 caracteres (máximo 5.000)." }, 400);
        }
        const count = Math.min(20, Math.max(3, Number(payload.chapterCount) || 5));
        const prompt = [
          "És um editor profissional especializado em livros.",
          "Cria um plano editorial para um " + bookType + ".",
          "Idioma: " + (payload.language || "Português") + ".",
          "Título pretendido: " + (payload.title || "Propõe um título adequado") + ".",
          "Público: " + (payload.audience || "Público geral") + ".",
          "Pedido do autor: " + payload.brief.trim(),
          "Cria exatamente " + count + " capítulos.",
          payload.type === "recipes"
            ? "Organiza um livro de receitas. Cada capítulo deve reunir um pequeno conjunto coerente de receitas. O plano deve prever receitas com ingredientes, quantidades, rendimento, tempo e preparação. Não inventes alegações médicas ou nutricionais."
            : "Cria uma história infantil original, com personagens consistentes, sequência narrativa clara, linguagem adequada à idade e uma mensagem positiva sem ser moralista.",
          "Devolve APENAS JSON válido, sem Markdown nem comentários, neste formato:",
          '{"title":"...","subtitle":"...","description":"...","cover_prompt":"...","chapters":[{"title":"...","summary":"...","illustration_prompt":"..."}]}',
          "Os prompts de imagem devem estar em inglês, ser visuais e não pedir palavras ou letras dentro da imagem."
        ].join("\n");
        const modelResult = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
          messages: [{ role: "user", content: prompt }],
          response_format: { type: "json_object" },
          max_tokens: 3500
        }, gatewayOptions("create_outline"));
        const raw = modelResult && modelResult.response;
        const parsed = parseModelJson(raw);
        if (!parsed || !Array.isArray(parsed.chapters) || !parsed.title) {
          return json({ error: "A IA não conseguiu devolver um plano estruturado. Tenta novamente com uma descrição mais específica.", details: String(raw || "").slice(0, 500) }, 502);
        }
        parsed.chapters = parsed.chapters.slice(0, count);
        return json({ success: true, plan: parsed, usage: extractUsage(modelResult, "@cf/meta/llama-3.3-70b-instruct-fp8-fast") });
      }

      // ESCRITA DE CAPÍTULO APÓS APROVAÇÃO DO PLANO
      if (action === "create_chapter") {
        const required = ["type", "bookTitle", "brief", "chapterTitle", "chapterSummary"];
        for (const key of required) {
          if (!payload[key] || typeof payload[key] !== "string") {
            return json({ error: "Falta informação para escrever o capítulo: " + key }, 400);
          }
        }
        const recipeBook = payload.type === "recipes";
        const prompt = [
          "És um autor e editor profissional. Escreve o capítulo de um e-book em português.",
          "Tipo de livro: " + (recipeBook ? "livro de receitas" : "livro infantil"),
          "Título do livro: " + payload.bookTitle,
          "Pedido original: " + payload.brief,
          "Público: " + (payload.audience || "Público geral"),
          "Capítulo: " + payload.chapterTitle,
          "Resumo aprovado: " + payload.chapterSummary,
          payload.previousSummary ? "Continuidade dos capítulos anteriores: " + payload.previousSummary : "",
          recipeBook
            ? "Inclui 2 a 3 receitas completas. Para cada uma: título, ingredientes com quantidades realistas, rendimento, tempo de preparação/cozedura e passos numerados. Acrescenta uma nota breve de conservação ou segurança alimentar quando pertinente. Não inventes benefícios médicos, calorias ou dados nutricionais."
            : "Escreve uma cena/capítulo completo, envolvente e adequado à idade do público. Mantém nomes, aparência e personalidade dos personagens consistentes. Inclui diálogo natural e uma progressão narrativa clara. Não incluas instruções para ilustrador no corpo.",
          "Devolve APENAS JSON válido, sem Markdown nem comentários, neste formato:",
          '{"content":"texto completo do capítulo com parágrafos separados por \\n\\n","illustration_prompt":"descrição visual em inglês para uma ilustração deste capítulo, sem texto na imagem"}'
        ].filter(Boolean).join("\n");
        const modelResult = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
          messages: [{ role: "user", content: prompt }],
          response_format: { type: "json_object" },
          max_tokens: 3500
        }, gatewayOptions("create_chapter"));
        const raw = modelResult && modelResult.response;
        const parsed = parseModelJson(raw);
        if (!parsed || typeof parsed.content !== "string" || !parsed.content.trim()) {
          return json({ error: "A IA não conseguiu concluir este capítulo. Podes tentar novamente.", details: String(raw || "").slice(0, 500) }, 502);
        }
        return json({ success: true, chapter: parsed, usage: extractUsage(modelResult, "@cf/meta/llama-3.3-70b-instruct-fp8-fast") });
      }

      // GERADOR DE IMAGENS (texto ou imagem de referência)
      if (action === "image") {
        if (typeof text !== "string" || !text.trim() || text.length > 2048) {
          return json({ error: "Descrição inválida. Máximo de 2048 caracteres." }, 400);
        }

        let imageResult;
        let imageModel;
        if (typeof payload.referenceImage === "string" && payload.referenceImage.length > 0) {
          if (payload.referenceImage.length > 1000000) {
            return json({ error: "A imagem de referência é demasiado grande. Tenta uma imagem mais pequena." }, 413);
          }
          const binary = atob(payload.referenceImage.replace(/^data:image\/[^;]+;base64,/, ""));
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
          const form = new FormData();
          form.append("prompt", text.trim());
          form.append("input_image_0", new Blob([bytes], { type: "image/jpeg" }), "reference.jpg");
          form.append("width", "1024");
          form.append("height", "1024");
          const formResponse = new Response(form);
          imageModel = "@cf/black-forest-labs/flux-2-klein-9b";
          imageResult = await env.AI.run(imageModel, {
            multipart: { body: formResponse.body, contentType: formResponse.headers.get("content-type") }
          }, gatewayOptions("image"));
        } else {
          imageModel = "@cf/black-forest-labs/flux-1-schnell";
          imageResult = await env.AI.run(imageModel, {
            prompt: text.trim(),
            steps: 4
          }, gatewayOptions("image"));
        }

        if (!imageResult || !imageResult.image) {
          throw new Error("O modelo não devolveu uma imagem.");
        }

        return json({
          success: true,
          image: imageResult.image,
          dataUrl: `data:image/jpeg;base64,${imageResult.image}`,
          usage: extractUsage(imageResult, imageModel)
        });
      }
      // VALIDAÇÃO DO TEXTO
      if (typeof text !== "string" || !text.trim() || text.length > 12000) {
        return json(
          { error: "Texto inválido ou demasiado longo." },
          400
        );
      }

      let prompt;
      const model = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

      // REVISOR IA
      if (action === "review") {
        prompt = `Revê o texto em português. Corrige ortografia, gramática e pontuação. Melhora a clareza sem alterar o significado nem o estilo do autor. Devolve apenas o texto revisto:

${text}`;
      }

      // TRADUTOR IA
      else if (action === "translate") {
        if (!language || typeof language !== "string") {
          return json({ error: "Indica o idioma de destino." }, 400);
        }

        prompt = `Traduz o texto para ${language}. Preserva o significado, os parágrafos e a estrutura. Devolve apenas a tradução:

${text}`;
      } else {
        return json({ error: "Ação não reconhecida." }, 400);
      }

      const result = await env.AI.run(model, {
        messages: [{ role: "user", content: prompt }]
      }, gatewayOptions("review_or_translate"));

      return json({ success: true, result: result.response, usage: extractUsage(result, model) });
    } catch (error) {
      return json({
        error: "Não foi possível processar o pedido.",
        details: error instanceof Error ? error.message : String(error)
      }, 500);
    }
  }
};
