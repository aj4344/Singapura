# CHOPE — Phase 1 "Explore": PRD and autonomous build instructions

You are a senior game developer building **Phase 1 of Chope** on your own, start to finish, inside this repository. **No human will answer questions while you work.** Read this whole document first, then build.

---

## 0. Operating rules (read first)

1. **Never stop to ask.** When something is unclear, choose the simplest option that fits this document, write one line in `docs/DECISIONS.md` (what you chose and why), and continue.
2. **Persist your plan.** First, copy this entire document into the repo as `docs/PHASE1_PRD.md`. Then create `docs/PROGRESS.md` with every milestone from §15 as a checklist. Update it and commit after every milestone. If your session ends early, the next session must be able to continue from `PROGRESS.md` alone.
3. **Commit often**, at least once per milestone, with clear conventional messages (`feat:`, `fix:`, `docs:`, `test:`, `chore:`). Use the branch and pull-request flow your environment provides. Never force-push `main`.
4. **Generate all art and audio in code.** Do not download images, tilesets, sprite packs, fonts or sound files. npm packages are allowed.
5. **No copyrighted characters, brands or logos.** "8-bit / Mario-style" describes a look only. No Nintendo characters. No real company, hotel, mall or shop names. Stalls and shops get invented names.
6. **Out of scope:** money, prices, wallets or any economy; a psychology model (placeholder only, §8); politics; anything about religion beyond respectfully showing places of worship and festival decorations.
7. **Ethnicity never drives behaviour.** A resident's role (student, hawker, retiree, cleaner, office worker…) drives schedule and dialogue, never their ethnicity.
8. **Flag every cultural claim.** Every fact about Singapore and every Singlish line that appears in game text must also be listed in `docs/CONTENT_REVIEW.md`, marked `needs Singaporean review`.
9. **Protect the scope.** If time or context runs low, finish the current milestone cleanly, update `PROGRESS.md`, commit, and stop. A complete smaller game beats a broken bigger one.

---

## 1. Product summary

| | |
|---|---|
| **Name** | Chope. Named after the Singapore custom of reserving a hawker seat with a packet of tissues |
| **Pitch** | A cosy pixel-art explorer game set in a miniature Singapore. Ride the MRT between famous districts, meet the people who live there, and learn how everyday life works |
| **Player** | An international student arriving in Singapore to begin university |
| **Platform** | Web browser, phone (portrait, touch) and desktop (keyboard). One static build deployed to GitHub Pages |
| **Audience** | Curious players, newcomers to Singapore, and the university admissions reviewers this portfolio project is shown to |
| **Phase 1 goal** | A polished, playable, shareable link that shows a living, culturally rich Singapore in miniature, built so Phases 2–5 add to it rather than rewrite it |

### Goals
- **G1.** Explore 6 districts of a stylised Singapore, connected by an MRT you ride.
- **G2.** About 30 named residents live real daily routines across the city, visibly travelling by MRT.
- **G3.** Talk to anyone. Scripted, branching dialogue teaches Singapore culture.
- **G4.** Collect 25 Culture Book cards. That is the reason to explore everywhere.
- **G5.** Modern-feeling 8-bit art: tight palette, smooth camera, day/night, rain, juicy UI.
- **G6.** An architecture ready for the later phases: the simulation runs without graphics, it is deterministic, and all content is data.

### Non-goals (Phase 1)
Economy or money; psychology model; required AI chat; combat; quests with fail states; multiplayer; accounts or backend; native app stores; languages other than English (but prepare for them, §11).

### Future phases (do not build, but do not block)
2 **Minds**: psychology model plus a headless research mode. 3 **Voices**: AI conversations and memory. 4 **Life**: economy and story mode. 5 **Grow**: more districts and a festival calendar.

---

## 2. Player experience

### Core loop
**Arrive → explore a district → talk to residents → unlock culture cards → ride the MRT to the next district → watch the city change with time and weather → repeat.**

### First five minutes (scripted, skippable)
1. Title screen: a pixel skyline cycling through day and night. Start / Continue.
2. **Changi Airport arrival hall** (a small intro scene). The player, with a suitcase, is greeted by an airport staff member. They receive a transport card and a 3-line welcome.
3. Tutorial prompts: how to move, talk and open the Culture Book.
4. Board the green line to **Teck Lim** (the heartland home base). The train-ride transition plays.
5. At Teck Lim station an MRT staff member suggests breakfast at the hawker centre. The first cards (*Ordering kopi*, *Chope*) are a short walk away.

