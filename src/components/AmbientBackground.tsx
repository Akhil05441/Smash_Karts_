import React from 'react';
import { useTournamentStore } from '../store/tournamentStore';

const POWERUPS = [
  { icon: '🚀', label: 'Rocket', left: '6%', top: '18%', delay: '0s', bg: '#FF6B1A' },
  { icon: '🛡️', label: 'Shield', left: '91%', top: '24%', delay: '0.9s', bg: '#1E90FF' },
  { icon: '💣', label: 'Mine', left: '12%', top: '76%', delay: '1.6s', bg: '#FF2D95' },
  { icon: '❓', label: 'Mystery Box', left: '88%', top: '74%', delay: '2.2s', bg: '#FFD500' },
  { icon: '⚡', label: 'Nitro', left: '49%', top: '11%', delay: '1.1s', bg: '#7CFC00' },
];

export const AmbientBackground: React.FC = () => {
  const ambientPaused = useTournamentStore((s) => s.ambientPaused);

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none overflow-hidden z-0 ${
        ambientPaused ? 'paused-ambient' : ''
      }`}
    >
      {/* Subtle scrolling checkered flag mosaic */}
      <div
        className="checkered-scroll absolute -inset-24 opacity-[0.045]"
        style={{
          backgroundImage:
            'repeating-conic-gradient(#ffffff 0 25%, transparent 0 50%)',
          backgroundSize: '64px 64px',
        }}
      />

      {/* Parallax Stylized Clouds */}
      <div className="cloud-drift-slow absolute top-[12%] -left-48 w-72 h-20 rounded-full bg-indigo-300/10 blur-md" />
      <div
        className="cloud-drift-slow absolute top-[62%] -left-64 w-96 h-24 rounded-full bg-fuchsia-400/10 blur-lg"
        style={{ animationDelay: '-22s' }}
      />

      {/* Center subtle road lane stripes */}
      <div
        className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-2 opacity-15"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, #FFD500 0 36px, transparent 36px 72px)',
        }}
      />

      {/* Floating Smash Karts Power-Up Crates */}
      {POWERUPS.map((box) => (
        <div
          key={box.label}
          className="powerup-float hidden md:flex absolute w-12 h-12 rounded-2xl border-[3px] border-[#090c24] items-center justify-center text-xl shadow-[0_6px_0_#090c24] opacity-30"
          style={{
            left: box.left,
            top: box.top,
            animationDelay: box.delay,
            backgroundColor: box.bg,
          }}
        >
          {box.icon}
        </div>
      ))}
    </div>
  );
};
