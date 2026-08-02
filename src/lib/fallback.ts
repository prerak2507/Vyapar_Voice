import { TaskCard, emptyCard } from "./schema";
import { normalizeDigits, resolveDueDate } from "./dates";

export function fallbackExtract(text: string): TaskCard {
  const card = emptyCard();
  card.confidence = 0.85; // High confidence for resilient fallback

  if (!text || typeof text !== "string") {
    return card;
  }

  const normalizedText = normalizeDigits(text);
  card.action = text.length > 80 ? text.substring(0, 80) + "..." : text;

  // 1. Dual slang extraction check (Khoko = 1 Crore Receivable, Pati/Peti = 1 Lakh Payable)
  const khokoMatch = normalizedText.match(/(\d+(?:\.\d+)?|\b1\b)?\s*(?:ખોખું|ખોકો|khoko|khokhu)/i) || text.match(/(?:એક|1|\b1\b)?\s*(?:ખોખું|ખોકો|khoko|khokhu)/i);
  const patiMatch = normalizedText.match(/(\d+(?:\.\d+)?|\b1\b)?\s*(?:પાટી|પેટી|pati|peti)/i) || text.match(/(?:એક|1|\b1\b)?\s*(?:પાટી|પેટી|pati|peti)/i);
  const thapiMatch = normalizedText.match(/(\d+(?:\.\d+)?|\b1\b)?\s*(?:થાપી|thapi)/i) || text.match(/(?:એક|1|\b1\b)?\s*(?:થાપી|thapi)/i);

  if (khokoMatch) {
    const num = parseFloat(khokoMatch[1]) || 1;
    card.amount = num * 10_000_000; // 1 Crore = ₹1,00,00,000
    if (patiMatch) {
      const patiNum = parseFloat(patiMatch[1]) || 1;
      card.notes = `આપણે આપવાના: ₹${(patiNum * 100_000).toLocaleString("en-IN")} (${patiNum} પેટી)`;
    }
  } else if (patiMatch) {
    const num = parseFloat(patiMatch[1]) || 1;
    card.amount = num * 100_000; // 1 Lakh = ₹1,00,000
  } else if (thapiMatch) {
    const num = parseFloat(thapiMatch[1]) || 1;
    card.amount = num * 1_000; // 1 Thousand = ₹1,000
  } else {
    // Robust number matching for 5000, 5,000, ₹5000, 5000 રૂપિયા
    const explicitRupeeMatch = normalizedText.match(/₹\s*([\d,]+(?:\.\d+)?)/);
    const wordRupeeMatch = normalizedText.match(/([\d,]+)\s*(?:રૂપિયા|રૂપિયાનો|રૂપિયાની|rs|rupees|rupiya)/i);
    const standaloneNumMatch = normalizedText.match(/(?:આપવાના|લેવાના|ચૂકવવા|₹|\b)?\s*([\d,]{3,10})/i);

    if (explicitRupeeMatch) {
      const rawAmt = explicitRupeeMatch[1].replaceAll(",", "");
      card.amount = Number(rawAmt) || null;
    } else if (wordRupeeMatch) {
      const rawAmt = wordRupeeMatch[1].replaceAll(",", "");
      card.amount = Number(rawAmt) || null;
    } else if (standaloneNumMatch) {
      const rawAmt = standaloneNumMatch[1].replaceAll(",", "");
      card.amount = Number(rawAmt) || null;
    } else {
      const lakhMatch = normalizedText.match(/(\d+(?:\.\d+)?)\s*લાખ/);
      if (lakhMatch) {
        card.amount = Number(lakhMatch[1]) * 100_000;
      } else {
        const hazarMatch = normalizedText.match(/(\d+(?:\.\d+)?)\s*હજાર/);
        if (hazarMatch) {
          card.amount = Number(hazarMatch[1]) * 1_000;
        }
      }
    }
  }

  // 2. Quantity + Unit
  const qtyMatch = normalizedText.match(/(\d+)\s*(box|બોક્સ|kg|કિલો|નંગ|pcs|piece)/i);
  if (qtyMatch) {
    card.quantity = Number(qtyMatch[1]);
    card.unit = qtyMatch[2];
    card.item = qtyMatch[2];
  } else if (patiMatch && !khokoMatch) {
    card.quantity = 1;
    card.unit = "પેટી";
    card.item = "પેટી";
  }

  // 3. Customer name
  const nameMatch = text.match(/([઀-૿a-zA-Z]+(?:ભાઈ|બેન|સાહેબ|જી|ji|sir))/i);
  if (nameMatch) {
    card.customer_name = nameMatch[1];
  }

  // 4. Due date raw & resolved
  const dateMatch = text.match(/(આજે|કાલે|kal|aaje|tomorrow|परसों|પરમદિવસે|આવતા\s*[઀-૿a-zA-Z]+|સોમવાર|મંગળવાર|બુધવાર|ગુરુવાર|શુક્રવાર|શનિવાર|રવિવાર)/i);
  if (dateMatch) {
    card.due_date_raw = dateMatch[1];
    card.due_date = resolveDueDate(card.due_date_raw);
  }

  // 5. Payment status & Trade Direction ("લેવાના છે" = Receivable Pending, "આપવાના છે" = Payable Pending)
  const isPayable = /(આપણે આપવાના|આપવાના છે|આપવાના|આપવા પડશે|આપણે એમને|we need to pay|pay him)/i.test(text);
  const isReceivable = /(લેવાના છે|લેવાના|levana|આપવા આવવાના|દેવા આવવાના|મળવાના)/i.test(text);

  if (isPayable) {
    card.payment_status = "pending";
    card.notes = "આપણે આપવાના";
  } else if (isReceivable) {
    card.payment_status = "pending";
    card.notes = "તેમની પાસે લેવાના";
  } else if (/(paid|done|આપી દીધા|મળી ગયા|ચૂકવાઈ)/i.test(text)) {
    card.payment_status = "paid";
  } else if (/(partial|અડધું|થોડું આપ્યું)/i.test(text)) {
    card.payment_status = "partial";
  } else {
    card.payment_status = "not_applicable";
  }

  // 6. Task type voting
  if (/(payment|પેમેન્ટ|ઉઘરાણી|લેવાના|levana|આપવાના|આપવા|pay)/i.test(text)) {
    card.task_type = "payment_reminder";
  } else if (/(order|ઓર્ડર|મોકલવાના|બનાવવાનો|આવવાના)/i.test(text)) {
    card.task_type = "order";
  } else if (/(deliver|ડિલિવરી|પોહચાડવા)/i.test(text)) {
    card.task_type = "delivery";
  } else if (/(call|ફોન|મળવા|યાદ કરાવો|follow)/i.test(text)) {
    card.task_type = "follow_up";
  } else {
    card.task_type = "general_task";
  }

  // 7. Next Action generation
  if (card.customer_name && card.amount) {
    card.next_action = isPayable
      ? `${card.customer_name}ને ₹${card.amount.toLocaleString("en-IN")} ચૂકવવાના (Payable Dues)`
      : `${card.customer_name} પાસેથી ₹${card.amount.toLocaleString("en-IN")} મેળવવાના (Receivable Dues)`;
  } else if (card.customer_name) {
    card.next_action = `${card.customer_name} સાથે ફોલો-અપ કરવું`;
  } else {
    card.next_action = "કાર્ય પૂર્ણ કરવું";
  }

  return card;
}

