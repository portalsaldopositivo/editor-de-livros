export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    const jsonHeaders = {
      ...corsHeaders,
      "Content-Type": "application/json; charset=utf-8"
    };

    const json = (data, status = 200) =>
      Response.json(data, { status, headers: jsonHeaders });

    // Preflight CORS
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    // Estado da API (a página principal fica em "/")
    if (request.method === "GET" && url.pathname === "/api/health") {
      return json({
        message: "Editor IA API ativa.",
        functions: ["review", "translate", "image"]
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

    try {
      const { action, text, language } = await request.json();

      // GERADOR DE IMAGENS
      if (action === "image") {
        if (typeof text !== "string" || !text.trim() || text.length > 2048) {
          return json(
            { error: "Descrição inválida. Máximo de 2048 caracteres." },
            400
          );
        }

        const imageResult = await env.AI.run(
          "@cf/black-forest-labs/flux-1-schnell",
          {
            prompt: text.trim(),
            steps: 4
          }
        );

        if (!imageResult || !imageResult.image) {
          throw new Error("O modelo não devolveu uma imagem.");
        }

        return json({
          success: true,
          image: imageResult.image,
          dataUrl: `data:image/jpeg;base64,${imageResult.image}`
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
      });

      return json({ success: true, result: result.response });
    } catch (error) {
      return json({
        error: "Não foi possível processar o pedido.",
        details: error instanceof Error ? error.message : String(error)
      }, 500);
    }
  }
};
