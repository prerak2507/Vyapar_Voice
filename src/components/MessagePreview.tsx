"use client";

import React, { useState } from "react";
import { MessageOptions } from "@/lib/whatsapp";
import { UILanguage, translations } from "@/lib/i18n";

interface MessagePreviewProps {
  message: string;
  options: MessageOptions;
  onChangeOptions: (opts: MessageOptions) => void;
  uiLang?: UILanguage;
}

export const MessagePreview: React.FC<MessagePreviewProps> = ({
  message,
  options,
  onChangeOptions,
  uiLang = "gu",
}) => {
  const t = translations[uiLang];
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [upiInput, setUpiInput] = useState(options.upiId ?? "");

  const handleUpiChange = (val: string) => {
    setUpiInput(val);
    onChangeOptions({ ...options, upiId: val });
  };

  const handleToneChange = (tone: "polite" | "standard" | "urgent") => {
    onChangeOptions({ ...options, tone });
  };

  const handleCopy = async () => {
    if (!message) return;
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  // Enhanced SpeechSynthesis: Natural Spoken Pronunciation
  const handleSpeakGujarati = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      alert("Text-to-speech audio capability not available in browser.");
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();

    let speechableText = message
      .replace(/₹/g, "rupees ")
      .replace(/•/g, "")
      .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, "")
      .replace(/\n+/g, ". ");

    const utterance = new SpeechSynthesisUtterance(speechableText);

    const voices = window.speechSynthesis.getVoices();
    const guVoice = voices.find((v) => v.lang.startsWith("gu") || v.lang.includes("Gujarati"));
    const hiVoice = voices.find((v) => v.lang.startsWith("hi") || v.lang.includes("Hindi"));
    const enVoice = voices.find((v) => v.lang.startsWith("en") || v.lang.includes("English"));

    if (uiLang === "en" && enVoice) {
      utterance.voice = enVoice;
      utterance.lang = "en-IN";
    } else if (uiLang === "hi" && hiVoice) {
      utterance.voice = hiVoice;
      utterance.lang = "hi-IN";
    } else if (guVoice) {
      utterance.voice = guVoice;
      utterance.lang = "gu-IN";
    } else {
      utterance.lang = "en-IN";
    }

    utterance.rate = 0.9;
    utterance.pitch = 1.0;

    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  // Print Thermal Delivery Slip / Receipt (100% Emoji-Free)
  const handlePrintSlip = () => {
    if (!message) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const cleanReceiptText = message
      .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1F600}-\u{1F64F}\u{2600}-\u{26FF}]/gu, "")
      .replace(/[✅🚚💰📋🙏⚠️]/g, "")
      .trim();

    printWindow.document.write(`
      <html>
        <head>
          <title>Vyapar Voice — Delivery Receipt</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; padding: 20px; max-width: 400px; margin: auto; color: #000; }
            .receipt { border: 2px dashed #000; padding: 15px; border-radius: 6px; }
            h2 { text-align: center; margin-bottom: 5px; font-size: 18px; text-transform: uppercase; font-weight: bold; }
            .meta { text-align: center; font-size: 11px; color: #444; margin-bottom: 15px; border-bottom: 1px solid #ccc; padding-bottom: 8px; }
            pre { white-space: pre-wrap; font-size: 13px; line-height: 1.6; font-family: monospace, sans-serif; }
            .footer { text-align: center; margin-top: 15px; font-size: 10px; border-top: 1px solid #ccc; padding-top: 8px; color: #555; }
          </style>
        </head>
        <body>
          <div class="receipt">
            <h2>Vyapar Voice Delivery Slip</h2>
            <div class="meta">Date: ${new Date().toLocaleString("en-IN")}</div>
            <pre>${cleanReceiptText}</pre>
            <div class="footer">Vyapar Voice Local On-Device Assistant</div>
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;

  return (
    <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-5 shadow-2xl space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">💬</span>
          <h2 className="font-semibold text-base text-slate-100">
            {t.whatsappTitle}
          </h2>
        </div>
        <span className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 rounded-full font-medium">
          {uiLang === "en" ? "Live Preview" : uiLang === "hi" ? "लाइव अपडेट" : "લાઈવ અપડેટ"}
        </span>
      </div>

      {/* Innovation Tool 1: Message Tone Switcher */}
      <div className="space-y-1.5">
        <label className="block text-[11px] font-semibold text-slate-400">
          {t.messageTone}
        </label>
        <div className="grid grid-cols-3 gap-1.5 text-xs">
          {[
            { id: "polite", label: t.tonePolite },
            { id: "standard", label: t.toneStandard },
            { id: "urgent", label: t.toneUrgent },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleToneChange(item.id as any)}
              className={`py-1.5 px-2 rounded-lg border text-center transition-all font-medium ${
                (options.tone ?? "standard") === item.id
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50"
                  : "bg-slate-950 text-slate-400 border-slate-850 hover:bg-slate-800"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Innovation Tool 2: UPI ID Embedder */}
      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-slate-400">
          {t.upiLabel}
        </label>
        <input
          type="text"
          value={upiInput}
          onChange={(e) => handleUpiChange(e.target.value)}
          placeholder={t.upiPlaceholder}
          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 transition-colors font-mono"
        />
      </div>

      {/* Message Text Content */}
      <div className="bg-slate-950 border border-slate-850 rounded-xl p-4 font-sans text-sm text-slate-200 whitespace-pre-wrap leading-relaxed shadow-inner">
        {message ? (
          message
        ) : (
          <span className="text-slate-600 italic">
            {uiLang === "en" ? "WhatsApp message preview will appear here based on task card..." : uiLang === "hi" ? "टास्क कार्ड के आधार पर व्हाट्सएप संदेश यहां दिखाई देगा..." : "ટાસ્ક કાર્ડના આધારે વોટ્સએપ સંદેશ અહી દેખાશે..."}
          </span>
        )}
      </div>

      {/* Action Buttons Grid */}
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        {/* Innovation Tool 3: Audio TTS Reader */}
        <button
          type="button"
          onClick={handleSpeakGujarati}
          disabled={!message}
          className={`flex items-center justify-center gap-1.5 text-xs font-medium py-2.5 px-3 rounded-xl border transition-all active:scale-[0.98] ${
            isSpeaking
              ? "bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse font-semibold"
              : "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
          }`}
        >
          <span>{isSpeaking ? t.stopAudio : t.listenAudio}</span>
        </button>

        {/* Innovation Tool 4: Thermal Receipt Print Slip */}
        <button
          type="button"
          onClick={handlePrintSlip}
          disabled={!message}
          className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium py-2.5 px-3 rounded-xl border border-slate-700 transition-all active:scale-[0.98]"
        >
          <span>{t.printSlip}</span>
        </button>

        <button
          type="button"
          onClick={handleCopy}
          disabled={!message}
          className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 font-medium py-2.5 px-3 rounded-xl transition-all active:scale-[0.98] text-xs border border-slate-700"
        >
          {copied ? (
            <span className="text-emerald-400">{t.copied}</span>
          ) : (
            <span>{t.copyText}</span>
          )}
        </button>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`flex items-center justify-center gap-1.5 font-medium py-2.5 px-3 rounded-xl transition-all text-xs ${
            message
              ? "bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white shadow-lg shadow-emerald-600/20 active:scale-[0.98]"
              : "bg-slate-800 text-slate-600 pointer-events-none"
          }`}
        >
          <span>{t.openWhatsapp}</span>
        </a>
      </div>
    </div>
  );
};
