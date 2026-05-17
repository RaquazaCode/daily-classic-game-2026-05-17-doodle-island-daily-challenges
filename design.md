# Doodle Island Daily Challenges

## Source + Twist

- Source concept: `Doodle Champion Island Games`
- Selected queue item: `doodle-champion-island-games`
- Twist: `daily challenge modes`

## MVP Shape

- Reframe the source inspiration as a single deterministic festival run instead of a large free-roam island.
- Keep the browser session readable on one canvas with three sequential events and one shared countdown.
- Make the daily challenge cards visible at all times so the twist is part of both the UI and the scoring model.

## Event Breakdown

1. `Sprint Shrine`
   Lane-based sprint with ribbons and hurdles. The player swaps lanes with `Up` and `Down`, then times jumps with `Space`.
2. `Archery Grove`
   Moving lantern targets with a vertical reticle. The player aims with `Up` and `Down` and fires with `Space`.
3. `Swim Rapids`
   Auto-scrolling river gates plus glowing dash rings. The player swaps lanes with `Up` and `Down` and bursts forward with `Space`.

## Determinism

- `createGame()` keeps a fixed-step simulation and exposes stable snapshots through `getState()`.
- `window.advanceTime(ms)` steps the live browser game without relying on real wall-clock timing.
- `window.render_game_to_text()` emits a concise JSON state for the current stage, player, score, timer, and visible actors.
- The Node autopilot route and the browser capture route both run from scripted button payloads instead of manual play.

## Visual Direction

- Warm paper-like page background with teal and amber stage accents.
- One large framed canvas with event-specific palettes so the mode shifts are obvious.
- Rounded translucent HUD cards to echo scoreboards and challenge placards without obscuring the playfield.
