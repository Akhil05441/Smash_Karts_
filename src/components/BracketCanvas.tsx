import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Maximize2, Move, ZoomIn, ZoomOut } from 'lucide-react';
import { getTournamentProgress } from '../lib/bracket';
import {
  BRACKET_CONNECTORS,
  CENTER_COL_WIDTH,
  CENTER_COL_X,
  FINAL_LEAGUE_Y,
  MATCH_RECTS,
  R3_TO_LEAGUE_LINES,
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from '../lib/bracketLayout';
import { useReducedMotionPref } from '../hooks/useReducedMotionPref';
import { useTournamentStore } from '../store/tournamentStore';
import { FinalLeaguePanel } from './FinalLeaguePanel';
import { KartIcon } from './KartIcon';
import { MatchNode } from './MatchNode';
import type { PanZoomTransform } from '../hooks/usePanZoom';

interface BracketCanvasProps {
  panZoom: {
    containerRef: React.RefObject<HTMLDivElement | null>;
    transform: PanZoomTransform;
    isDragging: boolean;
    fitToContainer: () => void;
    zoomIn: () => void;
    zoomOut: () => void;
    handlers: {
      onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
      onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
      onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
      onPointerCancel: (e: React.PointerEvent<HTMLDivElement>) => void;
    };
  };
}

export const BracketCanvas: React.FC<BracketCanvasProps> = ({ panZoom }) => {
  const teams = useTournamentStore((s) => s.teams);
  const matches = useTournamentStore((s) => s.matches);
  const reducedMotion = useReducedMotionPref();

  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const matchMap = useMemo(() => new Map(matches.map((m) => [m.id, m])), [matches]);
  const progress = useMemo(() => getTournamentProgress(matches, teams), [matches, teams]);

  // Track round completion transitions to fire a "compress kart race" burst along the tracks
  const prevDoneRef = useRef({
    r1: progress.r1Done,
    r2: progress.r2Done,
    r3: progress.r3Done,
  });
  const [compressBurstRound, setCompressBurstRound] = useState<1 | 2 | 3 | null>(null);

  useEffect(() => {
    const prev = prevDoneRef.current;
    if (!reducedMotion) {
      if (!prev.r1 && progress.r1Done) {
        setCompressBurstRound(1);
        const id = setTimeout(() => setCompressBurstRound(null), 1350);
        prevDoneRef.current = { r1: progress.r1Done, r2: progress.r2Done, r3: progress.r3Done };
        return () => clearTimeout(id);
      }
      if (!prev.r2 && progress.r2Done) {
        setCompressBurstRound(2);
        const id = setTimeout(() => setCompressBurstRound(null), 1350);
        prevDoneRef.current = { r1: progress.r1Done, r2: progress.r2Done, r3: progress.r3Done };
        return () => clearTimeout(id);
      }
      if (!prev.r3 && progress.r3Done) {
        setCompressBurstRound(3);
        const id = setTimeout(() => setCompressBurstRound(null), 1350);
        prevDoneRef.current = { r1: progress.r1Done, r2: progress.r2Done, r3: progress.r3Done };
        return () => clearTimeout(id);
      }
    }
    prevDoneRef.current = {
      r1: progress.r1Done,
      r2: progress.r2Done,
      r3: progress.r3Done,
    };
  }, [progress.r1Done, progress.r2Done, progress.r3Done, reducedMotion]);

  const r1LeftMatches = matches.filter((m) => m.round === 1 && m.side === 'left');
  const r1RightMatches = matches.filter((m) => m.round === 1 && m.side === 'right');
  const r2LeftMatches = matches.filter((m) => m.round === 2 && m.side === 'left');
  const r2RightMatches = matches.filter((m) => m.round === 2 && m.side === 'right');
  const r3Matches = matches.filter((m) => m.round === 3);

  const springCfg = reducedMotion
    ? { duration: 0.15 }
    : { type: 'spring' as const, stiffness: 220, damping: 24 };

  // Karts that sprint along SVG connector lines during compress burst
  const burstConnectors = useMemo(() => {
    if (!compressBurstRound) return [];
    if (compressBurstRound === 1) {
      return BRACKET_CONNECTORS.filter((c) => c.fromMatchId.startsWith('R1-'));
    }
    if (compressBurstRound === 2) {
      return BRACKET_CONNECTORS.filter((c) => c.fromMatchId.startsWith('R2-'));
    }
    return [];
  }, [compressBurstRound]);

  return (
    <div
      ref={panZoom.containerRef}
      {...panZoom.handlers}
      aria-label="Interactive tournament bracket canvas. Drag background to pan, scroll wheel to zoom."
      className={`relative w-full flex-1 min-h-0 overflow-hidden select-none touch-none ${
        panZoom.isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* Scaled & Panned Logical Stage */}
      <div
        style={{
          width: STAGE_WIDTH,
          height: STAGE_HEIGHT,
          transformOrigin: '0 0',
          transform: `translate3d(${panZoom.transform.x}px, ${panZoom.transform.y}px, 0) scale(${panZoom.transform.scale})`,
          willChange: 'transform',
        }}
        className="relative"
      >
        {/* Column Headers */}
        <div
          className="absolute top-3 left-[24px] w-[256px] text-center pointer-events-none"
          aria-hidden="true"
        >
          <span className="inline-block px-3 py-1 rounded-full bg-[#1E90FF] border-2 border-[#090c24] font-display text-xs text-white shadow">
            ROUND 1 · LEFT
          </span>
        </div>
        <div
          className="absolute top-3 left-[356px] w-[256px] text-center pointer-events-none"
          aria-hidden="true"
        >
          <span className="inline-block px-3 py-1 rounded-full bg-[#7B2FF7] border-2 border-[#090c24] font-display text-xs text-white shadow">
            ROUND 2 · LEFT
          </span>
        </div>
        <div
          className="absolute top-3 left-[690px] w-[720px] text-center pointer-events-none"
          aria-hidden="true"
        >
          <span className="inline-block px-4 py-1 rounded-full bg-gradient-to-r from-[#FF6B1A] via-[#FFD500] to-[#FF2D95] border-2 border-[#090c24] font-display text-xs text-[#090c24] shadow">
            ROUND 3 SHOWDOWNS · CENTER ARENA
          </span>
        </div>
        <div
          className="absolute top-3 left-[1488px] w-[256px] text-center pointer-events-none"
          aria-hidden="true"
        >
          <span className="inline-block px-3 py-1 rounded-full bg-[#7B2FF7] border-2 border-[#090c24] font-display text-xs text-white shadow">
            ROUND 2 · RIGHT
          </span>
        </div>
        <div
          className="absolute top-3 left-[1820px] w-[256px] text-center pointer-events-none"
          aria-hidden="true"
        >
          <span className="inline-block px-3 py-1 rounded-full bg-[#1E90FF] border-2 border-[#090c24] font-display text-xs text-white shadow">
            ROUND 1 · RIGHT
          </span>
        </div>

        {/* SVG Connector Track Layer */}
        <svg
          width={STAGE_WIDTH}
          height={STAGE_HEIGHT}
          viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}
          className="absolute inset-0 pointer-events-none overflow-visible"
          aria-hidden="true"
        >
          {BRACKET_CONNECTORS.map((conn) => {
            const fromMatch = matchMap.get(conn.fromMatchId);
            const winnerTeam = fromMatch?.winner ? teamMap.get(fromMatch.winner) : undefined;
            const isLit = Boolean(winnerTeam);

            return (
              <g key={conn.id}>
                {/* Road border under-track */}
                <path
                  d={conn.d}
                  fill="none"
                  stroke="#090c24"
                  strokeWidth={isLit ? 10 : 7}
                  strokeLinecap="round"
                  opacity={0.75}
                />
                {/* Dashed track or team-colored glowing track */}
                <path
                  d={conn.d}
                  fill="none"
                  stroke={isLit ? winnerTeam!.color : 'rgba(148, 163, 255, 0.36)'}
                  strokeWidth={isLit ? 5 : 3.5}
                  strokeLinecap="round"
                  className={isLit ? undefined : 'track-dash track-dash-animated'}
                  style={
                    isLit
                      ? { filter: `drop-shadow(0 0 8px ${winnerTeam!.color})` }
                      : undefined
                  }
                />
                {/* Moving spark / mini racer along lit winner path */}
                {isLit && !reducedMotion && (
                  <circle
                    r="5"
                    fill="#FFD500"
                    stroke="#090c24"
                    strokeWidth="2"
                  >
                    <animateMotion dur="2.2s" repeatCount="indefinite" path={conn.d} />
                  </circle>
                )}
              </g>
            );
          })}

          {/* R3 -> Final League Connector Lines */}
          {R3_TO_LEAGUE_LINES.map((line) => {
            const fromMatch = matchMap.get(line.fromMatchId);
            const winnerTeam = fromMatch?.winner ? teamMap.get(fromMatch.winner) : undefined;
            const isLit = Boolean(winnerTeam);
            return (
              <g key={line.id}>
                <path
                  d={line.d}
                  fill="none"
                  stroke="#090c24"
                  strokeWidth={isLit ? 9 : 6}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                <path
                  d={line.d}
                  fill="none"
                  stroke={isLit ? winnerTeam!.color : 'rgba(255, 213, 0, 0.35)'}
                  strokeWidth={isLit ? 4.5 : 3}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  className={isLit ? undefined : 'track-dash track-dash-animated'}
                />
                {isLit && !reducedMotion && (
                  <circle r="4.5" fill="#FFD500" stroke="#090c24" strokeWidth="1.8">
                    <animateMotion dur="1.9s" repeatCount="indefinite" path={line.d} />
                  </circle>
                )}
              </g>
            );
          })}
        </svg>

        {/* Compress Sprint Karts sliding physically along SVG track paths when a round finishes */}
        {!reducedMotion &&
          burstConnectors.map((conn) => {
            const fromMatch = matchMap.get(conn.fromMatchId);
            const winTeam = fromMatch?.winner ? teamMap.get(fromMatch.winner) : undefined;
            if (!winTeam) return null;
            const goingLeft = conn.fromMatchId.includes('-R');
            return (
              <motion.div
                key={`sprint-${conn.id}`}
                initial={{ offsetDistance: '0%', opacity: 1, scale: 0.9 }}
                animate={{ offsetDistance: '100%', opacity: [1, 1, 0], scale: [1.15, 1.25, 0.85] }}
                transition={{ duration: 1.15, ease: 'easeInOut' }}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  offsetPath: `path('${conn.d}')`,
                  offsetRotate: '0deg',
                  pointerEvents: 'none',
                  zIndex: 40,
                }}
              >
                <div className="-translate-x-1/2 -translate-y-1/2 drop-shadow-[0_4px_10px_rgba(255,213,0,0.85)]">
                  <KartIcon
                    color={winTeam.color}
                    accent={winTeam.accent}
                    size={36}
                    direction={goingLeft ? 'left' : 'right'}
                    spinning
                  />
                </div>
              </motion.div>
            );
          })}

        {/* Round 1 Left (Compresses inward & dims slightly when R1 completes) */}
        <motion.div
          animate={{
            scale: progress.r1Done ? 0.92 : 1,
            x: progress.r1Done && !reducedMotion ? 16 : 0,
            opacity: progress.r1Done ? 0.8 : 1,
          }}
          transition={springCfg}
          style={{ transformOrigin: '24px 610px', willChange: 'transform, opacity' }}
          className="absolute inset-0 pointer-events-none"
        >
          {r1LeftMatches.map((m) => {
            const rect = MATCH_RECTS[m.id];
            return (
              <div
                key={m.id}
                style={{
                  position: 'absolute',
                  left: rect.x,
                  top: rect.y,
                  width: rect.w,
                  height: rect.h,
                }}
                className="pointer-events-auto"
              >
                <MatchNode match={m} orientation="vertical" teamDirection="right" />
              </div>
            );
          })}
        </motion.div>

        {/* Round 1 Right */}
        <motion.div
          animate={{
            scale: progress.r1Done ? 0.92 : 1,
            x: progress.r1Done && !reducedMotion ? -16 : 0,
            opacity: progress.r1Done ? 0.8 : 1,
          }}
          transition={springCfg}
          style={{ transformOrigin: '2076px 610px', willChange: 'transform, opacity' }}
          className="absolute inset-0 pointer-events-none"
        >
          {r1RightMatches.map((m) => {
            const rect = MATCH_RECTS[m.id];
            return (
              <div
                key={m.id}
                style={{
                  position: 'absolute',
                  left: rect.x,
                  top: rect.y,
                  width: rect.w,
                  height: rect.h,
                }}
                className="pointer-events-auto"
              >
                <MatchNode match={m} orientation="vertical" teamDirection="left" />
              </div>
            );
          })}
        </motion.div>

        {/* Round 2 Left */}
        <motion.div
          animate={{
            scale: progress.r2Done ? 0.93 : 1,
            x: progress.r2Done && !reducedMotion ? 14 : 0,
            opacity: progress.r2Done ? 0.84 : 1,
          }}
          transition={springCfg}
          style={{ transformOrigin: '484px 610px', willChange: 'transform, opacity' }}
          className="absolute inset-0 pointer-events-none"
        >
          {r2LeftMatches.map((m) => {
            const rect = MATCH_RECTS[m.id];
            return (
              <div
                key={m.id}
                style={{
                  position: 'absolute',
                  left: rect.x,
                  top: rect.y,
                  width: rect.w,
                  height: rect.h,
                }}
                className="pointer-events-auto"
              >
                <MatchNode match={m} orientation="vertical" teamDirection="right" />
              </div>
            );
          })}
        </motion.div>

        {/* Round 2 Right */}
        <motion.div
          animate={{
            scale: progress.r2Done ? 0.93 : 1,
            x: progress.r2Done && !reducedMotion ? -14 : 0,
            opacity: progress.r2Done ? 0.84 : 1,
          }}
          transition={springCfg}
          style={{ transformOrigin: '1616px 610px', willChange: 'transform, opacity' }}
          className="absolute inset-0 pointer-events-none"
        >
          {r2RightMatches.map((m) => {
            const rect = MATCH_RECTS[m.id];
            return (
              <div
                key={m.id}
                style={{
                  position: 'absolute',
                  left: rect.x,
                  top: rect.y,
                  width: rect.w,
                  height: rect.h,
                }}
                className="pointer-events-auto"
              >
                <MatchNode match={m} orientation="vertical" teamDirection="left" />
              </div>
            );
          })}
        </motion.div>

        {/* Round 3 Center Showdowns */}
        <motion.div
          animate={{
            scale: progress.r3Done ? 0.96 : 1,
            opacity: progress.r3Done ? 0.88 : 1,
          }}
          transition={springCfg}
          style={{ transformOrigin: '1050px 190px', willChange: 'transform, opacity' }}
          className="absolute inset-0 pointer-events-none"
        >
          {r3Matches.map((m) => {
            const rect = MATCH_RECTS[m.id];
            return (
              <div
                key={m.id}
                style={{
                  position: 'absolute',
                  left: rect.x,
                  top: rect.y,
                  width: rect.w,
                  height: rect.h,
                }}
                className="pointer-events-auto"
              >
                <MatchNode match={m} orientation="horizontal" compact />
              </div>
            );
          })}
        </motion.div>

        {/* Center Final League ("Last 3") + Sudden Death + Trophy Panel */}
        <div
          style={{
            position: 'absolute',
            left: CENTER_COL_X,
            top: FINAL_LEAGUE_Y,
            width: CENTER_COL_WIDTH,
          }}
          data-no-pan="true"
        >
          <FinalLeaguePanel compact />
        </div>
      </div>

      {/* Floating Bottom-Right Pan / Zoom HUD */}
      <div
        data-no-pan="true"
        className="absolute bottom-4 right-4 z-30 flex items-center gap-1.5 rounded-2xl border-[3px] border-[#090c24] bg-[#12163b]/95 px-2.5 py-1.5 shadow-xl"
      >
        <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-200/80 pr-2 border-r border-indigo-400/25">
          <Move className="w-3.5 h-3.5" aria-hidden="true" />
          Drag to pan · Scroll to zoom
        </span>
        <button
          type="button"
          onClick={panZoom.zoomOut}
          aria-label="Zoom out bracket"
          className="arcade-btn w-8 h-8 rounded-xl bg-[#1E90FF] text-white flex items-center justify-center cursor-pointer"
        >
          <ZoomOut className="w-4 h-4" aria-hidden="true" />
        </button>
        <span className="min-w-[44px] text-center font-display text-xs text-[#FFD500] tabular-nums">
          {Math.round(panZoom.transform.scale * 100)}%
        </span>
        <button
          type="button"
          onClick={panZoom.zoomIn}
          aria-label="Zoom in bracket"
          className="arcade-btn w-8 h-8 rounded-xl bg-[#1E90FF] text-white flex items-center justify-center cursor-pointer"
        >
          <ZoomIn className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={panZoom.fitToContainer}
          aria-label="Fit entire bracket to screen"
          className="arcade-btn px-2.5 h-8 rounded-xl bg-[#7B2FF7] text-white font-arcade text-xs font-bold flex items-center gap-1 cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
          Fit
        </button>
      </div>
    </div>
  );
};
