// Translations. Hungarian (hu.ts) is the source: its keys are the Key type, and every
// other language must define all of them (the compiler checks).
//
// Values may contain {param} placeholders. A value can also be a plural object
// ({ one, few, many, other }); the form is picked by the `n` param (Intl.PluralRules).
import { useMemo } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { da } from './da';
import { de } from './de';
import { en } from './en';
import { fr } from './fr';
import { hu, type Key } from './hu';
import { it } from './it';
import { nl } from './nl';
import { pt } from './pt';
import { ro } from './ro';
import { ru } from './ru';
import { zh } from './zh';
import { MsgError, type Msg, type Params } from './msg';

export type { Key } from './hu';
export type Plural = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
export type Dict = Record<Key, string | Plural>;

export type Lang = 'hu' | 'en' | 'de' | 'ro' | 'fr' | 'it' | 'nl' | 'da' | 'pt-PT' | 'ru' | 'zh-CN';

/** Hungarian and Romanian first, then the languages Kickertool offers. */
export const LANGS: Array<{ code: Lang; label: string; locale: string; dict: Dict }> = [
  { code: 'hu', label: 'Magyar', locale: 'hu-HU', dict: hu },
  { code: 'ro', label: 'Română', locale: 'ro-RO', dict: ro },
  { code: 'en', label: 'English', locale: 'en-GB', dict: en },
  { code: 'de', label: 'Deutsch', locale: 'de-DE', dict: de },
  { code: 'nl', label: 'Nederlands', locale: 'nl-NL', dict: nl },
  { code: 'da', label: 'Dansk', locale: 'da-DK', dict: da },
  { code: 'fr', label: 'Français', locale: 'fr-FR', dict: fr },
  { code: 'it', label: 'Italiano', locale: 'it-IT', dict: it },
  { code: 'pt-PT', label: 'Português', locale: 'pt-PT', dict: pt },
  { code: 'ru', label: 'Русский', locale: 'ru-RU', dict: ru },
  { code: 'zh-CN', label: '中文', locale: 'zh-CN', dict: zh },
];
const byCode = new Map(LANGS.map((l) => [l.code, l]));

/** The browser's language if we have it (first by full tag, then by base language), else English. */
export function detectLang(prefs: readonly string[] = typeof navigator === 'undefined' ? [] : navigator.languages ?? []): Lang {
  for (const p of prefs) {
    const exact = LANGS.find((l) => l.code.toLowerCase() === p.toLowerCase());
    if (exact) return exact.code;
    const base = LANGS.find((l) => l.code.split('-')[0] === p.split('-')[0].toLowerCase());
    if (base) return base.code;
  }
  return 'en';
}

// ---------------------------------------------------------------- UI preferences
interface UiState {
  lang: Lang;
  sidebarCollapsed: boolean;
  setLang(lang: Lang): void;
  toggleSidebar(): void;
}

// Preferences saved under the app's previous name are picked up once.
try {
  const old = localStorage.getItem('sevents-ui');
  if (old && !localStorage.getItem('sevent-ui')) localStorage.setItem('sevent-ui', old);
} catch {
  /* storage unavailable */
}

/** Interface preferences, kept apart from the tournament data (and out of backups). */
export const useUi = create<UiState>()(
  persist(
    (set) => ({
      lang: detectLang(),
      sidebarCollapsed: false,
      setLang: (lang) => set({ lang }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
    }),
    { name: 'sevent-ui', partialize: (s) => ({ lang: s.lang, sidebarCollapsed: s.sidebarCollapsed }) },
  ),
);

// ---------------------------------------------------------------- formatting
export function translate(lang: Lang, key: Key, params?: Params): string {
  const l = byCode.get(lang) ?? LANGS[0];
  let v: string | Plural = l.dict[key] ?? hu[key] ?? key;
  if (typeof v !== 'string') {
    const n = Number(params?.n ?? 0);
    v = v[new Intl.PluralRules(l.locale).select(n)] ?? v.other;
  }
  return params ? v.replace(/\{(\w+)\}/g, (m, p: string) => (p in params ? String(params[p]) : m)) : v;
}

/** Outside React (store, defaults): the current language. */
export const tr = (key: Key, params?: Params): string => translate(useUi.getState().lang, key, params);

export interface T {
  (key: Key, params?: Params): string;
  lang: Lang;
  locale: string;
  /** Text of an engine message, a thrown error or a plain string. */
  msg(m: Msg | unknown): string;
}

export function makeT(lang: Lang): T {
  const t = ((key: Key, params?: Params) => translate(lang, key, params)) as T;
  t.lang = lang;
  t.locale = byCode.get(lang)?.locale ?? 'hu-HU';
  t.msg = (m) => {
    if (m instanceof MsgError) return translate(lang, m.msg.key, m.msg.params);
    if (m && typeof m === 'object' && 'key' in m) return translate(lang, (m as Msg).key, (m as Msg).params);
    if (m instanceof Error) return m.message;
    return String(m);
  };
  return t;
}

/** The translation function for the current language; re-renders when it changes. */
export function useT(): T {
  const lang = useUi((s) => s.lang);
  return useMemo(() => makeT(lang), [lang]);
}
