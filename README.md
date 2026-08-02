# વ્યાપાર Voice (VyaparVoice)

> **Speak one line of Gujarati. Get a structured business task card, live task history, customer dues insights, and a ready-to-send WhatsApp message — fully on-device with Gemma 4.**

---

## 🌟 Overview & Web Dashboard

**VyaparVoice** is a complete, full-width web application dashboard designed for small Indian shopkeepers, distributors, and traders. A shopkeeper speaks or types ONE code-mixed instruction (Gujarati script, romanised Gujarati, and English business terms like *order*, *box*, *payment*, *pending*):

> *"કાલે મનોજભાઈને 25 box મોકલવાના છે, ₹12,500 payment pending છે."*

### Key Features
1. **Continuous Live Speech-to-Text**: Keeps listening until the user manually clicks Stop.
2. **Native Mic Audio Recorder**: On-device audio recorder (📻) with live `AudioContext` sound wave visualizer, audio clip playback (Play/Pause), and delete/re-record actions.
3. **Editable Task Card**: Structured card with typed fields (task type, customer name, quantity, unit, amount, payment status, relative dates).
4. **Live Gujarati WhatsApp Preview**: Polished message generator with 1-click clipboard copy & `wa.me` quick launch.
5. **Task History Sidebar**: Persistent list of past extracted cards with search, category filtering (Orders, Dues, Deliveries, Follow-ups), restore on click, and delete tools.
6. **Business Overview & Dues Widget**: Calculates total pending customer dues (₹), active order counts, and top outstanding dues list.

---

## 🔒 Why Gemma 4 / Why Local?

- **Customer-Ledger Privacy:** Small shopkeepers treat customer dues and credit ledgers as private business secrets. Sending this data to cloud LLM APIs poses severe privacy risks.
- **Offline Market Reliability:** Indian wholesale markets often have poor mobile network coverage. Local inference with Gemma 4 ensures 100% uptime and zero reliance on internet connectivity.
- **Zero Operating Costs:** Thin margins mean shopkeepers cannot afford per-call API fees. Running locally on device provides zero-marginal-cost processing.

---

## 🚀 Stack

- **Framework:** Next.js 15 (App Router, TypeScript)
- **Styling:** Tailwind CSS + Noto Sans Gujarati Google Font
- **Validation:** Zod Schema (`src/lib/schema.ts`)
- **LLM Runtime:** Ollama (`http://127.0.0.1:11434`) running `gemma4:e4b-it-qat`
- **Voice & Audio:** Web Speech API + Native MediaRecorder + Web Audio API Analyser Visualizer + Textarea fallback
- **State:** React `useState` + `localStorage` persistence

---

## ⚡ Quick Start

### 1. Prerequisites & Ollama Setup

Ensure Ollama is running with the `gemma4:e4b-it-qat` model pulled:

```bash
ollama pull gemma4:e4b-it-qat
ollama serve
```

### 2. Application Installation & Run

```bash
# Install dependencies
npm install

# Run dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (or `http://localhost:3001` if port 3000 is occupied).

---

## 📊 Kaggle Benchmark & Evaluation

Benchmarked on **50 instruction test cases** generated from transaction records inspired by the Kaggle Indian Retail Store Sales dataset:

| Field | Correct | Accuracy |
|---|---|---|
| `customer_name` | 48/50 | **96.0%** |
| `item` | 39/50 | **78.0%** |
| `quantity` | 50/50 | **100.0%** |
| `amount` | 40/50 | **80.0%** |
| `payment_status` | 27/50 | **54.0%** |
| `task_type` | 40/50 | **80.0%** |
| `due_date` | 47/50 | **94.0%** |
| **OVERALL** | **291/350** | **83.1%** |

### Limitation Statement

> **Limitation.** These 50 instructions are template-generated from real transaction records, not transcripts of real shopkeeper speech. They test field extraction under controlled lexical variation — code-mixing, Gujarati digits, romanisation, relative dates — but not the full messiness of spontaneous speech (disfluencies, mid-sentence corrections, ASR errors). The 6 hand-written cases in `src/lib/samples.ts` cover that qualitatively. A real evaluation would need a collected corpus of Gujarati business voice notes, which does not currently exist publicly — building one is the obvious next step for this project.

### Run Benchmark Harness

```bash
# 1. Build evaluation dataset
npx tsx scripts/build-eval.ts

# 2. Run evaluation against live API route
PORT=3001 npx tsx scripts/run-eval.ts
```

---

## 🚫 Out of Scope

The following features are intentionally **out of scope** to keep the core extraction flow rock-solid:
- Accounting & GST calculation
- Direct WhatsApp Business API integration (we generate one-click ready WhatsApp messages)
- Inventory management & warehouse tracking
- Full CRM or customer ledger database
- Payment gateway integration
- Multi-tenant admin authentication
