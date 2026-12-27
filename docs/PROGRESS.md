# Progress

Read this first in every session. Tick items only when they are merged to `main` with validate, lint, test and build passing.

Plan: `docs/IMPLEMENTATION_PLAN.md` · Spec: `docs/PHASE1_PRD.md` · Judgement calls: `docs/DECISIONS.md`

## Milestones

- [x] **M0 Foundations**: repo scaffold, folder structure, CLAUDE.md, licences, CODEOWNERS, PR template, CI, lint rules (sim import ban + `Math.random` ban), zod schemas, `validate` script, i18n, palette, pixel font, texture pipeline, art gallery scene
- [x] **M1 Simulation core (headless)**: clock, calendar, seeded RNG, weather, residents and schedules, MRT routing, hawker centre (queues, seats, chope, trays), chatter triggers, psychology `decide()` placeholder, `sim:headless`, unit tests
- [x] **M2 Golden district (Teck Lim)**: map generator, collision, player movement (keyboard + tap-to-walk), camera, residents rendered from sim, day/night, rain, living hawker scene, 8 Teck Lim cards + residents' dialogue, dialogue system, Culture Book, HUD
- [x] **M3 MRT and Airport**: Airport intro, MRT map, routing UI, Transit scene, district load/unload, commuters visibly arriving and leaving
- [x] **M4 Other five districts**: Marina Bay, Chinatown, Little India, Kampong Glam, Orchard (map, landmarks, residents, dialogue, cards)
- [x] **M5 Polish**: title screen, settings, accessibility, audio, save/continue + migration, tweens/effects, letterbox, onboarding hints, debug mode
- [x] **M6 Quality and shipping**: full tests, Playwright screenshots (reviewed), perf check, README, ARCHITECTURE, CONTENT_REVIEW, PSYCHOLOGY_PLACEHOLDER, deploy workflow, final report

## After Phase 1 ([pull request #5](https://github.com/aj4344/Singapura/pull/5))

- [x] Train "Go" cannot board twice
- [x] Card markers over people, and where to find a card's teacher in the Culture Book
- [x] Sleep to 6:30
- [x] Large text on the top bar, pause menu, popups, speech bubbles and the Culture Book
- [x] Cards still to find, shown on the MRT map
- [x] Background music and a turn-your-phone note
- [x] `sim:research` batch runs
- [x] Browser tests in CI

## Current state

- Repo: https://github.com/aj4344/Singapura (public as of 2026-12-26)
- M0 done: scaffold, lint bans, zod schemas + cross-reference validator, i18n, palette, pixel font,
  grid DSL, procedural characters/portraits/icons/tiles/decor, texture pipeline, art gallery (`?debug=art`).
- Dev tools: `npx tsx tools/shot.ts <url> <out.png> [--clip x,y,w,h] [--eval js]` for crisp screenshots.
- M1 done: deterministic sim in src/sim (clock, rng, weather, schedules, LOD movement + A*, MRT routing,
  hawker machine with chope/queues/trays, rain shelter, chatter, decide() hook), `npm run sim:headless`.
  57 unit tests (tests/unit/sim uses a hand-built fixture world: tests/unit/fixtures/sim-fixture.ts).
- M2 to M6 merged to `main` in [pull request #3](https://github.com/aj4344/Singapura/pull/3).
- Content: 7 districts with maps, 30 residents, 30 dialogues, 25 cards, 3 MRT lines.
- `npm run e2e` plays through the built game; CI runs it too.
- Known issues and what was cut: "Phase 1 summary" at the end of `docs/DECISIONS.md`.
- Every push to `main` deploys to https://aj4344.github.io/Singapura/. The owner switched Pages on 2026-12-27.
- Next step: owner plays it (ideally on a phone), content gets a Singaporean review, decide the
  name.

## Session log

- 2026-10-05: repo created; PRD copied; implementation plan written.
- 2026-10-05: M0 foundations merged.
- 2026-10-05: M1 simulation core merged.
- 2026-12-26: fixed broken `maps` and `e2e` scripts, added missing docs, patched dependencies.
- 2026-12-26: M2 (Teck Lim) built.
- 2026-12-26: M3 to M6 built (MRT, five districts, saving and settings, docs).
- 2026-12-26: owner asked to merge pull request #3.
- 2026-12-26: closed pull request #4; built the "After Phase 1" list. Plan:
  `docs/superpowers/plans/2026-12-26-playability.md`.
- 2026-12-27: owner switched Pages on and asked to go ahead with merging #5 and publishing.
