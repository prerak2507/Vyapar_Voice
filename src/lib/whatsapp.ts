import { TaskCard } from "./schema";
import { UILanguage } from "./i18n";

export interface MessageOptions {
  tone?: "polite" | "standard" | "urgent";
  upiId?: string;
  lang?: UILanguage;
}

function formatDisplayDate(card: TaskCard): string | null {
  if (card.due_date) {
    const parts = card.due_date.split("-");
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
  }
  return card.due_date_raw || null;
}

function getPaymentStatusLabel(status: string, lang: UILanguage): string | null {
  if (lang === "en") {
    switch (status) {
      case "pending": return "Pending";
      case "partial": return "Partially Paid";
      case "paid": return "Paid";
      default: return null;
    }
  } else if (lang === "hi") {
    switch (status) {
      case "pending": return "बाकी";
      case "partial": return "आंशिक भुगतान";
      case "paid": return "भुगतान हो गया";
      default: return null;
    }
  } else {
    switch (status) {
      case "pending": return "બાકી";
      case "partial": return "આંશિક ચૂકવેલ";
      case "paid": return "ચૂકવાઈ ગયું";
      default: return null;
    }
  }
}

export function buildWhatsAppMessage(c: TaskCard, options: MessageOptions = {}): string {
  const lang = options.lang ?? "gu";
  const tone = options.tone ?? "standard";
  const upiId = options.upiId?.trim();
  const dateStr = formatDisplayDate(c);
  const statusText = getPaymentStatusLabel(c.payment_status, lang);

  const defaultName = lang === "en" ? "Valued Customer" : lang === "hi" ? "प्रिय ग्राहक" : "ગ્રાહક મિત્ર";
  const name = c.customer_name ? c.customer_name : defaultName;

  const lines: string[] = [];

  // ENGLISH GENERATION
  if (lang === "en") {
    lines.push(`Hello ${name},`);
    lines.push("");

    switch (c.task_type) {
      case "order":
        lines.push("Your order has been recorded ✅");
        if (c.action) lines.push(`• Task: ${c.action}`);
        if (c.item && c.item.toLowerCase() !== (c.unit || "").toLowerCase()) {
          lines.push(`• Item: ${c.item}`);
        }
        if (c.quantity !== null && c.quantity !== undefined) {
          lines.push(`• Quantity: ${c.quantity} ${c.unit || ""}`.trim());
        }
        if (dateStr) lines.push(`• Delivery Date: ${dateStr}`);
        if (c.amount !== null && c.amount !== undefined) {
          lines.push(`• Pending Amount: ₹${c.amount.toLocaleString("en-IN")}${statusText ? ` (${statusText})` : ""}`);
        }
        if (c.notes) lines.push(`• Note: ${c.notes}`);
        if (upiId && c.amount) {
          lines.push(`• Pay via UPI: upi://pay?pa=${upiId}&am=${c.amount}`);
        }
        lines.push("");
        if (tone === "polite") {
          lines.push("Thank you very much for your business! Please let us know if any changes are needed 🙏");
        } else if (tone === "urgent") {
          lines.push("Please confirm your order today ⚠️");
        } else {
          lines.push("Please let us know if any changes are needed.");
        }
        break;

      case "delivery":
        lines.push("Delivery Update 🚚");
        if (c.action) lines.push(`• Task: ${c.action}`);
        if (c.item) lines.push(`• Item: ${c.item}`);
        if (c.quantity !== null && c.quantity !== undefined) lines.push(`• Quantity: ${c.quantity} ${c.unit || ""}`.trim());
        if (dateStr) lines.push(`• Delivery Date: ${dateStr}`);
        if (statusText) lines.push(`• Payment Status: ${statusText}`);
        if (c.notes) lines.push(`• Note: ${c.notes}`);
        if (upiId && c.amount) lines.push(`• Pay via UPI: upi://pay?pa=${upiId}&am=${c.amount}`);
        lines.push("");
        lines.push("Please verify items upon delivery.");
        break;

      case "payment_reminder":
        lines.push("Payment Reminder 💰");
        if (c.action) lines.push(`• Task: ${c.action}`);
        if (c.amount !== null && c.amount !== undefined) {
          lines.push(`• Pending Amount: ₹${c.amount.toLocaleString("en-IN")}${statusText ? ` (${statusText})` : ""}`);
        }
        if (dateStr) lines.push(`• Due Date: ${dateStr}`);
        if (c.next_action) lines.push(`• Next Step: ${c.next_action}`);
        if (c.notes) lines.push(`• Note: ${c.notes}`);
        if (upiId) lines.push(`• UPI Payment Link: upi://pay?pa=${upiId}${c.amount ? `&am=${c.amount}` : ""}`);
        lines.push("");
        if (tone === "polite") {
          lines.push("Kindly arrange payment at your earliest convenience. Thank you 🙏");
        } else if (tone === "urgent") {
          lines.push("Urgent Reminder: Please clear the pending dues today ⚠️");
        } else {
          lines.push("Please make payment on time.");
        }
        break;

      case "follow_up":
      case "general_task":
      default:
        lines.push("Business Task Notice 📋");
        if (c.action) lines.push(`• Details: ${c.action}`);
        if (c.item) lines.push(`• Item: ${c.item}`);
        if (c.quantity !== null && c.quantity !== undefined) lines.push(`• Quantity: ${c.quantity} ${c.unit || ""}`.trim());
        if (c.amount !== null && c.amount !== undefined) lines.push(`• Amount: ₹${c.amount.toLocaleString("en-IN")}`);
        if (dateStr) lines.push(`• Date: ${dateStr}`);
        if (c.next_action) lines.push(`• Next Action: ${c.next_action}`);
        if (c.notes) lines.push(`• Note: ${c.notes}`);
        if (upiId && c.amount) lines.push(`• Pay via UPI: upi://pay?pa=${upiId}&am=${c.amount}`);
        break;
    }
    lines.push("Thank you! 🙏");
    return lines.join("\n").replace(/\n{3,}/g, "\n\n");
  }

  // HINDI GENERATION
  if (lang === "hi") {
    lines.push(`नमस्ते ${name},`);
    lines.push("");

    switch (c.task_type) {
      case "order":
        lines.push("आपका ऑर्डर दर्ज हो गया है ✅");
        if (c.action) lines.push(`• कार्य: ${c.action}`);
        if (c.item && c.item.toLowerCase() !== (c.unit || "").toLowerCase()) {
          lines.push(`• सामान: ${c.item}`);
        }
        if (c.quantity !== null && c.quantity !== undefined) {
          lines.push(`• मात्रा: ${c.quantity} ${c.unit || ""}`.trim());
        }
        if (dateStr) lines.push(`• डिलीवरी तारीख: ता. ${dateStr}`);
        if (c.amount !== null && c.amount !== undefined) {
          lines.push(`• बाकी राशि: ₹${c.amount.toLocaleString("en-IN")}${statusText ? ` (${statusText})` : ""}`);
        }
        if (c.notes) lines.push(`• नोट: ${c.notes}`);
        if (upiId && c.amount) {
          lines.push(`• UPI भुगतान करें: upi://pay?pa=${upiId}&am=${c.amount}`);
        }
        lines.push("");
        if (tone === "polite") {
          lines.push("आपके सहयोग के लिए बहुत-बहुत धन्यवाद! कोई बदलाव हो तो बताएं 🙏");
        } else if (tone === "urgent") {
          lines.push("कृपया आज ही ऑर्डर कन्फर्म करें ⚠️");
        } else {
          lines.push("कृपया कोई बदलाव हो तो सूचित करें.");
        }
        break;

      case "delivery":
        lines.push("डिलीवरी अपडेट 🚚");
        if (c.action) lines.push(`• कार्य: ${c.action}`);
        if (c.item) lines.push(`• सामान: ${c.item}`);
        if (c.quantity !== null && c.quantity !== undefined) lines.push(`• मात्रा: ${c.quantity} ${c.unit || ""}`.trim());
        if (dateStr) lines.push(`• डिलीवरी तारीख: ता. ${dateStr}`);
        if (statusText) lines.push(`• भुगतान स्थिति: ${statusText}`);
        if (c.notes) lines.push(`• नोट: ${c.notes}`);
        if (upiId && c.amount) lines.push(`• UPI भुगतान: upi://pay?pa=${upiId}&am=${c.amount}`);
        lines.push("");
        lines.push("कृपया डिलीवरी के समय जांच कर लें.");
        break;

      case "payment_reminder":
        lines.push("भुगतान स्मरण पत्र 💰");
        if (c.action) lines.push(`• कार्य: ${c.action}`);
        if (c.amount !== null && c.amount !== undefined) {
          lines.push(`• बाकी राशि: ₹${c.amount.toLocaleString("en-IN")}${statusText ? ` (${statusText})` : ""}`);
        }
        if (dateStr) lines.push(`• तारीख: ता. ${dateStr}`);
        if (c.next_action) lines.push(`• अगला कदम: ${c.next_action}`);
        if (c.notes) lines.push(`• नोट: ${c.notes}`);
        if (upiId) lines.push(`• UPI भुगतान लिंक: upi://pay?pa=${upiId}${c.amount ? `&am=${c.amount}` : ""}`);
        lines.push("");
        if (tone === "polite") {
          lines.push("विनम्र अनुरोध है कि सुविधानुसार जल्द भुगतान करें. धन्यवाद 🙏");
        } else if (tone === "urgent") {
          lines.push("अत्यावश्यक: कृपया आज ही हिसाब पूरा करें ⚠️");
        } else {
          lines.push("कृपया समय पर भुगतान करें.");
        }
        break;

      case "follow_up":
      case "general_task":
      default:
        lines.push("महत्वपूर्ण जानकारी 📋");
        if (c.action) lines.push(`• विवरण: ${c.action}`);
        if (c.item) lines.push(`• सामान: ${c.item}`);
        if (c.quantity !== null && c.quantity !== undefined) lines.push(`• मात्रा: ${c.quantity} ${c.unit || ""}`.trim());
        if (c.amount !== null && c.amount !== undefined) lines.push(`• राशि: ₹${c.amount.toLocaleString("en-IN")}`);
        if (dateStr) lines.push(`• तारीख: ता. ${dateStr}`);
        if (c.next_action) lines.push(`• अगला कदम: ${c.next_action}`);
        if (c.notes) lines.push(`• नोट: ${c.notes}`);
        if (upiId && c.amount) lines.push(`• UPI Pay: upi://pay?pa=${upiId}&am=${c.amount}`);
        break;
    }
    lines.push("धन्यवाद! 🙏");
    return lines.join("\n").replace(/\n{3,}/g, "\n\n");
  }

  // GUJARATI GENERATION (Default)
  lines.push(`નમસ્તે ${name},`);
  lines.push("");

  switch (c.task_type) {
    case "order":
      lines.push("તમારો ઓર્ડર નોંધાઈ ગયો છે ✅");
      if (c.action) lines.push(`• વિગત: ${c.action}`);
      if (c.item && c.item.toLowerCase() !== (c.unit || "").toLowerCase()) {
        lines.push(`• વસ્તુ: ${c.item}`);
      }
      if (c.quantity !== null && c.quantity !== undefined) {
        lines.push(`• જથ્થો: ${c.quantity} ${c.unit || ""}`.trim());
      }
      if (dateStr) lines.push(`• ડિલિવરી તારીખ: તા. ${dateStr}`);
      if (c.amount !== null && c.amount !== undefined) {
        lines.push(`• બાકી રકમ: ₹${c.amount.toLocaleString("en-IN")}${statusText ? ` (${statusText})` : ""}`);
      }
      if (c.notes) lines.push(`• નોંધ: ${c.notes}`);
      if (upiId && c.amount) {
        lines.push(`• UPI પેમેન્ટ કરો: upi://pay?pa=${upiId}&am=${c.amount}`);
      }
      lines.push("");
      if (tone === "polite") {
        lines.push("તમારા સહકાર બદલ ખૂબ ખૂબ આભાર! કોઈ ફેરફાર હોય તો જણાવશો 🙏");
      } else if (tone === "urgent") {
        lines.push("કૃપા કરીને આજે જ ઓર્ડર કન્ફર્મ કરશો ⚠️");
      } else {
        lines.push("કોઈ ફેરફાર હોય તો જણાવશો.");
      }
      break;

    case "delivery":
      lines.push("ડિલિવરી માહિતી 🚚");
      if (c.action) lines.push(`• વિગત: ${c.action}`);
      if (c.item) lines.push(`• વસ્તુ: ${c.item}`);
      if (c.quantity !== null && c.quantity !== undefined) lines.push(`• જથ્થો: ${c.quantity} ${c.unit || ""}`.trim());
      if (dateStr) lines.push(`• ડિલિવરી તારીખ: તા. ${dateStr}`);
      if (statusText) lines.push(`• પેમેન્ટ સ્થિતિ: ${statusText}`);
      if (c.notes) lines.push(`• નોંધ: ${c.notes}`);
      if (upiId && c.amount) lines.push(`• UPI પેમેન્ટ: upi://pay?pa=${upiId}&am=${c.amount}`);
      lines.push("");
      lines.push("ડિલિવરી સમયે ચકાસણી કરવા વિનંતી.");
      break;

    case "payment_reminder":
      lines.push("ચુકવણી યાદી 💰");
      if (c.action) lines.push(`• વિગત: ${c.action}`);
      if (c.amount !== null && c.amount !== undefined) {
        lines.push(`• બાકી રકમ: ₹${c.amount.toLocaleString("en-IN")}${statusText ? ` (${statusText})` : ""}`);
      }
      if (dateStr) lines.push(`• તારીખ: તા. ${dateStr}`);
      if (c.next_action) lines.push(`• આગામી પગલું: ${c.next_action}`);
      if (c.notes) lines.push(`• નોંધ: ${c.notes}`);
      if (upiId) lines.push(`• UPI ચુકવણી લિંક: upi://pay?pa=${upiId}${c.amount ? `&am=${c.amount}` : ""}`);
      lines.push("");
      if (tone === "polite") {
        lines.push("નમ્ર વિનંતી કે અનુકૂળતા મુજબ વહેલી તકે ચુકવણી કરશો. આભાર 🙏");
      } else if (tone === "urgent") {
        lines.push("તાત્કાલિક નોંધ: કૃપા કરીને આજે જ હિસાબ પૂર્ણ કરવા વિનંતી ⚠️");
      } else {
        lines.push("કૃપા કરીને સમયસર ચુકવણી કરવા વિનંતી.");
      }
      break;

    case "follow_up":
    case "general_task":
    default:
      lines.push("મહત્વપૂર્ણ માહિતી 📋");
      if (c.action) lines.push(`• વિગત: ${c.action}`);
      if (c.item) lines.push(`• વસ્તુ: ${c.item}`);
      if (c.quantity !== null && c.quantity !== undefined) lines.push(`• જથ્થો: ${c.quantity} ${c.unit || ""}`.trim());
      if (c.amount !== null && c.amount !== undefined) lines.push(`• રકમ: ₹${c.amount.toLocaleString("en-IN")}`);
      if (dateStr) lines.push(`• તારીખ: તા. ${dateStr}`);
      if (c.next_action) lines.push(`• આગામી પગલું: ${c.next_action}`);
      if (c.notes) lines.push(`• નોંધ: ${c.notes}`);
      if (upiId && c.amount) lines.push(`• UPI Pay: upi://pay?pa=${upiId}&am=${c.amount}`);
      break;
  }

  lines.push("આભાર 🙏");
  return lines.join("\n").replace(/\n{3,}/g, "\n\n");
}
