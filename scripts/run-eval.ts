import * as fs from "fs";
import * as path from "path";

interface ExpectedCard {
  task_type: string;
  customer_name: string;
  item: string;
  quantity: number | null;
  amount: number | null;
  payment_status: string;
  due_date_raw: string;
  due_date: string | null;
}

interface EvalRecord {
  input: string;
  expected: ExpectedCard;
}

function normalizeName(name: string): string {
  if (!name) return "";
  return name
    .replace(/(ભાઈ|બેન|સાહેબ|bhai|ben|sir)/gi, "")
    .trim()
    .toLowerCase();
}

export async function runEvaluation() {
  const jsonlPath = path.join(process.cwd(), "data", "eval.jsonl");
  if (!fs.existsSync(jsonlPath)) {
    console.error("data/eval.jsonl does not exist. Run npx tsx scripts/build-eval.ts first.");
    return;
  }

  const lines = fs.readFileSync(jsonlPath, "utf-8").trim().split("\n");
  const records: EvalRecord[] = lines.map((line) => JSON.parse(line));

  const port = process.env.PORT ?? "3001";
  console.log(`Starting benchmark evaluation on ${records.length} records using http://localhost:${port}...`);

  const scores = {
    customer_name: 0,
    item: 0,
    quantity: 0,
    amount: 0,
    payment_status: 0,
    task_type: 0,
    due_date: 0,
  };

  const total = records.length;

  for (let i = 0; i < records.length; i++) {
    const rec = records[i];
    try {
      const res = await fetch(`http://localhost:${port}/api/extract`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: rec.input }),
      });

      if (!res.ok) {
        console.warn(`Row ${i + 1} HTTP error: ${res.status}`);
        continue;
      }

      const actual = await res.json();
      const exp = rec.expected;

      // 1. Customer name match
      if (normalizeName(actual.customer_name) === normalizeName(exp.customer_name)) {
        scores.customer_name++;
      }

      // 2. Item match (case-insensitive substring)
      if (
        !exp.item ||
        (actual.item &&
          (actual.item.toLowerCase().includes(exp.item.toLowerCase()) ||
            exp.item.toLowerCase().includes(actual.item.toLowerCase())))
      ) {
        scores.item++;
      }

      // 3. Quantity match
      if (actual.quantity === exp.quantity) {
        scores.quantity++;
      }

      // 4. Amount match
      if (actual.amount === exp.amount) {
        scores.amount++;
      }

      // 5. Payment status match
      if (actual.payment_status === exp.payment_status) {
        scores.payment_status++;
      }

      // 6. Task type match
      if (actual.task_type === exp.task_type) {
        scores.task_type++;
      }

      // 7. Due date match
      if (actual.due_date === exp.due_date) {
        scores.due_date++;
      }
    } catch (err) {
      console.warn(`Row ${i + 1} failed:`, err);
    }
  }

  const report = {
    total_records: total,
    scores,
    accuracy: {
      customer_name: `${((scores.customer_name / total) * 100).toFixed(1)}%`,
      item: `${((scores.item / total) * 100).toFixed(1)}%`,
      quantity: `${((scores.quantity / total) * 100).toFixed(1)}%`,
      amount: `${((scores.amount / total) * 100).toFixed(1)}%`,
      payment_status: `${((scores.payment_status / total) * 100).toFixed(1)}%`,
      task_type: `${((scores.task_type / total) * 100).toFixed(1)}%`,
      due_date: `${((scores.due_date / total) * 100).toFixed(1)}%`,
      overall: `${(
        ((scores.customer_name +
          scores.item +
          scores.quantity +
          scores.amount +
          scores.payment_status +
          scores.task_type +
          scores.due_date) /
          (total * 7)) *
        100
      ).toFixed(1)}%`,
    },
    timestamp: new Date().toISOString(),
  };

  const reportPath = path.join(process.cwd(), "data", "eval-report.json");
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), "utf-8");

  console.log("\n================ EVALUATION REPORT ================");
  console.table([
    { Field: "customer_name", Correct: `${scores.customer_name}/${total}`, Accuracy: report.accuracy.customer_name },
    { Field: "item", Correct: `${scores.item}/${total}`, Accuracy: report.accuracy.item },
    { Field: "quantity", Correct: `${scores.quantity}/${total}`, Accuracy: report.accuracy.quantity },
    { Field: "amount", Correct: `${scores.amount}/${total}`, Accuracy: report.accuracy.amount },
    { Field: "payment_status", Correct: `${scores.payment_status}/${total}`, Accuracy: report.accuracy.payment_status },
    { Field: "task_type", Correct: `${scores.task_type}/${total}`, Accuracy: report.accuracy.task_type },
    { Field: "due_date", Correct: `${scores.due_date}/${total}`, Accuracy: report.accuracy.due_date },
    { Field: "OVERALL", Correct: `${Object.values(scores).reduce((a, b) => a + b, 0)}/${total * 7}`, Accuracy: report.accuracy.overall },
  ]);
  console.log(`Report written to ${reportPath}\n`);
}

if (require.main === module) {
  runEvaluation();
}
