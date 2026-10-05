# Decisions

One line per judgement call: what was chosen and why. Newest at the bottom of each section.

## Tooling
- TypeScript pinned to `~6.0.3`, not the latest 7.x: `typescript-eslint` 8.71 supports `<6.1`, and TS 7 (native) has no JS API for lint tooling yet.
- Own A* in `src/sim/nav/` instead of easystarjs: easystar is callback/async based, which fights a deterministic fixed-step sim.
- `tsx` runs TypeScript tools (validate, maps, headless) directly in Node.

- Phaser 4.2.1 used as required. v4 removed `TextureManager.generate`, so grids are rasterised through `ImageData` into canvas textures (`textures.addCanvas`).
- Font textures are white and every BitmapText is tinted with a palette colour by `ui/text.ts`, so on-screen text is always exactly on-palette.
- Fonts are pre-rendered at 2× and 3× (separate bitmap fonts) instead of scaling a 1× font, so text stays unscaled and pixel-rounded.
- Vite `base` is `/<repo>/` inside GitHub Actions (from `GITHUB_REPOSITORY`) and `./` elsewhere, so `vite preview` and any static host also work.
- Schemas allow an empty card list; the "exactly 25 cards" rule is a unit test, so later phases can add cards freely.

## Simulation
- Sim tick = 1/20 game minute (integer ticks); 30 ticks per real second at 1× gives the PRD's 16 real minutes per game day.
- Day 0 is a Friday, so a first session sees weekday commuting and the weekend soon after.
- Weather uses a per-day forked RNG so it does not depend on history (stable across save/load).
- Save stores tick + seed (not a full sim snapshot); on load the sim is rebuilt at that tick from schedules. This is robust to sim-state shape changes; the behaviour RNG stream restarts, which counts as a new input.
- Every `decide()` situation carries a `defaultChoice` computed by the sim from schedule data; the placeholder returns it unchanged.

## Art
- Large art (buildings, landmarks, portraits) is drawn with a small grid DSL (`src/art/grid.ts`) whose output is still a palette-keyed character grid, as the PRD asks.
- Characters are composed procedurally from layers (body, hair style, clothes, prop) and outlined in Ink; there are 10 hair styles and 11 props, plus seated frames and 11 two-frame action poses.
- Decor pieces carry their own ground line (`baseY`) for depth sorting, a collision footprint, and an optional night-light mask drawn above the night tint.
- Hawker stalls are two decor pieces (back wall + counter) so the hawker standing between them is drawn correctly.
- Soft character shadows use Ink at low alpha; this is the one deliberate blend (PRD asks for "soft shadow").
- The tileset order is append-only (gid = index + 1) so committed maps never shift.

## Content
- 25 cards each have exactly one `taughtBy`. The 5 residents who are not primary teachers (airport staff, Teck Lim MRT staff, 3 hawkers) give a secondary unlock path to a card, so every resident teaches 1–2 topics.
- District display names live in each `district.json` (content, like card text), not in `strings/en.json`, so adding a district needs no edits outside its folder.
- Districts are auto-discovered from `content/districts/*/`, so registering a new id needs no code change.
- `spots.json` is the sim's source of truth for spots; the map's `spots` object layer mirrors it for Tiled, and validate checks they match.
- Map layers: `ground`, `overhead` (roofs/canopies drawn above characters), `collision` tile layers; `objects` (decor), `spots`, `lights` object groups. `overhead` and `lights` are extra layers beyond the PRD's four.
- The Merlion card icon is a water-spout motif, not the Merlion figure, to stay well clear of logo/icon use.
