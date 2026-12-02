import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createDefaultTeams } from '../assets/teams';
import { generateSalt, hashPasscode, verifyPasscode } from '../lib/auth';
import {
  applyMatchResult,
  createInitialBracket,
  createLeagueMatches,
  getFinalPodium,
  shuffleSeeds,
  type MatchUpdatePayload,
} from '../lib/bracket';
import {
  clearAllScreenshots,
  deleteScreenshot,
  exportScreenshotsForIds,
  importSerializedScreenshots,
  type SerializedScreenshot,
} from '../lib/screenshotStore';
import { soundFX } from '../lib/sound';
import type { LeagueMode, Match, Team } from '../types/tournament';

interface Snapshot {
  teams: Team[];
  matches: Match[];
  leagueMode: LeagueMode;
}

export interface ExportedTournamentBundle {
  version: number;
  exportedAt: string;
  teams: Team[];
  matches: Match[];
  leagueMode: LeagueMode;
  screenshots: SerializedScreenshot[];
}

interface TournamentStore {
  teams: Team[];
  matches: Match[];
  leagueMode: LeagueMode;
  adminMode: boolean;
  adminPinHash: string | null;
  adminPinSalt: string | null;
  authModalOpen: boolean;
  authPromptReason: string | null;
  failedAuthAttempts: number;
  authLockoutUntil: number | null;
  soundEnabled: boolean;
  ambientPaused: boolean;
  playIntroOnce: boolean;
  hasSeenIntro: boolean;
  showIntroOverlay: boolean;
  showChampionScene: boolean;
  championAutoShown: boolean;
  activeModalMatchId: string | null;
  lightboxMatchId: string | null;
  lastBurstInfo: {
    matchId: string;
    winnerId: string;
    loserId: string | null;
    timestamp: number;
  } | null;
  toastMessage: string | null;
  past: Snapshot[];
  future: Snapshot[];

