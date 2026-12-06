import type { Formation, MatchSettings, ModeId, Tournament } from '../domain/types';
import type { T } from '../i18n';

export const fmtDate = (t: T, iso: string): string =>
  new Date(`${iso}T12:00:00`).toLocaleDateString(t.locale, { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' });

export const modeLabel = (t: T, id: ModeId): string => t(`mode_${id}` as const);
export const modeDesc = (t: T, id: ModeId): string => t(`mode_${id}_desc` as const);
export const formationLabel = (t: T, f: Formation): string => t(`formation_${f}` as const);

export function settingsSummary(t: T, s: MatchSettings): string {
  const parts = [
    s.scoring === 'quick' ? t('sum_quick') : t('sum_goals', { n: s.goalsToWin }),
    s.winningSets > 1 ? t('sum_sets', { n: s.winningSets }) : null,
    s.allowDraw ? t('sum_draw') : null,
  ];
  return parts.filter(Boolean).join(', ');
}

export const tournamentSummary = (t: T, x: Tournament): string =>
  `${modeLabel(t, x.mode)} · ${formationLabel(t, x.formation)} · ${settingsSummary(t, x.settings)}`;

export function autoName(t: T, venueName: string, mode: ModeId, index: number): string {
  return `${t('auto_name', { venue: venueName, mode: modeLabel(t, mode) })}${index > 1 ? ` #${index}` : ''}`;
}

/** Locale-aware comparison and lower-casing for names. */
export const collate = (t: T) => (a: string, b: string) => a.localeCompare(b, t.locale);
export const lower = (t: T, s: string) => s.toLocaleLowerCase(t.locale);
