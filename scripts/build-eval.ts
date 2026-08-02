import * as fs from "fs";
import * as path from "path";
import { normalizeDigits, resolveDueDate } from "../src/lib/dates";

interface EvalRecord {
  input: string;
  expected: {
    task_type: string;
    customer_name: string;
    item: string;
    quantity: number | null;
    amount: number | null;
    payment_status: string;
    due_date_raw: string;
    due_date: string | null;
  };
}

const NAMES_MAP: Array<{ gu: string; en: string; gender: "m" | "f" }> = [
  { gu: "રાહુલ", en: "Rahul", gender: "m" },
  { gu: "પ્રિયા", en: "Priya", gender: "f" },
  { gu: "મનોજ", en: "Manoj", gender: "m" },
  { gu: "ગીતા", en: "Geeta", gender: "f" },
  { gu: "રમેશ", en: "Ramesh", gender: "m" },
  { gu: "સુરેશ", en: "Suresh", gender: "m" },
  { gu: "વિપુલ", en: "Vipul", gender: "m" },
  { gu: "અંજલિ", en: "Anjali", gender: "f" },
  { gu: "દિનેશ", en: "Dinesh", gender: "m" },
  { gu: "પૂજા", en: "Pooja", gender: "f" },
];

const ITEMS = [
  { gu: "બોક્સ", en: "box" },
  { gu: "ખાંડ", en: "sugar" },
  { gu: "પેટી", en: "peti" },
  { gu: "તેલ", en: "oil" },
  { gu: "ચોખા", en: "rice" },
];

const DATES = [
  { phrase: "આજે", gu: "આજે" },
  { phrase: "કાલે", gu: "કાલે" },
  { phrase: "પરમદિવસે", gu: "પરમદિવસે" },
  { phrase: "આવતા સોમવારે", gu: "આવતા સોમવારે" },
  { phrase: "Kal", gu: "Kal" },
  { phrase: "આવતા અઠવાડિયે", gu: "આવતા અઠવાડિયે" },
];

const GUJARATI_DIGITS = ["૦", "૧", "૨", "૩", "૪", "૫", "૬", "૭", "૮", "૯"];
function toGujaratiDigits(n: number): string {
  return n.toString().split("").map(d => GUJARATI_DIGITS[parseInt(d, 10)]).join("");
}

export function buildEvalDataset() {
  const records: EvalRecord[] = [];

  for (let i = 0; i < 50; i++) {
    const nameObj = NAMES_MAP[i % NAMES_MAP.length];
    const honorific = nameObj.gender === "m" ? "ભાઈ" : "બેન";
    const customerNameGu = nameObj.gu + honorific;
    const customerNameEn = nameObj.en + (nameObj.gender === "m" ? "bhai" : "ben");

    const itemObj = ITEMS[i % ITEMS.length];
    const dateObj = DATES[i % DATES.length];
    const qty = (i + 1) * 5;
    const amt = (i + 1) * 2500;

    const templateIndex = i % 5;
    let input = "";
    let taskType = "order";
    let paymentStatus = "pending";
    let nameExpected = customerNameGu;
    let itemExpected = itemObj.gu;
    let quantityExpected: number | null = qty;

    switch (templateIndex) {
      case 0:
        // {date} {name}ને {qty} {item} મોકલવાના છે, ₹{amt} payment pending છે.
        input = `${dateObj.phrase} ${customerNameGu}ને ${qty} ${itemObj.gu} મોકલવાના છે, ₹${amt.toLocaleString("en-IN")} payment pending છે.`;
        taskType = "order";
        paymentStatus = "pending";
        break;
      case 1:
        // {name} ને ₹{amt} નું payment {date} લેવાનું છે, phone કરીને યાદ કરાવો.
        input = `${customerNameGu} ને ₹${amt} નું payment ${dateObj.phrase} લેવાનું છે, phone કરીને યાદ કરાવો.`;
        taskType = "payment_reminder";
        paymentStatus = "pending";
        itemExpected = "";
        quantityExpected = null;
        break;
      case 2:
        // {date} {name_roman} ne {qty} {item_en} deliver karvanu che, payment done.
        input = `${dateObj.phrase} ${customerNameEn} ne ${qty} ${itemObj.en} deliver karvanu che, payment done.`;
        taskType = "delivery";
        paymentStatus = "paid";
        nameExpected = customerNameGu;
        itemExpected = itemObj.en;
        break;
      case 3:
        // {name}ને {qty_gujarati_digits} નંગ {item} {date} પહોંચાડવાના છે, બિલ ₹{amt}.
        const qtyGuDigits = toGujaratiDigits(qty);
        input = `${customerNameGu}ને ${qtyGuDigits} નંગ ${itemObj.gu} ${dateObj.phrase} પહોંચાડવાના છે, બિલ ₹${amt}.`;
        taskType = "delivery";
        paymentStatus = "pending";
        break;
      case 4:
        // {name} પાસેથી {date} નવો order લેવાનો છે, અંદાજે ₹{amt}.
        input = `${customerNameGu} પાસેથી ${dateObj.phrase} નવો order લેવાનો છે, અંદાજે ₹${amt}.`;
        taskType = "order";
        paymentStatus = "pending";
        quantityExpected = null;
        itemExpected = "";
        break;
    }

    const resolvedDate = resolveDueDate(dateObj.phrase);

    records.push({
      input,
      expected: {
        task_type: taskType,
        customer_name: nameExpected,
        item: itemExpected,
        quantity: quantityExpected,
        amount: amt,
        payment_status: paymentStatus,
        due_date_raw: dateObj.phrase,
        due_date: resolvedDate,
      },
    });
  }

  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const jsonlPath = path.join(dataDir, "eval.jsonl");
  const content = records.map((r) => JSON.stringify(r)).join("\n");
  fs.writeFileSync(jsonlPath, content, "utf-8");
  console.log(`Successfully generated ${records.length} evaluation rows at ${jsonlPath}`);
}

if (require.main === module) {
  buildEvalDataset();
}
