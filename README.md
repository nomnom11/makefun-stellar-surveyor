# STELLAR SURVEYOR

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/nomnom11/makefun-stellar-surveyor/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/nomnom11/makefun-stellar-surveyor/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A space exploration game built for the make.fun bounty **"Make the best space exploration game"**.

You are the pilot of the survey ship SS-14. Chart **14 worlds**, scan them, and survey **30 named sites** to complete the **Grand Survey** — while fuel, solar flares, asteroid fields and gravity wells try to end the mission first.

## The game

- **Fly** a survey ship with real thrust and drift (WASD / arrows, SPACE to brake). Every burn costs fuel, so every route is a decision.
- **Scan** worlds with the survey scanner (E) to reveal their sites, then fly in close and **survey** each site for resources and a discovery log entry.
- **6 resources** — Fuel, Data, Alloy, Bio-sample, Relic, Credits — always visible in the HUD.
- **12 named contracts** from the Survey Guild (e.g. *Chart the Veil Nebula*, *Recover Black Box K-7*, *Complete the Grand Survey*), each paying credits on completion.
- **4 upgrade tracks** (Engine, Fuel Tank, Scanner, Shield), 3 tiers each, bought at Helios Station.
- **3 hazard families** — asteroid fields (collision damage), solar flares (timed, shelter near a world), gravity wells around the two gas giants.
- **Star map** (M) with routes, explored/unexplored worlds and click-to-set waypoints.
- **Win:** survey 30/30 sites — the Grand Survey. **Lose:** hull destroyed, or stranded out of fuel in deep space.

## How to run

No build step, no network, no install. The game is 100% static files and runs fully offline in desktop Chrome.

1. Open `game/index.html` directly, or
2. Serve the `game/` folder with any static server, e.g. `python3 -m http.server` from inside `game/`, then open `http://localhost:8000/`.

Sound is synthesized with WebAudio — no audio files.

## Files

| File | Job |
|---|---|
| `game/src/main.js` | Bootstrap, game loop, HUD, win/lose flow |
| `game/src/ship.js` | Ship: thrust, drift, fuel burn, hull |
| `game/src/starMap.js` | Star map: scanned worlds, surveyed sites, waypoint |
| `game/src/planets.js` | 14 worlds + 30 named survey sites |
| `game/src/scanner.js` | Scanner: scan a world, survey a site |
| `game/src/resources.js` | Resources: Fuel, Data, Alloy, Bio, Relic, Credits |
| `game/src/discoveryLog.js` | Discovery log: every survey, timestamped |
| `game/src/contracts.js` | Contracts: 12 named Survey Guild missions |
| `game/src/upgrades.js` | Upgrades: engine, tank, scanner, shield |
| `game/src/hazards.js` | Hazards: asteroid fields, solar flares, gravity wells |
| `game/src/audio.js` | Audio: WebAudio synth, no files |
| `game/src/render.js` | Renderer: canvas, starfield, planets, ship, star map |

Screenshots in `screenshots/` are renders of the real game code (deterministic demo scenes via `?scene=cover|map|scan|victory`).
