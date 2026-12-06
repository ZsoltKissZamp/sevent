// Application state, persisted in the browser's IndexedDB (no server).
import { del, get, set } from 'idb-keyval';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  DEFAULT_SETTINGS,
  type Database,
  type Id,
  type MatchSettings,
  type Player,
  type Preset,
  type Session,
  type Table,
  type Tournament,
  type Venue,
} from '../domain/types';
import { createTournament, type NewTournamentInput } from '../engine/tournament';
import { newId } from '../engine/util';
import { tr } from '../i18n';

export const EMPTY_DB: Database = {
  version: 1,
  players: [],
  venues: [],
  sessions: [],
  tournaments: [],
  presets: [],
  last: null,
};

export const todayIso = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const norm = (s: string) => s.trim().toLocaleLowerCase();

export const makeTables = (count: number, from = 1): Table[] =>
  Array.from({ length: count }, (_, i) => ({ id: newId(), name: tr('table_n', { n: from + i }), active: true }));

interface Actions {
  // players
  addPlayer(name: string, patch?: Partial<Player>): Player;
  /** Adds names that are not on the roster yet; returns the players for all given names. */
  addPlayers(names: string[]): Player[];
  updatePlayer(id: Id, patch: Partial<Player>): void;
  // venues
  addVenue(name: string, tableCount: number): Venue;
  updateVenue(id: Id, patch: Partial<Venue>): void;
  deleteVenue(id: Id): void;
  // presets
  savePreset(name: string, settings: MatchSettings): Preset;
  updatePreset(id: Id, patch: Partial<Preset>): void;
  deletePreset(id: Id): void;
  // sessions
  openSession(venueId: Id, date?: string): Session;
  setPresent(sessionId: Id, playerIds: Id[]): void;
  togglePresent(sessionId: Id, playerId: Id): void;
  deleteSession(id: Id): void;
  // tournaments
  startTournament(input: NewTournamentInput): Tournament;
  /** Applies a pure engine operation to a tournament. */
  updateTournament(id: Id, fn: (t: Tournament) => Tournament): void;
  deleteTournament(id: Id): void;
  // backup
  replaceAll(db: Database): void;
}

export type Store = Database & Actions & { hydrated: boolean };

const LEGACY_KEYS = ['sevents-db', 'spinoble-db'];

const idbStorage = createJSONStorage<Database>(() => ({
  // Data saved under the app's old name is picked up once.
  getItem: async (name) => {
    const current = await get<string>(name);
    if (current != null) return current;
    for (const key of LEGACY_KEYS) {
      const old = await get<string>(key);
      if (old != null) return old;
    }
    return null;
  },
  setItem: (name, value) => set(name, value),
  removeItem: (name) => del(name),
}));

