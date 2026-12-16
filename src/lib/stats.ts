import type {
  Match,
  PlayerName,
  PairKey,
  PlayerStats,
  PairStats,
  MatchResult,
  LeaderboardData,
  FunFact,
  SortBy,
} from '../types';

import {
  PLAYER_NAMES,
  ALL_PAIRS,
  POINTS,
  MATCH_RESULT_LABELS,
  MATCH_MILESTONES,
  MIN_LOSSES_FOR_RIVALRY_FACT,
  MIN_STREAK_FOR_FACT,
  type StreakResult,
  calculateWinner,
  getScore,
  isWinner,
  normalizePair,
  getPairPlayers,
  calculateStreak,
  createInitialPlayerStats,
  createInitialPairStats,
  createEmptyPlayerResults,
  createEmptyPairResults,
  mapResultToStreak,
} from './constants';

/**
 * Compute statistics for each player from match history
 * @param matches - Array of matches (will be sorted chronologically internally)
 * @param sortBy - Sort criteria: 'points' (default), 'ppg', or 'winrate'
 * @returns Sorted array of player statistics
 */
export function computePlayerStats(matches: Match[], sortBy: SortBy = 'points'): PlayerStats[] {
  // Initialize stats for all players
  const stats = createInitialPlayerStats();
  const playerResults = createEmptyPlayerResults();

  // Sort matches chronologically (oldest first) for correct streak calculation
  const sortedMatches = [...matches].sort((a, b) => a.date.localeCompare(b.date));

  // Process each match in chronological order
  for (const match of sortedMatches) {
    const winner = calculateWinner(match.result);
    const [teamA_p1, teamA_p2] = match.teamA;
    const [teamB_p1, teamB_p2] = match.teamB;

    // Process Team A players
    for (const player of [teamA_p1, teamA_p2]) {
      updatePlayerStats(stats[player], match, 'teamA', winner, playerResults[player]);
    }

    // Process Team B players
    for (const player of [teamB_p1, teamB_p2]) {
      updatePlayerStats(stats[player], match, 'teamB', winner, playerResults[player]);
    }
  }

  // Calculate derived stats (win rate, streak) for each player
  for (const player of PLAYER_NAMES) {
    finalizePlayerStats(stats[player], playerResults[player]);
  }

  // Sort by selected criteria
  const playerArray = PLAYER_NAMES.map((name) => stats[name]);
  switch (sortBy) {
    case 'ppg':
      return playerArray.sort(compareStatsByPPG);
    case 'winrate':
      return playerArray.sort((a, b) => b.winRate - a.winRate || b.wins - a.wins);
    default: // 'points'
      return playerArray.sort(compareStats);
  }
}

/**
 * Update player stats for a single match
 * @param stats - Player stats object to mutate
 * @param match - Match data
 * @param team - Player's team ('teamA' or 'teamB')
 * @param winner - Match winner
 * @param results - Player's streak results array to append to
 */
function updatePlayerStats(
  stats: PlayerStats,
  match: Match,
  team: 'teamA' | 'teamB',
  winner: 'teamA' | 'teamB' | 'draw',
  results: StreakResult[]
): void {
  stats.matchesPlayed++;

  const streakResult = mapResultToStreak(match.result, team);
  results.push(streakResult);

  if (winner === team) {
    stats.wins++;
    stats.points += POINTS.WIN;
  } else if (winner === 'draw') {
    stats.draws++;
    stats.points += POINTS.DRAW;
  } else {
    stats.losses++;
    // No points for loss
  }
}

/**
 * Calculate derived stats (win rate, streak) for a player
 * @param stats - Player stats object to mutate
 * @param results - Player's streak results array
 */
function finalizePlayerStats(stats: PlayerStats, results: StreakResult[]): void {
  stats.winRate = stats.matchesPlayed > 0
    ? Math.round((stats.wins / stats.matchesPlayed) * 100)
    : 0;

  stats.pointsPerGame = stats.matchesPlayed > 0
    ? Number((stats.points / stats.matchesPlayed).toFixed(2))
    : 0;

  const { count, type } = calculateStreak(results);
  stats.currentStreak = count;
  stats.streakType = type;
}

/**
 * Compare two stats objects for sorting (points DESC, then win rate, then wins)
 * Works for both PlayerStats and PairStats
 */
function compareStats(a: { points: number; winRate: number; wins: number }, b: { points: number; winRate: number; wins: number }): number {
  if (b.points !== a.points) return b.points - a.points;
  if (b.winRate !== a.winRate) return b.winRate - a.winRate;
  return b.wins - a.wins;
}

