import type { MatchSettings } from '../../domain/types';
import { useT } from '../../i18n';

interface Props {
  value: MatchSettings;
  onChange(v: MatchSettings): void;
  /** Hide fields the chosen mode does not use. */
  usesPoints?: boolean;
  allowsDraw?: boolean;
}

const nums = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

export function SettingsForm({ value, onChange, usesPoints = true, allowsDraw = true }: Props) {
  const t = useT();
  const set = <K extends keyof MatchSettings>(k: K, v: MatchSettings[K]) => onChange({ ...value, [k]: v });
  const select = (k: 'goalsToWin' | 'winningSets' | 'pointsWin' | 'pointsDraw', from: number, to: number) => (
    <select name={k} className="input input-sm" value={value[k]} onChange={(e) => set(k, Number(e.target.value))}>
      {nums(from, to).map((n) => (
        <option key={n} value={n}>{n}</option>
      ))}
    </select>
  );
  return (
    <div className="stack">
      <div className="row">
        <span className="grow">{t('set_scoring')}</span>
        <div className="seg">
          <button type="button" className={value.scoring === 'goals' ? 'on' : ''} onClick={() => set('scoring', 'goals')}>
            {t('set_goals')}
          </button>
          <button type="button" className={value.scoring === 'quick' ? 'on' : ''} onClick={() => set('scoring', 'quick')}>
            {t('set_quick')}
          </button>
        </div>
      </div>
      {value.scoring === 'goals' && (
        <div className="row">
          <span className="grow">{t('set_goals_to_win')}</span>
          {select('goalsToWin', 1, 21)}
        </div>
      )}
      <div className="row">
        <span className="grow">{t('set_win_sets')}</span>
        {select('winningSets', 1, 5)}
      </div>
      {allowsDraw && value.winningSets === 1 && (
        <label className="row">
          <span className="grow">{t('set_allow_draw')}</span>
          <input name="allowDraw" type="checkbox" checked={value.allowDraw} onChange={(e) => set('allowDraw', e.target.checked)} />
        </label>
      )}
      {usesPoints && (
        <>
          <div className="row">
            <span className="grow">{t('set_pts_win')}</span>
            {select('pointsWin', 1, 5)}
          </div>
          {allowsDraw && value.allowDraw && (
            <div className="row">
              <span className="grow">{t('set_pts_draw')}</span>
              {select('pointsDraw', 0, 3)}
            </div>
          )}
          <label className="row">
            <span className="grow">{t('set_rate_byes')}</span>
            <input name="rateByes" type="checkbox" checked={value.rateByes} onChange={(e) => set('rateByes', e.target.checked)} />
          </label>
        </>
      )}
    </div>
  );
}