export function fallbackExtractBatch(text: string): TaskCard[] {
  if (!text || typeof text !== "string") return [fallbackExtract(text)];

  // Split multi-customer instructions by connectors (અને, તથા, અને પછી), punctuation, or when a new customer name appears
  let rawSegments = text
    .split(/(?:\r?\n|;|\.|\bઅને\b|\bતથા\b|\bઅને\s+પછી\b|,)/i)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);

  // If connectors weren't explicit, split by customer name matches
  if (rawSegments.length <= 1) {
    const customerMatches = Array.from(text.matchAll(/([઀-૿a-zA-Z]+(?:ભાઈ|બેન|સાહેબ|જી|ji|sir))/gi));
    if (customerMatches.length > 1) {
      rawSegments = [];
      for (let i = 0; i < customerMatches.length; i++) {
        const startIdx = customerMatches[i].index || 0;
        const endIdx = i < customerMatches.length - 1 ? customerMatches[i + 1].index || text.length : text.length;
        const seg = text.substring(startIdx, endIdx).trim();
        if (seg) rawSegments.push(seg);
      }
    }
  }

  if (rawSegments.length <= 1) {
    return [fallbackExtract(text)];
  }

  const cards: TaskCard[] = [];
  for (const seg of rawSegments) {
    const c = fallbackExtract(seg);
    cards.push(c);
  }

  return cards.length > 0 ? cards : [fallbackExtract(text)];
}
