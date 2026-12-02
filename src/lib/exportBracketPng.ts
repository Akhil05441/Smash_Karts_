import { calculateStandings, getFinalPodium } from './bracket';
import type { Match, Team } from '../types/tournament';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * Generates a high-DPI 2400x1350 PNG poster summarizing the full 24-team bracket,
 * Final League points table, and Champion Podium for instant Share downloads.
 */
export function exportTournamentPosterPng(teams: Team[], matches: Match[]) {
  const W = 2400;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const podium = getFinalPodium(matches, teams);
  const standings = calculateStandings(matches, teams);

  // Background gradient
  const grad = ctx.createRadialGradient(W / 2, H * 0.25, 120, W / 2, H / 2, W * 0.75);
  grad.addColorStop(0, '#2a1870');
  grad.addColorStop(0.55, '#141247');
  grad.addColorStop(1, '#090b24');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Title banner
  ctx.fillStyle = '#FFD500';
  ctx.font = 'bold 58px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SMASH KARTS: GRAND PRIX TOURNAMENT', W / 2, 84);

  ctx.fillStyle = '#93C5FD';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('24-TEAM COMPRESSING BRACKET · LAST 3 FINAL LEAGUE', W / 2, 122);

  // Helper to draw a compact match card on canvas
  const drawMatch = (m: Match, x: number, y: number, w: number, h: number) => {
    const tA = m.teamA ? teamMap.get(m.teamA) : null;
    const tB = m.teamB ? teamMap.get(m.teamB) : null;
    ctx.fillStyle = '#141848';
    ctx.strokeStyle = '#07091c';
    ctx.lineWidth = 4;
    roundRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.stroke();

    const rows: Array<{ team: Team | null; isWin: boolean; rowY: number }> = [
      { team: tA ?? null, isWin: Boolean(tA && m.winner === tA.id), rowY: y + 10 },
      { team: tB ?? null, isWin: Boolean(tB && m.winner === tB.id), rowY: y + h / 2 + 4 },
    ];

    for (const r of rows) {
      const rh = h / 2 - 14;
      ctx.fillStyle = r.isWin ? '#2b2478' : '#0c0f2d';
      ctx.strokeStyle = r.isWin ? '#FFD500' : '#2b3270';
      ctx.lineWidth = r.isWin ? 3 : 1.5;
      roundRect(ctx, x + 10, r.rowY, w - 20, rh, 8);
      ctx.fill();
      ctx.stroke();

      if (r.team) {
        ctx.fillStyle = r.team.color;
        ctx.fillRect(x + 16, r.rowY + 6, 8, rh - 12);
        ctx.fillStyle = r.isWin ? '#FFD500' : '#FFFFFF';
        ctx.font = r.isWin ? 'bold 18px sans-serif' : '600 17px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(
          `${r.team.emoji} ${r.team.name}${r.isWin ? ' ★' : ''}`,
          x + 32,
          r.rowY + rh / 2 + 6,
        );
      } else {
        ctx.fillStyle = '#64748B';
        ctx.font = '15px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('TBD', x + 28, r.rowY + rh / 2 + 5);
      }
    }
  };

  // Draw R1 Left (6), R2 Left (3), R2 Right (3), R1 Right (6)
  const r1Left = matches.filter((m) => m.round === 1 && m.side === 'left');
  const r1Right = matches.filter((m) => m.round === 1 && m.side === 'right');
  const r2Left = matches.filter((m) => m.round === 2 && m.side === 'left');
  const r2Right = matches.filter((m) => m.round === 2 && m.side === 'right');
  const r3 = matches.filter((m) => m.round === 3);

  r1Left.forEach((m, i) => drawMatch(m, 48, 165 + i * 188, 280, 152));
  r1Right.forEach((m, i) => drawMatch(m, W - 328, 165 + i * 188, 280, 152));
  r2Left.forEach((m, i) => drawMatch(m, 390, 260 + i * 376, 280, 152));
  r2Right.forEach((m, i) => drawMatch(m, W - 670, 260 + i * 376, 280, 152));

  // Center R3 Showdowns
  r3.forEach((m, i) => drawMatch(m, 760, 180 + i * 130, 880, 110));

  // Center Final League Table + Podium box
  ctx.fillStyle = '#151245';
  ctx.strokeStyle = '#FFD500';
  ctx.lineWidth = 4;
  roundRect(ctx, 760, 600, 880, 670, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFD500';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FINAL LEAGUE · LAST 3', W / 2, 650);

  standings.forEach((row, idx) => {
    const sy = 695 + idx * 54;
    ctx.fillStyle = idx === 0 ? 'rgba(255,213,0,0.18)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, 800, sy, 800, 44, 10);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`#${row.rank}  ${row.teamName}`, 824, sy + 30);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#7CFC00';
    ctx.fillText(`${row.won}W - ${row.lost}L   ${row.points} PTS`, 1576, sy + 30);
  });

  if (podium) {
    ctx.fillStyle = '#FFD500';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🏆 CHAMPION: ${podium.first.emoji} ${podium.first.name}`, W / 2, 955);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(`🥈 2nd: ${podium.second.emoji} ${podium.second.name}`, W / 2, 1015);
    ctx.fillStyle = '#F59E0B';
    ctx.fillText(`🥉 3rd: ${podium.third.emoji} ${podium.third.name}`, W / 2, 1065);
  }

  const link = document.createElement('a');
  link.download = 'smash-karts-grand-prix-bracket.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}
