import type {
  LeagueMode,
  Match,
  MatchScore,
  PodiumResult,
  Standing,
  Team,
  TieDetection,
} from '../types/tournament';

export const ROUND_3_IDS = ['R3-1', 'R3-2', 'R3-3'] as const;

/**
 * Generates the complete 24-team compressing bracket:
 * - Round 1: 12 matches (6 left, 6 right) -> 12 winners
 * - Round 2: 6 matches (3 left, 3 right) -> 6 winners
 * - Round 3: 3 matches (left survivors vs right survivors in center) -> 3 finalists
 * - Final League: 3 (single round-robin) or 6 (double round-robin) matches
 */
export function createInitialBracket(
  teams: Team[],
  leagueMode: LeagueMode = 'single',
): Match[] {
  if (teams.length !== 24) {
    throw new Error(`Expected 24 teams, received ${teams.length}`);
  }

  const seeded = [...teams].sort((a, b) => a.seed - b.seed);
  const matches: Match[] = [];

  // Round 1 Left: seeds 0..11 -> R1-L1..R1-L6
  for (let i = 0; i < 6; i++) {
    const targetIdx = Math.floor(i / 2) + 1;
    const targetSlot: 'teamA' | 'teamB' = i % 2 === 0 ? 'teamA' : 'teamB';
    matches.push({
      id: `R1-L${i + 1}`,
      round: 1,
      side: 'left',
      label: `R1 Left #${i + 1}`,
      teamA: seeded[i * 2].id,
      teamB: seeded[i * 2 + 1].id,
      winner: null,
      screenshotId: null,
      score: null,
      nextMatchId: `R2-L${targetIdx}`,
      nextSlot: targetSlot,
      sourceMatchA: null,
      sourceMatchB: null,
    });
  }

  // Round 1 Right: seeds 12..23 -> R1-R1..R1-R6
  for (let i = 0; i < 6; i++) {
    const base = 12 + i * 2;
    const targetIdx = Math.floor(i / 2) + 1;
    const targetSlot: 'teamA' | 'teamB' = i % 2 === 0 ? 'teamA' : 'teamB';
    matches.push({
      id: `R1-R${i + 1}`,
      round: 1,
      side: 'right',
      label: `R1 Right #${i + 1}`,
      teamA: seeded[base].id,
      teamB: seeded[base + 1].id,
      winner: null,
      screenshotId: null,
      score: null,
      nextMatchId: `R2-R${targetIdx}`,
      nextSlot: targetSlot,
      sourceMatchA: null,
      sourceMatchB: null,
    });
  }

  // Round 2 Left: R2-L1..R2-L3 -> feed teamA of R3-1..R3-3
  for (let i = 1; i <= 3; i++) {
    matches.push({
      id: `R2-L${i}`,
      round: 2,
      side: 'left',
      label: `R2 Left #${i}`,
      teamA: null,
      teamB: null,
      winner: null,
      screenshotId: null,
      score: null,
      nextMatchId: `R3-${i}`,
      nextSlot: 'teamA',
      sourceMatchA: `R1-L${i * 2 - 1}`,
      sourceMatchB: `R1-L${i * 2}`,
    });
  }

  // Round 2 Right: R2-R1..R2-R3 -> feed teamB of R3-1..R3-3
  for (let i = 1; i <= 3; i++) {
    matches.push({
      id: `R2-R${i}`,
      round: 2,
      side: 'right',
      label: `R2 Right #${i}`,
      teamA: null,
      teamB: null,
      winner: null,
      screenshotId: null,
      score: null,
      nextMatchId: `R3-${i}`,
      nextSlot: 'teamB',
      sourceMatchA: `R1-R${i * 2 - 1}`,
      sourceMatchB: `R1-R${i * 2}`,
    });
  }

  // Round 3 Center: 3 Left-vs-Right Quarter-Final Showdowns
  for (let i = 1; i <= 3; i++) {
    matches.push({
      id: `R3-${i}`,
      round: 3,
      side: 'center',
      label: `R3 Showdown #${i}`,
      teamA: null,
      teamB: null,
      winner: null,
      screenshotId: null,
      score: null,
      nextMatchId: null, // Feeds Final League via sourceMatchA/B
      nextSlot: null,
      sourceMatchA: `R2-L${i}`,
      sourceMatchB: `R2-R${i}`,
    });
  }

  // Final League ("Last 3"): 3 round-robin matches (or 6 if double mode)
  matches.push(...createLeagueMatches(leagueMode));

  return matches;
}

