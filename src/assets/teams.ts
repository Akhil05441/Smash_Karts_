import type { Team } from '../types/tournament';

const TEAM_PALETTE: Array<{
  color: string;
  accent: string;
  emoji: string;
}> = [
  { color: '#1E90FF', accent: '#0C56B8', emoji: '🏎️' }, // A - Electric Blue
  { color: '#FF6B1A', accent: '#B84000', emoji: '🔥' }, // B - Hot Orange
  { color: '#7CFC00', accent: '#449900', emoji: '⚡' }, // C - Lime Green
  { color: '#FFD500', accent: '#B89200', emoji: '🌟' }, // D - Bright Yellow
  { color: '#FF2D95', accent: '#B00D60', emoji: '💥' }, // E - Hot Pink
  { color: '#7B2FF7', accent: '#4C0FB5', emoji: '🚀' }, // F - Arcade Purple
  { color: '#00E5FF', accent: '#008EA3', emoji: '🦈' }, // G - Cyan Shark
  { color: '#FF3B30', accent: '#A8150C', emoji: '🧨' }, // H - Crimson Boom
  { color: '#2ED573', accent: '#128C44', emoji: '🐉' }, // I - Emerald Dragon
  { color: '#FFA502', accent: '#B36B00', emoji: '🦊' }, // J - Turbo Fox
  { color: '#FF4757', accent: '#AD1A28', emoji: '🎯' }, // K - Bullseye Red
  { color: '#A55EEA', accent: '#6B28AD', emoji: '👾' }, // L - Pixel Alien
  { color: '#1ABC9C', accent: '#0E7863', emoji: '🛸' }, // M - Teal UFO
  { color: '#F7B731', accent: '#AD7B0E', emoji: '👑' }, // N - Crown Gold
  { color: '#FD79A8', accent: '#BA3665', emoji: '🦄' }, // O - Neon Unicorn
  { color: '#00B894', accent: '#00705A', emoji: '🌵' }, // P - Mint Cactus
  { color: '#0984E3', accent: '#04508F', emoji: '💎' }, // Q - Cobalt Gem
  { color: '#E17055', accent: '#9E3E26', emoji: '💣' }, // R - Coral Bomb
  { color: '#6C5CE7', accent: '#3F30B0', emoji: '🤖' }, // S - Indigo Bot
  { color: '#FDCB6E', accent: '#B88425', emoji: '🍕' }, // T - Pizza Nitro
  { color: '#E84393', accent: '#9E1B5C', emoji: '🎪' }, // U - Stunt Magenta
  { color: '#55E6C1', accent: '#1FA381', emoji: '🦖' }, // V - Aqua Dino
  { color: '#FF9F1A', accent: '#B86A00', emoji: '🦁' }, // W - Lion Roar
  { color: '#38BDF8', accent: '#0A74A8', emoji: '🏁' }, // X - Checkered Sky
];

export function createDefaultTeams(): Team[] {
  return TEAM_PALETTE.map((entry, idx) => {
    const letter = String.fromCharCode(65 + idx); // A .. X
    return {
      id: `team-${letter.toLowerCase()}`,
      letter,
      name: `Team ${letter}`,
      color: entry.color,
      accent: entry.accent,
      emoji: entry.emoji,
      decal: String(idx + 1).padStart(2, '0'),
      seed: idx + 1,
    };
  });
}
