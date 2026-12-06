import type { Match, SetScore, Tournament } from '../../domain/types';
import { formatScore } from '../../engine/result';
import { canEditMatch } from '../../engine/tournament';
import { useT, type T } from '../../i18n';
import { ResultEditor, sideName } from './ResultEditor';

interface MatchProps {
  t: Tournament;
  tableName(id: string | null): string;
  editingId: string | null;
  setEditing(id: string | null): void;
  onSave(matchId: string, sets: SetScore[]): void;
  onClear(matchId: string): void;
}

export function MatchRow({ t, m, tableName, editingId, setEditing, onSave, onClear }: MatchProps & { m: Match }) {
  const tr = useT();
  if (m.bye) {
    const side = m.sides[0].participantIds.length ? m.sides[0] : m.sides[1];
    return <div className="sub" style={{ padding: '4px 12px' }}>{tr('bye_for', { name: sideName(t, side) })}</div>;
  }
  const editable = canEditMatch(t, m);
  const cls = (i: 0 | 1) => (m.status === 'done' && m.winner !== 'draw' ? (m.winner === i ? 'winner' : 'loser') : '');
  const playing = m.status === 'pending' && !!m.tableId;
  return (
    <>
      <div
        className={`match ${editable ? 'clickable' : ''} ${playing ? 'playing' : ''}`}
        onClick={() => editable && setEditing(editingId === m.id ? null : m.id)}
      >
        <span className={`table-name ${playing ? 'on' : ''}`}>
          {m.status === 'done' ? tr('m_done') : m.tableId ? tableName(m.tableId) : tr('m_waiting')}
        </span>
        <span className={`side-a ${cls(0)}`}>{sideName(t, m.sides[0])}</span>
        <span className="score">{m.status === 'done' ? formatScore(m, t.settings, { bye: tr('bye'), draw: tr('draw') }) : editable ? '– : –' : '–'}</span>
        <span className={`side-b ${cls(1)}`}>{sideName(t, m.sides[1])}</span>
      </div>
      {editingId === m.id && (
        <ResultEditor
          tournament={t}
          match={m}
          onSave={(sets) => onSave(m.id, sets)}
          onClear={() => onClear(m.id)}
          onCancel={() => setEditing(null)}
        />
      )}
    </>
  );
}

/** Matches grouped by round; the latest round of a round-by-round mode comes first and open. */
export function RoundList(props: MatchProps & { latestFirst: boolean }) {
  const { t, latestFirst } = props;
  const tr = useT();
  const rounds = [...new Set(t.matches.map((m) => m.round))].sort((a, b) => (latestFirst ? b - a : a - b));
  const order = (m: Match) => (m.bye ? 3 : m.status === 'done' ? 2 : m.tableId ? 0 : 1);
  const openRound = latestFirst ? t.round : rounds.find((r) => t.matches.some((m) => m.round === r && m.status === 'pending'));
  return (
    <div className="stack">
      {rounds.map((r) => {
        const ms = t.matches.filter((m) => m.round === r).sort((a, b) => order(a) - order(b));
        const done = ms.filter((m) => m.status === 'done' && !m.bye).length;
        const total = ms.filter((m) => !m.bye).length;
        return (
          <details key={r} open={r === openRound || ms.some((m) => m.id === props.editingId)}>
            <summary className="row" style={{ cursor: 'pointer', padding: '6px 0' }}>
              <b>{tr('round_n', { n: r })}</b>
              <span className="badge">{tr('round_progress', { done, total })}</span>
            </summary>
            <div style={{ marginTop: 6 }}>
              {ms.map((m) => (
                <MatchRow key={m.id} {...props} m={m} />
              ))}
            </div>
          </details>
        );
      })}
    </div>
  );
}

interface Column {
  title: string;
  matches: Match[];
}
interface Section {
  title: string;
  cols: Column[];
}

/** Column title by how many rounds are left after this one. */
const roundTitle = (tr: T, left: number, r: number) =>
  left === 0 ? tr('br_final') : left === 1 ? tr('br_semi') : left === 2 ? tr('br_quarter') : tr('round_n', { n: r });
