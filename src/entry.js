// FC26 Wall of Shame - Main Entry Point
// Handles view switching, data fetching, and global state

// State
let currentView = 'dashboard';
let matches = [];
let leaderboard = null;
let funFacts = [];
let isLoading = false;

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
  await loadAllData();
  setupNavigation();
  setupViewSwitching();
  
  // Listen for match updates from components
  window.addEventListener('matches-updated', () => {
    loadAllData();
  });
});

async function loadAllData() {
  setLoading(true);
  try {
    const [matchesRes, leaderboardRes] = await Promise.all([
      fetch('/api/matches'),
      fetch('/api/leaderboard')
    ]);
    
    matches = await matchesRes.json();
    leaderboard = await leaderboardRes.json();
    
    funFacts = generateFunFacts(leaderboard?.players || [], leaderboard?.pairs || [], matches);
    
    renderAllViews();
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
function renderAllViews() {
  renderDashboard();
  renderFunFacts();
}

function renderDashboard() {
  const container = viewContainers.dashboard;
  if (!container) return;
  
  const players = leaderboard?.players || [];
  const pairs = leaderboard?.pairs || [];
  
  container.innerHTML = `
    <div class="dashboard-grid">
      <!-- Top Player Card -->
      <section class="top-player-card" aria-labelledby="top-player-title">
        <header>
          <h2 id="top-player-title" class="card-title">🏆 Capocannoniere</h2>
        </header>
        <div class="top-player-content">
          ${players[0] ? `
            <div class="player-avatar-large">${getInitial(players[0].name)}</div>
            <h3 class="player-name-large">${players[0].name}</h3>
            <div class="player-main-stats">
              <span class="stat"><span class="stat-val display-number mono">${players[0].points}</span> PT</span>
              <span class="stat"><span class="stat-val win mono">${players[0].wins}</span> V</span>
              <span class="stat"><span class="stat-val mono">${players[0].winRate}%</span> WR</span>
            </div>
            ${players[0].currentStreak > 0 && players[0].streakType === 'win' ? `
              <div class="streak-alert streak-win">🔥 ${players[0].currentStreak} vittorie di fila!</div>
            ` : ''}
            ${players[0].currentStreak > 0 && players[0].streakType === 'loss' ? `
              <div class="streak-alert streak-loss">📉 ${players[0].currentStreak} ko consecutivi...</div>
            ` : ''}
          ` : `
            <div class="empty-top">Nessuna partita ancora</div>
          `}
        </div>
      </section>

      <!-- Top Pair Card -->
      <section class="top-pair-card" aria-labelledby="top-pair-title">
        <header>
          <h2 id="top-pair-title" class="card-title">🤝 Coppia d'Oro</h2>
        </header>
        <div class="top-pair-content">
          ${pairs[0] ? `
            <div class="pair-avatars">
              <span class="avatar">${getInitial(pairs[0].players[0])}</span>
              <span class="plus">+</span>
              <span class="avatar">${getInitial(pairs[0].players[1])}</span>
            </div>
            <h3 class="pair-name-large">${pairs[0].players.join(' + ')}</h3>
            <div class="pair-main-stats">
              <span class="stat"><span class="stat-val display-number mono">${pairs[0].points}</span> PT</span>
              <span class="stat"><span class="stat-val win mono">${pairs[0].wins}</span> V</span>
              <span class="stat"><span class="stat-val mono">${pairs[0].winRate}%</span> WR</span>
            </div>
            ${pairs[0].currentStreak > 0 && pairs[0].streakType === 'win' ? `
              <div class="streak-alert streak-win">🚀 ${pairs[0].currentStreak} W consecutive!</div>
            ` : ''}
          ` : `
            <div class="empty-top">Nessuna coppia formata</div>
          `}
        </div>
      </section>

      <!-- Quick Stats Row -->
      <div class="quick-stats-row">
        <article class="quick-stat">
          <span class="qs-icon">⚽</span>
          <div class="qs-content">
            <span class="qs-value display-number mono">${matches.length}</span>
            <span class="qs-label">Partite Totali</span>
          </div>
        </article>
        <article class="quick-stat">
          <span class="qs-icon">👑</span>
          <div class="qs-content">
            <span class="qs-value">${players[0]?.name || '—'}</span>
            <span class="qs-label">In Testa</span>
          </div>
        </article>
        <article class="quick-stat">
          <span class="qs-icon">🔥</span>
          <div class="qs-content">
            <span class="qs-value mono">${getBestStreak()}</span>
            <span class="qs-label">Best Streak</span>
          </div>
        </article>
        <article class="quick-stat">
          <span class="qs-icon">📅</span>
          <div class="qs-content">
            <span class="qs-value">${getLastMatchDate()}</span>
            <span class="qs-label">Ultima Partita</span>
          </div>
        </article>
      </div>

      <!-- Mini Leaderboards -->
      <div class="mini-leaderboards">
        <section class="mini-board" aria-labelledby="mini-players-title">
          <h3 id="mini-players-title">👥 Giocatori</h3>
          <table class="mini-table">
            <thead><tr><th>#</th><th>Giocatore</th><th>PT</th><th>WR</th></tr></thead>
            <tbody>
              ${players.map((p, i) => `
                <tr class="${i === 0 ? 'leader' : ''}">
                  <td>${i + 1}</td>
                  <td><strong>${p.name}</strong></td>
                  <td class="mono">${p.points}</td>
                  <td class="mono">${p.winRate}%</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </section>
        
        <section class="mini-board" aria-labelledby="mini-pairs-title">
          <h3 id="mini-pairs-title">🤝 Coppie</h3>
          <table class="mini-table">
            <thead><tr><th>#</th><th>Coppia</th><th>PT</th><th>WR</th></tr></thead>
            <tbody>
              ${pairs.map((p, i) => `
                <tr class="${i === 0 ? 'leader' : ''}">
                  <td>${i + 1}</td>
                  <td><strong>${p.players.join(' + ')}</strong></td>
                  <td class="mono">${p.points}</td>
                  <td class="mono">${p.winRate}%</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </section>
      </div>

      <!-- Last Match -->
      ${matches[0] ? `
        <section class="last-match-card" aria-labelledby="last-match-title">
          <h3 id="last-match-title">⚽ Ultima Partita</h3>
          <div class="last-match-content">
            <time class="last-match-date">${formatDate(matches[0].date)}</time>
            <div class="last-match-teams">
              <div class="lm-team ${getWinnerClass(matches[0], 'teamA')}">
                <span class="lm-players">${matches[0].teamA.join(' + ')}</span>
              </div>
              <span class="lm-score">${getScore(matches[0])}</span>
              <div class="lm-team ${getWinnerClass(matches[0], 'teamB')}">
                <span class="lm-players">${matches[0].teamB.join(' + ')}</span>
              </div>
            </div>
            <span class="lm-result result-${getResultClass(matches[0])}">${getResultLabel(matches[0])}</span>
          </div>
        </section>
      ` : ''}
    </div>
  `;
}

function renderFunFacts() {
  const event = new CustomEvent('funfacts-updated', { detail: funFacts });
  window.dispatchEvent(event);
}

// Helper Functions
function getInitial(name) {
  return name.charAt(0).toUpperCase();
}

function getBestStreak() {
  if (!leaderboard) return 0;
  return Math.max(...leaderboard.players
    .filter(p => p.streakType === 'win')
    .map(p => p.currentStreak), 0);
}

function getLastMatchDate() {
  if (matches.length === 0) return '—';
  return formatDate(matches[0].date);
}

function formatDate(dateStr) {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('it-IT', { 
    weekday: 'short', 
    day: 'numeric', 
    month: 'short' 
  });
}

function getResultClass(match) {
  return match.result.replace('_', '-');
}

function getResultLabel(match) {
  switch (match.result) {
    case 'teamA_win': return 'Vittoria A';
    case 'teamB_win': return 'Vittoria B';
    case 'draw': return 'Pareggio';
    default: return match.result;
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

function generateFunFacts(players, pairs, matches) {
  const facts = [];
  
  if (matches.length === 0) return facts;
  
  // Top player
  const topPlayer = players[0];
  facts.push({
    type: 'dominance',
    text: `${topPlayer.name} comanda la classifica con ${topPlayer.points} punti (${topPlayer.wins}V ${topPlayer.draws}P ${topPlayer.losses}S)`,
    players: [topPlayer.name],
    emoji: '👑'
  });
  
  // Top pair
  const topPair = pairs[0];
  facts.push({
    type: 'dominance',
    text: `La coppia ${topPair.players.join(' + ')} è imbattibile: ${topPair.wins} vittorie su ${topPair.matchesPlayed} partite (${topPair.winRate}% win rate)`,
    players: topPair.players,
    emoji: '🤝'
  });
  
  // Streaks
  for (const p of players) {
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
  for (const p of pairs) {
    if (p.currentStreak >= 3 && p.streakType === 'win') {
      facts.push({
        type: 'streak',
        text: `${p.players.join(' + ')} volano: ${p.currentStreak} W di fila! 🚀`,
        players: p.players,
        emoji: '🚀'
      });
    }
  }
  
  // Last match
  const lastMatch = matches[0];
  if (lastMatch) {
    const winner = lastMatch.winner;
    if (winner && winner !== 'draw') {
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
  
  // Milestones
  const totalMatches = matches.length;
  const milestones = [10, 25, 50, 100, 200];
  for (const m of milestones) {
    if (totalMatches === m) {
      facts.push({
        type: 'milestone',
        text: `🎉 ${m} partite giocate! Il Wall of Shame è ufficiale!`,
        players: ['Alessandro', 'Lorenzo', 'Aldo', 'Luigi', 'Alessio', 'Roberto', 'Flavio', 'Matteo'],
        emoji: '🎉'
      });
      break;
    }
  }
  
  // Worst pair
  const worstPair = pairs[pairs.length - 1];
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