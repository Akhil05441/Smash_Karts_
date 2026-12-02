import React, { useMemo } from 'react';
import { getTournamentProgress } from '../lib/bracket';
import { useTournamentStore } from '../store/tournamentStore';

export type NavStage = 'r1' | 'r2' | 'r3' | 'league' | 'champion';

interface RoundNavigatorProps {
  onSelectStage: (stage: NavStage) => void;
}

export const RoundNavigator: React.FC<RoundNavigatorProps> = ({ onSelectStage }) => {
  const teams = useTournamentStore((s) => s.teams);
  const matches = useTournamentStore((s) => s.matches);
  const openChampionScene = useTournamentStore((s) => s.openChampionScene);
  const progress = useMemo(() => getTournamentProgress(matches, teams), [matches, teams]);

  const pct =
    progress.totalCount > 0
      ? Math.round((progress.completedCount / progress.totalCount) * 100)
      : 0;

  const items: Array<{ id: NavStage; label: string; active: boolean; done: boolean }> = [
    { id: 'r1', label: 'R1', active: progress.currentRound === 1, done: progress.r1Done },
    { id: 'r2', label: 'R2', active: progress.currentRound === 2, done: progress.r2Done },
    { id: 'r3', label: 'R3', active: progress.currentRound === 3, done: progress.r3Done },
    {
      id: 'league',
      label: progress.hasEliminator ? 'FINAL LEAGUE · SUDDEN DEATH' : 'FINAL LEAGUE',
      active:
        progress.currentRound === 'league' || progress.currentRound === 'eliminator',
      done: Boolean(progress.podium),
    },
    {
      id: 'champion',
      label: 'CHAMPION',
      active: progress.currentRound === 'champion',
      done: Boolean(progress.podium),
    },
  ];

  return (
    <nav
      aria-label="Tournament rounds"
      className="sticky top-0 z-20 border-b-[3px] border-[#090c24] bg-[#0e1238]/95 backdrop-blur-md px-3 sm:px-5 py-2"
    >
      <div className="max-w-[1920px] mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {items.map((item, idx) => {
            const isChampionLocked = item.id === 'champion' && !progress.podium;
            return (
              <React.Fragment key={item.id}>
                <button
                  type="button"
                  disabled={isChampionLocked}
                  onClick={() => {
                    if (item.id === 'champion' && progress.podium) {
                      openChampionScene();
                    } else {
                      onSelectStage(item.id);
                    }
                  }}
                  aria-current={item.active ? 'step' : undefined}
                  className={`arcade-btn px-3 py-1 rounded-full text-[11px] sm:text-xs font-display cursor-pointer transition-colors ${
                    item.active
                      ? 'bg-[#FFD500] text-[#090c24]'
                      : item.done
                        ? 'bg-[#7CFC00] text-[#090c24]'
                        : 'bg-[#1c225a] text-indigo-100'
                  }`}
                >
                  {item.done && !item.active ? '✓ ' : ''}
                  {item.label}
                </button>
                {idx < items.length - 1 && (
                  <span className="text-indigo-400/60 font-bold select-none" aria-hidden="true">
                    •
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Progress Bar */}
        <div className="flex items-center gap-2 min-w-[170px] sm:min-w-[220px]">
          <div
            role="progressbar"
            aria-label="Tournament completion progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            className="flex-1 h-3.5 rounded-full bg-[#090c24] border-2 border-indigo-400/35 overflow-hidden p-0.5"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#1E90FF] via-[#7CFC00] to-[#FFD500] transition-[width] duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="font-display text-xs text-[#FFD500] tabular-nums w-10 text-right">
            {pct}%
          </span>
        </div>
      </div>
    </nav>
  );
};
