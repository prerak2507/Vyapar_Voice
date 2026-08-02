# DATASET.md — Kaggle benchmark

> Addendum to `CLAUDE.md` / `AGENTS.md`. How the Kaggle dataset is used, and why.
> **Total time budget: 15 minutes.** If it overruns, cut it — see §7.

---

## 0. DO THIS RIGHT NOW (before writing any code)

Download the CSV manually in your browser — the `kaggle` CLI needs an API token in
`~/.kaggle/kaggle.json` and that setup is not worth your minutes today.

**Dataset:** [Indian Retail Store Sales Dataset](https://www.kaggle.com/datasets/shivanandkandu/indian-retail-store-sales-dataset)
— 1,050 rows · columns: `bill_id`, `customer_name`, `city`, `product_category`,
`quantity`, `total_amount`, `payment_method`.

Save it to `data/indian_retail_store_sales.csv`.

**Backups if that one is gated or offline** (any of these works — the columns are similar):
- [Indian Store Data](https://www.kaggle.com/datasets/abuhumzakhan/store-data) (100K rows)
- [Indian Groceries Dataset](https://www.kaggle.com/datasets/antoreepjana/indian-groceries-dataset)
- [Grocery Transaction Dataset](https://www.kaggle.com/datasets/amanmehra23/grocery-transaction-dataset)

If the column names differ, only `scripts/build-eval.ts` changes. Nothing else in the app
touches the CSV.

---

## 1. Why this dataset, and why a benchmark

The judging problem: "our extraction works" is an unfalsifiable claim, and every team will
make it. A **number** is not.

This dataset maps almost 1:1 onto our `TaskCard` schema:

| CSV column | TaskCard field |
|---|---|
| `customer_name` | `customer_name` |
| `product_category` | `item` |
| `quantity` | `quantity` |
| `total_amount` | `amount` |
| `payment_method` | `payment_status` |

That means **every generated test case has known ground truth for free.** No manual
labelling — which is the only reason this is affordable in 15 minutes.

The deliverable is one line in your README and one line in your pitch:

> *"Benchmarked on 50 instructions generated from the Kaggle Indian Retail Store Sales
> dataset: 94% field-level extraction accuracy, 100% on amount and quantity."*

---

## 2. The pipeline

```
data/indian_retail_store_sales.csv
        │
        ▼  scripts/build-eval.ts     (run once, offline)
   50 rows → 5 code-mixed Gujarati templates + random date phrase
        │
        ▼
data/eval.jsonl                       { input, expected: TaskCard }
        │
        ▼  scripts/run-eval.ts        POST each to /api/extract
        │
        ▼
data/eval-report.json + console table  per-field accuracy %
```

Both scripts are **dev-time only**. Neither ships in the app bundle, neither runs in the
browser, and the CSV never reaches the client.

---

## 3. `scripts/build-eval.ts`

Read the CSV (hand-roll the parser — `split(",")` is fine for this file, do **not** add
`papaparse`). Take the first 50 rows with a non-empty `customer_name` and a numeric
`total_amount`. For each row, pick a template by index (`i % 5`) so all five are covered
evenly, and a date phrase by `i % 6`.

**Name handling.** CSV names are Latin-script Indian names. Transliterate with a small
hardcoded map for the ~20 names that actually appear (`Rahul` → `રાહુલ`, `Priya` → `પ્રિયા`,
…) and append an honorific — `ભાઈ` for male-coded names, `બેન` for female-coded. Store the
Gujarati form as the expected `customer_name`. **A 20-entry map is correct here.** Do not
reach for a transliteration library.

**The 5 templates** (deliberately spanning the input space):

| # | Template | Tests |
|---|---|---|
| 1 | `{date} {name}ને {qty} {item} મોકલવાના છે, ₹{amt} payment pending છે.` | Gujarati script, order + pending |
| 2 | `{name} ને ₹{amt} નું payment {date} લેવાનું છે, phone કરીને યાદ કરાવો.` | payment_reminder |
| 3 | `{date} {name_roman} ne {qty} {item_en} deliver karvanu che, payment done.` | fully romanised, paid |
| 4 | `{name}ને {qty_gujarati_digits} નંગ {item} {date} પહોંચાડવાના છે, બિલ ₹{amt}.` | Gujarati digits ૦-૯ |
| 5 | `{name} પાસેથી {date} નવો order લેવાનો છે, અંદાજે ₹{amt}.` | sparse, no quantity |

Date phrases to cycle: `આજે`, `કાલે`, `પરમદિવસે`, `આવતા સોમવારે`, `Kal`, `આવતા અઠવાડિયે`.

`payment_method` → `payment_status`: `Cash`/`UPI`/`Card` → `paid`, `Credit`/`Pending`/`Due`
→ `pending`, anything else → `not_applicable`. Templates 1 and 2 override to `pending`,
template 3 to `paid` — the sentence text wins over the CSV column, because that's what the
model actually sees.

Write `data/eval.jsonl`, one `{ "input": "...", "expected": {...} }` per line.

---

## 4. `scripts/run-eval.ts`

With `npm run dev` and `ollama serve` both running:

```bash
npx tsx scripts/run-eval.ts
```

POST each `input` to `http://localhost:3000/api/extract`, **sequentially** — parallel
requests will queue in Ollama and blow your 20s timeout. 50 rows at ~3s is ~2.5 minutes;
start it and go write the README while it runs.

### Scoring rules (be strict, and say so)

| Field | Match rule |
|---|---|
| `quantity`, `amount` | exact numeric equality |
| `payment_status`, `task_type` | exact enum match |
| `customer_name` | normalised: trim, strip honorific suffix, compare |
| `item` | case-insensitive substring either direction |
| `due_date` | exact ISO string vs. resolver output on the expected phrase |

Skip `action`, `next_action`, `notes` — they're free text and not meaningfully scorable.

Output a per-field table plus an overall figure, and write `data/eval-report.json`.

```
field            correct  accuracy
customer_name       47/50    94.0%
quantity            50/50   100.0%
amount              50/50   100.0%
payment_status      48/50    96.0%
task_type           45/50    90.0%
due_date            49/50    98.0%
──────────────────────────────────
OVERALL            289/300   96.3%
```

### If a field scores badly

Fix it by strengthening the **numbered rule** in the system prompt (`AGENTS.md` §2) that
governs it, or by adding one targeted few-shot example. Re-run. **Do not add a second LLM
call**, and do not tune the scorer to make the number look better — a judge who asks how
you scored `customer_name` and hears "loosely" has found your weak point.

---

## 5. State the limitation — it is worth points

Put this verbatim in your README, under the benchmark table:

> **Limitation.** These 50 instructions are template-generated from real transaction records,
> not transcripts of real shopkeeper speech. They test field extraction under controlled
> lexical variation — code-mixing, Gujarati digits, romanisation, relative dates — but not
> the full messiness of spontaneous speech (disfluencies, mid-sentence corrections, ASR
> errors). The 6 hand-written cases in `src/lib/samples.ts` cover that qualitatively. A real
> evaluation would need a collected corpus of Gujarati business voice notes, which does not
> currently exist publicly — building one is the obvious next step for this project.

Naming your own gap is the cheapest credibility you can buy, and that last sentence turns
a limitation into a roadmap.

---

## 6. Revised timeline

Slots into `CLAUDE.md` §9. **The CSV download happens now, in parallel with `ollama pull`** —
both are I/O you shouldn't be waiting on later.

| Time | Task |
|---|---|
| **14:38** | Download CSV to `data/` **in a browser tab now**, alongside `ollama pull` |
| 14:40–15:30 | Build the app exactly per `CLAUDE.md` §9 — **do not touch the dataset** |
| **15:30–15:36** | `scripts/build-eval.ts` → generate `data/eval.jsonl`, eyeball 3 lines |
| **15:36–15:45** | `scripts/run-eval.ts` → start it, write the README while it runs |
| 15:45–15:50 | Paste the results table into the README |
| **15:50** | Stop. Record the demo. Ship. |

The benchmark is deliberately **last**. It needs a working API route, and it is the piece
that can be cut without touching the demo.

---

## 7. Cut rules

- **Not started by 15:35?** Cut to 20 rows instead of 50. Same table, one-third the runtime,
  and you say "20" in the README. Nobody minds.
- **Not started by 15:42?** Cut entirely. Keep the dataset link and one honest README line:
  *"Evaluation harness against the Kaggle Indian Retail Store Sales dataset is scaffolded in
  `scripts/` — results pending."* Do not fabricate numbers. Ever.
- **Never** let the benchmark delay the 15:50 recording. A demo video with no benchmark
  beats a benchmark with no demo video.

---

## 8. Rules for the coding agent

1. The dataset is **dev-time only**. No CSV in the client bundle, no CSV read at request time.
2. **No new dependencies.** Hand-roll the CSV parse and the scoring. `papaparse` and
   `csv-parse` are both a net time loss here.
3. Both scripts are plain `.ts` run with `npx tsx`. No build step, no bundler config.
4. `data/eval.jsonl` and `data/eval-report.json` are **committed** — they're evidence.
   The raw CSV is `.gitignore`d (redistribution) with a download line in the README.
5. Ground truth comes from the CSV row, never from a model. If you find yourself asking an
   LLM to label the expected output, stop — the whole benchmark is worthless at that point.
6. Report the number you actually got. Including if it's 78%.

---

## Sources

- [Indian Retail Store Sales Dataset — Kaggle](https://www.kaggle.com/datasets/shivanandkandu/indian-retail-store-sales-dataset)
- [Indian Store Data — Kaggle](https://www.kaggle.com/datasets/abuhumzakhan/store-data)
- [Indian Groceries Dataset — Kaggle](https://www.kaggle.com/datasets/antoreepjana/indian-groceries-dataset)
- [Grocery Transaction Dataset — Kaggle](https://www.kaggle.com/datasets/amanmehra23/grocery-transaction-dataset)
