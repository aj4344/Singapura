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

## M2: Teck Lim
- The city pauses while a conversation or the Culture Book is open. One real second is 1.5 game minutes, so reading would otherwise cost you lunch.
- A card unlocks when the last line of its explanation is shown, so it cannot be earned by skipping the lesson.
- 17 residents, not only the 12 who live here: 5 commuters who will teach cards in other districts in M4 already live, eat and commute here. Until those districts have maps, their workday is "inside", at that district's station exit.
- Rain shelter uses only spots of kind shelter, bench or poi, and prefers free ones, so people no longer shelter on top of each other or in a hawker's stall.
- After returning a tray, diners move to a free spot nearby. They used to pile up at the tray return.
- Hawkers can walk behind their counters; the player cannot. The player talks across the counter, only from the front.
- One stall is always open from breakfast to supper: Arif takes his break after the others return.
- One chatter bubble on screen at a time, so two conversations never cover each other.
- Stall signs are food pictures, not words: the smallest readable text is too wide for a stall.
- The night tint uses multiply blending. A plain overlay turned the whole street grey.
- Phaser replays its key queue when two key events land in one frame, which fired actions twice. `src/ui/keys.ts` handles each press once.
- The committed map must equal the generator's output; a unit test checks it.
- The HUD has only the Culture Book button. Map arrived with M3; Pause comes with M5, instead of showing buttons that do nothing.
- Measured on the production build, headless Chromium, lunch hour, 17 residents, raining: 60 fps, and 60 fps with the CPU slowed 4×. The district's own update takes 0.1 ms (0.4 ms slowed). This is not a real phone; test on one before M6.
- Bundle: 1,669 kB (445 kB gzipped), mostly Phaser. The Teck Lim map is a separate 36 kB file (4 kB gzipped).

## M3: Airport and MRT
- The clock stands still at the airport until the first train. One real minute is 1.5 game hours, so a slow reader would otherwise miss both Devi and breakfast.
- The introduction suggests one thing at a time (walk, say hello, open the book, take the train, meet Faizal) and works in any order. Skipping it still gives the transport card.
- The transport card is needed only once, at the airport. There are no fares or balances: they would teach little and get in the way.
- The MRT map opens anywhere (HUD button or M) but you can only travel from the station, so the station stays a real place.
- Districts without a map are shown with their full route and "Opens later". They open by themselves when their `map.json` exists.
- Lines carry a two-letter code everywhere they have a colour, so nothing depends on colour alone.
- A ride takes 2 to 4 seconds depending on the number of stops, while the sim runs through the trip's minutes. The next map loads during the ride; if the connection drops, the train keeps going and retries.
- Commuters fade at the station doors. In the sim they leave at once; only the drawing lingers.
- The camera may look a few rows above a map whose station is close to its top edge, so the HUD never hides the doors.
- People waiting in the arrival hall are scenery. The PRD's resident count stays at about 30, and nobody pretends to be someone to talk to.
- Indoors there is no rain, and the day and night tint is weaker.
- Devi (airport staff) gives a second way to earn the `hawker_culture` card. She lives in Teck Lim and commutes.
- The hall has no gaps one tile wide on the way to the train; a unit test checks it. The first version was awkward with arrow keys.
- Browser tests write screenshots to `test-results/` unless `UPDATE_SCREENSHOTS=1` is set, so running them does not change the repo.
- Measured like M2 with the CPU slowed 4×: 59 to 60 fps in both districts and on the train. Bundle 1,698 kB (454 kB gzipped); the airport map is a separate 11 kB.
