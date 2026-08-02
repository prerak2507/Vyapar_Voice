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
import { SlangManager } from "@/components/SlangManager";
import { UILanguage, translations } from "@/lib/i18n";
import { CustomSlangTerm, DEFAULT_SLANG_TERMS } from "@/lib/slang";

export default function Home() {
  const [inputText, setInputText] = useState("");
  const [card, setCard] = useState<TaskCardType>(emptyCard());
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [ollamaStatus, setOllamaStatus] = useState<{ online: boolean; model: string } | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showSlangModal, setShowSlangModal] = useState(false);
  const [msgOptions, setMsgOptions] = useState<MessageOptions>({ tone: "standard", upiId: "" });
  const [uiLang, setUiLang] = useState<UILanguage>("gu");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [slangTerms, setSlangTerms] = useState<CustomSlangTerm[]>(DEFAULT_SLANG_TERMS);
  const [batchNotice, setBatchNotice] = useState<string | null>(null);

  const t = translations[uiLang];
  const isLight = theme === "light";

  // Warm model on mount & load history + UI lang + theme + custom slang preference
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
      const savedTheme = localStorage.getItem("vyaparvoice_theme") as "dark" | "light";
      if (savedTheme === "light" || savedTheme === "dark") {
        setTheme(savedTheme);
      }
      const savedSlang = localStorage.getItem("vyaparvoice_slang");
      if (savedSlang) {
        setSlangTerms(JSON.parse(savedSlang));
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
      localStorage.setItem("vyaparvoice_theme", theme);
      localStorage.setItem("vyaparvoice_slang", JSON.stringify(slangTerms));
      if (msgOptions.upiId) {
        localStorage.setItem("vyaparvoice_upi", msgOptions.upiId);
      }
    } catch {
      // Ignore write errors
    }
  }, [history, msgOptions, uiLang, theme, slangTerms]);

  const handleAddSlangTerm = (newTerm: CustomSlangTerm) => {
    setSlangTerms((prev) => [newTerm, ...prev]);
  };

  const handleDeleteSlangTerm = (id: string) => {
    setSlangTerms((prev) => prev.filter((item) => item.id !== id));
  };

  const handleExtract = async (overrideText?: string) => {
    const textToExtract = (overrideText ?? inputText).trim();
    if (!textToExtract) return;

    setIsExtracting(true);
    setBatchNotice(null);

    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textToExtract,
          customSlang: slangTerms,
        }),
      });

      if (res.ok) {
        const payload = await res.json();
        const extractedCards: TaskCardType[] = payload.cards || [payload];
        const isBatch: boolean = payload.isBatch || extractedCards.length > 1;

        if (extractedCards.length > 0) {
          setCard(extractedCards[0]);

          const newEntries: HistoryEntry[] = extractedCards.map((c, index) => ({
            id: (Date.now() + index).toString(),
            timestamp: new Date().toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
            }),
            card: c,
            inputText: textToExtract,
          }));

          setHistory((prev) => [...newEntries, ...prev].slice(0, 50));

          if (isBatch && extractedCards.length > 1) {
            setBatchNotice(
              uiLang === "en"
                ? `⚡ Burst Mode: Split into ${extractedCards.length} separate customer cards!`
                : uiLang === "hi"
                ? `⚡ बर्स्ट मोड: ${extractedCards.length} अलग-अलग ग्राहक कार्ड में विभाजित!`
                : `⚡ બર્સ્ટ મોડ: ${extractedCards.length} અલગ-અલગ ગ્રાહક કાર્ડમાં વિભાજિત!`
            );
            setTimeout(() => setBatchNotice(null), 6000);
          }
        }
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

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  // Generate live WhatsApp message in user's selected UI language
  const whatsappMessage = buildWhatsAppMessage(card, { ...msgOptions, lang: uiLang });

  return (
    <main
      className={`min-h-screen transition-colors duration-300 ${
        isLight
          ? "bg-slate-100 text-slate-900 selection:bg-emerald-500 selection:text-white"
          : "bg-slate-950 text-slate-100 selection:bg-emerald-500 selection:text-white"
      }`}
    >
      {/* Slang Manager Modal */}
      <SlangManager
        isOpen={showSlangModal}
        onClose={() => setShowSlangModal(false)}
        slangTerms={slangTerms}
        onAddTerm={handleAddSlangTerm}
        onDeleteTerm={handleDeleteSlangTerm}
        uiLang={uiLang}
        theme={theme}
      />

      {/* Top Navbar Header */}
      <header
        className={`sticky top-0 z-40 backdrop-blur-lg border-b px-4 sm:px-8 py-3.5 shadow-xl transition-colors ${
          isLight
            ? "bg-white/90 border-slate-200 text-slate-900"
            : "bg-slate-900/90 border-slate-800/80 text-white"
        }`}
      >
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className={`text-xl sm:text-2xl font-black tracking-tight ${isLight ? "text-slate-900" : "text-white"}`}>
                  {t.appTitle.split(" ")[0]} <span className="text-emerald-600 dark:text-emerald-400">{t.appTitle.split(" ")[1] || "Voice"}</span>
                </h1>
                <span className="text-xs bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-full font-mono font-semibold">
                  Gemma 4
                </span>
                <span className="text-[11px] bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded-full font-mono font-semibold hidden md:inline">
                  ⚡ Multi-Customer Burst Mode
                </span>
              </div>
              <p className={`text-xs hidden sm:block ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                {t.appSubtitle}
              </p>
            </div>
          </div>

          {/* Header Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Learn Slang Dictionary Button */}
            <button
              type="button"
              onClick={() => setShowSlangModal(true)}
              className="px-3 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition-all bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/40 hover:bg-purple-500/25 active:scale-95 shadow-sm"
              title="Learn New Merchant Slang"
            >
              <span>🧠 {uiLang === "en" ? "Learn Terms" : uiLang === "hi" ? "शब्द सिखाएं" : "શબ્દો શીખવો"}</span>
              <span className="bg-purple-500/20 text-purple-800 dark:text-purple-200 px-1.5 py-0.2 rounded-full text-[10px] font-mono">
                {slangTerms.length}
              </span>
            </button>

            {/* Theme Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              className={`px-3 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 shadow-sm ${
                isLight
                  ? "bg-slate-200 text-slate-800 border-slate-300 hover:bg-slate-300"
                  : "bg-slate-950 text-slate-200 border-slate-800 hover:bg-slate-800"
              }`}
              title="Toggle Light / Dark Theme"
            >
              <span>{isLight ? "☀️ Light" : "🌙 Dark"}</span>
            </button>

            {/* UI Language Switcher */}
            <div
              className={`flex items-center gap-1 px-3 py-1.5 rounded-full border text-xs ${
                isLight ? "bg-slate-100 border-slate-300" : "bg-slate-950 border-slate-800"
              }`}
            >
              <span className={`font-medium ${isLight ? "text-slate-600" : "text-slate-400"}`}>🌐 UI:</span>
              <select
                value={uiLang}
                onChange={(e) => setUiLang(e.target.value as UILanguage)}
                className={`bg-transparent font-bold focus:outline-none cursor-pointer ${
                  isLight ? "text-emerald-700" : "text-emerald-400"
                }`}
              >
                <option value="gu" className={isLight ? "bg-white text-slate-900" : "bg-slate-900 text-slate-200"}>🇬🇺 ગુજરાતી</option>
                <option value="hi" className={isLight ? "bg-white text-slate-900" : "bg-slate-900 text-slate-200"}>🇮🇳 हिंदी</option>
                <option value="en" className={isLight ? "bg-white text-slate-900" : "bg-slate-900 text-slate-200"}>🇬🇧 English</option>
              </select>
            </div>

            {/* History Toggle Button */}
            <button
              type="button"
              onClick={() => setShowHistory(!showHistory)}
              className={`px-3 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 ${
                showHistory
                  ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 shadow-lg shadow-emerald-500/10"
                  : isLight
                  ? "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200"
                  : "bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white"
              }`}
              title="History"
            >
              <span>📜 {t.historyToggle}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${isLight ? "bg-slate-200 text-slate-700" : "bg-slate-800 text-slate-300"}`}>
                {history.length}
              </span>
            </button>

            {/* Ollama Model Status Badge */}
            <div
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border shadow-inner ${
                isLight ? "bg-slate-100 border-slate-300" : "bg-slate-950 border-slate-800"
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  ollamaStatus?.online === true
                    ? "bg-emerald-500 shadow-sm shadow-emerald-500/50"
                    : ollamaStatus?.online === false
                    ? "bg-amber-500 shadow-sm shadow-amber-500/50"
                    : "bg-slate-400 animate-pulse"
                }`}
              />
              <span className={`text-xs font-mono font-semibold ${isLight ? "text-slate-800" : "text-slate-200"}`}>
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
        {/* Multi-Customer Batch Mode Toast Banner */}
        {batchNotice && (
          <div className="mb-4 p-3 rounded-xl bg-purple-500/20 border border-purple-500/50 text-purple-800 dark:text-purple-200 text-xs font-bold flex items-center justify-between shadow-lg animate-bounce">
            <span>{batchNotice}</span>
            <button type="button" onClick={() => setBatchNotice(null)} className="text-sm px-2">✕</button>
          </div>
        )}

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
                theme={theme}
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
              uiLang={uiLang}
              theme={theme}
            />

            {/* Sample Chips Section */}
            <div
              className={`backdrop-blur-md border rounded-2xl p-4 shadow-xl space-y-2 transition-all ${
                isLight
                  ? "bg-white/90 border-slate-300 text-slate-900"
                  : "bg-slate-900/60 border-slate-800/80 text-slate-100"
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className={`font-semibold ${isLight ? "text-slate-800" : "text-slate-300"}`}>{t.sampleTitle}</span>
                <span className={`text-[10px] ${isLight ? "text-slate-500" : "text-slate-500"}`}>{t.sampleTapTip}</span>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {SAMPLE_CHIPS.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => handleChipClick(chip.text)}
                    disabled={isExtracting}
                    className={`text-xs px-3 py-1.5 rounded-xl border transition-all active:scale-95 text-left disabled:opacity-50 font-medium ${
                      isLight
                        ? "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300 hover:border-emerald-500"
                        : "bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-emerald-300 border-slate-800 hover:border-emerald-500/40"
                    }`}
                  >
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 mr-1.5">•</span>
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Extraction Shimmer Skeleton / Task Card */}
            {isExtracting ? (
              <div
                className={`border rounded-2xl p-5 shadow-2xl space-y-4 animate-pulse ${
                  isLight ? "bg-white border-slate-300" : "bg-slate-900/90 border-slate-800"
                }`}
              >
                <div className={`h-6 rounded w-1/3 ${isLight ? "bg-slate-200" : "bg-slate-800"}`} />
                <div className="grid grid-cols-2 gap-3">
                  <div className={`h-10 rounded ${isLight ? "bg-slate-200" : "bg-slate-800"}`} />
                  <div className={`h-10 rounded ${isLight ? "bg-slate-200" : "bg-slate-800"}`} />
                </div>
                <div className={`h-10 rounded w-full ${isLight ? "bg-slate-200" : "bg-slate-800"}`} />
              </div>
            ) : (
              <TaskCardComponent card={card} onChange={setCard} uiLang={uiLang} theme={theme} />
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
              uiLang={uiLang}
              theme={theme}
            />

            {/* Business Dues & Insights Widget */}
            <DuesWidget history={history} uiLang={uiLang} theme={theme} />
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className={`text-center text-xs py-6 border-t mt-12 ${isLight ? "border-slate-300 text-slate-600" : "border-slate-900 text-slate-500"}`}>
        <div className="max-w-7xl mx-auto px-4 space-y-1">
          <p className="font-medium">
            VyaparVoice — Powered by Gemma 4 via Ollama local on-device inference.
          </p>
          <p className="text-[11px] opacity-80">
            Multi-Customer Burst Mode • Offline-Capable • Zero Per-Call Cost • Adaptive Merchant Terminology
          </p>
        </div>
      </footer>
    </main>
  );
}
