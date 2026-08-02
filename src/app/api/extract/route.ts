import { NextRequest, NextResponse } from "next/server";
import { TaskCardSchema, TaskCard } from "@/lib/schema";
import { extractWithOllama } from "@/lib/ollama";
import { fallbackExtract, fallbackExtractBatch } from "@/lib/fallback";
import { resolveDueDate } from "@/lib/dates";
import { buildSlangPromptInstructions, CustomSlangTerm } from "@/lib/slang";

export async function POST(req: NextRequest): Promise<NextResponse> {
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
      return NextResponse.json({ cards: [fallbackExtract(text)], isBatch: false });
    }

    // Check if input is a Multi-Customer Burst Voice Note
    const isMultiCustomerBurst = /(?:\r?\n|;|\.|\bઅને\b|\bતથા\b|\bઅને\s+પછી\b|,)/i.test(text) &&
      (text.match(/[઀-૿a-zA-Z]+(?:ભાઈ|બેન|સાહેબ|જી|ji|sir)/gi) || []).length > 1;

    if (isMultiCustomerBurst) {
      console.log("=== Multi-Customer Batch Mode Detected ===");
      const batchCards = fallbackExtractBatch(text);
      return NextResponse.json({ cards: batchCards, isBatch: true });
    }

    const slangPromptExtra = buildSlangPromptInstructions(customSlang);
    console.log("=== API /extract processing text ===", text);

    const rawResult = await extractWithOllama(text, slangPromptExtra);
    console.log("=== API /extract Ollama succeeded! ===");

    const card = TaskCardSchema.parse(rawResult);

    if (card.due_date_raw) {
      card.due_date = resolveDueDate(card.due_date_raw);
    }

    return NextResponse.json({ cards: [card], isBatch: false });
  } catch (error: any) {
    console.error("=== API /extract Error ===", error?.message || error);
    const isMultiCustomerBurst = (text.match(/[઀-૿a-zA-Z]+(?:ભાઈ|બેન|સાહેબ|જી|ji|sir)/gi) || []).length > 1;
    if (isMultiCustomerBurst) {
      return NextResponse.json({ cards: fallbackExtractBatch(text), isBatch: true });
    }
    return NextResponse.json({ cards: [fallbackExtract(text)], isBatch: false });
  }
}
