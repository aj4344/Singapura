# Progress

Read this first in every session. Tick items only when they are merged to `main` with validate, lint, test and build passing.

Plan: `docs/IMPLEMENTATION_PLAN.md` · Spec: `docs/PHASE1_PRD.md` · Judgement calls: `docs/DECISIONS.md`

## Milestones

- [x] **M0 Foundations**: repo scaffold, folder structure, CLAUDE.md, licences, CODEOWNERS, PR template, CI, lint rules (sim import ban + `Math.random` ban), zod schemas, `validate` script, i18n, palette, pixel font, texture pipeline, art gallery scene
- [x] **M1 Simulation core (headless)**: clock, calendar, seeded RNG, weather, residents and schedules, MRT routing, hawker centre (queues, seats, chope, trays), chatter triggers, psychology `decide()` placeholder, `sim:headless`, unit tests
- [ ] **M2 Golden district (Teck Lim)** (built and verified on branch `aj4344-claude/cool-allen-z0h6c3`; tick when merged): map generator, collision, player movement (keyboard + tap-to-walk), camera, residents rendered from sim, day/night, rain, living hawker scene, 8 Teck Lim cards + residents' dialogue, dialogue system, Culture Book, HUD
- [ ] **M3 MRT and Airport** (built and verified on the same branch as M2; tick when merged): Airport intro, MRT map, routing UI, Transit scene, district load/unload, commuters visibly arriving and leaving
- [ ] **M4 Other five districts**: Marina Bay, Chinatown, Little India, Kampong Glam, Orchard (map, landmarks, residents, dialogue, cards)
- [ ] **M5 Polish**: title screen, settings, accessibility, audio, save/continue + migration, tweens/effects, letterbox, onboarding hints, debug mode
- [ ] **M6 Quality and shipping**: full tests, Playwright screenshots (reviewed), perf check, README, ARCHITECTURE, CONTENT_REVIEW, PSYCHOLOGY_PLACEHOLDER, deploy workflow, final report

## Current state

- Repo created (private): https://github.com/aj4344/Singapura
- M0 done: scaffold, lint bans, zod schemas + cross-reference validator, i18n, palette, pixel font,
  grid DSL, procedural characters/portraits/icons/tiles/decor, texture pipeline, art gallery (`?debug=art`).
- Content so far: MRT network, 7 district skeletons (no maps yet), strings. No residents/cards yet.
- Dev tools: `npx tsx tools/shot.ts <url> <out.png> [--clip x,y,w,h] [--eval js]` for crisp screenshots.
- M1 done: deterministic sim in src/sim (clock, rng, weather, schedules, LOD movement + A*, MRT routing,
  hawker machine with chope/queues/trays, rain shelter, chatter, decide() hook), `npm run sim:headless`.
  57 unit tests (tests/unit/sim uses a hand-built fixture world: tests/unit/fixtures/sim-fixture.ts).
- M2 built, not merged yet. Teck Lim is playable from the title screen: 17 residents, 8 cards, one map.
  - World: `tools/maps/` (generator, `npm run maps`), `src/game/scenes/DistrictScene.ts`, `src/game/render/`.
  - Player and talking: `src/game/input/player.ts`, `src/dialogue/`. Clock and cards: `src/game/session.ts`.
  - UI: `src/game/scenes/{UIScene,CultureBookScene}.ts`, `src/ui/`.
  - Tests at M2: 91 unit tests, and 4 browser tests on the production build (`npm run build && npm run e2e`),
    which refresh `docs/screenshots/` only with `UPDATE_SCREENSHOTS=1`. The browser tests are not part of CI yet.
  - `?e2e` or `?debug=1` adds `window.__chope` (jump to a time, force weather, teleport).
- `docs/CONTENT_REVIEW.md` lists every fact and Singlish line. **No Singaporean has reviewed it yet.**
- M3 built, not merged yet. A new game starts at Changi Airport; the MRT runs between it and Teck Lim.
  - First minutes: `src/game/onboarding.ts` (what to suggest next). Greeter, guide and start are set in
    the airport's `district.json` (`intro`). `?fresh` skips it; so does Escape or the Skip intro button.
  - Travel: `src/game/travel.ts`, `src/game/scenes/{MrtMapScene,TransitScene}.ts`, `travel()` in `DistrictScene`.
  - The other five districts show their route on the MRT map as "Opens later". Adding a `map.json` opens them.
  - Tests: 109 unit tests, 10 browser tests. 18 residents.
- Not done yet on purpose: save, audio, settings and pause menu (M5).
- Next step: merge M2 and M3, then M4 (the other five districts).

## Session log

- 2026-10-05: repo created; PRD copied; implementation plan written.
- 2026-10-05: M0 foundations merged.
- 2026-10-05: M1 simulation core merged.
- 2026-12-22: M2 Teck Lim built and verified (unit tests, browser playthrough, screenshots reviewed by eye).
- 2026-12-22: M3 airport and MRT built and verified the same way, including ten rides in a row to look for leaks.