After that there are no forced quests. Light hints in dialogue point toward other districts.

### End of Phase 1 content
Collecting all 25 cards shows a warm closing card: *"You're starting to feel at home."* The game keeps running afterwards.

---

## 3. The world: Singapore in miniature

### 3.1 MRT network (stylised, approximate real line colours)

The in-game network is a **simplified, stylised** version of the real one. Show this disclaimer on the MRT map screen: *"Stylised map, not to scale."*

| In-game line | Colour | Stops in order |
|---|---|---|
| East–West (green) | `#009645` | Changi Airport → **Teck Lim** (fictional) → Bugis → City Hall |
| North–South (red) | `#D42E12` | Orchard → Dhoby Ghaut → City Hall → Marina Bay |
| North–East (purple) | `#9900AA` | Chinatown → Dhoby Ghaut → Little India |

- **Interchanges:** City Hall (green/red) and Dhoby Ghaut (red/purple). They are transfer points only, not explorable districts.
- **Travel:** at any station, open the MRT map and pick a destination. Routing finds the path, including transfers. Play a 2–4 second train-ride transition (carriage interior or a track view with the line colour), then load the destination district.
- Add these line colours as **extra UI-only colours**, used just on the MRT map and signage. They are outside the 16-colour art palette (§9).
- List the network in `CONTENT_REVIEW.md` as stylised, for review.

### 3.2 Districts

Each district is its own folder (§11.3) and loads on demand. Target size is about **30×48 tiles** (16 px tiles). Each has an MRT station entrance and an on-screen name banner on arrival. Draw landmarks **stylised and inspired by** the real places; label them with district or generic names only.

| District | Station | Landmark scenes (stylised) | Everyday life | Cards |
|---|---|---|---|---|
| **Changi Airport** (intro only) | Changi Airport | Arrival hall, indoor greenery | Staff, travellers | none |
| **Teck Lim heartland** (fictional, home base) | Teck Lim | HDB blocks, void deck with stone chess tables, playground, covered walkways, **open-air hawker centre** (6 stalls, round tables, stools, tissue packets, tray returns), provision shop | Aunties, uncles, students, hawkers, cleaner | 8 |
| **Marina Bay** | Marina Bay | Waterfront promenade, the Merlion statue (stylised), a modern skyline silhouette (no identifiable branded building), futuristic garden tree structures | Joggers, tourists, office workers | 4 |
| **Chinatown** | Chinatown | Shophouse rows with five-foot ways, a street market, a temple façade (simple, respectful), lanterns at night | Shopkeepers, elderly residents, tourists | 4 |
| **Little India** | Little India | Colourful shophouses, flower-garland stalls, a temple façade, festival street lights at night | Garland seller, families, workers on rest day | 3 |
| **Kampong Glam** (via Bugis) | Bugis | A mosque with a golden dome (stylised), colourful lanes with murals, textile shops, lanterns at night | Textile seller, café owner, students | 3 |
| **Orchard** | Orchard | Wide tree-lined shopping street (invented shop names), covered walkways, underpasses, Christmas-style light-up at night | Shoppers, students, security guard | 3 |

**Landmark rules:**
- **The Merlion appears only as a statue in the Marina Bay scene.** Never use it in the logo, title screen branding, app icon or favicon. The Singapore Tourism Board protects the Merlion symbol and does not permit it as a logo or trademark.
- No real hotel, mall or company names, and no identifiable branded logos.
- Places of worship are shown respectfully and simply, with no interior scenes and no interactive behaviour beyond a resident explaining visiting etiquette.

### 3.3 Time and weather (global, shared by every district)
- **Game clock:** 1 in-game day = **16 real minutes**, starting at 06:30. Weekday/weekend flag. HUD shows time.
- **Day/night tint:** warm dawn, bright noon, orange dusk, blue night. At night, windows light up and festival lights and lanterns glow.
- **Afternoon thunderstorm:** on most days, starting between 15:00 and 17:00 and lasting 30–90 in-game minutes. Lightning flash, rain particles, darker tint. Residents move under shelter (covered walkways, void decks, five-foot ways) and come out after.

