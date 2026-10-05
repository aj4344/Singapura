# Chope Phase 1: implementation plan

This is the engineering plan behind `PHASE1_PRD.md`: how each requirement will be built. If a session ends early, read `PROGRESS.md` first and this file second.

---

## 1. Shape of the system

```
content/ (JSON)  ──►  shared/schemas (zod)  ──►  ContentBundle
                                                  │
                    ┌─────────────────────────────┴───────────────┐
                    ▼                                             ▼
        src/sim  (pure TS, seeded, fixed step)        tools/ (Node: validate, maps, headless)
          createSim(seed, content) → Sim                      uses the same sim
          sim.step()   sim.state   sim.commands
          sim.events  (append-only log)
                    │ read-only state + events
                    ▼
        src/game (Phaser 4) ── render residents / tiles / tint / rain
          input → sim.commands (setActiveDistrict, talk, debug)
        src/ui   (HUD, dialogue box, book, map widgets built on Phaser objects)
        src/dialogue (runner + conditions + ChatProvider)
        src/save (localStorage, versioned, migrate())
```

The sim never sees Phaser, the DOM, `Math.random` or `Date`. ESLint enforces this.

## 2. Time

| Quantity | Value |
|---|---|
| Real-time rate | 1 game day = 16 real minutes, so 1.5 game min per real second |
| Sim tick | 1/20 game minute (integer ticks, so no float drift) |
| Ticks per real second at 1× | 30 (the render interpolates between ticks at 60 fps) |
| Ticks per day | 28 800 |
| New game | Day 0 (a **Friday**) at 06:30, so a first session sees weekday commuting, and the weekend arrives about 12 real minutes later |
| Debug speeds | 1×, 4×, 16× (run N ticks per real tick) |

`minuteOfDay = (tick % 28800) / 20`. Weekend = Saturday or Sunday.

## 3. Determinism

- `rng.ts` uses sfc32, seeded from a string hash. Its state is a plain array, so it can be serialised.
- **Forked streams:** weather for day *d* uses `rng(seed, "weather", d)`, so the weather never depends on history (save/load stays stable). Behaviour uses one main stream consumed in a fixed order (residents iterate sorted by id).
- Inputs are commands: `setActiveDistrict`, `talkStart/End`, `forceWeather`, `fastForward`. Same seed + same command sequence gives the same event log (unit test).
- The active district changes movement fidelity (LOD), so it is a recorded command too.

## 4. Movement and LOD (PRD §11.2)

- Positions are tile units (floats); spots are tile coordinates.
- **Abstract mode** (off-screen districts): a walk from A to B takes `distance × 1.25 / speed` and the position interpolates linearly. There is no pathfinding.
- **Tile mode** (the active district): A* (8-way, no corner cutting, line-of-sight smoothing) on the district collision grid, moving at walk speed.
- **Promotion** (district becomes active): snap the interpolated position to the nearest walkable tile and re-path to the target. **Demotion:** remaining path length becomes remaining travel time.
- Collision grids load lazily (`sim.attachDistrictGrid(id, grid)`), so headless runs need no maps.

## 5. Residents

- Each resident's state is `{ district | null, x, y, facing, activity, plan: Step[], hidden, busyWith }`.
- **Steps:** `walk(spot)`, `ride(route)`, `act(activity)`, `hidden(activity)`, `meal(...)` (handled by the hawker machine), `shelter`.
- **Schedule:** sorted `{time, district, spot, activity, options?}` lists for weekday and weekend. When the clock crosses an entry, the plan is rebuilt: a different district means walk to the station, ride, appear at the destination station, then walk to the spot. Atomic tasks (meal, ride) finish before a new entry takes over.
- Hidden activities (`home`, `sleep`, `work_inside`) make the resident invisible at a door spot.
- **Commuters:** at least 10 residents have schedule entries in two or more districts per day. Two meeting places are guaranteed for each.

## 6. Hawker centre (abstract state machine, rendered from spots)

```
arrive → [decide chopeSeat] → walk to free seat, place tissue (event chope)
       → [decide joinQueue] pick stall → queue (spots q0..q4) → served (2–4 min)
       → find seat: own choped seat, else nearest free; for every choped seat skipped
         → [decide respectChope] (default true) → event chope_respected
       → no seat after retries → takeaway ("da bao") → leave
       → eat (12–20 min) → walk to tray return (event tray_returned) → resume schedule
```

- A stall is open while its hawker resident is at the stall doing `sell`.
- Seats are spots with `kind: seat`. A tissue sprite is drawn on choped seats.

## 7. Weather

- Per day: storm with probability 0.7; start uniform 15:00–17:00; duration 30–90 min; 20 min `cloudy` lead-in.
- During `rain`, outdoor residents get `[decide seekShelter]` (default true) and walk to the nearest `shelter: true` spot in their district (events `shelter_start/end`), then resume.