export function createLeagueMatches(
  leagueMode: LeagueMode = 'single',
  finalists?: [string | null, string | null, string | null],
): Match[] {
  const f1 = finalists?.[0] ?? null;
  const f2 = finalists?.[1] ?? null;
  const f3 = finalists?.[2] ?? null;

  const base: Match[] = [
    {
      id: 'FL-1',
      round: 'league',
      side: 'center',
      label: 'Final League #1',
      teamA: f1,
      teamB: f2,
      winner: null,
      screenshotId: null,
      score: null,
      nextMatchId: null,
      nextSlot: null,
      sourceMatchA: 'R3-1',
      sourceMatchB: 'R3-2',
    },
    {
      id: 'FL-2',
      round: 'league',
      side: 'center',
      label: 'Final League #2',
      teamA: f2,
      teamB: f3,
      winner: null,
      screenshotId: null,
      score: null,
      nextMatchId: null,
      nextSlot: null,
      sourceMatchA: 'R3-2',
      sourceMatchB: 'R3-3',
    },
    {
      id: 'FL-3',
      round: 'league',
      side: 'center',
      label: 'Final League #3',
      teamA: f1,
      teamB: f3,
      winner: null,
      screenshotId: null,
      score: null,
      nextMatchId: null,
      nextSlot: null,
      sourceMatchA: 'R3-1',
      sourceMatchB: 'R3-3',
    },
  ];

  if (leagueMode === 'double') {
    base.push(
      {
        id: 'FL-4',
        round: 'league',
        side: 'center',
        label: 'Final League #4',
        teamA: f2,
        teamB: f1,
        winner: null,
        screenshotId: null,
        score: null,
        nextMatchId: null,
        nextSlot: null,
        sourceMatchA: 'R3-2',
        sourceMatchB: 'R3-1',
      },
      {
        id: 'FL-5',
        round: 'league',
        side: 'center',
        label: 'Final League #5',
        teamA: f3,
        teamB: f2,
        winner: null,
        screenshotId: null,
        score: null,
        nextMatchId: null,
        nextSlot: null,
        sourceMatchA: 'R3-3',
        sourceMatchB: 'R3-2',
      },
      {
        id: 'FL-6',
        round: 'league',
        side: 'center',
        label: 'Final League #6',
        teamA: f3,
        teamB: f1,
        winner: null,
        screenshotId: null,
        score: null,
        nextMatchId: null,
        nextSlot: null,
        sourceMatchA: 'R3-3',
        sourceMatchB: 'R3-1',
      },
    );
  }

  return base;
}

/**
 * Returns the 3 Round 3 survivor team IDs (preserving R3-1, R3-2, R3-3 order when present).
 */
export function getFinalistIds(matches: Match[]): string[] {
  const byId = new Map(matches.map((m) => [m.id, m]));
  const ids: string[] = [];
  for (const r3Id of ROUND_3_IDS) {
    const winner = byId.get(r3Id)?.winner;
    if (winner) ids.push(winner);
  }
  return ids;
}

/**
 * Calculates live Final League standings.
 * Win = 3 pts, Loss = 0 pts.
 * Ties on points are intentionally NOT auto-broken by tiebreakers so they trigger Sudden Death.
 */
