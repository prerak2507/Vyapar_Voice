"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { UILanguage, translations } from "@/lib/i18n";

interface VoiceInputProps {
  text: string;
  onChangeText: (val: string) => void;
  onSubmit: () => void;
  isExtracting: boolean;
  uiLang?: UILanguage;
  theme?: "dark" | "light";
}

export const VoiceInput: React.FC<VoiceInputProps> = ({
  text,
  onChangeText,
  onSubmit,
  isExtracting,
  uiLang = "gu",
  theme = "dark",
}) => {
  const t = translations[uiLang];
  const isLight = theme === "light";
  const [isListening, setIsListening] = useState(false);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [hasSpeechRecognition, setHasSpeechRecognition] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedLang, setSelectedLang] = useState<string>("auto");
  const [liveTranscriptCount, setLiveTranscriptCount] = useState(0);

  const recognitionRef = useRef<any>(null);
  const shouldKeepListeningRef = useRef<boolean>(false);
  const onChangeTextRef = useRef(onChangeText);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    onChangeTextRef.current = onChangeText;
  }, [onChangeText]);

  // Audio Canvas Visualizer
  const startCanvasVisualizer = (stream: MediaStream) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const draw = () => {
        if (!canvasRef.current) return;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        analyser.getByteFrequencyData(dataArray);
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const barWidth = (canvas.width / bufferLength) * 2;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          const barHeight = (dataArray[i] / 255) * canvas.height;
          ctx.fillStyle = `rgb(16, 185, 129)`;
          ctx.fillRect(x, canvas.height - barHeight, barWidth - 2, barHeight);
          x += barWidth;
        }

        animationFrameRef.current = requestAnimationFrame(draw);
      };

      draw();
    } catch (e) {
      console.warn("Visualizer error:", e);
    }
  };

  const stopCanvasVisualizer = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
    }
  };

  // Native Audio Recording (Offline)
  const startNativeRecording = async () => {
    try {
      setErrorMsg(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        stream.getTracks().forEach((track) => track.stop());
        stopCanvasVisualizer();
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setIsRecordingAudio(true);
      setRecordingSeconds(0);

      startCanvasVisualizer(stream);

      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error("Native recording error:", err);
      setErrorMsg("Mic permission required.");
    }
  };

  const stopNativeRecording = () => {
    if (mediaRecorderRef.current && isRecordingAudio) {
      mediaRecorderRef.current.stop();
      setIsRecordingAudio(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  // Web Speech Recognition Initialization
  const initRecognition = useCallback((langToUse?: string) => {
    if (typeof window === "undefined") return;

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
      recognitionRef.current = null;
    }

    const SpeechRecognitionAPI =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognitionAPI) {
      setHasSpeechRecognition(true);
      try {
        const recognition = new SpeechRecognitionAPI();
        recognition.continuous = true;
        recognition.interimResults = true;

        const targetLang = langToUse || selectedLang;
        const actualRecognitionLang =
          targetLang === "auto" ? "gu-IN" : targetLang;

        recognition.lang = actualRecognitionLang;

        recognition.onstart = () => {
          setIsListening(true);
          setErrorMsg(null);
          setLiveTranscriptCount(0);
        };

        recognition.onresult = (event: any) => {
          let currentTranscript = "";
          for (let i = 0; i < event.results.length; i++) {
            currentTranscript += event.results[i][0].transcript;
          }
          if (currentTranscript.trim()) {
            onChangeTextRef.current(currentTranscript);
            setLiveTranscriptCount(currentTranscript.trim().length);
          }
        };

        recognition.onerror = (err: any) => {
          console.warn("Speech recognition notice:", err.error || err);
          if (shouldKeepListeningRef.current) {
            shouldKeepListeningRef.current = false;
            setIsListening(false);
            setErrorMsg("Browser speech busy. Switched to offline recorder (📻).");
            startNativeRecording();
          }
        };

        recognition.onend = () => {
          if (shouldKeepListeningRef.current) {
            try {
              recognition.start();
            } catch {
              setIsListening(false);
            }
          } else {
            setIsListening(false);
          }
        };

        recognitionRef.current = recognition;
      } catch (e) {
        console.error("Speech recognition setup error:", e);
        setHasSpeechRecognition(false);
      }
    }
  }, [selectedLang]);

  useEffect(() => {
    initRecognition();
    return () => {
      shouldKeepListeningRef.current = false;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, [initRecognition]);

  const handleLanguageChange = (newLang: string) => {
    setErrorMsg(null);
    setSelectedLang(newLang);
    if (isListening) {
      shouldKeepListeningRef.current = false;
      try {
        recognitionRef.current?.stop();
      } catch {}
      setIsListening(false);
    }
    initRecognition(newLang);
  };

  const toggleSpeechRecognition = () => {
    setErrorMsg(null);
    if (!recognitionRef.current) initRecognition();

    if (isListening) {
      shouldKeepListeningRef.current = false;
      try {
        recognitionRef.current?.stop();
      } catch {}
      setIsListening(false);
    } else {
      shouldKeepListeningRef.current = true;
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch {
        startNativeRecording();
      }
    }
  };

  const handleAudioPlayPause = () => {
    if (!audioElementRef.current) return;
    if (isPlayingAudio) {
      audioElementRef.current.pause();
      setIsPlayingAudio(false);
    } else {
      audioElementRef.current.play();
      setIsPlayingAudio(true);
    }
  };

  const handleClearAudio = () => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioUrl(null);
    setIsPlayingAudio(false);
  };

  const handleExtractAudioRecording = () => {
    if (text.trim()) {
      onSubmit();
    } else {
      setErrorMsg("Please speak or type an instruction first.");
    }
  };

  return (
    <div
      className={`backdrop-blur-md border rounded-2xl p-5 shadow-2xl space-y-5 transition-all ${
        isLight
          ? "bg-white/95 border-slate-300 text-slate-900 shadow-slate-200/50"
          : "bg-slate-900/90 border-slate-800 text-slate-100 shadow-2xl"
      }`}
    >
      {/* Top Header Control Bar */}
      <div
        className={`flex items-center justify-between border-b pb-3 ${
          isLight ? "border-slate-200" : "border-slate-800/80"
        }`}
      >
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            🎙️
          </div>
          <div>
            <h2 className={`font-semibold text-sm ${isLight ? "text-slate-900" : "text-slate-100"}`}>
              {t.voiceHubTitle}
            </h2>
            <p className={`text-[11px] ${isLight ? "text-slate-500" : "text-slate-400"}`}>
              {t.voiceHubSub}
            </p>
          </div>
        </div>

        {/* Dynamic Language Selector */}
        <div
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs ${
            isLight ? "bg-slate-100 border-slate-300" : "bg-slate-950 border-slate-800"
          }`}
        >
          <span className={`font-medium ${isLight ? "text-slate-600" : "text-slate-400"}`}>
            {uiLang === "en" ? "Language:" : uiLang === "hi" ? "भाषा:" : "ભાષા:"}
          </span>
          <select
            value={selectedLang}
            onChange={(e) => handleLanguageChange(e.target.value)}
            disabled={isListening || isRecordingAudio}
            className={`bg-transparent font-semibold focus:outline-none cursor-pointer ${
              isLight ? "text-emerald-700 font-bold" : "text-emerald-400"
            }`}
          >
            <option value="auto" className={isLight ? "bg-white text-slate-900" : "bg-slate-900 text-slate-200"}>
              ✨ Auto (Code-Mixed)
            </option>
            <option value="gu-IN" className={isLight ? "bg-white text-slate-900" : "bg-slate-900 text-slate-200"}>
              🇬🇺 ગુજરાતી (gu-IN)
            </option>
            <option value="hi-IN" className={isLight ? "bg-white text-slate-900" : "bg-slate-900 text-slate-200"}>
              🇮🇳 हिंदी (hi-IN)
            </option>
            <option value="en-IN" className={isLight ? "bg-white text-slate-900" : "bg-slate-900 text-slate-200"}>
              🇬🇧 English (en-IN)
            </option>
          </select>
        </div>
      </div>

      {/* Mic Action Section */}
      <div className="flex flex-col items-center justify-center space-y-4 py-2">
        <div className="flex items-center justify-center gap-8">
          {/* Continuous Live Mic Button */}
          {hasSpeechRecognition && (
            <div className="flex flex-col items-center gap-1.5">
              <div className="relative">
                {isListening && (
                  <>
                    <div className="absolute -inset-3 rounded-full bg-rose-500/30 animate-ping" />
                    <div className="absolute -inset-1 rounded-full bg-rose-500/40 animate-pulse" />
                  </>
                )}
                <button
                  type="button"
                  onClick={toggleSpeechRecognition}
                  disabled={isExtracting || isRecordingAudio}
                  className={`relative flex items-center justify-center w-16 h-16 rounded-full transition-all duration-300 shadow-2xl ${
                    isListening
                      ? "bg-gradient-to-r from-rose-600 to-rose-500 text-white ring-4 ring-rose-500/40 scale-105 shadow-rose-600/50"
                      : isExtracting
                      ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                      : "bg-gradient-to-br from-emerald-500 to-emerald-700 hover:from-emerald-400 hover:to-emerald-600 text-white shadow-emerald-600/30 active:scale-95"
                  }`}
                  title={isListening ? "Stop Mic" : "Start Live Mic"}
                >
                  {isListening ? (
                    <span className="text-2xl animate-bounce">🎙️</span>
                  ) : (
                    <span className="text-2xl">🎤</span>
                  )}
                </button>
              </div>
              <span className={`text-xs font-semibold ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                {isListening ? t.liveActive : t.liveMic}
              </span>
            </div>
          )}

          {/* Native MediaRecorder Button */}
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={isRecordingAudio ? stopNativeRecording : startNativeRecording}
              disabled={isExtracting || isListening}
              className={`relative flex items-center justify-center w-16 h-16 rounded-full transition-all duration-300 shadow-2xl ${
                isRecordingAudio
                  ? "bg-gradient-to-r from-amber-500 to-amber-600 text-white ring-4 ring-amber-500/40 scale-105 animate-pulse shadow-amber-600/50"
                  : isLight
                  ? "bg-slate-200 hover:bg-slate-300 text-slate-800 border border-slate-300 active:scale-95"
                  : "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 active:scale-95"
              }`}
              title="Audio Recorder"
            >
              {isRecordingAudio ? (
                <span className="text-xl font-bold">⏹️</span>
              ) : (
                <span className="text-2xl">📻</span>
              )}
            </button>
            <span className={`text-xs font-semibold ${isLight ? "text-slate-700" : "text-slate-300"}`}>
              {isRecordingAudio ? `${recordingSeconds}s ${t.recording}` : t.audioRecord}
            </span>
          </div>
        </div>

        {/* Audio Spectrum Visualizer */}
        {isRecordingAudio && (
          <div
            className={`w-full max-w-sm h-12 rounded-xl overflow-hidden p-1.5 border shadow-inner ${
              isLight ? "bg-slate-100 border-slate-300" : "bg-slate-950 border-slate-800"
            }`}
          >
            <canvas ref={canvasRef} className="w-full h-full" width={280} height={40} />
          </div>
        )}

        {/* Status Text Display */}
        <p className="text-xs font-medium text-center">
          {isListening ? (
            <span className="text-rose-600 dark:text-rose-400 font-semibold flex items-center justify-center gap-1.5 bg-rose-500/10 px-3 py-1.5 rounded-full border border-rose-500/20">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              {t.liveActive} ({liveTranscriptCount > 0 ? `${liveTranscriptCount} chars` : "Listening..."})
            </span>
          ) : isRecordingAudio ? (
            <span className="text-amber-600 dark:text-amber-400 font-semibold flex items-center justify-center gap-1.5 bg-amber-500/10 px-3 py-1.5 rounded-full border border-amber-500/20">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              Audio Recording ({recordingSeconds}s)... Tap ⏹️ to stop
            </span>
          ) : (
            <span className={isLight ? "text-slate-600" : "text-slate-300"}>{t.micInstruction}</span>
          )}
        </p>

        {/* Audio Player & Post-Recording Action Options */}
        {audioUrl && !isRecordingAudio && (
          <div
            className={`w-full max-w-md p-4 rounded-xl border space-y-3 shadow-lg ${
              isLight ? "bg-slate-50 border-slate-300" : "bg-slate-950 border-slate-800"
            }`}
          >
            <div
              className={`flex items-center justify-between text-xs font-semibold border-b pb-2 ${
                isLight ? "border-slate-200 text-slate-700" : "border-slate-800 text-slate-300"
              }`}
            >
              <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                <span>🎵</span> Recorded Audio Clip
              </span>
              <span className="text-[11px] font-mono opacity-70">{recordingSeconds}s</span>
            </div>

            <audio
              ref={audioElementRef}
              src={audioUrl}
              onEnded={() => setIsPlayingAudio(false)}
              className="hidden"
            />

            {/* Action Bar for Audio Recording */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleAudioPlayPause}
                className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border font-medium transition-all ${
                  isLight
                    ? "bg-slate-200 hover:bg-slate-300 text-slate-800 border-slate-300"
                    : "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
                }`}
              >
                {isPlayingAudio ? "⏸️ Pause" : "▶️ Play Audio"}
              </button>

              <button
                type="button"
                onClick={handleExtractAudioRecording}
                disabled={isExtracting}
                className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-3 py-1.5 rounded-lg transition-all shadow-md shadow-emerald-600/20 font-semibold"
              >
                ✨ Gemma 4 Extract
              </button>

              <button
                type="button"
                onClick={handleClearAudio}
                className="flex items-center gap-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-300 text-xs px-3 py-1.5 rounded-lg border border-rose-500/30 font-medium transition-all"
              >
                🗑️ Delete
              </button>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="text-xs text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-lg text-center font-medium">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Textarea Input Box */}
      <div>
        <textarea
          value={text}
          onChange={(e) => {
            setErrorMsg(null);
            onChangeText(e.target.value);
          }}
          placeholder={
            uiLang === "en"
              ? "e.g. Send 25 boxes to Manojbhai tomorrow, payment 12500 pending."
              : uiLang === "hi"
              ? "जैसे कल मनोजभाई को 25 बॉक्स भेजना है, ₹12,500 बाकी है।"
              : "દા.ત. કાલે મનોજભાઈને 25 box મોકલવાના છે, ₹12,500 payment pending છે."
          }
          rows={3}
          className={`w-full rounded-xl p-3.5 border transition-colors text-base leading-relaxed focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 ${
            isLight
              ? "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400"
              : "bg-slate-950 border-slate-800 text-slate-100 placeholder:text-slate-600"
          }`}
        />
      </div>

      {/* Submit Action Button */}
      <button
        type="button"
        onClick={onSubmit}
        disabled={isExtracting || !text.trim()}
        className="w-full bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 disabled:from-slate-300 disabled:to-slate-300 dark:disabled:from-slate-800 dark:disabled:to-slate-800 disabled:text-slate-500 text-white font-semibold py-3 px-4 rounded-xl shadow-lg shadow-emerald-600/25 transition-all flex items-center justify-center gap-2 text-base active:scale-[0.99]"
      >
        {isExtracting ? (
          <>
            <svg
              className="animate-spin h-5 w-5 text-white"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <span>{t.extracting}</span>
          </>
        ) : (
          <span>{t.extractBtn}</span>
        )}
      </button>
    </div>
  );
};
