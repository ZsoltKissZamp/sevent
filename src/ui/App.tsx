import { type ReactNode, useEffect } from 'react';
import { HashRouter, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { useT, useUi } from '../i18n';
import { useStore } from '../store/store';
import { IconChevron, IconHome, IconPlayers, IconRules, IconSettings, IconVenue } from './icons';
import { HomePage } from './pages/HomePage';
import { NewTournamentPage } from './pages/NewTournamentPage';
import { PlayersPage } from './pages/PlayersPage';
import { PresetsPage } from './pages/PresetsPage';
import { SessionPage } from './pages/SessionPage';
import { SettingsPage } from './pages/SettingsPage';
import { TournamentPage } from './pages/TournamentPage';
import { VenuesPage } from './pages/VenuesPage';

export function App() {
  const hydrated = useStore((s) => s.hydrated);
  const collapsed = useUi((s) => s.sidebarCollapsed);
  const toggleSidebar = useUi((s) => s.toggleSidebar);
  const t = useT();

  useEffect(() => {
    document.documentElement.lang = t.lang;
    document.title = `Sevent – ${t('app_tagline')}`;
  }, [t]);

  const link = (to: string, icon: ReactNode, long: string, short = long) => (
    <NavLink to={to} end={to === '/'} title={collapsed ? long : undefined}>
      {icon}
      <span className="long">{long}</span>
      <span className="short">{short}</span>
    </NavLink>
  );

  return (
    <HashRouter>
      <div className={`app ${collapsed ? 'collapsed' : ''}`}>
        <nav className="side">
          <button
            type="button"
            className="brand"
            onClick={toggleSidebar}
            title={collapsed ? t('side_expand') : t('side_collapse')}
            aria-label={collapsed ? t('side_expand') : t('side_collapse')}
            aria-expanded={!collapsed}
          >
            <span className="brand-full">Sevent<span>.</span></span>
            <span className="brand-mini">S<span>.</span></span>
          </button>
          {link('/', <IconHome />, t('nav_home'), t('nav_home_short'))}
          {link('/players', <IconPlayers />, t('nav_players'))}
          {link('/venues', <IconVenue />, t('nav_venues'))}
          {link('/presets', <IconRules />, t('nav_presets'), t('nav_presets_short'))}
          {link('/settings', <IconSettings />, t('nav_settings'))}
          <div className="spacer" />
          <div className="foot">{t('side_local_data')}</div>
          <button
            className="side-toggle"
            onClick={toggleSidebar}
            title={collapsed ? t('side_expand') : t('side_collapse')}
            aria-label={collapsed ? t('side_expand') : t('side_collapse')}
            aria-expanded={!collapsed}
          >
            <IconChevron flip={collapsed} />
          </button>
        </nav>
        <main className="main">
          {!hydrated ? (
            <div className="empty">{t('loading')}</div>
          ) : (
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/session/:id" element={<SessionPage />} />
              <Route path="/session/:id/new" element={<NewTournamentPage />} />
              <Route path="/t/:id" element={<TournamentPage />} />
              <Route path="/players" element={<PlayersPage />} />
              <Route path="/venues" element={<VenuesPage />} />
              <Route path="/presets" element={<PresetsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/backup" element={<Navigate to="/settings" replace />} />
              <Route path="*" element={<div className="empty">{t('not_found')}</div>} />
            </Routes>
          )}
        </main>
      </div>
    </HashRouter>
  );
}
