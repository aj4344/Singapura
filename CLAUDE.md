# Chope — rules for every session

## What this is
A pixel-art explorer game set in a stylised miniature Singapore. Phase plan: 1 Explore, 2 Minds, 3 Voices, 4 Life, 5 Grow. Read docs/PHASE1_PRD.md and docs/PROGRESS.md first.

## Hard rules
- src/sim/ must never import Phaser or touch the DOM. No Math.random in src/sim (use the seeded rng).
- content/ is data only. src/ contains no game content or UI strings (use t(key) and content files).
- One district = one folder in content/districts/.
- All art and audio are generated in code. No downloaded assets.
- No real brands, logos, public figures. The Merlion is never used as a logo or icon.
- Ethnicity never drives behaviour. Every cultural fact and Singlish line goes in docs/CONTENT_REVIEW.md.
- content/psychology/ and src/sim/psychology.ts belong to the psychology team: change only the interface, never invent a model.
- Never commit API keys or secrets.

## Before you finish any task
npm run validate && npm run lint && npm test && npm run build — all must pass. Update docs/PROGRESS.md and docs/DECISIONS.md.

## Orientation (added during Phase 1)
- Plan: docs/IMPLEMENTATION_PLAN.md. Architecture: docs/ARCHITECTURE.md.
- Maps are generated: edit tools/maps/<district>.ts, run `npm run maps`, commit the JSON.
- src/shared is imported by the sim, so the same rules apply there (no Phaser, no Math.random).
- `npm run sim:headless -- --seed 42 --days 2` runs the city with no graphics.
- `?debug=art` opens the art gallery. `?debug=1` is reserved for the debug panel, which is not built yet (M5).
