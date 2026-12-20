# ForgeFuel — Training & Smart Macro Tracker

A full-stack web application for workout tracking and natural-language food logging with automatic macro recognition, backed by Express and SQLite (`node:sqlite`).

## Features

- **Smart Macro Recognition & Food Log**: Describe meals in plain English (e.g. `200g salmon, 1 sweet potato, 1 cup broccoli`), review recognized portions/confidence badges, swap alternative matches, edit grams or macros inline, attach a meal photo reference, browse the built-in nutrition database, or save custom foods.
- **Training Tracker**: Pre-built templates (*Push*, *Pull*, *Legs*, *Upper Body Power*, *Zone 2 Conditioning + Core*), freestyle sessions, live elapsed timer, rest timer, set types (`working`, `warmup`, `drop`, `failure`), RPE, cardio tracking, previous best lookup, and automatic PR detection (estimated 1RM via Epley formula).
- **Dashboard & Analytics**: Calorie ring, Protein/Carbs/Fat/Fiber progress bars, 7-day consistency tracker, hydration quick-add, body weight check-in, light/dark mode, `kg`/`lb` toggle, and interactive Recharts graphs (7d / 14d / 30d).
- **Adaptive Goals & Data Control**: Mifflin-St Jeor BMR/TDEE macro calculator, manual target overrides, JSON backup export, demo-data restore, and clear-all controls.

## Requirements

- **Node.js 22.5+** (tested on Node `v24.17.0` with built-in `node:sqlite`)

## Quick Start

```bash
npm install
npm run dev
```

- Frontend (Vite): `http://localhost:5173`
- API server: `http://127.0.0.1:3001`

## Production Build & Start

```bash
npm run build
npm start
```

Open `http://127.0.0.1:3001` (or set `PORT` and `FORGEFUEL_DB_PATH` environment variables).

## Scripts

- `npm run dev` — Start Vite dev server and watched Express API
- `npm run build` — Build frontend (`dist/`) and server (`dist-server/`)
- `npm start` — Run the production server
- `npm run typecheck` — Type-check client and server
- `npm test` — Run unit and HTTP integration tests

## Deploying for Mobile ("On the Go")

Because ForgeFuel uses an Express backend with a local SQLite database (`data/forgefuel.db`), deploy it to a host that supports Node.js and persistent storage (rather than static-only hosting like GitHub Pages):

- **Railway / Render / Fly.io**: Connect this GitHub repo, set build command `npm run build` and start command `npm start`, attach a persistent volume, and point `FORGEFUEL_DB_PATH` to a file inside that volume (e.g. `/data/forgefuel.db`).
- **Environment variables**:
  - `PORT` — HTTP port (default `3001`)
  - `HOST` — bind address (default `127.0.0.1`; set `0.0.0.0` on cloud hosts/containers)
  - `FORGEFUEL_DB_PATH` — path to the SQLite database file (default `./data/forgefuel.db`)
