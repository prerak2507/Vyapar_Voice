"use client";

import React from "react";
import { TaskCard as TaskCardType, TaskTypeEnum, PaymentStatusEnum, PriorityEnum } from "@/lib/schema";
import { UILanguage, translations } from "@/lib/i18n";

interface TaskCardProps {
  card: TaskCardType;
  onChange: (updated: TaskCardType) => void;
  uiLang?: UILanguage;
}

export const TaskCardComponent: React.FC<TaskCardProps> = ({ card, onChange, uiLang = "gu" }) => {
  const t = translations[uiLang];
  const isFallback = card.confidence === 0.3;
  const isLowConfidence = card.confidence < 0.5;

  const updateField = <K extends keyof TaskCardType>(field: K, value: TaskCardType[K]) => {
    onChange({
      ...card,
      [field]: value,
    });
  };

  return (
    <div
      className={`bg-slate-900 border rounded-xl p-5 shadow-xl transition-all duration-200 ${
        isFallback || isLowConfidence
          ? "border-amber-500/80 shadow-amber-500/10 ring-1 ring-amber-500/30"
          : "border-slate-800 hover:border-slate-700"
      }`}
    >
      {/* Header & Confidence Badge */}
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="text-xl">📋</span>
          <h2 className="font-semibold text-lg text-slate-100">{t.taskCardTitle}</h2>
        </div>

        {isFallback ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            Rule-Based (Fallback)
          </span>
        ) : (
          <div className="flex items-center gap-2">
            <div className="w-20 bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-700">
              <div
                className={`h-full transition-all duration-300 ${
                  isLowConfidence ? "bg-amber-400" : "bg-emerald-500"
                }`}
                style={{ width: `${Math.round(card.confidence * 100)}%` }}
              />
            </div>
            <span className="text-xs font-mono text-slate-400">
              {Math.round(card.confidence * 100)}%
            </span>
          </div>
        )}
      </div>

      {/* Grid of Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        {/* Task Type */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">
            {t.taskType}
          </label>
          <select
            value={card.task_type}
            onChange={(e) => updateField("task_type", e.target.value as TaskTypeEnum)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
          >
            <option value="order">{uiLang === "en" ? "Order" : uiLang === "hi" ? "ऑर्डर (Order)" : "ઓર્ડર (Order)"}</option>
            <option value="delivery">{uiLang === "en" ? "Delivery" : uiLang === "hi" ? "डिलीवरी (Delivery)" : "ડિલિવરી (Delivery)"}</option>
            <option value="payment_reminder">{uiLang === "en" ? "Payment Reminder" : uiLang === "hi" ? "भुगतान उधारी (Payment Reminder)" : "પેમેન્ટ ઉઘરાણી (Payment Reminder)"}</option>
            <option value="follow_up">{uiLang === "en" ? "Follow-up" : uiLang === "hi" ? "फॉलो-अप (Follow-up)" : "ફોલો-અપ (Follow-up)"}</option>
            <option value="general_task">{uiLang === "en" ? "General Task" : uiLang === "hi" ? "सामान्य कार्य (General Task)" : "સામાન્ય કાર્ય (General Task)"}</option>
          </select>
        </div>

        {/* Customer Name */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">
            {t.customerName}
          </label>
          <input
            type="text"
            value={card.customer_name ?? ""}
            onChange={(e) => updateField("customer_name", e.target.value)}
            placeholder={uiLang === "en" ? "e.g. Manojbhai" : uiLang === "hi" ? "जैसे मनोजभाई" : "દા.ત. મનોજભાઈ"}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
          />
        </div>

        {/* Action */}
        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-slate-400 mb-1">
            {t.actionPhrase}
          </label>
          <input
            type="text"
            value={card.action ?? ""}
            onChange={(e) => updateField("action", e.target.value)}
            placeholder={uiLang === "en" ? "e.g. Send 25 boxes" : uiLang === "hi" ? "जैसे 25 बॉक्स भेजना है" : "દા.ત. 25 બોક્સ મોકલવાના છે"}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
          />
        </div>

        {/* Item */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">
            {t.item}
          </label>
          <input
            type="text"
            value={card.item ?? ""}
            onChange={(e) => updateField("item", e.target.value)}
            placeholder={uiLang === "en" ? "e.g. box / sugar" : uiLang === "hi" ? "जैसे बॉक्स / चीनी" : "દા.ત. box / ખાંડ"}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
          />
        </div>

        {/* Quantity & Unit */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              {t.quantity}
            </label>
            <input
              type="number"
              value={card.quantity ?? ""}
              onChange={(e) =>
                updateField("quantity", e.target.value === "" ? null : Number(e.target.value))
              }
              placeholder="0"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              {t.unit}
            </label>
            <input
              type="text"
              value={card.unit ?? ""}
              onChange={(e) => updateField("unit", e.target.value)}
              placeholder="box / kg"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
            />
          </div>
        </div>

        {/* Amount */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">
            {t.amount}
          </label>
          <input
            type="number"
            value={card.amount ?? ""}
            onChange={(e) =>
              updateField("amount", e.target.value === "" ? null : Number(e.target.value))
            }
            placeholder="₹0"
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-mono"
          />
        </div>

        {/* Payment Status */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">
            {t.paymentStatus}
          </label>
          <select
            value={card.payment_status}
            onChange={(e) => updateField("payment_status", e.target.value as PaymentStatusEnum)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
          >
            <option value="pending">{uiLang === "en" ? "Pending" : uiLang === "hi" ? "बाकी (Pending)" : "બાકી (Pending)"}</option>
            <option value="partial">{uiLang === "en" ? "Partial" : uiLang === "hi" ? "आंशिक (Partial)" : "આંશિક (Partial)"}</option>
            <option value="paid">{uiLang === "en" ? "Paid" : uiLang === "hi" ? "भुगतान हो गया (Paid)" : "ચૂકવાઈ ગયું (Paid)"}</option>
            <option value="not_applicable">{uiLang === "en" ? "N/A" : uiLang === "hi" ? "लागू नहीं (N/A)" : "લાગુ નથી (N/A)"}</option>
          </select>
        </div>

        {/* Due Date Raw & ISO */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">
            {t.spokenDate}
          </label>
          <input
            type="text"
            value={card.due_date_raw ?? ""}
            onChange={(e) => updateField("due_date_raw", e.target.value)}
            placeholder={uiLang === "en" ? "e.g. tomorrow" : uiLang === "hi" ? "जैसे कल" : "દા.ત. કાલે"}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">
            {t.resolvedDate}
          </label>
          <input
            type="date"
            value={card.due_date ?? ""}
            onChange={(e) => updateField("due_date", e.target.value || null)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-mono"
          />
        </div>

        {/* Next Action */}
        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-slate-400 mb-1">
            {t.nextAction}
          </label>
          <input
            type="text"
            value={card.next_action ?? ""}
            onChange={(e) => updateField("next_action", e.target.value)}
            placeholder={uiLang === "en" ? "e.g. Follow up after delivery" : uiLang === "hi" ? "जैसे डिलीवरी के बाद फॉलो-अप" : "દા.ત. ડિલિવરી પછી પેમેન્ટ ફોલો-અપ કરવું"}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
          />
        </div>

        {/* Priority & Customer Phone */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">
            {t.priority}
          </label>
          <select
            value={card.priority}
            onChange={(e) => updateField("priority", e.target.value as PriorityEnum)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
          >
            <option value="low">{uiLang === "en" ? "Low" : uiLang === "hi" ? "कम (Low)" : "સામાન્યથી ઓછી (Low)"}</option>
            <option value="normal">{uiLang === "en" ? "Normal" : uiLang === "hi" ? "सामान्य (Normal)" : "સામાન્ય (Normal)"}</option>
            <option value="high">{uiLang === "en" ? "High / Urgent" : uiLang === "hi" ? "उच्च / तातकालिक (High)" : "ઉચ્ચ / તાત્કાલિક (High)"}</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">
            {t.phone}
          </label>
          <input
            type="tel"
            value={card.customer_phone ?? ""}
            onChange={(e) => updateField("customer_phone", e.target.value)}
            placeholder="9876543210"
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-mono"
          />
        </div>
      </div>
    </div>
  );
};
