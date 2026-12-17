// FC26 Wall of Shame - Main Entry Point
// Handles view switching, data fetching, and global state

// State
let currentView = 'dashboard';
let matches = [];
let leaderboard = null;
let funFacts = [];
let isLoading = false;

// 11 giocatori fissi, in ordine di visualizzazione
const PLAYERS = ['Alessandro', 'Lorenzo', 'Aldo', 'Luigi', 'Alessio', 'Roberto', 'Flavio', 'Matteo', 'Niccolò', 'Vincenzo'];

// DOM Elements
const viewContainers = {
  dashboard: document.getElementById('view-dashboard'),
  'add-match': document.getElementById('view-add-match'),
  history: document.getElementById('view-history'),
  stats: document.getElementById('view-stats')
};

const navButtons = document.querySelectorAll('.nav-btn');
const loadingOverlay = document.getElementById('loading-overlay');

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  // Safety timeout: hide loading overlay after 10s max
  const safetyTimeout = setTimeout(() => {
    console.warn('Safety timeout: hiding loading overlay');
    setLoading(false);
  }, 10000);

  try {
    await loadAllData();
  } finally {
    clearTimeout(safetyTimeout);
  }

  setupNavigation();
  setupViewSwitching();
  setupSortSelect();

  // Listen for match updates from components
  window.addEventListener('matches-updated', () => {
    loadAllData(currentSort);
  });

  // Event delegation for delete buttons in history
  document.addEventListener('click', async (e) => {
    const deleteBtn = e.target.closest('.delete-btn');
    if (!deleteBtn) return;

    const matchId = deleteBtn.dataset.matchId;
    if (!matchId) return;

    if (!confirm("Eliminare questa partita? L'azione non può essere annullata.")) return;

    const card = deleteBtn.closest('.match-card');
    card?.classList.add('deleting');

    try {
      const response = await fetch(`api/matches?id=${matchId}`, {
        method: 'DELETE'
      });

      if (!response.ok) throw new Error("Errore nell'eliminazione");

      card?.remove();
      window.dispatchEvent(new CustomEvent('matches-updated'));

    } catch (error) {
      card?.classList.remove('deleting');
      alert('Errore: ' + error.message);
    }
  });
});

// Current sort state
let currentSort = 'points';

function setupSortSelect() {
  const sortSelect = document.getElementById('sort-select');
  if (!sortSelect) return;

  sortSelect.addEventListener('change', async () => {
    currentSort = sortSelect.value;
    await loadAllData(currentSort);
  });
}

async function loadAllData(sort = 'points') {
  setLoading(true);
  try {
    const [matchesRes, leaderboardRes] = await Promise.all([
      fetch('api/matches', { cache: 'no-store' }),
      fetch(`api/leaderboard?sort=${sort}`, { cache: 'no-store' })
    ]);

    // Check response status
    if (!matchesRes.ok) throw new Error(`Matches API: ${matchesRes.status}`);
    if (!leaderboardRes.ok) throw new Error(`Leaderboard API: ${leaderboardRes.status}`);

    matches = await matchesRes.json();
    leaderboard = await leaderboardRes.json();

    renderDashboard();
    renderHistory();
    renderStats();
  } catch (error) {
    console.error('Failed to load data:', error);
    showGlobalError('Impossibile caricare i dati. Riprova più tardi.');
  } finally {
    setLoading(false);
  }
}

function setLoading(loading) {
  isLoading = loading;
  if (loadingOverlay) {
    loadingOverlay.hidden = !loading;
  }
}

function showGlobalError(message) {
  console.error(message);
}

// Navigation Setup
function setupNavigation() {
  navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.view;
      if (view && viewContainers[view]) switchView(view);
    });
  });
}

function setupViewSwitching() {
  switchView(currentView);
}