  // Auth Actions
  openAuthModal: (reason?: string) => void;
  closeAuthModal: () => void;
  setupAdminPasscode: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  unlockAdmin: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  changeAdminPasscode: (
    currentPasscode: string,
    newPasscode: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  lockAdmin: () => void;

  // UI Actions
  toggleSound: () => void;
  toggleAmbientPaused: () => void;
  setPlayIntroOnce: (val: boolean) => void;
  completeIntro: () => void;
  replayIntro: () => void;
  openChampionScene: () => void;
  closeChampionScene: () => void;
  openMatchModal: (matchId: string | null) => void;
  openLightboxModal: (matchId: string | null) => void;
  clearToast: () => void;
  setToast: (msg: string) => void;

  // Admin-Protected Tournament Mutations
  setMatchResult: (matchId: string, payload: MatchUpdatePayload) => void;
  removeMatchScreenshot: (matchId: string) => Promise<void>;
  updateTeamName: (teamId: string, name: string) => void;
  shuffleSeeding: () => void;
  setLeagueMode: (mode: LeagueMode) => void;
  resetTournament: () => Promise<void>;
  loadPresetScenario: (scenario: 'full-win' | '3-way-tie' | '2-way-tie') => void;
  undo: () => void;
  redo: () => void;
  exportFullBundle: () => Promise<ExportedTournamentBundle>;
  importFullBundle: (bundle: ExportedTournamentBundle) => Promise<void>;
}

const MAX_HISTORY = 40;
const MAX_AUTH_ATTEMPTS = 5;
const LOCKOUT_MS = 15_000;
const INTRO_SEEN_KEY = 'smash-karts-intro-seen';
const INTRO_ONCE_KEY = 'smash-karts-play-intro-once';

function cloneSnapshot(state: Snapshot): Snapshot {
  return {
    teams: state.teams.map((t) => ({ ...t })),
    matches: state.matches.map((m) => ({
      ...m,
      score: m.score ? { ...m.score } : null,
    })),
    leagueMode: state.leagueMode,
  };
}

function getInitialIntroFlags() {
  if (typeof window === 'undefined') {
    return { playIntroOnce: true, hasSeenIntro: false, showIntroOverlay: true };
  }
  const playIntroOnce = localStorage.getItem(INTRO_ONCE_KEY) !== 'false';
  const hasSeenIntro = localStorage.getItem(INTRO_SEEN_KEY) === 'true';
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const showIntroOverlay = !reduced && (!playIntroOnce || !hasSeenIntro);
  return { playIntroOnce, hasSeenIntro, showIntroOverlay };
}

const initialTeams = createDefaultTeams();
const initialMatches = createInitialBracket(initialTeams, 'single');
const introDefaults = getInitialIntroFlags();

export const useTournamentStore = create<TournamentStore>()(
  persist(
    (set, get) => ({
      teams: initialTeams,
      matches: initialMatches,
      leagueMode: 'single',
      adminMode: false,
      adminPinHash: null,
      adminPinSalt: null,
      authModalOpen: false,
      authPromptReason: null,
      failedAuthAttempts: 0,
      authLockoutUntil: null,
      soundEnabled: false,
      ambientPaused: false,
      playIntroOnce: introDefaults.playIntroOnce,
      hasSeenIntro: introDefaults.hasSeenIntro,
      showIntroOverlay: introDefaults.showIntroOverlay,
      showChampionScene: false,
      championAutoShown: false,
      activeModalMatchId: null,
      lightboxMatchId: null,
      lastBurstInfo: null,
      toastMessage: null,
      past: [],
      future: [],

      openAuthModal: (reason) => {
        soundFX.playPop();
        set({
          authModalOpen: true,
          authPromptReason: reason ?? null,
        });
      },

      closeAuthModal: () => set({ authModalOpen: false, authPromptReason: null }),

      setupAdminPasscode: async (passcode) => {
        const clean = passcode.trim();
        if (clean.length < 4) {
          return { ok: false, error: 'Passcode must be at least 4 characters.' };
        }
        if (get().adminPinHash !== null) {
          return { ok: false, error: 'Admin passcode is already configured.' };
        }
        const salt = generateSalt();
        const hash = await hashPasscode(clean, salt);
        soundFX.playWinFanfare();
        set({
          adminPinSalt: salt,
          adminPinHash: hash,
          adminMode: true,
          authModalOpen: false,
          authPromptReason: null,
          failedAuthAttempts: 0,
          authLockoutUntil: null,
          toastMessage: 'Admin passcode set! Admin Pit Lane is now unlocked.',
        });
        return { ok: true };
      },

      unlockAdmin: async (passcode) => {
        const state = get();
        const now = Date.now();
        if (state.authLockoutUntil && now < state.authLockoutUntil) {
          const secs = Math.ceil((state.authLockoutUntil - now) / 1000);
          return {
            ok: false,
            error: `Too many failed attempts. Try again in ${secs}s.`,
          };
        }
        if (!state.adminPinHash || !state.adminPinSalt) {
          return { ok: false, error: 'No Admin passcode has been configured yet.' };
        }
        const valid = await verifyPasscode(
          passcode.trim(),
          state.adminPinSalt,
          state.adminPinHash,
        );
        if (!valid) {
          const nextFails = state.failedAuthAttempts + 1;
          const shouldLock = nextFails >= MAX_AUTH_ATTEMPTS;
          soundFX.playSmashExplosion();
          set({
            failedAuthAttempts: shouldLock ? 0 : nextFails,
            authLockoutUntil: shouldLock ? now + LOCKOUT_MS : null,
          });
          return {
            ok: false,
            error: shouldLock
              ? 'Too many incorrect passcodes. Locked for 15 seconds.'
              : `Incorrect passcode (${MAX_AUTH_ATTEMPTS - nextFails} attempts remaining).`,
          };
        }

        soundFX.playPop();
        set({
          adminMode: true,
          authModalOpen: false,
          authPromptReason: null,
          failedAuthAttempts: 0,
          authLockoutUntil: null,
          toastMessage: 'Admin unlocked! You can now upload screenshots and edit results.',
        });
        return { ok: true };
      },

      changeAdminPasscode: async (currentPasscode, newPasscode) => {
        const state = get();
        if (!state.adminMode || !state.adminPinHash || !state.adminPinSalt) {
          return { ok: false, error: 'Admin must be unlocked first.' };
        }
        const cleanNew = newPasscode.trim();
        if (cleanNew.length < 4) {
          return { ok: false, error: 'New passcode must be at least 4 characters.' };
        }
        const valid = await verifyPasscode(
          currentPasscode.trim(),
          state.adminPinSalt,
          state.adminPinHash,
        );
        if (!valid) {
          return { ok: false, error: 'Current passcode is incorrect.' };
        }
        const salt = generateSalt();
        const hash = await hashPasscode(cleanNew, salt);
        set({
          adminPinSalt: salt,
          adminPinHash: hash,
          toastMessage: 'Admin passcode updated securely!',
        });
        return { ok: true };
      },

      lockAdmin: () => {
        soundFX.playPop();
        set({
          adminMode: false,
          activeModalMatchId: null,
          toastMessage: 'Switched to Player View (Read-Only).',
        });
      },

      toggleSound: () => {
        const next = !get().soundEnabled;
        soundFX.setEnabled(next);
        if (next) soundFX.playPop();
        set({ soundEnabled: next });
      },

      toggleAmbientPaused: () => set((s) => ({ ambientPaused: !s.ambientPaused })),

      setPlayIntroOnce: (val) => {
        if (typeof window !== 'undefined') {
          localStorage.setItem(INTRO_ONCE_KEY, String(val));
        }
        set({ playIntroOnce: val });
      },

      completeIntro: () => {
        if (typeof window !== 'undefined') {
          localStorage.setItem(INTRO_SEEN_KEY, 'true');
        }
        set({ hasSeenIntro: true, showIntroOverlay: false });
      },

      replayIntro: () => {
        soundFX.playWhoosh();
        set({ showIntroOverlay: true });
      },

      openChampionScene: () => {
        soundFX.playChampionAnthem();
        set({ showChampionScene: true });
      },

      closeChampionScene: () => set({ showChampionScene: false }),

      openMatchModal: (matchId) => {
        if (matchId === null) {
          set({ activeModalMatchId: null });
          return;
        }
        if (!get().adminMode) {
          set({
            authModalOpen: true,
            authPromptReason:
              'Only the Admin can record match results or upload screenshots.',
          });
          return;
        }
        soundFX.playPop();
        set({ activeModalMatchId: matchId });
      },

      openLightboxModal: (matchId) => {
        if (matchId) soundFX.playPop();
        set({ lightboxMatchId: matchId });
      },

      clearToast: () => set({ toastMessage: null }),
      setToast: (msg) => set({ toastMessage: msg }),

      setMatchResult: (matchId, payload) => {
        const state = get();
        if (!state.adminMode) {
          set({
            toastMessage: 'Player View is read-only. Admin login required to edit.',
          });
          return;
        }
        const prevSnap = cloneSnapshot(state);
        const existingMatch = state.matches.find((m) => m.id === matchId);
        const nextMatches = applyMatchResult(state.matches, state.teams, matchId, payload);

        const updatedMatch = nextMatches.find((m) => m.id === matchId);
        const newWinner = updatedMatch?.winner ?? null;
        const winnerJustSet = newWinner !== null && newWinner !== existingMatch?.winner;

        let loserId: string | null = null;
        if (updatedMatch && newWinner) {
          if (updatedMatch.teamA && updatedMatch.teamA !== newWinner) {
            loserId = updatedMatch.teamA;
          } else if (updatedMatch.teamB && updatedMatch.teamB !== newWinner) {
            loserId = updatedMatch.teamB;
          }
        }

        const hadElimBefore = state.matches.some((m) => m.round === 'eliminator');
        const hasElimAfter = nextMatches.some((m) => m.round === 'eliminator');
        const podiumAfter = getFinalPodium(nextMatches, state.teams);

        if (winnerJustSet) {
          soundFX.playWinFanfare();
          if (loserId) {
            setTimeout(() => soundFX.playSmashExplosion(), 120);
          }
        }
        if (!hadElimBefore && hasElimAfter) {
          setTimeout(() => soundFX.playSuddenDeathAlarm(), 260);
        }
        if (podiumAfter && !state.championAutoShown) {
          setTimeout(() => soundFX.playChampionAnthem(), 350);
        }

        const winnerTeam = state.teams.find((t) => t.id === newWinner);
        let toast: string | null = null;
        if (!hadElimBefore && hasElimAfter) {
          toast = 'SUDDEN DEATH! Tie detected in Final League — Eliminator Round activated!';
        } else if (podiumAfter && !state.championAutoShown) {
          toast = `${podiumAfter.first.name} wins the Smash Karts Grand Prix!`;
        } else if (winnerJustSet && winnerTeam) {
          toast = `${winnerTeam.name} advances from ${updatedMatch?.label ?? matchId}!`;
        }

        set({
          matches: nextMatches,
          past: [...state.past.slice(-(MAX_HISTORY - 1)), prevSnap],
          future: [],
          lastBurstInfo:
            winnerJustSet && newWinner
              ? {
                  matchId,
                  winnerId: newWinner,
                  loserId,
                  timestamp: Date.now(),
                }
              : state.lastBurstInfo,
          toastMessage: toast ?? state.toastMessage,
          showChampionScene:
            podiumAfter && !state.championAutoShown ? true : state.showChampionScene,
          championAutoShown: podiumAfter ? true : false,
        });
      },

      removeMatchScreenshot: async (matchId) => {
        const state = get();
        if (!state.adminMode) {
          set({
            toastMessage: 'Player View is read-only. Only Admin can delete screenshots.',
          });
          return;
        }
        const match = state.matches.find((m) => m.id === matchId);
        if (!match?.screenshotId) return;
        const shotId = match.screenshotId;
        const prevSnap = cloneSnapshot(state);
        const nextMatches = applyMatchResult(state.matches, state.teams, matchId, {
          screenshotId: null,
        });
        set({
          matches: nextMatches,
          past: [...state.past.slice(-(MAX_HISTORY - 1)), prevSnap],
          future: [],
          lightboxMatchId:
            state.lightboxMatchId === matchId ? null : state.lightboxMatchId,
          toastMessage: `Screenshot removed from ${match.label}.`,
        });
        await deleteScreenshot(shotId).catch(() => {});
      },

      updateTeamName: (teamId, name) => {
        const state = get();
        if (!state.adminMode) return;
        const clean = name.trim().slice(0, 26);
        if (!clean) return;
        const prevSnap = cloneSnapshot(state);
        const nextTeams = state.teams.map((t) =>
          t.id === teamId ? { ...t, name: clean } : t,
        );
        set({
          teams: nextTeams,
          past: [...state.past.slice(-(MAX_HISTORY - 1)), prevSnap],
          future: [],
        });
      },

      shuffleSeeding: () => {
        const state = get();
        if (!state.adminMode) {
          set({
            toastMessage: 'Player View is read-only. Admin login required to shuffle seeds.',
          });
          return;
        }
        const prevSnap = cloneSnapshot(state);
        const { teams, matches } = shuffleSeeds(state.teams, state.leagueMode);
        soundFX.playWhoosh();
        set({
          teams,
          matches,
          past: [...state.past.slice(-(MAX_HISTORY - 1)), prevSnap],
          future: [],
          championAutoShown: false,
          showChampionScene: false,
          toastMessage: '24 kart seeds shuffled for a brand-new Grand Prix!',
        });
      },

      setLeagueMode: (mode) => {
        const state = get();
        if (!state.adminMode) return;
        if (state.leagueMode === mode) return;
        const prevSnap = cloneSnapshot(state);
        const nonLeague = state.matches.filter(
          (m) => m.round !== 'league' && m.round !== 'eliminator',
        );
        const r3Winners: [string | null, string | null, string | null] = [
          nonLeague.find((m) => m.id === 'R3-1')?.winner ?? null,
          nonLeague.find((m) => m.id === 'R3-2')?.winner ?? null,
          nonLeague.find((m) => m.id === 'R3-3')?.winner ?? null,
        ];
        const nextMatches = [...nonLeague, ...createLeagueMatches(mode, r3Winners)];
        set({
          leagueMode: mode,
          matches: nextMatches,
          past: [...state.past.slice(-(MAX_HISTORY - 1)), prevSnap],
          future: [],
          championAutoShown: false,
          showChampionScene: false,
          toastMessage:
            mode === 'single'
              ? 'Final League set to Single Round-Robin (3 matches).'
              : 'Final League set to Double Round-Robin (6 matches).',
        });
      },

      resetTournament: async () => {
        const state = get();
        if (!state.adminMode) return;
        const prevSnap = cloneSnapshot(state);
        const freshTeams = createDefaultTeams();
        const freshMatches = createInitialBracket(freshTeams, state.leagueMode);
        await clearAllScreenshots().catch(() => {});
        soundFX.playWhoosh();
        set({
          teams: freshTeams,
          matches: freshMatches,
          past: [...state.past.slice(-(MAX_HISTORY - 1)), prevSnap],
          future: [],
          championAutoShown: false,
          showChampionScene: false,
          activeModalMatchId: null,
          lightboxMatchId: null,
          toastMessage: 'Tournament reset to starting grid!',
        });
      },

      loadPresetScenario: (scenario) => {
        const state = get();
        if (!state.adminMode) return;
        const prevSnap = cloneSnapshot(state);
        const teams = state.teams.map((t) => ({ ...t }));
        const targetLeagueMode: LeagueMode =
          scenario === '2-way-tie' ? 'double' : 'single';
        let matches = createInitialBracket(teams, targetLeagueMode);

        for (const m of matches.filter((x) => x.round === 1)) {
          matches = applyMatchResult(matches, teams, m.id, {
            winner: m.teamA!,
            score: { teamA: '10', teamB: '6' },
          });
        }
        for (const m of matches.filter((x) => x.round === 2)) {
          const cur = matches.find((x) => x.id === m.id)!;
          matches = applyMatchResult(matches, teams, m.id, {
            winner: cur.teamA!,
            score: { teamA: '12', teamB: '8' },
          });
        }
        for (const m of matches.filter((x) => x.round === 3)) {
          const cur = matches.find((x) => x.id === m.id)!;
          matches = applyMatchResult(matches, teams, m.id, {
            winner: cur.teamA!,
            score: { teamA: '15', teamB: '11' },
          });
        }

        const f1 = matches.find((m) => m.id === 'R3-1')!.winner!;
        const f2 = matches.find((m) => m.id === 'R3-2')!.winner!;
        const f3 = matches.find((m) => m.id === 'R3-3')!.winner!;

        if (scenario === 'full-win') {
          matches = applyMatchResult(matches, teams, 'FL-1', {
            winner: f1,
            score: { teamA: '18', teamB: '12' },
          });
          matches = applyMatchResult(matches, teams, 'FL-2', {
            winner: f2,
            score: { teamA: '14', teamB: '9' },
          });
          matches = applyMatchResult(matches, teams, 'FL-3', {
            winner: f1,
            score: { teamA: '20', teamB: '7' },
          });
          soundFX.playChampionAnthem();
          set({
            teams,
            matches,
            leagueMode: targetLeagueMode,
            past: [...state.past.slice(-(MAX_HISTORY - 1)), prevSnap],
            future: [],
            championAutoShown: true,
            showChampionScene: true,
            toastMessage: 'Simulated full tournament completion!',
          });
        } else if (scenario === '3-way-tie') {
          matches = applyMatchResult(matches, teams, 'FL-1', {
            winner: f1,
            score: { teamA: '15', teamB: '12' },
          });
          matches = applyMatchResult(matches, teams, 'FL-2', {
            winner: f2,
            score: { teamA: '15', teamB: '13' },
          });
          matches = applyMatchResult(matches, teams, 'FL-3', {
            winner: f3,
            score: { teamA: '15', teamB: '14' },
          });
          soundFX.playSuddenDeathAlarm();
          set({
            teams,
            matches,
            leagueMode: targetLeagueMode,
            past: [...state.past.slice(-(MAX_HISTORY - 1)), prevSnap],
            future: [],
            championAutoShown: false,
            showChampionScene: false,
            toastMessage:
              '3-Way Tie (3 pts each)! SUDDEN DEATH Eliminator Round triggered!',
          });
        } else {
          matches = applyMatchResult(matches, teams, 'FL-1', {
            winner: f1,
            score: { teamA: '14', teamB: '10' },
          });
          matches = applyMatchResult(matches, teams, 'FL-4', {
            winner: f2,
            score: { teamA: '16', teamB: '11' },
          });
          matches = applyMatchResult(matches, teams, 'FL-2', {
            winner: f2,
            score: { teamA: '15', teamB: '5' },
          });
          matches = applyMatchResult(matches, teams, 'FL-5', {
            winner: f2,
            score: { teamA: '18', teamB: '9' },
          });
          matches = applyMatchResult(matches, teams, 'FL-3', {
            winner: f1,
            score: { teamA: '17', teamB: '6' },
          });
          matches = applyMatchResult(matches, teams, 'FL-6', {
            winner: f1,
            score: { teamA: '16', teamB: '8' },
          });
          soundFX.playSuddenDeathAlarm();
          set({
            teams,
            matches,
            leagueMode: targetLeagueMode,
            past: [...state.past.slice(-(MAX_HISTORY - 1)), prevSnap],
            future: [],
            championAutoShown: false,
            showChampionScene: false,
            toastMessage:
              '2-Way Tie for 1st (9 pts each)! SUDDEN DEATH Eliminator triggered!',
          });
        }
      },

      undo: () => {
        const state = get();
        if (!state.adminMode || state.past.length === 0) return;
        const previous = state.past[state.past.length - 1];
        const currentSnap = cloneSnapshot(state);
        soundFX.playPop();
        set({
          teams: previous.teams,
          matches: previous.matches,
          leagueMode: previous.leagueMode,
          past: state.past.slice(0, -1),
          future: [currentSnap, ...state.future.slice(0, MAX_HISTORY - 1)],
          showChampionScene: false,
          toastMessage: 'Undid last change.',
        });
      },

      redo: () => {
        const state = get();
        if (!state.adminMode || state.future.length === 0) return;
        const next = state.future[0];
        const currentSnap = cloneSnapshot(state);
        soundFX.playPop();
        set({
          teams: next.teams,
          matches: next.matches,
          leagueMode: next.leagueMode,
          past: [...state.past.slice(-(MAX_HISTORY - 1)), currentSnap],
          future: state.future.slice(1),
          toastMessage: 'Redid change.',
        });
      },

      exportFullBundle: async () => {
        const state = get();
        const ids = state.matches
          .map((m) => m.screenshotId)
          .filter((x): x is string => Boolean(x));
        const screenshots = await exportScreenshotsForIds(ids);
        return {
          version: 1,
          exportedAt: new Date().toISOString(),
          teams: state.teams,
          matches: state.matches,
          leagueMode: state.leagueMode,
          screenshots,
        };
      },

      importFullBundle: async (bundle) => {
        if (!get().adminMode) {
          throw new Error('Admin login is required to import a tournament backup.');
        }
        if (
          !Array.isArray(bundle.teams) ||
          bundle.teams.length !== 24 ||
          !Array.isArray(bundle.matches)
        ) {
          throw new Error('Invalid tournament backup JSON structure.');
        }
        await importSerializedScreenshots(bundle.screenshots ?? []);
        const state = get();
        const prevSnap = cloneSnapshot(state);
        set({
          teams: bundle.teams,
          matches: bundle.matches,
          leagueMode: bundle.leagueMode ?? 'single',
          past: [...state.past.slice(-(MAX_HISTORY - 1)), prevSnap],
          future: [],
          championAutoShown: Boolean(getFinalPodium(bundle.matches, bundle.teams)),
          showChampionScene: false,
          toastMessage: 'Tournament backup imported successfully!',
        });
      },
    }),
    {
      name: 'smash-karts-gp-v1',
      partialize: (state) => ({
        teams: state.teams,
        matches: state.matches,
        leagueMode: state.leagueMode,
        adminPinHash: state.adminPinHash,
        adminPinSalt: state.adminPinSalt,
        soundEnabled: state.soundEnabled,
        ambientPaused: state.ambientPaused,
        playIntroOnce: state.playIntroOnce,
        hasSeenIntro: state.hasSeenIntro,
        championAutoShown: state.championAutoShown,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          soundFX.setEnabled(state.soundEnabled);
        }
      },
    },
  ),
);
