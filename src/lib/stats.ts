import type { Match, PlayerName, PairKey, PlayerStats, PairStats, MatchResult, LeaderboardData, FunFact } from '../types';

const PLAYER_NAMES: PlayerName[] = ['Alessandro', 'Lorenzo', 'Aldo', 'Luigi'];

function normalizePair(p1: PlayerName, p2: PlayerName): PairKey {
  const sorted = [p1, p2].sort();
  return `${sorted[0]}-${sorted[1]}` as PairKey;
}

function getPairPlayers(pair: PairKey): [PlayerName, PlayerName] {
  return pair.split('-') as [PlayerName, PlayerName];
}

function calculateWinner(match: Match): 'teamA' | 'teamB' | 'draw' {
  if (match.result === 'teamA_win') return 'teamA';
  if (match.result === 'teamB_win') return 'teamB';
  return 'draw';
}

export function computePlayerStats(matches: Match[]): PlayerStats[] {
  const stats: Record<PlayerName, PlayerStats> = {
    Alessandro: { name: 'Alessandro', matchesPlayed: 0, wins: 0, draws: 0, losses: 0, winRate: 0, points: 0, currentStreak: 0, streakType: 'none' },
    Lorenzo: { name: 'Lorenzo', matchesPlayed: 0, wins: 0, draws: 0, losses: 0, winRate: 0, points: 0, currentStreak: 0, streakType: 'none' },
    Aldo: { name: 'Aldo', matchesPlayed: 0, wins: 0, draws: 0, losses: 0, winRate: 0, points: 0, currentStreak: 0, streakType: 'none' },
    Luigi: { name: 'Luigi', matchesPlayed: 0, wins: 0, draws: 0, losses: 0, winRate: 0, points: 0, currentStreak: 0, streakType: 'none' }
  };

  // Ordina per data (più vecchie prima per calcolare streak correttamente)
  const sortedMatches = [...matches].sort((a, b) => a.date.localeCompare(b.date));

  // Per calcolare lo streak, processiamo in ordine cronologico
  const playerResults: Record<PlayerName, ('W' | 'D' | 'L')[]> = {
    Alessandro: [],
    Lorenzo: [],
    Aldo: [],
    Luigi: []
  };

  for (const match of sortedMatches) {
    const winner = calculateWinner(match);
    const [teamA_p1, teamA_p2] = match.teamA;
    const [teamB_p1, teamB_p2] = match.teamB;

    // Team A players
    for (const player of [teamA_p1, teamA_p2]) {
      stats[player].matchesPlayed++;
      if (winner === 'teamA') {
        stats[player].wins++;
        stats[player].points += 3;
        playerResults[player].push('W');
      } else if (winner === 'teamB') {
        stats[player].losses++;
        playerResults[player].push('L');
      } else {
        stats[player].draws++;
        stats[player].points += 1;
        playerResults[player].push('D');
      }
    }

    // Team B players
    for (const player of [teamB_p1, teamB_p2]) {
      stats[player].matchesPlayed++;
      if (winner === 'teamB') {
        stats[player].wins++;
        stats[player].points += 3;
        playerResults[player].push('W');
      } else if (winner === 'teamA') {
        stats[player].losses++;
        playerResults[player].push('L');
      } else {
        stats[player].draws++;
        stats[player].points += 1;
        playerResults[player].push('D');
      }
    }
  }

  // Calcola win rate e streak
  for (const player of PLAYER_NAMES) {
    const s = stats[player];
    s.winRate = s.matchesPlayed > 0 ? Math.round((s.wins / s.matchesPlayed) * 100) : 0;

    // Calcola streak attuale (dall'ultima partita all'indietro)
    const results = playerResults[player];
    if (results.length === 0) {
      s.currentStreak = 0;
      s.streakType = 'none';
    } else {
      let streak = 0;
      const lastResult = results[results.length - 1];
      for (let i = results.length - 1; i >= 0; i--) {
        if (results[i] === lastResult) {
          streak++;
        } else {
          break;
        }
      }
      s.currentStreak = streak;
      s.streakType = lastResult === 'W' ? 'win' : lastResult === 'L' ? 'loss' : 'draw';
    }
  }

  // Ordina per punti (desc), poi win rate, poi vittorie
  return PLAYER_NAMES.map(name => stats[name]).sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.winRate !== a.winRate) return b.winRate - a.winRate;
    return b.wins - a.wins;
  });
}

