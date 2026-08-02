export interface CustomSlangTerm {
  id: string;
  term: string;        // e.g., "તાન", "કટ્ટો", "કડી"
  meaning: string;     // e.g., "100 meters", "25 kg", "₹50,000"
  numericValue?: number | null;
  unit?: string;
}

export const DEFAULT_SLANG_TERMS: CustomSlangTerm[] = [
  {
    id: "1",
    term: "ખોખો / khoko",
    meaning: "1 Crore Rupees (₹1,00,00,000)",
    numericValue: 10_000_000,
    unit: "INR",
  },
  {
    id: "2",
    term: "પાટી / પેટી / pati",
    meaning: "1 Lakh Rupees (₹1,00,000)",
    numericValue: 100_000,
    unit: "INR",
  },
  {
    id: "3",
    term: "થાપી / thapi",
    meaning: "1 Thousand Rupees (₹1,000)",
    numericValue: 1_000,
    unit: "INR",
  },
  {
    id: "4",
    term: "બોરી / bori",
    meaning: "50 kg bag",
    numericValue: 50,
    unit: "kg",
  },
  {
    id: "5",
    term: "કટ્ટો / katto",
    meaning: "25 kg sack",
    numericValue: 25,
    unit: "kg",
  },
];

export function buildSlangPromptInstructions(userSlang: CustomSlangTerm[]): string {
  if (!userSlang || userSlang.length === 0) return "";
  const lines = userSlang.map(
    (s) => `- Term: "${s.term}" means "${s.meaning}"${s.numericValue ? ` (value: ${s.numericValue})` : ""}`
  );
  return `\nMERCHANT LEARNED CUSTOM TERMINOLOGIES:\n${lines.join("\n")}\n`;
}
