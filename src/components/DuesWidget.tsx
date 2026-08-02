"use client";

import React, { useState } from "react";
import { HistoryEntry } from "./TaskHistory";
import { UILanguage, translations } from "@/lib/i18n";

interface DuesWidgetProps {
  history: HistoryEntry[];
  uiLang?: UILanguage;
}

export const DuesWidget: React.FC<DuesWidgetProps> = ({ history, uiLang = "gu" }) => {
  const t = translations[uiLang];
  const [activeTab, setActiveTab] = useState<"summary" | "receivables" | "payables" | "received" | "invested">("summary");

  // 1. Pending Receivable Dues (To Take Money From Customers)
  const receivableItems = history.filter((h) => {
    if (!h.card.amount) return false;
    const text = (h.card.action + " " + h.inputText).toLowerCase();
    // Exclude if already paid/received or paid back
    if (h.card.payment_status === "paid" || /(મળી ગયા|ચૂકવાઈ|આપી દીધા|received|paid back)/i.test(text)) {
      return false;
    }
    return /(આપવા આવવાના|દેવા આવવાના|મળવાના|ઓર્ડર|ખાતામાં|ખોખો|khoko|pending|બાકી)/i.test(text);
  });

  const totalReceivableDues = receivableItems.reduce(
    (acc, curr) => acc + (curr.card.amount || 0),
    0
  );

  // 2. Pending Payable Dues (To Pay Money To Vendors)
  const payableItems = history.filter((h) => {
    const text = (h.card.action + " " + h.inputText + " " + (h.card.notes || "")).toLowerCase();
    if (/(આપી દીધા|ચૂકવી દીધા|paid back|settled)/i.test(text)) return false; // deducted once paid
    return (
      /(આપણે એમને|પાછો|પાછી|પેટી આપવાની|પાટી આપવાની|ચૂકવવા|we need to pay|vendor payable)/i.test(text) ||
      (h.card.notes && h.card.notes.includes("આપવાના"))
    );
  });

  const totalPayableDues = payableItems.reduce((acc, curr) => {
    const text = (curr.card.action + " " + curr.inputText + " " + (curr.card.notes || "")).toLowerCase();
    if (text.includes("પેટી આપવાની") || text.includes("પાટી આપવાની")) {
      return acc + 100_000;
    }
    return acc + (curr.card.amount || 0);
  }, 0);

  // 3. Received Payments (Got Money From Persons)
  const receivedItems = history.filter((h) => {
    if (!h.card.amount) return false;
    const text = (h.card.action + " " + h.inputText).toLowerCase();
    return h.card.payment_status === "paid" || /(મળી ગયા|મળ્યા|ચૂકવાઈ|received|payment done)/i.test(text);
  });

  const totalReceivedAmount = receivedItems.reduce(
    (acc, curr) => acc + (curr.card.amount || 0),
    0
  );

  // 4. Investments & Expenses (Where Money Was Used)
  const investmentItems = history.filter((h) => {
    const text = (h.card.action + " " + h.inputText).toLowerCase();
    return /(રોકાણ|ઇન્વેસ્ટ|ખરીદી|વાપર્યા|માલ|invest|expense|purchase|spent)/i.test(text);
  });

  const totalInvestedAmount = investmentItems.reduce(
    (acc, curr) => acc + (curr.card.amount || 0),
    0
  );

  return (
    <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-4 shadow-2xl space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">📊</span>
          <div>
            <h2 className="font-semibold text-slate-100 text-sm">{t.duesTitle}</h2>
            <p className="text-[11px] text-slate-400">{t.duesSub}</p>
          </div>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        {/* Receivable Dues Card (To Collect) */}
        <button
          type="button"
          onClick={() => setActiveTab("receivables")}
          className={`p-3 rounded-xl border text-left transition-all ${
            activeTab === "receivables"
              ? "bg-emerald-500/20 border-emerald-500/60 shadow-lg shadow-emerald-500/10"
              : "bg-emerald-500/10 border-emerald-500/30 hover:bg-emerald-500/15"
          }`}
        >
          <span className="text-[11px] font-semibold text-emerald-400 block">
            {uiLang === "en" ? "Receivable Dues" : uiLang === "hi" ? "लेने बाकी" : "લેવાના બાકી"}
          </span>
          <p className="text-base sm:text-lg font-bold font-mono text-emerald-300">
            ₹{totalReceivableDues.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-emerald-400/80">
            {receivableItems.length} {uiLang === "en" ? "persons" : "વ્યક્તિઓ"}
          </p>
        </button>

        {/* Payable Dues Card (We Need to Pay) */}
        <button
          type="button"
          onClick={() => setActiveTab("payables")}
          className={`p-3 rounded-xl border text-left transition-all ${
            activeTab === "payables"
              ? "bg-rose-500/20 border-rose-500/60 shadow-lg shadow-rose-500/10"
              : "bg-rose-500/10 border-rose-500/30 hover:bg-rose-500/15"
          }`}
        >
          <span className="text-[11px] font-semibold text-rose-400 block">
            {uiLang === "en" ? "Payable Dues" : uiLang === "hi" ? "देने बाकी" : "આપણે આપવાના"}
          </span>
          <p className="text-base sm:text-lg font-bold font-mono text-rose-300">
            ₹{totalPayableDues.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-rose-400/80">
            {payableItems.length} {uiLang === "en" ? "vendors" : "વેપારીઓ"}
          </p>
        </button>

        {/* Received Payments Card */}
        <button
          type="button"
          onClick={() => setActiveTab("received")}
          className={`p-3 rounded-xl border text-left transition-all ${
            activeTab === "received"
              ? "bg-blue-500/20 border-blue-500/60 shadow-lg shadow-blue-500/10"
              : "bg-blue-500/10 border-blue-500/30 hover:bg-blue-500/15"
          }`}
        >
          <span className="text-[11px] font-semibold text-blue-400 block">
            {uiLang === "en" ? "Payment Received" : uiLang === "hi" ? "प्राप्त भुगतान" : "મળેલ રકમ"}
          </span>
          <p className="text-base sm:text-lg font-bold font-mono text-blue-300">
            ₹{totalReceivedAmount.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-blue-400/80">
            {receivedItems.length} {uiLang === "en" ? "payments" : "પેમેન્ટ મળ્યા"}
          </p>
        </button>

        {/* Investment / Used Money Card */}
        <button
          type="button"
          onClick={() => setActiveTab("invested")}
          className={`p-3 rounded-xl border text-left transition-all ${
            activeTab === "invested"
              ? "bg-purple-500/20 border-purple-500/60 shadow-lg shadow-purple-500/10"
              : "bg-purple-500/10 border-purple-500/30 hover:bg-purple-500/15"
          }`}
        >
          <span className="text-[11px] font-semibold text-purple-400 block">
            {uiLang === "en" ? "Used / Invested" : uiLang === "hi" ? "इस्तेमाल / निवेश" : "રોકાણ / ખર્ચ"}
          </span>
          <p className="text-base sm:text-lg font-bold font-mono text-purple-300">
            ₹{totalInvestedAmount.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-purple-400/80">
            {investmentItems.length} {uiLang === "en" ? "purchases" : "ખરીદી / ખર્ચ"}
          </p>
        </button>
      </div>

      {/* Person-Wise Detailed Breakdown List */}
      <div className="space-y-2 pt-2 border-t border-slate-800">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-slate-300">
            {activeTab === "receivables" && t.takeFromWhom}
            {activeTab === "payables" && t.paidToWhom}
            {activeTab === "received" && t.gotFromWhom}
            {activeTab === "invested" && t.usedWhere}
            {activeTab === "summary" && t.takeFromWhom}
          </span>
        </div>

        {/* Detailed Item List */}
        <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
          {activeTab === "receivables" || activeTab === "summary" ? (
            receivableItems.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-2 text-center">કોઈ બાકી લેવાના નથી</p>
            ) : (
              receivableItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-xs"
                >
                  <div>
                    <span className="font-semibold text-slate-200 block">
                      👤 {item.card.customer_name || "ગ્રાહક"}
                    </span>
                    <span className="text-[10px] text-slate-500">{item.card.action}</span>
                  </div>
                  <span className="font-mono text-emerald-400 font-bold">
                    ₹{item.card.amount?.toLocaleString("en-IN")}
                  </span>
                </div>
              ))
            )
          ) : null}

          {activeTab === "payables" ? (
            payableItems.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-2 text-center">કોઈ ચૂકવવાના બાકી નથી</p>
            ) : (
              payableItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between bg-slate-950 p-2.5 rounded-lg border border-rose-500/20 text-xs"
                >
                  <div>
                    <span className="font-semibold text-slate-200 block">
                      🏬 {item.card.customer_name || "વેપારી"}
                    </span>
                    <span className="text-[10px] text-slate-500">{item.card.action}</span>
                  </div>
                  <span className="font-mono text-rose-400 font-bold">
                    ₹{(item.card.notes && item.card.notes.includes("100,000") ? 100000 : item.card.amount)?.toLocaleString("en-IN")}
                  </span>
                </div>
              ))
            )
          ) : null}

          {activeTab === "received" ? (
            receivedItems.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-2 text-center">કોઈ મળેલ પેમેન્ટ રેકોર્ડ નથી</p>
            ) : (
              receivedItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between bg-slate-950 p-2.5 rounded-lg border border-blue-500/20 text-xs"
                >
                  <div>
                    <span className="font-semibold text-slate-200 block">
                      📥 {item.card.customer_name || "ગ્રાહક"}
                    </span>
                    <span className="text-[10px] text-blue-400 font-medium">પેમેન્ટ મળી ગયું ✓</span>
                  </div>
                  <span className="font-mono text-blue-300 font-bold">
                    ₹{item.card.amount?.toLocaleString("en-IN")}
                  </span>
                </div>
              ))
            )
          ) : null}

          {activeTab === "invested" ? (
            investmentItems.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-2 text-center">કોઈ રોકાણ / ખર્ચ રેકોર્ડ નથી</p>
            ) : (
              investmentItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between bg-slate-950 p-2.5 rounded-lg border border-purple-500/20 text-xs"
                >
                  <div>
                    <span className="font-semibold text-slate-200 block">
                      💼 {item.card.action || "માલ ખરીદી / રોકાણ"}
                    </span>
                    <span className="text-[10px] text-slate-500">{item.card.customer_name || "બિઝનેસ ઇન્વેસ્ટમેન્ટ"}</span>
                  </div>
                  <span className="font-mono text-purple-300 font-bold">
                    ₹{item.card.amount?.toLocaleString("en-IN")}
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
