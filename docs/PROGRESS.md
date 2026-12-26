# Progress

Read this first in every session. Tick items only when they are merged to `main` with validate, lint, test and build passing.

Plan: `docs/IMPLEMENTATION_PLAN.md` · Spec: `docs/PHASE1_PRD.md` · Judgement calls: `docs/DECISIONS.md`

## Milestones

- [x] **M0 Foundations**: repo scaffold, folder structure, CLAUDE.md, licences, CODEOWNERS, PR template, CI, lint rules (sim import ban + `Math.random` ban), zod schemas, `validate` script, i18n, palette, pixel font, texture pipeline, art gallery scene
- [x] **M1 Simulation core (headless)**: clock, calendar, seeded RNG, weather, residents and schedules, MRT routing, hawker centre (queues, seats, chope, trays), chatter triggers, psychology `decide()` placeholder, `sim:headless`, unit tests
- [ ] **M2 Golden district (Teck Lim)**: map generator, collision, player movement (keyboard + tap-to-walk), camera, residents rendered from sim, day/night, rain, living hawker scene, 8 Teck Lim cards + residents' dialogue, dialogue system, Culture Book, HUD
- [ ] **M3 MRT and Airport**: Airport intro, MRT map, routing UI, Transit scene, district load/unload, commuters visibly arriving and leaving
- [ ] **M4 Other five districts**: Marina Bay, Chinatown, Little India, Kampong Glam, Orchard (map, landmarks, residents, dialogue, cards)
- [ ] **M5 Polish**: title screen, settings, accessibility, audio, save/continue + migration, tweens/effects, letterbox, onboarding hints, debug mode
- [ ] **M6 Quality and shipping**: full tests, Playwright screenshots (reviewed), perf check, README, ARCHITECTURE, CONTENT_REVIEW, PSYCHOLOGY_PLACEHOLDER, deploy workflow, final report

## Current state

- Repo: https://github.com/aj4344/Singapura (public as of 2026-12-26)
- M0 done: scaffold, lint bans, zod schemas + cross-reference validator, i18n, palette, pixel font,
  grid DSL, procedural characters/portraits/icons/tiles/decor, texture pipeline, art gallery (`?debug=art`).
- Content so far: MRT network, 7 districts (only Teck Lim has a map), 15 residents, 15 dialogues, 8 cards, strings.
- Dev tools: `npx tsx tools/shot.ts <url> <out.png> [--clip x,y,w,h] [--eval js]` for crisp screenshots.
- M1 done: deterministic sim in src/sim (clock, rng, weather, schedules, LOD movement + A*, MRT routing,
  hawker machine with chope/queues/trays, rain shelter, chatter, decide() hook), `npm run sim:headless`.
  57 unit tests (tests/unit/sim uses a hand-built fixture world: tests/unit/fixtures/sim-fixture.ts).
- M2 built on branch `aj4344-claude/keen-ritchie-o8s2f9`, **not merged yet**: Teck Lim map, walking
  by keys or tap, residents from the sim, day/night, rain, hawker scene, dialogue, 8 cards, Culture
  Book, HUD. `npm run e2e` plays through it; it is not in CI.
- Not done: saving, audio, settings, MRT travel, airport intro, `?debug=1` panel. Not tested on a
  real phone.
- Docs that exist early (M6 items, to be kept current): README, ARCHITECTURE, CONTENT_REVIEW,
  PSYCHOLOGY_PLACEHOLDER.
- Deploy fails until the owner sets Settings → Pages → Source: GitHub Actions.
- Next step: owner plays Teck Lim and the content gets a Singaporean review; then M3 (MRT and Airport).

## Session log

- 2026-10-05: repo created; PRD copied; implementation plan written.
- 2026-10-05: M0 foundations merged.
- 2026-10-05: M1 simulation core merged.
- 2026-12-26: fixed broken `maps` and `e2e` scripts, added missing docs, patched dependencies.
- 2026-12-26: M2 (Teck Lim) built.
