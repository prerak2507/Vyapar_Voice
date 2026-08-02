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
    // Robust monetary extraction: ₹5000, 5000 રૂપિયા, 5000 rs
    const explicitRupeeMatch = normalizedText.match(/₹\s*([\d,]+(?:\.\d+)?)/);
    const wordRupeeMatch = normalizedText.match(/([\d,]+)\s*(?:રૂપિયા|રૂપિયાનો|રૂપિયાની|rs|rupees|rupiya)/i);
    const moneyContextMatch = normalizedText.match(/(?:પાસે|પાસેથી|પાછળ|₹)?\s*([\d,]{3,9})\s*(?:રૂપિયા|રૂપિયાનો|ના\s*લેવાના|ના\s*આપવાના|લેવાના|આપવાના|₹)/i);

    if (explicitRupeeMatch) {
      const rawAmt = explicitRupeeMatch[1].replaceAll(",", "");
      card.amount = Number(rawAmt) || null;
    } else if (wordRupeeMatch) {
      const rawAmt = wordRupeeMatch[1].replaceAll(",", "");
      card.amount = Number(rawAmt) || null;
    } else if (moneyContextMatch) {
      const rawAmt = moneyContextMatch[1].replaceAll(",", "");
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

  // 2. Phone Number Extraction (10-digit Indian phone numbers starting with 6-9)
  const phoneMatch = text.match(/(?:નંબર|મોબાઈલ|ફોન|mobile|phone)?\s*([6-9]\d{9})\b/i);
  if (phoneMatch) {
    card.customer_phone = phoneMatch[1];
  }

  // 3. Quantity + Unit + Item Extraction (Weight/Volume/Pieces: vastu, kg, kilo, liter, box, nag)
  const qtyUnitMatch = normalizedText.match(/(\d+)\s*(vastu|વસ્તુ|kg|કિલો|kilo|કિલોગ્રામ|liter|લીટર|litre|ton|ટન|box|બોક્સ|નંગ|pcs|piece|ગોણી|bag)/i);
  if (qtyUnitMatch) {
    card.quantity = Number(qtyUnitMatch[1]);
    card.unit = qtyUnitMatch[2];
    card.item = qtyUnitMatch[2];
  } else if (patiMatch && !khokoMatch) {
    card.quantity = 1;
    card.unit = "પેટી";
    card.item = "પેટી";
  }

  // 4. Customer Name Extraction
  const nameMatch = text.match(/([઀-૿a-zA-Z]+(?:ભાઈ|બેન|સાહેબ|જી|ji|sir))/i);
  if (nameMatch) {
    card.customer_name = nameMatch[1];
  }

  // 5. Priority Extraction (urgent, તાત્કાલિક, અર્જન્ટ, આજે જ)
  if (/(urgent|અર્જન્ટ|તાત્કાલિક|આજે\s*જ|જલ્દી|emergency)/i.test(text)) {
    card.priority = "high";
  } else {
    card.priority = "normal";
  }

  // 6. Due Date Raw & ISO Resolution (Support "3 8 2026", "ત્રણ આઠ 2026", "15 August 2026", "15 ઓગસ્ટ 2026", "3/8/2026", "કાલે")
  const dateMatchPattern = text.match(
    /(\d{1,2}[\s/.-]+\d{1,2}[\s/.-]+\d{4}|\d{1,2}[\s/.-]+(?:january|february|march|april|may|june|july|august|september|october|november|december|જાન્યુઆરી|ફેબ્રુઆરી|માર્ચ|એપ્રિલ|મે|જૂન|જુલાઈ|ઓગસ્ટ|સપ્ટેમ્બર|ઓક્ટોબર|નવેમ્બર|ડિસેમ્બર|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec)(?:[\s/.-]+\d{4})?|ત્રણ\s+આઠ\s+\d{4}|[૧-૯1-9]{1,2}\s+[અ-હa-z]+\s+\d{4}|આજે|કાલે|kal|aaje|tomorrow|પરસો|પરમદિવસે|આવતા\s*[઀-૿a-zA-Z]+|સોમવાર|મંગળવાર|બુધવાર|ગુરુવાર|શુક્રવાર|શનિવાર|રવિવાર)/i
  );

  if (dateMatchPattern) {
    card.due_date_raw = dateMatchPattern[1];
    card.due_date = resolveDueDate(card.due_date_raw);
  } else {
    // Check normalized digits for "3 8 2026"
    const normDateMatch = normalizedText.match(/(\d{1,2}\s+\d{1,2}\s+\d{4})/);
    if (normDateMatch) {
      card.due_date_raw = normDateMatch[1];
      card.due_date = resolveDueDate(card.due_date_raw);
    }
  }

  // 7. Payment status & Trade Direction ("લેવાના છે" = Receivable Pending, "આપવાના છે" = Payable Pending)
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

  // 8. Task type voting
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

  // 9. Next Action generation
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

  let rawSegments = text
    .split(/(?:\r?\n|;|\.|\bઅને\b|\bતથા\b|\bઅને\s+પછી\b|,)/i)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);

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