export function calculateStandings(matches: Match[], teams: Team[]): Standing[] {
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const finalistIds = getFinalistIds(matches);
  const leagueMatches = matches.filter((m) => m.round === 'league');

  // If R3 hasn't completed all 3 yet, still include any teams already slotted into league matches
  const activeIds = new Set<string>(finalistIds);
  for (const lm of leagueMatches) {
    if (lm.teamA) activeIds.add(lm.teamA);
    if (lm.teamB) activeIds.add(lm.teamB);
  }

  const stats = new Map<string, { played: number; won: number; lost: number; points: number }>();
  for (const id of activeIds) {
    stats.set(id, { played: 0, won: 0, lost: 0, points: 0 });
  }

  for (const m of leagueMatches) {
    if (!m.teamA || !m.teamB || !m.winner) continue;
    const loserId = m.winner === m.teamA ? m.teamB : m.winner === m.teamB ? m.teamA : null;
    if (!loserId) continue;

    const winStat = stats.get(m.winner);
    const loseStat = stats.get(loserId);
    if (winStat) {
      winStat.played += 1;
      winStat.won += 1;
      winStat.points += 3;
    }
    if (loseStat) {
      loseStat.played += 1;
      loseStat.lost += 1;
    }
  }

  const rows: Standing[] = Array.from(stats.entries()).map(([teamId, s]) => ({
    rank: 1,
    teamId,
    teamName: teamMap.get(teamId)?.name ?? teamId,
    played: s.played,
    won: s.won,
    lost: s.lost,
    points: s.points,
    isTied: false,
  }));

  // Sort by points desc, won desc, then original finalist slot / seed for deterministic display
  rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.won !== a.won) return b.won - a.won;
    const idxA = finalistIds.indexOf(a.teamId);
    const idxB = finalistIds.indexOf(b.teamId);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    return (teamMap.get(a.teamId)?.seed ?? 99) - (teamMap.get(b.teamId)?.seed ?? 99);
  });

  // Assign dense/competition ranks and flag tied groups
  const pointCounts = new Map<number, number>();
  for (const r of rows) {
    pointCounts.set(r.points, (pointCounts.get(r.points) ?? 0) + 1);
  }

  for (let i = 0; i < rows.length; i++) {
    if (i > 0 && rows[i].points === rows[i - 1].points) {
      rows[i].rank = rows[i - 1].rank;
    } else {
      rows[i].rank = i + 1;
    }
    rows[i].isTied = (pointCounts.get(rows[i].points) ?? 0) > 1 && rows[i].played > 0;
  }

  return rows;
}

/**
 * Checks whether all Final League matches have been played and detects any 2-way or 3-way tie on points.
 */
export function detectLeagueTie(matches: Match[], teams: Team[]): TieDetection {
  const leagueMatches = matches.filter((m) => m.round === 'league');
  if (leagueMatches.length === 0) return { type: 'none', tiedTeamIds: [] };

  const allLeagueDone = leagueMatches.every((m) => m.teamA && m.teamB && m.winner);
  if (!allLeagueDone) return { type: 'none', tiedTeamIds: [] };

  const standings = calculateStandings(matches, teams);
  if (standings.length < 3) return { type: 'none', tiedTeamIds: [] };

  const [s1, s2, s3] = standings;
  if (s1.points === s2.points && s2.points === s3.points) {
    return { type: '3-way', tiedTeamIds: [s1.teamId, s2.teamId, s3.teamId] };
  }
  if (s1.points === s2.points) {
    return { type: '2-way-1st', tiedTeamIds: [s1.teamId, s2.teamId] };
  }
  if (s2.points === s3.points) {
    return { type: '2-way-2nd', tiedTeamIds: [s2.teamId, s3.teamId] };
  }
  return { type: 'none', tiedTeamIds: [] };
}

/**
 * Synchronizes automatic Sudden Death Eliminator matches based on Final League tie state.
 */
