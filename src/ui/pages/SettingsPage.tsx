import { useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import type { Database } from '../../domain/types';
import { LANGS, useT, useUi } from '../../i18n';
import { snapshot, todayIso, useStore } from '../../store/store';

/** Language, plus backup and restore of all data. */
export function SettingsPage() {
  const t = useT();
  const setLang = useUi((s) => s.setLang);
  const replaceAll = useStore((s) => s.replaceAll);
  const counts = useStore(
    useShallow((s) => ({
      players: s.players.length,
      venues: s.venues.length,
      sessions: s.sessions.length,
      tournaments: s.tournaments.length,
    })),
  );
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(snapshot(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `sevent-backup-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importJson = async (file: File) => {
    try {
      const db = JSON.parse(await file.text()) as Database;
      if (db.version !== 1 || !Array.isArray(db.players) || !Array.isArray(db.tournaments)) throw new Error(t('not_backup'));
      if (!confirm(t('restore_confirm', { players: db.players.length, tournaments: db.tournaments.length }))) return;
      replaceAll(db);
      setMsg(t('restored'));
    } catch (e) {
      setMsg(t('error', { msg: (e as Error).message }));
    }
  };

  return (
    <>
      <div className="page-head">
        <h1>{t('nav_settings')}</h1>
      </div>
      <div className="stack">
        <div className="card stack">
          <h2>{t('language')}</h2>
          <div className="people">
            {LANGS.map((l) => (
              <button key={l.code} lang={l.code} className={`chip ${t.lang === l.code ? 'on' : ''}`} onClick={() => setLang(l.code)}>
                {l.label}
              </button>
            ))}
          </div>
          <p className="sub">{t('lang_hint')}</p>
        </div>
        <div className="cols">
          <div className="card stack">
            <h2>{t('backup_title')}</h2>
            <p className="sub">
              {t('backup_counts', counts)} {t('backup_warn')}
            </p>
            <div className="row">
              <button className="btn btn-primary" onClick={exportJson}>{t('backup_download')}</button>
            </div>
          </div>
          <div className="card stack">
            <h2>{t('restore_title')}</h2>
            <p className="sub">{t('restore_desc')}</p>
            <input name="importFile" ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
            <div className="row">
              <button className="btn" onClick={() => fileRef.current?.click()}>{t('restore_btn')}</button>
            </div>
            {msg && <div className="hint">{msg}</div>}
          </div>
        </div>
      </div>
    </>
  );
}
