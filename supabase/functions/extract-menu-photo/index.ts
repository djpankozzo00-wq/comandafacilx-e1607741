import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);

  try {
    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) {
      return json({ error: "Configure GEMINI_API_KEY nos Secrets das Edge Functions do Supabase antes de importar." }, 503);
    }

    const body = await req.json();
    const mimeType = String(body?.mimeType || "");
    const imageBase64 = String(body?.imageBase64 || "");
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/heic"];

    if (!allowedTypes.includes(mimeType) || !imageBase64) {
      return json({ error: "Imagem inválida ou formato não suportado." }, 400);
    }
    if (imageBase64.length > 16_000_000) {
      return json({ error: "Imagem muito grande. Envie uma foto menor que 12 MB." }, 413);
    }

    const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
    const geminiResponse = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{
          role: "user",
          parts: [
            { text: "Analise esta foto de cardápio e extraia todos os produtos vendidos com nome legível. Responda somente JSON no formato { \"items\": [{ \"name\": string, \"price\": number|null, \"category\": string }] }. Use preço numérico em reais, sem símbolo. Se não conseguir ler o preço, use null; nunca invente preços. Use a categoria escrita no cardápio quando existir; caso contrário classifique de forma simples (Lanches, Bebidas, Sobremesas, Porções ou Geral). Não inclua títulos, descrições ou adicionais que não sejam vendidos separadamente. Preserve os nomes, não duplique e inclua todos os itens legíveis." },
            { inlineData: { mimeType, data: imageBase64 } },
          ],
        }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
              items: {
                type: "ARRAY",
                items: {
                  type: "OBJECT",
                  properties: {
                    name: { type: "STRING" },
                    price: { type: "NUMBER", nullable: true },
                    category: { type: "STRING" },
                  },
                  required: ["name", "price", "category"],
                },
              },
            },
            required: ["items"],
          },
        },
      }),
    });

    const geminiData = await geminiResponse.json();
    if (!geminiResponse.ok) {
      console.error("Gemini API error:", geminiData);
      return json({ error: geminiData?.error?.message || "Falha ao consultar o Gemini." }, 502);
    }

    const responseText = geminiData?.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text || "")
      .join("")
      .trim();
    if (!responseText) return json({ error: "O Gemini não retornou itens. Tente outra foto." }, 422);

    let parsed: { items?: unknown[] };
    try {
      parsed = JSON.parse(responseText);
    } catch {
      console.error("Invalid Gemini JSON:", responseText);
      return json({ error: "Não foi possível interpretar a resposta da IA. Tente novamente." }, 422);
    }

    const items = (Array.isArray(parsed.items) ? parsed.items : [])
      .filter((item: any) => item && typeof item.name === "string" && item.name.trim())
      .map((item: any) => ({
        name: item.name.trim(),
        price: typeof item.price === "number" && Number.isFinite(item.price) ? item.price : null,
        category: typeof item.category === "string" && item.category.trim() ? item.category.trim() : "Geral",
      }));

    return json({ items });
  } catch (error) {
    console.error("extract-menu-photo error:", error);
    return json({ error: "Erro ao processar a imagem. Tente novamente." }, 500);
  }
});
