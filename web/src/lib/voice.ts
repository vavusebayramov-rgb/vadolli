import { getLang } from './i18n';

/** Brauzerin nitq tanıma API-si (Chrome, Edge, Safari). Səs cihazda/brauzerdə mətnə çevrilir; serverə yalnız mətn gedir. */
interface Recognition {
  lang: string; interimResults: boolean; maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void;
}
type Ctor = new () => Recognition;
const Impl = (window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor }).SpeechRecognition
  ?? (window as unknown as { webkitSpeechRecognition?: Ctor }).webkitSpeechRecognition;

export const voiceSupported = !!Impl;
const LOCALES = { az: 'az-AZ', en: 'en-US', tr: 'tr-TR', ru: 'ru-RU' } as const;

export function listen(onText: (text: string) => void, onError: (code: string) => void, onEnd: () => void): () => void {
  if (!Impl) { onError('unsupported'); onEnd(); return () => {}; }
  const r = new Impl();
  r.lang = LOCALES[getLang()];
  r.interimResults = false;
  r.maxAlternatives = 1;
  r.onresult = (e) => { const text = e.results[0]?.[0]?.transcript ?? ''; if (text) onText(text); };
  r.onerror = (e) => onError(e.error);
  r.onend = onEnd;
  r.start();
  return () => r.stop();
}
