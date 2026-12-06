import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { todayIso, useStore } from '../../store/store';
import { LANGS, useT, useUi } from '../../i18n';
import { fmtDate, modeLabel } from '../format';

export function HomePage() {
  const t = useT();
  const setLang = useUi((s) => s.setLang);
  const navigate = useNavigate();
  const venues = useStore((s) => s.venues);
  const sessions = useStore((s) => s.sessions);
  const tournaments = useStore((s) => s.tournaments);
  const openSession = useStore((s) => s.openSession);
  const addVenue = useStore((s) => s.addVenue);
  const [name, setName] = useState('');
  const [tables, setTables] = useState(1);

  const today = todayIso();
  const running = tournaments.filter((t) => t.status === 'running').sort((a, b) => b.createdAt - a.createdAt);
  const recent = [...sessions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt).slice(0, 12);
  const venueName = (id: string) => venues.find((v) => v.id === id)?.name ?? '?';

  const start = (venueId: string) => navigate(`/session/${openSession(venueId).id}`);

  if (venues.length === 0) {
    return (
      <div className="stack" style={{ maxWidth: 560 }}>
        <div className="row">
          <h1 className="grow">{t('home_welcome')}</h1>
          <select name="language" className="input input-sm" aria-label={t('language')} value={t.lang} onChange={(e) => setLang(e.target.value as typeof t.lang)}>
            {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
        </div>
        <p>{t('home_intro')}</p>
        <div className="card stack">
          <label className="field">
            <span>{t('home_venue_name')}</span>
            <input name="venueName" className="input" placeholder={t('home_venue_ph')} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </label>
          <label className="field">
            <span>{t('home_table_count')}</span>
            <input name="tableCount" className="input input-sm" type="number" min={1} max={50} value={tables} onChange={(e) => setTables(Math.max(1, Number(e.target.value)))} />
          </label>
          <button className="btn btn-primary btn-big" disabled={!name.trim()} onClick={() => start(addVenue(name, tables).id)}>
            {t('home_create')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="page-head">
        <h1>{t('nav_home')}</h1>
      </div>
      <div className="cols">
        <div className="stack">
          <div className="card">
            <h2>{t('home_today')}</h2>
            <div className="cols-2">
              {venues.map((v) => {
                const s = sessions.find((x) => x.venueId === v.id && x.date === today);
                const ts = s ? tournaments.filter((x) => x.sessionId === s.id) : [];
                return (
                  <button key={v.id} className="mode" onClick={() => start(v.id)}>
                    <h3>{v.name}</h3>
                    <p>{t('n_tables', { n: v.tables.filter((x) => x.active).length })}</p>
                    {s ? (
                      <p>
                        <span className="badge green">{t('home_open_today')}</span> {t('n_present', { n: s.presentPlayerIds.length })} · {t('n_tournaments', { n: ts.length })}
                      </p>
                    ) : (
                      <p>{t('home_start_today')}</p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="card">
            <h2>{t('home_running')}</h2>
            {running.length === 0 ? (
              <div className="empty">{t('home_no_running')}</div>
            ) : (
              <table className="list">
                <tbody>
                  {running.map((x) => (
                    <tr key={x.id}>
                      <td><Link to={`/t/${x.id}`}>{x.name}</Link></td>
                      <td className="sub">{modeLabel(t, x.mode)}</td>
                      <td className="num sub">{t('n_participants', { n: x.participants.length })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
        <div className="card">
          <h2>{t('home_recent')}</h2>
          {recent.length === 0 ? (
            <div className="empty">{t('home_no_recent')}</div>
          ) : (
            <table className="list">
              <tbody>
                {recent.map((s) => (
                  <tr key={s.id}>
                    <td><Link to={`/session/${s.id}`}>{fmtDate(t, s.date)}</Link></td>
                    <td>{venueName(s.venueId)}</td>
                    <td className="num sub">{t('n_tournaments', { n: tournaments.filter((x) => x.sessionId === s.id).length })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
