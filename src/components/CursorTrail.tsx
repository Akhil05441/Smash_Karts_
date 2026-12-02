import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotionPref } from '../hooks/useReducedMotionPref';
import { useTournamentStore } from '../store/tournamentStore';

interface WheelDrop {
  id: number;
  x: number;
  y: number;
  rot: number;
}

export const CursorTrail: React.FC = () => {
  const reducedMotion = useReducedMotionPref();
  const ambientPaused = useTournamentStore((s) => s.ambientPaused);
  const [drops, setDrops] = useState<WheelDrop[]>([]);
  const lastPosRef = useRef({ x: 0, y: 0, ts: 0 });
  const idRef = useRef(0);

  useEffect(() => {
    if (reducedMotion || ambientPaused) {
      setDrops([]);
      return;
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const now = performance.now();
      const dist = Math.hypot(
        e.clientX - lastPosRef.current.x,
        e.clientY - lastPosRef.current.y,
      );
      if (now - lastPosRef.current.ts < 65 || dist < 26) return;

      lastPosRef.current = { x: e.clientX, y: e.clientY, ts: now };
      const id = ++idRef.current;
      const rot = Math.round((e.clientX + e.clientY) % 360);

      setDrops((prev) => [...prev.slice(-6), { id, x: e.clientX, y: e.clientY, rot }]);
      setTimeout(() => {
        setDrops((prev) => prev.filter((d) => d.id !== id));
      }, 420);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reducedMotion, ambientPaused]);

  if (reducedMotion || ambientPaused || drops.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-40 overflow-hidden"
    >
      {drops.map((d) => (
        <span
          key={d.id}
          style={{
            transform: `translate3d(${d.x - 8}px, ${d.y - 8}px, 0) rotate(${d.rot}deg)`,
          }}
          className="absolute w-4 h-4 rounded-full border-2 border-[#FFD500] bg-[#14173c]/80 flex items-center justify-center opacity-70 animate-ping"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B1A]" />
        </span>
      ))}
    </div>
  );
};
