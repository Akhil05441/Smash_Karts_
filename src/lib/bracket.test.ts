import { describe, expect, it } from 'vitest';
import { createDefaultTeams } from '../assets/teams';
import {
  applyMatchResult,
  calculateStandings,
  createInitialBracket,
  detectLeagueTie,
  getAffectedDependentMatches,
  getDependentMatchIds,
  getFinalistIds,
  getFinalPodium,
  shuffleSeeds,
} from './bracket';
import type { Match } from '../types/tournament';

function completeKnockouts(matches: Match[], teams = createDefaultTeams()): Match[] {
  let state = matches;
  // Round 1: pick teamA in all 12 matches
  for (const m of state.filter((x) => x.round === 1)) {
    state = applyMatchResult(state, teams, m.id, { winner: m.teamA! });
  }
  // Round 2: pick teamA in all 6 matches
  for (const m of state.filter((x) => x.round === 2)) {
    const fresh = state.find((x) => x.id === m.id)!;
    state = applyMatchResult(state, teams, m.id, { winner: fresh.teamA! });
  }
  // Round 3: pick teamA (left side) in all 3 matches
  for (const m of state.filter((x) => x.round === 3)) {
    const fresh = state.find((x) => x.id === m.id)!;
    state = applyMatchResult(state, teams, m.id, { winner: fresh.teamA! });
  }
  return state;
}