/**
 * Compare two stats objects for sorting by PT/PG (points per game DESC, then win rate, then wins)
 * Works for both PlayerStats and PairStats
 */
function compareStatsByPPG(a: { pointsPerGame: number; winRate: number; wins: number }, b: { pointsPerGame: number; winRate: number; wins: number }): number {
  if (b.pointsPerGame !== a.pointsPerGame) return b.pointsPerGame - a.pointsPerGame;
  if (b.winRate !== a.winRate) return b.winRate - a.winRate;
  return b.wins - a.wins;
}

/**
 * Compute statistics for each pair from match history
 * @param matches - Array of matches (will be sorted chronologically internally)
 * @param sortBy - Sort criteria: 'points' (default), 'ppg', or 'winrate'
 * @returns Sorted array of pair statistics
 */
export function computePairStats(matches: Match[], sortBy: SortBy = 'points'): PairStats[] {
  const pairMap = createInitialPairStats();
  const pairResults = createEmptyPairResults();

  const sortedMatches = [...matches].sort((a, b) => a.date.localeCompare(b.date));

  for (const match of sortedMatches) {
    const winner = calculateWinner(match.result);
    const teamAPair = normalizePair(match.teamA[0], match.teamA[1]);
    const teamBPair = normalizePair(match.teamB[0], match.teamB[1]);

    // Process Team A pair
    updatePairStats(pairMap[teamAPair], match, 'teamA', winner, pairResults[teamAPair]);

    // Process Team B pair
    updatePairStats(pairMap[teamBPair], match, 'teamB', winner, pairResults[teamBPair]);
  }

  // Calculate derived stats for each pair
  for (const pair of ALL_PAIRS) {
    const stats = pairMap[pair];
    const results = pairResults[pair];
    finalizePairStats(stats, results);
  }

  // Only teams with at least one recorded match appear in the standings
  const pairArray = Object.values(pairMap).filter((pair) => pair.matchesPlayed > 0);
  switch (sortBy) {
    case 'ppg':
      return pairArray.sort(compareStatsByPPG);
    case 'winrate':
      return pairArray.sort((a, b) => b.winRate - a.winRate || b.wins - a.wins);
    default: // 'points'
      return pairArray.sort(compareStats);
  }
}

/**
 * Update pair stats for a single match
 * @param stats - Pair stats object to mutate
 * @param match - Match data
 * @param team - Pair's team ('teamA' or 'teamB')
 * @param winner - Match winner
 * @param results - Pair's streak results array to append to
 */
function updatePairStats(
  stats: PairStats,
  match: Match,
  team: 'teamA' | 'teamB',
  winner: 'teamA' | 'teamB' | 'draw',
  results: StreakResult[]
): void {
  stats.matchesPlayed++;

  const streakResult = mapResultToStreak(match.result, team);
  results.push(streakResult);

  if (winner === team) {
    stats.wins++;
    stats.points += POINTS.WIN;
  } else if (winner === 'draw') {
    stats.draws++;
    stats.points += POINTS.DRAW;
  } else {
    stats.losses++;
  }
}

/**
 * Calculate derived stats (win rate, streak) for a pair
 * @param stats - Pair stats object to mutate
 * @param results - Pair's streak results array
 */
function finalizePairStats(stats: PairStats, results: StreakResult[]): void {
  stats.winRate = stats.matchesPlayed > 0
    ? Math.round((stats.wins / stats.matchesPlayed) * 100)
    : 0;

  stats.pointsPerGame = stats.matchesPlayed > 0
    ? Number((stats.points / stats.matchesPlayed).toFixed(2))
    : 0;

  const { count, type } = calculateStreak(results);
  stats.currentStreak = count;
  stats.streakType = type;
}

/**
 * Generate fun facts from computed statistics
 * @param playerStats - Computed player statistics
 * @param pairStats - Computed pair statistics
 * @param matches - All matches
 * @returns Array of fun facts
 */
export function generateFunFacts(
  playerStats: PlayerStats[],
  pairStats: PairStats[],
  matches: Match[]
): FunFact[] {
  if (matches.length === 0) return [];

  const facts: FunFact[] = [];

  // Top player
  addTopPlayerFact(facts, playerStats[0]);

  // Top pair
  addTopPairFact(facts, pairStats[0]);

  // Player streaks
  addPlayerStreakFacts(facts, playerStats);

  // Pair streaks
  addPairStreakFacts(facts, pairStats);

  // Last match fact
  addLastMatchFact(facts, matches[matches.length - 1]);

  // Milestone facts
  addMilestoneFacts(facts, matches.length);

  // Rivalry fact
  addRivalryFact(facts, pairStats[pairStats.length - 1]);

  return facts;
}

