export type MatchRound = 1 | 2 | 3 | 'league' | 'eliminator';
export type BracketSide = 'left' | 'right' | 'center';
export type LeagueMode = 'single' | 'double';

export interface Team {
  id: string;
  letter: string;
  name: string;
  color: string;
  accent: string;
  emoji: string;
  decal: string;
  seed: number;
}

export interface MatchScore {
  teamA?: string;
  teamB?: string;
  teamC?: string;
}

export interface Match {
  id: string;
  round: MatchRound;
  side: BracketSide;
  label: string;
  teamA: string | null;
  teamB: string | null;
  teamC?: string | null;
  winner: string | null;
  runnerUp?: string | null;
  screenshotId: string | null;
  score: MatchScore | null;
  nextMatchId: string | null;
  nextSlot: 'teamA' | 'teamB' | null;
  sourceMatchA: string | null;
  sourceMatchB: string | null;
  eliminatorStage?: '3-way' | '2-way-1st' | '2-way-2nd';
}

export interface Standing {
  rank: number;
  teamId: string;
  teamName: string;
  played: number;
  won: number;
  lost: number;
  points: number;
  isTied: boolean;
}

export interface TieDetection {
  type: 'none' | '2-way-1st' | '2-way-2nd' | '3-way';
  tiedTeamIds: string[];
}

export interface PodiumResult {
  first: Team;
  second: Team;
  third: Team;
}
