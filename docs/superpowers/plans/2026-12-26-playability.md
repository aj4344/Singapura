# Playability and Phase 2 groundwork Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the gaps a player would hit in the built game, and give the psychology team a way to measure the city, without inventing any model or new cultural content.

**Architecture:** New game rules are small pure functions (`src/game/guide.ts`, `src/audio/music.ts`, `tools/lib/research.ts`) with unit tests; scenes only draw them. `src/sim` behaviour does not change.

**Tech Stack:** TypeScript strict, Phaser 4, zod, Vitest, Playwright.

**Spec:** `docs/PHASE1_PRD.md`, and "Phase 1 summary" in `docs/DECISIONS.md` (known issues).

## Global Constraints

- `src/sim/` never imports Phaser or touches the DOM; no `Math.random` there.
- `content/` is data only; every UI string goes through `t(key)` in `content/strings/en.json`.
- All art and audio are generated in code.
- `content/psychology/` and `src/sim/psychology.ts` are not touched.
- Text is never below 2× the pixel font; nothing is signalled by colour or sound alone.
- Before each commit: `npm run validate && npm run lint && npm test && npm run build`, plus the browser tests the task names.
- Work stays on `aj4344-claude/keen-ritchie-o8s2f9`; no pull request unless asked.

## Review Focus

1. A card's teacher is at home or on the train: the Culture Book says so instead of naming a wrong place (Task 3).
2. Night during the arrival intro: no sleep option that would skip the introduction (Task 4).
3. Text size changed while a hint or banner is showing: the top bar is rebuilt once, nothing doubles or crashes (Task 5).
4. A save made before music existed: loads with cards intact (Task 6).
5. A phone turned sideways and back: the hint appears and goes away (Task 7).

---

### Task 1: Fast double press on Go (done, commit 01aefb8)

### Task 2: Browser tests in CI

**Files:** Modify `.github/workflows/ci.yml`, `playwright.config.ts`.

- [ ] Add job `e2e`: checkout, Node 22, `npm ci`, `npx playwright install --with-deps chromium`, `npm run e2e -- --trace off`.
- [ ] In CI only: `workers: 1`, `retries: 1`.
- [ ] Verify: `CI=true npm run e2e -- --trace off` passes locally. The workflow itself only runs on a pull request or `main`, so record it as not yet run.

### Task 3: Find the people with cards

**Files:** Modify `src/dialogue/runner.ts`, `src/game/scenes/CultureBookScene.ts`, `src/game/scenes/DistrictScene.ts`, `content/strings/en.json`; create `src/game/guide.ts`; test `tests/unit/game/guide.test.ts`, `tests/e2e/guide.spec.ts`.

**Interfaces:**
- `teachable(dialogue: Dialogue, ctx: TalkContext): string[]`: cards not yet held that this conversation can still unlock now.
- `findLead(card: Card, opts: LeadOptions): Lead`, where `Lead = { resident: string; district: string | null; state: 'here' | 'elsewhere' | 'away' | 'later' }` and `LeadOptions = { content: ContentBundle; cards: ReadonlySet<string>; met: ReadonlySet<string>; playerDistrict: string; now: { time: TimeOfDay; weather: WeatherKind; weekend: boolean }; where: (id: string) => { district: string | null; hidden: boolean } }`.

- [ ] Failing tests: `teachable` lists a card behind a choice and drops it once held; respects a `time` condition on the start node; `findLead` prefers a teacher in the player's district, then another district, then `away`; returns `later` with `taughtBy` when no conversation can unlock it now; every card has a lead at some time of day on a fresh game.
- [ ] Implement; verify unit tests.
- [ ] Failing browser test: opening a locked card shows the teacher's name; a marker is drawn over a resident with a new card and not over one without.
- [ ] Locked card view adds "Ask {name}, {title}." and one line for the state. `icon/ui_card` floats over visible residents with something new, hidden while their talk prompt or speech bubble shows.
- [ ] Verify, look at a screenshot of both, commit.

### Task 4: Sleep until morning

**Files:** Modify `src/game/session.ts`, `src/game/scenes/PauseScene.ts`, `src/game/scenes/UIScene.ts`, strings; test `tests/unit/game/sleep.test.ts`, `tests/e2e/night.spec.ts`.