function switchView(view) {
  currentView = view;

  // Update nav buttons
  navButtons.forEach(btn => {
    const isActive = btn.dataset.view === view;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-current', isActive ? 'page' : 'false');
  });

  // Update view containers
  Object.entries(viewContainers).forEach(([key, container]) => {
    if (container) {
      container.hidden = key !== view;
      if (!container.hidden) {
        container.classList.add('view-enter');
        setTimeout(() => container.classList.remove('view-enter'), 300);
      }
    }
  });

  // Scroll to top on mobile
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Rendering
function renderDashboard() {
  const container = viewContainers.dashboard;
  if (!container) return;

  const pairs = leaderboard?.pairs || [];
  // Show only teams that have actually played at least one match
  const playedPairs = pairs.filter(p => p.matchesPlayed > 0);
  const hasMatches = playedPairs.length > 0;
  const tableWrapper = container.querySelector('#leaderboard-table-wrapper');
  const emptyState = container.querySelector('#empty-state');
  const tbody = container.querySelector('#leaderboard-body');

  if (!tableWrapper || !emptyState || !tbody) return;

  const pairsSubtitle = container.querySelector('#pairs-subtitle');
  if (pairsSubtitle) {
    pairsSubtitle.textContent = `${playedPairs.length} SQUADRE • STAGIONE 2026`;
  }

  if (hasMatches) {
    emptyState.hidden = true;
    tableWrapper.hidden = false;
    tbody.innerHTML = playedPairs.map((pair, index) => `
      <tr class="${index === 0 ? 'first' : ''}">
        <td class="col-rank">
          <div class="rank-cell">
            <span class="rank-badge">${index + 1}</span>
            ${index === 0 ? '<span class="crown" aria-label="Primo in classifica">👑</span>' : ''}
          </div>
        </td>
        <td class="col-pair">
          <div class="pair-cell">
            <span class="pair-name">${pair.players[0]} + ${pair.players[1]}</span>
          </div>
        </td>
        <td class="col-stats"><span class="stat-value">${pair.pointsPerGame !== undefined ? pair.pointsPerGame.toFixed(2).replace('.', ',') : '0,00'}</span></td>
        <td class="col-stats"><span class="stat-value points">${pair.points}</span></td>
        <td class="col-stats"><span class="stat-value">${pair.matchesPlayed}</span></td>
        <td class="col-stats"><span class="stat-value wins">${pair.wins}</span></td>
        <td class="col-stats"><span class="stat-value draws">${pair.draws}</span></td>
        <td class="col-stats"><span class="stat-value losses">${pair.losses}</span></td>
      </tr>
    `).join('');
  } else {
    emptyState.hidden = false;
    tableWrapper.hidden = true;
  }
}

function renderStats() {
  const container = viewContainers.stats;
  if (!container) return;

  const pairs = leaderboard?.pairs || [];
  const hasMatches = pairs.some(p => p.matchesPlayed > 0);
  const statsGrid = container.querySelector('#stats-grid');
  const statsEmptyState = container.querySelector('#stats-empty-state');
  const playerStatsGrid = container.querySelector('#player-stats-grid');

  if (!statsGrid || !statsEmptyState || !playerStatsGrid) return;

  if (hasMatches) {
    statsEmptyState.hidden = true;
    statsGrid.hidden = false;

    // Compute global stats
    const totalMatches = pairs.reduce((sum, p) => sum + p.matchesPlayed, 0) / 2; // Each match counted twice
    const totalWins = pairs.reduce((sum, p) => sum + p.wins, 0);
    const totalDraws = pairs.reduce((sum, p) => sum + p.draws, 0);
    const totalLosses = pairs.reduce((sum, p) => sum + p.losses, 0);
    const totalPoints = pairs.reduce((sum, p) => sum + p.points, 0);

    // Find best pair
    const bestPair = pairs.reduce((best, p) =>
      p.points > best.points || (p.points === best.points && p.winRate > best.winRate) ? p : best
    , pairs[0]);

    // Find most active pair
    const mostActivePair = pairs.reduce((best, p) =>
      p.matchesPlayed > best.matchesPlayed ? p : best
    , pairs[0]);

    statsGrid.innerHTML = `
      <article class="stat-card">
        <span class="stat-card-icon">⚽</span>
        <div class="stat-card-value">${totalMatches}</div>
        <div class="stat-card-label">PARTITE TOTALI</div>
      </article>
      <article class="stat-card">
        <span class="stat-card-icon">🏆</span>
        <div class="stat-card-value wins">${totalWins}</div>
        <div class="stat-card-label">VITTORIE</div>
      </article>
      <article class="stat-card">
        <span class="stat-card-icon">🤝</span>
        <div class="stat-card-value draws">${totalDraws}</div>
        <div class="stat-card-label">PAREGGI</div>
      </article>
      <article class="stat-card">
        <span class="stat-card-icon">📉</span>
        <div class="stat-card-value losses">${totalLosses}</div>
        <div class="stat-card-label">SCONFITTE</div>
      </article>
      <article class="stat-card">
        <span class="stat-card-icon">⭐</span>
        <div class="stat-card-value points">${totalPoints}</div>
        <div class="stat-card-label">PUNTI TOTALI</div>
      </article>
      <article class="stat-card">
        <span class="stat-card-icon">👑</span>
        <div class="stat-card-value" style="font-size: 1.5rem;">${bestPair.players[0]} + ${bestPair.players[1]}</div>
        <div class="stat-card-label">MIGLIOR SQUADRA (${bestPair.points} PT)</div>
      </article>
      <article class="stat-card">
        <span class="stat-card-icon">🔥</span>
        <div class="stat-card-value" style="font-size: 1.5rem;">${mostActivePair.players[0]} + ${mostActivePair.players[1]}</div>
        <div class="stat-card-label">PIÙ ATTIVA (${mostActivePair.matchesPlayed} PG)</div>
      </article>
    `;

    // Player stats
    const playerNames = PLAYERS;
    const playerStats = playerNames.map(name => {
      const playerPairs = pairs.filter(p => p.players.includes(name));
      const matchesPlayed = playerPairs.reduce((sum, p) => sum + p.matchesPlayed, 0);
      const wins = playerPairs.reduce((sum, p) => sum + p.wins, 0);
      const draws = playerPairs.reduce((sum, p) => sum + p.draws, 0);
      const losses = playerPairs.reduce((sum, p) => sum + p.losses, 0);
      const points = playerPairs.reduce((sum, p) => sum + p.points, 0);
      const winRate = matchesPlayed > 0 ? Math.round((wins / matchesPlayed) * 100) : 0;
      const initial = name.charAt(0).toUpperCase();
      return { name, initial, matchesPlayed, wins, draws, losses, points, winRate };
    });

    // Sort by points desc
    playerStats.sort((a, b) => b.points - a.points || b.wins - a.wins);

    playerStatsGrid.innerHTML = playerStats.map((player, index) => `
      <article class="player-stat-card">
        <div class="player-stat-header">
          <div class="player-avatar">${player.initial}</div>
          <span class="player-stat-name">${player.name}</span>
        </div>
        <div class="player-stats-list">
          <div class="player-stat-row">
            <span class="player-stat-label">PARTITE</span>
            <span class="player-stat-value">${player.matchesPlayed}</span>
          </div>
          <div class="player-stat-row">
            <span class="player-stat-label">VITTORIE</span>
            <span class="player-stat-value wins">${player.wins}</span>
          </div>
          <div class="player-stat-row">
            <span class="player-stat-label">PAREGGI</span>
            <span class="player-stat-value draws">${player.draws}</span>
          </div>
          <div class="player-stat-row">
            <span class="player-stat-label">SCONFITTE</span>
            <span class="player-stat-value losses">${player.losses}</span>
          </div>
          <div class="player-stat-row">
            <span class="player-stat-label">PUNTI</span>
            <span class="player-stat-value points">${player.points}</span>
          </div>
          <div class="player-stat-row">
            <span class="player-stat-label">WIN RATE</span>
            <span class="player-stat-value winrate">${player.winRate}%</span>
          </div>
        </div>
      </article>
    `).join('');
  } else {
    statsEmptyState.hidden = false;
    statsGrid.hidden = true;
    playerStatsGrid.innerHTML = '';
  }
}

// Helper Functions
function getInitial(name) {
  return name.charAt(0).toUpperCase();
}

function formatDate(dateStr) {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('it-IT', {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  }).toUpperCase();
}

function getResultClass(match) {
  return match.result.replace('_', '-');
}

function getResultLabel(match) {
  switch (match.result) {
    case 'teamA_win': return 'VITTORIA A';
    case 'teamB_win': return 'VITTORIA B';
    case 'draw': return 'PAREGGIO';
    default: return match.result.toUpperCase();
  }
}

function getWinnerClass(match, team) {
  if (match.result === 'draw') return '';
  return match.winner === team ? 'winner' : 'loser';
}

function getScore(match) {
  if (match.result === 'teamA_win') return '1 - 0';
  if (match.result === 'teamB_win') return '0 - 1';
  return '1 - 1';
}

function isWinner(match, team) {
  if (match.result === 'draw') return false;
  return match.winner === team;
}

function getInitials(name) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

function calculateWinner(result) {
  if (result === 'teamA_win') return 'teamA';
  if (result === 'teamB_win') return 'teamB';
  return 'draw';
}

// Ensure dashboard is visible on load (fallback for module loading timing)
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    const dashboard = document.getElementById('view-dashboard');
    if (dashboard) dashboard.hidden = false;
  });
} else {
  const dashboard = document.getElementById('view-dashboard');
  if (dashboard) dashboard.hidden = false;
}

