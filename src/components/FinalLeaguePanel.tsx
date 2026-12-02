import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Trophy, Zap } from 'lucide-react';
import { calculateStandings, detectLeagueTie, getFinalPodium } from '../lib/bracket';
import { useReducedMotionPref } from '../hooks/useReducedMotionPref';
import { useTournamentStore } from '../store/tournamentStore';
import { KartIcon } from './KartIcon';
import { MatchNode } from './MatchNode';

interface FinalLeaguePanelProps {
  compact?: boolean;
}

export const FinalLeaguePanel: React.FC<FinalLeaguePanelProps> = ({ compact = false }) => {
  const teams = useTournamentStore((s) => s.teams);
  const matches = useTournamentStore((s) => s.matches);
  const leagueMode = useTournamentStore((s) => s.leagueMode);
  const openChampionScene = useTournamentStore((s) => s.openChampionScene);
  const reducedMotion = useReducedMotionPref();

  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const standings = calculateStandings(matches, teams);
  const tie = detectLeagueTie(matches, teams);
  const podium = getFinalPodium(matches, teams);

  const leagueMatches = matches.filter((m) => m.round === 'league');
  const eliminatorMatches = matches.filter((m) => m.round === 'eliminator');

  return (
    <section
      aria-labelledby="final-league-heading"
      className="arcade-panel rounded-3xl bg-gradient-to-b from-[#1e1554] via-[#15113d] to-[#0f1030] p-3.5 sm:p-4 text-white"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FFD500] to-[#FF6B1A] border-[3px] border-[#090c24] flex items-center justify-center shadow">
            <Trophy className="w-5 h-5 text-[#090c24]" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="final-league-heading"
              className="font-display text-sm sm:text-base text-[#FFD500] tracking-wide leading-tight"
            >
              FINAL LEAGUE · LAST 3
            </h2>
            <p className="text-[11px] font-semibold text-indigo-200/80">
              {leagueMode === 'single' ? 'Round-Robin (3 Matches)' : 'Double Round-Robin (6 Matches)'} · Win = 3 pts, Loss = 0
            </p>
          </div>
        </div>

        {podium && (
          <button
            type="button"
            onClick={openChampionScene}
            className="arcade-btn px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#FFD500] to-[#FF9F1A] text-[#090c24] font-display text-xs cursor-pointer"
          >
            🏆 View Podium
          </button>
        )}
      </div>

      {/* Live Points Table */}
      <div className="rounded-2xl border-[3px] border-[#090c24] bg-[#0b0e2a]/90 overflow-x-auto mb-3">
        <table className="w-full text-left border-collapse">
          <caption className="visually-hidden">
            Final League Last 3 live standings table
          </caption>
          <thead>
            <tr className="bg-[#1b1f55] text-[11px] font-extrabold uppercase tracking-wider text-indigo-200 border-b-2 border-[#090c24]">
              <th scope="col" className="py-2 px-2.5">Rank</th>
              <th scope="col" className="py-2 px-2.5">Team</th>
              <th scope="col" className="py-2 px-2 text-center">Played</th>
              <th scope="col" className="py-2 px-2 text-center">Won</th>
              <th scope="col" className="py-2 px-2 text-center">Lost</th>
              <th scope="col" className="py-2 px-2.5 text-right">Points</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-indigo-500/20 text-xs sm:text-sm">
            {standings.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-4 px-3 text-center text-indigo-200/60 font-arcade">
                  Awaiting the 3 Round 3 Showdown winners...
                </td>
              </tr>
            ) : (
              standings.map((row) => {
                const t = teamMap.get(row.teamId);
                const isChamp = podium?.first.id === row.teamId;
                return (
                  <tr
                    key={row.teamId}
                    className={`${
                      isChamp
                        ? 'bg-[#FFD500]/15'
                        : row.isTied && tie.type !== 'none'
                          ? 'bg-[#FF3B30]/15'
                          : 'hover:bg-white/5'
                    }`}
                  >
                    <td className="py-2 px-2.5 font-display text-xs">
                      <span
                        className={`inline-flex items-center justify-center min-w-[26px] h-6 px-1.5 rounded-lg border-2 border-[#090c24] ${
                          row.rank === 1
                            ? 'bg-[#FFD500] text-[#090c24]'
                            : row.rank === 2
                              ? 'bg-slate-200 text-[#090c24]'
                              : 'bg-amber-700 text-white'
                        }`}
                      >
                        {row.isTied && tie.type !== 'none' ? `T${row.rank}` : row.rank}
                      </span>
                    </td>
                    <td className="py-2 px-2.5">
                      <div className="flex items-center gap-1.5">
                        {t && (
                          <>
                            <KartIcon color={t.color} accent={t.accent} size={22} />
                            <span aria-hidden="true">{t.emoji}</span>
                          </>
                        )}
                        <span className="font-arcade font-bold text-white truncate max-w-[130px] sm:max-w-none">
                          {row.teamName}
                        </span>
                        {isChamp && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#FFD500] text-[#090c24] font-extrabold">
                            CHAMP
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2 px-2 text-center tabular-nums font-semibold text-indigo-100">
                      {row.played}
                    </td>
                    <td className="py-2 px-2 text-center tabular-nums font-bold text-[#7CFC00]">
                      {row.won}
                    </td>
                    <td className="py-2 px-2 text-center tabular-nums font-semibold text-rose-300">
                      {row.lost}
                    </td>
                    <td className="py-2 px-2.5 text-right tabular-nums font-display text-sm text-[#FFD500]">
                      {row.points}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Automatic SUDDEN DEATH Eliminator Banner + Match Blocks */}
      <AnimatePresence>
        {eliminatorMatches.length > 0 && (
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: -8 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 20 }}
            className="mb-3 space-y-2.5"
          >
            <div
              role="status"
              className="rounded-2xl border-[3px] border-[#090c24] bg-gradient-to-r from-[#FF3B30] via-[#FF6B1A] to-[#FF2D95] px-3 py-2 shadow-[0_0_24px_rgba(255,59,48,0.6),0_4px_0_#090c24] flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-[#FFD500] fill-[#FFD500] shrink-0" aria-hidden="true" />
                <div>
                  <div className="font-display text-sm sm:text-base text-white tracking-wider drop-shadow-[0_2px_0_#090c24]">
                    SUDDEN DEATH! ELIMINATOR ROUND
                  </div>
                  <p className="text-[11px] font-bold text-yellow-100">
                    {tie.type === '3-way'
                      ? '3-way points tie! Eliminator decides 1st, 2nd & 3rd place.'
                      : tie.type === '2-way-1st'
                        ? '2-way tie for 1st place! Winner takes the Grand Prix trophy.'
                        : '2-way tie for 2nd/3rd place! Winner secures Silver.'}
                  </p>
                </div>
              </div>
              <Zap className="w-5 h-5 text-[#FFD500] fill-[#FFD500] shrink-0" aria-hidden="true" />
            </div>

            {eliminatorMatches.map((em) => (
              <MatchNode key={em.id} match={em} orientation="horizontal" compact={compact} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Round-Robin Match Blocks */}
      <div className={`grid gap-2 ${leagueMode === 'double' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
        {leagueMatches.map((lm) => (
          <MatchNode key={lm.id} match={lm} orientation="horizontal" compact={compact} />
        ))}
      </div>
    </section>
  );
};
