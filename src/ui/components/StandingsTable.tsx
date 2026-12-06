import type { Tournament } from '../../domain/types';
import { bracketPlaces, modeById } from '../../engine/modes';
import { computeStandings } from '../../engine/standings';
import { useT } from '../../i18n';

export function StandingsTable({ t }: { t: Tournament }) {
  const tr = useT();
  const mode = modeById(t.mode);
  if (mode.bracket) return <EliminationPlaces t={t} />;
  const rows = computeStandings(t);
  const showGoals = t.settings.scoring === 'goals';
  const groups = [...new Set(rows.map((r) => r.group ?? 0))];
  return (
    <div className="stack">
      {groups.map((g) => (
        <div key={g}>
          {groups.length > 1 && <h3 style={{ margin: '4px 0 6px' }}>{tr('group_n', { g: String.fromCharCode(65 + g) })}</h3>}
          <table className="list standings">
            <thead>
              <tr>
                <th>#</th>
                <th>{tr('col_name')}</th>
                {t.mode === 'last_one_standing' && <th className="num">{tr('col_lives')}</th>}
                <th className="num opt" title={tr('col_played_t')}>{tr('col_played')}</th>
                <th className="num" title={tr('col_won_t')}>{tr('col_won')}</th>
                {t.settings.allowDraw && <th className="num" title={tr('col_drawn_t')}>{tr('col_drawn')}</th>}
                <th className="num" title={tr('col_lost_t')}>{tr('col_lost')}</th>
                {showGoals && <th className="num" title={tr('col_gd_t')}>{tr('col_gd')}</th>}
                {t.mode === 'swiss' && <th className="num opt" title={tr('col_bh_t')}>{tr('col_bh')}</th>}
                {mode.usesPoints && <th className="num">{tr('col_points')}</th>}
              </tr>
            </thead>
            <tbody>
              {rows
                .filter((r) => (r.group ?? 0) === g)
                .map((r) => (
                  <tr key={r.participantId} className={(r.lives === 0 ? 'dim ' : '') + (r.rank === 1 ? 'top' : '')}>
                    <td>{r.rank}.</td>
                    <td>{r.name}</td>
                    {t.mode === 'last_one_standing' && <td className="num">{'❤'.repeat(r.lives ?? 0) || '–'}</td>}
                    <td className="num opt">{r.played}</td>
                    <td className="num">{r.won}</td>
                    {t.settings.allowDraw && <td className="num">{r.drawn}</td>}
                    <td className="num">{r.lost}</td>
                    {showGoals && <td className="num">{r.goalsFor - r.goalsAgainst > 0 ? '+' : ''}{r.goalsFor - r.goalsAgainst}</td>}
                    {t.mode === 'swiss' && <td className="num opt">{r.buchholz}</td>}
                    {mode.usesPoints && <td className="num"><b>{r.points}</b></td>}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}

function EliminationPlaces({ t }: { t: Tournament }) {
  const tr = useT();
  const places = bracketPlaces(t);
  const rows = t.participants
    .map((p) => ({ p, place: places.get(p.id) }))
    .sort((a, b) => (a.place ?? 999) - (b.place ?? 999) || a.p.seed - b.p.seed);
  return (
    <table className="list">
      <thead>
        <tr>
          <th>{tr('col_place')}</th>
          <th>{tr('col_name')}</th>
          <th className="num">{tr('col_seed')}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ p, place }) => (
          <tr key={p.id} className={place === 1 ? 'top' : place ? '' : 'dim'}>
            <td>{place ? `${place}.` : tr('still_in')}</td>
            <td>{p.name}</td>
            <td className="num">{p.seed}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
