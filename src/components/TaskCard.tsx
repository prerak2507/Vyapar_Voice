"use client";

import React from "react";
import { TaskCard as TaskCardType, TaskTypeEnum, PaymentStatusEnum, PriorityEnum } from "@/lib/schema";
import { UILanguage, translations } from "@/lib/i18n";

interface TaskCardProps {
  card: TaskCardType;
  onChange: (updated: TaskCardType) => void;
  uiLang?: UILanguage;
  theme?: "dark" | "light";
}

export const TaskCardComponent: React.FC<TaskCardProps> = ({
  card,
  onChange,
  uiLang = "gu",
  theme = "dark",
}) => {
  const t = translations[uiLang];
  const isLight = theme === "light";
  const isFallback = card.confidence === 0.3;
  const isLowConfidence = card.confidence < 0.5;

  const updateField = <K extends keyof TaskCardType>(field: K, value: TaskCardType[K]) => {
    onChange({
      ...card,
      [field]: value,
    });
  };

  const inputClass = `w-full rounded-lg px-3 py-2 border transition-colors focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 ${
    isLight
      ? "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400"
      : "bg-slate-950 border-slate-800 text-slate-200 placeholder:text-slate-600"
  }`;

  const labelClass = `block text-xs font-medium mb-1 ${isLight ? "text-slate-700" : "text-slate-400"}`;

  return (
    <div
      className={`border rounded-xl p-5 shadow-xl transition-all duration-200 ${
        isLight
          ? "bg-white/95 border-slate-300 text-slate-900 shadow-slate-200/50"
          : "bg-slate-900 border-slate-800 text-slate-100 shadow-2xl"
      } ${
        isFallback || isLowConfidence
          ? "border-amber-500/80 shadow-amber-500/10 ring-1 ring-amber-500/30"
          : ""
      }`}
    >
      {/* Header & Confidence Badge */}
      <div className={`flex items-center justify-between pb-4 mb-4 border-b ${isLight ? "border-slate-200" : "border-slate-800"}`}>
        <div className="flex items-center gap-2">
          <span className="text-xl">📋</span>
          <h2 className={`font-semibold text-lg ${isLight ? "text-slate-900" : "text-slate-100"}`}>
            {t.taskCardTitle}
          </h2>
        </div>

        {isFallback ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            Rule-Based (Fallback)
          </span>
        ) : (
          <div className="flex items-center gap-2">
            <div className={`w-20 rounded-full h-2 overflow-hidden border ${isLight ? "bg-slate-200 border-slate-300" : "bg-slate-800 border-slate-700"}`}>
              <div
                className={`h-full transition-all duration-300 ${
                  isLowConfidence ? "bg-amber-400" : "bg-emerald-500"
                }`}
                style={{ width: `${Math.round(card.confidence * 100)}%` }}
              />
            </div>
            <span className={`text-xs font-mono ${isLight ? "text-slate-600" : "text-slate-400"}`}>
              {Math.round(card.confidence * 100)}%
            </span>
          </div>
        )}
      </div>

      {/* Grid of Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        {/* Task Type */}
        <div>
          <label className={labelClass}>{t.taskType}</label>
          <select
            value={card.task_type}
            onChange={(e) => updateField("task_type", e.target.value as TaskTypeEnum)}
            className={inputClass}
          >
            <option value="order" className={isLight ? "bg-white text-slate-900" : "bg-slate-900 text-slate-200"}>{uiLang === "en" ? "Order" : uiLang === "hi" ? "ऑर्डर (Order)" : "ઓર્ડર (Order)"}</option>
            <option value="delivery" className={isLight ? "bg-white text-slate-900" : "bg-slate-900 text-slate-200"}>{uiLang === "en" ? "Delivery" : uiLang === "hi" ? "डिलीवरी (Delivery)" : "ડિલિવરી (Delivery)"}</option>
            <option value="payment_reminder" className={isLight ? "bg-white text-slate-900" : "bg-slate-900 text-slate-200"}>{uiLang === "en" ? "Payment Reminder" : uiLang === "hi" ? "भुगतान उधारी (Payment Reminder)" : "પેમેન્ટ ઉઘરાણી (Payment Reminder)"}</option>
            <option value="follow_up" className={isLight ? "bg-white text-slate-900" : "bg-slate-900 text-slate-200"}>{uiLang === "en" ? "Follow-up" : uiLang === "hi" ? "फॉलो-अप (Follow-up)" : "ફોલો-અપ (Follow-up)"}</option>
            <option value="general_task" className={isLight ? "bg-white text-slate-900" : "bg-slate-900 text-slate-200"}>{uiLang === "en" ? "General Task" : uiLang === "hi" ? "सामान्य कार्य (General Task)" : "સામાન્ય કાર્ય (General Task)"}</option>
          </select>
        </div>

        {/* Customer Name */}
        <div>
          <label className={labelClass}>{t.customerName}</label>
          <input
            type="text"
            value={card.customer_name ?? ""}
            onChange={(e) => updateField("customer_name", e.target.value)}
            placeholder={uiLang === "en" ? "e.g. Manojbhai" : uiLang === "hi" ? "जैसे मनोजभाई" : "દા.ત. મનોજભાઈ"}
            className={inputClass}
          />
        </div>

        {/* Action */}
        <div className="md:col-span-2">
          <label className={labelClass}>{t.actionPhrase}</label>
          <input
            type="text"
            value={card.action ?? ""}
            onChange={(e) => updateField("action", e.target.value)}
            placeholder={uiLang === "en" ? "e.g. Send 25 boxes" : uiLang === "hi" ? "जैसे 25 बॉक्स भेजना है" : "દા.ત. 25 બોક્સ મોકલવાના છે"}
            className={inputClass}
          />
        </div>

        {/* Item */}
        <div>
          <label className={labelClass}>{t.item}</label>
          <input
            type="text"
            value={card.item ?? ""}
            onChange={(e) => updateField("item", e.target.value)}
            placeholder={uiLang === "en" ? "e.g. box / sugar" : uiLang === "hi" ? "जैसे बॉक्स / चीनी" : "દા.ત. box / ખાંડ"}
            className={inputClass}
          />
        </div>

        {/* Quantity & Unit */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelClass}>{t.quantity}</label>
            <input
              type="number"
              value={card.quantity ?? ""}
              onChange={(e) =>
                updateField("quantity", e.target.value === "" ? null : Number(e.target.value))
              }
              placeholder="0"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>{t.unit}</label>
            <input
              type="text"
              value={card.unit ?? ""}
              onChange={(e) => updateField("unit", e.target.value)}
              placeholder="box / kg"
              className={inputClass}
            />
          </div>
        </div>

        {/* Amount */}
        <div>
          <label className={labelClass}>{t.amount}</label>
          <input
            type="number"
            value={card.amount ?? ""}
            onChange={(e) =>
              updateField("amount", e.target.value === "" ? null : Number(e.target.value))
            }
            placeholder="₹0"
            className={`${inputClass} font-mono`}
          />
        </div>

        {/* Payment Status */}
        <div>
          <label className={labelClass}>{t.paymentStatus}</label>
          <select
            value={card.payment_status}
            onChange={(e) => updateField("payment_status", e.target.value as PaymentStatusEnum)}
            className={inputClass}
          >
            <option value="pending" className={isLight ? "bg-white text-slate-900" : "bg-slate-900 text-slate-200"}>{uiLang === "en" ? "Pending" : uiLang === "hi" ? "बाकी (Pending)" : "બાકી (Pending)"}</option>
            <option value="partial" className={isLight ? "bg-white text-slate-900" : "bg-slate-900 text-slate-200"}>{uiLang === "en" ? "Partial" : uiLang === "hi" ? "आंशिक (Partial)" : "આંશિક (Partial)"}</option>
            <option value="paid" className={isLight ? "bg-white text-slate-900" : "bg-slate-900 text-slate-200"}>{uiLang === "en" ? "Paid" : uiLang === "hi" ? "भुगतान हो गया (Paid)" : "ચૂકવાઈ ગયું (Paid)"}</option>
            <option value="not_applicable" className={isLight ? "bg-white text-slate-900" : "bg-slate-900 text-slate-200"}>{uiLang === "en" ? "N/A" : uiLang === "hi" ? "लागू नहीं (N/A)" : "લાગુ નથી (N/A)"}</option>
          </select>
        </div>

        {/* Due Date Raw & ISO */}
        <div>
          <label className={labelClass}>{t.spokenDate}</label>
          <input
            type="text"
            value={card.due_date_raw ?? ""}
            onChange={(e) => updateField("due_date_raw", e.target.value)}
            placeholder={uiLang === "en" ? "e.g. tomorrow" : uiLang === "hi" ? "जैसे कल" : "દા.ત. કાલે"}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>{t.resolvedDate}</label>
          <input
            type="date"
            value={card.due_date ?? ""}
            onChange={(e) => updateField("due_date", e.target.value || null)}
            className={`${inputClass} font-mono`}
          />
        </div>

        {/* Next Action */}
        <div className="md:col-span-2">
          <label className={labelClass}>{t.nextAction}</label>
          <input
            type="text"
            value={card.next_action ?? ""}
            onChange={(e) => updateField("next_action", e.target.value)}
            placeholder={uiLang === "en" ? "e.g. Follow up after delivery" : uiLang === "hi" ? "जैसे डिलीवरी के बाद फॉलो-अप" : "દા.ત. ડિલિવરી પછી પેમેન્ટ ફોલો-અપ કરવું"}
            className={inputClass}
          />
        </div>

        {/* Priority & Customer Phone */}
        <div>
          <label className={labelClass}>{t.priority}</label>
          <select
            value={card.priority}
            onChange={(e) => updateField("priority", e.target.value as PriorityEnum)}
            className={inputClass}
          >
            <option value="low" className={isLight ? "bg-white text-slate-900" : "bg-slate-900 text-slate-200"}>{uiLang === "en" ? "Low" : uiLang === "hi" ? "कम (Low)" : "સામાન્યથી ઓછી (Low)"}</option>
            <option value="normal" className={isLight ? "bg-white text-slate-900" : "bg-slate-900 text-slate-200"}>{uiLang === "en" ? "Normal" : uiLang === "hi" ? "सामान्य (Normal)" : "સામાન્ય (Normal)"}</option>
            <option value="high" className={isLight ? "bg-white text-slate-900" : "bg-slate-900 text-slate-200"}>{uiLang === "en" ? "High / Urgent" : uiLang === "hi" ? "उच्च / तातकालिक (High)" : "ઉચ્ચ / તાત્કાલિક (High)"}</option>
          </select>
        </div>

        <div>
          <label className={labelClass}>{t.phone}</label>
          <input
            type="tel"
            value={card.customer_phone ?? ""}
            onChange={(e) => updateField("customer_phone", e.target.value)}
            placeholder="9876543210"
            className={`${inputClass} font-mono`}
          />
        </div>
      </div>
    </div>
  );
};
