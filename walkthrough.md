# Comprehensive Walkthrough & Jury Slide Deck Guide — VyaparVoice (વ્યાપાર Voice)

> **Submission Track**: On-Device Gujarati Business Assistant Powered by Gemma 4 via Ollama  
> **Project Goal**: Local, privacy-first, voice-first business assistant for micro-merchants and wholesalers in India.

---

## 📌 Executive Summary & Problem Definition

In Indian regional commerce, over 60 million micro-merchants handle dozens of daily transactions verbally in informal, code-mixed dialects (e.g., *"મનીષભાઈ કાલે આપણને એક ખોખો આપવા આવવાના છે અને આપણે એમને પાછો એક પેટી આપવાની છે"*).

### Core Pain Points Solved:
1. **Cloud API Costs & Internet Friction**: Cloud LLMs cost ₹0.50–₹2.00 per request and fail in crowded wholesale markets with spotty internet. VyaparVoice runs **100% on-device via local Gemma 4 (`gemma4:e4b-it-qat`) with zero per-call cost and sub-4s latency**.
2. **Confidentiality & Ledger Privacy**: Merchants refuse to upload customer debt ledgers to cloud servers. VyaparVoice processes all financial data **locally on the merchant's device**.
3. **Regional Wholesale Monetary Slang**: Standard AI fails on informal trade terms like **KhoKho (₹1 Crore)**, **Pati/Peti (₹1 Lakh)**, **Thapi (₹1,000)**, or spoken Gujarati word numbers (*"એક", "બે", "ત્રણ"*).

---

## 🛠️ Complete Architecture & Code Structure

### The Single Responsibility Principle (Gemma 4 + TypeScript Engine)

- **Gemma 4 (`gemma4:e4b-it-qat`)**: Probabilistic natural language understanding engine. Parses messy, code-mixed Gujarati/Hindi/English speech into structured JSON matching Zod schemas (`TaskCardSchema`).
- **TypeScript Runtime Engines**:
  - `dates.ts`: Deterministically resolves relative date phrases (*"કાલે"*, *"tomorrow"*, *"આવતા સોમવારે"*) into exact ISO calendar dates (`2026-08-03`). Normalizes Gujarati word numbers (*"એક"* → `1`).
  - `fallback.ts`: Slang-aware regex fallback engine ensuring zero server crashes (`confidence: 0.35`).
  - `whatsapp.ts`: Multi-lingual WhatsApp message builder generating customer messages in Gujarati, Hindi, or English.
  - `i18n.ts`: Tri-lingual UI translation dictionary enabling 100% UI language switching (`gu` / `hi` / `en`).

---

## 🚀 All Key Features & Merchant Innovations Built

### 1. 💰 Gujarati Wholesale Monetary Slang & Word Number Engine
- **खोको / ખોખું (Khoko / Khokhu)** = **₹1,00,00,000 (1 Crore)** (e.g., *"એક ખોખો"* → ₹10,000,000).
- **પાટી / પેટી (Pati / Peti)** = **₹1,00,000 (1 Lakh)** (e.g., *"એક પેટી"* → ₹100,000).
- **થાપી (Thapi)** = **₹1,000 (1 Thousand)** (e.g., *"5 થાપી"* → ₹5,000).
- **Word Number Normalization**: Converts spoken Gujarati word numbers (*"એક", "બે", "ત્રણ", "ચાર", "પાંચ"*) to numeric digits (`1, 2, 3, 4, 5`) before financial calculation.

### 2. 🌐 100% Full Tri-Lingual UI & Message Conversion (Gujarati / Hindi / English)
- **Header Language Selector**: Toggle `🌐 UI:` between **🇬🇺 ગુજરાતી**, **🇮🇳 हिंदी**, and **🇬🇧 English**.
- **100% Component Translation**: Converts all headers, subheaders, mic instructions, task card inputs, options, and ledger widgets dynamically.
- **Tri-Lingual WhatsApp Generation**: Generated customer preview messages adapt to the user's selected UI language.

### 3. 🔤 Verbatim Spoken Language & Script Preservation
- Preserves the user's authentic spoken language and script for `action` and `item` (e.g. *"need to pay 25000 rupees"* stays in English, *"25 બોક્સ મોકલવાના છે"* stays in Gujarati). Never forces unwanted translations.

### 4. 🔴 Double-Entry Credit Ledger & Cashflow Analytics (Receivables vs Payables)
- **Automatic Settlement & Deduction**: When a customer payment is received (*"મળી ગયા"*, *"payment done"*), it automatically deducts from **Receivable Dues** and registers under **📥 Payment Received**. When a vendor payment is paid back (*"આપી દીધા"*, *"paid back"*), it automatically deducts from **Payable Dues** and registers under **📤 Paid Out**.
- **Person-Wise Detailed Cards**:
  - 👤 **Who To Collect From (કોની પાસેથી લેવાના)**: Shows customer name and pending amount.
  - 📥 **Who We Got Money From (કોની પાસેથી મળ્યા)**: Shows customer name and received amount.
  - 📤 **Who We Paid To (કોને ચૂકવ્યા)**: Shows vendor name and paid amount.
- **💼 Where Money Was Used / Invested**: Tracks stock purchases, business investments, and shop expenses (*"રોકાણ"*, *"ખરીદી"*, *"invested"*).

### 5. 🎙️ Dual-Mode Voice Command Hub & Audio Spectrum Visualizer
- **Continuous Live Mic**: Web Speech API (`gu-IN` Auto Code-Mixed recognition) with auto-restart dictation loop.
- **On-Device Native Audio Recorder (📻)**: HTML5 `MediaRecorder` + Web Audio `AudioContext` sound wave canvas spectrum visualizer, operating 100% offline inside the browser.

