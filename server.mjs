#!/usr/bin/env node
// FC26 Wall of Shame - Standalone Server
// Serves static files + API routes for Docker deployment

import { createServer } from 'http';
import { readFile } from 'fs/promises';
import { join, extname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = join(__filename, '..');
const DIST_DIR = join(__dirname, 'dist');
const DATA_FILE = join(__dirname, 'data', 'matches.json');
// Base path prefix (e.g., '/FC26/') - from env, defaults to /FC26/
const BASE_PATH = process.env.BASE_PATH || '/FC26/';
const BASE_PATH_REGEX = new RegExp(`^${BASE_PATH.replace(/\//g, '\\/')}`);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

// Player names
const PLAYERS = ['Alessandro', 'Lorenzo', 'Aldo', 'Luigi', 'Alessio', 'Roberto', 'Flavio', 'Matteo', 'Niccolò', 'Vincenzo'];

function normalizePair(p1, p2) {
  return [p1, p2].sort().join('-');
}

// All 55 possible pairs from 11 players (canonical key via normalizePair)
const ALL_PAIRS = PLAYERS.flatMap((p1, i) =>
  PLAYERS.slice(i + 1).map((p2) => normalizePair(p1, p2))
);

// Data storage
async function ensureDataDir() {
  const { mkdir } = await import('fs/promises');
  await mkdir(join(__dirname, 'data'), { recursive: true });
}

async function readMatches() {
  try {
    await ensureDataDir();
    const data = await readFile(DATA_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

async function writeMatches(matches) {
  await ensureDataDir();
  const { writeFile } = await import('fs/promises');
  await writeFile(DATA_FILE, JSON.stringify(matches, null, 2));
}

function calculateWinner(match) {
  if (match.result === 'teamA_win') return 'teamA';
  if (match.result === 'teamB_win') return 'teamB';
  return 'draw';
}

function computePlayerStats(matches, sortBy = 'points') {
  const stats = {};
  for (const name of PLAYERS) {
    stats[name] = { name, matchesPlayed: 0, wins: 0, draws: 0, losses: 0, winRate: 0, points: 0, pointsPerGame: 0, currentStreak: 0, streakType: 'none' };
  }

  const sorted = [...matches].sort((a, b) => a.date.localeCompare(b.date));
  const playerResults = {};
  for (const name of PLAYERS) playerResults[name] = [];

  for (const match of sorted) {
    const winner = calculateWinner(match);
    const [teamA_p1, teamA_p2] = match.teamA;
    const [teamB_p1, teamB_p2] = match.teamB;

    for (const player of [teamA_p1, teamA_p2]) {
      stats[player].matchesPlayed++;
      if (winner === 'teamA') { stats[player].wins++; stats[player].points += 3; playerResults[player].push('W'); }
      else if (winner === 'teamB') { stats[player].losses++; playerResults[player].push('L'); }
      else { stats[player].draws++; stats[player].points += 1; playerResults[player].push('D'); }
    }
    for (const player of [teamB_p1, teamB_p2]) {
      stats[player].matchesPlayed++;
      if (winner === 'teamB') { stats[player].wins++; stats[player].points += 3; playerResults[player].push('W'); }
      else if (winner === 'teamA') { stats[player].losses++; playerResults[player].push('L'); }
      else { stats[player].draws++; stats[player].points += 1; playerResults[player].push('D'); }
    }
  }

  for (const name of PLAYERS) {
    const s = stats[name];
    s.winRate = s.matchesPlayed > 0 ? Math.round((s.wins / s.matchesPlayed) * 100) : 0;
    s.pointsPerGame = s.matchesPlayed > 0 ? Number((s.points / s.matchesPlayed).toFixed(2)) : 0;
    const results = playerResults[name];
    if (results.length === 0) { s.currentStreak = 0; s.streakType = 'none'; }
    else {
      let streak = 0;
      const last = results[results.length - 1];
      for (let i = results.length - 1; i >= 0; i--) {
        if (results[i] === last) streak++; else break;
      }
      s.currentStreak = streak;
      s.streakType = last === 'W' ? 'win' : last === 'L' ? 'loss' : 'draw';
    }
  }

  const playerArray = PLAYERS.map(name => stats[name]);
  function compareStats(a, b) {
    if (b.points !== a.points) return b.points - a.points;
    if (b.winRate !== a.winRate) return b.winRate - a.winRate;
    return b.wins - a.wins;
  }
  function compareStatsByPPG(a, b) {
    if (b.pointsPerGame !== a.pointsPerGame) return b.pointsPerGame - a.pointsPerGame;
    if (b.winRate !== a.winRate) return b.winRate - a.winRate;
    return b.wins - a.wins;
  }
  switch (sortBy) {
    case 'ppg': return playerArray.sort(compareStatsByPPG);
    case 'winrate': return playerArray.sort((a, b) => b.winRate - a.winRate || b.wins - a.wins);
    default: return playerArray.sort(compareStats);
  }
}

function computePairStats(matches, sortBy = 'points') {
  const pairMap = {};
  for (const pair of ALL_PAIRS) {
    pairMap[pair] = { pair, players: pair.split('-'), matchesPlayed: 0, wins: 0, draws: 0, losses: 0, winRate: 0, points: 0, pointsPerGame: 0, currentStreak: 0, streakType: 'none' };
  }
  const pairResults = {};
  for (const pair of ALL_PAIRS) pairResults[pair] = [];

  const sorted = [...matches].sort((a, b) => a.date.localeCompare(b.date));
  for (const match of sorted) {
    const winner = calculateWinner(match);
    const teamAPair = normalizePair(match.teamA[0], match.teamA[1]);
    const teamBPair = normalizePair(match.teamB[0], match.teamB[1]);

    const statsA = pairMap[teamAPair];
    statsA.matchesPlayed++;
    if (winner === 'teamA') { statsA.wins++; statsA.points += 3; pairResults[teamAPair].push('W'); }
    else if (winner === 'teamB') { statsA.losses++; pairResults[teamAPair].push('L'); }
    else { statsA.draws++; statsA.points += 1; pairResults[teamAPair].push('D'); }

    const statsB = pairMap[teamBPair];
    statsB.matchesPlayed++;
    if (winner === 'teamB') { statsB.wins++; statsB.points += 3; pairResults[teamBPair].push('W'); }
    else if (winner === 'teamA') { statsB.losses++; pairResults[teamBPair].push('L'); }
    else { statsB.draws++; statsB.points += 1; pairResults[teamBPair].push('D'); }
  }

  for (const pair of ALL_PAIRS) {
    const s = pairMap[pair];
    s.winRate = s.matchesPlayed > 0 ? Math.round((s.wins / s.matchesPlayed) * 100) : 0;
    s.pointsPerGame = s.matchesPlayed > 0 ? Number((s.points / s.matchesPlayed).toFixed(2)) : 0;
    const results = pairResults[pair];
    if (results.length === 0) { s.currentStreak = 0; s.streakType = 'none'; }
    else {
      let streak = 0;
      const last = results[results.length - 1];
      for (let i = results.length - 1; i >= 0; i--) {
        if (results[i] === last) streak++; else break;
      }
      s.currentStreak = streak;
      s.streakType = last === 'W' ? 'win' : last === 'L' ? 'loss' : 'draw';
    }
  }

  // Only teams with at least one recorded match appear in the standings
  const pairArray = Object.values(pairMap).filter((p) => p.matchesPlayed > 0);
  function compareStats(a, b) {
    if (b.points !== a.points) return b.points - a.points;
    if (b.winRate !== a.winRate) return b.winRate - a.winRate;
    return b.wins - a.wins;
  }
  function compareStatsByPPG(a, b) {
    if (b.pointsPerGame !== a.pointsPerGame) return b.pointsPerGame - a.pointsPerGame;
    if (b.winRate !== a.winRate) return b.winRate - a.winRate;
    return b.wins - a.wins;
  }
  switch (sortBy) {
    case 'ppg': return pairArray.sort(compareStatsByPPG);
    case 'winrate': return pairArray.sort((a, b) => b.winRate - a.winRate || b.wins - a.wins);
    default: return pairArray.sort(compareStats);
  }
}

function generateFunFacts(players, pairs, matches) {
  const facts = [];
  if (matches.length === 0) return facts;

  const topPlayer = players[0];
  facts.push({ type: 'dominance', text: `${topPlayer.name} comanda la classifica con ${topPlayer.points} punti (${topPlayer.wins}V ${topPlayer.draws}P ${topPlayer.losses}S)`, players: [topPlayer.name], emoji: '👑' });

  const topPair = pairs[0];
  facts.push({ type: 'dominance', text: `La coppia ${topPair.players.join(' + ')} è imbattibile: ${topPair.wins} vittorie su ${topPair.matchesPlayed} partite (${topPair.winRate}% win rate)`, players: topPair.players, emoji: '🤝' });

  for (const p of players) {
    if (p.currentStreak >= 3 && p.streakType === 'win') facts.push({ type: 'streak', text: `${p.name} è in fiamme! ${p.currentStreak} vittorie consecutive 🔥`, players: [p.name], emoji: '🔥' });
    if (p.currentStreak >= 3 && p.streakType === 'loss') facts.push({ type: 'streak', text: `${p.name} non ne azzecca una: ${p.currentStreak} sconfitte di fila 😭`, players: [p.name], emoji: '😭' });
  }
  for (const p of pairs) {
    if (p.currentStreak >= 3 && p.streakType === 'win') facts.push({ type: 'streak', text: `${p.players.join(' + ')} volano: ${p.currentStreak} W di fila! 🚀`, players: p.players, emoji: '🚀' });
  }

  const lastMatch = matches[0];
  if (lastMatch) {
    const winner = calculateWinner(lastMatch);
    if (winner && winner !== 'draw') {
      const winningTeam = winner === 'teamA' ? lastMatch.teamA : lastMatch.teamB;
      facts.push({ type: 'comeback', text: `Ultima partita: ${winningTeam.join(' + ')} hanno umiliato gli avversari ⚽`, players: winningTeam, emoji: '⚽' });
    } else {
      facts.push({ type: 'comeback', text: `Ultima partita: pareggio noioso, tutti a casa amici come prima 🤝`, players: [...lastMatch.teamA, ...lastMatch.teamB], emoji: '🤝' });
    }
  }

  const total = matches.length;
  for (const m of [10, 25, 50, 100, 200]) {
    if (total === m) { facts.push({ type: 'milestone', text: `🎉 ${m} partite giocate! Il Wall of Shame è ufficiale!`, players: PLAYERS, emoji: '🎉' }); break; }
  }

  const worstPair = pairs[pairs.length - 1];
  if (worstPair.losses >= 3) facts.push({ type: 'rivalry', text: `${worstPair.players.join(' + ')} sono il bersaglio preferito: ${worstPair.losses} ko 🎯`, players: worstPair.players, emoji: '🎯' });

  return facts;
}

// API Handlers
async function handleApiMatches(req, res, url) {
  if (req.method === 'GET') {
    const matches = await readMatches();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(matches));
  } else if (req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const { date, teamA, teamB, result } = JSON.parse(body);
        if (!date || !teamA || !teamB || !result) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({ error: 'Missing required fields' }));
        }
        const id = crypto.randomUUID();
        const createdAt = new Date().toISOString();
        const winner = result === 'teamA_win' ? 'teamA' : result === 'teamB_win' ? 'teamB' : 'draw';
        const newMatch = { id, date, teamA, teamB, result, winner, createdAt };
        const matches = await readMatches();
        matches.unshift(newMatch);
        await writeMatches(matches);
        res.writeHead(201, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(newMatch));
      } catch (e) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Failed to create match' }));
      }
    });
  } else if (req.method === 'DELETE') {
    const id = url.searchParams.get('id');
    if (!id) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: 'Missing match ID' }));
    }
    const matches = await readMatches();
    const filtered = matches.filter(m => m.id !== id);
    await writeMatches(filtered);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true }));
  } else {
    res.writeHead(405);
    res.end();
  }
}

