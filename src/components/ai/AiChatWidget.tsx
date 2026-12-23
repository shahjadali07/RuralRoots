"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Send,
  History,
  Plus,
  Eraser,
  Trash2,
  RotateCcw,
  LocateFixed,
  MapPin,
  CalendarCheck,
  CheckCircle2,
  Loader2,
  X,
  Globe,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Square,
} from "lucide-react";
import {
  AiBookingContext,
  AiChatLanguage,
  AiChatMessageItem,
  AiConversationSummary,
  aiPlannerApi,
  BookingQuote,
} from "@/lib/api/aiPlannerApi";
import { formatCurrency } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const LANG_UI: Record<
  "en" | "hi" | "hinglish",
  {
    subtitle: string;
    greeting: string;
    placeholder: string;
    suggestions: string[];
    newChat: string;
    clearChat: string;
    confirmBtn: string;
    locationBtn: string;
  }
> = {
  en: {
    subtitle: "Multilingual rural travel advisor",
    greeting:
      "Namaste! Ask me about verified farms, pricing, activities, or bookings — in English, हिंदी, or Hinglish.",
    placeholder: "Ask in English, हिंदी, or Hinglish...",
    suggestions: [
      "Plan a trip within ₹5,000 in Varanasi",
      "Can I reduce my accommodation expenses?",
      "Recommend organic farms in Kodagu",
    ],
    newChat: "New Chat",
    clearChat: "Clear Chat",
    confirmBtn: "Confirm Booking",
    locationBtn: "Location",
  },
  hi: {
    subtitle: "बहुभाषी ग्रामीण यात्रा सलाहकार",
    greeting:
      "नमस्ते! आप सत्यापित फार्म, कीमत, गतिविधियों या बुकिंग के बारे में हिंदी, English या Hinglish में पूछ सकते हैं।",
    placeholder: "हिंदी में सवाल पूछें (जैसे: वाराणसी में सबसे सस्ता फार्म)...",
    suggestions: [
      "वाराणसी में ऑर्गेनिक फार्म सुझाएं",
      "5000 रुपये के अंदर ट्रिप प्लान करें",
      "मेरी बुकिंग दिखाएं",
    ],
    newChat: "नई चैट",
    clearChat: "चैट साफ़ करें",
    confirmBtn: "बुकिंग कन्फर्म करें",
    locationBtn: "लोकेशन",
  },
  hinglish: {
    subtitle: "Multilingual rural travel advisor",
    greeting:
      "Namaste! Aap verified farms, price, activities ya booking ke baare me Hinglish, हिंदी ya English me pooch sakte hain.",
    placeholder: "Hinglish me poochein (jaise: Varanasi me sabse sasta farm)...",
    suggestions: [
      "Varanasi me sabse sasta farm kaunsa hai?",
      "5000 ke andar trip plan karo",
      "Meri bookings dikhao",
    ],
    newChat: "New Chat",
    clearChat: "Clear Chat",
    confirmBtn: "Booking Confirm Karein",
    locationBtn: "Location",
  },
};

const INITIAL_SUGGESTIONS = LANG_UI.en.suggestions;

