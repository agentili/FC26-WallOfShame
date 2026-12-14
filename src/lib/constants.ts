/**
 * FC26 Wall of Shame - Constants & Configuration
 * Single source of truth for all fixed values
 */

// ============================================================================
// PLAYER CONFIGURATION
// ============================================================================

/** Fixed player names in display order */
export const PLAYER_NAMES = ['Alessandro', 'Lorenzo', 'Aldo', 'Luigi', 'Alessio', 'Roberto', 'Flavio', 'Matteo'] as const;

/** Player name type derived from the constant array */
export type PlayerName = (typeof PLAYER_NAMES)[number];

// ============================================================================
// TEAM CONFIGURATION
// ============================================================================

/** Team labels used throughout the app */
export const TEAM_LABELS = {
  A: 'SQUADRA A',
  B: 'SQUADRA B',
} as const;

/** Team color associations */
export const TEAM_COLORS = {
  A: { primary: '#39ff14', label: 'win' },    // neon green
  B: { primary: '#ff6b00', label: 'loss' },   // neon orange
} as const;

// ============================================================================
// PAIR CONFIGURATION
// ============================================================================

/** All 28 possible pairs from 8 players (each pair alphabetically sorted for consistency) */
export const ALL_PAIRS = [
  'Alessandro-Lorenzo',
  'Aldo-Alessandro',
  'Alessandro-Luigi',
  'Alessandro-Alessio',
  'Alessandro-Roberto',
  'Alessandro-Flavio',
  'Alessandro-Matteo',
  'Aldo-Lorenzo',
  'Lorenzo-Luigi',
  'Alessio-Lorenzo',
  'Lorenzo-Roberto',
  'Flavio-Lorenzo',
  'Lorenzo-Matteo',
  'Aldo-Luigi',
  'Aldo-Alessio',
  'Aldo-Roberto',
  'Aldo-Flavio',
  'Aldo-Matteo',
  'Alessio-Luigi',
  'Luigi-Roberto',
  'Flavio-Luigi',
  'Luigi-Matteo',
  'Alessio-Roberto',
  'Alessio-Flavio',
  'Alessio-Matteo',
  'Flavio-Roberto',
  'Matteo-Roberto',
  'Flavio-Matteo',
] as const;

export type PairKey = (typeof ALL_PAIRS)[number];

/**
 * Normalize a pair to canonical alphabetical order
 * @param p1 - First player name
 * @param p2 - Second player name
 * @returns Normalized pair key (alphabetically sorted)
 */
export function normalizePair(p1: PlayerName, p2: PlayerName): PairKey {
  const sorted = [p1, p2].sort();
  return `${sorted[0]}-${sorted[1]}` as PairKey;
}

/**
 * Extract player names from a pair key
 * @param pair - Pair key in format "Player1-Player2"
 * @returns Tuple of the two player names
 */
export function getPairPlayers(pair: PairKey): [PlayerName, PlayerName] {
  return pair.split('-') as [PlayerName, PlayerName];
}

// ============================================================================
// MATCH CONFIGURATION
// ============================================================================

/** Possible match results */
export type MatchResult = 'teamA_win' | 'draw' | 'teamB_win';

/** Match result labels for display */
export const MATCH_RESULT_LABELS: Record<MatchResult, string> = {
  teamA_win: 'VITTORIA A',
  draw: 'PAREGGIO',
  teamB_win: 'VITTORIA B',
} as const;

/** Match result CSS class suffixes */
export const MATCH_RESULT_CLASSES: Record<MatchResult, string> = {
  teamA_win: 'teamA-win',
  draw: 'draw',
  teamB_win: 'teamB-win',
} as const;

/**
 * Determine match winner from result
 * @param result - Match result type
 * @returns Winner identifier or 'draw'
 */
export function calculateWinner(result: MatchResult): 'teamA' | 'teamB' | 'draw' {
  if (result === 'teamA_win') return 'teamA';
  if (result === 'teamB_win') return 'teamB';
  return 'draw';
}

/**
 * Get score string for a match result
 * @param result - Match result type
 * @returns Score string in format "X - Y"
 */
export function getScore(result: MatchResult): string {
  if (result === 'teamA_win') return '1 - 0';
  if (result === 'teamB_win') return '0 - 1';
  return '1 - 1';
}

/**
 * Check if a team won the match
 * @param result - Match result type
 * @param team - Team to check ('teamA' or 'teamB')
 * @returns True if the team won
 */
