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
  theme?: "dark" | "light";
}

export const TaskHistory: React.FC<TaskHistoryProps> = ({
  history,
  onSelectEntry,
  onDeleteEntry,
  onClearHistory,
  uiLang = "gu",
  theme = "dark",
}) => {
  const t = translations[uiLang];
  const isLight = theme === "light";
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<string>("all");

  const filtered = history.filter((entry) => {
    const matchesSearch =
      (entry.card.customer_name ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (entry.card.action ?? "").toLowerCase().includes(search.toLowerCase()) ||
      entry.inputText.toLowerCase().includes(search.toLowerCase());

    const matchesType =
      filterType === "all" || entry.card.task_type === filterType;

    return matchesSearch && matchesType;
  });

  const getTaskBadgeColor = (type: string) => {
    switch (type) {
      case "order":
        return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30";
      case "delivery":
        return "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30";
      case "payment_reminder":
        return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30";
      case "follow_up":
        return "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30";
      default:
        return "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/30";
    }
  };

  return (
    <div
      className={`border rounded-2xl p-4 shadow-2xl space-y-3.5 transition-all ${
        isLight
          ? "bg-white/95 border-slate-300 text-slate-900 shadow-slate-200/50"
          : "bg-slate-900/90 border-slate-800 text-slate-100 shadow-2xl"
      }`}
    >
      {/* Header */}
      <div className={`flex items-center justify-between border-b pb-3 ${isLight ? "border-slate-200" : "border-slate-800"}`}>
        <div className="flex items-center gap-2">
          <span className="text-xl">📜</span>
          <h2 className={`font-semibold text-sm ${isLight ? "text-slate-900" : "text-slate-100"}`}>
            {t.historyTitle}
          </h2>
          <span className="text-xs font-mono bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-full font-bold">
            {history.length}
          </span>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="text-[11px] text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 font-semibold px-2 py-1 rounded bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-all"
          >
            {t.clearHistory}
          </button>
        )}
      </div>

      {/* Search Input */}
      <div className="relative">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.searchPlaceholder}
          className={`w-full rounded-xl px-3 py-1.5 text-xs border transition-colors focus:outline-none focus:border-emerald-500 ${
            isLight
              ? "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400"
              : "bg-slate-950 border-slate-800 text-slate-200 placeholder:text-slate-600"
          }`}
        />
      </div>

      {/* Filter Chips */}
      <div className="flex flex-wrap gap-1 text-[11px]">
        {[
          { id: "all", label: t.all },
          { id: "order", label: t.orders },
          { id: "payment_reminder", label: t.dues },
          { id: "delivery", label: t.deliveries },
          { id: "follow_up", label: t.followUps },
        ].map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setFilterType(chip.id)}
            className={`px-2.5 py-1 rounded-lg border font-medium transition-all ${
              filterType === chip.id
                ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 font-bold"
                : isLight
                ? "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
                : "bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800"
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* History Items List */}
      <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-400 italic">
            {history.length === 0 ? "No tasks in history yet." : "No tasks match filter."}
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              onClick={() => onSelectEntry(item)}
              className={`p-3 rounded-xl border transition-all cursor-pointer group relative ${
                isLight
                  ? "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-900"
                  : "bg-slate-950 hover:bg-slate-850 border-slate-850 text-slate-200"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-semibold text-xs text-emerald-600 dark:text-emerald-400 truncate max-w-[140px]">
                  {item.card.customer_name || "Unnamed Task"}
                </span>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full border font-mono font-medium ${getTaskBadgeColor(
                      item.card.task_type
                    )}`}
                  >
                    {item.card.task_type}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {item.timestamp}
                  </span>
                </div>
              </div>

              <p className={`text-xs line-clamp-2 mb-1 leading-snug ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                {item.card.action || item.inputText}
              </p>

              {item.card.amount && (
                <div className="flex items-center justify-between text-[11px] font-mono pt-1 border-t border-slate-200 dark:border-slate-800/60 mt-1">
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                    ₹{item.card.amount.toLocaleString("en-IN")}
                  </span>
                  <span className="text-slate-400 text-[10px]">
                    {item.card.payment_status}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteEntry(item.id);
                }}
                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500 text-xs px-1.5 py-0.5 rounded transition-all"
                title="Delete"
              >
                ✕
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
