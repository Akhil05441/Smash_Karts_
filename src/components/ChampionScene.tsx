import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { RotateCcw, Share2, Trophy, X } from 'lucide-react';
import { getFinalPodium } from '../lib/bracket';
import { exportTournamentPosterPng } from '../lib/exportBracketPng';
import { useReducedMotionPref } from '../hooks/useReducedMotionPref';
import { useTournamentStore } from '../store/tournamentStore';
import { KartIcon } from './KartIcon';

export const ChampionScene: React.FC = () => {
  const teams = useTournamentStore((s) => s.teams);
  const matches = useTournamentStore((s) => s.matches);
  const showChampionScene = useTournamentStore((s) => s.showChampionScene);
  const closeChampionScene = useTournamentStore((s) => s.closeChampionScene);
  const setToast = useTournamentStore((s) => s.setToast);
  const reducedMotion = useReducedMotionPref();

  const [replayKey, setReplayKey] = useState(0);

  const podium = useMemo(() => getFinalPodium(matches, teams), [matches, teams]);

  // Fireworks & confetti burst when opened or replayed
  useEffect(() => {
    if (!showChampionScene || !podium || reducedMotion) return;

    const fire = (originX: number) => {
      void confetti({
        particleCount: 55,
        spread: 80,
        startVelocity: 40,
        origin: { x: originX, y: 0.65 },
        colors: [podium.first.color, '#FFD500', '#FF2D95', '#7CFC00', '#FFFFFF'],
        disableForReducedMotion: true,
      });
    };

    fire(0.22);
    fire(0.78);
    const t1 = setTimeout(() => fire(0.5), 420);
    const t2 = setTimeout(() => fire(0.32), 900);
    const t3 = setTimeout(() => fire(0.68), 1250);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [showChampionScene, podium, replayKey, reducedMotion]);

  useEffect(() => {
    if (!showChampionScene) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeChampionScene();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showChampionScene, closeChampionScene]);

  if (!showChampionScene || !podium) return null;

  const champLetters = podium.first.name.split('');

  return (
    <div
      key={replayKey}
      role="dialog"
      aria-modal="true"
      aria-labelledby="champion-scene-title"
      className="fixed inset-0 z-50 bg-gradient-to-b from-[#210f5c] via-[#130f3d] to-[#080a22] flex flex-col items-center justify-between p-4 sm:p-8 overflow-y-auto"
    >
      {/* Top Bar */}
      <div className="w-full max-w-5xl flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FFD500] text-[#090c24] border-[3px] border-[#090c24] font-display text-xs sm:text-sm">
          <Trophy className="w-4 h-4" aria-hidden="true" />
          GRAND PRIX CHAMPION CROWNED
        </span>

        <button
          type="button"
          autoFocus
          onClick={closeChampionScene}
          aria-label="Close Champion Podium"
          className="arcade-btn w-10 h-10 rounded-xl bg-[#262b6b] text-white flex items-center justify-center cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Main Podium & Victory Lap */}
      <div className="w-full max-w-4xl my-auto py-4 flex flex-col items-center text-center gap-6">
        {/* Giant Bouncy Champion Title */}
        <div className="space-y-2">
          <p className="font-display text-sm sm:text-base text-[#7CFC00] tracking-widest">
            SMASH KARTS CHAMPION
          </p>
          <h1
            id="champion-scene-title"
            aria-label={`Champion: ${podium.first.name}`}
            className="flex flex-wrap items-center justify-center gap-x-1 gap-y-1 font-display text-4xl sm:text-6xl md:text-7xl text-[#FFD500] drop-shadow-[0_6px_0_#090c24]"
          >
            <span className="mr-2" aria-hidden="true">
              {podium.first.emoji}
            </span>
            {champLetters.map((char, i) => (
              <motion.span
                key={`${char}-${i}`}
                initial={reducedMotion ? false : { y: -45, scale: 0.4, opacity: 0 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                transition={
                  reducedMotion
                    ? { duration: 0.15 }
                    : {
                        type: 'spring',
                        stiffness: 360,
                        damping: 14,
                        delay: i * 0.045,
                      }
                }
                className="inline-block"
              >
                {char === ' ' ? '\u00A0' : char}
              </motion.span>
            ))}
          </h1>
        </div>

        {/* Victory Lap Track */}
        <div className="relative w-full max-w-2xl h-20 rounded-full border-[4px] border-[#090c24] bg-[#1b204d] shadow-[0_6px_0_#090c24] overflow-hidden flex items-center px-4">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1.5 opacity-60"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, #FFD500 0 24px, transparent 24px 48px)',
            }}
          />
          <motion.div
            animate={
              reducedMotion
                ? { x: 240 }
                : { x: [-40, 580] }
            }
            transition={
              reducedMotion
                ? { duration: 0.1 }
                : { duration: 3.1, repeat: Infinity, ease: 'linear' }
            }
            className="relative z-10 flex items-center gap-2"
          >
            <KartIcon
              color={podium.first.color}
              accent={podium.first.accent}
              size={58}
              spinning={!reducedMotion}
            />
            <span className="px-2.5 py-0.5 rounded-full bg-[#FFD500] text-[#090c24] border-2 border-[#090c24] font-display text-xs">
              VICTORY LAP!
            </span>
          </motion.div>
        </div>

        {/* 1st / 2nd / 3rd Podium */}
        <div className="w-full grid grid-cols-3 items-end gap-3 sm:gap-5 max-w-3xl pt-2">
          {/* 2nd Place (Left) */}
          <motion.div
            initial={reducedMotion ? false : { y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.25, type: 'spring', stiffness: 260 }}
            className="flex flex-col items-center"
          >
            <div className="mb-2 flex flex-col items-center gap-1">
              <KartIcon color={podium.second.color} accent={podium.second.accent} size={46} />
              <span className="font-arcade font-bold text-xs sm:text-base text-white">
                {podium.second.emoji} {podium.second.name}
              </span>
            </div>
            <div className="w-full h-28 sm:h-36 rounded-t-3xl border-[4px] border-[#090c24] bg-gradient-to-b from-slate-200 to-slate-400 text-[#090c24] flex flex-col items-center justify-center shadow-[0_6px_0_#090c24]">
              <span className="font-display text-2xl sm:text-4xl">2ND</span>
              <span className="text-xs font-extrabold">SILVER</span>
            </div>
          </motion.div>

          {/* 1st Place (Center) */}
          <motion.div
            initial={reducedMotion ? false : { y: 60, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            transition={{ delay: 0.1, type: 'spring', stiffness: 280 }}
            className="flex flex-col items-center"
          >
            <div className="mb-2 flex flex-col items-center gap-1">
              <span className="text-3xl sm:text-4xl" aria-hidden="true">
                🏆
              </span>
              <KartIcon
                color={podium.first.color}
                accent={podium.first.accent}
                size={60}
                spinning={!reducedMotion}
              />
              <span className="font-display text-sm sm:text-xl text-[#FFD500]">
                {podium.first.emoji} {podium.first.name}
              </span>
            </div>
            <div className="w-full h-40 sm:h-52 rounded-t-3xl border-[4px] border-[#090c24] bg-gradient-to-b from-[#FFD500] via-[#FFB800] to-[#FF6B1A] text-[#090c24] flex flex-col items-center justify-center shadow-[0_0_32px_rgba(255,213,0,0.5),0_6px_0_#090c24]">
              <span className="font-display text-3xl sm:text-5xl">1ST</span>
              <span className="text-xs sm:text-sm font-extrabold tracking-wider">
                GRAND CHAMPION
              </span>
            </div>
          </motion.div>

          {/* 3rd Place (Right) */}
          <motion.div
            initial={reducedMotion ? false : { y: 35, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.35, type: 'spring', stiffness: 260 }}
            className="flex flex-col items-center"
          >
            <div className="mb-2 flex flex-col items-center gap-1">
              <KartIcon
                color={podium.third.color}
                accent={podium.third.accent}
                size={44}
                direction="left"
              />
              <span className="font-arcade font-bold text-xs sm:text-base text-white">
                {podium.third.emoji} {podium.third.name}
              </span>
            </div>
            <div className="w-full h-24 sm:h-28 rounded-t-3xl border-[4px] border-[#090c24] bg-gradient-to-b from-amber-500 to-amber-800 text-white flex flex-col items-center justify-center shadow-[0_6px_0_#090c24]">
              <span className="font-display text-2xl sm:text-4xl">3RD</span>
              <span className="text-xs font-extrabold">BRONZE</span>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Bottom Action Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3 pb-2">
        <button
          type="button"
          onClick={() => {
            exportTournamentPosterPng(teams, matches);
            setToast('Exported Smash Karts Grand Prix bracket PNG!');
          }}
          className="arcade-btn px-5 py-2.5 rounded-2xl bg-[#7CFC00] text-[#090c24] font-display text-sm inline-flex items-center gap-2 cursor-pointer"
        >
          <Share2 className="w-4 h-4" aria-hidden="true" />
          Share Bracket PNG
        </button>

        <button
          type="button"
          onClick={() => setReplayKey((k) => k + 1)}
          className="arcade-btn px-5 py-2.5 rounded-2xl bg-[#1E90FF] text-white font-display text-sm inline-flex items-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          Replay Animation
        </button>

        <button
          type="button"
          onClick={closeChampionScene}
          className="arcade-btn px-5 py-2.5 rounded-2xl bg-[#262b6b] text-white font-display text-sm cursor-pointer"
        >
          Back to Bracket
        </button>
      </div>
    </div>
  );
};
