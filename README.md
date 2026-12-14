# FC26 - Wall of Shame ⚽🏆

A goliardic 2v2 match tracker for FC26 (EA Sports FC 26) built with **Astro**, **TypeScript**, and **Docker**. Tracks match results between 8 friends (Alessandro, Lorenzo, Aldo, Luigi, Alessio, Roberto, Flavio, Matteo) and displays a Division Rivals-style leaderboard with stats.

## 🎮 Features

- **Classifica Coppie** — Division Rivals style leaderboard (28 fixed pairs, ranked by wins/matches)
- **Nuova Partita** — Quick match entry form with auto team B population
- **Storico Partite** — Animated match history cards with player avatars, VS score, winner highlight
- **Statistiche** — Season stats (totals, best pair, most active) + Player ratings
- **FC26 Aesthetic** — Pitch background, neon cyan/green glow, Rajdhani font, gold/silver/bronze medals

## 🏗️ Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Astro 5 (static + SSR via Netlify adapter) |
| Language | TypeScript |
| Styling | Vanilla CSS with custom properties (FC26 design system) |
| Runtime | Node 22 (Docker) |
| Storage | JSON file (`/app/data/matches.json`) via API routes |
| Deployment | Docker Compose on 192.168.178.102:3001 |

## 🚀 Quick Start

### Development
```bash
npm install
npm run dev          # Starts at localhost:4321
```

### Production (Docker)
```bash
docker compose build
docker compose up -d
# App available at http://localhost:3001 (or 192.168.178.102:3001 on deploy host)
```

### Deploy to Remote Host
```bash
# From local machine
cd fc26-wall-of-shake
npm run build
tar -czf dist.tar.gz dist/
scp dist.tar.gz hermes@192.168.178.102:/home/hermes/fc26-dist.tar.gz

# On remote host
ssh hermes@192.168.178.102 "
  cd /home/hermes/fc26-wall-of-shame &&
  rm -rf dist &&
  tar -xzf /home/hermes/fc26-dist.tar.gz &&
  docker compose build --no-cache &&
  docker compose up -d
"
```

## 📁 Project Structure

```
fc26-wall-of-shake/
├── public/
│   ├── entry.js          # Client-side logic (view switching, rendering)
│   ├── favicon.svg
│   └── styles/global.css
├── src/
│   ├── components/
│   │   ├── Header.astro          # Navigation + logo
│   │   ├── MatchForm.astro       # Match entry form
│   │   ├── MatchHistory.astro    # History cards (server-rendered styles)
│   │   ├── PairLeaderboard.astro # Unused (legacy)
│   │   ├── PlayerLeaderboard.astro
│   │   ├── StatsDetail.astro
│   │   └── FunFacts.astro
│   ├── layouts/
│   │   └── BaseLayout.astro      # HTML shell + global styles
│   ├── pages/
│   │   ├── index.astro           # Main page (all views + global styles)
│   │   └── api/
│   │       ├── matches.ts        # CRUD /api/matches
│   │       └── leaderboard.ts    # Computed /api/leaderboard
│   ├── lib/
│   │   ├── stats.ts              # Leaderboard computation
│   │   └── storage.ts            # JSON file I/O
│   ├── types/index.ts            # TypeScript interfaces
│   └── styles/global.css         # Global CSS variables
├── server.mjs                    # Custom Node server for Docker
├── docker-compose.yml
├── Dockerfile
├── astro.config.mjs
└── package.json
```

## 🎯 Key Design Decisions

1. **Single Page App feel** — All views in `index.astro`, switched via client-side JS (`entry.js`)
2. **Global styles for client-rendered content** — `<style is:global>` for leaderboard first row + history cards (rendered by `entry.js`, no Astro scoping)
3. **No database** — Simple JSON file storage (`matches.json`) with file locking via API routes
4. **28 fixed pairs** — All combinations of 8 players, computed server-side
4. **Data persistence** — Docker named volume `fc26-data` mounts to `/app/data`
5. **Dark-mode only** — FC26 pitch aesthetic (no light mode media query)

## 🔧 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/api/matches` | List all matches |
| POST   | `/api/matches` | Create match (body: date, teamA[2], teamB[2], result) |
| DELETE | `/api/matches?id=<uuid>` | Delete match |
| GET    | `/api/leaderboard` | Computed pair stats (wins, matches, win rate, streaks) |

## 🏆 Leaderboard Logic

- **Points**: Win = 3, Draw = 1, Loss = 0
- **Ranking**: Points DESC → Win Rate DESC
- **Streaks**: Consecutive W/L/D
- **First row** — Gold medal 🥇 + crown animation
- **Second row** — Silver 🥈
- **Third row** — Bronze 🥉

## 🐳 Docker Notes

- **Base**: `node:22-alpine` + `dumb-init`
- **Port**: 3000 (container) → 3001 (host)
- **Volume**: `fc26-data` → `/app/data` (persists `matches.json`)
- **Healthcheck**: `wget` on `/` every 30s
- **Build**: Multi-stage not needed (small app)

## 🎨 FC26 Design System

```css
/* Pitch colors */
--pitch-900: #0a1628;
--pitch-800: #0d1b2f;
--pitch-700: #112240;

/* Neon accents */
--neon-cyan: #00f5ff;
--neon-green: #39ff14;
--neon-blue: #007bff;
--gold: #ffd700;
--silver: #c0c0c0;
--bronze: #cd7f32;

/* Semantic */
--win-color: #39ff14;
--loss-color: #ff1744;
--draw-color: #ff6b00;
```

Font: **Rajdhani** (FC-style) via Google Fonts.

## 📝 License

MIT — Feel free to fork for your own gaming group!