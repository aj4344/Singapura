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

## M3 MRT and Airport
- The MRT map can be opened anywhere, but a ride only starts at a station, so players can plan from wherever they are.
- The airport intro is an ordinary district rather than its own scene, so it needs no special code path for maps or residents.
- The intro can be skipped with a button.

## M4 Five districts
- Some residents start very early (from 05:40) so no district is empty when the game begins at 06:30.
- Districts share one street layout helper (`tools/lib/street.ts`); landmarks differ per district.

## M5 Polish
- The save holds the player's progress only; the city is rebuilt from seed and tick. Meals in progress are not kept.
- With `?fresh` nothing is read from or written to the save; tests use it.
- The second line of a chat appears after the first, and an overlapped bubble is removed: two bubbles on top of each other could not be read.
- "Large" text applies to dialogue, choices, cards, tips and control help. HUD, menu rows and speech bubbles stay 2× so they fit.
- The optional ambient music loop was left out.

## Phase 1 summary

**Built.** An arrival hall and six districts on a stylised MRT with transfers; 30 residents with routines, commuting, hawker queues, seat choping, tray return, rain shelter and chatter; branching dialogue and 25 culture cards; Culture Book; title, pause and settings, synthesised sound, save and continue, debug panel; optional chat interface, off by default; psychology placeholder behind `decide()`.

**Cut or simplified.**
- No ambient music loop (optional in the spec).
- The airport is a district, not a separate scene.
- A save does not restore the city's exact state, only the player's progress and the time.
- "Large" text does not enlarge the HUD, menu rows or speech bubbles.
- Code folders differ slightly from the spec: player movement is `src/game/player.ts`, not `src/game/input/`; there is no `conditions.ts` separate from the dialogue runner.

**Known issues and untested.**
- Not tried on a real phone, in Safari or on Windows.
- Sounds are generated and the tests see them requested, but nobody has listened to them.
- Residents do not react to the player walking into them.
- Most people are home overnight, so there is little to do for about 6 real minutes of each day.
- Optional chat has only been tested against a stand-in.
- All cultural content awaits Singaporean review.
- `.github/CODEOWNERS` still has a placeholder psychology username.
- "Chope" is also the name of a Singapore booking company.

**Measured** (26 Dec 2026, headless Chromium, 4 cores, 390×844 viewport at 3×): 59–60 fps in Teck Lim at lunch, at 16× speed and in rain. This is not a measurement of a phone. Production build: 1.8 MB on disk; first load about 446 KB compressed, plus one map of 1–3 KB compressed per district.

**Five most valuable next steps.**
1. Play it through on a phone and fix what feels slow or confusing.
2. A Singaporean reviews `docs/CONTENT_REVIEW.md`.
3. Decide the name, then merge and publish.
4. Listen to the sounds and tune them; add the ambient loop if wanted.
5. Start Phase 2 with the psychology team: agree the traits, then fill in `decide()`.

## After Phase 1 (26 Dec 2026)
- Card markers and the book's "ask ... they are here" line come from the same rule as dialogue (`teachable`), so they cannot promise a card a conversation will not give. A marker hides while you stand beside that person or while they are speaking.
- "Sleep to 6:30" (20:00 to 06:30) runs the real city forward instead of jumping the clock. It gives no reward and skips no content.
- Large text adds a second row to the top bar instead of shrinking it. Switching size redraws the bar when the menu closes.
- At Large, the Culture Book lists one card per row, four to a screen, and splits long cards into pages. MRT station names and trip details keep the normal size: larger names collide on the map.
- The MRT map puts the number of cards left beside each station, not in the trip details, which have no room for a fifth line on a two-change trip.
- Music is a short pentatonic pattern composed in code, sparser at night, with its own switch. Turning Sound off still mutes everything. Old saves load with music on.
- A sideways touch phone gets a note to turn it upright; the game is not rotated or blocked.
- `sim:research` counts `decide()` calls from outside the psychology module, so no model or trait was added.
- Browser tests run in CI with one browser and one retry, because shared runners are slow.
- Pull request #4, an older separate build of Teck Lim and the MRT, was closed unmerged. Its branch is kept.
- The owner published the game before the Singaporean content review and before deciding on the name "Chope". Both remain open.

**What this changes in the Phase 1 summary.** Music, large text on the bar, menus and bubbles, and the long wait overnight are now addressed. The rest of its known issues still stand.

