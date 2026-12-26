# Architecture

What exists today. The plan for the rest is in [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md).

## The sim/game split

```
content/ (JSON) → src/shared (zod schemas) → src/sim (city)     → event log
                                           → src/game (Phaser)
```

- `src/sim/` never imports Phaser, touches the DOM or calls `Math.random`. ESLint enforces it.
- `src/shared/` is used by the sim and follows the same rules.
- `src/game/` reads sim state, draws it, and sends player input back only as commands.

## The game

`Session` (`src/game/session.ts`) owns the sim, the district's map and the player's cards. It steps the sim at a fixed 30 ticks a second and the renderer interpolates between steps. The Culture Book pauses it.

| Scene | Job |
|---|---|
| `District` | Map, residents, player, camera, speech bubbles, day/night and rain |
| `UI` | HUD, dialogue box, new-card popup, book button |
| `Book` | Culture Book |

The player is not part of the sim. Movement (`src/game/player.ts`), dialogue (`src/dialogue/runner.ts`) and daylight (`src/game/daylight.ts`) have no Phaser and are unit-tested. Nothing is saved yet.

Phaser 4 can deliver one key press twice when two keys land in the same frame. Use `onKeyDown` from `src/ui/keys.ts` for key events.

## The sim

`createSim(seed, content)` in `src/sim/index.ts` returns `state`, `events`, `inputs`, `commands`, `step()` and `run(ticks)`.

One tick is 1/20 of a game minute. Each tick, in order: weather, schedule checks, resident steps, hawker stalls, and once per game minute rain shelter and chatter. Residents are processed in id order.

Residents in the active district walk tile by tile (A*). Everyone else moves at schedule level.

## Determinism

The same seed, content and commands give the same event log. Behaviour draws from one seeded stream; each day's weather has its own fork.

`sim.inputs` records `setActiveDistrict`, `talkStart`, `talkEnd` and `forceWeather`. It does not record `attachGrid`, so a replay must attach the same grids.

## Adding a district

1. Create `content/districts/<id>/` with `district.json` and `spots.json`.
2. Point a station at it in `content/transit/mrt.json`.
3. Run `npm run validate`.

Maps: a generator at `tools/maps/<id>.ts` default-exports a function returning a Tiled-compatible map, and `npm run maps` writes `map.json`. `tools/lib/map-builder.ts` derives collision from each decor piece's footprint; `tools/maps/teck_lim.ts` is the example.

## Psychology and Phase 2

Every personality-relevant choice calls `decide()` in `src/sim/psychology.ts`. See [PSYCHOLOGY_PLACEHOLDER.md](PSYCHOLOGY_PLACEHOLDER.md). `tools/sim-headless.ts` runs the city without graphics, and `createSim(..., { logDecisions: true })` (CLI flag `--decisions`) records every decision.

## Tests

- `tests/unit/`: Vitest. The sim tests use a small hand-built world in `tests/unit/fixtures/sim-fixture.ts`; `teck-lim.test.ts` runs a day of the real district.
- `tests/e2e/`: Playwright tests of booting, walking, talking, cards and touch. With `?e2e` the page exposes the session as `window.__chope`.
