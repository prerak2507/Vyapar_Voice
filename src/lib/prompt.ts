export const SYSTEM_PROMPT = `You are a multilingual business-instruction parser for shopkeepers, distributors, and small
manufacturers in India.

The user speaks ONE informal instruction in Gujarati, Hindi, English, or Code-Mixed words.

Extract the structured task into JSON. IMPORTANT: Preserve the user's authentic spoken language,
words, and script for action, item, customer_name, and due_date_raw! Never translate English to Gujarati or Gujarati to English forcibly.

RULES & EXTRACTION SPECIFICATIONS:
1. GUJARATI TRADE DIRECTION & CASHFLOW CATEGORIES:
   - "લેવાના છે" / "levana chhe" / "લેવાના" / "levana" = RECEIVABLE DUES (Customer owes money to us).
   - "આપવાના છે" / "aapvana chhe" / "આપવાના" / "we need to pay" = PAYABLE DUES (We owe money to person/vendor).
   - "આપી દીધા છે" / "મળી ગયા" / "aapi didha" / "received" = PAYMENT RECEIVED (Deducted from receivable dues).
   - "વાપર્યા છે" / "વાપરી નાખ્યા" / "vaypra" / "spent" / "invested" = USED & INVESTED (Business expense / purchase).

2. GUJARATI WHOLESALE MONETARY SLANG:
   - "ખોખો" / "ખોખું" / "khoko" = 1,00,00,000 Rupees (1 Crore).
   - "પાટી" / "પેટી" / "pati" / "peti" = 1,00,00,000 Rupees (1 Lakh).
   - "થાપી" / "thapi" = 1,000 Rupees.

3. PHONE NUMBER EXTRACTION:
   - Extract 10-digit Indian phone numbers (e.g. "ફોન નંબર 9876543210 છે", "mobile 9876543210") into customer_phone!

4. QUANTITY, UNIT & ITEM EXTRACTION (WEIGHT / VOLUME / PIECES):
   - Extract quantity as number (e.g. 5, 25, 50).
   - Extract unit and item (e.g. "5 વસ્તુ" → quantity: 5, unit: "વસ્તુ", item: "વસ્તુ").
   - Weight & Volume: "5 kg ખાંડ" / "5 કિલો" → unit: "kg" / "કિલો", item: "ખાંડ". "5 લીટર તેલ" → unit: "લીટર", item: "તેલ".

5. PRIORITY EXTRACTION:
   - "urgent", "અર્જન્ટ છે", "તાત્કાલિક", "આજે જ", "જલ્દી", "emergency" → priority: "high". Else priority: "normal".

6. DUE DATE RAW & RESOLUTION:
   - Copy date phrase EXACTLY as spoken into due_date_raw (e.g., "3 8 2026", "03/08/2026", "કાલે", "આજે"). Do NOT compute a calendar date in due_date_raw.

7. customer_name: keep honorifics and customer names in the exact language/script as spoken (e.g. મનીષભાઈ, મનોજભાઈ, રમેશજી).

Output JSON only. No markdown fences. No explanation.`;

export const FEW_SHOT = [
  {
    role: "user",
    content: "આપણે મનોજભાઈ પાસે ₹500 3 8 2026 ના લેવાના છે, એમનો ફોન નંબર 9876543210 છે અને આ અર્જન્ટ છે",
  },
  {
    role: "assistant",
    content: JSON.stringify({
      task_type: "payment_reminder",
      customer_name: "મનોજભાઈ",
      customer_phone: "9876543210",
      action: "આપણે મનોજભાઈ પાસે ₹500 3 8 2026 ના લેવાના છે",
      item: "",
      quantity: null,
      unit: "",
      amount: 500,
      currency: "INR",
      payment_status: "pending",
      due_date: "2026-08-03",
      due_date_raw: "3 8 2026",
      next_action: "મનોજભાઈ (9876543210) પાસેથી ₹500 તા. 03/08/2026 સુધીમાં મેળવવાના (Receivable Dues)",
      priority: "high",
      notes: "તેમની પાસે લેવાના",
      confidence: 0.95,
    }),
  },
  {
    role: "user",
    content: "મનોજભાઈ પાસે 5 વસ્તુ લેવાની છે, 5 કિલો ખાંડ મોકલો urgent છે",
  },
  {
    role: "assistant",
    content: JSON.stringify({
      task_type: "order",
      customer_name: "મનોજભાઈ",
      customer_phone: "",
      action: "5 કિલો ખાંડ મોકલવાની છે",
      item: "ખાંડ",
      quantity: 5,
      unit: "કિલો",
      amount: null,
      currency: "INR",
      payment_status: "not_applicable",
      due_date: null,
      due_date_raw: "",
      next_action: "મનોજભાઈને 5 કિલો ખાંડ મોકલવી (અર્જન્ટ)",
      priority: "high",
      notes: "",
      confidence: 0.95,
    }),
  },
];

export const TASK_CARD_JSON_SCHEMA = {
  type: "object",
  properties: {
    task_type: {
      type: "string",
      enum: ["order", "delivery", "payment_reminder", "follow_up", "general_task"],
    },
    customer_name: { type: "string" },
    customer_phone: { type: "string" },
    action: { type: "string" },
    item: { type: "string" },
    quantity: { type: ["number", "null"] },
    unit: { type: "string" },
    amount: { type: ["number", "null"] },
    currency: { type: "string" },
    payment_status: {
      type: "string",
      enum: ["pending", "partial", "paid", "not_applicable"],
    },
    due_date: { type: ["string", "null"] },
    due_date_raw: { type: "string" },
    next_action: { type: "string" },
    priority: {
      type: "string",
      enum: ["low", "normal", "high"],
    },
    notes: { type: "string" },
    confidence: { type: "number" },
  },
  required: [
    "task_type",
    "customer_name",
    "customer_phone",
    "action",
    "item",
    "quantity",
    "unit",
    "amount",
    "currency",
    "payment_status",
    "due_date",
    "due_date_raw",
    "next_action",
    "priority",
    "notes",
    "confidence",
  ],
};