export function AiChatWidget({
  selectedBookFarm,
  onClearBookFarm,
}: {
  selectedBookFarm?: { _id: string; farmName: string } | null;
  onClearBookFarm?: () => void;
} = {}) {
  const { user } = useAuth();

  const [conversationId, setConversationId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [conversations, setConversations] = useState<AiConversationSummary[]>(
    []
  );
  const [messages, setMessages] = useState<AiChatMessageItem[]>([
    {
      role: "assistant",
      text: "Namaste! Ask me about verified farms, pricing, activities, or your bookings — I remember our conversation context.",
      suggestedQuestions: INITIAL_SUGGESTIONS,
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [userLoc, setUserLoc] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [radiusKm, setRadiusKm] = useState<number>(50);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState("");
  const [selectedLang, setSelectedLang] = useState<AiChatLanguage>("auto");
  const [detectedLang, setDetectedLang] = useState<"en" | "hi" | "hinglish">("en");
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [voiceMode, setVoiceMode] = useState(false);
  const [ttsState, setTtsState] = useState<"idle" | "speaking" | "paused">(
    "idle"
  );
  const [speakingMsgIdx, setSpeakingMsgIdx] = useState<number | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  const recognitionRef = useRef<{
    stop: () => void;
  } | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("ruralroots_ai_lang");
      if (saved && ["auto", "en", "hi", "hinglish"].includes(saved)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSelectedLang(saved as AiChatLanguage);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      if (available.length > 0) setVoices(available);
    };
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
      window.speechSynthesis.cancel();
      recognitionRef.current?.stop();
    };
  }, []);

  const uiLangKey: "en" | "hi" | "hinglish" =
    selectedLang === "auto" ? detectedLang : selectedLang;
  const ui = LANG_UI[uiLangKey];

  const handleLanguageChange = (next: AiChatLanguage) => {
    setSelectedLang(next);
    try {
      window.localStorage.setItem("ruralroots_ai_lang", next);
    } catch {
      // ignore
    }
  };

  const stopPlayback = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setTtsState("idle");
    setSpeakingMsgIdx(null);
  }, []);

  const speakText = useCallback(
    (text: string, msgIndex?: number) => {
      setVoiceError("");
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setVoiceError("Text-to-speech is not supported in this browser.");
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const targetLang =
        uiLangKey === "hi" || /[\u0900-\u097F]/.test(text) ? "hi-IN" : "en-IN";
      utterance.lang = targetLang;

      const autoVoice =
        voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ||
        voices.find((v) =>
          v.lang.toLowerCase().startsWith(targetLang.slice(0, 2))
        );
      if (autoVoice) {
        utterance.voice = autoVoice;
      }

      utterance.onstart = () => {
        setTtsState("speaking");
        if (msgIndex !== undefined) setSpeakingMsgIdx(msgIndex);
      };
      utterance.onend = () => {
        setTtsState("idle");
        setSpeakingMsgIdx(null);
      };
      utterance.onerror = () => {
        setTtsState("idle");
        setSpeakingMsgIdx(null);
      };

      window.speechSynthesis.speak(utterance);
    },
    [uiLangKey, voices]
  );

  const togglePauseResume = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (ttsState === "speaking") {
      window.speechSynthesis.pause();
      setTtsState("paused");
    } else if (ttsState === "paused") {
      window.speechSynthesis.resume();
      setTtsState("speaking");
    }
  };

  const handleVoiceInput = () => {
    setVoiceError("");
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (e: {
          results: ArrayLike<ArrayLike<{ transcript: string }>>;
        }) => void;
        onerror: (e?: { error?: string }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (e: {
          results: ArrayLike<ArrayLike<{ transcript: string }>>;
        }) => void;
        onerror: (e?: { error?: string }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceError(
        "Voice recognition is not supported in this browser. Please type your message."
      );
      return;
    }
    const startRecognition = (langCode: string, allowFallback: boolean) => {
      try {
        const recognition = new SpeechRec();
        recognitionRef.current = recognition;
        recognition.lang = langCode;
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        setListening(true);
        recognition.onresult = (event) => {
          const transcript = event.results?.[0]?.[0]?.transcript || "";
          if (transcript.trim()) {
            setVoiceError("");
            setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
          }
        };
        recognition.onerror = (errEvent) => {
          setListening(false);
          const code = errEvent?.error || "";
          if (code === "aborted") {
            return;
          }
          if (code === "language-not-supported" && allowFallback && langCode !== "en-US") {
            startRecognition("en-US", false);
            return;
          }
          if (code === "not-allowed" || code === "service-not-allowed") {
            setVoiceError(
              "Microphone permission denied. Please allow mic access or type your message."
            );
          } else if (code === "no-speech") {
            setVoiceError("No speech detected. Tap the microphone and try again.");
          } else if (code === "audio-capture") {
            setVoiceError(
              "No microphone detected or mic is busy. Please check your mic or type."
            );
          } else if (code === "network") {
            setVoiceError(
              "Browser speech service is unavailable (network/browser restriction). Please type your message."
            );
          } else {
            setVoiceError("Could not capture voice input. Please try typing.");
          }
        };
        recognition.onend = () => {
          setListening(false);
        };
        recognition.start();
      } catch {
        setListening(false);
        setVoiceError("Voice input could not be started.");
      }
    };

    const preferredLang =
      uiLangKey === "hi" || uiLangKey === "hinglish" ? "hi-IN" : "en-IN";
    startRecognition(preferredLang, true);
  };

  // Interactive Conversational Booking State
  const [bookingCtx, setBookingCtx] = useState<AiBookingContext | null>(null);
  const [bkDate, setBkDate] = useState("");
  const [bkSlot, setBkSlot] = useState("");
  const [bkAdults, setBkAdults] = useState(2);
  const [bkChildren, setBkChildren] = useState(0);
  const [bkRequests, setBkRequests] = useState("");
  const [bkQuote, setBkQuote] = useState<BookingQuote | null>(null);
  const [bkError, setBkError] = useState("");
  const [bkLoading, setBkLoading] = useState(false);
  const [bkSuccess, setBkSuccess] = useState<{
    bookingCode: string;
    farmName: string;
    bookingDate: string;
    timeSlot: string;
    totalAmount: number;
  } | null>(null);

  useEffect(() => {
    if (!selectedBookFarm) return;
    let active = true;
    aiPlannerApi
      .getBookingAvailability(selectedBookFarm._id, 2)
      .then((res) => {
        if (!active) return;
        setBkError("");
        setBkSuccess(null);
        const firstDate = res.availableDates[0];
        const firstSlot = firstDate?.openSlots[0]?.slotLabel || "";
        setBookingCtx({
          farmId: selectedBookFarm._id,
          farmName: selectedBookFarm.farmName,
          availableDates: res.availableDates,
          adults: 2,
          children: 0,
          rooms: 1,
          checkInDate: firstDate?.date || "",
          timeSlot: firstSlot,
          quote: null,
        });
        setBkDate(firstDate?.date || "");
        setBkSlot(firstSlot);
        setBkAdults(2);
        setBkChildren(0);
      })
      .catch((err) => {
        if (!active) return;
        setBkError(err instanceof Error ? err.message : "Could not load availability.");
      });
    return () => {
      active = false;
    };
  }, [selectedBookFarm]);

  const refreshBookingQuote = async (
    farmId: string,
    date: string,
    slot: string,
    adults: number,
    children: number
  ) => {
    if (!user || user.role !== "tourist" || !date) {
      setBkQuote(null);
      return;
    }
    setBkError("");
    try {
      const res = await aiPlannerApi.getBookingQuote({
        farmId,
        checkInDate: date,
        timeSlot: slot,
        adults,
        children,
      });
      setBkQuote(res.quote);
    } catch (err) {
      setBkQuote(null);
      setBkError(err instanceof Error ? err.message : "Unavailable for selection.");
    }
  };

  const handleConfirmBooking = async () => {
    if (!bookingCtx || !bkDate || !bkSlot) return;
    if (!user) {
      setBkError("Please sign in as a tourist to confirm your booking.");
      return;
    }
    setBkLoading(true);
    setBkError("");
    try {
      const key = `ai-${bookingCtx.farmId}-${bkDate}-${bkAdults}-${bkChildren}-${Date.now()}`;
      const res = await aiPlannerApi.confirmBooking({
        confirm: true,
        farmId: bookingCtx.farmId,
        checkInDate: bkDate,
        checkOutDate: bkDate,
        timeSlot: bkSlot,
        adults: bkAdults,
        children: bkChildren,
        specialRequests: bkRequests.trim(),
        idempotencyKey: key,
      });
      setBkSuccess({
        bookingCode: res.booking.bookingCode,
        farmName: bookingCtx.farmName,
        bookingDate: res.booking.bookingDate,
        timeSlot: res.booking.timeSlot,
        totalAmount: res.booking.totalAmount,
      });
      setBookingCtx(null);
      onClearBookFarm?.();
    } catch (err) {
      setBkError(err instanceof Error ? err.message : "Booking confirmation failed.");
    } finally {
      setBkLoading(false);
    }
  };

  const handleUseLocation = () => {
    setLocError("");
    if (userLoc) {
      setUserLoc(null);
      return;
    }
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocError("Geolocation is not supported in your browser. Type a city name instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLoc({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        if (err.code === 1) {
          setLocError(
            "Location permission denied. You can still type a destination (e.g. 'within 20 km of Varanasi')."
          );
        } else {
          setLocError(
            "Unable to detect your location right now. Please enter a destination manually."
          );
        }
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const refreshHistory = useCallback(async () => {
    if (!user) return;
    try {
      const res = await aiPlannerApi.listConversations();
      setConversations(res.conversations);
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    aiPlannerApi
      .listConversations()
      .then((res) => {
        if (active) setConversations(res.conversations);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  const activeSuggestions =
    messages
      .slice()
      .reverse()
      .find((m) => m.role === "assistant" && m.suggestedQuestions?.length)
      ?.suggestedQuestions || INITIAL_SUGGESTIONS;

  const sendMessage = async (text: string, isRetry = false) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const nowIso = new Date().toISOString();
    if (!isRetry) {
      setMessages((prev) => [
        ...prev,
        { role: "user", text: trimmed, createdAt: nowIso },
      ]);
      setInput("");
    } else {
      // Remove previous failed assistant error placeholder
      setMessages((prev) => prev.filter((m) => !m.failed));
    }

    setSending(true);
    try {
      const res = await aiPlannerApi.chat(
        trimmed,
        conversationId,
        userLoc
          ? { lat: userLoc.lat, lng: userLoc.lng, radius: radiusKm }
          : undefined,
        selectedLang
      );
      if (res.detectedLanguage) {
        setDetectedLang(res.detectedLanguage);
      }
      if (res.conversationId && res.conversationId !== conversationId) {
        setConversationId(res.conversationId);
      }
      if (res.bookingContext) {
        setBookingCtx(res.bookingContext);
        setBkDate(res.bookingContext.checkInDate || "");
        setBkSlot(res.bookingContext.timeSlot || "");
        setBkAdults(res.bookingContext.adults || 2);
        setBkChildren(res.bookingContext.children || 0);
        setBkQuote(res.bookingContext.quote || null);
        setBkSuccess(null);
        setBkError("");
      }
      setMessages((prev) => {
        const nextList = [
          ...prev,
          {
            role: "assistant" as const,
            text: res.reply,
            suggestedQuestions: res.suggestedQuestions,
            source: res.source,
            createdAt: new Date().toISOString(),
          },
        ];
        if (voiceMode) {
          speakText(res.reply, nextList.length - 1);
        }
        return nextList;
      });
      if (user) {
        await refreshHistory();
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: trimmed,
          failed: true,
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleNewChat = () => {
    setConversationId(null);
    setMessages([
      {
        role: "assistant",
        text: "Started a fresh conversation. Where would you like to explore in rural India?",
        suggestedQuestions: INITIAL_SUGGESTIONS,
        createdAt: new Date().toISOString(),
      },
    ]);
    setHistoryOpen(false);
  };

  const handleLoadConversation = async (id: string) => {
    try {
      const res = await aiPlannerApi.getConversation(id);
      setConversationId(res.conversation._id);
      setMessages(
        res.conversation.messages.length > 0
          ? res.conversation.messages
          : [
              {
                role: "assistant",
                text: "Conversation loaded. Ask a question to continue!",
                suggestedQuestions: INITIAL_SUGGESTIONS,
                createdAt: new Date().toISOString(),
              },
            ]
      );
      setHistoryOpen(false);
    } catch {
      // ignore
    }
  };

  const handleClearChat = async () => {
    if (conversationId && user) {
      try {
        await aiPlannerApi.clearConversation(conversationId);
        await refreshHistory();
      } catch {
        // ignore
      }
    }
    setMessages([
      {
        role: "assistant",
        text: "Chat cleared. Ask me about any destination, farm, or budget!",
        suggestedQuestions: INITIAL_SUGGESTIONS,
        createdAt: new Date().toISOString(),
      },
    ]);
  };

  const handleDeleteConversation = async (id: string) => {
    try {
      await aiPlannerApi.deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c._id !== id));
      if (conversationId === id) {
        handleNewChat();
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="w-full max-w-[390px] mx-auto overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_14px_40px_-16px_rgba(0,0,0,0.14)] flex flex-col min-h-[520px]">
      {/* GPT-Inspired Charcoal & Emerald-Teal Header */}
      <div className="bg-[#171717] border-b border-[#2A2A2A] px-4 py-3 text-white space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="relative h-9 w-9 rounded-xl bg-[#10A37F] flex items-center justify-center text-white shadow-sm">
              <Sparkles className="h-4 w-4" />
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#34D399] ring-2 ring-[#171717]" />
            </div>
            <div>
              <h3 className="font-semibold text-[14px] tracking-tight text-[#FAFAFA] leading-tight">
                RuralRoots AI Assistant
              </h3>
              <p className="text-[11px] text-[#A3A3A3]">{ui.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {user && (
              <button
                type="button"
                onClick={() => setHistoryOpen((v) => !v)}
                title="Conversation History"
                className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                  historyOpen
                    ? "bg-[#10A37F] text-white border-[#10A37F]"
                    : "bg-[#262626] text-[#E5E5E5] hover:bg-[#333333] border-white/10"
                }`}
              >
                <History className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={handleNewChat}
              title="New Chat"
              className="p-1.5 rounded-lg bg-[#262626] text-[#E5E5E5] hover:bg-[#333333] border border-white/10 transition-all cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleClearChat}
              title="Clear Chat"
              className="p-1.5 rounded-lg bg-[#262626] text-[#E5E5E5] hover:bg-[#333333] border border-white/10 transition-all cursor-pointer"
            >
              <Eraser className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#262626] px-2 py-1">
            <Globe className="h-3 w-3 text-[#10A37F]" />
            <select
              value={selectedLang}
              onChange={(e) =>
                handleLanguageChange(e.target.value as AiChatLanguage)
              }
              aria-label="Assistant language"
              className="bg-transparent text-[11px] font-medium text-[#FAFAFA] focus:outline-none [&>option]:text-[#171717]"
            >
              <option value="auto">Auto</option>
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
              <option value="hinglish">Hinglish</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => {
              const next = !voiceMode;
              setVoiceMode(next);
              if (!next) stopPlayback();
            }}
            title={voiceMode ? "Disable Voice Mode" : "Enable Voice Mode"}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer ${
              voiceMode
                ? "bg-[#10A37F] text-white border-[#10A37F] font-semibold"
                : "bg-[#262626] text-[#E5E5E5] hover:bg-[#333333] border-white/10"
            }`}
          >
            {voiceMode ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            <span>Voice</span>
          </button>
          <button
            type="button"
            onClick={handleUseLocation}
            disabled={locating}
            title={userLoc ? "Disable location sharing" : "Use My Location"}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer ${
              userLoc
                ? "bg-[#10A37F] text-white border-[#10A37F] font-semibold"
                : "bg-[#262626] text-[#E5E5E5] hover:bg-[#333333] border-white/10"
            }`}
          >
            <LocateFixed className="h-3.5 w-3.5" />
            <span>
              {locating ? "Locating..." : userLoc ? "GPS On" : "Location"}
            </span>
          </button>
          {userLoc && (
            <select
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              aria-label="Search radius"
              className="rounded-lg border border-white/10 bg-[#262626] px-2 py-1 text-[11px] text-[#FAFAFA] focus:outline-none [&>option]:text-[#171717]"
            >
              {[5, 10, 20, 50, 100].map((r) => (
                <option key={r} value={r}>
                  {r} km
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Body Container */}
      <div className="flex-1 flex flex-col p-3.5 space-y-3 bg-[#F9FAFB]">

      {/* Active Playback Controls (only shown while speaking/paused) */}
      {ttsState !== "idle" && (
        <div className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-[11px] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Volume2 className="h-3.5 w-3.5 text-[#10A37F]" />
            <span className="font-medium text-[#171717]">
              {ttsState === "speaking"
                ? "Reading response aloud..."
                : "Playback paused"}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={togglePauseResume}
              className="p-1 rounded border border-[#E5E7EB] bg-white text-[#171717] hover:bg-[#F3F4F6] cursor-pointer"
              title={ttsState === "speaking" ? "Pause" : "Resume"}
            >
              {ttsState === "speaking" ? (
                <Pause className="h-3 w-3" />
              ) : (
                <Play className="h-3 w-3" />
              )}
            </button>
            <button
              type="button"
              onClick={stopPlayback}
              className="p-1 rounded border border-[#E5E7EB] bg-white text-red-600 hover:bg-red-50 cursor-pointer"
              title="Stop playback"
            >
              <Square className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}

      {/* Location Status / Error */}
      {(userLoc || locError) && (
        <div
          className={`rounded-xl px-3 py-1.5 text-[11px] flex items-center justify-between gap-2 ${
            locError
              ? "bg-red-50 text-red-700 border border-red-200"
              : "bg-[#D8F3DC]/60 text-[#1B4332] border border-[#52B788]/40"
          }`}
        >
          <span className="flex items-center gap-1.5">
            <MapPin className="h-3 w-3 shrink-0" />
            {locError || `Searching within ${radiusKm} km of your location`}
          </span>
          {locError && (
            <button
              type="button"
              onClick={() => setLocError("")}
              className="underline shrink-0"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* History Drawer */}
      {historyOpen && user && (
        <div className="rounded-2xl border border-[#E6DFD1] bg-[#FAF8F2] p-3 space-y-2 max-h-48 overflow-y-auto">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A47148]">
            Saved Conversations ({conversations.length})
          </p>
          {conversations.length === 0 ? (
            <p className="text-xs text-[#6B7280]">No previous chats yet.</p>
          ) : (
            conversations.map((c) => (
              <div
                key={c._id}
                className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 border border-[#EFECE3] text-xs"
              >
                <button
                  type="button"
                  onClick={() => handleLoadConversation(c._id)}
                  className="text-left flex-1 truncate font-medium text-[#1B4332] hover:underline"
                >
                  {c.title}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteConversation(c._id)}
                  className="text-red-500 hover:text-red-700"
                  aria-label="Delete conversation"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 space-y-2.5 min-h-[260px] max-h-[360px] overflow-y-auto pr-1 text-xs">
        {messages.map((m, idx) =>
          m.failed ? (
            <div
              key={idx}
              className="rounded-xl p-3 bg-red-50 border border-red-200 text-red-700 flex items-center justify-between gap-2"
            >
              <span>Failed to get AI response.</span>
              <button
                type="button"
                onClick={() => sendMessage(m.text, true)}
                className="inline-flex items-center gap-1 font-semibold underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Retry
              </button>
            </div>
          ) : (
            <div
              key={idx}
              className={`rounded-2xl px-3.5 py-2.5 max-w-[90%] space-y-1.5 transition-all ${
                m.role === "user"
                  ? "ml-auto rounded-br-sm bg-[#212121] text-white shadow-sm"
                  : "rounded-bl-sm bg-white text-[#1F2937] border border-[#E5E7EB] shadow-[0_1px_4px_rgba(0,0,0,0.04)]"
              }`}
            >
              <p className="leading-relaxed whitespace-pre-line">{m.text}</p>
              <div className="flex items-center justify-between gap-2 pt-0.5">
                {m.createdAt ? (
                  <p
                    className={`text-[10px] ${
                      m.role === "user" ? "text-[#A3A3A3]" : "text-[#9CA3AF]"
                    }`}
                  >
                    {new Date(m.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                ) : (
                  <span />
                )}
                {m.role === "assistant" && (
                  <button
                    type="button"
                    onClick={() =>
                      speakingMsgIdx === idx && ttsState === "speaking"
                        ? stopPlayback()
                        : speakText(m.text, idx)
                    }
                    title={
                      speakingMsgIdx === idx && ttsState === "speaking"
                        ? "Stop reading"
                        : "Read aloud / Replay"
                    }
                    className="inline-flex items-center gap-1 text-[10px] font-medium text-[#10A37F] hover:text-[#0D8A6A] cursor-pointer"
                  >
                    {speakingMsgIdx === idx && ttsState === "speaking" ? (
                      <>
                        <Square className="h-2.5 w-2.5 text-red-500" /> Stop
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3 w-3" /> Listen
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          )
        )}

        {/* Typing Animation */}
        {sending && (
          <div className="inline-flex items-center gap-1.5 rounded-2xl bg-white border border-[#E5E7EB] px-3.5 py-2.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10A37F] animate-bounce [animation-delay:-0.3s]" />
            <span className="h-1.5 w-1.5 rounded-full bg-[#10A37F] animate-bounce [animation-delay:-0.15s]" />
            <span className="h-1.5 w-1.5 rounded-full bg-[#10A37F] animate-bounce" />
          </div>
        )}
      </div>

      {/* Booking Success Card */}
      {bkSuccess && (
        <div className="rounded-2xl border border-[#52B788] bg-[#D8F3DC]/60 p-3.5 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#1B4332] flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#1B4332]" />
              Booking Confirmed ({bkSuccess.bookingCode})
            </span>
            <button
              type="button"
              onClick={() => setBkSuccess(null)}
              className="text-[#1B4332]/70 hover:text-[#1B4332]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="text-[#1F2937]">
            {bkSuccess.farmName} • {bkSuccess.bookingDate} ({bkSuccess.timeSlot}) •{" "}
            <strong>{formatCurrency(bkSuccess.totalAmount)}</strong>
          </p>
          <Link
            href="/buyer/bookings"
            className="inline-flex items-center font-semibold text-[#1B4332] underline"
          >
            View Booking Details →
          </Link>
        </div>
      )}

      {/* Interactive Conversational Booking Card */}
      {bookingCtx && (
        <div className="rounded-2xl border border-[#52B788]/50 bg-[#FAF8F2] p-3.5 text-xs space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#1B4332] flex items-center gap-1.5">
              <CalendarCheck className="h-4 w-4 text-[#52B788]" />
              Book {bookingCtx.farmName}
            </span>
            <button
              type="button"
              onClick={() => {
                setBookingCtx(null);
                onClearBookFarm?.();
              }}
              className="text-[#6B7280] hover:text-[#1B4332]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {bookingCtx.availableDates.length === 0 ? (
            <p className="text-[#6B7280]">
              No open slots available right now for this farm.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-medium text-[#6B7280] mb-0.5">
                    Check-in Date
                  </label>
                  <select
                    value={bkDate}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      const dObj = bookingCtx.availableDates.find(
                        (d) => d.date === nextDate
                      );
                      const nextSlot = dObj?.openSlots[0]?.slotLabel || "";
                      setBkDate(nextDate);
                      setBkSlot(nextSlot);
                      refreshBookingQuote(
                        bookingCtx.farmId,
                        nextDate,
                        nextSlot,
                        bkAdults,
                        bkChildren
                      );
                    }}
                    className="w-full h-8 rounded-lg border border-[#E6DFD1] bg-white px-2 text-[11px]"
                  >
                    {bookingCtx.availableDates.map((d) => (
                      <option key={d.date} value={d.date}>
                        {d.date} (₹{d.pricePerVisitor}/guest)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-[#6B7280] mb-0.5">
                    Time Slot
                  </label>
                  <select
                    value={bkSlot}
                    onChange={(e) => {
                      const nextSlot = e.target.value;
                      setBkSlot(nextSlot);
                      refreshBookingQuote(
                        bookingCtx.farmId,
                        bkDate,
                        nextSlot,
                        bkAdults,
                        bkChildren
                      );
                    }}
                    className="w-full h-8 rounded-lg border border-[#E6DFD1] bg-white px-2 text-[11px]"
                  >
                    {(
                      bookingCtx.availableDates.find((d) => d.date === bkDate)
                        ?.openSlots || []
                    ).map((s) => (
                      <option key={s.slotLabel} value={s.slotLabel}>
                        {s.slotLabel} ({s.remainingSpots} left)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-[#6B7280] mb-0.5">
                    Adults
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={20}
                    value={bkAdults}
                    onChange={(e) => {
                      const val = Math.max(1, Number(e.target.value) || 1);
                      setBkAdults(val);
                      refreshBookingQuote(
                        bookingCtx.farmId,
                        bkDate,
                        bkSlot,
                        val,
                        bkChildren
                      );
                    }}
                    className="h-8 text-[11px]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-[#6B7280] mb-0.5">
                    Children
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={20}
                    value={bkChildren}
                    onChange={(e) => {
                      const val = Math.max(0, Number(e.target.value) || 0);
                      setBkChildren(val);
                      refreshBookingQuote(
                        bookingCtx.farmId,
                        bkDate,
                        bkSlot,
                        bkAdults,
                        val
                      );
                    }}
                    className="h-8 text-[11px]"
                  />
                </div>
              </div>

              <Input
                value={bkRequests}
                onChange={(e) => setBkRequests(e.target.value)}
                placeholder="Special requests (optional)"
                className="h-8 text-[11px]"
              />

              {bkQuote && (
                <div className="rounded-xl bg-white border border-[#E6DFD1] p-2.5 space-y-1 text-[11px]">
                  <div className="flex justify-between text-[#4B5563]">
                    <span>
                      Visit ({bkQuote.totalGuests} × ₹
                      {bkQuote.pricing.pricePerVisitor})
                    </span>
                    <span>
                      {formatCurrency(
                        bkQuote.pricing.activityCharges +
                          bkQuote.pricing.additionalGuestCharges
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#4B5563]">
                    <span>Taxes &amp; Fees (5%)</span>
                    <span>{formatCurrency(bkQuote.pricing.taxesAndFees)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-[#1B4332] border-t border-[#F3EFE4] pt-1">
                    <span>Total Amount</span>
                    <span>{formatCurrency(bkQuote.pricing.totalAmount)}</span>
                  </div>
                </div>
              )}

              {bkError && (
                <p className="text-[11px] text-red-600">{bkError}</p>
              )}

              <Button
                type="button"
                size="sm"
                className="w-full"
                disabled={bkLoading || !bkDate || !bkSlot}
                onClick={handleConfirmBooking}
              >
                {bkLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                    Confirming...
                  </>
                ) : (
                  "Confirm Booking"
                )}
              </Button>
            </>
          )}
        </div>
      )}

      {/* Dynamic Suggested Follow-Up Chips */}
      <div className="flex flex-wrap gap-1.5 pt-0.5">
        {(messages.length === 1 && !conversationId
          ? ui.suggestions
          : activeSuggestions
        ).map((s) => (
          <button
            key={s}
            type="button"
            disabled={sending}
            onClick={() => sendMessage(s)}
            className="rounded-xl bg-white border border-[#E5E7EB] px-2.5 py-1.5 text-[11px] font-medium text-[#212121] hover:bg-[#10A37F]/10 hover:border-[#10A37F] hover:text-[#0D8A6A] transition-all text-left cursor-pointer"
          >
            {s}
          </button>
        ))}
      </div>

      {listening && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#10A37F] bg-[#10A37F]/10 px-3 py-1.5 text-[11px] text-[#171717]">
          <span className="flex items-center gap-2 font-medium">
            <span className="h-2 w-2 rounded-full bg-red-500 animate-ping" />
            Listening ({uiLangKey === "hi" || uiLangKey === "hinglish" ? "hi-IN" : "en-IN"})... Speak now
          </span>
          <button
            type="button"
            onClick={handleVoiceInput}
            className="font-semibold underline"
          >
            Stop
          </button>
        </div>
      )}

      {voiceError && (
        <div className="flex items-center justify-between gap-2 text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5">
          <span>{voiceError}</span>
          <button
            type="button"
            onClick={() => setVoiceError("")}
            aria-label="Dismiss voice error"
            className="text-amber-700/70 hover:text-amber-900 shrink-0 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Clean GPT-Style Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setVoiceError("");
          sendMessage(input);
        }}
        className="flex items-center gap-1.5 rounded-xl border border-[#D9D9E3] bg-white p-1.5 pl-3.5 shadow-sm focus-within:border-[#10A37F] focus-within:ring-2 focus-within:ring-[#10A37F]/15 transition-all"
      >
        <input
          value={input}
          onChange={(e) => {
            if (voiceError) setVoiceError("");
            setInput(e.target.value);
          }}
          placeholder={ui.placeholder}
          className="flex-1 bg-transparent text-xs text-[#171717] placeholder:text-[#9CA3AF] focus:outline-none"
        />
        <button
          type="button"
          onClick={handleVoiceInput}
          title="Voice input"
          aria-label="Voice input"
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer ${
            listening
              ? "bg-red-500 text-white animate-pulse"
              : "text-[#525252] hover:bg-[#F3F4F6] hover:text-[#171717]"
          }`}
        >
          {listening ? (
            <MicOff className="h-3.5 w-3.5" />
          ) : (
            <Mic className="h-3.5 w-3.5" />
          )}
        </button>
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="Send message"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#10A37F] text-white hover:bg-[#0E8C6D] disabled:opacity-40 transition-colors cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
      </div>
    </div>
  );
}