export function computePairStats(matches: Match[]): PairStats[] {
  const pairMap: Record<PairKey, PairStats> = {
    'Alessandro-Aldo': { pair: 'Alessandro-Aldo', players: ['Alessandro', 'Aldo'], matchesPlayed: 0, wins: 0, draws: 0, losses: 0, winRate: 0, points: 0, currentStreak: 0, streakType: 'none' },
    'Alessandro-Lorenzo': { pair: 'Alessandro-Lorenzo', players: ['Alessandro', 'Lorenzo'], matchesPlayed: 0, wins: 0, draws: 0, losses: 0, winRate: 0, points: 0, currentStreak: 0, streakType: 'none' },
    'Alessandro-Luigi': { pair: 'Alessandro-Luigi', players: ['Alessandro', 'Luigi'], matchesPlayed: 0, wins: 0, draws: 0, losses: 0, winRate: 0, points: 0, currentStreak: 0, streakType: 'none' },
    'Aldo-Lorenzo': { pair: 'Aldo-Lorenzo', players: ['Aldo', 'Lorenzo'], matchesPlayed: 0, wins: 0, draws: 0, losses: 0, winRate: 0, points: 0, currentStreak: 0, streakType: 'none' },
    'Aldo-Luigi': { pair: 'Aldo-Luigi', players: ['Aldo', 'Luigi'], matchesPlayed: 0, wins: 0, draws: 0, losses: 0, winRate: 0, points: 0, currentStreak: 0, streakType: 'none' },
    'Lorenzo-Luigi': { pair: 'Lorenzo-Luigi', players: ['Lorenzo', 'Luigi'], matchesPlayed: 0, wins: 0, draws: 0, losses: 0, winRate: 0, points: 0, currentStreak: 0, streakType: 'none' }
  };

  const pairResults: Record<PairKey, ('W' | 'D' | 'L')[]> = {
    'Alessandro-Aldo': [],
    'Alessandro-Lorenzo': [],
    'Alessandro-Luigi': [],
    'Aldo-Lorenzo': [],
    'Aldo-Luigi': [],
    'Lorenzo-Luigi': []
  };

  const sortedMatches = [...matches].sort((a, b) => a.date.localeCompare(b.date));

  for (const match of sortedMatches) {
    const winner = calculateWinner(match);
    const teamAPair = normalizePair(match.teamA[0], match.teamA[1]);
    const teamBPair = normalizePair(match.teamB[0], match.teamB[1]);

    // Team A pair
    const statsA = pairMap[teamAPair];
    statsA.matchesPlayed++;
    if (winner === 'teamA') {
      statsA.wins++;
      statsA.points += 3;
      pairResults[teamAPair].push('W');
    } else if (winner === 'teamB') {
      statsA.losses++;
      pairResults[teamAPair].push('L');
    } else {
      statsA.draws++;
      statsA.points += 1;
      pairResults[teamAPair].push('D');
    }

    // Team B pair
    const statsB = pairMap[teamBPair];
    statsB.matchesPlayed++;
    if (winner === 'teamB') {
      statsB.wins++;
      statsB.points += 3;
      pairResults[teamBPair].push('W');
    } else if (winner === 'teamA') {
      statsB.losses++;
      pairResults[teamBPair].push('L');
    } else {
      statsB.draws++;
      statsB.points += 1;
      pairResults[teamBPair].push('D');
    }
  }

  // Calcola win rate e streak per ogni coppia
  for (const pair of Object.keys(pairMap) as PairKey[]) {
    const s = pairMap[pair];
    s.winRate = s.matchesPlayed > 0 ? Math.round((s.wins / s.matchesPlayed) * 100) : 0;

    const results = pairResults[pair];
    if (results.length === 0) {
      s.currentStreak = 0;
      s.streakType = 'none';
    } else {
      let streak = 0;
      const lastResult = results[results.length - 1];
      for (let i = results.length - 1; i >= 0; i--) {
        if (results[i] === lastResult) {
          streak++;
        } else {
          break;
        }
      }
      s.currentStreak = streak;
      s.streakType = lastResult === 'W' ? 'win' : lastResult === 'L' ? 'loss' : 'draw';
    }
  }

  return Object.values(pairMap).sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.winRate !== a.winRate) return b.winRate - a.winRate;
    return b.wins - a.wins;
  });
}