**Interfaces:** `canSleep(minute: number): boolean` (true from 20:00 to before 06:30) and `minutesUntilMorning(minute: number): number` in `src/game/night.ts`; `Session.sleep(): void`.

- [ ] Failing tests: `canSleep` false at 19:59 and 06:30, true at 20:00, 00:00, 06:29; `minutesUntilMorning(1320) === 510`, `(360) === 30`. Browser: at 22:00 the pause menu offers it, choosing it gives 06:30 the next day in the same district with cards kept; at noon and during the intro it is not offered.
- [ ] Implement; a one-off tip at night points at the pause menu.
- [ ] Verify, commit.

### Task 5: Large text everywhere it fits

**Files:** Modify `src/game/scenes/UIScene.ts`, `PauseScene.ts`, `DistrictScene.ts`, `DebugScene.ts`, strings; test `tests/unit/game/large-text.test.ts`, `tests/e2e/large-text.spec.ts`.

- [ ] Failing test: every pause-menu label, with its longest value, measures at most `GAME_W - 36` at scale 3.
- [ ] Failing browser test: after choosing Large, the clock and district name use the 3× font, the pause rows too, and there is exactly one top bar.
- [ ] Two-row top bar in Large; shorten labels that do not fit; bubbles follow the setting; closing the pause menu rebuilds the HUD only if the size changed. Culture Book grid and MRT station names stay 2× (fixed layouts).
- [ ] Verify, look at a Large screenshot, commit.

### Task 6: Background music

**Files:** Create `src/audio/music.ts`; modify `src/audio/sfx.ts`, `src/game/settings.ts`, `src/save/save.ts`, `PauseScene.ts`, `DistrictScene.ts`, strings; test `tests/unit/game/music.test.ts`, `tests/unit/save.test.ts`.

**Interfaces:** `phrase(bar: number, time: TimeOfDay): Note[]`, `Note = { freq: number; at: number; length: number }`, `BAR_SECONDS`; `Sound.music(time: TimeOfDay): void`; `Settings.music: boolean`.

- [ ] Failing tests: the same bar and time give the same notes; all notes sit inside one bar and between 110 and 1000 Hz; night has fewer notes than day; a save without `music` migrates to `true` and keeps its cards.
- [ ] Quiet pentatonic loop, scheduled a bar ahead; "Music: On/Off" in the pause menu.
- [ ] Verify (the browser test sees `music` requested; nobody can listen here), commit.

### Task 7: Turn-your-phone hint

**Files:** Create `src/game/rotate-hint.ts`; modify `src/game/scenes/BootScene.ts`, strings; test `tests/e2e/landscape.spec.ts`.

- [ ] Failing browser test: touch at 844×390 shows the hint beside the canvas; at 390×844 it is hidden; a desktop at 1280×720 never shows it.
- [ ] A small DOM note in the side margin, `pointer-events: none`, shown when touch, wider than tall and under 560 px high.
- [ ] Verify, look at a screenshot, commit.

### Task 8: Headless research runs

**Files:** Create `tools/lib/research.ts`, `tools/sim-research.ts`; modify `package.json`, `docs/PSYCHOLOGY_PLACEHOLDER.md`, `README.md`; test `tests/unit/research.test.ts`.

**Interfaces:** `runBatch(content: ContentBundle, seeds: string[], days: number): Row[]`; `toCsv(rows: Row[]): string`; `Row = Record<string, string | number>`.

- [ ] Failing tests: one row per seed; the same seed twice gives equal rows; CSV has a header and escapes nothing it does not need to; decision counts are present and above zero.
- [ ] `npm run sim:research -- --seeds 20 --days 3` writes `out/research.csv`.
- [ ] Verify by running it, commit.

### Task 9: Final pass

- [ ] All four checks, all browser tests, `npm run screenshots`, and the random-play stress run with no page errors.
- [ ] Look at every screenshot; self-review the whole diff (no reviewer agent was asked for).
- [ ] Update `docs/PROGRESS.md`, `docs/DECISIONS.md`, `docs/ARCHITECTURE.md`; push.