const upperTitle = (tr: T, left: number, r: number) =>
  left === 0 ? tr('br_upper_final') : left === 1 ? tr('br_upper_semi') : tr('round_n', { n: r });

/** Bracket columns: one section for single elimination, upper/lower/final for double. */
function bracketSections(t: Tournament, tr: T): Section[] {
  const bySlot = (a: Match, b: Match) => a.bracket!.slot - b.bracket!.slot;
  const columns = (stage: string, title: (r: number, max: number) => string, hide: (m: Match) => boolean = () => false) => {
    const ms = t.matches.filter((m) => m.bracket?.stage === stage);
    const r = (m: Match) => m.bracket!.round ?? m.round;
    const max = Math.max(0, ...ms.map(r));
    return Array.from({ length: max }, (_, i) => i + 1)
      .map((round) => ({ title: title(round, max), matches: ms.filter((m) => r(m) === round && !hide(m)).sort(bySlot) }))
      .filter((c) => c.matches.length);
  };
  if (t.mode !== 'double_elimination') {
    const third = t.matches.find((m) => m.bracket?.stage === 'third');
    return [
      {
        title: '',
        cols: [...columns('main', (r, max) => roundTitle(tr, max - r, r)), ...(third ? [{ title: tr('br_third'), matches: [third] }] : [])],
      },
    ];
  }
  const void_ = (m: Match) => m.bye && m.sides.every((s) => !s.participantIds.length);
  const final = t.matches.find((m) => m.bracket?.stage === 'final')!;
  const reset = t.matches.find((m) => m.bracket?.stage === 'reset')!;
  return [
    { title: tr('br_upper'), cols: columns('winners', (r, max) => upperTitle(tr, max - r, r)) },
    // Lower-bracket byes are only bookkeeping; hide them.
    { title: tr('br_lower'), cols: columns('losers', (r, max) => (r === max ? tr('br_lower_final') : tr('round_n', { n: r })), (m) => m.bye) },
    {
      title: tr('br_final'),
      cols: [
        { title: tr('br_grand_final'), matches: [final] },
        ...(void_(reset) ? [] : [{ title: tr('br_reset'), matches: [reset] }]),
      ],
    },
  ];
}

export function Bracket(props: MatchProps) {
  const { t, tableName, editingId, setEditing } = props;
  const tr = useT();
  const editing = t.matches.find((m) => m.id === editingId);
  const box = (m: Match) => {
    const editable = canEditMatch(t, m);
    const line = (i: 0 | 1) => {
      const ids = m.sides[i].participantIds;
      const win = m.status === 'done' && m.winner === i;
      const score = m.status === 'done' && !m.bye && t.settings.scoring === 'goals' ? m.sets.map((s) => (i === 0 ? s.a : s.b)).join(' ') : '';
      return (
        <div className={`line ${win ? 'win' : ''}`}>
          {ids.length ? <span>{sideName(t, m.sides[i])}</span> : <span className="tbd">{m.bye ? tr('bye') : '–'}</span>}
          <span>{score}</span>
        </div>
      );
    };
    return (
      <div key={m.id} className={`bm ${editable ? '' : 'locked'}`} onClick={() => editable && setEditing(editingId === m.id ? null : m.id)}>
        {line(0)}
        {line(1)}
        {!m.bye && <div className="meta">{m.status === 'done' ? tr('m_done') : m.tableId ? tableName(m.tableId) : editable ? tr('m_waiting') : tr('m_not_ready')}</div>}
      </div>
    );
  };
  return (
    <div className="stack">
      {bracketSections(t, tr).map((sec) => (
        <div key={sec.title}>
          {sec.title && <h3 className="bracket-title">{sec.title}</h3>}
          <div className="bracket">
            {sec.cols.map((col, i) => (
              <div key={i} className="col">
                <h3>{col.title}</h3>
                {col.matches.map(box)}
              </div>
            ))}
          </div>
        </div>
      ))}
      {editing && (
        <ResultEditor
          tournament={t}
          match={editing}
          onSave={(sets) => props.onSave(editing.id, sets)}
          onClear={() => props.onClear(editing.id)}
          onCancel={() => setEditing(null)}
        />
      )}
    </div>
  );
}
