import { useState } from 'react';
import type { Venue } from '../../domain/types';
import { newId } from '../../engine/util';
import { useT } from '../../i18n';
import { useStore } from '../../store/store';
import { SettingsForm } from '../components/SettingsForm';
import { settingsSummary } from '../format';

export function VenuesPage() {
  const t = useT();
  const venues = useStore((s) => s.venues);
  const sessions = useStore((s) => s.sessions);
  const addVenue = useStore((s) => s.addVenue);
  const [name, setName] = useState('');
  const [tables, setTables] = useState(1);

  return (
    <>
      <div className="page-head">
        <h1>{t('nav_venues')}</h1>
      </div>
      <div className="card row" style={{ marginBottom: 16 }}>
        <input name="venueName" className="input grow" placeholder={t('venue_new_ph')} value={name} onChange={(e) => setName(e.target.value)} />
        <label className="row sub">
          {t('tables_label')}
          <input name="tableCount" className="input input-sm" type="number" min={1} max={50} value={tables} onChange={(e) => setTables(Math.max(1, Number(e.target.value)))} />
        </label>
        <button
          className="btn btn-primary"
          disabled={!name.trim()}
          onClick={() => {
            addVenue(name, tables);
            setName('');
          }}
        >
          {t('create')}
        </button>
      </div>
      <div className="stack">
        {venues.map((v) => (
          <VenueCard key={v.id} venue={v} used={sessions.some((s) => s.venueId === v.id)} />
        ))}
      </div>
    </>
  );
}

function VenueCard({ venue, used }: { venue: Venue; used: boolean }) {
  const t = useT();
  const updateVenue = useStore((s) => s.updateVenue);
  const deleteVenue = useStore((s) => s.deleteVenue);
  const [openRules, setOpenRules] = useState(false);
  const setTable = (id: string, patch: Partial<Venue['tables'][number]>) =>
    updateVenue(venue.id, { tables: venue.tables.map((t) => (t.id === id ? { ...t, ...patch } : t)) });

  return (
    <div className="card stack">
      <div className="row">
        <input name="venueName" className="input grow" style={{ fontSize: 18, fontWeight: 600 }} defaultValue={venue.name} onBlur={(e) => e.target.value.trim() && updateVenue(venue.id, { name: e.target.value.trim() })} />
        <button
          className="btn btn-ghost btn-danger"
          disabled={used}
          title={used ? t('venue_used') : ''}
          onClick={() => confirm(t('delete_confirm', { name: venue.name })) && deleteVenue(venue.id)}
        >
          {t('delete')}
        </button>
      </div>
      <div>
        <h3 style={{ marginBottom: 8 }}>{t('wiz_tables')}</h3>
        <div className="stack" style={{ gap: 6 }}>
          {venue.tables.map((tb) => (
            <div key={tb.id} className="row">
              <input name="tableName" className="input grow" defaultValue={tb.name} onBlur={(e) => e.target.value.trim() && setTable(tb.id, { name: e.target.value.trim() })} />
              <label className="row sub">
                <input name="tableActive" type="checkbox" checked={tb.active} onChange={(e) => setTable(tb.id, { active: e.target.checked })} /> {t('table_usable')}
              </label>
              <button
                className="btn btn-sm btn-ghost"
                disabled={venue.tables.length <= 1}
                onClick={() => updateVenue(venue.id, { tables: venue.tables.filter((x) => x.id !== tb.id) })}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        <button
          className="btn btn-sm"
          style={{ marginTop: 8 }}
          onClick={() => updateVenue(venue.id, { tables: [...venue.tables, { id: newId(), name: t('table_n', { n: venue.tables.length + 1 }), active: true }] })}
        >
          {t('add_table')}
        </button>
      </div>
      <div>
        <div className="row">
          <h3 className="grow">{t('default_rules')} <span className="sub">({settingsSummary(t, venue.defaultSettings)})</span></h3>
          <button className="btn btn-sm" onClick={() => setOpenRules((o) => !o)}>{openRules ? t('close') : t('edit')}</button>
        </div>
        {openRules && (
          <div style={{ marginTop: 10, maxWidth: 520 }}>
            <SettingsForm value={venue.defaultSettings} onChange={(s) => updateVenue(venue.id, { defaultSettings: s })} />
          </div>
        )}
      </div>
    </div>
  );
}
