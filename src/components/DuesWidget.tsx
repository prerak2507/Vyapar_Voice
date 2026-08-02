"use client";

import React, { useState } from "react";
import { HistoryEntry } from "./TaskHistory";
import { UILanguage, translations } from "@/lib/i18n";

interface DuesWidgetProps {
  history: HistoryEntry[];
  uiLang?: UILanguage;
  theme?: "dark" | "light";
}

export const DuesWidget: React.FC<DuesWidgetProps> = ({
  history,
  uiLang = "gu",
  theme = "dark",
}) => {
  const t = translations[uiLang];
  const isLight = theme === "light";
  const [activeTab, setActiveTab] = useState<"summary" | "receivables" | "payables" | "received" | "invested">("summary");

  // Person-Wise Ledger Map
  const personLedger: Record<
    string,
    {
      name: string;
      receivable: number;
      received: number;
      payable: number;
      paidOut: number;
      invested: number;
      lastAction: string;
    }
  > = {};

  history.forEach((h) => {
    const rawName = (h.card.customer_name || "સામાન્ય વાપર્શક").trim();
    if (!personLedger[rawName]) {
      personLedger[rawName] = {
        name: rawName,
        receivable: 0,
        received: 0,
        payable: 0,
        paidOut: 0,
        invested: 0,
        lastAction: h.card.action || "",
      };
    }

    const text = (h.card.action + " " + h.inputText + " " + (h.card.notes || "")).toLowerCase();
    const amt = h.card.amount || 0;

    // 1. Used & Invested (રોકાણ / ખર્ચ)
    if (/(રોકાણ|ઇન્વેસ્ટ|ખરીદી|વાપર્યા|વાપરી|vaypra|vaprya|વાપરી નાખ્યા|માલ|invest|expense|purchase|spent|used)/i.test(text)) {
      personLedger[rawName].invested += amt;
    }

    // 2. Payable Dues (આપણે આપવાના / Red) vs Payment Received (મળેલ રકમ / Blue) vs Receivable Dues (તેમની પાસે લેવાના / Green)
    if (
      /(આપણે આપવાના|આપવાના છે|આપવાના|આપવા પડશે|આપણે એમને|પાછો|પાછી|પેટી આપવાની|પાટી આપવાની|ચૂકવવા|we need to pay|vendor payable|pay him)/i.test(text) ||
      (h.card.notes && h.card.notes.includes("આપવાના"))
    ) {
      const payableAmt = text.includes("પેટી આપવાની") || text.includes("પાટી આપવાની") ? 100_000 : amt;
      personLedger[rawName].payable += payableAmt;
    } else if (
      h.card.payment_status === "paid" ||
      /(આપી દીધા છે|આપી દીધા|મળી ગયા|મળ્યા|ચૂકવાઈ|આપી ગયા|received|payment done)/i.test(text)
    ) {
      personLedger[rawName].received += amt;
    } else if (/(લેવાના છે|લેવાના|levana|આપવા આવવાના|દેવા આવવાના|મળવાના|ઓર્ડર|ખાતામાં|ખોખો|khoko|pending|બાકી)/i.test(text)) {
      personLedger[rawName].receivable += amt;
    }

    if (/(ચૂકવી દીધા|paid back|settled)/i.test(text)) {
      personLedger[rawName].paidOut += amt > 0 ? amt : 100_000;
    }
  });

  let totalNetReceivable = 0;
  let totalNetPayable = 0;
  let totalReceived = 0;
  let totalInvested = 0;

  const receivableList: { name: string; netAmt: number; action: string }[] = [];
  const payableList: { name: string; netAmt: number; action: string }[] = [];
  const receivedList: { name: string; amt: number; action: string }[] = [];
  const investedList: { name: string; amt: number; action: string }[] = [];

  Object.values(personLedger).forEach((p) => {
    const netRec = Math.max(0, p.receivable - p.received);
    if (netRec > 0) {
      totalNetReceivable += netRec;
      receivableList.push({ name: p.name, netAmt: netRec, action: p.lastAction });
    }

    const netPay = Math.max(0, p.payable - p.paidOut);
    if (netPay > 0) {
      totalNetPayable += netPay;
      payableList.push({ name: p.name, netAmt: netPay, action: p.lastAction });
    }

    if (p.received > 0) {
      totalReceived += p.received;
      receivedList.push({ name: p.name, amt: p.received, action: p.lastAction });
    }

    if (p.invested > 0) {
      totalInvested += p.invested;
      investedList.push({ name: p.name, amt: p.invested, action: p.lastAction });
    }
  });

  const orderCount = history.filter((h) => h.card.task_type === "order").length;

  return (
    <div
      className={`border rounded-2xl p-4 shadow-2xl space-y-4 transition-all ${
        isLight
          ? "bg-white/95 border-slate-300 text-slate-900 shadow-slate-200/50"
          : "bg-slate-900/90 border-slate-800 text-slate-100 shadow-2xl"
      }`}
    >
      {/* Header */}
      <div className={`flex items-center justify-between border-b pb-3 ${isLight ? "border-slate-200" : "border-slate-800"}`}>
        <div className="flex items-center gap-2">
          <span className="text-xl">📊</span>
          <div>
            <h2 className={`font-semibold text-sm ${isLight ? "text-slate-900" : "text-slate-100"}`}>
              {t.duesTitle}
            </h2>
            <p className={`text-[11px] ${isLight ? "text-slate-500" : "text-slate-400"}`}>
              {t.duesSub}
            </p>
          </div>
        </div>
        <span className={`text-[11px] font-mono ${isLight ? "text-slate-600" : "text-slate-400"}`}>
          {orderCount} {uiLang === "en" ? "Orders" : uiLang === "hi" ? "ऑर्डर" : "ઓર્ડર"}
        </span>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        {/* Receivable Dues Card */}
        <button
          type="button"
          onClick={() => setActiveTab("receivables")}
          className={`p-3 rounded-xl border text-left transition-all ${
            activeTab === "receivables"
              ? "bg-emerald-500/20 border-emerald-500/60 shadow-lg shadow-emerald-500/10"
              : isLight
              ? "bg-emerald-50/80 border-emerald-300 hover:bg-emerald-100/80"
              : "bg-emerald-500/10 border-emerald-500/30 hover:bg-emerald-500/15"
          }`}
        >
          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 block">
            {uiLang === "en" ? "Receivable Dues" : uiLang === "hi" ? "लेने बाकी" : "લેવાના બાકી"}
          </span>
          <p className="text-base sm:text-lg font-bold font-mono text-emerald-800 dark:text-emerald-300">
            ₹{totalNetReceivable.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-emerald-700 dark:text-emerald-400/80 font-medium">
            {receivableList.length} {uiLang === "en" ? "persons pending" : "વ્યક્તિઓ બાકી"}
          </p>
        </button>

        {/* Payable Dues Card */}
        <button
          type="button"
          onClick={() => setActiveTab("payables")}
          className={`p-3 rounded-xl border text-left transition-all ${
            activeTab === "payables"
              ? "bg-rose-500/20 border-rose-500/60 shadow-lg shadow-rose-500/10"
              : isLight
              ? "bg-rose-50/80 border-rose-300 hover:bg-rose-100/80"
              : "bg-rose-500/10 border-rose-500/30 hover:bg-rose-500/15"
          }`}
        >
          <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-400 block">
            {uiLang === "en" ? "Payable Dues" : uiLang === "hi" ? "देने बाकी" : "આપણે આપવાના"}
          </span>
          <p className="text-base sm:text-lg font-bold font-mono text-rose-800 dark:text-rose-300">
            ₹{totalNetPayable.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-rose-700 dark:text-rose-400/80 font-medium">
            {payableList.length} {uiLang === "en" ? "vendors pending" : "વેપારીઓ બાકી"}
          </p>
        </button>

        {/* Received Payments Card */}
        <button
          type="button"
          onClick={() => setActiveTab("received")}
          className={`p-3 rounded-xl border text-left transition-all ${
            activeTab === "received"
              ? "bg-blue-500/20 border-blue-500/60 shadow-lg shadow-blue-500/10"
              : isLight
              ? "bg-blue-50/80 border-blue-300 hover:bg-blue-100/80"
              : "bg-blue-500/10 border-blue-500/30 hover:bg-blue-500/15"
          }`}
        >
          <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 block">
            {uiLang === "en" ? "Payment Received" : uiLang === "hi" ? "प्राप्त भुगतान" : "મળેલ રકમ"}
          </span>
          <p className="text-base sm:text-lg font-bold font-mono text-blue-800 dark:text-blue-300">
            ₹{totalReceived.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-blue-700 dark:text-blue-400/80 font-medium">
            {receivedList.length} {uiLang === "en" ? "received" : "પેમેન્ટ મળ્યા"}
          </p>
        </button>

        {/* Investment / Used Money Card */}
        <button
          type="button"
          onClick={() => setActiveTab("invested")}
          className={`p-3 rounded-xl border text-left transition-all ${
            activeTab === "invested"
              ? "bg-purple-500/20 border-purple-500/60 shadow-lg shadow-purple-500/10"
              : isLight
              ? "bg-purple-50/80 border-purple-300 hover:bg-purple-100/80"
              : "bg-purple-500/10 border-purple-500/30 hover:bg-purple-500/15"
          }`}
        >
          <span className="text-[11px] font-semibold text-purple-700 dark:text-purple-400 block">
            {uiLang === "en" ? "Used / Invested" : uiLang === "hi" ? "इस्तेमाल / निवेश" : "રોકાણ / ખર્ચ"}
          </span>
          <p className="text-base sm:text-lg font-bold font-mono text-purple-800 dark:text-purple-300">
            ₹{totalInvested.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-purple-700 dark:text-purple-400/80 font-medium">
            {investedList.length} {uiLang === "en" ? "purchases" : "ખરીદી / ખર્ચ"}
          </p>
        </button>
      </div>

      {/* Detailed Breakdown List */}
      <div className={`space-y-2 pt-2 border-t ${isLight ? "border-slate-200" : "border-slate-800"}`}>
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className={isLight ? "text-slate-800" : "text-slate-300"}>
            {activeTab === "receivables" && t.takeFromWhom}
            {activeTab === "payables" && t.paidToWhom}
            {activeTab === "received" && t.gotFromWhom}
            {activeTab === "invested" && t.usedWhere}
            {activeTab === "summary" && t.takeFromWhom}
          </span>
        </div>

        <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
          {activeTab === "receivables" || activeTab === "summary" ? (
            receivableList.length === 0 ? (
              <p className="text-xs text-emerald-600 dark:text-emerald-400 italic py-2 text-center font-medium">
                બધા પેમેન્ટ મળી ગયા છે (કોઈ લેવાના બાકી નથી) ✅
              </p>
            ) : (
              receivableList.map((item, idx) => (
                <div
                  key={idx}
                  className={`flex items-center justify-between p-2.5 rounded-lg border text-xs ${
                    isLight ? "bg-slate-50 border-slate-200 text-slate-900" : "bg-slate-950 border-slate-800 text-slate-200"
                  }`}
                >
                  <div>
                    <span className="font-semibold block">👤 {item.name}</span>
                    <span className="text-[10px] text-slate-500">{item.action}</span>
                  </div>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                    ₹{item.netAmt.toLocaleString("en-IN")}
                  </span>
                </div>
              ))
            )
          ) : null}

          {activeTab === "payables" ? (
            payableList.length === 0 ? (
              <p className="text-xs text-emerald-600 dark:text-emerald-400 italic py-2 text-center font-medium">
                બધા વેપારીઓને ચૂકવાઈ ગયા છે (કોઈ આપવાના બાકી નથી) ✅
              </p>
            ) : (
              payableList.map((item, idx) => (
                <div
                  key={idx}
                  className={`flex items-center justify-between p-2.5 rounded-lg border text-xs ${
                    isLight ? "bg-slate-50 border-rose-200 text-slate-900" : "bg-slate-950 border-rose-500/20 text-slate-200"
                  }`}
                >
                  <div>
                    <span className="font-semibold block">🏬 {item.name}</span>
                    <span className="text-[10px] text-slate-500">{item.action}</span>
                  </div>
                  <span className="font-mono text-rose-600 dark:text-rose-400 font-bold">
                    ₹{item.netAmt.toLocaleString("en-IN")}
                  </span>
                </div>
              ))
            )
          ) : null}

          {activeTab === "received" ? (
            receivedList.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-2 text-center">કોઈ મળેલ પેમેન્ટ રેકોર્ડ નથી</p>
            ) : (
              receivedList.map((item, idx) => (
                <div
                  key={idx}
                  className={`flex items-center justify-between p-2.5 rounded-lg border text-xs ${
                    isLight ? "bg-slate-50 border-blue-200 text-slate-900" : "bg-slate-950 border-blue-500/20 text-slate-200"
                  }`}
                >
                  <div>
                    <span className="font-semibold block">📥 {item.name}</span>
                    <span className="text-[10px] text-blue-600 dark:text-blue-400 font-medium">પેમેન્ટ મળી ગયું (Deducted) ✓</span>
                  </div>
                  <span className="font-mono text-blue-600 dark:text-blue-300 font-bold">
                    ₹{item.amt.toLocaleString("en-IN")}
                  </span>
                </div>
              ))
            )
          ) : null}

          {activeTab === "invested" ? (
            investedList.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-2 text-center">કોઈ રોકાણ / ખર્ચ રેકોર્ડ નથી</p>
            ) : (
              investedList.map((item, idx) => (
                <div
                  key={idx}
                  className={`flex items-center justify-between p-2.5 rounded-lg border text-xs ${
                    isLight ? "bg-slate-50 border-purple-200 text-slate-900" : "bg-slate-950 border-purple-500/20 text-slate-200"
                  }`}
                >
                  <div>
                    <span className="font-semibold block">💼 {item.action || "માલ ખરીદી / રોકાણ"}</span>
                    <span className="text-[10px] text-slate-500">{item.name}</span>
                  </div>
                  <span className="font-mono text-purple-600 dark:text-purple-300 font-bold">
                    ₹{item.amt.toLocaleString("en-IN")}
                  </span>
                </div>
              ))
            )
          ) : null}
        </div>
      </div>
    </div>
  );
};
