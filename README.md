# daily-classic-game-2026-05-17-doodle-island-daily-challenges

<p align="center"><strong>A deterministic island sports festival inspired by Doodle Champion Island Games, rebuilt as three daily challenge trials under one shared countdown.</strong></p>

<p align="center">
  <img src="artifacts/playwright/shot-1-sprint-shrine.png" width="48%" alt="Sprint Shrine lane run with ribbons and hurdles in view" />
  <img src="artifacts/playwright/shot-5-festival-finish.png" width="48%" alt="Festival finish screen with the final score breakdown" />
</p>

## Quick Start

```bash
pnpm install
pnpm test
pnpm build
pnpm capture
pnpm dev
```

## How To Play

- Press `Enter` or click `Start Festival` to begin the island run.
- Use `Up` and `Down` to line up with sprint lanes, archery aim, and rapids gates.
- Tap `Space` to jump hurdles, fire arrows, or trigger a river dash.
- Press `P` to pause, `R` to reset, and `F` to toggle fullscreen.

## Rules

- The run moves through three events in order: `Sprint Shrine`, `Archery Grove`, and `Swim Rapids`.
- All three events share a single festival clock, so early mistakes reduce the margin for later stages.
- `Sprint Shrine` rewards clean lane swaps, ribbon pickups, and well-timed hurdle jumps.
- `Archery Grove` advances only when every lantern target is hit.
- `Swim Rapids` ends when the final gate is cleared; glowing rings reward dashing through the center line.

## Scoring

- Successful actions add combo-scaled points, so clean streaks matter more than raw completion.
- Stage finish bonuses stack on top of per-action scoring for ribbons, hurdles, lantern hits, gates, and rapids dashes.
- The final bonus combines remaining time, best combo, and completed daily challenge cards.
- Browser capture proof finished at `7156` points with `46.24s` left and a best combo of `12`.

## Twist

`daily challenge modes`

The run is framed as a rotating island challenge board instead of a free-play arcade loop. Today’s cards are:

- `Clean Jump Card`: perfect-jump 3 hurdles in Sprint Shrine.
- `Lantern Bullseye Card`: land a bullseye in Archery Grove.
- `Rapids Trim Card`: boost through 3 glowing river gates in Swim Rapids.

## Verification

- `pnpm test`
- `pnpm build`
- `pnpm capture`
- Browser hooks:
  `window.advanceTime(ms)` and `window.render_game_to_text()`
- Node self-check proof:
  final score `6822`, time left `30.28s`, best combo `12`, all `3/3` daily cards complete.
- Browser capture proof:
  final score `7156`, time left `46.24s`, best combo `12`, all `3/3` daily cards complete.
- Stage split:
  `Sprint Shrine`: `6 ribbons`, `3 perfect jumps`, `0 hits`
  `Archery Grove`: `6/6 hits`, `1 bullseye`, `16 shots`
  `Swim Rapids`: `8 gates`, `3 glowing dashes`, `0 misses`
- Pause proof:
  `artifacts/playwright/state-3-paused.json` shows elapsed time fixed at `14525ms` and score fixed at `2644` across the pause window.
- Action payload:
  `artifacts/playwright/action_payload.json` records `327` deterministic steps using the required `buttons`, `mouse_x`, `mouse_y`, and `frames` schema.
- Screenshots:
  `artifacts/playwright/shot-0-title-start.png`
  `artifacts/playwright/shot-1-sprint-shrine.png`
  `artifacts/playwright/shot-2-archery-grove.png`
  `artifacts/playwright/shot-3-paused.png`
  `artifacts/playwright/shot-4-swim-rapids.png`
  `artifacts/playwright/shot-5-festival-finish.png`
  `artifacts/playwright/shot-6-reset-title.png`

### GIF Captures

- `Sprint Shrine flow`: `assets/gifs/clip-01-sprint-shrine.gif`
- `Archery Grove volley`: `assets/gifs/clip-02-archery-grove.gif`
- `Swim Rapids dash`: `assets/gifs/clip-03-swim-rapids.gif`

## Project Layout

```text
src/                 deterministic stage logic, renderer, and automation hooks
scripts/             static dev/build helpers, self-check, and Playwright capture
tests/               deterministic festival simulation tests
artifacts/playwright/ screenshots, state dumps, action payload, and logs
assets/gifs/         exported GIF clips for the README
docs/plans/          per-run implementation plan
```