export function syncEliminatorMatches(matches: Match[], teams: Team[]): Match[] {
  const nonElim = matches.filter((m) => m.round !== 'eliminator');
  const existingElim1 = matches.find((m) => m.id === 'ELIM-1');
  const existingElim2 = matches.find((m) => m.id === 'ELIM-2');

  const tie = detectLeagueTie(nonElim, teams);
  if (tie.type === 'none') {
    return nonElim;
  }

  if (tie.type === '2-way-1st' || tie.type === '2-way-2nd') {
    const [tA, tB] = tie.tiedTeamIds;
    const sameParticipants =
      existingElim1 &&
      existingElim1.eliminatorStage === tie.type &&
      existingElim1.teamA === tA &&
      existingElim1.teamB === tB &&
      !existingElim1.teamC;

    const elim1: Match = sameParticipants
      ? existingElim1
      : {
          id: 'ELIM-1',
          round: 'eliminator',
          side: 'center',
          label:
            tie.type === '2-way-1st'
              ? 'Sudden Death: 1st Place'
              : 'Sudden Death: 2nd / 3rd Place',
          teamA: tA,
          teamB: tB,
          teamC: null,
          winner: null,
          runnerUp: null,
          screenshotId: null,
          score: null,
          nextMatchId: null,
          nextSlot: null,
          sourceMatchA: null,
          sourceMatchB: null,
          eliminatorStage: tie.type,
        };

    return [...nonElim, elim1];
  }

  // 3-way tie
  const [tA, tB, tC] = tie.tiedTeamIds;
  const same3Way =
    existingElim1 &&
    existingElim1.eliminatorStage === '3-way' &&
    existingElim1.teamA === tA &&
    existingElim1.teamB === tB &&
    existingElim1.teamC === tC;

  const elim1: Match = same3Way
    ? existingElim1
    : {
        id: 'ELIM-1',
        round: 'eliminator',
        side: 'center',
        label: 'Sudden Death: 3-Way Eliminator',
        teamA: tA,
        teamB: tB,
        teamC: tC,
        winner: null,
        runnerUp: null,
        screenshotId: null,
        score: null,
        nextMatchId: null,
        nextSlot: null,
        sourceMatchA: null,
        sourceMatchB: null,
        eliminatorStage: '3-way',
      };

  const result = [...nonElim, elim1];

  // If 3-way Eliminator winner is decided, check whether runnerUp (2nd vs 3rd) is also decided.
  // If runnerUp is NOT decided, automatically spawn ELIM-2 between the remaining 2 tied teams!
  if (elim1.winner && !elim1.runnerUp) {
    const remaining = [tA, tB, tC].filter((id) => id !== elim1.winner);
    if (remaining.length === 2) {
      const sameElim2 =
        existingElim2 &&
        existingElim2.teamA === remaining[0] &&
        existingElim2.teamB === remaining[1];

      const elim2: Match = sameElim2
        ? existingElim2
        : {
            id: 'ELIM-2',
            round: 'eliminator',
            side: 'center',
            label: 'Sudden Death: 2nd / 3rd Place',
            teamA: remaining[0],
            teamB: remaining[1],
            teamC: null,
            winner: null,
            runnerUp: null,
            screenshotId: null,
            score: null,
            nextMatchId: null,
            nextSlot: null,
            sourceMatchA: 'ELIM-1',
            sourceMatchB: null,
            eliminatorStage: '2-way-2nd',
          };
      result.push(elim2);
    }
  }

  return result;
}

/**
 * Returns the final 1st, 2nd, and 3rd place teams once Final League and all required Eliminators complete.
 */