// History Rendering - Grouped by Day with Daily Pair Summaries
function renderHistory() {
  const container = viewContainers.history;
  if (!container) return;

  const matchesList = container.querySelector('.matches-grid') || container;

  if (matches.length === 0) {
    matchesList.innerHTML = `
      <div class="empty-state">
        <div class="empty-trophy" aria-hidden="true">📜</div>
        <p class="empty-text">NESSUNA PARTITA NELLO STORICO</p>
        <p class="empty-hint">La prima partita che aggiungi apparirà qui</p>
      </div>
    `;
    return;
  }

  // Group matches by date
  const matchesByDate = matches.reduce((acc, match) => {
    if (!acc[match.date]) acc[match.date] = [];
    acc[match.date].push(match);
    return acc;
  }, {});

  // Sort dates descending (newest first)
  const sortedDates = Object.keys(matchesByDate).sort((a, b) => b.localeCompare(a));

  // All possible pairs (28 with 8 players; canonical key = alphabetically sorted pair)
  const allPairs = PLAYERS.flatMap((p1, i) =>
    PLAYERS.slice(i + 1).map((p2) => [p1, p2].sort().join('-'))
  );

  function normalizePair(p1, p2) {
    return [p1, p2].sort().join('-');
  }

  function getPairResult(match, pairKey) {
    const teamAPair = normalizePair(match.teamA[0], match.teamA[1]);
    const teamBPair = normalizePair(match.teamB[0], match.teamB[1]);
    const winner = calculateWinner(match.result);
    
    if (pairKey === teamAPair) {
      if (winner === 'teamA') return 'W';
      if (winner === 'draw') return 'D';
      return 'L';
    }
    if (pairKey === teamBPair) {
      if (winner === 'teamB') return 'W';
      if (winner === 'draw') return 'D';
      return 'L';
    }
    return null; // Pair not in this match
  }

  function formatDateDisplay(dateStr) {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('it-IT', {
      weekday: 'short',
      day: 'numeric',
      month: 'short'
    }).toUpperCase();
  }

  function getFullDateDisplay(dateStr) {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('it-IT', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).toUpperCase();
  }

  matchesList.innerHTML = sortedDates.map(date => {
    const dayMatches = matchesByDate[date];
    
    // Compute daily stats per pair
    const dailyStats = {};
    for (const pairKey of allPairs) {
      dailyStats[pairKey] = { W: 0, D: 0, L: 0, matches: 0 };
    }
    
    for (const match of dayMatches) {
      for (const pairKey of allPairs) {
        const result = getPairResult(match, pairKey);
        if (result) {
          dailyStats[pairKey][result]++;
          dailyStats[pairKey].matches++;
        }
      }
    }

    // Filter pairs that played on this day
    const activePairs = allPairs.filter(p => dailyStats[p].matches > 0);

    return `
      <section class="day-group" data-date="${date}">
        <header class="day-header">
          <div class="day-info">
            <time class="day-date" dateTime="${date}">${formatDateDisplay(date)}</time>
            <span class="day-full-date">${getFullDateDisplay(date)}</span>
            <span class="day-count">${dayMatches.length} ${dayMatches.length === 1 ? 'PARTITA' : 'PARTITE'}</span>
          </div>
        </header>
        <div class="day-summary">
          <table class="day-summary-table" role="table" aria-label="Riepilogo ${formatDateDisplay(date)}">
            <thead>
              <tr>
                <th scope="col" class="sum-col-pair">SQUADRA</th>
                <th scope="col" class="sum-col-stat">V</th>
                <th scope="col" class="sum-col-stat">P</th>
                <th scope="col" class="sum-col-stat">S</th>
                <th scope="col" class="sum-col-stat">PG</th>
              </tr>
            </thead>
            <tbody>
              ${activePairs.map(pairKey => {
                const stats = dailyStats[pairKey];
                const [p1, p2] = pairKey.split('-');
                return `
                  <tr>
                    <td class="sum-col-pair">
                      <span class="sum-pair-name">${p1} + ${p2}</span>
                    </td>
                    <td class="sum-col-stat"><span class="sum-stat wins">${stats.W}</span></td>
                    <td class="sum-col-stat"><span class="sum-stat draws">${stats.D}</span></td>
                    <td class="sum-col-stat"><span class="sum-stat losses">${stats.L}</span></td>
                    <td class="sum-col-stat"><span class="sum-stat">${stats.matches}</span></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }).join('');
}