function addTopPlayerFact(facts: FunFact[], topPlayer: PlayerStats): void {
  facts.push({
    type: 'dominance',
    text: `${topPlayer.name} comanda la classifica con ${topPlayer.points} punti (${topPlayer.wins}V ${topPlayer.draws}P ${topPlayer.losses}S)`,
    players: [topPlayer.name],
    emoji: '👑',
  });
}

function addTopPairFact(facts: FunFact[], topPair: PairStats): void {
  facts.push({
    type: 'dominance',
    text: `La coppia ${topPair.players.join(' + ')} è imbattibile: ${topPair.wins} vittorie su ${topPair.matchesPlayed} partite (${topPair.winRate}% win rate)`,
    players: topPair.players,
    emoji: '🤝',
  });
}

function addPlayerStreakFacts(facts: FunFact[], playerStats: PlayerStats[]): void {
  for (const player of playerStats) {
    if (player.currentStreak >= MIN_STREAK_FOR_FACT) {
      if (player.streakType === 'win') {
        facts.push({
          type: 'streak',
          text: `${player.name} è in fiamme! ${player.currentStreak} vittorie consecutive 🔥`,
          players: [player.name],
          emoji: '🔥',
        });
      } else if (player.streakType === 'loss') {
        facts.push({
          type: 'streak',
          text: `${player.name} non ne azzecca una: ${player.currentStreak} sconfitte di fila 😭`,
          players: [player.name],
          emoji: '😭',
        });
      }
    }
  }
}

function addPairStreakFacts(facts: FunFact[], pairStats: PairStats[]): void {
  for (const pair of pairStats) {
    if (pair.currentStreak >= MIN_STREAK_FOR_FACT && pair.streakType === 'win') {
      facts.push({
        type: 'streak',
        text: `${pair.players.join(' + ')} volano: ${pair.currentStreak} W di fila! 🚀`,
        players: pair.players,
        emoji: '🚀',
      });
    }
  }
}

function addLastMatchFact(facts: FunFact[], lastMatch: Match): void {
  if (!lastMatch) return;

  const winner = calculateWinner(lastMatch.result);
  if (winner !== 'draw') {
    const winningTeam = winner === 'teamA' ? lastMatch.teamA : lastMatch.teamB;
    facts.push({
      type: 'comeback',
      text: `Ultima partita: ${winningTeam.join(' + ')} hanno umiliato gli avversari ⚽`,
      players: winningTeam,
      emoji: '⚽',
    });
  } else {
    facts.push({
      type: 'comeback',
      text: `Ultima partita: pareggio noioso, tutti a casa amici come prima 🤝`,
      players: [...lastMatch.teamA, ...lastMatch.teamB],
      emoji: '🤝',
    });
  }
}

function addMilestoneFacts(facts: FunFact[], totalMatches: number): void {
  for (const milestone of MATCH_MILESTONES) {
    if (totalMatches === milestone) {
      facts.push({
        type: 'milestone',
        text: `🎉 ${milestone} partite giocate! Il Wall of Shame è ufficiale!`,
        players: [...PLAYER_NAMES],
        emoji: '🎉',
      });
      break;
    }
  }
}

function addRivalryFact(facts: FunFact[], worstPair: PairStats): void {
  if (worstPair.losses >= MIN_LOSSES_FOR_RIVALRY_FACT) {
    facts.push({
      type: 'rivalry',
      text: `${worstPair.players.join(' + ')} sono il bersaglio preferito: ${worstPair.losses} ko 🎯`,
      players: worstPair.players,
      emoji: '🎯',
    });
  }
}

/**
 * Compute complete leaderboard from match history
 * @param matches - Array of matches
 * @param sortBy - Sort criteria: 'points' (default), 'ppg', or 'winrate'
 * @returns Complete leaderboard data
 */
export function computeLeaderboard(matches: Match[], sortBy: SortBy = 'points'): LeaderboardData {
  return {
    players: computePlayerStats(matches, sortBy),
    pairs: computePairStats(matches, sortBy),
    lastUpdated: new Date().toISOString(),
  };
}