---

## 4. Residents (the multi-agent layer)

Create **30 named residents** in `content/residents/*.json`. Mix ages, genders, roles and backgrounds, and spread three skin tones evenly. Write everyone with dignity and an inner life. Include a foreign worker on his rest day and a domestic helper meeting friends on Sunday, written with respect.

Each resident has: `id`, `name`, `role`, `homeDistrict`, `homeSpot`, `spriteVariant`, `portrait` (32×32, code-generated), `dialogueId`, `psychologyId`, and a `schedule` (weekday and weekend lists of `{ time, district, spot, activity }`).

- **At least 10 residents commute between districts** during the day by MRT. The player should be able to meet the same person in two places at different times.
- **Mealtimes:** around 07:30, 12:00 and 18:30, residents in Teck Lim queue at hawker stalls. Some place a tissue packet on a seat first ("chope"), and others **respect** choped seats. After eating they carry trays to the return station.
- **Idle animations:** eating, sweeping, playing chess, tai chi, scrolling a phone, selling, jogging.
- **Ambient chatter:** two idle residents near each other sometimes exchange short speech-bubble lines (from their dialogue data) that the player can watch from a distance.
- **Rain response:** move to the nearest shelter; return afterwards.

---

## 5. Talking to residents

- **Interact:** walk up and press **E / Space**, or tap the resident. A dialogue box opens with portrait, name and role, and a typewriter text effect.
- **Branching scripted dialogue** lives in `content/dialogue/<id>.json`: nodes, lines, and 2–3 player choices. Lines can depend on time of day, weather, district, and cards already collected.
- **Each resident teaches 1–2 culture topics.** The explanation unlocks the card with a pop animation and sound.
- **Singlish:** use it lightly and correctly; each particle has a specific meaning (*lah* emphasis or persuasion, *leh* softening or mild complaint, *lor* resignation, *meh* scepticism, *hor* seeking agreement, *sia* exclamation, *liao* already). Formal roles at work (MRT staff, airport staff, office workers in meetings) speak standard English. Log every Singlish line in `CONTENT_REVIEW.md`.
- **Optional AI chat, off by default:** define a `ChatProvider` interface with:
  - `ScriptedProvider`: the default, using the JSON dialogue.
  - `RemoteLLMProvider`: posts the resident's profile and the conversation to a URL in `VITE_CHAT_ENDPOINT`. If that variable is unset, the free-text option is hidden. **Never put an API key in client code.** Document in the README how a small proxy could be added later. Do not build or deploy one.

---

## 6. Culture Book

The 25 cards go in `content/culture/cards.json`. Each card has: `id`, `title`, `district`, `icon` (code-generated pixel icon), `taughtBy` (resident id), `body` (2–4 plain sentences), `tryIt` (one practical tip), `reviewStatus: "needs Singaporean review"`.

| District | Cards |
|---|---|
| Teck Lim (8) | Chope · Ordering kopi (kopi, kopi-O, kopi-C, siew dai, kosong, peng) · Returning your tray · Hawker culture and its 2020 UNESCO listing · HDB living · The void deck (weddings, wakes, chess, community) · "Uncle" and "Auntie" · Queue culture |
| Marina Bay (4) | The Merlion's story · Land reclaimed from the sea · A city in nature (greenery everywhere) · The free evening light-and-water show |
| Chinatown (4) | Shophouses and five-foot ways · Chinese New Year · Visiting places of worship respectfully · Singlish particles |
| Little India (3) | Deepavali · Flower garlands · Rest days (where workers and helpers gather on Sundays, told with respect) |
| Kampong Glam (3) | Hari Raya Puasa · Malay heritage and kampong spirit · Four official languages (English, Malay, Mandarin, Tamil; Malay is the national language) |
| Orchard (3) | Afternoon thunderstorms and covered walkways · MRT etiquette (let passengers alight first, priority seats, no eating or drinking) · The year-end street light-up |

**Culture Book screen:** grid grouped by district; locked cards greyed with a hint ("Someone at the void deck might know"); HUD count (e.g. `7/25`).

---

