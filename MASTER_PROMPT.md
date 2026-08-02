# MASTER PROMPT — VyaparVoice

**How to use:** put `CLAUDE.md` and `AGENTS.md` in the project root, then paste everything
between the `═══` lines below into Claude Code (or Cursor / Windsurf) as your **first message**.
It is self-contained — it will build the entire app in one pass.

Before pasting, in a separate terminal:

```bash
ollama pull gemma4:e4b && ollama serve
```

---

═══════════════════════════════════════════════════════════════════════

Build a complete, working Next.js app called **VyaparVoice** in this directory. This is a
hackathon submission due at **16:00 IST today** — roughly 90 minutes from now. Optimise every
decision for shipping a working demo, not for elegance.

Read `CLAUDE.md`, `AGENTS.md`, and `DATASET.md` in this repo first. They are the spec. Follow
them exactly. Where this prompt and those files agree, that is deliberate reinforcement.

## What it does

A Gujarati shopkeeper speaks ONE informal, code-mixed instruction:

> "કાલે મનોજભાઈને 25 box મોકલવાના છે, ₹12,500 payment pending છે."

The app produces (1) an **editable structured task card** and (2) a **ready-to-send Gujarati
WhatsApp message** that updates live as the card is edited.

## Stack — locked, do not substitute

Next.js 15 App Router · TypeScript · Tailwind · zod · Ollama at `http://localhost:11434`
running `gemma4:e4b` · Web Speech API (`gu-IN`) with a textarea fallback · `useState` +
`localStorage`, **no database, no auth, no extra pages**.

## Build in this exact order, and verify each step before moving on

**Step 1 — Scaffold.**
`npx create-next-app@latest . --typescript --tailwind --app --eslint --src-dir --no-turbopack`,
then `npm i zod`. Add Noto Sans Gujarati via `next/font/google` in `layout.tsx` — default fonts
render Gujarati conjuncts badly and it will look broken on a projector.

**Step 2 — `src/lib/schema.ts`.** The zod `TaskCardSchema` exactly as specified in `CLAUDE.md` §4.
Fields: `task_type` (order | delivery | payment_reminder | follow_up | general_task),
`customer_name`, `customer_phone`, `action`, `item`, `quantity` (number|null), `unit`,
`amount` (number|null), `currency`, `payment_status` (pending | partial | paid | not_applicable),
`due_date` (ISO string|null), `due_date_raw`, `next_action`, `priority`, `notes`, `confidence`.
**Every string field defaults to `""`, never null** — null strings break controlled React inputs.
Export the inferred `TaskCard` type and an `emptyCard()` factory.

**Step 3 — `src/lib/dates.ts`.** `resolveDueDate(raw: string, now = new Date()): string | null`.
Pure function, no LLM. Handle both scripts: આજે/aaje→today, કાલે/kal→**tomorrow** (business
instructions are forward-looking; this ambiguity is intentional and the UI surfaces the
resolved date so the user can correct it), પરમદિવસે→+2d, આવતા અઠવાડિયે/next week→+7d,
weekday names→next future occurrence, `(\d{1,2})\s*તારીખે`→that day of month (next month if
past), `DD/MM`. No match → null. Also export `normalizeDigits()` converting ૦-૯ → 0-9.
Write 6 inline assertions and run them with `npx tsx` — this is the only thing worth testing.

**Step 4 — `src/lib/prompt.ts`.** Copy the system prompt from `AGENTS.md` §2 **verbatim** — do
not paraphrase, the wording is tuned. Include exactly the 3 few-shot message pairs from
`AGENTS.md` §3 (Gujarati-script order, fully-romanised delivery, and the sparse example that
stops the model inventing a customer name). Also export `TASK_CARD_JSON_SCHEMA` — a hand-written
JSON Schema object matching the zod schema, for constrained decoding.

**Step 5 — `src/lib/ollama.ts`.** POST to `/api/chat` with `format: TASK_CARD_JSON_SCHEMA`,
`stream: false`, `temperature: 0.1`, `num_predict: 400`, and
`signal: AbortSignal.timeout(20000)`. Model from `process.env.OLLAMA_MODEL ?? "gemma4:e4b"`.
Also export `warmModel()` — a 1-token ping to preload the model.

**Step 6 — `src/lib/fallback.ts`.** `fallbackExtract(text): TaskCard` using the regex heuristics
table in `AGENTS.md` §4 (₹/લાખ/હજાર amounts, quantity+unit, honorific-suffixed names, date
phrases, payment keywords, task-type keyword vote). Always sets `confidence: 0.3`.
Timebox this to 15 minutes — it exists so the demo never dies, not to be good.

**Step 7 — `src/app/api/extract/route.ts`.** POST `{ text }` → `TaskCard`. Call Ollama, parse
with `TaskCardSchema.parse()`, then resolve `due_date` from `due_date_raw` in TypeScript.
On **any** error — network, timeout, parse failure — catch and return `fallbackExtract(text)`.
**This route must never return a 500.** It always returns a valid card.

Stop and verify with curl before writing any UI:

```bash
curl -s localhost:3000/api/extract -H 'content-type: application/json' \
  -d '{"text":"કાલે મનોજભાઈને 25 box મોકલવાના છે, ₹12,500 payment pending છે."}'
```

Confirm: `amount` is the number `12500` (not `"12,500"`), `customer_name` is `"મનોજભાઈ"` with
the honorific intact, `due_date_raw` is `"કાલે"`, `due_date` is tomorrow's ISO date,
`payment_status` is `"pending"`. Fix any failure here before continuing — do not debug the
prompt through the browser.

