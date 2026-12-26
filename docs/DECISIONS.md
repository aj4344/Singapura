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

- `npm run maps` auto-discovers `tools/maps/<district>.ts`; each default-exports a map builder. The
  generators themselves are M2 work.
- The e2e smoke test builds with a relative base so it also works inside GitHub Actions.

## Simulation
- Sim tick = 1/20 game minute (integer ticks); 30 ticks per real second at 1× gives the PRD's 16 real minutes per game day.
- Day 0 is a Friday, so a first session sees weekday commuting and the weekend soon after.
- Weather uses a per-day forked RNG so it does not depend on history (stable across save/load).
- Save stores tick + seed (not a full sim snapshot); on load the sim is rebuilt at that tick from schedules. This is robust to sim-state shape changes; the behaviour RNG stream restarts, which counts as a new input.
- Every `decide()` situation carries a `defaultChoice` computed by the sim from schedule data; the placeholder returns it unchanged.
- The sim state is plain data (no class instances besides the static World), so it can be logged, inspected or serialised; the rng is the only stateful service and its state is a 4-number array.
- Per-tick order is fixed: clock → weather → schedule checks → resident steps → hawker stalls → (each minute) shelter and chatter. Residents always iterate sorted by id.
- Tile-level movement uses smoothed A* paths; abstract movement uses straight lines × 1.2 detour factor. Promotion snaps to the nearest walkable tile; demotion converts the remaining path length into a travel time.
- Meals are atomic: a schedule change waits until the tray is returned. Sheltering is also atomic until the rain stops; then the resident's plan is rebuilt for whatever entry is active.
- The hawker centre is treated as covered: diners do not leave their meal to shelter. Stalls are open only while their hawker resident is at the stall selling.
- If no seat is free after 3 tries the diner takes the food away ("da bao") instead of waiting forever.
- Choped seats are offered to `decide(respectChope)` once per diner per seat per meal, so "respected" counts distinct (diner, seat) encounters.
- Chatter fires per minute for idle pairs within 3 tiles, 15% default chance, 45-minute cooldown per resident; the sim picks line indices, the game shows the text.
- Commands are recorded with their tick in `sim.inputs` so a run can be replayed exactly.
- MRT travel time = wait 2 min + 3 min per stop + 4 min per transfer; residents are hidden while riding.
- Elderly residents (65+) walk 20% slower; children 10% faster. Age is a role-like attribute, never ethnicity.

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

## M2 Teck Lim
- Night and dusk are a colour multiplied over the world, not a translucent layer: the layer turned the cream floors grey.
- The player lives in `src/game`, not the sim: nothing in the city reacts to them yet except `talkStart`/`talkEnd`.
- Talk range is 2.2 tiles so hawkers can be reached across their counters.
- Lunch meals of residents who are in Teck Lim at midday are bunched around 12:15, so the tables fill.
- The three commuter destinations got one door spot each; their maps are M4.
- `ChatProvider` (scripted or AI replies) is left to M5; dialogue runs from `src/dialogue/runner.ts`.
- Audio, saving, settings, the MRT map, the airport intro and the debug panel are not part of M2.
- The closing "at home" card waits until all 25 cards exist (M4).
