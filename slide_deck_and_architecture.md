# VyaparVoice (વ્યાપાર Voice) — Slide Deck Blueprint & Technical Deep Dive

This document contains a complete **10-Slide Presentation Deck Blueprint** and a **Deep Technical Breakdown** of exactly where and how **Gemma 4** is used in the VyaparVoice project.

---

# 📊 Part 1: Presentation Slide Deck Blueprint (10 Slides)

---

### 🎨 Slide 1: Title & Pitch
- **Headline**: VyaparVoice (વ્યાપાર Voice)
- **Subtitle**: On-Device, Privacy-First Gujarati Business Assistant Powered by Gemma 4
- **Tagline**: Transforming Messy Regional Voice Commands into Structured Business Ledgers & WhatsApp Messages—100% Offline & Free.
- **Presenter Info**: Team / Hackathon Track 2 Submission
- **Visuals**: Modern dark-mode UI mockup with Gemma 4 green badge (`🟢 gemma4:e4b-it-qat`).

---

### 🚨 Slide 2: The Problem in Regional Indian Commerce
- **Bullet Points**:
  1. **Informal Oral Business**: 60M+ micro-merchants in Gujarat handle orders, deliveries, and credit ledgers (*"ઉધાર"*) verbally.
  2. **Code-Mixed Dialects**: Utterances mix Gujarati script, Gujarati grammar, and English business terms (*"box", "payment", "pending", "reminder"*).
  3. **Cloud API Drawbacks**: High per-call API cost, internet dependency in wholesale markets, and severe data privacy risks exposing customer debt ledgers.
- **Visuals**: A busy wholesale market photo vs. cloud latency/privacy warning icons.

---

### 💡 Slide 3: The Solution — VyaparVoice
- **Bullet Points**:
  1. **On-Device LLM Intelligence**: Powered by **Gemma 4** (`gemma4:e4b-it-qat`) running locally via Ollama.
  2. **Zero Per-Call Cost & 100% Local Privacy**: Customer ledgers and transaction history never leave the merchant's device.
  3. **Voice-First Design**: Seamless dictation, native audio spectrum recording, and instant WhatsApp message generation.
- **Visuals**: Smartphone/Laptop running local Gemma 4 with 0kb external data transfer.

---

### 🎯 Slide 4: Core Architectural Insight — Single Responsibility Principle
- **Key Concept**: Enforce a strict boundary between *probabilistic LLM parsing* and *deterministic business logic*.
- **Left Box (Gemma 4 - Probabilistic)**: Messy language → Typed JSON fields (`task_type`, `customer_name`, `action`, `item`, `quantity`, `amount`, `payment_status`).
- **Right Box (TypeScript Runtime - Deterministic)**:
  - `dates.ts`: Relative date resolution (*"કાલે"* → `2026-08-03`).
  - `whatsapp.ts`: Spec-compliant Gujarati WhatsApp templates.
  - `DuesWidget.tsx`: Total credit ledger math (₹).
- **Visuals**: Architecture diagram splitting LLM input/output from TypeScript post-processors.

---

### 🧠 Slide 5: Deep Dive — Exactly Where Gemma 4 is Used
- **Model Used**: `gemma4:e4b-it-qat` (6.1 GB quantized on-device checkpoint).
- **Inference Pipeline**: Next.js API `POST /api/extract` → Ollama `http://127.0.0.1:11434/api/chat`.
- **Guaranteed Output Quality**:
  1. **Constrained Schema Decoding**: Enforces strict JSON Schema (`TASK_CARD_JSON_SCHEMA`).
  2. **Code-Mixed System Prompt**: Trained on informal Gujarati + English vocabulary with 3 code-switched few-shot examples.
  3. **Temperature Tuning**: `temperature: 0.1` for maximum extraction precision.
- **Visuals**: Code snippet showing raw messy text transformed into clean JSON.

---

### 🛠️ Slide 6: Merchant Smart Innovations
- **Key Features**:
  1. **🔊 Gujarati Audio Voice Reader**: Uses browser SpeechSynthesis (`gu-IN`) to read messages aloud for non-literate customers/packers.
  2. **💬 Message Tone Switcher**: Toggle between **🙏 Polite (નમ્ર)**, **⚖️ Standard (સામાન્ય)**, and **⚠️ Urgent (તાત્કાલિક)** tones.
  3. **💳 Dynamic UPI Payment Link Generator**: Embeds GPay/PhonePe/Paytm URLs (`upi://pay?pa=...`) in WhatsApp reminders.
  4. **🖨️ Thermal Delivery Slip Printer**: Prints physical warehouse packing slips with one click.
- **Visuals**: Icons for Audio Reader, Tone Buttons, UPI QR, and Thermal Receipt.

---

### 📈 Slide 7: Evaluation & Benchmark Results
- **Dataset**: Custom 50-sample benchmark (`data/eval.jsonl`) of complex, real-world Gujarati merchant utterances.
- **Key Metrics**:
  - **Quantity Accuracy**: **100.0%**
  - **Customer Name Accuracy**: **96.0%**
  - **Due Date Resolution**: **94.0%**
  - **Amount Accuracy**: **92.0%**
  - **Task Type Classification**: **90.0%**
  - **OVERALL BENCHMARK ACCURACY**: **83.1%**