export function generateFunFacts(playerStats: PlayerStats[], pairStats: PairStats[], matches: Match[]): FunFact[] {
  const facts: FunFact[] = [];

  if (matches.length === 0) return facts;

  // Top player
  const topPlayer = playerStats[0];
  facts.push({
    type: 'dominance',
    text: `${topPlayer.name} comanda la classifica con ${topPlayer.points} punti (${topPlayer.wins}V ${topPlayer.draws}P ${topPlayer.losses}S)`,
    players: [topPlayer.name],
    emoji: '👑'
  });

  // Top pair
  const topPair = pairStats[0];
  facts.push({
    type: 'dominance',
    text: `La coppia ${topPair.players.join(' + ')} è imbattibile: ${topPair.wins} vittorie su ${topPair.matchesPlayed} partite (${topPair.winRate}% win rate)`,
    players: topPair.players,
    emoji: '🤝'
  });

  // Streak vincenti
  for (const p of playerStats) {
    if (p.currentStreak >= 3 && p.streakType === 'win') {
      facts.push({
        type: 'streak',
        text: `${p.name} è in fiamme! ${p.currentStreak} vittorie consecutive 🔥`,
        players: [p.name],
        emoji: '🔥'
      });
    }
    if (p.currentStreak >= 3 && p.streakType === 'loss') {
      facts.push({
        type: 'streak',
        text: `${p.name} non ne azzecca una: ${p.currentStreak} sconfitte di fila 😭`,
        players: [p.name],
        emoji: '😭'
      });
    }
  }

  // Pair streaks
  for (const p of pairStats) {
    if (p.currentStreak >= 3 && p.streakType === 'win') {
      facts.push({
        type: 'streak',
        text: `${p.players.join(' + ')} volano: ${p.currentStreak} W di fila! 🚀`,
        players: p.players,
        emoji: '🚀'
      });
    }
  }

  // Ultima partita
  const lastMatch = matches[matches.length - 1];
  if (lastMatch) {
    const winner = calculateWinner(lastMatch);
    if (winner !== 'draw') {
      const winningTeam = winner === 'teamA' ? lastMatch.teamA : lastMatch.teamB;
      facts.push({
        type: 'comeback',
        text: `Ultima partita: ${winningTeam.join(' + ')} hanno umiliato gli avversari ⚽`,
        players: winningTeam,
        emoji: '⚽'
      });
    } else {
      facts.push({
        type: 'comeback',
        text: `Ultima partita: pareggio noioso, tutti a casa amici come prima 🤝`,
        players: [...lastMatch.teamA, ...lastMatch.teamB],
        emoji: '🤝'
      });
    }
  }

  // Milestone: 10, 25, 50, 100 partite totali
  const totalMatches = matches.length;
  const milestones = [10, 25, 50, 100, 200];
  for (const m of milestones) {
    if (totalMatches === m) {
      facts.push({
        type: 'milestone',
        text: `🎉 ${m} partite giocate! Il Wall of Shame è ufficiale!`,
        players: PLAYER_NAMES,
        emoji: '🎉'
      });
      break;
    }
  }

  // Rivalità: coppia che ha perso più volte contro un'altra
  // (semplificato: coppia con più sconfitte)
  const worstPair = pairStats[pairStats.length - 1];
  if (worstPair.losses >= 3) {
    facts.push({
      type: 'rivalry',
      text: `${worstPair.players.join(' + ')} sono il bersaglio preferito: ${worstPair.losses} ko 🎯`,
      players: worstPair.players,
      emoji: '🎯'
    });
  }

  return facts;
}

export function computeLeaderboard(matches: Match[]): LeaderboardData {
  return {
    players: computePlayerStats(matches),
    pairs: computePairStats(matches),
    lastUpdated: new Date().toISOString()
  };
}