async function handleApiLeaderboard(req, res, url) {
  const matches = await readMatches();
  const sortBy = url.searchParams.get('sort') || 'points';
  const players = computePlayerStats(matches, sortBy);
  const pairs = computePairStats(matches, sortBy);
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ players, pairs, lastUpdated: new Date().toISOString() }));
}

// Static file serving
async function serveStatic(req, res, url) {
  let path = url.pathname;
  if (path === '/' || path === '') path = '/index.html';
  
  // Remove leading slash and resolve relative to DIST_DIR
  const relativePath = path.startsWith('/') ? path.slice(1) : path;
  const filePath = resolve(DIST_DIR, relativePath);
  
  // Security: prevent directory traversal
  if (!filePath.startsWith(DIST_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  try {
    const content = await readFile(filePath);
    const ext = extname(filePath);
    const mimeType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mimeType });
    res.end(content);
  } catch (err) {
    // Log the actual error for debugging
    console.error(`Static file error for ${path}:`, err.code, err.message);
    // Try index.html for SPA routing (only for non-asset requests)
    if (path !== '/index.html' && !path.startsWith('/_astro/') && !path.startsWith('/styles/') && !extname(path)) {
      try {
        const content = await readFile(resolve(DIST_DIR, 'index.html'));
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(content);
      } catch {
        res.writeHead(404);
        res.end('Not Found');
      }
    } else {
      res.writeHead(404);
      res.end('Not Found');
    }
  }
}

// Main server
const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  
  // Strip BASE_PATH prefix from pathname
  let pathname = url.pathname;
  if (BASE_PATH !== '/' && pathname.startsWith(BASE_PATH)) {
    pathname = pathname.slice(BASE_PATH.length - 1); // Keep leading slash
    url.pathname = pathname;
  }
  // Also handle exact BASE_PATH match (e.g., /FC26 -> /)
  if (pathname === BASE_PATH.slice(0, -1)) {
    url.pathname = '/';
    pathname = '/';
  }

  // CORS for API
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  // API routes (match against stripped pathname)
  if (pathname === '/api/matches') {
    return handleApiMatches(req, res, url);
  }
  if (pathname === '/api/leaderboard') {
    return handleApiLeaderboard(req, res, url);
  }

  // Static files (serveStatic uses url.pathname which is now stripped)
  return serveStatic(req, res, url);
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🏆 FC26 Wall of Shame running on http://0.0.0.0:${PORT}`);
  console.log(`   Static: ${DIST_DIR}`);
  console.log(`   Data: ${DATA_FILE}`);
});