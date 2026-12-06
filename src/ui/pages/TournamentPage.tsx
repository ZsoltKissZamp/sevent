import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { SetScore } from '../../domain/types';
import { modeById } from '../../engine/modes';
import {
  canStartNextRound,
  clearResult,
  finishTournament,
  isComplete,
  recordResult,
  reopenTournament,
  roundComplete,
  setTables,
  startNextRound,
} from '../../engine/tournament';
import { useStore } from '../../store/store';
import { Bracket, RoundList } from '../components/Matches';
import { StandingsTable } from '../components/StandingsTable';
import { useT } from '../../i18n';
import { fail } from '../../i18n/msg';
import { fmtDate, tournamentSummary } from '../format';
import { useIsPhone } from '../useMedia';

export function TournamentPage() {
  const tr = useT();
  const { id } = useParams();
  const navigate = useNavigate();
  const t = useStore((s) => s.tournaments.find((x) => x.id === id));
  const venue = useStore((s) => s.venues.find((v) => v.id === t?.venueId));
  const session = useStore((s) => s.sessions.find((x) => x.id === t?.sessionId));
  const players = useStore((s) => s.players);
  const allTournaments = useStore((s) => s.tournaments);
  const update = useStore((s) => s.updateTournament);
  const startTournament = useStore((s) => s.startTournament);
  const deleteTournament = useStore((s) => s.deleteTournament);
  const [editingId, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showTables, setShowTables] = useState(false);
  const isPhone = useIsPhone();
  const [tab, setTab] = useState<'matches' | 'table'>('matches');

  if (!t) return <div className="empty">{tr('t_not_found')} <Link to="/">{tr('back')}</Link></div>;
  const mode = modeById(t.mode);
  const tableName = (tid: string | null) => venue?.tables.find((x) => x.id === tid)?.name ?? tr('m_table');

  const run = (fn: () => void) => {
    try {
      setError(null);
      fn();
    } catch (e) {
      setError(tr.msg(e));
    }
  };
  const save = (matchId: string, sets: SetScore[]) =>
    run(() => {
      update(t.id, (x) => recordResult(x, matchId, sets));
      setEditing(null);
    });
  const clear = (matchId: string) => run(() => update(t.id, (x) => clearResult(x, matchId)));
  const next = () => run(() => update(t.id, (x) => startNextRound(x)));
  const complete = isComplete(t);

  const finish = () => {
    if (!complete && !confirm(tr('finish_confirm'))) return;
    update(t.id, finishTournament);
  };

  /** Same setup again with the same players – the most common "one more round of fun". */
  const again = () =>
    run(() => {
      const ids = [...new Set(t.participants.flatMap((p) => p.playerIds))];
      const ps = ids.map((pid) => players.find((p) => p.id === pid)!).filter(Boolean);
      const base = t.name.replace(/ #\d+$/, '');
      const sameName = allTournaments.filter((x) => x.sessionId === t.sessionId && x.name.replace(/ #\d+$/, '') === base).length;
      const copy = startTournament({
        name: `${base} #${sameName + 1}`,
        sessionId: t.sessionId,
        venueId: t.venueId,
        mode: t.mode,
        formation: t.formation,
        players: ps,
        pairs: t.formation === 'fixed_pairs' ? (t.participants.map((p) => p.playerIds) as Array<[string, string]>) : undefined,
        tableIds: t.tableIds,
        settings: t.settings,
        options: t.options,
      });
      navigate(`/t/${copy.id}`);
    });

  // The one thing to do next; on phones it sits in a fixed bar above the navigation.
  const primary = canStartNextRound(t)
    ? { label: tr('next_round'), onClick: next }
    : t.status === 'running' && complete
      ? { label: tr('finish'), onClick: finish }
      : null;

  const pending = t.matches.filter((m) => m.status === 'pending' && m.sides.every((s) => s.participantIds.length)).length;

  return (
    <>
      <div className="page-head">
        <div className="grow">
          <div className="sub">
            {session && <Link to={`/session/${session.id}`}>{venue?.name} · {fmtDate(tr, session.date)}</Link>}
          </div>
          <h1>{t.name}</h1>
          <div className="sub">{tournamentSummary(tr, t)}</div>
        </div>
        <div className="row">
          {t.status === 'finished' ? <span className="badge green">{tr('finished')}</span> : <span className="badge">{mode.roundByRound ? tr('round_n', { n: t.round }) : tr('n_matches_left', { n: pending })}</span>}
          {!isPhone && canStartNextRound(t) && (
            <button className="btn btn-primary btn-big" onClick={next}>{tr('next_round')}</button>
          )}
          {t.status === 'running' ? (
            !(isPhone && primary?.onClick === finish) && (
              <button className={`btn ${complete ? 'btn-primary btn-big' : ''}`} onClick={finish}>{tr('finish')}</button>
            )
          ) : (
            <>
              <button className="btn btn-primary" onClick={again}>{tr('again')}</button>
              <button className="btn" onClick={() => update(t.id, reopenTournament)}>{tr('reopen')}</button>
            </>
          )}
        </div>
      </div>

      {error && <div className="note" style={{ marginBottom: 12 }}>{error}</div>}
      {t.status === 'running' && complete && <div className="hint" style={{ marginBottom: 12 }}>{tr('all_played')}</div>}
      {t.status === 'running' && !complete && mode.roundByRound && roundComplete(t) && (
        <div className="hint" style={{ marginBottom: 12 }}>{tr('round_done', { n: t.round })}</div>
      )}

      {isPhone && (
        <div className="seg seg-full tabs-phone">
          <button className={tab === 'matches' ? 'on' : ''} onClick={() => setTab('matches')}>{tr('tab_matches')}</button>
          <button className={tab === 'table' ? 'on' : ''} onClick={() => setTab('table')}>{mode.bracket ? tr('tab_places') : tr('tab_table')}</button>
        </div>
      )}

      <div className={mode.bracket ? 'stack' : 'cols'}>
        {(!isPhone || tab === 'matches') && (
        <div className="card">
          <div className="card-head">
            <h2>{tr('tab_matches')}</h2>
            {t.status === 'running' && venue && (
              <button className="btn btn-sm" onClick={() => setShowTables((v) => !v)}>{tr('tables_btn', { n: t.tableIds.length })}</button>
            )}
          </div>
          {showTables && venue && (
            <div className="people" style={{ marginBottom: 12 }}>
              {venue.tables.map((tb) => {
                const on = t.tableIds.includes(tb.id);
                return (
                  <button
                    key={tb.id}
                    className={`chip ${on ? 'on' : ''}`}
                    onClick={() =>
                      run(() => {
                        const ids = on ? t.tableIds.filter((x) => x !== tb.id) : [...t.tableIds, tb.id];
                        if (!ids.length) fail('err_need_table');
                        update(t.id, (x) => setTables(x, ids));
                      })
                    }
                  >
                    {tb.name}
                  </button>
                );
              })}
            </div>
          )}
          {mode.bracket ? (
            <Bracket t={t} tableName={tableName} editingId={editingId} setEditing={setEditing} onSave={save} onClear={clear} />
          ) : (
            <RoundList t={t} latestFirst={mode.roundByRound} tableName={tableName} editingId={editingId} setEditing={setEditing} onSave={save} onClear={clear} />
          )}
        </div>
        )}
        {(!isPhone || tab === 'table') && (
          <div className="card">
            <h2>{mode.bracket ? tr('tab_places') : tr('tab_table')}</h2>
            <StandingsTable t={t} />
          </div>
        )}
      </div>

      {isPhone && primary && (
        <div className="action-bar">
          <button className="btn btn-primary btn-big" onClick={primary.onClick}>{primary.label}</button>
        </div>
      )}

      <div className="row" style={{ marginTop: 24 }}>
        <span className="grow" />
        <button
          className="btn btn-ghost btn-danger"
          onClick={() => {
            if (confirm(tr('t_delete_confirm', { name: t.name }))) {
              deleteTournament(t.id);
              navigate(session ? `/session/${session.id}` : '/');
            }
          }}
        >
          {tr('t_delete')}
        </button>
      </div>
    </>
  );
}