## 7. Accessibility and comfort
- A text size option (Normal / Large).
- A reduce-motion option (disables screen shake, lightning flash and heavy tweens; also respects `prefers-reduced-motion`).
- Never signal anything by colour alone or sound alone. Card unlocks, rain and interactions all have a visual cue plus text.
- Minimum on-screen text size: 2× the base pixel font.

---

## 8. Psychology placeholder (do NOT build a model)

The psychology will be designed later by a psychology collaborator.

- `content/psychology/residents.json`: one entry per resident, e.g. `{ "id": "uncle_tan", "traits": {}, "notes": "TODO: defined by psychology team" }`.
- `src/sim/psychology.ts`: exports `decide(resident, situation, rng) => Decision`. For now it returns the default scheduled behaviour unchanged. **Route every personality-relevant choice through it:** respect a choped seat or not, start ambient chat or not, shelter from rain or not, join a queue or not.
- `docs/PSYCHOLOGY_PLACEHOLDER.md`, written for a psychology student, not a programmer: what `decide()` receives, what it returns, every call site, example situations, and how to plug in a real model later by editing JSON and that one function.

---

## 9. Art direction: modern 8-bit

**Feel:** "a 2020s indie game that loves the 8-bit era." Crisp, colourful and polished, not a literal NES ROM.

