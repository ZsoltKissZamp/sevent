import { useMemo, useState } from 'react';
import type { Level, Position } from '../../domain/types';
import { useT, type Key } from '../../i18n';
import { playerStats, useStore } from '../../store/store';
import { collate, lower } from '../format';

const POSITIONS: Record<Position, Key> = { any: 'pos_any', attack: 'pos_attack', defense: 'pos_defense' };

export function PlayersPage() {
  const t = useT();
  const players = useStore((s) => s.players);
  const tournaments = useStore((s) => s.tournaments);
  const addPlayer = useStore((s) => s.addPlayer);
  const addPlayers = useStore((s) => s.addPlayers);
  const updatePlayer = useStore((s) => s.updatePlayer);
  const [name, setName] = useState('');
  const [bulk, setBulk] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const stats = useMemo(() => playerStats(tournaments), [tournaments]);
  const q = lower(t, query.trim());
  const list = players
    .filter((p) => showArchived || !p.archived)
    .filter((p) => !q || lower(t, p.name).includes(q))
    .sort((a, b) => collate(t)(a.name, b.name));

  const add = () => {
    if (!name.trim()) return;
    addPlayer(name);
    setName('');
  };

  return (
    <>
      <div className="page-head">
        <h1>{t('nav_players')} <span className="badge">{players.filter((p) => !p.archived).length}</span></h1>
      </div>
      <div className="card stack" style={{ marginBottom: 16 }}>
        <div className="row">
          <input name="newPlayer" className="input grow" placeholder={t('new_player_ph')} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
          <button className="btn btn-primary" onClick={add} disabled={!name.trim()}>{t('add')}</button>
          <button className="btn" onClick={() => setBulk(bulk === null ? '' : null)}>{t('bulk')}</button>
        </div>
        {bulk !== null && (
          <div className="stack">
            <textarea name="bulkPlayers" className="input" rows={5} placeholder={t('bulk_ph')} value={bulk} onChange={(e) => setBulk(e.target.value)} />
            <div className="row">
              <span className="sub grow">{t('bulk_note')}</span>
              <button
                className="btn btn-primary"
                onClick={() => {
                  addPlayers(bulk.split(/[\n,;]+/));
                  setBulk(null);
                }}
              >
                {t('bulk_add')}
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="card">
        <div className="row" style={{ marginBottom: 10 }}>
          <input name="playerSearch" className="input grow" placeholder={t('search')} value={query} onChange={(e) => setQuery(e.target.value)} />
          <label className="row sub">
            <input name="showArchived" type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> {t('show_archived')}
          </label>
        </div>
        {list.length === 0 ? (
          <div className="empty">{t('no_match')}</div>
        ) : (
          <table className="list players">
            <thead>
              <tr>
                <th>{t('col_name')}</th>
                <th title={t('col_level_t')}>{t('col_level')}</th>
                <th className="opt">{t('col_position')}</th>
                <th className="num opt">{t('col_tournaments')}</th>
                <th className="num opt">{t('col_matches')}</th>
                <th className="num opt">{t('col_winrate')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((p) => {
                const st = stats.get(p.id);
                return (
                  <tr key={p.id} className={p.archived ? 'dim' : ''}>
                    <td>
                      <input name="playerName"
                        className="input"
                        defaultValue={p.name}
                        onBlur={(e) => e.target.value.trim() && e.target.value !== p.name && updatePlayer(p.id, { name: e.target.value.trim() })}
                      />
                    </td>
                    <td>
                      <div className="seg">
                        {([null, 'A', 'B'] as Level[]).map((l) => (
                          <button key={String(l)} className={p.level === l ? 'on' : ''} onClick={() => updatePlayer(p.id, { level: l })}>{l ?? '–'}</button>
                        ))}
                      </div>
                    </td>
                    <td className="opt">
                      <select name="playerPosition" className="input input-sm" value={p.position} onChange={(e) => updatePlayer(p.id, { position: e.target.value as Position })}>
                        {Object.entries(POSITIONS).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}
                      </select>
                    </td>
                    <td className="num opt">{st?.tournaments ?? 0}</td>
                    <td className="num opt">{st?.played ?? 0}</td>
                    <td className="num opt">{st && st.played ? `${Math.round((100 * st.won) / st.played)}%` : '–'}</td>
                    <td className="num">
                      <button className="btn btn-sm btn-ghost" onClick={() => updatePlayer(p.id, { archived: !p.archived })}>
                        {p.archived ? t('unarchive') : t('archive')}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