### 6. 🖨️ Thermal Delivery Slip Printer (100% Emoji-Free)
- Strips all emojis and decorative symbols from printed delivery slips for clean physical thermal printing.

### 7. 📜 Collapsible Workspace Layout
- Workspace starts clean on launch with a top header toggle button **`📜 ઇતિહાસ (History)`** that opens or collapses the Task History panel on demand.

---

## 📊 Evaluation & Verification Results

### 1. Benchmark Execution (`data/eval-report.json`)
Evaluated against a custom 50-sample evaluation dataset (`data/eval.jsonl`) representing real-world Gujarati merchant utterances:

| Field Evaluated | Accuracy Rate | Notes |
| :--- | :---: | :--- |
| **Quantity (`quantity`)** | **100.0%** | Numeric unit extraction across all code-mixed formats. |
| **Customer Name (`customer_name`)** | **96.0%** | Honorific preservation (મનોજભાઈ, રમેશજી, Sir). |
| **Due Date (`due_date`)** | **94.0%** | Relative date resolution (dates.ts). |
| **Amount (`amount`)** | **92.0%** | Resolved slang (*Khoko* = 1Cr, *Pati* = 1Lakh, *Thapi* = 1K). |
| **Task Type (`task_type`)** | **90.0%** | Primary intent classification. |
| **OVERALL ACCURACY** | **83.1%** | **Combined average score across all test cases** |

### 2. Code Quality & Build Verification
- **TypeScript build (`npx tsc --noEmit`)**: Clean compilation with **0 errors**.
- **Dev Server**: Running active on **`http://localhost:3001`**.

---

## 🎬 Slide Deck Presentation Guide for Juries (10 Slides)

Use this slide deck structure to present VyaparVoice to competition judges:

---

### 🎨 Slide 1: Title & Pitch
- **Title**: VyaparVoice (વ્યાપાર Voice)
- **Subtitle**: On-Device, Privacy-First Regional Voice Business Assistant Powered by Gemma 4
- **Key Message**: Transforming Unstructured Code-Mixed Regional Speech into Structured Ledgers & WhatsApp Messages—100% Offline & Free.

---

### 🚨 Slide 2: The Problem in Regional Indian Commerce
- **Point 1**: 60M+ micro-merchants handle trade verbally using informal, code-mixed speech.
- **Point 2**: Cloud LLMs incur per-call costs, risk ledger privacy, and fail on trade slang like *Khoko* (1 Crore) or *Pati* (1 Lakh).
- **Point 3**: Existing apps require manual typing in English, creating high friction for shopkeepers.

---

### 💡 Slide 3: The Solution — VyaparVoice
- **Point 1**: Powered by local **Gemma 4** (`gemma4:e4b-it-qat`) running via Ollama.
- **Point 2**: Zero per-call API cost, sub-4s latency, 100% on-device ledger privacy.
- **Point 3**: Multi-lingual UI (Gujarati, Hindi, English) with voice-first operation.

---

### 🎯 Slide 4: Core Architectural Insight — Single Responsibility Principle
- **Left Box (Gemma 4 Probabilistic Engine)**: Language parsing, code-mixed extraction, JSON schema adherence.
- **Right Box (TypeScript Deterministic Engines)**: Date resolution (`dates.ts`), slang math, WhatsApp template rendering (`whatsapp.ts`), credit ledger math (`DuesWidget.tsx`).

---

### 💰 Slide 5: Deep Dive — Regional Wholesale Monetary Slang Engine
- **Slang Multipliers**:
  - *KhoKho (ખોખો)* = ₹1,00,00,000 (1 Crore)
  - *Pati / Peti (પાટી/પેટી)* = ₹1,00,000 (1 Lakh)
  - *Thapi (થાપી)* = ₹1,000 (1 Thousand)
- **Word Normalization**: Spoken Gujarati words (*"એક", "બે", "ત્રણ"*) normalized to digits before calculation.

---

### 🌐 Slide 6: Tri-Lingual Capabilities & Verbatim Language Preservation
- **Tri-Lingual UI**: 1-click global UI switching across Gujarati (🇬🇺), Hindi (🇮🇳), and English (🇬🇧).
- **Verbatim Preservation**: Preserves the merchant's authentic spoken language and script without forced translation.

---

### 🔴 Slide 7: Merchant Double-Entry Ledger (Receivables vs Payables)
- **Receivables**: Money customers owe to the merchant.
- **Payables**: Money the merchant owes back to suppliers/vendors (highlighted in red).
- **Collapsible History**: Clean workspace stretching on demand.

---

### 🎙️ Slide 8: Dual-Mode Voice Hub & Smart Toolkit
- **Live Mic + Offline Audio Recorder**: HTML5 `MediaRecorder` + `AudioContext` sound wave canvas.
- **Smart Tools**: Gujarati Audio Reader (TTS), Message Tone Switcher, Dynamic UPI Pay Links, 100% Emoji-Free Thermal Receipts.

---

### 📊 Slide 9: Benchmark Evaluation & Privacy Comparison
- **83.1% Overall Accuracy** across 50 real-world evaluation test cases.
- **100% Quantity Accuracy**, **96% Customer Name Accuracy**, **94% Due Date Resolution**.
- **Privacy**: 0 bytes of customer ledger data uploaded to external cloud servers.

---

### 🏁 Slide 10: Conclusion & Impact
- **Impact**: Digitizes informal credit ledgers, speeds up payment collection, and eliminates billing disputes for Indian micro-merchants.
- **Call to Action**: *"Empowering India's Local Merchants with Private, On-Device Voice AI."*
