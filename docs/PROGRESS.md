# Progress

Read this first in every session. Tick items only when they are merged to `main` with validate, lint, test and build passing.

Plan: `docs/IMPLEMENTATION_PLAN.md` · Spec: `docs/PHASE1_PRD.md` · Judgement calls: `docs/DECISIONS.md`

## Milestones

- [ ] **M0 Foundations**: repo scaffold, folder structure, CLAUDE.md, licences, CODEOWNERS, PR template, CI, lint rules (sim import ban + `Math.random` ban), zod schemas, `validate` script, i18n, palette, pixel font, texture pipeline, art gallery scene
- [ ] **M1 Simulation core (headless)**: clock, calendar, seeded RNG, weather, residents and schedules, MRT routing, hawker centre (queues, seats, chope, trays), chatter triggers, psychology `decide()` placeholder, `sim:headless`, unit tests
- [ ] **M2 Golden district (Teck Lim)**: map generator, collision, player movement (keyboard + tap-to-walk), camera, residents rendered from sim, day/night, rain, living hawker scene, 8 Teck Lim cards + residents' dialogue, dialogue system, Culture Book, HUD
- [ ] **M3 MRT and Airport**: Airport intro, MRT map, routing UI, Transit scene, district load/unload, commuters visibly arriving and leaving
- [ ] **M4 Other five districts**: Marina Bay, Chinatown, Little India, Kampong Glam, Orchard (map, landmarks, residents, dialogue, cards)
- [ ] **M5 Polish**: title screen, settings, accessibility, audio, save/continue + migration, tweens/effects, letterbox, onboarding hints, debug mode
- [ ] **M6 Quality and shipping**: full tests, Playwright screenshots (reviewed), perf check, README, ARCHITECTURE, CONTENT_REVIEW, PSYCHOLOGY_PLACEHOLDER, deploy workflow, final report

## Current state

- Repo created (private): https://github.com/aj4344/Singapura
- Next step: M0 on branch `m0-foundations`.

## Session log

- 2026-10-05: repo created; PRD copied; implementation plan written.
