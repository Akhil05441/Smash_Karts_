import React, { useMemo } from 'react';
import {
  Eye,
  Lock,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  Settings,
  Shuffle,
  Trophy,
  Unlock,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { calculateStandings, getTournamentProgress } from '../lib/bracket';
import { useTournamentStore } from '../store/tournamentStore';
import { KartIcon } from './KartIcon';

interface HeaderBarProps {
  onOpenAdmin: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({ onOpenAdmin }) => {
  const teams = useTournamentStore((s) => s.teams);
  const matches = useTournamentStore((s) => s.matches);
  const adminMode = useTournamentStore((s) => s.adminMode);
  const adminPinHash = useTournamentStore((s) => s.adminPinHash);
  const openAuthModal = useTournamentStore((s) => s.openAuthModal);
  const lockAdmin = useTournamentStore((s) => s.lockAdmin);
  const soundEnabled = useTournamentStore((s) => s.soundEnabled);
  const toggleSound = useTournamentStore((s) => s.toggleSound);
  const ambientPaused = useTournamentStore((s) => s.ambientPaused);
  const toggleAmbientPaused = useTournamentStore((s) => s.toggleAmbientPaused);
  const replayIntro = useTournamentStore((s) => s.replayIntro);
  const shuffleSeeding = useTournamentStore((s) => s.shuffleSeeding);
  const undo = useTournamentStore((s) => s.undo);
  const redo = useTournamentStore((s) => s.redo);
  const pastCount = useTournamentStore((s) => s.past.length);
  const futureCount = useTournamentStore((s) => s.future.length);
  const openChampionScene = useTournamentStore((s) => s.openChampionScene);

  const progress = useMemo(() => getTournamentProgress(matches, teams), [matches, teams]);
  const standings = useMemo(() => calculateStandings(matches, teams), [matches, teams]);
  const leaderLabel = useMemo(() => {
    if (progress.podium) return `🏆 ${progress.podium.first.name}`;
    if (standings.length > 0 && standings[0].played > 0) {
      return `${standings[0].teamName} (${standings[0].points} pts)`;
    }
    return 'TBD';
  }, [progress.podium, standings]);

  const stageLabel =
    progress.currentRound === 'champion'
      ? 'Champion Crowned'
      : progress.currentRound === 'eliminator'
        ? 'Sudden Death!'
        : progress.currentRound === 'league'
          ? 'Final League'
          : `Round ${progress.currentRound}`;

  const anyPlayed = progress.completedCount > 0;

  return (
    <header className="relative z-30 border-b-[3px] border-[#090c24] bg-gradient-to-r from-[#121647] via-[#1f165c] to-[#121647] px-3 sm:px-5 py-2.5 shadow-lg">
      <div className="max-w-[1920px] mx-auto flex flex-wrap items-center justify-between gap-2">
        {/* Title Lockup */}
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FF6B1A] to-[#FFD500] border-[3px] border-[#090c24] flex items-center justify-center shadow-[0_3px_0_#090c24]">
            <KartIcon color="#1E90FF" accent="#0C56B8" size={30} />
          </div>
          <div>
            <h1 className="font-display text-sm sm:text-base xl:text-lg leading-none tracking-wide text-[#FFD500] drop-shadow-[0_2px_0_#090c24]">
              SMASH KARTS: GRAND PRIX TOURNAMENT
            </h1>
            <p className="text-[10px] sm:text-[11px] font-arcade font-semibold text-sky-200 mt-0.5">
              24-Kart Knockout + Last 3 Final League
            </p>
          </div>
        </div>

        {/* Live Stats Strip */}
        <div
          aria-label="Live tournament statistics"
          className="flex flex-wrap items-center gap-1.5 sm:gap-2 bg-[#0b0e2a]/85 border-2 border-[#090c24] rounded-2xl px-2.5 py-1.5 text-xs"
        >
          <div className="px-2 py-0.5 rounded-lg bg-[#1E90FF]/20 border border-[#1E90FF]/40">
            <span className="text-indigo-200">Played:</span>{' '}
            <strong className="text-white tabular-nums">
              {progress.completedCount}/{progress.totalCount}
            </strong>
          </div>
          <div className="px-2 py-0.5 rounded-lg bg-[#7B2FF7]/25 border border-[#7B2FF7]/45">
            <span className="text-indigo-200">Left:</span>{' '}
            <strong className="text-white tabular-nums">{progress.remainingCount}</strong>
          </div>
          <div className="px-2 py-0.5 rounded-lg bg-[#FF6B1A]/20 border border-[#FF6B1A]/45">
            <span className="text-indigo-200">Stage:</span>{' '}
            <strong className="text-[#FFD500]">{stageLabel}</strong>
          </div>
          <div className="hidden md:block px-2 py-0.5 rounded-lg bg-[#7CFC00]/15 border border-[#7CFC00]/40">
            <span className="text-indigo-200">Leader:</span>{' '}
            <strong className="text-[#7CFC00]">{leaderLabel}</strong>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-1.5">
          {adminMode ? (
            <>
              <button
                type="button"
                onClick={undo}
                disabled={pastCount === 0}
                aria-label="Undo last result change"
                title="Undo"
                className="arcade-btn h-9 px-2.5 rounded-xl bg-[#222866] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Undo2 className="w-4 h-4" aria-hidden="true" />
                <span className="hidden xl:inline">Undo</span>
              </button>

              <button
                type="button"
                onClick={redo}
                disabled={futureCount === 0}
                aria-label="Redo result change"
                title="Redo"
                className="arcade-btn h-9 px-2.5 rounded-xl bg-[#222866] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Redo2 className="w-4 h-4" aria-hidden="true" />
                <span className="hidden xl:inline">Redo</span>
              </button>

              <button
                type="button"
                onClick={shuffleSeeding}
                disabled={anyPlayed}
                title={
                  anyPlayed
                    ? 'Shuffle is available before matches begin (or reset in Admin)'
                    : 'Shuffle 24 team seeds'
                }
                aria-label="Shuffle team seeding"
                className="arcade-btn h-9 px-2.5 rounded-xl bg-[#7B2FF7] text-white text-xs font-arcade font-bold flex items-center gap-1 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Shuffle</span>
              </button>
            </>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#0b0e2a]/85 border-2 border-sky-400/35 text-[11px] font-bold text-sky-200">
              <Eye className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
              Player View (Read-Only)
            </span>
          )}

          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            title={soundEnabled ? 'Sound ON' : 'Sound OFF'}
            className={`arcade-btn h-9 px-2.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer ${
              soundEnabled ? 'bg-[#7CFC00] text-[#090c24]' : 'bg-[#222866] text-slate-200'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={toggleAmbientPaused}
            aria-label={ambientPaused ? 'Play background motion' : 'Pause background motion'}
            title={ambientPaused ? 'Resume background animation' : 'Pause background animation'}
            className="arcade-btn h-9 px-2.5 rounded-xl bg-[#222866] text-slate-100 text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            {ambientPaused ? (
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={replayIntro}
            aria-label="Replay intro animation"
            title="Replay Intro"
            className="arcade-btn h-9 px-2.5 rounded-xl bg-[#1E90FF] text-white text-xs font-arcade font-bold flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">Intro</span>
          </button>

          {progress.podium && (
            <button
              type="button"
              onClick={openChampionScene}
              aria-label="Open Champion Podium celebration"
              className="arcade-btn h-9 px-3 rounded-xl bg-gradient-to-r from-[#FFD500] to-[#FF9F1A] text-[#090c24] text-xs font-display flex items-center gap-1 cursor-pointer"
            >
              <Trophy className="w-4 h-4" aria-hidden="true" />
              Podium
            </button>
          )}

          {adminMode ? (
            <>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="arcade-btn h-9 px-3 rounded-xl bg-[#FFD500] text-[#090c24] text-xs font-display flex items-center gap-1 cursor-pointer"
              >
                <Settings className="w-4 h-4" aria-hidden="true" />
                Admin Panel
              </button>
              <button
                type="button"
                onClick={lockAdmin}
                aria-label="Lock Admin mode and return to Player View"
                title="Lock Admin Mode"
                className="arcade-btn h-9 px-2.5 rounded-xl bg-[#FF2D95] text-white text-xs font-display flex items-center gap-1 cursor-pointer"
              >
                <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                Lock
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal()}
              className="arcade-btn h-9 px-3 rounded-xl bg-[#FF6B1A] text-white text-xs font-display flex items-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>{adminPinHash ? 'Admin Login' : 'Set Admin PIN'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
