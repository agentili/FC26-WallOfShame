/**
 * FC26 Wall of Shame - Type Definitions
 * 8 giocatori fissi: Alessandro, Lorenzo, Aldo, Luigi, Alessio, Roberto, Flavio, Matteo
 */

export type PlayerName = 'Alessandro' | 'Lorenzo' | 'Aldo' | 'Luigi' | 'Alessio' | 'Roberto' | 'Flavio' | 'Matteo';

export const PLAYERS: PlayerName[] = ['Alessandro', 'Lorenzo', 'Aldo', 'Luigi', 'Alessio', 'Roberto', 'Flavio', 'Matteo'];

// Tutte le 28 coppie possibili (ogni coppia ordinata alfabeticamente per consistenza con normalizePair)
export type PairKey =
  | 'Alessandro-Lorenzo'
  | 'Aldo-Alessandro'
  | 'Alessandro-Luigi'
  | 'Alessandro-Alessio'
  | 'Alessandro-Roberto'
  | 'Alessandro-Flavio'
  | 'Alessandro-Matteo'
  | 'Aldo-Lorenzo'
  | 'Lorenzo-Luigi'
  | 'Alessio-Lorenzo'
  | 'Lorenzo-Roberto'
  | 'Flavio-Lorenzo'
  | 'Lorenzo-Matteo'
  | 'Aldo-Luigi'
  | 'Aldo-Alessio'
  | 'Aldo-Roberto'
  | 'Aldo-Flavio'
  | 'Aldo-Matteo'
  | 'Alessio-Luigi'
  | 'Luigi-Roberto'
  | 'Flavio-Luigi'
  | 'Luigi-Matteo'
  | 'Alessio-Roberto'
  | 'Alessio-Flavio'
  | 'Alessio-Matteo'
  | 'Flavio-Roberto'
  | 'Matteo-Roberto'
  | 'Flavio-Matteo';

export const ALL_PAIRS: PairKey[] = [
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
  'Flavio-Matteo'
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

export type SortBy = 'points' | 'ppg' | 'winrate';

export interface PlayerStats {
  name: PlayerName;
  matchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number; // 0-100
  points: number; // V=3, P=1, S=0
  pointsPerGame: number; // Punti per partita giocata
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
  pointsPerGame: number; // Punti per partita giocata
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