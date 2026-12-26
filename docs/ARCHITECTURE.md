# Architecture

What exists today. The plan for the rest is in [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md).

## The sim/game split

```
content/ (JSON) → src/shared (zod schemas) → src/sim (city)     → event log
                                           → src/game (Phaser)
```

- `src/sim/` never imports Phaser, touches the DOM or calls `Math.random`. ESLint enforces it.
- `src/shared/` is used by the sim and follows the same rules.
- `src/game/` is meant to read sim state, draw it, and send player input back as commands. **It does not create a sim yet** (M2). Today it boots textures, then shows the title or art gallery.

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

Maps: a generator at `tools/maps/<id>.ts` default-exports a function returning a Tiled-compatible map, and `npm run maps` writes `map.json`. No generator exists yet.

## Psychology and Phase 2

Every personality-relevant choice calls `decide()` in `src/sim/psychology.ts`. See [PSYCHOLOGY_PLACEHOLDER.md](PSYCHOLOGY_PLACEHOLDER.md). `tools/sim-headless.ts` runs the city without graphics, and `createSim(..., { logDecisions: true })` (CLI flag `--decisions`) records every decision.

## Tests

- `tests/unit/`: Vitest. The sim tests use a small hand-built world in `tests/unit/fixtures/sim-fixture.ts`, not the real content.
- `tests/e2e/`: Playwright smoke test that the build boots with no console errors.