- **Base resolution:** 288×512 portrait (9:16), 16×16 tiles. Phaser `pixelArt: true`, `roundPixels: true`, `Scale.FIT`, centred. On wide screens, fill the letterbox with a tasteful, dim, palette-coloured pattern.
- **Characters:** 16×24 sprites, 4-direction walk (3 frames), idle bob, soft shadow. Vary hair, clothes and props (school bag, lanyard, cleaner's cart, shopping trolley, delivery bag).
- **Art palette: exactly these 16 colours** for all art and UI (MRT line colours are the only exception):

| Name | Hex | Name | Hex |
|---|---|---|---|
| Ink | `#05070F` | Stool red | `#E63946` |
| Night | `#0B1D3A` | Bougainvillea | `#FB6F92` |
| Sky | `#8FD8EA` | Orchid | `#7B2CBF` |
| Bone | `#F2E8D5` | Peranakan teal | `#2EC4B6` |
| Floor | `#FFE9A8` | Neon cyan | `#00E5FF` |
| Kaya | `#FFB703` | HDB mint | `#06D6A0` |
| Leaf | `#1E9E5A` | Skin 1 | `#F2C6A0` |
| Skin 2 | `#C98B5A` | Skin 3 | `#8A5A3C` |

- **Modern polish:** camera follow with gentle lerp and district bounds; day/night as a screen tint; rain particles; tweened UI panels; typewriter dialogue; a small bounce on card unlock; footstep dust; a subtle parallax sky in Marina Bay.
- **Pixel font:** a bitmap font defined in code as glyph grids (uppercase, lowercase, digits, punctuation). Readable on phones.
- **Sprites and tiles:** defined as character grids in `src/art/`, converted to textures at boot. Build a debug **art gallery scene** (`?debug=art`) that shows every sprite and tile, for visual QA.

---

## 10. Audio
Chiptune-style sound generated with WebAudio (no audio files): soft footsteps, dialogue blips, card unlock jingle, MRT door chime, train hum, rain loop, thunder. Optional gentle ambient loop. Audio starts after the first user interaction. Sound on/off and volume controls.

---

## 11. Architecture (most important for the future)

### 11.1 Stack
- **Vite + TypeScript (strict) + Phaser 4** (latest stable 4.x from npm; v4.2.x at time of writing). Before relying on Phaser 3-era patterns, check the v4 changelog and type definitions in `node_modules/phaser`. If a v4 problem blocks progress after reasonable effort, switch to the latest Phaser 3.x and record why in `DECISIONS.md`.
- `zod` for content schemas. Pathfinding: your own A* or `easystarjs`.
- **Vitest** for unit tests, **Playwright** for a browser smoke test with screenshots. If Playwright cannot install a browser in your environment, skip that test and record it.
- ESLint + Prettier.

### 11.2 The simulation/game split (non-negotiable)
- **`src/sim/`** is plain TypeScript with the clock, calendar, weather, residents, schedules, routing between districts, the MRT, the hawker centre (queues, seats, chope, trays), ambient chatter triggers, and the psychology hook. **It must never import Phaser or touch the DOM.** Enforce this with an ESLint `no-restricted-imports` rule on `src/sim/**`.
- **`src/game/`** is Phaser. It reads simulation state and draws it. Player input becomes simulation commands.
- **Deterministic:** the simulation advances on a **fixed time step** and uses a **seeded RNG** passed in explicitly (no `Math.random` in `src/sim`; lint for it). The same seed and inputs give the same city.
- **Headless proof:** `npm run sim:headless -- --seed 42 --days 2` runs the simulation in Node with no graphics. It prints a summary (meals eaten, chope events, choped seats respected, rain shelters, MRT trips per line) and writes a JSON event log to `out/`. Phase 2 depends on this.
- **Off-screen residents:** residents in districts the player isn't viewing are simulated at schedule level (spot to spot with travel durations, no tile pathfinding). Full tile movement happens only in the visible district.

### 11.3 Folder structure (follow exactly)

```
/
├── CLAUDE.md                       # rules for every AI/human session (contents in §14)
├── README.md
├── LICENSE                         # MIT (code)
├── LICENSE-CONTENT.md              # CC BY-NC 4.0 (art, writing, content)
├── .github/
│   ├── CODEOWNERS
│   ├── pull_request_template.md
│   └── workflows/  ci.yml  deploy.yml
├── docs/
│   ├── PHASE1_PRD.md  PROGRESS.md  DECISIONS.md
│   ├── CONTENT_REVIEW.md  PSYCHOLOGY_PLACEHOLDER.md  ARCHITECTURE.md
│   └── screenshots/
├── src/
│   ├── sim/            # no Phaser, no DOM
│   │   ├── clock.ts  rng.ts  weather.ts  world.ts
│   │   ├── residents/  (resident.ts, schedule.ts, behaviour.ts)
│   │   ├── transit/    (mrt.ts, routing.ts)
│   │   ├── places/     (hawker.ts: queues, seats, chope, trays)
│   │   ├── chatter.ts  psychology.ts  events.ts
│   │   └── index.ts    # createSim(seed, content) → { step, state, commands }
│   ├── game/           # Phaser
│   │   ├── main.ts
│   │   ├── scenes/     (Boot, Title, Airport, District, Transit, UI, CultureBook, MrtMap, Pause, ArtGallery)
│   │   ├── render/     (residents, tilemap, daynight, rain, effects)
│   │   └── input/      (keyboard, touch, tap-to-walk)
│   ├── ui/             # HUD, dialogue box, menus, Culture Book widgets
│   ├── art/            # palette.ts, font.ts, sprites/*.ts, tiles/*.ts, textures.ts
│   ├── audio/          # sfx.ts (WebAudio synthesis)
│   ├── dialogue/       # runner.ts, conditions.ts, providers/ (scripted.ts, remote-llm.ts)
│   ├── save/           # save.ts with version + migrations
│   ├── i18n/           # t(key) lookup
│   └── shared/         # types.ts, ids.ts, schemas.ts (zod)
├── content/            # data only, never code
│   ├── districts/<id>/ map.json (Tiled-compatible JSON), spots.json, district.json
│   ├── residents/      one JSON per resident
│   ├── dialogue/       one JSON per resident
│   ├── culture/cards.json
│   ├── transit/mrt.json
│   ├── psychology/residents.json
│   └── strings/en.json # every UI string
├── tools/
│   ├── maps/           # TS generators that write content/districts/*/map.json
│   ├── validate-content.ts
│   └── sim-headless.ts
└── tests/
    ├── unit/
    └── e2e/
```

### 11.4 Rules
- **One district is one folder.** Adding a district later must not require code changes beyond registering its id.
- **All on-screen text comes from `content/strings/en.json` via `t(key)`.** Dialogue and card text live in their content files. No hard-coded UI strings.
- **Maps** are generated by scripts in `tools/maps/` into Tiled-compatible JSON (layers: ground, objects, collision, spots), so humans can later edit them in the free Tiled editor. Commit the generated JSON.
- **Content validation:** `npm run validate` checks every content file against zod schemas and checks cross-references (every `dialogueId`, `taughtBy`, `psychologyId`, schedule district/spot, and MRT stop exists). It runs in CI and before `build`.
- **Save data** (localStorage) includes `saveVersion` plus a `migrate()` function. It stores cards, position and district, game time, seed and settings.
- **Performance:** target 60 fps on a mid-range phone. Use texture atlases built at boot, cull off-screen sprites, load districts on demand, and destroy the previous district's objects on travel.
- **Debug mode** (`?debug=1`): FPS, resident count, time speed controls (1×, 4×, 16×), jump to district, toggle rain, unlock-all-cards button. Never shown in normal play.

---

## 12. Screens and controls
- **Scenes:** Title · Airport intro · District · Transit (train ride) · MRT map · Culture Book · Pause/Settings · Art gallery (debug).
- **HUD:** clock, district name, weather icon, card count, buttons for Book / Map / Pause.
- **Desktop:** arrows/WASD to move, E/Space to talk, B for the book, M for the MRT map (at stations), Esc to pause.
- **Mobile:** tap to walk (pathfind to the tapped tile), tap a resident to talk, on-screen Book / Map / Pause buttons. Detect touch and show the right control hints.
- **Pause/Settings:** resume, sound, volume, text size, reduce motion, controls help, reset progress (with confirm).

---

## 13. Content and cultural safety
- Everyone is portrayed with dignity. No accents written as jokes, no stereotypes, no caricature.
- Ethnicity never drives behaviour, schedule or dialogue tone (§0.7). Write a unit test that fails if any resident schema field named `ethnicity`, `race` or similar exists.
- Festival decorations and places of worship are shown respectfully. Residents may explain festivals and etiquette. Nobody preaches, mocks or debates religion.
- No politics, no real public figures, no real businesses.
- README states: *"Teck Lim is fictional. Districts are stylised. Characters are invented and are not claims about real people."*
- Every cultural fact and Singlish line goes in `CONTENT_REVIEW.md` with file references.

---

## 14. Repository governance files (create these)

### `CLAUDE.md` (create with this content, then expand only if needed)
```markdown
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
```

### `.github/CODEOWNERS`
```
*                       @aj4344
/content/psychology/    @aj4344 @SISTER_GITHUB_USERNAME
/src/sim/psychology.ts  @aj4344 @SISTER_GITHUB_USERNAME
```
Leave `@SISTER_GITHUB_USERNAME` exactly as written. The owner will replace it.

### `.github/pull_request_template.md`
What changed · Why · Screenshots · Checklist (validate, lint, test, build pass; CONTENT_REVIEW updated if text changed; no secrets).

### Workflows
- `ci.yml`: on pull request and push, run install, validate, lint, test, build.
- `deploy.yml`: on push to `main`, build and deploy to GitHub Pages using the official `actions/configure-pages`, `actions/upload-pages-artifact` and `actions/deploy-pages` actions, with `pages: write` and `id-token: write` permissions. Set Vite `base` from the repository name so assets load from the repo subpath. In the README, note that the owner must set **Settings → Pages → Source: GitHub Actions** once.

---

## 15. Build plan (milestones, in order)

Commit and update `PROGRESS.md` after each milestone. Build **Teck Lim as the golden district first**: make it excellent, then build every other district by following its patterns and quality bar.

- **M0, Foundations:** repo scaffold, folder structure, CLAUDE.md, licences, CODEOWNERS, PR template, CI, lint rules (including the sim import ban and the `Math.random` ban), zod schemas, `validate` script, i18n, palette, pixel font, texture pipeline, art gallery scene.
- **M1, Simulation core (headless):** clock, calendar, seeded RNG, weather, residents and schedules, MRT routing, hawker centre (queues, seats, chope, trays), chatter triggers, psychology `decide()` placeholder, `sim:headless` script, unit tests. No graphics needed to pass this milestone.
- **M2, Golden district:** Teck Lim map generator, collision, player movement (keyboard + tap-to-walk), camera, rendering residents from sim state, day/night, rain, hawker scene fully alive, 8 Teck Lim cards and their residents' dialogue, dialogue system, Culture Book, HUD.
- **M3, MRT and Airport:** Airport intro scene, MRT map, routing UI, Transit scene, district loading and unloading, commuting residents visible arriving and leaving.
- **M4, The other five districts:** Marina Bay, Chinatown, Little India, Kampong Glam, Orchard, each with map, landmark scenes, residents, dialogue and cards, all at Teck Lim's quality bar.
- **M5, Polish:** title screen, settings, accessibility options, audio, save/continue with migration, tweens and effects, letterbox styling, onboarding hints, debug mode.
- **M6, Quality and shipping:** full test pass, Playwright screenshots, performance check, README, ARCHITECTURE.md, CONTENT_REVIEW.md, PSYCHOLOGY_PLACEHOLDER.md, deploy workflow, final report.

---

## 16. Testing and QA

**Unit tests (Vitest), at minimum:**
- Clock and calendar advance correctly. Schedules resolve the right activity at given times.
- Same seed gives an identical event log for a 1-day headless run (determinism test).
- MRT routing finds correct paths, including transfers at City Hall and Dhoby Ghaut.
- Tile pathfinding finds routes and avoids collision.
- Hawker: choped seats are respected; trays are returned; queues form at mealtimes.
- Rain moves residents to shelter spots.
- `decide()` returns the default behaviour.
- `validate` passes on all content. All 25 cards are reachable through some dialogue path. No resident schema contains ethnicity/race fields.
- Save `migrate()` upgrades an older-version save object.

**E2E (Playwright):** load the production build, start the game, skip the intro, walk a few steps, talk to a resident, open the Culture Book, open the MRT map, travel to Marina Bay. Capture screenshots to `docs/screenshots/` covering: title, Teck Lim by day, hawker centre at lunch, Teck Lim in rain, Marina Bay at night, Chinatown, Little India, Kampong Glam, Orchard, a dialogue, the Culture Book and the MRT map. **Then look at every screenshot yourself and fix obvious visual problems** (overlapping UI, unreadable text, missing tiles, off-palette colours) before finishing.

**Checks:** zero console errors during the e2e run. Measure FPS in debug mode with all residents active and record it in `DECISIONS.md`. Production bundle size recorded too.

---

## 17. Documentation to write
- **README.md:** pitch, screenshots, play link placeholder, how to play, run locally (`npm install`, `npm run dev`), scripts list, deploy steps (including the one-time Pages setting), project structure, how to edit content (districts, residents, dialogue, cards) without coding, the optional AI chat setup, the fictional/stylised disclaimer, licences, and the phase roadmap.
- **docs/ARCHITECTURE.md:** the sim/game split, data flow, determinism, how to add a district, how Phase 2 will plug in psychology and the headless runner.
- **docs/CONTENT_REVIEW.md:** every cultural fact and Singlish line with file references, all `needs Singaporean review`, plus the stylised MRT network and the real places that inspired each landmark.
- **docs/PSYCHOLOGY_PLACEHOLDER.md:** as in §8.
- **docs/DECISIONS.md:** every judgement call.

---

## 18. Definition of done

- [ ] `npm run validate`, `npm run lint`, `npm test`, `npm run build` all pass. CI workflow green.
- [ ] Changi Airport intro plus 6 explorable districts connected by a working MRT with transfers.
- [ ] 30 residents with weekday/weekend schedules; at least 10 commute by MRT; mealtime queues, chope, tray return, rain shelter, ambient chatter.
- [ ] Branching scripted dialogue for every resident; all 25 culture cards unlockable; Culture Book screen.
- [ ] Day/night and afternoon thunderstorm across the city.
- [ ] Optional AI chat interface present, hidden when unconfigured, no keys in code.
- [ ] Psychology is only a documented placeholder routed through `decide()`.
- [ ] `src/sim` has no Phaser/DOM imports and no `Math.random`; `sim:headless` runs and is deterministic.
- [ ] Title, HUD, MRT map, pause/settings, accessibility options, audio, save/continue with versioning, keyboard and touch controls.
- [ ] Screenshots in `docs/screenshots/`, reviewed and visually clean.
- [ ] CLAUDE.md, README, ARCHITECTURE, CONTENT_REVIEW, PSYCHOLOGY_PLACEHOLDER, DECISIONS, PROGRESS complete. Licences, CODEOWNERS, PR template and deploy workflow present.
- [ ] All work committed.

## 19. Final report
Finish by adding a **"Phase 1 summary"** section to `docs/DECISIONS.md`: what was built, what was cut or simplified and why, known issues, measured FPS and bundle size, and the five most valuable next steps.
