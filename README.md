# Chope

A cosy pixel-art explorer game set in a stylised miniature Singapore. You land at the airport, take the train to your new neighbourhood, get to know the people, and collect 25 culture cards.

Teck Lim is fictional. Districts are stylised. Characters are invented and are not claims about real people.

**Play link:** not published yet (see [Deploy](#deploy)).

| Title | Teck Lim | Hawker lunch | Rain |
|---|---|---|---|
| ![Title screen](docs/screenshots/01-title.png) | ![Teck Lim by day](docs/screenshots/02-teck-lim-day.png) | ![Hawker centre at lunch](docs/screenshots/03-hawker-lunch.png) | ![Teck Lim in the rain](docs/screenshots/04-teck-lim-rain.png) |
| **Marina Bay** | **Chinatown** | **Little India** | **Kampong Glam** |
| ![Marina Bay at night](docs/screenshots/05-marina-bay-night.png) | ![Chinatown](docs/screenshots/06-chinatown.png) | ![Little India](docs/screenshots/07-little-india.png) | ![Kampong Glam](docs/screenshots/08-kampong-glam.png) |
| **Orchard** | **Talking** | **Culture Book** | **MRT map** |
| ![Orchard](docs/screenshots/09-orchard.png) | ![A conversation](docs/screenshots/10-dialogue.png) | ![Culture Book](docs/screenshots/11-culture-book.png) | ![MRT map](docs/screenshots/12-mrt-map.png) |

## What is in it

- An arrival hall and six districts, joined by a stylised MRT with transfers.
- 30 residents with weekday and weekend routines. Many commute.
- A hawker centre with queues, tissue-packet seat reservations and tray return.
- Day and night, and afternoon thunderstorms that send people under cover.
- 25 culture cards, learned by talking to people.
- A small card over anyone with something to teach, the Culture Book says where to find them, and the MRT map counts the cards left at each station.
- Saving, settings (sound, volume, music, large text, less motion) and synthesised sound and music.

## Run it

Needs Node 22.12 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173 in your browser (it does not open by itself).

## How to play

| Action | Keyboard | Touch or mouse |
|---|---|---|
| Walk | Arrows or WASD | Tap the ground |
| Talk | E, Space or Enter near a person | Tap the person |
| Choose a reply | Up and Down, or 1 to 3 | Tap the reply |
| Culture Book | B | Tap the red book |
| MRT map | M (ride from a station) | Tap the map button, or the station |
| Pause and settings | P or Escape | Tap the pause button |
| Walk away from a chat | Escape | |
| Sleep to 6:30 (from 20:00) | Pause, then Sleep | Pause, then Sleep |

The game saves by itself in your browser. A new game replaces the save.

People keep hours: most go home in the evening and are back in the morning, so you can sleep through the night. A game day lasts 16 minutes. On a phone, play with it upright.

Extra address options: `?debug=1` (developer panel), `?debug=art` (art gallery), `?seed=42` (the same city every time).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Validate content, type-check, build to `dist/` |
| `npm run preview` | Serve the build |
| `npm run validate` | Check every content file and cross-reference |
| `npm run lint` / `npm run format` | ESLint and Prettier |
| `npm test` | Unit tests |
| `npm run e2e -- --trace off` | Browser tests (needs a Playwright Chromium: `npx playwright install chromium`) |
| `npm run screenshots` | Retake the pictures in `docs/screenshots/` |
| `npm run sim:headless -- --seed 42 --days 2` | Run the city with no graphics, log to `out/` |
| `npm run sim:research -- --seeds 20 --days 7` | Many headless runs, one CSV row each |
| `npm run maps` | Generate district maps from `tools/maps/` |
| `npm run content:review` | Refresh the lines listed in `docs/CONTENT_REVIEW.md` |

## Deploy

Pushes to `main` build and deploy to GitHub Pages. The owner must first set **Settings → Pages → Source: GitHub Actions** once, or the deploy job fails. Deploying publishes the game to the public web.

## Project layout

| Folder | Contents |
|---|---|
| `src/sim/` | The city simulation: plain TypeScript, deterministic |
| `src/game/` | Phaser scenes, player movement, daylight, settings |
| `src/dialogue/`, `src/ui/` | Dialogue logic, chat providers, on-screen text and panels |
| `src/art/`, `src/audio/` | Art and sound generated in code |
| `src/save/` | The save format and its upgrades |
| `src/shared/` | Schemas, ids and types |
| `content/` | Data only: districts, residents, dialogue, cards, transit, strings |
| `tools/` | Validator, headless runner, map generators |
| `docs/` | Spec, plan, progress, decisions, [architecture](docs/ARCHITECTURE.md), [content review](docs/CONTENT_REVIEW.md) |

## Editing content without coding

Everything you read in the game is in `content/`. Run `npm run validate` after any change; it names the file and the mistake.

| To change | Edit |
|---|---|
| A person's name, role or daily routine | `content/residents/<id>.json` |
| What they say, and which cards they teach | `content/dialogue/<id>.json` |
| A culture card | `content/culture/cards.json` |
| A district's name, stalls or places | `content/districts/<id>/district.json` |
| Where people stand | `content/districts/<id>/spots.json`, then the matching map |
| Menus and messages | `content/strings/en.json` |
| The train network | `content/transit/mrt.json` |

After editing cards or dialogue, run `npm run content:review`.

## Optional AI chat

Off by default: the game is complete with its written dialogue. To let players also type to residents, build with the address of a service you run:

```bash
VITE_CHAT_ENDPOINT=https://your-proxy.example/chat npm run build
```

A "Say" button then appears in conversations (or press T). The game sends `POST` with `{ "resident": { "id", "name", "title", "bio" }, "history": [{ "from", "text" }], "message" }` and expects `{ "reply": "..." }`. If the call fails, the resident answers with a scripted line.

**Never put an API key in the game.** Anything built into it is public. A small proxy of your own should hold the key, add the instructions for the model, limit how often it can be called, and allow your site's origin (CORS). No proxy is included, and this has only been tested against a stand-in, not a real service.

## Roadmap

1. **Explore** (built, awaiting review): districts, MRT, residents, dialogue, Culture Book
2. **Minds**: psychology model and a headless research mode
3. **Voices**: AI conversations and memory
4. **Life**: economy and story mode
5. **Grow**: more districts and a festival calendar

## Licences

Code: MIT ([LICENSE](LICENSE)). Art, writing and content: CC BY-NC 4.0 ([LICENSE-CONTENT.md](LICENSE-CONTENT.md)).
