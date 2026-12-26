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

`Session` (`src/game/session.ts`) owns the sim, the current district's map and the player's progress. It steps the sim at a fixed 30 ticks a second and the renderer interpolates between steps. Menus pause it.

| Scene | Job |
|---|---|
| `Title` | Skyline, Continue and New game |
| `Transit` | The train ride; the city runs on for the length of the trip |
| `District` | Map, residents, player, camera, speech bubbles, day/night, rain |
| `UI` | HUD, dialogue box, new-card and closing popups, buttons, tips |
| `Book`, `MrtMap`, `Pause` | Overlays |
| `Debug` | Developer panel, only with `?debug=1` |

Only the current district's sprites exist. Its map is loaded on demand, and leaving destroys its objects.

Small rules with their own files, all without Phaser: who can teach a card and how many are left (`src/game/guide.ts`), when you may sleep (`night.ts`), top-bar sizes (`hud-layout.ts`) and the background tune (`src/audio/music.ts`).

The player is not part of the sim. Movement (`src/game/player.ts`), dialogue (`src/dialogue/runner.ts`), daylight (`src/game/daylight.ts`), Culture Book paging (`src/game/book.ts`) and saves (`src/save/save.ts`) have no Phaser and are unit-tested.

## Saves

`localStorage` holds `saveVersion`, seed, tick, district, position, cards, people met, one-off flags and settings. Loading builds a new sim at that tick, so residents are where their routines put them. `migrate()` upgrades older saves and rejects damaged or newer ones. Change the shape only with a new version and an upgrade step.

## Sound and chat

`src/audio/sfx.ts` synthesises every sound with WebAudio and starts after the first tap or key press. `src/dialogue/providers/` has the scripted and remote chat providers behind one `ChatProvider` interface.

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
2. Point a station at it in `content/transit/mrt.json`, with its place on the map.
3. Add a map generator (below), then run `npm run maps` and `npm run validate`.

Maps: a generator at `tools/maps/<id>.ts` default-exports a function returning a Tiled-compatible map, and `npm run maps` writes `map.json`. `tools/lib/map-builder.ts` derives collision from each decor piece's footprint; `tools/maps/teck_lim.ts` is the example.

## Psychology and Phase 2

Every personality-relevant choice calls `decide()` in `src/sim/psychology.ts`; a model plugs in there, fed by `content/psychology/residents.json`. See [PSYCHOLOGY_PLACEHOLDER.md](PSYCHOLOGY_PLACEHOLDER.md).

`tools/sim-headless.ts` runs the city without graphics: `npm run sim:headless -- --seed 42 --days 2 --decisions` writes every event and decision to `out/`. Because runs repeat exactly, two models can be compared on the same days. `tools/sim-research.ts` does that over many seeds and writes one CSV row per run.

## Tests

- `tests/unit/`: Vitest. The sim tests use a small hand-built world in `tests/unit/fixtures/sim-fixture.ts`; `city.test.ts` and `teck-lim.test.ts` check the real content.
- `tests/e2e/*.spec.ts`: Playwright tests of the built game. With `?e2e` the page exposes `window.__chope` (session, content, sound, chat) and `window.__chopeGame`.
- `tests/e2e/screenshots.shots.ts`: retakes the documentation pictures; not part of the test run.