## 8. Psychology hook

`decide(resident, situation, rng) → { choice, source: "default" }`. Every situation carries the `defaultChoice` the sim computed from schedule data. The placeholder returns it unchanged. There are 4 call sites: `chopeSeat`, `respectChope`, `joinQueue`, `startChatter`, plus `seekShelter` as a 5th.

## 9. Content model

| File | Key fields |
|---|---|
| `districts/<id>/district.json` | `id, name, station, size, spawn, banner, features (lanterns, festivalLights, parallaxSky, lightUp), places.hawker?` |
| `districts/<id>/spots.json` | `[{id, x, y, kind, shelter?, facing?}]`, the sim's source of truth for spots |
| `districts/<id>/map.json` | Tiled JSON: `ground`, `overhead`, `collision` tile layers; `objects`, `spots`, `lights` object groups |
| `residents/<id>.json` | the PRD §4 fields + `spriteVariant {skin, hair, hairColor, top, bottom, prop, ...}`. No ethnicity field (tested) |
| `dialogue/<id>.json` | `start[] (conditional), nodes{lines[], choices[], unlock?, end?}, chatter[]` |
| `culture/cards.json` | the PRD §6 fields + `hint`. `icon` = key of a code-generated icon |
| `transit/mrt.json` | `lines[{id, name, colour, stops[]}], stations[{id, name, district | null}], timing` |
| `psychology/residents.json` | `[{id, traits: {}, notes}]` |
| `strings/en.json` | every UI string, nested keys, `{param}` interpolation |

Districts are auto-discovered with `import.meta.glob` in the game and `fs` in tools. Adding a folder is enough.

## 10. Art pipeline

- `palette.ts`: 16 colours, each with a one-character key (`k` Ink, `n` Night, `s` Sky, `b` Bone, `f` Floor, `y` Kaya, `l` Leaf, `1/2/3` skins, `r` Stool red, `p` Bougainvillea, `o` Orchid, `t` Teal, `c` Cyan, `m` Mint; `.` is transparent).
- A tiny grid DSL (`rect`, `line`, `circle`, `stamp`, `mirror`) builds large sprites (landmarks, portraits) as character grids. A unit test checks every grid uses palette keys only.
- **Characters:** layered templates (body, arms, hair style, clothes, prop) recoloured per `spriteVariant`, giving 4 directions × 3 walk frames plus action poses (sit, eat, sweep, phone, tai chi, chess, sell). Portraits (32×32) come from the same variant.
- **Font:** 5×7 proportional glyphs with 2-row descenders, rendered at 2× (Normal) or 3× (Large) through Phaser BitmapText with code-built font data.
- **Boot:** grids are rasterised into one atlas canvas (shelf-packed), one tileset canvas (a grid, for Tilemap) and one font canvas.
- **Lights:** a night tint rectangle goes over the world, and glow sprites from the map's `lights` layer are drawn above it, so windows and lanterns visibly light up.

## 11. Scenes

`Boot → Title → (Airport intro | District)`. `UI` runs in parallel over the district (HUD, dialogue, toasts). `CultureBook`, `MrtMap` and `Pause` are overlays that pause the sim. `Transit` plays the 2–4 s ride while fast-forwarding the sim by the trip's duration. `ArtGallery` is at `?debug=art`.

A non-Phaser `runtime.ts` singleton owns the sim, progress (cards, flags), settings, the save timer and the fixed-step accumulator.

## 12. Testing

- **Vitest:** clock, schedule, rng, determinism, routing, A*, hawker (chope respected, trays returned, queues at mealtimes), rain shelter, `decide()`, validate, card reachability (graph walk over dialogue), no ethnicity fields, save migration, palette compliance, i18n key coverage.
- **Playwright:** drive the production build through `window.__chope` (a test/debug API) to capture the 12 screenshots and assert zero console errors.

## 13. Delivery flow

One branch and one PR per milestone (`m0-foundations` … `m6-ship`). Before every merge, `validate`, `lint`, `test` and `build` must pass locally. `PROGRESS.md` is updated in every PR.

## 14. Cast and cards (summary; details in content files)

- 25 primary teachers, one per card, plus 5 more residents (airport staff, Teck Lim MRT staff, and 3 additional hawkers). The extra 5 offer a *secondary* path to a card, so every resident teaches 1–2 topics.
- 30 residents: about 17 live in Teck Lim (the heartland), the rest across the other districts. 10+ commute daily (office workers to Marina Bay, students to Orchard/Bugis, a shopkeeper to Chinatown, and others).
- Skin tones 10/10/10. Roles drive schedules; nothing reads ethnicity.
