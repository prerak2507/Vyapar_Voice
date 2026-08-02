"use client";

import React, { useState } from "react";
import { CustomSlangTerm } from "@/lib/slang";
import { UILanguage } from "@/lib/i18n";

interface SlangManagerProps {
  isOpen: boolean;
  onClose: () => void;
  slangTerms: CustomSlangTerm[];
  onAddTerm: (newTerm: CustomSlangTerm) => void;
  onDeleteTerm: (id: string) => void;
  uiLang?: UILanguage;
  theme?: "dark" | "light";
}

export const SlangManager: React.FC<SlangManagerProps> = ({
  isOpen,
  onClose,
  slangTerms,
  onAddTerm,
  onDeleteTerm,
  uiLang = "gu",
  theme = "dark",
}) => {
  const isLight = theme === "light";
  const [term, setTerm] = useState("");
  const [meaning, setMeaning] = useState("");
  const [valueInput, setValueInput] = useState("");

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!term.trim() || !meaning.trim()) return;

    const num = valueInput ? parseFloat(valueInput) : null;
    const newTerm: CustomSlangTerm = {
      id: Date.now().toString(),
      term: term.trim(),
      meaning: meaning.trim(),
      numericValue: isNaN(num as number) ? null : num,
    };

    onAddTerm(newTerm);
    setTerm("");
    setMeaning("");
    setValueInput("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div
        className={`w-full max-w-lg border rounded-2xl p-6 shadow-2xl space-y-5 transition-all ${
          isLight ? "bg-white text-slate-900 border-slate-300" : "bg-slate-900 text-slate-100 border-slate-800"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b pb-3 border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🧠</span>
            <div>
              <h2 className="font-bold text-lg">
                {uiLang === "en" ? "Adaptive Slang & Terminology Dictionary" : uiLang === "hi" ? "व्यापारिक शब्दावली (Slang Dictionary)" : "વ્યાપારી શબ્દો અને સ્લેંગ ડિરેક્ટરી"}
              </h2>
              <p className="text-xs text-slate-500">
                {uiLang === "en"
                  ? "Teach Gemma 4 new trade terms in English, Hindi, or Gujarati"
                  : uiLang === "hi"
                  ? "Gemma 4 को नए व्यापारिक शब्द सिखाएं"
                  : "Gemma 4 ને નવા વ્યાપારી શબ્દો અને સ્લેંગ શીખવો"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 text-lg font-bold px-2 py-1"
          >
            ✕
          </button>
        </div>

        {/* Add New Slang Form */}
        <form onSubmit={handleSubmit} className="space-y-3 bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-xl">
          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 block">
            ✨ {uiLang === "en" ? "Teach New Terminology:" : uiLang === "hi" ? "नया शब्द जोड़ें:" : "નવો શબ્દ ઉમેરો:"}
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <input
              type="text"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder={uiLang === "en" ? "Term (e.g. તાન / bori)" : "શબ્દ (દા.ત. તાન / કટ્ટો)"}
              className={`p-2 rounded-lg border focus:outline-none focus:border-emerald-500 ${
                isLight ? "bg-white border-slate-300 text-slate-900" : "bg-slate-950 border-slate-800 text-slate-100"
              }`}
              required
            />
            <input
              type="text"
              value={meaning}
              onChange={(e) => setMeaning(e.target.value)}
              placeholder={uiLang === "en" ? "Meaning (e.g. 100 meters)" : "અર્થ (દા.ત. 100 meters / 25 kg)"}
              className={`p-2 rounded-lg border focus:outline-none focus:border-emerald-500 ${
                isLight ? "bg-white border-slate-300 text-slate-900" : "bg-slate-950 border-slate-800 text-slate-100"
              }`}
              required
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={valueInput}
              onChange={(e) => setValueInput(e.target.value)}
              placeholder={uiLang === "en" ? "Numeric Value (Optional, e.g. 100 or 50000)" : "સંખ્યાત્મક કિંમત (દા.ત. 50000)"}
              className={`flex-1 p-2 text-xs rounded-lg border focus:outline-none focus:border-emerald-500 font-mono ${
                isLight ? "bg-white border-slate-300 text-slate-900" : "bg-slate-950 border-slate-800 text-slate-100"
              }`}
            />
            <button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs px-4 py-2 rounded-lg transition-all shadow-md shadow-emerald-600/20 active:scale-95"
            >
              + {uiLang === "en" ? "Learn Term" : "શબ્દ યાદ રાખો"}
            </button>
          </div>
        </form>

        {/* Existing Learned Slang List */}
        <div className="space-y-2">
          <span className="text-xs font-semibold text-slate-400 block">
            📜 {uiLang === "en" ? "Learned Merchant Terms:" : "શીખેલ વેપારી શબ્દો:"} ({slangTerms.length})
          </span>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {slangTerms.map((item) => (
              <div
                key={item.id}
                className={`flex items-center justify-between p-2.5 rounded-lg border text-xs ${
                  isLight ? "bg-slate-50 border-slate-200" : "bg-slate-950 border-slate-800"
                }`}
              >
                <div>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 mr-2">{item.term}</span>
                  <span className="text-slate-500">→ {item.meaning}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteTerm(item.id)}
                  className="text-slate-400 hover:text-rose-500 text-xs px-1.5 py-0.5 rounded transition-all"
                  title="Remove"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="pt-2 text-right border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium px-4 py-2 rounded-xl transition-all"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