export function getFinalPodium(matches: Match[], teams: Team[]): PodiumResult | null {
  const leagueMatches = matches.filter((m) => m.round === 'league');
  if (leagueMatches.length === 0 || !leagueMatches.every((m) => m.teamA && m.teamB && m.winner)) {
    return null;
  }

  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const standings = calculateStandings(matches, teams);
  if (standings.length < 3) return null;

  const tie = detectLeagueTie(matches, teams);

  let orderedIds: [string, string, string] | null = null;

  if (tie.type === 'none') {
    orderedIds = [standings[0].teamId, standings[1].teamId, standings[2].teamId];
  } else if (tie.type === '2-way-1st') {
    const elim1 = matches.find((m) => m.id === 'ELIM-1');
    if (!elim1?.winner || !elim1.teamA || !elim1.teamB) return null;
    const secondId = elim1.winner === elim1.teamA ? elim1.teamB : elim1.teamA;
    orderedIds = [elim1.winner, secondId, standings[2].teamId];
  } else if (tie.type === '2-way-2nd') {
    const elim1 = matches.find((m) => m.id === 'ELIM-1');
    if (!elim1?.winner || !elim1.teamA || !elim1.teamB) return null;
    const thirdId = elim1.winner === elim1.teamA ? elim1.teamB : elim1.teamA;
    orderedIds = [standings[0].teamId, elim1.winner, thirdId];
  } else {
    // 3-way tie
    const elim1 = matches.find((m) => m.id === 'ELIM-1');
    if (!elim1?.winner || !elim1.teamA || !elim1.teamB || !elim1.teamC) return null;
    const trio = [elim1.teamA, elim1.teamB, elim1.teamC];

    if (elim1.runnerUp && trio.includes(elim1.runnerUp) && elim1.runnerUp !== elim1.winner) {
      const thirdId = trio.find((id) => id !== elim1.winner && id !== elim1.runnerUp);
      if (!thirdId) return null;
      orderedIds = [elim1.winner, elim1.runnerUp, thirdId];
    } else {
      const elim2 = matches.find((m) => m.id === 'ELIM-2');
      if (!elim2?.winner || !elim2.teamA || !elim2.teamB) return null;
      const thirdId = elim2.winner === elim2.teamA ? elim2.teamB : elim2.teamA;
      orderedIds = [elim1.winner, elim2.winner, thirdId];
    }
  }

  const first = teamMap.get(orderedIds[0]);
  const second = teamMap.get(orderedIds[1]);
  const third = teamMap.get(orderedIds[2]);
  if (!first || !second || !third) return null;

  return { first, second, third };
}

/**
 * Returns all downstream match IDs that depend on `matchId`.
 */
export function getDependentMatchIds(matches: Match[], matchId: string): string[] {
  const byId = new Map(matches.map((m) => [m.id, m]));
  const start = byId.get(matchId);
  if (!start) return [];

  const visited = new Set<string>();
  const queue: string[] = [matchId];
  let touchesLeagueOrR3 = start.round === 3 || start.round === 'league';

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    const current = byId.get(currentId);
    if (!current) continue;

    if (current.round === 3 || current.round === 'league') {
      touchesLeagueOrR3 = true;
    }

    // Direct knockout nextMatch
    if (current.nextMatchId && !visited.has(current.nextMatchId)) {
      visited.add(current.nextMatchId);
      queue.push(current.nextMatchId);
    }

    // League matches sourced from R3, or Eliminator matches sourced from ELIM-1
    for (const candidate of matches) {
      if (
        (candidate.sourceMatchA === currentId || candidate.sourceMatchB === currentId) &&
        !visited.has(candidate.id)
      ) {
        visited.add(candidate.id);
        queue.push(candidate.id);
      }
    }
  }

  if (touchesLeagueOrR3) {
    for (const candidate of matches) {
      if (candidate.round === 'eliminator' && !visited.has(candidate.id)) {
        visited.add(candidate.id);
      }
    }
  }

  return Array.from(visited);
}

/**
 * Checks whether changing/clearing `matchId`'s winner will wipe any existing downstream results or screenshots.
 */
export function getAffectedDependentMatches(matches: Match[], matchId: string): Match[] {
  const depIds = new Set(getDependentMatchIds(matches, matchId));
  return matches.filter(
    (m) =>
      depIds.has(m.id) &&
      (m.winner !== null || m.screenshotId !== null || m.score !== null),
  );
}

export interface MatchUpdatePayload {
  winner?: string | null;
  runnerUp?: string | null;
  score?: MatchScore | null;
  screenshotId?: string | null;
}

/**
 * Pure state transition applying a match result, advancing the winner,
 * cascade-resetting dependent matches if the winner changed/cleared, and updating Eliminators.
 */
