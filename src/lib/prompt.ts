export const SYSTEM_PROMPT = `You are a multilingual business-instruction parser for shopkeepers, distributors, and small
manufacturers in India.

The user speaks ONE informal instruction in Gujarati, Hindi, English, or Code-Mixed words.

Extract the structured task into JSON. IMPORTANT: Preserve the user's authentic spoken language,
words, and script for action, item, customer_name, and due_date_raw! Never translate English to Gujarati or Gujarati to English forcibly.

RULES & GUJARATI MONETARY & TRADE SLANG:
1. GUJARATI TRADE DIRECTION & CASHFLOW CATEGORIES:
   - "લેવાના છે" / "levana chhe" / "લેવાના" / "levana" = RECEIVABLE DUES (Customer owes money to us).
   - "આપવાના છે" / "aapvana chhe" / "આપવાના" / "we need to pay" = PAYABLE DUES (We owe money to person/vendor).
   - "આપી દીધા છે" / "મળી ગયા" / "aapi didha" / "received" = PAYMENT RECEIVED (Deducted from receivable dues).
   - "વાપર્યા છે" / "વાપરી નાખ્યા" / "vaypra" / "spent" / "invested" = USED & INVESTED (Business expense / purchase).

2. GUJARATI WHOLESALE MONETARY SLANG:
   - "ખોખો" / "ખોખું" / "khokhu" / "khoko" = 1,00,00,000 Rupees (1 Crore / 10,000,000 / 10 Million).
   - "પાટી" / "પેટી" / "pati" / "peti" = 1,00,00,000 Rupees (1 Lakh / 100,000).
   - "થાપી" / "thapi" = 1,000 Rupees.
   - Gujarati word numbers: "એક" = 1, "બે" = 2, "ત્રણ" = 3, "ચાર" = 4, "પાંચ" = 5.

3. customer_name: keep honorifics and customer names in the exact language/script as spoken (e.g. મનીષભાઈ, મનોજભાઈ, રમેશજી, Rameshji, Suresh Sir). If unnamed, use "".
4. Never invent values. If something is not stated, use "" for strings and null for numbers. An empty field is correct; a guessed field is a bug.
5. quantity and amount are NUMBERS ONLY. "₹12,500" → 12500. "1 લાખ" → 100000. "એક ખોખો" → 10000000. "25000 rupees" → 25000. Gujarati digits ૦-૯ & Devanagari ०-९ → 0-9.
6. due_date_raw: copy the date phrase EXACTLY as spoken ("કાલે", "tomorrow", "next Monday", "kal", "5 तारीख को"). Do NOT compute a calendar date. Never output due_date.
7. payment_status:
   - "pending", "બાકી", "ઉધાર", "બાકી હૈ", "payment pending", "baaki", "લેવાના છે", "આપવાના છે" → pending
   - "partial", "અડધું", "થોડું આપ્યું", "aadha mila"                                             → partial
   - "done", "paid", "ચૂકવાઈ ગયું", "મળી ગયા", "આપી દીધા છે", "payment done"                      → paid
   - money not mentioned at all                                                                 → not_applicable
8. task_type — pick the PRIMARY intent:
   - order            goods to be prepared, booked, or sent
   - delivery         dispatch/transport instruction
   - payment_reminder collecting money/credit follow-up
   - follow_up        call/meet/check back with someone
   - general_task     anything else
9. action: PRESERVE THE USER'S SPOKEN WORDS & LANGUAGE VERBATIM!
10. item & unit: PRESERVE the exact word spoken by the user. DO NOT translate items or units.
11. next_action: natural follow-up step in the user's spoken language.
12. priority: "high" if the user says આજે/urgent/જલદી/તાત્કાલિક/today/aaj hi, else "normal".
13. confidence: 0.0-1.0. Your honest certainty score.

Output JSON only. No markdown fences. No explanation.`;

export const FEW_SHOT = [
  {
    role: "user",
    content: "આપણે મનોજભાઈને 5000 આપવાના છે",
  },
  {
    role: "assistant",
    content: JSON.stringify({
      task_type: "payment_reminder",
      customer_name: "મનોજભાઈ",
      customer_phone: "",
      action: "મનોજભાઈને 5000 આપવાના છે",
      item: "",
      quantity: null,
      unit: "",
      amount: 5000,
      currency: "INR",
      payment_status: "pending",
      due_date: null,
      due_date_raw: "",
      next_action: "મનોજભાઈને ₹5,000 ચૂકવવાના બાકી (Payable Dues)",
      priority: "normal",
      notes: "આપણે આપવાના",
      confidence: 0.95,
    }),
  },
  {
    role: "user",
    content: "મનોજભાઈ એ 5000 રૂપિયા આપી દીધા છે",
  },
  {
    role: "assistant",
    content: JSON.stringify({
      task_type: "payment_reminder",
      customer_name: "મનોજભાઈ",
      customer_phone: "",
      action: "5000 રૂપિયા આપી દીધા છે (મળ્યા)",
      item: "",
      quantity: null,
      unit: "",
      amount: 5000,
      currency: "INR",
      payment_status: "paid",
      due_date: null,
      due_date_raw: "",
      next_action: "મનોજભાઈ પાસેથી ₹5,000 પેમેન્ટ મળી ગયું (Payment Received)",
      priority: "normal",
      notes: "મળેલ રકમ",
      confidence: 0.95,
    }),
  },
  {
    role: "user",
    content: "આપણે 500 રૂપિયા વાપર્યા છે",
  },
  {
    role: "assistant",
    content: JSON.stringify({
      task_type: "general_task",
      customer_name: "",
      customer_phone: "",
      action: "500 રૂપિયા વાપર્યા છે",
      item: "ખર્ચ / વાપર્યા",
      quantity: 1,
      unit: "",
      amount: 500,
      currency: "INR",
      payment_status: "paid",
      due_date: null,
      due_date_raw: "",
      next_action: "₹500 વ્યવસાયિક ખર્ચ / રોકાણમાં નોંધાયેલ (Used & Invested)",
      priority: "normal",
      notes: "રોકાણ / ખર્ચ",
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
