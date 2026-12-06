import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { validateInput } from '../../engine/tournament';
import { useStore } from '../../store/store';
import { useT } from '../../i18n';
import { autoName, collate, fmtDate, formationLabel, lower, modeLabel, settingsSummary } from '../format';

export function SessionPage() {
  const t = useT();
  const { id } = useParams();
  const navigate = useNavigate();
  const session = useStore((s) => s.sessions.find((x) => x.id === id));
  const venue = useStore((s) => s.venues.find((v) => v.id === session?.venueId));
  const players = useStore((s) => s.players);
  const tournaments = useStore((s) => s.tournaments);
  const last = useStore((s) => s.last);
  const addPlayer = useStore((s) => s.addPlayer);
  const togglePresent = useStore((s) => s.togglePresent);
  const setPresent = useStore((s) => s.setPresent);
  const startTournament = useStore((s) => s.startTournament);
  const deleteSession = useStore((s) => s.deleteSession);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  const roster = useMemo(
    () => players.filter((p) => !p.archived).sort((a, b) => collate(t)(a.name, b.name)),
    [players, t],
  );
  if (!session || !venue) return <div className="empty">{t('session_not_found')} <Link to="/">{t('back')}</Link></div>;

  const present = new Set(session.presentPlayerIds);
  const presentPlayers = roster.filter((p) => present.has(p.id));
  const ts = tournaments.filter((x) => x.sessionId === session.id).sort((a, b) => b.createdAt - a.createdAt);
  const q = lower(t, query.trim());
  const shown = q ? roster.filter((p) => lower(t, p.name).includes(q)) : roster;
  const exact = roster.find((p) => lower(t, p.name) === q);

  const addOrMark = () => {
    if (!q) return;
    const p = exact ?? addPlayer(query);
    if (!present.has(p.id)) togglePresent(session.id, p.id);
    setQuery('');
  };

  // Quick start: last mode/settings with everyone present.
  const quick = last
    ? {
        name: autoName(t, venue.name, last.mode, ts.length + 1),
        sessionId: session.id,
        venueId: venue.id,
        mode: last.mode,
        formation: last.formation === 'fixed_pairs' ? ('draw_pairs' as const) : last.formation,
        players: presentPlayers,
        tableIds: (last.tablesByVenue[venue.id] ?? []).filter((tid) => venue.tables.some((x) => x.id === tid && x.active)),
        settings: last.settings,
        options: last.options,
      }
    : null;
  if (quick && quick.tableIds.length === 0) quick.tableIds = venue.tables.filter((x) => x.active).map((x) => x.id);
  const quickError = quick ? validateInput(quick) : null;

  return (
    <>
      <div className="page-head">
        <div className="grow">
          <div className="sub">{t('n_tables', { n: venue.tables.filter((x) => x.active).length })}</div>
          <h1>{venue.name} · {fmtDate(t, session.date)}</h1>
        </div>
        <Link className="btn btn-primary btn-big" to={`/session/${session.id}/new`}>{t('new_tournament')}</Link>
      </div>

      {quick && (
        <div className="card row" style={{ marginBottom: 20 }}>
          <div className="grow">
            <b>{t('quick_title')}</b>
            <div className="sub">
              {modeLabel(t, quick.mode)} · {formationLabel(t, quick.formation)} · {settingsSummary(t, quick.settings)} ·{' '}
              {t('n_present', { n: presentPlayers.length })} · {t('n_tables', { n: quick.tableIds.length })}
            </div>
            {quickError && <div className="err">{t.msg(quickError)}</div>}
            {error && <div className="err">{error}</div>}
          </div>
          <button
            className="btn btn-primary"
            disabled={!!quickError}
            onClick={() => {
              try {
                navigate(`/t/${startTournament(quick).id}`);
              } catch (e) {
                setError(t.msg(e));
              }
            }}
          >
            {t('quick_start')}
          </button>
        </div>
      )}

      <div className="cols">
        <div className="card">
          <div className="card-head">
            <h2>{t('who_is_here')} <span className="badge green">{presentPlayers.length}</span></h2>
            <button className="btn btn-sm btn-ghost" onClick={() => setPresent(session.id, [])}>{t('all_out')}</button>
            <button className="btn btn-sm btn-ghost" onClick={() => setPresent(session.id, roster.map((p) => p.id))}>{t('all_in')}</button>
          </div>
          <div className="row" style={{ marginBottom: 12 }}>
            <input name="playerSearch"
              className="input grow"
              placeholder={t('search_or_new')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addOrMark()}
            />
            {q && !exact && <button className="btn" onClick={addOrMark}>{t('new_player_btn', { name: query.trim() })}</button>}
          </div>
          {roster.length === 0 ? (
            <div className="empty">{t('no_players_yet')}</div>
          ) : (
            <div className="people">
              {shown.map((p) => (
                <button key={p.id} className={`chip ${present.has(p.id) ? 'on' : ''}`} onClick={() => togglePresent(session.id, p.id)}>
                  {present.has(p.id) ? '✓ ' : ''}
                  {p.name}
                  {p.level && <span className="tag">{p.level}</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h2>{t('session_tournaments')}</h2>
          {ts.length === 0 ? (
            <div className="empty">{t('session_no_tournaments')}</div>
          ) : (
            <table className="list">
              <tbody>
                {ts.map((x) => (
                  <tr key={x.id}>
                    <td><Link to={`/t/${x.id}`}>{x.name}</Link></td>
                    <td className="sub">{modeLabel(t, x.mode)}</td>
                    <td className="num">
                      {x.status === 'finished' ? <span className="badge green">{t('status_done')}</span> : <span className="badge warn">{t('status_running')}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="row" style={{ marginTop: 24 }}>
        <span className="grow" />
        <button
          className="btn btn-ghost btn-danger"
          onClick={() => {
            if (confirm(t('session_delete_confirm'))) {
              deleteSession(session.id);
              navigate('/');
            }
          }}
        >
          {t('session_delete')}
        </button>
      </div>
    </>
  );
}
