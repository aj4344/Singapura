# Chope

A cosy pixel-art explorer game set in a stylised miniature Singapore.

**Status: not playable yet.** The city simulation runs headless and is tested. The game itself currently shows only a title screen and a debug art gallery. See [docs/PROGRESS.md](docs/PROGRESS.md).

Teck Lim is fictional. Districts are stylised. Characters are invented and are not claims about real people.

## Run it

Needs Node 22.12 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173. Add `?debug=art` for the art gallery.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Validate content, type-check, build to `dist/` |
| `npm run preview` | Serve the build |
| `npm run validate` | Check every content file and cross-reference |
| `npm run lint` / `npm run format` | ESLint and Prettier |
| `npm test` | Unit tests |
| `npm run e2e -- --trace off` | Browser smoke test (needs a Playwright Chromium: `npx playwright install chromium`) |
| `npm run sim:headless -- --seed 42 --days 2` | Run the city with no graphics, log to `out/`. It has no residents to simulate yet. |
| `npm run maps` | Generate district maps from `tools/maps/`. There are no generators yet. |

## Deploy

Pushes to `main` build and deploy to GitHub Pages. The owner must set **Settings → Pages → Source: GitHub Actions** once, or the deploy job fails. There is no play link yet.

## Layout

| Folder | Contents |
|---|---|
| `src/sim/` | The simulation: plain TypeScript, deterministic |
| `src/game/` | Phaser scenes |
| `src/art/` | Art generated in code |
| `src/shared/` | Schemas, ids and types |
| `content/` | Data only: districts, transit, strings, cards |
| `tools/` | Validator, headless runner, map runner |
| `docs/` | Spec, plan, progress, decisions, [architecture](docs/ARCHITECTURE.md) |

## Editing content

One district is one folder in `content/districts/<id>/` (`district.json`, `spots.json`). The MRT network is `content/transit/mrt.json`, UI text is `content/strings/en.json`. Run `npm run validate` after any change.

## Roadmap

1. **Explore** (in progress): districts, MRT, residents, dialogue, Culture Book
2. **Minds**: psychology model and a headless research mode
3. **Voices**: AI conversations and memory
4. **Life**: economy and story mode
5. **Grow**: more districts and a festival calendar

## Licences

Code: MIT ([LICENSE](LICENSE)). Art, writing and content: CC BY-NC 4.0 ([LICENSE-CONTENT.md](LICENSE-CONTENT.md)).
