/**
 * Gujarati Date Resolver & Digit Normalizer
 * Pure, deterministic utility functions for date calculations.
 */

export function normalizeDigits(text: string): string {
  if (!text) return "";
  const gujaratiDigits = ["૦", "૧", "૨", "૩", "૪", "૫", "૬", "૭", "૮", "૯"];
  let result = text;
  for (let i = 0; i < 10; i++) {
    result = result.replaceAll(gujaratiDigits[i], i.toString());
  }

  // Normalize Gujarati word numbers for exact date & monetary parsing
  result = result
    .replace(/\b(એક|ek)\b/gi, "1")
    .replace(/\b(બે|be)\b/gi, "2")
    .replace(/\b(ત્રણ|tran)\b/gi, "3")
    .replace(/\b(ચાર|char)\b/gi, "4")
    .replace(/\b(પાંચ|panch)\b/gi, "5")
    .replace(/\b(છ|chh|chha)\b/gi, "6")
    .replace(/\b(સાત|sat|saat)\b/gi, "7")
    .replace(/\b(આઠ|aath|ath)\b/gi, "8")
    .replace(/\b(નવ|nav)\b/gi, "9")
    .replace(/\b(દસ|das)\b/gi, "10")
    .replace(/\b(અગિયાર|agiyar)\b/gi, "11")
    .replace(/\b(બાર|bar)\b/gi, "12");

  return result;
}

function formatDateToISO(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function resolveDueDate(raw: string, now = new Date()): string | null {
  if (!raw || typeof raw !== "string") return null;

  const normalized = normalizeDigits(raw.trim().toLowerCase());
  if (!normalized) return null;

  const ref = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // 1. Full Explicit DD MM YYYY (e.g. "3 8 2026", "03/08/2026", "3-8-2026")
  const fullDateMatch = normalized.match(/(\d{1,2})[\s/.-]+(\d{1,2})[\s/.-]+(\d{4})/);
  if (fullDateMatch) {
    const dayNum = parseInt(fullDateMatch[1], 10);
    const monthNum = parseInt(fullDateMatch[2], 10) - 1;
    const yearNum = parseInt(fullDateMatch[3], 10);
    if (monthNum >= 0 && monthNum <= 11 && dayNum >= 1 && dayNum <= 31) {
      return formatDateToISO(new Date(yearNum, monthNum, dayNum));
    }
  }

  // 2. Named Month Support (English, Hindi, Gujarati: e.g. "15 August 2026", "15 ઓગસ્ટ 2026", "15 September")
  const monthsMap: Record<string, number> = {
    january: 0, jan: 0, જાન્યુઆરી: 0,
    february: 1, feb: 1, ફેબ્રુઆરી: 1,
    march: 2, mar: 2, માર્ચ: 2,
    april: 3, apr: 3, એપ્રિલ: 3,
    may: 4, મે: 4,
    june: 5, jun: 5, જૂન: 5,
    july: 6, jul: 6, જુલાઈ: 6,
    august: 7, aug: 7, ઓગસ્ટ: 7, ઓગષ્ટ: 7,
    september: 8, sep: 8, sept: 8, સપ્ટેમ્બર: 8,
    october: 9, oct: 9, ઓક્ટોબર: 9,
    november: 10, nov: 10, નવેમ્બર: 10,
    december: 11, dec: 11, ડિસેમ્બર: 11,
  };

  for (const [mName, mIdx] of Object.entries(monthsMap)) {
    if (normalized.includes(mName)) {
      const dayMatch = normalized.match(/(\d{1,2})/);
      const yearMatch = normalized.match(/(\d{4})/);
      const dayNum = dayMatch ? parseInt(dayMatch[1], 10) : 1;
      const yearNum = yearMatch ? parseInt(yearMatch[1], 10) : ref.getFullYear();
      if (dayNum >= 1 && dayNum <= 31) {
        return formatDateToISO(new Date(yearNum, mIdx, dayNum));
      }
    }
  }

  // 3. Today: આજે, aaje, today
  if (/\b(આજે|aaje|today)\b/i.test(normalized) || normalized.includes("આજે")) {
    return formatDateToISO(ref);
  }

  // 4. Tomorrow: કાલે, kale, kal, tomorrow
  if (/\b(કાલે|kale|kal|tomorrow)\b/i.test(normalized) || normalized.includes("કાલે")) {
    const tomorrow = new Date(ref);
    tomorrow.setDate(ref.getDate() + 1);
    return formatDateToISO(tomorrow);
  }

  // 5. Day after tomorrow: પરમદિવસે, parmadivase
  if (normalized.includes("પરમદિવસે") || normalized.includes("parmadivase")) {
    const dayAfter = new Date(ref);
    dayAfter.setDate(ref.getDate() + 2);
    return formatDateToISO(dayAfter);
  }

  // 6. Next week: આવતા અઠવાડિયે, next week
  if (normalized.includes("આવતા અઠવાડિયે") || normalized.includes("next week")) {
    const nextWeek = new Date(ref);
    nextWeek.setDate(ref.getDate() + 7);
    return formatDateToISO(nextWeek);
  }

  // 7. Next month: આવતા મહિને, next month
  if (normalized.includes("આવતા મહિને") || normalized.includes("next month")) {
    const nextMonth = new Date(ref);
    nextMonth.setMonth(ref.getMonth() + 1);
    return formatDateToISO(nextMonth);
  }

  // 8. Specific weekdays: સોમવાર..રવિવાર
  const weekdays: Record<string, number> = {
    સોમવાર: 1, monday: 1, mon: 1,
    મંગળવાર: 2, tuesday: 2, tue: 2,
    બુધવાર: 3, wednesday: 3, wed: 3,
    ગુરુવાર: 4, thursday: 4, thu: 4,
    શુક્રવાર: 5, friday: 5, fri: 5,
    શનિવાર: 6, saturday: 6, sat: 6,
    રવિવાર: 0, sunday: 0, sun: 0,
  };

  for (const [dayName, targetDay] of Object.entries(weekdays)) {
    if (normalized.includes(dayName)) {
      const currentDay = ref.getDay();
      let diff = targetDay - currentDay;
      if (diff <= 0) diff += 7;
      const targetDate = new Date(ref);
      targetDate.setDate(ref.getDate() + diff);
      return formatDateToISO(targetDate);
    }
  }

  // 9. Day of month: (\d{1,2})\s*તારીખે
  const dateMatch = normalized.match(/(\d{1,2})\s*તારીખે/);
  if (dateMatch) {
    const dayNum = parseInt(dateMatch[1], 10);
    if (dayNum >= 1 && dayNum <= 31) {
      const target = new Date(ref.getFullYear(), ref.getMonth(), dayNum);
      if (target <= ref) {
        target.setMonth(target.getMonth() + 1);
      }
      return formatDateToISO(target);
    }
  }

  // 10. Short DD/MM format (e.g. "3/8" or "03-08")
  const explicitMatch = normalized.match(/(\d{1,2})[/-](\d{1,2})/);
  if (explicitMatch) {
    const dayNum = parseInt(explicitMatch[1], 10);
    const monthNum = parseInt(explicitMatch[2], 10) - 1;
    if (monthNum >= 0 && monthNum <= 11 && dayNum >= 1 && dayNum <= 31) {
      const target = new Date(ref.getFullYear(), monthNum, dayNum);
      if (target < ref) {
        target.setFullYear(target.getFullYear() + 1);
      }
      return formatDateToISO(target);
    }
  }

  return null;
}
