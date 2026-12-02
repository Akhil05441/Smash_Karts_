import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Map as MapIcon, List } from 'lucide-react';
import { getTournamentProgress } from '../lib/bracket';
import { useTournamentStore } from '../store/tournamentStore';
import { FinalLeaguePanel } from './FinalLeaguePanel';
import { MatchNode } from './MatchNode';

export const MobileBracket: React.FC = () => {
  const teams = useTournamentStore((s) => s.teams);
  const matches = useTournamentStore((s) => s.matches);
  const openChampionScene = useTournamentStore((s) => s.openChampionScene);
  const progress = getTournamentProgress(matches, teams);

  const [viewMode, setViewMode] = useState<'stacked' | 'map'>('stacked');
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    r1: true,
    r2: true,
    r3: true,
    league: true,
  });

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const r1Left = matches.filter((m) => m.round === 1 && m.side === 'left');
  const r1Right = matches.filter((m) => m.round === 1 && m.side === 'right');
  const r2Left = matches.filter((m) => m.round === 2 && m.side === 'left');
  const r2Right = matches.filter((m) => m.round === 2 && m.side === 'right');
  const r3 = matches.filter((m) => m.round === 3);

  const countDone = (list: typeof matches) =>
    `${list.filter((m) => m.winner !== null).length}/${list.length}`;

  return (
    <div className="px-3 pb-12 pt-3 space-y-4">
      {/* Mobile View Mode Toggle */}
      <div className="flex items-center justify-between gap-2 bg-[#12163b]/90 p-2 rounded-2xl border-[3px] border-[#090c24]">
        <span className="text-xs font-arcade font-bold text-indigo-200 pl-1">
          Mobile View
        </span>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode('stacked')}
            aria-pressed={viewMode === 'stacked'}
            className={`arcade-btn px-3 py-1.5 rounded-xl text-xs font-arcade font-bold flex items-center gap-1 cursor-pointer ${
              viewMode === 'stacked'
                ? 'bg-[#FFD500] text-[#090c24]'
                : 'bg-[#1c2254] text-white'
            }`}
          >
            <List className="w-3.5 h-3.5" aria-hidden="true" />
            Stacked Rounds
          </button>
          <button
            type="button"
            onClick={() => setViewMode('map')}
            aria-pressed={viewMode === 'map'}
            className={`arcade-btn px-3 py-1.5 rounded-xl text-xs font-arcade font-bold flex items-center gap-1 cursor-pointer ${
              viewMode === 'map'
                ? 'bg-[#FFD500] text-[#090c24]'
                : 'bg-[#1c2254] text-white'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
            Bracket Scroll
          </button>
        </div>
      </div>

      {viewMode === 'map' ? (
        <div className="rounded-3xl border-[3px] border-[#090c24] bg-[#0d1033]/90 p-3 overflow-x-auto">
          <p className="text-xs text-indigo-200/80 mb-3 font-semibold">
            Swipe horizontally to traverse Left → Center → Right bracket columns.
          </p>
          <div className="min-w-[1320px] grid grid-cols-[235px_235px_420px_235px_235px] gap-4 items-start">
            <div className="space-y-3">
              <div className="text-center font-display text-xs text-[#1E90FF]">R1 LEFT</div>
              {r1Left.map((m) => (
                <div key={m.id} className="h-[136px]">
                  <MatchNode match={m} orientation="vertical" teamDirection="right" />
                </div>
              ))}
            </div>
            <div className="space-y-12 pt-14">
              <div className="text-center font-display text-xs text-[#A55EEA]">R2 LEFT</div>
              {r2Left.map((m) => (
                <div key={m.id} className="h-[136px]">
                  <MatchNode match={m} orientation="vertical" teamDirection="right" />
                </div>
              ))}
            </div>
            <div className="space-y-3">
              <div className="text-center font-display text-xs text-[#FFD500]">
                R3 SHOWDOWNS & FINAL LEAGUE
              </div>
              {r3.map((m) => (
                <MatchNode key={m.id} match={m} orientation="horizontal" compact />
              ))}
              <FinalLeaguePanel compact />
            </div>
            <div className="space-y-12 pt-14">
              <div className="text-center font-display text-xs text-[#A55EEA]">R2 RIGHT</div>
              {r2Right.map((m) => (
                <div key={m.id} className="h-[136px]">
                  <MatchNode match={m} orientation="vertical" teamDirection="left" />
                </div>
              ))}
            </div>
            <div className="space-y-3">
              <div className="text-center font-display text-xs text-[#1E90FF]">R1 RIGHT</div>
              {r1Right.map((m) => (
                <div key={m.id} className="h-[136px]">
                  <MatchNode match={m} orientation="vertical" teamDirection="left" />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Round 1 Collapsible */}
          <section id="mobile-round-1" className="arcade-panel rounded-2xl bg-[#131845] overflow-hidden">
            <h2>
              <button
                type="button"
                aria-expanded={openSections.r1}
                onClick={() => toggleSection('r1')}
                className="w-full px-3.5 py-3 flex items-center justify-between bg-[#1b225e] text-left cursor-pointer"
              >
                <span className="font-display text-sm text-[#1E90FF]">
                  ROUND 1 · OPENING KNOCKOUT ({countDone([...r1Left, ...r1Right])})
                </span>
                {openSections.r1 ? (
                  <ChevronDown className="w-5 h-5 text-white" aria-hidden="true" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-white" aria-hidden="true" />
                )}
              </button>
            </h2>
            {openSections.r1 && (
              <div className="p-3 space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  Left Bracket (Teams A–L)
                </div>
                {r1Left.map((m) => (
                  <MatchNode key={m.id} match={m} orientation="horizontal" compact />
                ))}
                <div className="pt-2 text-[11px] font-bold uppercase tracking-wider text-pink-300">
                  Right Bracket (Teams M–X)
                </div>
                {r1Right.map((m) => (
                  <MatchNode key={m.id} match={m} orientation="horizontal" compact />
                ))}
              </div>
            )}
          </section>

          {/* Round 2 Collapsible */}
          <section id="mobile-round-2" className="arcade-panel rounded-2xl bg-[#131845] overflow-hidden">
            <h2>
              <button
                type="button"
                aria-expanded={openSections.r2}
                onClick={() => toggleSection('r2')}
                className="w-full px-3.5 py-3 flex items-center justify-between bg-[#241c63] text-left cursor-pointer"
              >
                <span className="font-display text-sm text-[#c084fc]">
                  ROUND 2 · TOP 12 ({countDone([...r2Left, ...r2Right])})
                </span>
                {openSections.r2 ? (
                  <ChevronDown className="w-5 h-5 text-white" aria-hidden="true" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-white" aria-hidden="true" />
                )}
              </button>
            </h2>
            {openSections.r2 && (
              <div className="p-3 space-y-2.5">
                {[...r2Left, ...r2Right].map((m) => (
                  <MatchNode key={m.id} match={m} orientation="horizontal" compact />
                ))}
              </div>
            )}
          </section>

          {/* Round 3 Collapsible */}
          <section id="mobile-round-3" className="arcade-panel rounded-2xl bg-[#131845] overflow-hidden">
            <h2>
              <button
                type="button"
                aria-expanded={openSections.r3}
                onClick={() => toggleSection('r3')}
                className="w-full px-3.5 py-3 flex items-center justify-between bg-[#311a5c] text-left cursor-pointer"
              >
                <span className="font-display text-sm text-[#FF6B1A]">
                  ROUND 3 · LEFT VS RIGHT ({countDone(r3)})
                </span>
                {openSections.r3 ? (
                  <ChevronDown className="w-5 h-5 text-white" aria-hidden="true" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-white" aria-hidden="true" />
                )}
              </button>
            </h2>
            {openSections.r3 && (
              <div className="p-3 space-y-2.5">
                {r3.map((m) => (
                  <MatchNode key={m.id} match={m} orientation="horizontal" compact />
                ))}
              </div>
            )}
          </section>

          {/* Final League + Sudden Death */}
          <div id="mobile-round-league">
            <FinalLeaguePanel compact />
          </div>

          {progress.podium && (
            <button
              type="button"
              onClick={openChampionScene}
              className="arcade-btn w-full py-3 rounded-2xl bg-gradient-to-r from-[#FFD500] to-[#FF6B1A] text-[#090c24] font-display text-base cursor-pointer"
            >
              🏆 OPEN CHAMPION PODIUM: {progress.podium.first.name}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