export function isWinner(result: MatchResult, team: 'teamA' | 'teamB'): boolean {
  if (result === 'draw') return false;
  const winner = calculateWinner(result);
  return winner === team;
}

// ============================================================================
// SCORING CONFIGURATION
// ============================================================================

/** Points awarded per result type */
export const POINTS = {
  WIN: 3,
  DRAW: 1,
  LOSS: 0,
} as const;

/** Result type for streak tracking */
export type StreakResult = 'W' | 'D' | 'L';

/** Map match result to streak result for a given team */
export function mapResultToStreak(result: MatchResult, team: 'teamA' | 'teamB'): StreakResult {
  const winner = calculateWinner(result);
  if (winner === 'draw') return 'D';
  return winner === team ? 'W' : 'L';
}

// ============================================================================
// STREAK CONFIGURATION
// ============================================================================

/** Minimum streak length to trigger fun facts */
export const MIN_STREAK_FOR_FACT = 3;

/** Streak type labels */
export type StreakType = 'win' | 'loss' | 'draw' | 'none';

/** Map streak result to streak type */
export function mapStreakResultToType(result: StreakResult): StreakType {
  if (result === 'W') return 'win';
  if (result === 'L') return 'loss';
  if (result === 'D') return 'draw';
  return 'none';
}

/**
 * Calculate current streak from result history
 * @param results - Array of streak results (chronological order)
 * @returns Current streak count and type
 */
export function calculateStreak(results: StreakResult[]): { count: number; type: StreakType } {
  if (results.length === 0) {
    return { count: 0, type: 'none' };
  }

  let streak = 0;
  const lastResult = results[results.length - 1];

  for (let i = results.length - 1; i >= 0; i--) {
    if (results[i] === lastResult) {
      streak++;
    } else {
      break;
    }
  }

  return { count: streak, type: mapStreakResultToType(lastResult) };
}

// ============================================================================
// FUN FACTS CONFIGURATION
// ============================================================================

/** Match count milestones for celebration facts */
export const MATCH_MILESTONES = [10, 25, 50, 100, 200] as const;

/** Minimum losses for "worst pair" rivalry fact */
export const MIN_LOSSES_FOR_RIVALRY_FACT = 3;

// ============================================================================
// DATE FORMATTING
// ============================================================================

/**
 * Format ISO date string for Italian locale display
 * @param dateStr - Date string in YYYY-MM-DD format
 * @returns Formatted date like "SAB 5 DIC"
 */
export function formatDateDisplay(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00`);
  return date.toLocaleDateString('it-IT', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).toUpperCase();
}

/**
 * Create ISO date string from Date object
 * @param date - Date object
 * @returns ISO date string YYYY-MM-DD
 */
export function toISODateString(date: Date): string {
  return date.toISOString().split('T')[0];
}

// ============================================================================
// INITIAL STATE FACTORIES
// ============================================================================

/** Create initial empty player stats object */
export function createInitialPlayerStats(): Record<PlayerName, import('../types').PlayerStats> {
  const initial = {
    matchesPlayed: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    winRate: 0,
    points: 0,
    currentStreak: 0,
    streakType: 'none' as const,
  };

  const stats: Record<PlayerName, import('../types').PlayerStats> = {} as Record<
    PlayerName,
    import('../types').PlayerStats
  >;
  for (const name of PLAYER_NAMES) {
    stats[name] = { name, ...initial };
  }
  return stats;
}

/** Create initial empty pair stats object */
export function createInitialPairStats(): Record<PairKey, import('../types').PairStats> {
  const initial = {
    matchesPlayed: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    winRate: 0,
    points: 0,
    currentStreak: 0,
    streakType: 'none' as const,
  };

  const pairs: Record<PairKey, import('../types').PairStats> = {} as any;

  for (const pair of ALL_PAIRS) {
    const [p1, p2] = getPairPlayers(pair);
    pairs[pair] = { pair, players: [p1, p2], ...initial };
  }

  return pairs;
}

/** Create empty streak results tracker for players */
export function createEmptyPlayerResults(): Record<PlayerName, StreakResult[]> {
  const results: Record<PlayerName, StreakResult[]> = {} as Record<PlayerName, StreakResult[]>;
  for (const name of PLAYER_NAMES) {
    results[name] = [];
  }
  return results;
}

/** Create empty streak results tracker for pairs */
export function createEmptyPairResults(): Record<PairKey, StreakResult[]> {
  const results: Record<PairKey, StreakResult[]> = {} as any;

  for (const pair of ALL_PAIRS) {
    results[pair] = [];
  }

  return results;
}