import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Camera, Crown, Flame, Lock, Pencil, Sparkles } from 'lucide-react';
import { KartIcon } from './KartIcon';
import { useScreenshotUrl } from '../hooks/useScreenshotUrl';
import { useReducedMotionPref } from '../hooks/useReducedMotionPref';
import { useTournamentStore } from '../store/tournamentStore';
import type { Match, Team } from '../types/tournament';

interface MatchNodeProps {
  match: Match;
  orientation: 'vertical' | 'horizontal';
  teamDirection?: 'right' | 'left';
  compact?: boolean;
}

interface TeamSlotBoxProps {
  team: Team | null;
  scoreValue?: string;
  isWinner: boolean;
  isLoser: boolean;
  justExploded: boolean;
  kartDirection: 'right' | 'left';
  reducedMotion: boolean;
  adminMode: boolean;
  isReady: boolean;
  onQuickEdit: () => void;
  compact?: boolean;
}

const SMASH_PARTICLES = [
  { x: -24, y: -22, rot: -25, color: '#FFD500', symbol: '★' },
  { x: 26, y: -20, rot: 28, color: '#FF6B1A', symbol: '💥' },
  { x: -28, y: 18, rot: -45, color: '#FF2D95', symbol: '✦' },
  { x: 24, y: 20, rot: 35, color: '#7CFC00', symbol: '★' },
];

