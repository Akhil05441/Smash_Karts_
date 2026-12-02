import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { FastForward } from 'lucide-react';
import { soundFX } from '../lib/sound';
import { useReducedMotionPref } from '../hooks/useReducedMotionPref';
import { useTournamentStore } from '../store/tournamentStore';
import { KartIcon } from './KartIcon';

export const IntroSequence: React.FC = () => {
  const teams = useTournamentStore((s) => s.teams);
  const completeIntro = useTournamentStore((s) => s.completeIntro);
  const playIntroOnce = useTournamentStore((s) => s.playIntroOnce);
  const setPlayIntroOnce = useTournamentStore((s) => s.setPlayIntroOnce);
  const reducedMotion = useReducedMotionPref();

  const rootRef = useRef<HTMLDivElement | null>(null);
  const [countdownText, setCountdownText] = useState<'READY' | '3' | '2' | '1' | 'GO!'>('READY');

  const seeded = [...teams].sort((a, b) => a.seed - b.seed);
  const leftTeams = seeded.slice(0, 12);
  const rightTeams = seeded.slice(12, 24);

  useEffect(() => {
    if (reducedMotion) {
      completeIntro();
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        completeIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          completeIntro();
        },
      });

      // Title drop-in
      tl.fromTo(
        '.intro-title',
        { y: -110, scale: 0.55, opacity: 0, rotation: -5 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          rotation: 0,
          duration: 0.72,
          ease: 'back.out(1.85)',
        },
      );

      // Left karts roar in from left edge
      tl.fromTo(
        '.intro-kart-left',
        { x: -220, opacity: 0, scale: 0.78 },
        {
          x: 0,
          opacity: 1,
          scale: 1,
          duration: 0.65,
          stagger: 0.04,
          ease: 'back.out(1.35)',
        },
        0.25,
      );

      // Right karts roar in from right edge
      tl.fromTo(
        '.intro-kart-right',
        { x: 220, opacity: 0, scale: 0.78 },
        {
          x: 0,
          opacity: 1,
          scale: 1,
          duration: 0.65,
          stagger: 0.04,
          ease: 'back.out(1.35)',
        },
        0.25,
      );

      // Skid marks & drift smoke burst
      tl.fromTo(
        '.intro-smoke',
        { scale: 0.3, opacity: 0.9 },
        { scale: 1.8, opacity: 0, duration: 0.7, stagger: 0.04, ease: 'power2.out' },
        0.85,
      );

      tl.fromTo(
        '.intro-star',
        { scale: 0, opacity: 1, rotation: 0 },
        { scale: 1.5, opacity: 0, rotation: 90, duration: 0.65, stagger: 0.04 },
        0.95,
      );

      // Traffic light 3 - 2 - 1 - GO!
      tl.call(() => {
        setCountdownText('3');
        soundFX.playCountdown('3');
      }, undefined, 1.85);
      tl.fromTo('.intro-light-badge', { scale: 0.6 }, { scale: 1.12, duration: 0.28, ease: 'back.out(2)' }, 1.85);

      tl.call(() => {
        setCountdownText('2');
        soundFX.playCountdown('2');
      }, undefined, 2.45);
      tl.fromTo('.intro-light-badge', { scale: 0.6 }, { scale: 1.12, duration: 0.28, ease: 'back.out(2)' }, 2.45);

      tl.call(() => {
        setCountdownText('1');
        soundFX.playCountdown('1');
      }, undefined, 3.05);
      tl.fromTo('.intro-light-badge', { scale: 0.6 }, { scale: 1.15, duration: 0.28, ease: 'back.out(2)' }, 3.05);

      tl.call(() => {
        setCountdownText('GO!');
        soundFX.playCountdown('GO');
      }, undefined, 3.65);
      tl.fromTo(
        '.intro-light-badge',
        { scale: 0.7 },
        { scale: 1.35, duration: 0.35, ease: 'elastic.out(1, 0.45)' },
        3.65,
      );

      // Morph / launch karts outward toward bracket edges before handing off to live bracket
      tl.to(
        '.intro-kart-left',
        { x: -120, scale: 0.85, opacity: 0, duration: 0.48, stagger: 0.02, ease: 'power2.in' },
        4.25,
      );
      tl.to(
        '.intro-kart-right',
        { x: 120, scale: 0.85, opacity: 0, duration: 0.48, stagger: 0.02, ease: 'power2.in' },
        4.25,
      );
      tl.to(rootRef.current, { opacity: 0, duration: 0.35, ease: 'power1.out' }, 4.6);
    }, rootRef);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      ctx.revert();
    };
  }, [completeIntro, reducedMotion]);

  if (reducedMotion) return null;

  const lightColor =
    countdownText === '3'
      ? 'bg-[#FF3B30] text-white'
      : countdownText === '2' || countdownText === '1'
        ? 'bg-[#FFD500] text-[#090c24]'
        : countdownText === 'GO!'
          ? 'bg-[#7CFC00] text-[#090c24]'
          : 'bg-[#1E90FF] text-white';

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="intro-main-title"
      className="fixed inset-0 z-50 bg-gradient-to-b from-[#170e45] via-[#13174a] to-[#080a24] flex flex-col justify-between p-4 sm:p-6 overflow-hidden select-none"
    >
      {/* Checkered top & bottom race track borders */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-5 opacity-80"
        style={{
          backgroundImage:
            'repeating-conic-gradient(#ffffff 0 25%, #090c24 0 50%)',
          backgroundSize: '20px 20px',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-5 opacity-80"
        style={{
          backgroundImage:
            'repeating-conic-gradient(#ffffff 0 25%, #090c24 0 50%)',
          backgroundSize: '20px 20px',
        }}
      />

      {/* Top Skip + Intro Setting Bar */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 pt-3">
        <label className="inline-flex items-center gap-2 rounded-xl border-2 border-[#090c24] bg-[#0b0e2a]/85 px-3 py-1.5 text-xs font-semibold text-indigo-100 cursor-pointer">
          <input
            type="checkbox"
            checked={playIntroOnce}
            onChange={(e) => setPlayIntroOnce(e.target.checked)}
            className="w-4 h-4 accent-[#FFD500]"
          />
          Play intro once
        </label>

        <button
          type="button"
          autoFocus
          onClick={completeIntro}
          className="arcade-btn px-4 py-2 rounded-2xl bg-[#FFD500] text-[#090c24] font-display text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
        >
          <FastForward className="w-4 h-4" aria-hidden="true" />
          SKIP INTRO
        </button>
      </div>

      {/* Center Stage: Title + 24 Karts Grid + Traffic Light Countdown */}
      <div className="relative z-10 flex-1 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-6 max-w-6xl w-full mx-auto my-2">
        {/* 12 Left Karts */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2">
          {leftTeams.map((team) => (
            <div
              key={team.id}
              className="intro-kart-left relative flex items-center gap-1.5 rounded-xl border-[2.5px] border-[#090c24] bg-[#1b1f52]/95 px-2 py-1.5 shadow-[0_4px_0_#090c24]"
            >
              {/* Skid mark behind kart */}
              <span
                aria-hidden="true"
                className="absolute -left-6 top-1/2 -translate-y-1/2 w-6 h-1.5 rounded-full bg-slate-900/80"
              />
              <span
                aria-hidden="true"
                className="intro-smoke absolute -left-3 w-5 h-5 rounded-full bg-white/60 blur-[2px] pointer-events-none"
              />
              <span
                aria-hidden="true"
                className="intro-star absolute -right-1 -top-1 text-xs text-[#FFD500] pointer-events-none"
              >
                ★
              </span>
              <KartIcon color={team.color} accent={team.accent} size={28} spinning />
              <span className="text-xs font-arcade font-bold text-white truncate">
                {team.name}
              </span>
            </div>
          ))}
        </div>

        {/* Center 3D Title + Traffic Light */}
        <div className="text-center px-2 sm:px-5 space-y-5">
          <div className="intro-title space-y-1">
            <div className="inline-block px-3 py-1 rounded-full bg-[#FF2D95] border-[3px] border-[#090c24] font-display text-[11px] sm:text-xs text-white shadow">
              24 TEAMS · ONE TROPHY
            </div>
            <h1
              id="intro-main-title"
              className="font-display text-3xl sm:text-5xl md:text-6xl leading-none text-[#FFD500] drop-shadow-[0_6px_0_#090c24]"
            >
              SMASH
              <br />
              KARTS
            </h1>
            <p className="font-display text-xs sm:text-base text-[#1E90FF] tracking-widest drop-shadow-[0_2px_0_#090c24]">
              GRAND PRIX TOURNAMENT
            </p>
          </div>

          {/* Traffic Light Housing */}
          <div className="inline-flex flex-col items-center gap-2 rounded-3xl border-[4px] border-[#090c24] bg-[#141736] px-6 py-4 shadow-[0_8px_0_#090c24]">
            <div className="flex items-center gap-2">
              <span
                className={`w-4 h-4 rounded-full border-2 border-[#090c24] ${
                  countdownText === '3' ? 'bg-[#FF3B30] shadow-[0_0_12px_#FF3B30]' : 'bg-rose-950'
                }`}
              />
              <span
                className={`w-4 h-4 rounded-full border-2 border-[#090c24] ${
                  countdownText === '2' || countdownText === '1'
                    ? 'bg-[#FFD500] shadow-[0_0_12px_#FFD500]'
                    : 'bg-amber-950'
                }`}
              />
              <span
                className={`w-4 h-4 rounded-full border-2 border-[#090c24] ${
                  countdownText === 'GO!' ? 'bg-[#7CFC00] shadow-[0_0_12px_#7CFC00]' : 'bg-emerald-950'
                }`}
              />
            </div>
            <div
              className={`intro-light-badge px-5 py-2 rounded-2xl border-[3px] border-[#090c24] font-display text-2xl sm:text-4xl shadow ${lightColor}`}
            >
              {countdownText}
            </div>
          </div>
        </div>

        {/* 12 Right Karts */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2">
          {rightTeams.map((team) => (
            <div
              key={team.id}
              className="intro-kart-right relative flex items-center justify-end gap-1.5 rounded-xl border-[2.5px] border-[#090c24] bg-[#1b1f52]/95 px-2 py-1.5 shadow-[0_4px_0_#090c24]"
            >
              <span
                aria-hidden="true"
                className="intro-star absolute -left-1 -top-1 text-xs text-[#FFD500] pointer-events-none"
              >
                ★
              </span>
              <span className="text-xs font-arcade font-bold text-white truncate">
                {team.name}
              </span>
              <KartIcon
                color={team.color}
                accent={team.accent}
                size={28}
                direction="left"
                spinning
              />
              <span
                aria-hidden="true"
                className="intro-smoke absolute -right-3 w-5 h-5 rounded-full bg-white/60 blur-[2px] pointer-events-none"
              />
              <span
                aria-hidden="true"
                className="absolute -right-6 top-1/2 -translate-y-1/2 w-6 h-1.5 rounded-full bg-slate-900/80"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="text-center text-xs font-arcade text-indigo-200/70 pb-3">
        Press Esc or Skip Intro to jump straight into the Grand Prix Bracket
      </div>
    </div>
  );
};
