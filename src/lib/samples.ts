export interface SampleChip {
  id: number;
  label: string;
  text: string;
  tag: string;
}

export const SAMPLE_CHIPS: SampleChip[] = [
  {
    id: 1,
    label: "મનોજભાઈ - Order",
    text: "કાલે મનોજભાઈને 25 box મોકલવાના છે, ₹12,500 payment pending છે.",
    tag: "Order + Payment",
  },
  {
    id: 2,
    label: "રમેશભાઈ - Reminder",
    text: "રમેશભાઈનું ₹5000 નું payment આજે લેવાનું છે, phone કરીને યાદ કરાવો.",
    tag: "Payment Reminder",
  },
  {
    id: 3,
    label: "⚡ મલ્ટી-ગ્રાહક બેચ (Burst Mode)",
    text: "મનોજભાઈને 25 box મોકલવાના છે, રમેશભાઈનું ₹50,000 પેમેન્ટ pending છે, ગીતાબેનને કાલે ડિલિવરી કરવાની છે",
    tag: "Multi-Customer Burst",
  },
  {
    id: 4,
    label: "Geetaben - Delivery",
    text: "Kal Geetaben ne 10 kg sugar deliver karvanu che, payment done.",
    tag: "Romanised Delivery",
  },
  {
    id: 5,
    label: "વિપુલભાઈ - Pickup",
    text: "આવતા સોમવારે નવો order pickup કરવાનો છે વિપુલભાઈ પાસેથી.",
    tag: "Relative Date",
  },
  {
    id: 6,
    label: "૫૦ નંગ પેટી - 1 લાખ",
    text: "૫૦ નંગ પેટી પરમદિવસે મોકલવાની છે, બિલ ₹1 લાખ.",
    tag: "Gujarati Digits + Lakh",
  },
];