**Step 8 — `src/lib/whatsapp.ts`.** `buildWhatsAppMessage(card): string`. **Pure template
function — no LLM, no async, no network.** One template per `task_type`. Polished, respectful
Gujarati using the customer's honorific. Dates as `તા. 03/08/2026`. Status labels: pending→બાકી,
partial→આંશિક ચૂકવેલ, paid→ચૂકવાઈ ગયું. **Omit any line whose value is empty** — never render
`₹null` or `undefined`.

**Step 9 — `src/lib/samples.ts`.** The 6 test sentences from `CLAUDE.md` §11 as an exported
array. These are both your test suite and your demo — judges will click these chips rather
than speak into your laptop.

**Step 10 — Components** (`"use client"` on all of them):
- `TaskCard.tsx` — **every field is an editable input/select**, not text. "Editable" is in the
  challenge statement and judges will click a field to check. Confidence bar; amber border and
  a `નિયમ-આધારિત (Gemma ઑફલાઇન)` badge when confidence is 0.3.
- `VoiceInput.tsx` — mic button using `SpeechRecognition ?? webkitSpeechRecognition`, `lang: "gu-IN"`,
  with the **textarea always visible** below it. Feature-detect and hide the mic if unsupported.
  States: idle → listening (pulsing red) → processing.
- `MessagePreview.tsx` — the Gujarati message, a copy button using `navigator.clipboard.writeText`,
  and a `https://wa.me/?text=` link.

**Step 11 — `src/app/page.tsx`.** Single column, `max-w-md mx-auto`, mobile-shaped — the user is
a shopkeeper on a phone. Order: header with an Ollama status dot → VoiceInput → sample chips →
"ટાસ્ક બનાવો" button → TaskCard → MessagePreview. Call `warmModel()` in a mount `useEffect`.
Show a shimmering skeleton card during extraction. Persist the last card to `localStorage`.
Font size ≥16px throughout.

**Step 12 — Kaggle benchmark (LAST, only after Steps 1–11 all work).** Read `DATASET.md` and
follow it. Build `scripts/build-eval.ts` (CSV at `data/indian_retail_store_sales.csv` → 50
template-generated Gujarati instructions with known ground truth → `data/eval.jsonl`) and
`scripts/run-eval.ts` (POST each **sequentially** to `/api/extract`, score per-field, print a
table, write `data/eval-report.json`). Hand-roll the CSV parse — no new dependencies. The
dataset is dev-time only: no CSV in the client bundle, no CSV read at request time. Ground
truth comes from the CSV row, never from a model. Report the accuracy you actually measured,
whatever it is.

## Non-negotiable rules

1. **Gemma does exactly one job: messy language → typed fields.** Date resolution and message
   composition are deterministic TypeScript. Never let the model compute a date. Never let the
   model write the WhatsApp message.
2. **One LLM call.** Do not chain a "refiner" agent. If output is wrong, fix the prompt or the
   few-shot examples.
3. **Write complete files in one shot.** No stubs, no `// TODO: implement`.
4. **No `any`.** Use the zod-inferred types.
5. **Run `npx tsc --noEmit` after each file.**
6. **No dependencies beyond zod.** If a library fights you for 5 minutes, hand-roll it.
7. **Don't refactor.** Duplicated code that works at 15:59 beats elegant code that doesn't.
8. **`git commit -am "wip: <step>"` after each verified step.**
9. Never add scope beyond these 11 steps. No accounting/GST, no WhatsApp Business API, no
   inventory, no CRM, no payments, no multi-tenant admin — those are explicitly out of scope
   in the brief.
10. If you are stuck on anything for more than 5 minutes, take the cut list in `CLAUDE.md` §9
    (drop voice → drop confidence bar → drop fallback → drop per-type templates → drop
    localStorage) and move on. **Never cut the editable card, the Gujarati message, or the
    Gemma call.**

## Done when

All 6 sample chips produce a sensible card · editing the customer name updates the WhatsApp
message live · the copy button pastes correct Gujarati into a real WhatsApp window ·
`pkill ollama` still yields a card with the amber degraded badge · hard refresh shows no
console errors and no ▯ boxes in the Gujarati text.

Then write a `README.md` with the pitch line *"Speak one line of Gujarati. Get a structured
business task and a ready-to-send WhatsApp message — fully on-device with Gemma 4."*, a
"Why Gemma 4 / why local" paragraph (customer-ledger privacy, offline markets, no per-call
cost on thin margins), setup steps, an explicit **Out of scope** section, and `.env.example`
with `OLLAMA_MODEL=gemma4:e4b` and `OLLAMA_HOST=http://localhost:11434`.

Start with Step 1 now. Report progress after each step in one line. Do not ask me questions
unless something is genuinely blocking — make the reasonable choice and note it.

═══════════════════════════════════════════════════════════════════════

---

## Follow-up prompts (keep these ready)

**If extraction quality is poor:**
> The model is [inventing customer names / returning strings for numbers / computing dates].
> Fix it by strengthening the relevant numbered rule in the system prompt and adding one
> targeted few-shot example. Do not add a second LLM call. Re-verify with the curl loop
> in AGENTS.md §6.

**If you're behind at 15:20:**
> We have 40 minutes. Skip voice input entirely — textarea only. Skip the confidence bar.
> Get the card, the WhatsApp message, and the copy button working end to end, then stop.

**At 15:45:**
> Stop adding features. Run the pre-demo checklist in AGENTS.md §6, fix only what's broken,
> and write the README.
