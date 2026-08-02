import { NextRequest, NextResponse } from "next/server";
import { TaskCardSchema, TaskCard } from "@/lib/schema";
import { extractWithOllama } from "@/lib/ollama";
import { fallbackExtract } from "@/lib/fallback";
import { resolveDueDate } from "@/lib/dates";
import { buildSlangPromptInstructions, CustomSlangTerm } from "@/lib/slang";

export async function POST(req: NextRequest): Promise<NextResponse<TaskCard>> {
  let text = "";
  let customSlang: CustomSlangTerm[] = [];

  try {
    const rawText = await req.text();
    if (rawText) {
      try {
        const parsed = JSON.parse(rawText);
        text = parsed.text ?? rawText;
        if (Array.isArray(parsed.customSlang)) {
          customSlang = parsed.customSlang;
        }
      } catch {
        text = rawText;
      }
    }

    if (!text || typeof text !== "string" || text.trim() === "") {
      return NextResponse.json(fallbackExtract(text));
    }

    const slangPromptExtra = buildSlangPromptInstructions(customSlang);
    console.log("=== API /extract processing text ===", text);

    const rawResult = await extractWithOllama(text, slangPromptExtra);
    console.log("=== API /extract Ollama succeeded! ===");

    const card = TaskCardSchema.parse(rawResult);

    if (card.due_date_raw) {
      card.due_date = resolveDueDate(card.due_date_raw);
    }

    return NextResponse.json(card);
  } catch (error: any) {
    console.error("=== API /extract Error ===", error?.message || error);
    return NextResponse.json(fallbackExtract(text));
  }
}
