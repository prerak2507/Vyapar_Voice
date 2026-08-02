"use client";

import React, { useState, useEffect } from "react";
import { TaskCard as TaskCardType, emptyCard } from "@/lib/schema";
import { SAMPLE_CHIPS } from "@/lib/samples";
import { buildWhatsAppMessage, MessageOptions } from "@/lib/whatsapp";
import { warmModel } from "@/lib/ollama";
import { VoiceInput } from "@/components/VoiceInput";
import { TaskCardComponent } from "@/components/TaskCard";
import { MessagePreview } from "@/components/MessagePreview";
import { TaskHistory, HistoryEntry } from "@/components/TaskHistory";
import { DuesWidget } from "@/components/DuesWidget";
import { UILanguage, translations } from "@/lib/i18n";

export default function Home() {
  const [inputText, setInputText] = useState("");
  const [card, setCard] = useState<TaskCardType>(emptyCard());
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [ollamaStatus, setOllamaStatus] = useState<{ online: boolean; model: string } | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [msgOptions, setMsgOptions] = useState<MessageOptions>({ tone: "standard", upiId: "" });
  const [uiLang, setUiLang] = useState<UILanguage>("gu");

  const t = translations[uiLang];

  // Warm model on mount & load history + UI lang preference
  useEffect(() => {
    warmModel().then((res) => {
      setOllamaStatus(res);
    });

    try {
      const savedHistory = localStorage.getItem("vyaparvoice_history");
      if (savedHistory) {
        setHistory(JSON.parse(savedHistory));
      }
      const savedUpi = localStorage.getItem("vyaparvoice_upi");
      if (savedUpi) {
        setMsgOptions((prev) => ({ ...prev, upiId: savedUpi }));
      }
      const savedUiLang = localStorage.getItem("vyaparvoice_uilang") as UILanguage;
      if (savedUiLang && (savedUiLang === "gu" || savedUiLang === "hi" || savedUiLang === "en")) {
        setUiLang(savedUiLang);
      }
    } catch {
      // Ignore read errors
    }
  }, []);

  // Save state
  useEffect(() => {
    try {
      localStorage.setItem("vyaparvoice_history", JSON.stringify(history));
      localStorage.setItem("vyaparvoice_uilang", uiLang);
      if (msgOptions.upiId) {
        localStorage.setItem("vyaparvoice_upi", msgOptions.upiId);
      }
    } catch {
      // Ignore write errors
    }
  }, [history, msgOptions, uiLang]);

  const handleExtract = async (overrideText?: string) => {
    const textToExtract = (overrideText ?? inputText).trim();
    if (!textToExtract) return;

    setIsExtracting(true);

    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: textToExtract }),
      });

      if (res.ok) {
        const data: TaskCardType = await res.json();
        setCard(data);

        const newEntry: HistoryEntry = {
          id: Date.now().toString(),
          timestamp: new Date().toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          card: data,
          inputText: textToExtract,
        };
        setHistory((prev) => [newEntry, ...prev.slice(0, 49)]);
      }
    } catch (err) {
      console.error("Extraction error:", err);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleChipClick = (chipText: string) => {
    setInputText(chipText);
    handleExtract(chipText);
  };

  const handleSelectHistoryEntry = (entry: HistoryEntry) => {
    setCard(entry.card);
    setInputText(entry.inputText);
    setShowHistory(false);
  };

  const handleDeleteHistoryEntry = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  // Generate live WhatsApp message in user's selected UI language
  const whatsappMessage = buildWhatsAppMessage(card, { ...msgOptions, lang: uiLang });

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 selection:bg-emerald-500 selection:text-white">
      {/* Top Navbar Header */}
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-lg border-b border-slate-800/80 px-4 sm:px-8 py-3.5 shadow-xl">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  {t.appTitle.split(" ")[0]} <span className="text-emerald-400">{t.appTitle.split(" ")[1] || "Voice"}</span>
                </h1>
                <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-full font-mono font-semibold">
                  Gemma 4
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                {t.appSubtitle}
              </p>
            </div>
          </div>

          {/* Header Right Status Badges, UI Language Switcher & History Toggle */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {/* UI Language Switcher */}
            <div className="flex items-center gap-1 bg-slate-950 px-3 py-1.5 rounded-full border border-slate-800 text-xs">
              <span className="text-slate-400 font-medium">🌐 UI:</span>
              <select
                value={uiLang}
                onChange={(e) => setUiLang(e.target.value as UILanguage)}
                className="bg-transparent text-emerald-400 font-bold focus:outline-none cursor-pointer"
              >
                <option value="gu" className="bg-slate-900 text-slate-200">🇬🇺 ગુજરાતી</option>
                <option value="hi" className="bg-slate-900 text-slate-200">🇮🇳 हिंदी</option>
                <option value="en" className="bg-slate-900 text-slate-200">🇬🇧 English</option>
              </select>
            </div>

            {/* History Toggle Button */}
            <button
              type="button"
              onClick={() => setShowHistory(!showHistory)}
              className={`px-3 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 ${
                showHistory
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-lg shadow-emerald-500/10"
                  : "bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white"
              }`}
              title="History"
            >
              <span>📜 {t.historyToggle}</span>
              <span className="bg-slate-800 text-slate-300 px-1.5 py-0.2 rounded-full text-[10px] font-mono">
                {history.length}
              </span>
            </button>

            {/* Ollama Model Status Badge */}
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-3.5 py-1.5 rounded-full shadow-inner">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  ollamaStatus?.online === true
                    ? "bg-emerald-400 shadow-sm shadow-emerald-400/50"
                    : ollamaStatus?.online === false
                    ? "bg-amber-400 shadow-sm shadow-amber-400/50"
                    : "bg-slate-600 animate-pulse"
                }`}
              />
              <span className="text-xs font-mono text-slate-200 font-semibold">
                {ollamaStatus?.online === true
                  ? `${ollamaStatus.model}`
                  : ollamaStatus?.online === false
                  ? "Fallback Mode"
                  : "Checking Gemma..."}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Dashboard Grid */}
      <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Optional Left Column: Task History Sidebar */}
          {showHistory && (
            <div className="lg:col-span-3 transition-all duration-300 animate-fadeIn">
              <TaskHistory
                history={history}
                onSelectEntry={handleSelectHistoryEntry}
                onDeleteEntry={handleDeleteHistoryEntry}
                onClearHistory={handleClearHistory}
                uiLang={uiLang}
              />
            </div>
          )}

          {/* Middle Main Column: Voice Input + Editable Card */}
          <div
            className={`space-y-6 transition-all duration-300 ${
              showHistory ? "lg:col-span-5" : "lg:col-span-7"
            }`}
          >
            {/* Voice Input Component */}
            <VoiceInput
              text={inputText}
              onChangeText={setInputText}
              onSubmit={() => handleExtract()}
              isExtracting={isExtracting}
            />

            {/* Sample Chips Section */}
            <div className="bg-slate-900/60 backdrop-blur-md border border-slate-800/80 rounded-2xl p-4 shadow-xl space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-semibold text-slate-300">{t.sampleTitle}</span>
                <span className="text-[10px] text-slate-500">{t.sampleTapTip}</span>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {SAMPLE_CHIPS.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => handleChipClick(chip.text)}
                    disabled={isExtracting}
                    className="bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-emerald-300 border border-slate-800 hover:border-emerald-500/40 text-xs px-3 py-1.5 rounded-xl transition-all active:scale-95 text-left disabled:opacity-50 font-medium"
                  >
                    <span className="font-bold text-emerald-400 mr-1.5">•</span>
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Extraction Shimmer Skeleton / Task Card */}
            {isExtracting ? (
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-2xl space-y-4 animate-pulse">
                <div className="h-6 bg-slate-800 rounded w-1/3" />
                <div className="grid grid-cols-2 gap-3">
                  <div className="h-10 bg-slate-800 rounded" />
                  <div className="h-10 bg-slate-800 rounded" />
                </div>
                <div className="h-10 bg-slate-800 rounded w-full" />
                <div className="grid grid-cols-2 gap-3">
                  <div className="h-10 bg-slate-800 rounded" />
                  <div className="h-10 bg-slate-800 rounded" />
                </div>
              </div>
            ) : (
              <TaskCardComponent card={card} onChange={setCard} uiLang={uiLang} />
            )}
          </div>

          {/* Right Column: Live WhatsApp Preview & Business Dues Widget */}
          <div
            className={`space-y-6 transition-all duration-300 ${
              showHistory ? "lg:col-span-4" : "lg:col-span-5"
            }`}
          >
            {/* Live WhatsApp Message Preview */}
            <MessagePreview
              message={whatsappMessage}
              options={msgOptions}
              onChangeOptions={setMsgOptions}
            />

            {/* Business Dues & Insights Widget */}
            <DuesWidget history={history} uiLang={uiLang} />
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="text-center text-xs text-slate-500 py-6 border-t border-slate-900 mt-12">
        <div className="max-w-7xl mx-auto px-4 space-y-1">
          <p className="font-medium text-slate-400">
            VyaparVoice — Powered by Gemma 4 via Ollama local on-device inference.
          </p>
          <p className="text-[11px] text-slate-600">
            Offline-Capable • Zero Per-Call Cost • 100% Customer Ledger Privacy
          </p>
        </div>
      </footer>
    </main>
  );
}