const TeamSlotBox: React.FC<TeamSlotBoxProps> = ({
  team,
  scoreValue,
  isWinner,
  isLoser,
  justExploded,
  kartDirection,
  reducedMotion,
  adminMode,
  isReady,
  onQuickEdit,
  compact = false,
}) => {
  const heightCls = compact ? 'h-[40px]' : 'h-[44px]';

  if (!team) {
    return (
      <div
        className={`${heightCls} w-full rounded-xl border-2 border-dashed border-indigo-400/35 bg-slate-950/55 px-2.5 flex items-center justify-between text-xs text-indigo-200/50 select-none`}
      >
        <span className="font-arcade tracking-wide">Waiting Winner...</span>
        <Lock className="w-3.5 h-3.5 opacity-45" aria-hidden="true" />
      </div>
    );
  }

  return (
    <motion.div
      layout={!reducedMotion}
      animate={
        reducedMotion
          ? { opacity: isLoser ? 0.56 : 1 }
          : isLoser
            ? {
                rotate: kartDirection === 'right' ? -2.8 : 2.8,
                scale: 0.96,
                opacity: 0.56,
              }
            : isWinner
              ? {
                  rotate: 0,
                  scale: 1.02,
                  opacity: 1,
                }
              : { rotate: 0, scale: 1, opacity: 1 }
      }
      transition={{ type: 'spring', stiffness: 380, damping: 24 }}
      onClick={isReady && adminMode ? onQuickEdit : undefined}
      role={isReady && adminMode ? 'button' : undefined}
      tabIndex={isReady && adminMode ? 0 : undefined}
      onKeyDown={(e) => {
        if (isReady && adminMode && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onQuickEdit();
        }
      }}
      aria-label={`${team.name}${isWinner ? ', Winner' : ''}${isLoser ? ', Eliminated' : ''}${scoreValue ? `, Score ${scoreValue}` : ''}`}
      className={`relative ${heightCls} w-full min-w-0 rounded-xl border-[3px] border-[#090c24] px-1.5 flex items-center gap-1 overflow-visible transition-colors ${
        isWinner
          ? 'bg-gradient-to-r from-[#221c5e] via-[#2c257a] to-[#3c2d8f] ring-2 ring-[#FFD500] shadow-[0_0_18px_rgba(255,213,0,0.45),0_4px_0_#090c24]'
          : isLoser
            ? 'bg-slate-800/80 grayscale-[75%] shadow-[0_2px_0_#090c24]'
            : 'bg-[#1b1f4d] hover:bg-[#242a66] shadow-[0_4px_0_#090c24] wobble-hover'
      } ${isReady && adminMode ? 'cursor-pointer' : ''}`}
    >
      {/* Team Color Strip */}
      <span
        className="w-2.5 self-stretch my-1 rounded-full border border-[#090c24] shrink-0"
        style={{ backgroundColor: team.color }}
        aria-hidden="true"
      />

      {/* Kart + Emoji */}
      <div className="flex items-center gap-0.5 shrink-0">
        <KartIcon
          color={team.color}
          accent={team.accent}
          size={compact ? 21 : 24}
          direction={kartDirection}
          spinning={!isLoser && !reducedMotion && isWinner}
        />
        <span className="text-xs sm:text-sm leading-none select-none" aria-hidden="true">
          {team.emoji}
        </span>
      </div>

      {/* Team Name */}
      <span
        className={`font-arcade font-bold text-xs truncate flex-1 min-w-0 ${
          isLoser ? 'text-slate-300 line-through decoration-rose-400/70' : 'text-white'
        }`}
        title={team.name}
      >
        {team.name}
      </span>

      {/* Optional Score */}
      {scoreValue !== undefined && scoreValue !== '' && (
        <span className="px-1.5 py-0.5 rounded-md bg-[#0b0e29] border border-indigo-400/40 text-[10px] font-bold text-[#FFD500] tabular-nums shrink-0">
          {scoreValue}
        </span>
      )}

      {/* WIN Crown Badge */}
      {isWinner && (
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#FFD500] text-[#090c24] border-2 border-[#090c24] text-[9px] font-extrabold uppercase tracking-wide shadow-sm shrink-0">
          <Crown className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
          WIN
        </span>
      )}

      {/* Smash Kart Explosion Particle Burst on newly defeated kart */}
      <AnimatePresence>
        {justExploded && !reducedMotion && (
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center z-30"
            aria-hidden="true"
          >
            {SMASH_PARTICLES.map((p, idx) => (
              <motion.span
                key={idx}
                initial={{ opacity: 1, scale: 0.4, x: 0, y: 0, rotate: 0 }}
                animate={{
                  opacity: [1, 1, 0],
                  scale: [0.5, 1.35, 0.7],
                  x: p.x,
                  y: p.y,
                  rotate: p.rot,
                }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.65, ease: 'easeOut' }}
                className="absolute text-base font-bold drop-shadow"
                style={{ color: p.color }}
              >
                {p.symbol}
              </motion.span>
            ))}
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export const MatchNode: React.FC<MatchNodeProps> = ({
  match,
  orientation,
  teamDirection = 'right',
  compact = false,
}) => {
  const teams = useTournamentStore((s) => s.teams);
  const adminMode = useTournamentStore((s) => s.adminMode);
  const openMatchModal = useTournamentStore((s) => s.openMatchModal);
  const openLightboxModal = useTournamentStore((s) => s.openLightboxModal);
  const openAuthModal = useTournamentStore((s) => s.openAuthModal);
  const lastBurstInfo = useTournamentStore((s) => s.lastBurstInfo);

  const reducedMotion = useReducedMotionPref();
  const screenshotUrl = useScreenshotUrl(match.screenshotId);
  const [hoverPreview, setHoverPreview] = useState(false);
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const lastCelebratedTsRef = useRef<number>(0);

  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const teamA = match.teamA ? (teamMap.get(match.teamA) ?? null) : null;
  const teamB = match.teamB ? (teamMap.get(match.teamB) ?? null) : null;
  const teamC = match.teamC ? (teamMap.get(match.teamC) ?? null) : null;

  const isThreeWay = Boolean(teamC || match.eliminatorStage === '3-way');
  const isReady = Boolean(teamA && teamB && (!isThreeWay || teamC));
  const isEliminator = match.round === 'eliminator';
  const hasScreenshot = Boolean(match.screenshotId && screenshotUrl);

  const isNewlyBurst =
    lastBurstInfo?.matchId === match.id &&
    Date.now() - lastBurstInfo.timestamp < 1400;

  // Trigger localized confetti burst on winner save
  useEffect(() => {
    if (
      !reducedMotion &&
      lastBurstInfo?.matchId === match.id &&
      lastBurstInfo.timestamp !== lastCelebratedTsRef.current &&
      Date.now() - lastBurstInfo.timestamp < 1400 &&
      nodeRef.current
    ) {
      lastCelebratedTsRef.current = lastBurstInfo.timestamp;
      const rect = nodeRef.current.getBoundingClientRect();
      const originX = (rect.left + rect.width / 2) / window.innerWidth;
      const originY = (rect.top + rect.height / 2) / window.innerHeight;
      const winTeam = teamMap.get(lastBurstInfo.winnerId);
      void confetti({
        particleCount: 28,
        spread: 58,
        startVelocity: 24,
        ticks: 90,
        origin: {
          x: Math.max(0.05, Math.min(0.95, originX)),
          y: Math.max(0.05, Math.min(0.95, originY)),
        },
        colors: winTeam
          ? [winTeam.color, '#FFD500', '#FFFFFF']
          : ['#FFD500', '#7CFC00', '#1E90FF'],
        disableForReducedMotion: true,
      });
    }
  }, [lastBurstInfo, match.id, reducedMotion]);

  const winnerColor = match.winner ? teamMap.get(match.winner)?.color : undefined;

  const handleMidpointClick = () => {
    if (!isReady) return;
    if (hasScreenshot) {
      openLightboxModal(match.id);
    } else if (adminMode) {
      openMatchModal(match.id);
    } else {
      openAuthModal('Player View is read-only. Only the Admin can upload screenshots or set match results.');
    }
  };

  // Icon State: 'pending' | 'tiebreaker' | 'uploaded' | 'empty'
  const iconState = !isReady
    ? 'pending'
    : hasScreenshot
      ? 'uploaded'
      : isEliminator
        ? 'tiebreaker'
        : 'empty';

  const midpointAriaLabel = !isReady
    ? `${match.label}: waiting for earlier round winners`
    : hasScreenshot
      ? `${match.label}: view uploaded winning screenshot`
      : adminMode
        ? `Record match result and screenshot for ${match.label}`
        : `${match.label}: awaiting Admin result (read-only for players)`;

  // Midpoint interactive badge component
  const renderMidpointButton = () => (
    <div
      className="relative flex items-center justify-center z-20"
      data-no-pan="true"
      onMouseEnter={() => hasScreenshot && setHoverPreview(true)}
      onMouseLeave={() => setHoverPreview(false)}
    >
      <button
        type="button"
        onClick={handleMidpointClick}
        disabled={!isReady}
        aria-label={midpointAriaLabel}
        title={midpointAriaLabel}
        className={`relative w-10 h-10 rounded-full border-[3px] border-[#090c24] flex items-center justify-center transition-transform cursor-pointer focus-visible:outline-none ${
          iconState === 'pending'
            ? 'bg-slate-700/85 text-slate-300 cursor-not-allowed opacity-70'
            : iconState === 'uploaded'
              ? 'bg-slate-900 ring-4 ring-[#7CFC00] shadow-[0_0_16px_rgba(124,252,0,0.75),0_4px_0_#090c24] hover:scale-110 overflow-hidden'
              : !adminMode
                ? 'bg-[#22285a] text-indigo-200/90 shadow-[0_4px_0_#090c24] hover:scale-105'
                : iconState === 'tiebreaker'
                  ? 'bg-gradient-to-br from-[#FF3B30] to-[#FF6B1A] text-white ring-4 ring-[#FF3B30]/60 shadow-[0_0_18px_rgba(255,59,48,0.85),0_4px_0_#090c24] hover:scale-110 pulse-ring'
                  : 'bg-gradient-to-br from-[#FFD500] to-[#FF6B1A] text-[#090c24] shadow-[0_4px_0_#090c24] hover:scale-110 pulse-ring'
        }`}
      >
        {iconState === 'pending' && <Lock className="w-4 h-4" aria-hidden="true" />}
        {iconState === 'empty' &&
          (adminMode ? (
            match.winner ? (
              <Camera className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            ) : (
              <span className="text-base leading-none" aria-hidden="true">
                🏁
              </span>
            )
          ) : (
            <Lock className="w-4 h-4 text-indigo-200" aria-hidden="true" />
          ))}
        {iconState === 'tiebreaker' && (
          <Flame className="w-5 h-5 fill-yellow-300 text-yellow-200" aria-hidden="true" />
        )}
        {iconState === 'uploaded' && screenshotUrl && (
          <img
            src={screenshotUrl}
            alt={`Winning screenshot thumbnail for ${match.label}`}
            className="w-full h-full object-cover"
          />
        )}
      </button>

      {/* Quick Edit pencil pill: ONLY visible to Admin */}
      {adminMode && isReady && (hasScreenshot || match.winner) && (
        <button
          type="button"
          onClick={() => openMatchModal(match.id)}
          aria-label={`Edit result for ${match.label}`}
          title="Edit Match Result"
          className="absolute -right-2.5 -bottom-1.5 w-6 h-6 rounded-full bg-[#1E90FF] text-white border-2 border-[#090c24] flex items-center justify-center shadow hover:scale-110 transition-transform cursor-pointer"
        >
          <Pencil className="w-3 h-3" aria-hidden="true" />
        </button>
      )}

      {/* Hover Thumbnail Preview Card */}
      {hoverPreview && hasScreenshot && screenshotUrl && (
        <div
          role="tooltip"
          className="pointer-events-none absolute bottom-full mb-2.5 left-1/2 -translate-x-1/2 w-52 rounded-xl border-[3px] border-[#090c24] bg-[#12163b] p-2 shadow-2xl z-50"
        >
          <img
            src={screenshotUrl}
            alt=""
            className="w-full h-28 object-cover rounded-lg border border-white/15"
          />
          <div className="mt-1.5 flex items-center justify-between text-[11px] font-arcade text-indigo-100">
            <span className="truncate">{match.label}</span>
            <span className="text-[#7CFC00] font-bold">Click to zoom</span>
          </div>
        </div>
      )}
    </div>
  );

  // 3-Way Sudden Death Match Block
  if (isThreeWay) {
    const tList: Array<{ team: Team | null; key: 'teamA' | 'teamB' | 'teamC'; score?: string }> = [
      { team: teamA, key: 'teamA', score: match.score?.teamA },
      { team: teamB, key: 'teamB', score: match.score?.teamB },
      { team: teamC ?? null, key: 'teamC', score: match.score?.teamC },
    ];
    return (
      <div
        ref={nodeRef}
        data-match-id={match.id}
        className="relative rounded-2xl border-[3px] border-[#FF3B30] bg-gradient-to-br from-[#2d1138] via-[#1c103b] to-[#29132d] p-3 shadow-[0_0_24px_rgba(255,59,48,0.4),0_6px_0_#090c24]"
      >
        <div className="flex items-center justify-between mb-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-display text-[#FFD500] tracking-wider uppercase">
            <Flame className="w-4 h-4 text-[#FF3B30] fill-[#FF6B1A]" aria-hidden="true" />
            {match.label}
          </span>
          {renderMidpointButton()}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {tList.map(({ team, key, score }) => {
            const isWin = Boolean(team && match.winner === team.id);
            const isSec = Boolean(team && match.runnerUp === team.id);
            const isLose = Boolean(team && match.winner && !isWin && !isSec);
            return (
              <div key={key} className="relative">
                {isSec && (
                  <span className="absolute -top-2 right-2 z-20 px-1.5 py-0.2 rounded-full bg-slate-200 text-[#090c24] border border-[#090c24] text-[9px] font-extrabold">
                    2ND
                  </span>
                )}
                <TeamSlotBox
                  team={team}
                  scoreValue={score}
                  isWinner={isWin}
                  isLoser={isLose}
                  justExploded={Boolean(isNewlyBurst && isLose)}
                  kartDirection="right"
                  reducedMotion={reducedMotion}
                  adminMode={adminMode}
                  isReady={isReady}
                  onQuickEdit={() => openMatchModal(match.id)}
                  compact
                />
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Vertical ER Match Block (Round 1 & Round 2 on Left/Right edges)
  if (orientation === 'vertical') {
    const aWon = Boolean(teamA && match.winner === teamA.id);
    const bWon = Boolean(teamB && match.winner === teamB.id);
    const aLost = Boolean(teamA && match.winner && !aWon);
    const bLost = Boolean(teamB && match.winner && !bWon);

    return (
      <div
        ref={nodeRef}
        data-match-id={match.id}
        className="relative w-full h-full flex flex-col justify-between"
      >
        {/* Top Team Box */}
        <div className="relative z-10">
          <TeamSlotBox
            team={teamA}
            scoreValue={match.score?.teamA}
            isWinner={aWon}
            isLoser={aLost}
            justExploded={Boolean(isNewlyBurst && aLost)}
            kartDirection={teamDirection}
            reducedMotion={reducedMotion}
            adminMode={adminMode}
            isReady={isReady}
            onQuickEdit={() => openMatchModal(match.id)}
          />
        </div>

        {/* ER SVG Connector Line + Midpoint Interactive Icon */}
        <div className="relative h-[48px] flex items-center justify-center">
          <svg
            className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
            viewBox="0 0 256 48"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* Base ER connector line */}
            <path
              d="M 128 0 L 128 48"
              stroke="rgba(148, 163, 255, 0.4)"
              strokeWidth="4"
              strokeLinecap="round"
              className={`track-dash ${isReady ? 'track-dash-animated' : ''}`}
            />
            {/* Highlighted winner half */}
            {aWon && winnerColor && (
              <path
                d="M 128 0 L 128 24"
                stroke={winnerColor}
                strokeWidth="5"
                strokeLinecap="round"
                style={{ filter: `drop-shadow(0 0 6px ${winnerColor})` }}
              />
            )}
            {bWon && winnerColor && (
              <path
                d="M 128 48 L 128 24"
                stroke={winnerColor}
                strokeWidth="5"
                strokeLinecap="round"
                style={{ filter: `drop-shadow(0 0 6px ${winnerColor})` }}
              />
            )}
            {/* Tiny traveling spark/kart dot along the connector when ready */}
            {isReady && !reducedMotion && (
              <circle r="3.5" fill={winnerColor ?? '#FFD500'}>
                <animateMotion
                  dur="1.6s"
                  repeatCount="indefinite"
                  path={aWon ? 'M 128 0 L 128 24' : bWon ? 'M 128 48 L 128 24' : 'M 128 0 L 128 48'}
                />
              </circle>
            )}
          </svg>

          {/* Subtle match label pill on left */}
          <span className="absolute left-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-200/70 bg-slate-950/75 px-1.5 py-0.5 rounded border border-indigo-400/20 select-none">
            {match.id}
          </span>

          {renderMidpointButton()}
        </div>

        {/* Bottom Team Box */}
        <div className="relative z-10">
          <TeamSlotBox
            team={teamB}
            scoreValue={match.score?.teamB}
            isWinner={bWon}
            isLoser={bLost}
            justExploded={Boolean(isNewlyBurst && bLost)}
            kartDirection={teamDirection}
            reducedMotion={reducedMotion}
            adminMode={adminMode}
            isReady={isReady}
            onQuickEdit={() => openMatchModal(match.id)}
          />
        </div>
      </div>
    );
  }

  // Horizontal ER Match Block (Round 3 Center, Final League, 2-way Eliminator, Mobile)
  const aWon = Boolean(teamA && match.winner === teamA.id);
  const bWon = Boolean(teamB && match.winner === teamB.id);
  const aLost = Boolean(teamA && match.winner && !aWon);
  const bLost = Boolean(teamB && match.winner && !bWon);

  return (
    <div
      ref={nodeRef}
      data-match-id={match.id}
      className={`relative rounded-2xl border-[3px] px-2.5 py-2 ${
        isEliminator
          ? 'border-[#FF3B30] bg-gradient-to-r from-[#2e1036] via-[#241338] to-[#2e1036] shadow-[0_0_20px_rgba(255,59,48,0.35),0_5px_0_#090c24]'
          : 'border-[#090c24] bg-[#12163b]/90 shadow-[0_5px_0_#090c24]'
      }`}
    >
      <div className="flex items-center justify-between mb-1 px-0.5">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-200/80 flex items-center gap-1">
          {isEliminator && <Flame className="w-3.5 h-3.5 text-[#FF3B30]" aria-hidden="true" />}
          {match.label}
        </span>
        {match.winner && (
          <span className="text-[10px] font-bold text-[#7CFC00] flex items-center gap-0.5">
            <Sparkles className="w-3 h-3" aria-hidden="true" />
            Decided
          </span>
        )}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1">
        {/* Left Team Box */}
        <TeamSlotBox
          team={teamA}
          scoreValue={match.score?.teamA}
          isWinner={aWon}
          isLoser={aLost}
          justExploded={Boolean(isNewlyBurst && aLost)}
          kartDirection="right"
          reducedMotion={reducedMotion}
          adminMode={adminMode}
          isReady={isReady}
          onQuickEdit={() => openMatchModal(match.id)}
          compact={compact}
        />

        {/* Horizontal SVG Connecting Line + Midpoint Button */}
        <div className={`relative ${compact ? 'w-12' : 'w-16 sm:w-20'} h-10 flex items-center justify-center shrink-0`}>
          <svg
            className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
            viewBox="0 0 80 40"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M 0 20 L 80 20"
              stroke={isEliminator ? 'rgba(255, 80, 60, 0.5)' : 'rgba(148, 163, 255, 0.45)'}
              strokeWidth="4"
              strokeLinecap="round"
              className={`track-dash ${isReady ? 'track-dash-animated' : ''}`}
            />
            {aWon && winnerColor && (
              <path
                d="M 0 20 L 40 20"
                stroke={winnerColor}
                strokeWidth="5"
                strokeLinecap="round"
                style={{ filter: `drop-shadow(0 0 6px ${winnerColor})` }}
              />
            )}
            {bWon && winnerColor && (
              <path
                d="M 80 20 L 40 20"
                stroke={winnerColor}
                strokeWidth="5"
                strokeLinecap="round"
                style={{ filter: `drop-shadow(0 0 6px ${winnerColor})` }}
              />
            )}
            {isReady && !reducedMotion && (
              <circle r="3.5" fill={winnerColor ?? (isEliminator ? '#FF3B30' : '#FFD500')}>
                <animateMotion
                  dur="1.5s"
                  repeatCount="indefinite"
                  path={aWon ? 'M 0 20 L 40 20' : bWon ? 'M 80 20 L 40 20' : 'M 0 20 L 80 20'}
                />
              </circle>
            )}
          </svg>
          {renderMidpointButton()}
        </div>

        {/* Right Team Box */}
        <TeamSlotBox
          team={teamB}
          scoreValue={match.score?.teamB}
          isWinner={bWon}
          isLoser={bLost}
          justExploded={Boolean(isNewlyBurst && bLost)}
          kartDirection="left"
          reducedMotion={reducedMotion}
          adminMode={adminMode}
          isReady={isReady}
          onQuickEdit={() => openMatchModal(match.id)}
          compact={compact}
        />
      </div>
    </div>
  );
};
