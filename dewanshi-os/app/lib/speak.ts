"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "../data/languages";

/* Saying it out loud, with whatever voices this phone or computer has */

export const CODES: Record<string, string> = {
  English: "en", Spanish: "es", French: "fr", German: "de", Italian: "it", Portuguese: "pt", Dutch: "nl", Swedish: "sv", Norwegian: "nb", Danish: "da",
  Finnish: "fi", Icelandic: "is", Russian: "ru", Ukrainian: "uk", Polish: "pl", Czech: "cs", Slovak: "sk", Slovenian: "sl", Croatian: "hr", Serbian: "sr",
  Bosnian: "bs", Macedonian: "mk", Bulgarian: "bg", Romanian: "ro", Hungarian: "hu", Greek: "el", Albanian: "sq", Lithuanian: "lt", Latvian: "lv", Estonian: "et",
  Irish: "ga", Welsh: "cy", Basque: "eu", Catalan: "ca", Galician: "gl", Turkish: "tr", Azerbaijani: "az", Uzbek: "uz", Kazakh: "kk", Georgian: "ka",
  Armenian: "hy", Arabic: "ar", Hebrew: "he", Persian: "fa", Urdu: "ur", Hindi: "hi", Bengali: "bn", Punjabi: "pa", Gujarati: "gu", Marathi: "mr",
  Tamil: "ta", Telugu: "te", Kannada: "kn", Malayalam: "ml", Odia: "or", Nepali: "ne", Sinhala: "si", Mandarin: "zh-CN", Cantonese: "zh-HK", Japanese: "ja",
  Korean: "ko", Vietnamese: "vi", Thai: "th", Lao: "lo", Khmer: "km", Burmese: "my", Indonesian: "id", Malay: "ms", Filipino: "fil", Javanese: "jv",
  Sundanese: "su", Swahili: "sw", Zulu: "zu", Afrikaans: "af", Amharic: "am", Somali: "so", Mongolian: "mn",
};

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

export function useSpeak() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const mine = useRef(false);

  useEffect(() => {
    if (!canSpeak()) return;
    const get = () => setVoices(window.speechSynthesis.getVoices());
    get();
    window.speechSynthesis.addEventListener("voiceschanged", get);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", get);
      if (mine.current) window.speechSynthesis.cancel();
    };
  }, []);

  const voiceFor = useCallback(
    (lang: string) => {
      const c = CODES[lang]?.toLowerCase();
      if (!c) return null;
      const code = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace("_", "-");
      return voices.find((v) => code(v) === c) ?? voices.find((v) => code(v).split("-")[0] === c.split("-")[0]) ?? null;
    },
    [voices]
  );

  /** false when this device has no voice for that language */
  const speak = useCallback(
    (l: Lang) => {
      const voice = voiceFor(l.lang);
      if (!voice) return false;
      const u = new SpeechSynthesisUtterance(l.text);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = 0.9;
      const end = () => {
        mine.current = false;
        setSpeaking(false);
      };
      u.onend = end;
      u.onerror = end;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
      mine.current = true;
      setSpeaking(true);
      return true;
    },
    [voiceFor]
  );

  return { speak, speaking, voiceFor };
}
