import { useEffect, useMemo, useState } from 'react';
import type { Match, SetScore, Side, Tournament } from '../../domain/types';
import { evaluateSets } from '../../engine/result';
import { useT } from '../../i18n';

export const sideName = (t: Tournament, side: Side): string =>
  side.participantIds.map((id) => t.participants.find((p) => p.id === id)?.name ?? '?').join(' & ');

interface Props {
  tournament: Tournament;
  match: Match;
  onSave(sets: SetScore[]): void;
  onClear?(): void;
  onCancel(): void;
}

type Partial = { a: number | null; b: number | null };

export function ResultEditor({ tournament: t, match, onSave, onClear, onCancel }: Props) {
  const tr = useT();
  const { settings } = t;
  const maxSets = settings.winningSets * 2 - 1;
  const [sets, setSets] = useState<Partial[]>(() =>
    match.sets.length ? match.sets.map((s) => ({ ...s })) : [{ a: null, b: null }],
  );
  const complete = sets.filter((s): s is SetScore => s.a !== null && s.b !== null);
  const check = useMemo(() => evaluateSets(complete, settings), [complete, settings]);

  // Show the next set row once the previous one is filled and the match is still open.
  useEffect(() => {
    const last = sets[sets.length - 1];
    if (last.a !== null && last.b !== null && !check.ok && sets.length < maxSets) {
      setSets((s) => [...s, { a: null, b: null }]);
    }
  }, [sets, check.ok, maxSets]);

  const nameA = sideName(t, match.sides[0]);
  const nameB = sideName(t, match.sides[1]);

  const pick = (i: number, side: 'a' | 'b', v: number) => {
    setSets((all) =>
      all.slice(0, i + 1).map((s, k) => {
        if (k !== i) return s;
        const other = side === 'a' ? 'b' : 'a';
        const next = { ...s, [side]: v };
        // Picking the loser's score fills in the winner's.
        if (next[other] === null && v < settings.goalsToWin) next[other] = settings.goalsToWin;
        return next;
      }),
    );
  };

  const save = () => check.ok && onSave(complete);

  if (settings.scoring === 'quick') {
    return (
      <>
      <div className="sheet-backdrop" onClick={onCancel} />
      <div className="editor">
        <div className="row quick-btns" style={{ justifyContent: 'center' }}>
          <button className="btn btn-big btn-primary" onClick={() => onSave([{ a: 1, b: 0 }])}>{tr('won', { name: nameA })}</button>
          {settings.allowDraw && <button className="btn btn-big" onClick={() => onSave([{ a: 0, b: 0 }])}>{tr('draw_btn')}</button>}
          <button className="btn btn-big btn-primary" onClick={() => onSave([{ a: 0, b: 1 }])}>{tr('won', { name: nameB })}</button>
        </div>
        <div className="row" style={{ justifyContent: 'flex-end', marginTop: 10 }}>
          {onClear && match.status === 'done' && <button className="btn btn-ghost btn-danger" onClick={onClear}>{tr('clear_result')}</button>}
          <button className="btn btn-ghost" onClick={onCancel}>{tr('cancel')}</button>
        </div>
      </div>
      </>
    );
  }

  const scores = Array.from({ length: settings.goalsToWin + 1 }, (_, i) => i);
  return (
    <>
    <div className="sheet-backdrop" onClick={onCancel} />
    <div className="editor" onKeyDown={(e) => e.key === 'Enter' && save()} tabIndex={-1}>
      <div className="who">
        <span>{nameA}</span>
        <span className="sub">{tr('vs')}</span>
        <span className="b">{nameB}</span>
      </div>
      {sets.map((s, i) => (
        <div key={i} className="score-row">
          <div className="score-side a">
            <div className="score-name">{nameA}</div>
            <div className="score-btns">
              {scores.map((v) => (
                <button key={v} className={s.a === v ? 'on' : ''} onClick={() => pick(i, 'a', v)}>{v}</button>
              ))}
            </div>
          </div>
          <div className="mid">
            {s.a ?? '–'}:{s.b ?? '–'}
            {maxSets > 1 && <div className="sub">{tr('set_n', { n: i + 1 })}</div>}
          </div>
          <div className="score-side b">
            <div className="score-name">{nameB}</div>
            <div className="score-btns b">
              {scores.map((v) => (
                <button key={v} className={s.b === v ? 'on' : ''} onClick={() => pick(i, 'b', v)}>{v}</button>
              ))}
            </div>
          </div>
        </div>
      ))}
      <div className="row editor-foot" style={{ marginTop: 10 }}>
        <span className="err grow">{complete.length > 0 && !check.ok && check.error ? tr.msg(check.error) : ''}</span>
        {onClear && match.status === 'done' && <button className="btn btn-ghost btn-danger" onClick={onClear}>{tr('clear_result')}</button>}
        <button className="btn btn-ghost" onClick={onCancel}>{tr('cancel')}</button>
        <button className="btn btn-primary" disabled={!check.ok} onClick={save}>{tr('save')}</button>
      </div>
    </div>
    </>
  );
}
