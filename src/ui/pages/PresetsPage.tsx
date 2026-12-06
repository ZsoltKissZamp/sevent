import { DEFAULT_SETTINGS } from '../../domain/types';
import { useT } from '../../i18n';
import { useStore } from '../../store/store';
import { SettingsForm } from '../components/SettingsForm';

export function PresetsPage() {
  const t = useT();
  const presets = useStore((s) => s.presets);
  const savePreset = useStore((s) => s.savePreset);
  const updatePreset = useStore((s) => s.updatePreset);
  const deletePreset = useStore((s) => s.deletePreset);

  return (
    <>
      <div className="page-head">
        <h1>{t('nav_presets')}</h1>
        <button className="btn btn-primary" onClick={() => savePreset(t('preset_default', { n: presets.length + 1 }), DEFAULT_SETTINGS)}>
          {t('new_preset')}
        </button>
      </div>
      <p className="sub" style={{ marginTop: -8, marginBottom: 16 }}>{t('presets_intro')}</p>
      {presets.length === 0 ? (
        <div className="card empty">{t('presets_empty')}</div>
      ) : (
        <div className="cols-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(360px, 100%), 1fr))' }}>
          {presets.map((p) => (
            <div key={p.id} className="card stack">
              <div className="row">
                <input name="presetName" className="input grow" defaultValue={p.name} onBlur={(e) => e.target.value.trim() && updatePreset(p.id, { name: e.target.value.trim() })} />
                <button className="btn btn-ghost btn-danger" onClick={() => confirm(t('delete_confirm', { name: p.name })) && deletePreset(p.id)}>
                  {t('delete')}
                </button>
              </div>
              <SettingsForm value={p.settings} onChange={(s) => updatePreset(p.id, { settings: s })} />
            </div>
          ))}
        </div>
      )}
    </>
  );
}
