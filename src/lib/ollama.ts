import { SYSTEM_PROMPT, FEW_SHOT, TASK_CARD_JSON_SCHEMA } from "./prompt";

const OLLAMA_HOST = process.env.OLLAMA_HOST ?? "http://127.0.0.1:11434";
const PREFERRED_MODEL = process.env.OLLAMA_MODEL ?? "gemma4:e4b-it-qat";

let cachedModelName: string | null = null;

export async function detectOllamaModel(): Promise<string> {
  if (cachedModelName) return cachedModelName;

  try {
    const res = await fetch(`${OLLAMA_HOST}/api/tags`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(3_000),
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
  const modelName = await detectOllamaModel();
  const systemPrompt = extraSystemContext ? SYSTEM_PROMPT + "\n" + extraSystemContext : SYSTEM_PROMPT;

  const response = await fetch(`${OLLAMA_HOST}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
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
  try {
    const modelName = await detectOllamaModel();
    const response = await fetch(`${OLLAMA_HOST}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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
