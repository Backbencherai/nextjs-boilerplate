/* Saying things out loud, with whatever voices this phone or computer has. */
export const CODES: Record<string, string> = {
  English: "en", Spanish: "es", French: "fr", German: "de", Italian: "it", Portuguese: "pt", Dutch: "nl", Swedish: "sv", Norwegian: "nb", Danish: "da", Finnish: "fi", Icelandic: "is", Russian: "ru", Ukrainian: "uk", Polish: "pl", Czech: "cs", Slovak: "sk", Slovenian: "sl", Croatian: "hr", Serbian: "sr", Bosnian: "bs", Macedonian: "mk", Bulgarian: "bg", Romanian: "ro", Hungarian: "hu", Greek: "el", Albanian: "sq", Lithuanian: "lt", Latvian: "lv", Estonian: "et", Irish: "ga", Welsh: "cy", Basque: "eu", Catalan: "ca", Galician: "gl", Turkish: "tr", Azerbaijani: "az", Uzbek: "uz", Kazakh: "kk", Georgian: "ka", Armenian: "hy", Arabic: "ar", Hebrew: "he", Persian: "fa", Urdu: "ur", Hindi: "hi", Bengali: "bn", Punjabi: "pa", Gujarati: "gu", Marathi: "mr", Tamil: "ta", Telugu: "te", Kannada: "kn", Malayalam: "ml", Odia: "or", Assamese: "as", Nepali: "ne", Sinhala: "si", Sanskrit: "sa", Mandarin: "zh-cn", Cantonese: "zh-hk", Japanese: "ja", Korean: "ko", Vietnamese: "vi", Thai: "th", Lao: "lo", Khmer: "km", Burmese: "my", Indonesian: "id", Malay: "ms", Filipino: "fil", Javanese: "jv", Sundanese: "su", Swahili: "sw", Zulu: "zu", Afrikaans: "af", Amharic: "am", Somali: "so", Mongolian: "mn",
};
let all: SpeechSynthesisVoice[] = [], turn = 0;
export const canSpeak = "speechSynthesis" in window;
if (canSpeak) { const get = () => { all = speechSynthesis.getVoices(); }; get(); speechSynthesis.addEventListener?.("voiceschanged", get); }
const code = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace("_", "-");
export function voiceFor(want: string | undefined): SpeechSynthesisVoice | null {
  if (!want || !canSpeak) return null; if (!all.length) all = speechSynthesis.getVoices();
  return all.find((v) => code(v) === want) ?? all.find((v) => code(v).split("-")[0] === want.split("-")[0]) ?? null;
}
/** the voice of the guide: from India if the phone has one, otherwise British, otherwise any */
export const guide = () => voiceFor("en-in") && (all.find((v) => code(v) === "en-in") ?? all.find((v) => code(v) === "en-gb") ?? voiceFor("en"));

/** says one piece after another. word: how many letters of the whole text have been said. false when nobody can say it */
export function speak(text: string, voice: SpeechSynthesisVoice | null, o: { rate?: number; word?: (at: number) => void; end?: () => void } = {}): boolean {
  if (!voice) return false; hush(); const me = ++turn;
  // some browsers go silent in the middle of a long text, so it is said sentence by sentence
  const parts = text.match(/[^.!?।]+[.!?।]*\s*/g) ?? [text]; let at = 0;
  parts.forEach((p, i) => { const u = new SpeechSynthesisUtterance(p), from = at; at += p.length; u.voice = voice; u.lang = voice.lang; u.rate = o.rate ?? 0.94; u.onboundary = (e) => { if (me === turn) o.word?.(from + e.charIndex); }; u.onstart = () => { if (me === turn) o.word?.(from); }; if (i === parts.length - 1) u.onend = () => { if (me === turn) { turn++; o.end?.(); } }; u.onerror = (e) => { if (me === turn && e.error !== "interrupted" && e.error !== "canceled") { turn++; o.end?.(); } }; speechSynthesis.speak(u); });
  return true;
}
export function hush() { turn++; if (canSpeak) speechSynthesis.cancel(); }