describe('Smash Karts Bracket State Machine', () => {
  it('generates exact 24-team compressing bracket structure', () => {
    const teams = createDefaultTeams();
    const matches = createInitialBracket(teams);

    const r1 = matches.filter((m) => m.round === 1);
    const r2 = matches.filter((m) => m.round === 2);
    const r3 = matches.filter((m) => m.round === 3);
    const league = matches.filter((m) => m.round === 'league');

    expect(r1).toHaveLength(12);
    expect(r1.filter((m) => m.side === 'left')).toHaveLength(6);
    expect(r1.filter((m) => m.side === 'right')).toHaveLength(6);
    expect(r2).toHaveLength(6);
    expect(r2.filter((m) => m.side === 'left')).toHaveLength(3);
    expect(r2.filter((m) => m.side === 'right')).toHaveLength(3);
    expect(r3).toHaveLength(3);
    expect(league).toHaveLength(3);

    // Every team A..X appears once in Round 1
    const placedTeams = r1.flatMap((m) => [m.teamA, m.teamB]);
    expect(new Set(placedTeams).size).toBe(24);
  });

  it('auto-advances winners through R1 -> R2 -> R3 -> Final League', () => {
    const teams = createDefaultTeams();
    let matches = createInitialBracket(teams);

    // R1-L1: Team A vs Team B -> Team B wins -> advances to R2-L1.teamA
    matches = applyMatchResult(matches, teams, 'R1-L1', { winner: 'team-b' });
    expect(matches.find((m) => m.id === 'R2-L1')?.teamA).toBe('team-b');

    // R1-L2: Team C vs Team D -> Team C wins -> advances to R2-L1.teamB
    matches = applyMatchResult(matches, teams, 'R1-L2', { winner: 'team-c' });
    expect(matches.find((m) => m.id === 'R2-L1')?.teamB).toBe('team-c');

    // R2-L1: Team B wins -> advances to R3-1.teamA
    matches = applyMatchResult(matches, teams, 'R2-L1', { winner: 'team-b' });
    expect(matches.find((m) => m.id === 'R3-1')?.teamA).toBe('team-b');

    // R1-R1, R1-R2 -> R2-R1 -> R3-1.teamB
    matches = applyMatchResult(matches, teams, 'R1-R1', { winner: 'team-m' });
    matches = applyMatchResult(matches, teams, 'R1-R2', { winner: 'team-o' });
    matches = applyMatchResult(matches, teams, 'R2-R1', { winner: 'team-o' });
    expect(matches.find((m) => m.id === 'R3-1')?.teamB).toBe('team-o');

    // R3-1: Team O wins -> advances to FL-1.teamA and FL-3.teamA
    matches = applyMatchResult(matches, teams, 'R3-1', { winner: 'team-o' });
    expect(matches.find((m) => m.id === 'FL-1')?.teamA).toBe('team-o');
    expect(matches.find((m) => m.id === 'FL-3')?.teamA).toBe('team-o');
  });

  it('detects dependent matches and cascade-resets downstream winners and screenshots when earlier result changes', () => {
    const teams = createDefaultTeams();
    let matches = completeKnockouts(createInitialBracket(teams), teams);

    // Finalists are team-a (R3-1), team-e (R3-2), team-i (R3-3)
    expect(getFinalistIds(matches)).toEqual(['team-a', 'team-e', 'team-i']);

    // Attach a screenshot & result in R2-L1 and FL-1
    matches = applyMatchResult(matches, teams, 'R2-L1', {
      winner: 'team-a',
      screenshotId: 'shot-r2-l1',
      score: { teamA: '10', teamB: '4' },
    });
    matches = applyMatchResult(matches, teams, 'FL-1', {
      winner: 'team-a',
      screenshotId: 'shot-fl-1',
    });

    const deps = getDependentMatchIds(matches, 'R1-L1');
    expect(deps).toContain('R2-L1');
    expect(deps).toContain('R3-1');
    expect(deps).toContain('FL-1');
    expect(deps).toContain('FL-3');

    const affected = getAffectedDependentMatches(matches, 'R1-L1');
    expect(affected.map((m) => m.id)).toEqual(
      expect.arrayContaining(['R2-L1', 'R3-1', 'FL-1']),
    );

    // Now change R1-L1 winner from team-a to team-b
    matches = applyMatchResult(matches, teams, 'R1-L1', { winner: 'team-b' });

    const r2l1 = matches.find((m) => m.id === 'R2-L1')!;
    const r31 = matches.find((m) => m.id === 'R3-1')!;
    const fl1 = matches.find((m) => m.id === 'FL-1')!;

    expect(r2l1.teamA).toBe('team-b');
    expect(r2l1.teamB).toBe('team-c'); // Unaffected sibling branch preserved!
    expect(r2l1.winner).toBeNull();
    expect(r2l1.screenshotId).toBeNull();
    expect(r31.teamA).toBeNull();
    expect(r31.winner).toBeNull();
    expect(fl1.teamA).toBeNull();
    expect(fl1.winner).toBeNull();
    expect(fl1.screenshotId).toBeNull();

    // Unrelated branch (R2-L2) stays intact
    expect(matches.find((m) => m.id === 'R2-L2')?.winner).toBe('team-e');
  });

  it('calculates Final League standings and crowns Champion cleanly when no tie occurs (2-1-0)', () => {
    const teams = createDefaultTeams();
    let matches = completeKnockouts(createInitialBracket(teams), teams);
    // Finalists: team-a, team-e, team-i
    // FL-1: team-a vs team-e -> team-a wins
    // FL-2: team-e vs team-i -> team-e wins
    // FL-3: team-a vs team-i -> team-a wins
    matches = applyMatchResult(matches, teams, 'FL-1', { winner: 'team-a' });
    matches = applyMatchResult(matches, teams, 'FL-2', { winner: 'team-e' });
    matches = applyMatchResult(matches, teams, 'FL-3', { winner: 'team-a' });

    const standings = calculateStandings(matches, teams);
    expect(standings.map((s) => [s.teamId, s.points, s.rank])).toEqual([
      ['team-a', 6, 1],
      ['team-e', 3, 2],
      ['team-i', 0, 3],
    ]);

    expect(detectLeagueTie(matches, teams).type).toBe('none');
    expect(matches.filter((m) => m.round === 'eliminator')).toHaveLength(0);

    const podium = getFinalPodium(matches, teams);
    expect(podium?.first.id).toBe('team-a');
    expect(podium?.second.id).toBe('team-e');
    expect(podium?.third.id).toBe('team-i');
  });

  it('triggers 3-way Sudden Death Eliminator on 1-1-1 tie and resolves direct or via 2nd-place playoff', () => {
    const teams = createDefaultTeams();
    let matches = completeKnockouts(createInitialBracket(teams), teams);
    // Rock-paper-scissors: a > e, e > i, i > a -> 3 pts each!
    matches = applyMatchResult(matches, teams, 'FL-1', { winner: 'team-a' });
    matches = applyMatchResult(matches, teams, 'FL-2', { winner: 'team-e' });
    matches = applyMatchResult(matches, teams, 'FL-3', { winner: 'team-i' });

    const tie = detectLeagueTie(matches, teams);
    expect(tie.type).toBe('3-way');
    expect(tie.tiedTeamIds).toHaveLength(3);

    const elim1 = matches.find((m) => m.id === 'ELIM-1');
    expect(elim1).toBeDefined();
    expect(elim1?.eliminatorStage).toBe('3-way');
    expect(elim1?.teamA).toBe('team-a');
    expect(elim1?.teamB).toBe('team-e');
    expect(elim1?.teamC).toBe('team-i');
    expect(getFinalPodium(matches, teams)).toBeNull();

    // Case 1: Pick only 1st place in ELIM-1 -> automatically spawns ELIM-2 for 2nd/3rd place!
    matches = applyMatchResult(matches, teams, 'ELIM-1', { winner: 'team-e' });
    const elim2 = matches.find((m) => m.id === 'ELIM-2');
    expect(elim2).toBeDefined();
    expect(elim2?.teamA).toBe('team-a');
    expect(elim2?.teamB).toBe('team-i');
    expect(getFinalPodium(matches, teams)).toBeNull();

    // Resolve ELIM-2 -> full podium decided!
    matches = applyMatchResult(matches, teams, 'ELIM-2', { winner: 'team-i' });
    const podium = getFinalPodium(matches, teams);
    expect(podium?.first.id).toBe('team-e');
    expect(podium?.second.id).toBe('team-i');
    expect(podium?.third.id).toBe('team-a');

    // Case 2: Resolve all 3 spots directly inside ELIM-1 (winner + runnerUp) -> removes ELIM-2
    matches = applyMatchResult(matches, teams, 'ELIM-1', {
      winner: 'team-a',
      runnerUp: 'team-e',
    });
    expect(matches.find((m) => m.id === 'ELIM-2')).toBeUndefined();
    const podiumDirect = getFinalPodium(matches, teams);
    expect(podiumDirect?.first.id).toBe('team-a');
    expect(podiumDirect?.second.id).toBe('team-e');
    expect(podiumDirect?.third.id).toBe('team-i');
  });

  it('triggers 2-way Sudden Death Eliminator for 1st place or 2nd/3rd place ties (Double Round-Robin)', () => {
    const teams = createDefaultTeams();
    let matches = completeKnockouts(createInitialBracket(teams, 'double'), teams);

    // Double round-robin: 6 matches (FL-1..FL-6)
    // Scenario A: 2-way tie for 1st (team-a: 3W, team-e: 3W, team-i: 0W)
    matches = applyMatchResult(matches, teams, 'FL-1', { winner: 'team-a' }); // a > e
    matches = applyMatchResult(matches, teams, 'FL-4', { winner: 'team-e' }); // e > a
    matches = applyMatchResult(matches, teams, 'FL-2', { winner: 'team-e' }); // e > i
    matches = applyMatchResult(matches, teams, 'FL-5', { winner: 'team-e' }); // e > i
    matches = applyMatchResult(matches, teams, 'FL-3', { winner: 'team-a' }); // a > i
    matches = applyMatchResult(matches, teams, 'FL-6', { winner: 'team-a' }); // a > i

    const tie1st = detectLeagueTie(matches, teams);
    expect(tie1st.type).toBe('2-way-1st');
    const elim1st = matches.find((m) => m.id === 'ELIM-1')!;
    expect(elim1st.eliminatorStage).toBe('2-way-1st');
    expect([elim1st.teamA, elim1st.teamB].sort()).toEqual(['team-a', 'team-e']);

    matches = applyMatchResult(matches, teams, 'ELIM-1', { winner: 'team-e' });
    const podium1st = getFinalPodium(matches, teams)!;
    expect(podium1st.first.id).toBe('team-e');
    expect(podium1st.second.id).toBe('team-a');
    expect(podium1st.third.id).toBe('team-i');

    // Scenario B: Change FL-4 so team-a sweeps (4W) and team-e & team-i split (1W each) -> 2-way tie for 2nd/3rd!
    matches = applyMatchResult(matches, teams, 'FL-4', { winner: 'team-a' }); // a > e
    matches = applyMatchResult(matches, teams, 'FL-5', { winner: 'team-i' }); // i > e
    // Now team-a: 4W (12pts), team-e: 1W (3pts), team-i: 1W (3pts)
    const tie2nd = detectLeagueTie(matches, teams);
    expect(tie2nd.type).toBe('2-way-2nd');
    const elim2nd = matches.find((m) => m.id === 'ELIM-1')!;
    expect(elim2nd.eliminatorStage).toBe('2-way-2nd');
    expect([elim2nd.teamA, elim2nd.teamB].sort()).toEqual(['team-e', 'team-i']);

    matches = applyMatchResult(matches, teams, 'ELIM-1', { winner: 'team-i' });
    const podium2nd = getFinalPodium(matches, teams)!;
    expect(podium2nd.first.id).toBe('team-a');
    expect(podium2nd.second.id).toBe('team-i');
    expect(podium2nd.third.id).toBe('team-e');
  });

  it('shuffles all 24 team seeds cleanly and rebuilds bracket', () => {
    const teams = createDefaultTeams();
    let seed = 42;
    const deterministicRng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const { teams: shuffled, matches } = shuffleSeeds(teams, 'single', deterministicRng);
    expect(shuffled).toHaveLength(24);
    expect(new Set(shuffled.map((t) => t.seed)).size).toBe(24);
    expect(shuffled.some((t, i) => t.seed !== i + 1)).toBe(true);
    expect(matches.filter((m) => m.round === 1)).toHaveLength(12);
  });
});