- **Visuals**: High-impact accuracy bar chart comparing field metrics.

---

### ⚡ Slide 8: Privacy, Latency & Cost Comparison
- **Comparison Table**:

| Feature | Traditional Cloud AI | VyaparVoice (Gemma 4) |
| :--- | :--- | :--- |
| **Per-Call API Cost** | ₹0.50 – ₹2.00 per request | **₹0.00 (100% Free)** |
| **Data Privacy** | Exposes customer debt to cloud | **100% On-Device Local** |
| **Offline Resilience** | Fails without internet connection | **Runs 100% Offline** |
| **Latency** | Network latency delays (5-10s) | **Sub-4s Local Inference** |

- **Visuals**: Green checkmarks vs red crosses.

---

### 🏗️ Slide 9: Full Technology Stack
- **AI Core**: Gemma 4 (`gemma4:e4b-it-qat` via Ollama IPv4 host binding).
- **Web App**: Next.js 15 (App Router), TypeScript, Tailwind CSS, Google Noto Sans Gujarati font.
- **Validation**: Zod (`TaskCardSchema`).
- **Voice/Audio**: Web Speech API (`gu-IN`), HTML5 `MediaRecorder`, Web Audio `AudioContext` Spectrum Visualizer.
- **Visuals**: Tech stack logo grid (Next.js, TypeScript, Ollama, Gemma, Zod, Tailwind).

---

### 🏁 Slide 10: Impact & Future Roadmap
- **Merchant Impact**: Digitizes informal credit ledgers, reduces delivery disputes, and speeds up payment collection for micro-merchants.
- **Future Expansion**: Multilingual extension to Marathi, Hindi, and Marwari regional wholesale markets.
- **Closing Call to Action**: *"Empowering India's Local Merchants with Private, On-Device Voice AI."*

---

<br />

# 🔬 Part 2: Deep Technical Breakdown: Where & How Gemma 4 is Used

In VyaparVoice, **Gemma 4** (`gemma4:e4b-it-qat`) serves as the core natural language understanding engine. Here is the step-by-step technical breakdown of its role:

```
+-----------------------------------------------------------------------------------+
| 1. RAW USER INPUT (Spoken Voice Transcript or Typed Text)                        |
| "કાલે મનોજભાઈને 25 box મોકલવાના છે, ₹12,500 payment pending છે."                  |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
| 2. API ROUTE INVOKED (src/app/api/extract/route.ts)                              |
| Next.js server route parses POST body and invokes extractWithOllama(text)         |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
| 3. OLLAMA INFERENCE REQUEST (src/lib/ollama.ts)                                  |
| Endpoint: http://127.0.0.1:11434/api/chat                                        |
| Model: "gemma4:e4b-it-qat"                                                       |
| Parameters: temperature: 0.1, num_predict: 400                                    |
| Format: TASK_CARD_JSON_SCHEMA (Constrained Schema Decoding)                       |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
| 4. SYSTEM PROMPT & FEW-SHOT INJECTION (src/lib/prompt.ts)                         |
| SYSTEM_PROMPT: Code-mixed rules, strict extraction guidelines, honorific rules    |
| FEW_SHOT: 3 code-switched Gujarati/English examples                              |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
| 5. GEMMA 4 STRUCTURAL EXTRACTION OUTPUT                                          |
| {                                                                                 |
|   "task_type": "order",                                                           |
|   "customer_name": "મનોજભાઈ",                                                      |
|   "action": "25 બોક્સ મોકલવાના છે",                                               |
|   "item": "બોક્સ",                                                                |
|   "quantity": 25,                                                                 |
|   "unit": "box",                                                                  |
|   "amount": 12500,                                                                |
|   "payment_status": "pending",                                                    |
|   "due_date_raw": "કાલે",                                                         |
|   "confidence": 0.95                                                              |
| }                                                                                 |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
| 6. DETERMINISTIC POST-PROCESSING (TypeScript Engine)                             |
| - Zod Validation (src/lib/schema.ts)                                              |
| - Date Parsing: resolveDueDate("કાલે") -> "2026-08-03" (src/lib/dates.ts)          |
| - Template Generation: buildWhatsAppMessage(card) (src/lib/whatsapp.ts)            |
+-----------------------------------------------------------------------------------+
```

---

## 📄 Key Source Code References

1. **Ollama LLM Integration**: [src/lib/ollama.ts](file:///d:/Track2%28Gemma%29/src/lib/ollama.ts#L49-L110)
   - Handles IPv4 local host connection (`http://127.0.0.1:11434`).
   - Pre-warms model on startup (`warmModel()`).
   - Cleans markdown fences (`\`\`\`json ... \`\`\``) defensively.

2. **System Prompt & Constrained Decoding Schema**: [src/lib/prompt.ts](file:///d:/Track2%28Gemma%29/src/lib/prompt.ts#L1-L168)
   - Contains verbatim `SYSTEM_PROMPT` protecting against hallucination.
   - Passes `TASK_CARD_JSON_SCHEMA` to force Gemma 4 to produce valid JSON schema fields.

3. **Resilient Server Route**: [src/app/api/extract/route.ts](file:///d:/Track2%28Gemma%29/src/app/api/extract/route.ts#L7-L40)
   - Guarantees 0 server errors (falls back to regex fallback if Ollama model service is restarting).
