# VyaparVoice — On-Device Gujarati Voice-First Business Assistant

### Inspiration

In Indian regional markets, over 60 million micro-merchants, shopkeepers, wholesalers, and distributors handle dozens of daily business transactions verbally in informal, code-mixed dialects (e.g., "મનીષભાઈ કાલે આપણને એક ખોખો આપવા આવવાના છે અને આપણે એમને પાછો એક પેટી આપવાની છે").

Traditional cloud-based AI solutions introduce three fundamental problems:
1. High per-call API subscription costs and network latency in crowded wholesale markets.
2. Severe data privacy risks when uploading confidential customer debt ledgers and transaction balances to cloud servers.
3. Inability to recognize informal regional trade slang such as "Khoko" (1 Crore / 10 Million Rupees), "Pati/Peti" (1 Lakh / 100 Thousand Rupees), "Thapi" (1 Thousand Rupees), or spoken Gujarati word numbers ("એક", "બે", "ત્રણ").

VyaparVoice solves this local problem by providing a 100% local, privacy-first, voice-first business assistant powered by Gemma 4. It transforms unstructured Gujarati, Hindi, English, and Code-Mixed voice commands into structured task cards, resolves relative dates deterministically, generates multi-lingual WhatsApp customer messages, and tracks both credit receivables (money customers owe us) and vendor payables (money we owe back to suppliers)—operating entirely on-device with zero per-call costs.

---

### How we built it

VyaparVoice was built around the Single Responsibility Principle, separating probabilistic language understanding from deterministic business execution:

- **Gemma Model Selected**: Powered by Gemma 4 (`gemma4:e4b-it-qat`), running locally on-device via Ollama IPv4 endpoint (`http://127.0.0.1:11434`).
- **Constrained Schema Decoding & System Prompt Engineering**: Implemented constrained decoding by passing `TASK_CARD_JSON_SCHEMA` to force Gemma 4 to output strictly structured JSON. We designed a multilingual system prompt with code-mixed few-shot examples that instruct Gemma 4 to parse messy input without forcibly translating spoken English, Hindi, or Gujarati script.
- **Deterministic Post-Processing Engines**:
  - Date Parser (`dates.ts`): Resolves relative date phrases ("કાલે", "tomorrow", "આવતા સોમવારે") into exact ISO calendar dates using pure TypeScript logic.
  - Slang & Word Normalizer (`dates.ts` & `fallback.ts`): Normalizes spoken Gujarati word numbers ("એક", "બે", "ત્રણ") to digits and evaluates wholesale monetary slang (Khoko = ₹10,000,000, Pati/Peti = ₹100,000, Thapi = ₹1,000).
  - WhatsApp Generator (`whatsapp.ts`): Renders customer messages in Gujarati, Hindi, or English matching the user's selected UI language.
- **Frameworks and Technology Stack**:
  - Next.js 15 (App Router), React, TypeScript, Tailwind CSS, Google Noto Sans Gujarati font.
  - Zod Schema Validation (`TaskCardSchema`).
  - Web Speech API (`gu-IN` Auto Code-Mixed recognition) + Native HTML5 `MediaRecorder` + Web Audio `AudioContext` sound wave canvas spectrum visualizer for 100% offline local mic audio capture.
  - Custom i18n Dictionary (`i18n.ts`) enabling 100% UI translation across Gujarati, Hindi, and English.

---

### The Prototype

- **Demo Video**: [Insert Link to your 2-minute Demo Video here]
- **Kaggle Notebook / GitHub Repository**: [Insert Link to your Kaggle Notebook / GitHub Repo here]

---

### Challenges we ran into

1. **Parsing Spoken Gujarati Word Numbers and Wholesale Slang**:
   Web speech engines transcribe spoken numbers as Gujarati words ("એક", "બે", "ત્રણ") rather than numeric digits ("1", "2", "3"). Standard regex and LLM extractors failed when encountering phrases like "એક ખોખો" or "એક પેટી". We built a custom Gujarati word-number normalizer (`normalizeDigits`) and mapped wholesale slang multipliers (Khoko = ₹1 Crore, Pati/Peti = ₹1 Lakh, Thapi = ₹1,000) to ensure accurate financial calculations.

2. **IPv4 Host Binding and Zero-Downtime Resilience**:
   Node.js `fetch` (`undici`) default-resolves `localhost` to IPv6 `::1:11434`, whereas local Ollama services bind to IPv4 `127.0.0.1:11434`. We diagnosed the connection drops, explicitly bound the runtime client to IPv4, and built a fallback regex extractor (`fallback.ts`) guaranteeing zero 500 server errors even if the local model service is pre-warming or restarting.

3. **Verbatim Language Preservation vs Forced Translation**:
   Merchants frequently mix languages within a single sentence. Initial system prompts forcibly translated English or Hindi words into Gujarati. We refined the system prompt and few-shot training set to strictly enforce verbatim language and script preservation for action phrases and items.

4. **Continuous Speech Dictation vs Browser Cloud Limitations**:
   Chrome Web Speech API requires cloud connectivity (`speech.googleapis.com`). To guarantee 100% offline capability, we implemented seamless auto-fallback to an on-device HTML5 MediaRecorder with a real-time Web Audio spectrum canvas visualizer.
