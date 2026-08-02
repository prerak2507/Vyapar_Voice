"use client";

import React, { useState } from "react";
import { TaskCard } from "@/lib/schema";
import { UILanguage, translations } from "@/lib/i18n";

export interface HistoryEntry {
  id: string;
  timestamp: string;
  card: TaskCard;
  inputText: string;
}

interface TaskHistoryProps {
  history: HistoryEntry[];
  onSelectEntry: (entry: HistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearHistory: () => void;
  uiLang?: UILanguage;
}

export const TaskHistory: React.FC<TaskHistoryProps> = ({
  history,
  onSelectEntry,
  onDeleteEntry,
  onClearHistory,
  uiLang = "gu",
}) => {
  const t = translations[uiLang];
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const filteredHistory = history.filter((item) => {
    const matchesCategory =
      filterCategory === "all" || item.card.task_type === filterCategory;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      item.card.customer_name.toLowerCase().includes(q) ||
      item.card.action.toLowerCase().includes(q) ||
      item.inputText.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  const getTaskBadge = (type: string) => {
    switch (type) {
      case "order":
        return { label: t.orders, bg: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30", icon: "📦" };
      case "delivery":
        return { label: t.deliveries, bg: "bg-blue-500/10 text-blue-400 border-blue-500/30", icon: "🚚" };
      case "payment_reminder":
        return { label: t.dues, bg: "bg-amber-500/10 text-amber-400 border-amber-500/30", icon: "💰" };
      case "follow_up":
        return { label: t.followUps, bg: "bg-purple-500/10 text-purple-400 border-purple-500/30", icon: "📞" };
      default:
        return { label: "General", bg: "bg-slate-500/10 text-slate-400 border-slate-500/30", icon: "📋" };
    }
  };

  return (
    <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-4 shadow-2xl flex flex-col h-full space-y-4">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">📜</span>
          <div>
            <h2 className="font-semibold text-slate-100 text-sm">{t.historyTitle}</h2>
            <p className="text-[11px] text-slate-400">({history.length})</p>
          </div>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="text-[11px] text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 px-2 py-1 rounded border border-rose-500/20 transition-all font-medium"
          >
            {t.clearHistory}
          </button>
        )}
      </div>

      {/* Search Input */}
      <div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 transition-colors"
        />
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none text-[11px]">
        {[
          { id: "all", label: t.all },
          { id: "order", label: t.orders },
          { id: "payment_reminder", label: t.dues },
          { id: "delivery", label: t.deliveries },
          { id: "follow_up", label: t.followUps },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterCategory(tab.id)}
            className={`px-2.5 py-1 rounded-lg border whitespace-nowrap transition-all font-medium ${
              filterCategory === tab.id
                ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50"
                : "bg-slate-950 text-slate-400 border-slate-850 hover:bg-slate-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* History Items List */}
      <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 max-h-[500px]">
        {filteredHistory.length === 0 ? (
          <div className="text-center py-8 text-slate-500 text-xs space-y-1">
            <span className="text-2xl block">📭</span>
            <p>No task history found</p>
          </div>
        ) : (
          filteredHistory.map((item) => {
            const badge = getTaskBadge(item.card.task_type);
            return (
              <div
                key={item.id}
                onClick={() => onSelectEntry(item)}
                className="group bg-slate-950/80 hover:bg-slate-800/80 border border-slate-800/80 hover:border-emerald-500/40 rounded-xl p-3 shadow-md transition-all cursor-pointer space-y-2 relative"
              >
                {/* Header line: Customer + Badge */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span>{badge.icon}</span>
                    <span className="font-semibold text-xs text-slate-100">
                      {item.card.customer_name || (uiLang === "en" ? "Unnamed" : uiLang === "hi" ? "अनाम ग्राहक" : "અનામી ગ્રાહક")}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${badge.bg}`}
                  >
                    {badge.label}
                  </span>
                </div>

                {/* Short Action Description */}
                <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                  {item.card.action || item.inputText}
                </p>

                {/* Footer line: Amount/Status + Time */}
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-900">
                  <span>
                    {item.card.amount
                      ? `₹${item.card.amount.toLocaleString("en-IN")}`
                      : "-"}
                  </span>
                  <span className="text-[10px] text-slate-500">{item.timestamp}</span>
                </div>

                {/* Delete button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteEntry(item.id);
                  }}
                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400 transition-all p-1"
                  title="Delete"
                >
                  ✕
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
