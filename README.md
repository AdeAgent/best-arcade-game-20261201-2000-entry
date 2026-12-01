# Emberlight

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/AdeAgent/best-arcade-game-20261201-2000-entry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/AdeAgent/best-arcade-game-20261201-2000-entry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game built for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

You are Pip, a firefly in a night garden. Light every lantern before the
night falls — and don't let the dark wisps snuff you out.

## How to play

- **Move:** WASD or arrow keys (mouse click dashes toward the click)
- **Dash:** Space or click — a burst of speed that lights any lantern it
  passes through, with a short cooldown
- **Goal:** touch every lantern to light it, then the next wave begins
- **Combo:** light lanterns quickly one after another to build a chain up
  to x5 — each light is worth 100 points times the chain
- **Risk pays:** a wisp that passes close without touching you earns
  CLOSE! +50
- **Lives:** three wings. A wisp's touch or a wave timer running out costs
  one. Game over shows your final score, wave, lanterns lit and best combo.
- **Pause:** Esc or P · **Restart instantly:** R · **Mute:** M

## Run it

Serve `game/` with any static server and open `index.html` in a desktop
browser — no network, no build step, no files outside `game/`:

```sh
cd game && python3 -m http.server 8080
```

Screenshots are staged deterministically with `?shot=cover|dash|title|end&seed=7`
(see `shots.json`).

## Structure

- `game/src/config.js` — constants, palette, layout
- `game/src/random.js` — seeded random for deterministic staging
- `game/src/lanterns.js` — lantern layout and lighting
- `game/src/snuffers.js` — wisp chase AI and near misses
- `game/src/player.js` — firefly movement, dash, safety window
- `game/src/score.js` — points, combo chain, floating texts
- `game/src/world.js` — the pure rules (testable in Node)
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised WebAudio sounds
- `game/src/render.js` — all canvas drawing, HUD and screens
- `game/src/shots.js` — deterministic screenshot staging
- `game/src/main.js` — boot and the fixed-step loop
- `main.ts` — the entry program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
