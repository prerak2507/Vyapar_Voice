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

    // Check 1: Investment / Expense
    if (/(રોકાણ|ઇન્વેસ્ટ|ખરીદી|વાપર્યા|માલ|invest|expense|purchase|spent)/i.test(text)) {
      personLedger[rawName].invested += amt;
    }

    // Check 2: Payment Received from Customer (Deducts from Receivable)
    if (h.card.payment_status === "paid" || /(મળી ગયા|મળ્યા|ચૂકવાઈ|આપી ગયા|received|payment done)/i.test(text)) {
      personLedger[rawName].received += amt;
    }
    // Check 3: Receivable Dues (Money to collect from customer)
    else if (/(આપવા આવવાના|દેવા આવવાના|મળવાના|ઓર્ડર|ખાતામાં|ખોખો|khoko|pending|બાકી)/i.test(text)) {
      personLedger[rawName].receivable += amt;
    }

    // Check 4: Payment Paid Out to Vendor (Deducts from Payable)
    if (/(આપી દીધા|ચૂકવી દીધા|paid back|settled)/i.test(text)) {
      personLedger[rawName].paidOut += amt > 0 ? amt : 100_000;
    }
    // Check 5: Payable Dues (Money to pay to vendor)
    else if (
      /(આપણે એમને|પાછો|પાછી|પેટી આપવાની|પાટી આપવાની|ચૂકવવા|we need to pay|vendor payable)/i.test(text) ||
      (h.card.notes && h.card.notes.includes("આપવાના"))
    ) {
      const payableAmt = text.includes("પેટી આપવાની") || text.includes("પાટી આપવાની") ? 100_000 : amt;
      personLedger[rawName].payable += payableAmt;
    }
  });

  // Calculate Net Balances with Deductions
  let totalNetReceivable = 0;
  let totalNetPayable = 0;
  let totalReceived = 0;
  let totalInvested = 0;

  const receivableList: { name: string; netAmt: number; action: string }[] = [];
  const payableList: { name: string; netAmt: number; action: string }[] = [];
  const receivedList: { name: string; amt: number; action: string }[] = [];
  const investedList: { name: string; amt: number; action: string }[] = [];

  Object.values(personLedger).forEach((p) => {
    // Net Receivable = Receivable - Received
    const netRec = Math.max(0, p.receivable - p.received);
    if (netRec > 0) {
      totalNetReceivable += netRec;
      receivableList.push({ name: p.name, netAmt: netRec, action: p.lastAction });
    }

    // Net Payable = Payable - PaidOut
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
        <span className="text-[11px] text-slate-400 font-mono">
          {orderCount} {uiLang === "en" ? "Orders" : uiLang === "hi" ? "ऑर्डर" : "ઓર્ડર"}
        </span>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        {/* Receivable Dues Card (To Collect - Net Deducted) */}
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
            ₹{totalNetReceivable.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-emerald-400/80">
            {receivableList.length} {uiLang === "en" ? "persons pending" : "વ્યક્તિઓ બાકી"}
          </p>
        </button>

        {/* Payable Dues Card (We Need to Pay - Net Deducted) */}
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
            ₹{totalNetPayable.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-rose-400/80">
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
              : "bg-blue-500/10 border-blue-500/30 hover:bg-blue-500/15"
          }`}
        >
          <span className="text-[11px] font-semibold text-blue-400 block">
            {uiLang === "en" ? "Payment Received" : uiLang === "hi" ? "प्राप्त भुगतान" : "મળેલ રકમ"}
          </span>
          <p className="text-base sm:text-lg font-bold font-mono text-blue-300">
            ₹{totalReceived.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-blue-400/80">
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
              : "bg-purple-500/10 border-purple-500/30 hover:bg-purple-500/15"
          }`}
        >
          <span className="text-[11px] font-semibold text-purple-400 block">
            {uiLang === "en" ? "Used / Invested" : uiLang === "hi" ? "इस्तेमाल / निवेश" : "રોકાણ / ખર્ચ"}
          </span>
          <p className="text-base sm:text-lg font-bold font-mono text-purple-300">
            ₹{totalInvested.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-purple-400/80">
            {investedList.length} {uiLang === "en" ? "purchases" : "ખરીદી / ખર્ચ"}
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
            receivableList.length === 0 ? (
              <p className="text-xs text-emerald-400/80 italic py-2 text-center">બધા પેમેન્ટ મળી ગયા છે (કોઈ લેવાના બાકી નથી) ✅</p>
            ) : (
              receivableList.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-xs"
                >
                  <div>
                    <span className="font-semibold text-slate-200 block">
                      👤 {item.name}
                    </span>
                    <span className="text-[10px] text-slate-500">{item.action}</span>
                  </div>
                  <span className="font-mono text-emerald-400 font-bold">
                    ₹{item.netAmt.toLocaleString("en-IN")}
                  </span>
                </div>
              ))
            )
          ) : null}

          {activeTab === "payables" ? (
            payableList.length === 0 ? (
              <p className="text-xs text-emerald-400/80 italic py-2 text-center">બધા વેપારીઓને ચૂકવાઈ ગયા છે (કોઈ આપવાના બાકી નથી) ✅</p>
            ) : (
              payableList.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between bg-slate-950 p-2.5 rounded-lg border border-rose-500/20 text-xs"
                >
                  <div>
                    <span className="font-semibold text-slate-200 block">
                      🏬 {item.name}
                    </span>
                    <span className="text-[10px] text-slate-500">{item.action}</span>
                  </div>
                  <span className="font-mono text-rose-400 font-bold">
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
                  className="flex items-center justify-between bg-slate-950 p-2.5 rounded-lg border border-blue-500/20 text-xs"
                >
                  <div>
                    <span className="font-semibold text-slate-200 block">
                      📥 {item.name}
                    </span>
                    <span className="text-[10px] text-blue-400 font-medium">પેમેન્ટ મળી ગયું (Deducted) ✓</span>
                  </div>
                  <span className="font-mono text-blue-300 font-bold">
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
                  className="flex items-center justify-between bg-slate-950 p-2.5 rounded-lg border border-purple-500/20 text-xs"
                >
                  <div>
                    <span className="font-semibold text-slate-200 block">
                      💼 {item.action || "માલ ખરીદી / રોકાણ"}
                    </span>
                    <span className="text-[10px] text-slate-500">{item.name}</span>
                  </div>
                  <span className="font-mono text-purple-300 font-bold">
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
