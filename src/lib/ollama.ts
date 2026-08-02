import { SYSTEM_PROMPT, FEW_SHOT, TASK_CARD_JSON_SCHEMA } from "./prompt";

const OLLAMA_HOST = process.env.OLLAMA_HOST ?? "http://127.0.0.1:11434";
const PREFERRED_MODEL = process.env.OLLAMA_MODEL ?? "gemma4:e4b-it-qat";

const OLLAMA_HEADERS: Record<string, string> = {
  "Content-Type": "application/json",
  "Accept": "application/json",
  "ngrok-skip-browser-warning": "true",
  "User-Agent": "VyaparVoice",
};

let cachedModelName: string | null = null;

export async function detectOllamaModel(): Promise<string> {
  if (cachedModelName) return cachedModelName;

  if (process.env.OPENROUTER_API_KEY) {
    return process.env.GEMMA_MODEL ?? "google/gemma-2-9b-it";
  }

  if (process.env.GROQ_API_KEY) {
    return "gemma2-9b-it";
  }

  try {
    const res = await fetch(`${OLLAMA_HOST}/api/tags`, {
      cache: "no-store",
      headers: OLLAMA_HEADERS,
      signal: AbortSignal.timeout(4_000),
    });
    if (res.ok) {
      const resText = await res.text();
      const data = JSON.parse(resText);
      const models: Array<{ name: string }> = data.models ?? [];
      const modelNames = models.map((m) => m.name);

      if (modelNames.includes(PREFERRED_MODEL)) {
        cachedModelName = PREFERRED_MODEL;
        return PREFERRED_MODEL;
      }

      const gemmaMatch = modelNames.find(
        (n) => n.includes("gemma4") || n.includes("gemma")
      );
      if (gemmaMatch) {
        cachedModelName = gemmaMatch;
        return gemmaMatch;
      }

      if (modelNames.length > 0) {
        cachedModelName = modelNames[0];
        return modelNames[0];
      }
    }
  } catch (err) {
    console.warn("Could not query Ollama tags API:", err);
  }

  cachedModelName = PREFERRED_MODEL;
  return PREFERRED_MODEL;
}

export async function extractWithOllama(text: string, extraSystemContext = ""): Promise<unknown> {
  const systemPrompt = extraSystemContext ? SYSTEM_PROMPT + "\n" + extraSystemContext : SYSTEM_PROMPT;

  // 1. Check Cloud Gemma Provider (OpenRouter / Groq / Together)
  if (process.env.OPENROUTER_API_KEY || process.env.GROQ_API_KEY) {
    const apiKey = process.env.OPENROUTER_API_KEY || process.env.GROQ_API_KEY;
    const endpoint = process.env.OPENROUTER_API_KEY
      ? "https://openrouter.ai/api/v1/chat/completions"
      : "https://api.groq.com/openai/v1/chat/completions";
    const model = process.env.OPENROUTER_API_KEY
      ? (process.env.GEMMA_MODEL ?? "google/gemma-2-9b-it")
      : "gemma2-9b-it";

    console.log(`=== Calling Cloud Gemma API (${model}) ===`);

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          ...FEW_SHOT,
          { role: "user", content: text },
        ],
        response_format: { type: "json_object" },
        temperature: 0.1,
      }),
      signal: AbortSignal.timeout(20_000),
    });

    const responseText = await response.text();
    if (!response.ok) {
      throw new Error(`Cloud Gemma API error (${response.status}): ${responseText}`);
    }

    const data = JSON.parse(responseText);
    let content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("Cloud Gemma returned empty content");
    }

    content = content.trim();
    if (content.startsWith("```")) {
      content = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
    }
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      content = jsonMatch[0];
    }
    return JSON.parse(content);
  }

  // 2. Ollama Local Endpoint / Ngrok Remote Endpoint (with ngrok-skip-browser-warning header)
  const modelName = await detectOllamaModel();
  console.log(`=== Calling Ollama Endpoint (${OLLAMA_HOST} -> ${modelName}) ===`);

  const response = await fetch(`${OLLAMA_HOST}/api/chat`, {
    method: "POST",
    headers: OLLAMA_HEADERS,
    body: JSON.stringify({
      model: modelName,
      messages: [
        { role: "system", content: systemPrompt },
        ...FEW_SHOT,
        { role: "user", content: text },
      ],
      format: TASK_CARD_JSON_SCHEMA,
      stream: false,
      options: {
        temperature: 0.1,
        num_predict: 400,
      },
    }),
    signal: AbortSignal.timeout(20_000),
  });

  const responseText = await response.text();

  if (!response.ok) {
    throw new Error(`Ollama API error (${response.status}): ${responseText}`);
  }

  let data: any;
  try {
    data = JSON.parse(responseText);
  } catch (e) {
    console.error("Ollama response text is not valid JSON:", responseText);
    throw new Error(`Ollama invalid response text: ${responseText}`);
  }

  let content = data.message?.content;
  if (!content) {
    throw new Error("Ollama returned empty response content");
  }

  // Clean markdown JSON fences
  content = content.trim();
  if (content.startsWith("```")) {
    content = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  }
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    content = jsonMatch[0];
  }

  try {
    return JSON.parse(content);
  } catch (e) {
    console.error("Failed to parse JSON content from Ollama:", content);
    throw e;
  }
}

export async function warmModel(): Promise<{ online: boolean; model: string }> {
  if (process.env.OPENROUTER_API_KEY || process.env.GROQ_API_KEY) {
    const model = process.env.OPENROUTER_API_KEY
      ? (process.env.GEMMA_MODEL ?? "google/gemma-2-9b-it")
      : "gemma2-9b-it";
    return { online: true, model: `Cloud ${model}` };
  }

  try {
    const modelName = await detectOllamaModel();
    const response = await fetch(`${OLLAMA_HOST}/api/chat`, {
      method: "POST",
      headers: OLLAMA_HEADERS,
      body: JSON.stringify({
        model: modelName,
        messages: [{ role: "user", content: "hi" }],
        stream: false,
        options: { num_predict: 1 },
      }),
      signal: AbortSignal.timeout(5_000),
    });
    return { online: response.ok, model: modelName };
  } catch {
    return { online: false, model: PREFERRED_MODEL };
  }
}
