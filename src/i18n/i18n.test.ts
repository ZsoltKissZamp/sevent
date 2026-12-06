import { describe, expect, it } from 'vitest';
import { detectLang, LANGS, translate, type Key } from '.';
import { hu } from './hu';

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const texts = (v: string | Record<string, string>) => (typeof v === 'string' ? [v] : Object.values(v));

describe('translations', () => {
  for (const { code, dict, locale } of LANGS) {
    it(`${code}: every text uses the same {placeholders} as Hungarian`, () => {
      for (const key of Object.keys(hu) as Key[]) {
        const want = new Set(texts(hu[key]).flatMap(placeholders));
        for (const text of texts(dict[key] as string | Record<string, string>)) {
          expect(text.trim(), `${code}.${key} is empty`).not.toBe('');
          for (const p of placeholders(text)) expect(want.has(p), `${code}.${key}: unknown {${p}}`).toBe(true);
          // Plural texts may drop {n} only if the language has no number in the phrase; others keep all.
          if (typeof dict[key] === 'string') expect(placeholders(text), `${code}.${key}`).toEqual([...want].sort());
        }
      }
    });
    it(`${code}: plural texts cover every form the language uses`, () => {
      const rules = new Intl.PluralRules(locale);
      for (const [key, v] of Object.entries(dict)) {
        if (typeof v === 'string') continue;
        for (const n of [0, 1, 2, 3, 5, 11, 21, 22, 25, 101]) {
          const form = rules.select(n);
          expect(v[form] ?? v.other, `${code}.${key} for ${n} (${form})`).toBeTruthy();
        }
      }
    });
  }

  it('picks plural forms by n', () => {
    expect(translate('en', 'n_tables', { n: 1 })).toBe('1 table');
    expect(translate('en', 'n_tables', { n: 3 })).toBe('3 tables');
    expect(translate('ru', 'n_tables', { n: 2 })).toBe('2 стола');
    expect(translate('ru', 'n_tables', { n: 5 })).toBe('5 столов');
    expect(translate('ro', 'n_tables', { n: 25 })).toBe('25 de mese');
    expect(translate('hu', 'n_tables', { n: 3 })).toBe('3 asztal');
  });

  it('detects the browser language, falling back to English', () => {
    expect(detectLang(['hu-HU', 'en'])).toBe('hu');
    expect(detectLang(['ro'])).toBe('ro');
    expect(detectLang(['pt-BR'])).toBe('pt-PT');
    expect(detectLang(['zh-TW'])).toBe('zh-CN');
    expect(detectLang(['sv-SE'])).toBe('en');
  });
});
