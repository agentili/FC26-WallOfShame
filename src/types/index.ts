/**
 * FC26 Wall of Shame - Type Definitions
 * 4 giocatori fissi: Alessandro, Lorenzo, Aldo, Luigi
 */

export type PlayerName = 'Alessandro' | 'Lorenzo' | 'Aldo' | 'Luigi';

export const PLAYERS: PlayerName[] = ['Alessandro', 'Lorenzo', 'Aldo', 'Luigi'];

// Tutte le 6 coppie possibili (ordinate alfabeticamente per consistenza)
export type PairKey =
  | 'Alessandro-Aldo'
  | 'Alessandro-Lorenzo'
  | 'Alessandro-Luigi'
  | 'Aldo-Lorenzo'
  | 'Aldo-Luigi'
  | 'Lorenzo-Luigi';

export const ALL_PAIRS: PairKey[] = [
  'Alessandro-Aldo',
  'Alessandro-Lorenzo',
  'Alessandro-Luigi',
  'Aldo-Lorenzo',
  'Aldo-Luigi',
  'Lorenzo-Luigi'
];

export function normalizePair(p1: PlayerName, p2: PlayerName): PairKey {
  const sorted = [p1, p2].sort();
  return `${sorted[0]}-${sorted[1]}` as PairKey;
}

export function getPairPlayers(pair: PairKey): [PlayerName, PlayerName] {
  return pair.split('-') as [PlayerName, PlayerName];
}

export type MatchResult = 'teamA_win' | 'draw' | 'teamB_win';

export interface Match {
  id: string;
  date: string; // ISO date string YYYY-MM-DD
  teamA: [PlayerName, PlayerName];
  teamB: [PlayerName, PlayerName];
  result: MatchResult;
  // Derivato: chi ha vinto
  winner?: 'teamA' | 'teamB' | 'draw';
  createdAt: string; // ISO timestamp
}

export interface PlayerStats {
  name: PlayerName;
  matchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number; // 0-100
  points: number; // V=3, P=1, S=0
  currentStreak: number; // + per vittorie consecutive, - per sconfitte consecutive
  streakType: 'win' | 'loss' | 'draw' | 'none';
}

export interface PairStats {
  pair: PairKey;
  players: [PlayerName, PlayerName];
  matchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
  points: number;
  currentStreak: number;
  streakType: 'win' | 'loss' | 'draw' | 'none';
}

export interface LeaderboardData {
  players: PlayerStats[];
  pairs: PairStats[];
  lastUpdated: string;
}

export interface FunFact {
  type: 'streak' | 'dominance' | 'comeback' | 'rivalry' | 'milestone';
  text: string;
  players: PlayerName[];
  emoji: string;
}