export function applyMatchResult(
  matches: Match[],
  teams: Team[],
  matchId: string,
  payload: MatchUpdatePayload,
): Match[] {
  const nextMatches: Match[] = matches.map((m) => ({
    ...m,
    score: m.score ? { ...m.score } : null,
  }));
  const byId = new Map(nextMatches.map((m) => [m.id, m]));
  const target = byId.get(matchId);
  if (!target) return matches;

  const oldWinner = target.winner;
  const newWinner = payload.winner !== undefined ? payload.winner : target.winner;
  const winnerChanged = oldWinner !== newWinner;

  // Apply updates to target match
  target.winner = newWinner;
  if (payload.runnerUp !== undefined) {
    target.runnerUp = payload.runnerUp;
  } else if (winnerChanged && target.eliminatorStage === '3-way') {
    target.runnerUp = null;
  }
  if (payload.score !== undefined) {
    target.score = payload.score;
  }
  if (payload.screenshotId !== undefined) {
    target.screenshotId = payload.screenshotId;
  }

  if (winnerChanged) {
    // Cascade-reset all dependent downstream matches first (except keep the immediate fed slot updated below)
    const depIds = getDependentMatchIds(nextMatches, matchId);
    const depSet = new Set(depIds);

    for (const depId of depIds) {
      const dep = byId.get(depId);
      if (!dep) continue;

      dep.winner = null;
      dep.runnerUp = null;
      dep.score = null;
      dep.screenshotId = null;

      // Clear slots sourced from any other match inside the cascade chain (or from this match before re-filling)
      if (dep.sourceMatchA === matchId || (dep.sourceMatchA && depSet.has(dep.sourceMatchA))) {
        dep.teamA = null;
      }
      if (dep.sourceMatchB === matchId || (dep.sourceMatchB && depSet.has(dep.sourceMatchB))) {
        dep.teamB = null;
      }
    }

    // Advance newWinner (or null) into immediate next slots
    if (target.nextMatchId && target.nextSlot) {
      const next = byId.get(target.nextMatchId);
      if (next) {
        next[target.nextSlot] = newWinner;
      }
    }

    // Propagate Round 3 winners into Final League matches
    if (target.round === 3) {
      for (const m of nextMatches) {
        if (m.round === 'league') {
          if (m.sourceMatchA === target.id) m.teamA = newWinner;
          if (m.sourceMatchB === target.id) m.teamB = newWinner;
        }
      }
    }
  }

  return syncEliminatorMatches(nextMatches, teams);
}

/**
 * Randomly shuffles team seeds 1..24 and resets the bracket to a fresh Round 1 state.
 * Pass a custom RNG for deterministic unit tests.
 */
export function shuffleSeeds(
  teams: Team[],
  leagueMode: LeagueMode = 'single',
  rng: () => number = Math.random,
): { teams: Team[]; matches: Match[] } {
  const indices = teams.map((_, idx) => idx);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const shuffledTeams = teams.map((team, idx) => ({
    ...team,
    seed: indices[idx] + 1,
  }));
  return {
    teams: shuffledTeams,
    matches: createInitialBracket(shuffledTeams, leagueMode),
  };
}

/**
 * Determines the current active round stage and summary stats for the navigator and HUD.
 */
export function getTournamentProgress(matches: Match[], teams: Team[]) {
  const r1 = matches.filter((m) => m.round === 1);
  const r2 = matches.filter((m) => m.round === 2);
  const r3 = matches.filter((m) => m.round === 3);
  const league = matches.filter((m) => m.round === 'league');
  const eliminators = matches.filter((m) => m.round === 'eliminator');

  const r1Done = r1.length > 0 && r1.every((m) => m.winner !== null);
  const r2Done = r2.length > 0 && r2.every((m) => m.winner !== null);
  const r3Done = r3.length > 0 && r3.every((m) => m.winner !== null);
  const leagueDone = league.length > 0 && league.every((m) => m.winner !== null);
  const podium = getFinalPodium(matches, teams);

  const playable = matches;
  const completedCount = playable.filter((m) => m.winner !== null).length;
  const remainingCount = playable.length - completedCount;

  let currentRound: 1 | 2 | 3 | 'league' | 'eliminator' | 'champion' = 1;
  if (podium) currentRound = 'champion';
  else if (eliminators.length > 0) currentRound = 'eliminator';
  else if (r3Done) currentRound = 'league';
  else if (r2Done) currentRound = 3;
  else if (r1Done) currentRound = 2;

  return {
    r1Done,
    r2Done,
    r3Done,
    leagueDone,
    hasEliminator: eliminators.length > 0,
    podium,
    completedCount,
    totalCount: playable.length,
    remainingCount,
    currentRound,
  };
}