export const useStore = create<Store>()(
  persist(
    (setState, getState) => ({
      ...EMPTY_DB,
      hydrated: false,

      addPlayer(name, patch = {}) {
        const existing = getState().players.find((p) => norm(p.name) === norm(name));
        if (existing) return existing;
        const player: Player = { id: newId(), name: name.trim(), level: null, position: 'any', archived: false, createdAt: Date.now(), ...patch };
        setState((s) => ({ players: [...s.players, player] }));
        return player;
      },
      addPlayers(names) {
        return names.map((n) => n.trim()).filter(Boolean).map((n) => getState().addPlayer(n));
      },
      updatePlayer(id, patch) {
        setState((s) => ({ players: s.players.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
      },

      addVenue(name, tableCount) {
        const venue: Venue = { id: newId(), name: name.trim(), tables: makeTables(tableCount), defaultSettings: DEFAULT_SETTINGS, createdAt: Date.now() };
        setState((s) => ({ venues: [...s.venues, venue] }));
        return venue;
      },
      updateVenue(id, patch) {
        setState((s) => ({ venues: s.venues.map((v) => (v.id === id ? { ...v, ...patch } : v)) }));
      },
      deleteVenue(id) {
        setState((s) => ({ venues: s.venues.filter((v) => v.id !== id) }));
      },

      savePreset(name, settings) {
        const preset: Preset = { id: newId(), name: name.trim(), settings };
        setState((s) => ({ presets: [...s.presets, preset] }));
        return preset;
      },
      updatePreset(id, patch) {
        setState((s) => ({ presets: s.presets.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
      },
      deletePreset(id) {
        setState((s) => ({ presets: s.presets.filter((p) => p.id !== id) }));
      },

      openSession(venueId, date = todayIso()) {
        const existing = getState().sessions.find((s) => s.venueId === venueId && s.date === date);
        if (existing) return existing;
        // Start with the people who were there last time at this venue.
        const previous = getState()
          .sessions.filter((s) => s.venueId === venueId)
          .sort((a, b) => b.createdAt - a.createdAt)[0];
        const session: Session = { id: newId(), venueId, date, presentPlayerIds: previous ? [...previous.presentPlayerIds] : [], createdAt: Date.now() };
        setState((s) => ({ sessions: [...s.sessions, session] }));
        return session;
      },
      setPresent(sessionId, playerIds) {
        setState((s) => ({ sessions: s.sessions.map((x) => (x.id === sessionId ? { ...x, presentPlayerIds: playerIds } : x)) }));
      },
      togglePresent(sessionId, playerId) {
        setState((s) => ({
          sessions: s.sessions.map((x) =>
            x.id !== sessionId
              ? x
              : {
                  ...x,
                  presentPlayerIds: x.presentPlayerIds.includes(playerId)
                    ? x.presentPlayerIds.filter((id) => id !== playerId)
                    : [...x.presentPlayerIds, playerId],
                },
          ),
        }));
      },
      deleteSession(id) {
        setState((s) => ({
          sessions: s.sessions.filter((x) => x.id !== id),
          tournaments: s.tournaments.filter((t) => t.sessionId !== id),
        }));
      },

      startTournament(input) {
        const t = createTournament(input);
        setState((s) => ({
          tournaments: [...s.tournaments, t],
          last: {
            mode: input.mode,
            formation: input.formation,
            settings: input.settings,
            options: input.options,
            tablesByVenue: { ...(s.last?.tablesByVenue ?? {}), [input.venueId]: input.tableIds },
          },
        }));
        return t;
      },
      updateTournament(id, fn) {
        setState((s) => ({ tournaments: s.tournaments.map((t) => (t.id === id ? fn(t) : t)) }));
      },
      deleteTournament(id) {
        setState((s) => ({ tournaments: s.tournaments.filter((t) => t.id !== id) }));
      },

      replaceAll(db) {
        setState({ ...EMPTY_DB, ...db });
      },
    }),
    {
      name: 'sevent-db',
      version: 1,
      storage: idbStorage,
      partialize: (s): Database => ({
        version: 1,
        players: s.players,
        venues: s.venues,
        sessions: s.sessions,
        tournaments: s.tournaments,
        presets: s.presets,
        last: s.last,
      }),
      onRehydrateStorage: () => () => useStore.setState({ hydrated: true }),
    },
  ),
);

export const snapshot = (): Database => {
  const s = useStore.getState();
  return { version: 1, players: s.players, venues: s.venues, sessions: s.sessions, tournaments: s.tournaments, presets: s.presets, last: s.last };
};

/** Player statistics over all finished matches. */
export interface PlayerStats {
  tournaments: number;
  played: number;
  won: number;
  lost: number;
  drawn: number;
}

export function playerStats(tournaments: Tournament[]): Map<Id, PlayerStats> {
  const stats = new Map<Id, PlayerStats>();
  const get = (id: Id) => {
    let s = stats.get(id);
    if (!s) stats.set(id, (s = { tournaments: 0, played: 0, won: 0, lost: 0, drawn: 0 }));
    return s;
  };
  for (const t of tournaments) {
    const playersOf = new Map(t.participants.map((p) => [p.id, p.playerIds]));
    new Set(t.participants.flatMap((p) => p.playerIds)).forEach((id) => get(id).tournaments++);
    for (const m of t.matches) {
      if (m.status !== 'done' || m.bye) continue;
      m.sides.forEach((side, i) => {
        for (const pid of side.participantIds) {
          for (const playerId of playersOf.get(pid) ?? []) {
            const s = get(playerId);
            s.played++;
            if (m.winner === 'draw') s.drawn++;
            else if (m.winner === i) s.won++;
            else s.lost++;
          }
        }
      });
    }
  }
  return stats;
}
