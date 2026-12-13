import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  DEFAULT_OPTIONS,
  DEFAULT_SETTINGS,
  type Formation,
  type Id,
  type MatchSettings,
  type ModeId,
  type ModeOptions,
  type Player,
} from '../../domain/types';
import { MODES, modeById } from '../../engine/modes';
import { validateInput, type NewTournamentInput } from '../../engine/tournament';
import { useStore } from '../../store/store';
import { SettingsForm } from '../components/SettingsForm';
import { useT, type Key } from '../../i18n';
import { autoName, formationLabel, modeDesc, modeLabel, settingsSummary } from '../format';

const STEPS: Key[] = ['step_players', 'step_system', 'step_tables', 'step_start'];

/** Teams/units for a player count in a formation. */
const unitsFor = (n: number, f: Formation) => (f === 'fixed_pairs' || f === 'draw_pairs' ? Math.floor(n / 2) : n);
/** Matches played at the same time in one round. */
const matchesPerRound = (n: number, f: Formation) => (f === 'rotating' ? Math.floor(n / 4) : Math.floor(unitsFor(n, f) / 2));

export function NewTournamentPage() {
  const t = useT();
  const { id } = useParams();
  const navigate = useNavigate();
  const session = useStore((s) => s.sessions.find((x) => x.id === id));
  const venue = useStore((s) => s.venues.find((v) => v.id === session?.venueId));
  const players = useStore((s) => s.players);
  const presets = useStore((s) => s.presets);
  const last = useStore((s) => s.last);
  const tournaments = useStore((s) => s.tournaments);
  const addPlayer = useStore((s) => s.addPlayer);
  const togglePresent = useStore((s) => s.togglePresent);
  const savePreset = useStore((s) => s.savePreset);
  const startTournament = useStore((s) => s.startTournament);

  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<Id[]>(() => session?.presentPlayerIds ?? []);
  const [newName, setNewName] = useState('');
  const [mode, setMode] = useState<ModeId>(last?.mode ?? 'swiss');
  const [formation, setFormation] = useState<Formation>(last?.formation ?? 'single');
  const [options, setOptions] = useState<ModeOptions>(last?.options ?? DEFAULT_OPTIONS);
  const [pairs, setPairs] = useState<Array<[Id, Id]>>([]);
  const [pickFirst, setPickFirst] = useState<Id | null>(null);
  const [tableIds, setTableIds] = useState<Id[]>(() => {
    const active = venue?.tables.filter((x) => x.active).map((x) => x.id) ?? [];
    const remembered = venue && last?.tablesByVenue[venue.id]?.filter((tid) => active.includes(tid));
    return remembered?.length ? remembered : active;
  });
  const [settingsSource, setSettingsSource] = useState<string>(last ? 'last' : 'venue');
  const [settings, setSettings] = useState<MatchSettings>(() => last?.settings ?? venue?.defaultSettings ?? DEFAULT_SETTINGS);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const byId = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);
  if (!session || !venue) return <div className="empty">{t('session_not_found')} <Link to="/">{t('back')}</Link></div>;

  const def = modeById(mode);
  const fm: Formation = def.formations.includes(formation) ? formation : def.formations[0];
  const chosen = selected.map((pid) => byId.get(pid)).filter((p): p is Player => !!p);
  const n = chosen.length;
  const present = session.presentPlayerIds.map((pid) => byId.get(pid)).filter((p): p is Player => !!p);
  const index = tournaments.filter((x) => x.sessionId === session.id).length + 1;
  const finalName = name.trim() || autoName(t, venue.name, mode, index);

  const input: NewTournamentInput = {
    name: finalName,
    sessionId: session.id,
    venueId: venue.id,
    mode,
    formation: fm,
    players: chosen,
    pairs: fm === 'fixed_pairs' ? pairs.filter(([a, b]) => selected.includes(a) && selected.includes(b)) : undefined,
    tableIds,
    settings,
    options,
  };
  const problem = validateInput(input);
  // Players/system problems, ignoring the table choice that comes in a later step.
  const lineupProblem = validateInput({ ...input, tableIds: ['_'] });

  const toggle = (pid: Id) => setSelected((s) => (s.includes(pid) ? s.filter((x) => x !== pid) : [...s, pid]));
  const move = (i: number, d: -1 | 1) =>
    setSelected((s) => {
      const a = s.slice();
      const j = i + d;
      if (j < 0 || j >= a.length) return s;
      [a[i], a[j]] = [a[j], a[i]];
      return a;
    });
  const addNew = () => {
    if (!newName.trim()) return;
    const p = addPlayer(newName);
    if (!session.presentPlayerIds.includes(p.id)) togglePresent(session.id, p.id);
    if (!selected.includes(p.id)) setSelected((s) => [...s, p.id]);
    setNewName('');
  };

  const paired = new Set(pairs.flat());
  const clickPair = (pid: Id) => {
    if (!pickFirst) return setPickFirst(pid);
    if (pickFirst !== pid) setPairs((ps) => [...ps, [pickFirst, pid]]);
    setPickFirst(null);
  };
  const drawRest = () => {
    const rest = chosen.filter((p) => !paired.has(p.id)).map((p) => p.id).sort(() => Math.random() - 0.5);
    const extra: Array<[Id, Id]> = [];
    for (let i = 0; i + 1 < rest.length; i += 2) extra.push([rest[i], rest[i + 1]]);
    setPairs((ps) => [...ps, ...extra]);
  };

  const applySource = (src: string) => {
    setSettingsSource(src);
    if (src === 'venue') setSettings(venue.defaultSettings);
    else if (src === 'last' && last) setSettings(last.settings);
    else {
      const p = presets.find((x) => x.id === src);
      if (p) setSettings(p.settings);
    }
  };

  const perRound = matchesPerRound(n, fm);
  const waiting = Math.max(0, perRound - tableIds.length);

  const stepOk = [n >= 2, !lineupProblem, tableIds.length > 0, !problem];

  const go = () => {
    try {
      const created = startTournament(input);
      navigate(`/t/${created.id}`);
    } catch (e) {
      setError(t.msg(e));
    }
  };

  return (
    <>
      <div className="page-head">
        <div className="grow">
          <div className="sub"><Link to={`/session/${session.id}`}>{venue.name}</Link></div>
          <h1>{t('new_tournament')}</h1>
        </div>
      </div>
      <div className="steps">
        {STEPS.map((label, i) => (
          <button key={label} className={i === step ? 'on' : i < step ? 'done' : ''} onClick={() => setStep(i)}>
            <span className="n">{i < step ? '✓' : i + 1}</span>
            <span className="label">{t(label)}</span>
          </button>
        ))}
      </div>

      {step === 0 && (
        <div className="cols">
          <div className="card">
            <div className="card-head">
              <h2>{t('wiz_who_plays')} <span className="badge green">{n}</span></h2>
              <button className="btn btn-sm btn-ghost" onClick={() => setSelected(present.map((p) => p.id))}>{t('wiz_all_present')}</button>
            </div>
            {present.length === 0 && <div className="note">{t('wiz_nobody_present')}</div>}
            <div className="people" style={{ margin: '8px 0 14px' }}>
              {present.map((p) => (
                <button key={p.id} className={`chip ${selected.includes(p.id) ? 'on' : ''}`} onClick={() => toggle(p.id)}>
                  {selected.includes(p.id) ? '✓ ' : ''}
                  {p.name}
                  {p.level && <span className="tag">{p.level}</span>}
                </button>
              ))}
            </div>
            <div className="row">
              <input name="newPlayer"
                className="input grow"
                placeholder={t('new_player_ph')}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addNew()}
              />
              <button className="btn" onClick={addNew} disabled={!newName.trim()}>{t('add')}</button>
            </div>
          </div>
          <div className="card">
            <h2>{t('wiz_order')}</h2>
            <div className="seg" style={{ marginBottom: 12 }}>
              <button className={options.seeding === 'random' ? 'on' : ''} onClick={() => setOptions({ ...options, seeding: 'random' })}>{t('order_random')}</button>
              <button className={options.seeding === 'order' ? 'on' : ''} onClick={() => setOptions({ ...options, seeding: 'order' })}>{t('order_strength')}</button>
            </div>
            {options.seeding === 'order' ? (
              <table className="list">
                <tbody>
                  {chosen.map((p, i) => (
                    <tr key={p.id}>
                      <td>{i + 1}.</td>
                      <td className="grow">{p.name}</td>
                      <td className="num">
                        <button className="btn btn-sm btn-ghost" onClick={() => move(i, -1)} disabled={i === 0}>▲</button>
                        <button className="btn btn-sm btn-ghost" onClick={() => move(i, 1)} disabled={i === n - 1}>▼</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="sub">{t('wiz_order_hint')}</p>
            )}
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="stack">
          <div className="mode-grid">
            {MODES.map((m) => {
              const f = m.formations.includes(formation) ? formation : m.formations[0];
              const units = unitsFor(n, f);
              const sizeProblem = units >= m.minParticipants ? m.sizeProblem?.(units) : null;
              const ok = units >= m.minParticipants && !sizeProblem;
              return (
                <button key={m.id} className={`mode ${mode === m.id ? 'on' : ''}`} disabled={!ok} onClick={() => setMode(m.id)}>
                  <h3>{modeLabel(t, m.id)}</h3>
                  <p>{modeDesc(t, m.id)}</p>
                  <p>
                    {ok ? (
                      <span className="badge green">{t(f === 'single' || f === 'rotating' ? 'n_players' : 'n_pairs', { n: units })}</span>
                    ) : (
                      <span className="badge warn" title={sizeProblem ? t.msg(sizeProblem) : undefined}>
                        {sizeProblem ? t('size_bad', { n: units }) : t('min_needed', { n: m.minParticipants })}
                      </span>
                    )}{' '}
                    {m.roundByRound ? <span className="badge">{t('badge_per_round')}</span> : <span className="badge">{t('badge_full')}</span>}
                  </p>
                </button>
              );
            })}
          </div>
          <div className="cols">
            <div className="card stack">
              <h2>{t('wiz_teams')}</h2>
              <div className="people">
                {def.formations.map((f) => (
                  <button key={f} className={`chip ${fm === f ? 'on' : ''}`} onClick={() => setFormation(f)}>{formationLabel(t, f)}</button>
                ))}
              </div>
              {fm === 'draw_pairs' && <p className="sub">{t('draw_pairs_hint')}</p>}
              {fm === 'rotating' && <p className="sub">{t('rotating_hint')}</p>}
              {fm === 'fixed_pairs' && (
                <div className="stack">
                  <p className="sub">{t('pairs_click_hint')}</p>
                  <div className="people">
                    {chosen.filter((p) => !paired.has(p.id)).map((p) => (
                      <button key={p.id} className={`chip ${pickFirst === p.id ? 'on' : ''}`} onClick={() => clickPair(p.id)}>{p.name}</button>
                    ))}
                  </div>
                  <div className="row">
                    <button className="btn btn-sm" onClick={drawRest} disabled={chosen.length - paired.size < 2}>{t('pairs_draw_rest')}</button>
                    <button className="btn btn-sm btn-ghost" onClick={() => setPairs([])} disabled={!pairs.length}>{t('pairs_clear')}</button>
                  </div>
                  {pairs.map(([a, b], i) => (
                    <div key={i} className="row">
                      <span className="grow">{byId.get(a)?.name} / {byId.get(b)?.name}</span>
                      <button className="btn btn-sm btn-ghost" onClick={() => setPairs((ps) => ps.filter((_, k) => k !== i))}>✕</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="card stack">
              <h2>{t('mode_settings', { mode: modeLabel(t, mode) })}</h2>
              {mode === 'round_robin' && (
                <>
                  <div className="row">
                    <span className="grow">{t('groups_count')}</span>
                    <select name="groups" className="input input-sm" value={options.groups} onChange={(e) => setOptions({ ...options, groups: Number(e.target.value) })}>
                      {[1, 2, 3, 4].map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                  <label className="row">
                    <span className="grow">{t('double_round')}</span>
                    <input name="doubleRound" type="checkbox" checked={options.doubleRound} onChange={(e) => setOptions({ ...options, doubleRound: e.target.checked })} />
                  </label>
                </>
              )}
              {mode === 'elimination' && unitsFor(n, fm) >= 4 && (
                <label className="row">
                  <span className="grow">{t('third_place')}</span>
                  <input name="thirdPlace" type="checkbox" checked={options.thirdPlace} onChange={(e) => setOptions({ ...options, thirdPlace: e.target.checked })} />
                </label>
              )}
              {mode === 'last_one_standing' && (
                <div className="row">
                  <span className="grow">{t('lives_count')}</span>
                  <select name="lives" className="input input-sm" value={options.lives} onChange={(e) => setOptions({ ...options, lives: Number(e.target.value) })}>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
              )}
              {(['swiss', 'rounds', 'monster_dyp'].includes(mode) || (mode === 'elimination' && unitsFor(n, fm) < 4)) && <p className="sub">{t('no_options')}</p>}
              {mode === 'double_elimination' && (
                <p className="sub">{t('de_hint')}</p>
              )}
              {mode === 'whist' && (
                <p className="sub">
                  {t('whist_hint', { n: n % 4 === 1 ? n : n - 1 })} {n % 4 === 1 ? t('whist_rest') : ''}
                </p>
              )}
              {lineupProblem && <div className="note">{t.msg(lineupProblem)}</div>}
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="cols">
          <div className="card stack">
            <h2>{t('wiz_tables')}</h2>
            <div className="people">
              {venue.tables.map((tb) => (
                <button
                  key={tb.id}
                  disabled={!tb.active}
                  className={`chip ${tableIds.includes(tb.id) ? 'on' : ''}`}
                  onClick={() => setTableIds((ids) => (ids.includes(tb.id) ? ids.filter((x) => x !== tb.id) : [...ids, tb.id]))}
                >
                  {tb.name}
                  {!tb.active && <span className="tag">{t('inactive')}</span>}
                </button>
              ))}
            </div>
            <p className="sub">
              {t('tables_hint', { matches: perRound, tables: tableIds.length })}
              {waiting > 0 ? ` ${t('tables_wait', { n: waiting })}` : ''}
              {tableIds.length > perRound && perRound > 0 ? ` ${t('tables_idle', { n: tableIds.length - perRound })}` : ''}
            </p>
          </div>
          <div className="card stack">
            <div className="card-head">
              <h2>{t('wiz_rules')}</h2>
              <select name="settingsSource" className="input input-sm" value={settingsSource} onChange={(e) => applySource(e.target.value)}>
                <option value="venue">{t('rules_venue', { venue: venue.name })}</option>
                {last && <option value="last">{t('rules_last')}</option>}
                {presets.map((p) => <option key={p.id} value={p.id}>{t('rules_preset', { name: p.name })}</option>)}
                {settingsSource === 'custom' && <option value="custom">{t('rules_custom')}</option>}
              </select>
            </div>
            <SettingsForm
              value={settings}
              onChange={(v) => {
                setSettings(v);
                setSettingsSource('custom');
              }}
              usesPoints={def.usesPoints}
              allowsDraw={def.allowsDraw}
            />
            <div className="row">
              <span className="grow" />
              <button
                className="btn btn-sm"
                onClick={() => {
                  const pname = prompt(t('preset_name_prompt'), settingsSummary(t, settings));
                  if (pname) setSettingsSource(savePreset(pname, settings).id);
                }}
              >
                {t('save_as_preset')}
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="card stack" style={{ maxWidth: 720 }}>
          <label className="field">
            <span>{t('wiz_name')}</span>
            <input name="tournamentName" className="input" placeholder={finalName} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <table className="list">
            <tbody>
              <tr><td className="sub">{t('sum_system')}</td><td>{modeLabel(t, mode)}</td></tr>
              <tr><td className="sub">{t('sum_teams')}</td><td>{formationLabel(t, fm)}</td></tr>
              <tr><td className="sub">{t('sum_players')}</td><td>{n}: {chosen.map((p) => p.name).join(', ')}</td></tr>
              <tr><td className="sub">{t('sum_tables')}</td><td>{venue.tables.filter((x) => tableIds.includes(x.id)).map((x) => x.name).join(', ')}</td></tr>
              <tr><td className="sub">{t('sum_rules')}</td><td>{settingsSummary(t, settings)}</td></tr>
              <tr><td className="sub">{t('sum_order')}</td><td>{options.seeding === 'random' ? t('order_random') : t('order_strength')}</td></tr>
            </tbody>
          </table>
          {problem && <div className="note">{t.msg(problem)}</div>}
          {error && <div className="err">{error}</div>}
        </div>
      )}

      <div className="wizard-foot">
        <button className="btn" onClick={() => (step === 0 ? navigate(`/session/${session.id}`) : setStep(step - 1))}>
          ◀ {step === 0 ? t('cancel') : t('back')}
        </button>
        <div className="row foot-actions">
          {step < 3 && !problem && (
            <button className="btn" onClick={go}>{t('start_now')}</button>
          )}
          {step < 3 ? (
            <button className="btn btn-primary btn-big" disabled={!stepOk[step]} onClick={() => setStep(step + 1)}>{t('next')}</button>
          ) : (
            <button className="btn btn-primary btn-big" disabled={!!problem} onClick={go}>{t('start_tournament')}</button>
          )}
        </div>
      </div>
    </>
  );
}
