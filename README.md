# Lullock — a bedtime puzzle that dims you to sleep

[![make.fun](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/Kopler12/kopler-lullock-bedtime-puzzle/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/Kopler12/kopler-lullock-bedtime-puzzle/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

A complete, original bedtime puzzle game for the [Lullock bounty](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) on make.fun. It runs in a desktop browser from static files, with no network request — open `game/index.html` and play.

## The game

One session is one slow rotating puzzle. Eight dream pieces — a crescent moon, a star, a cloud, a comet, a feather, a lantern, a wave, a leaf — rest scattered around a moon dial. Drag each piece around the dial to its glowing home. When a piece rests there it settles with a soft chime, the scene dims a little, and the low hum quiets a little. When all eight dreams are home, the dial fades and a slow breathing circle takes over: breathe in for four seconds, breathe out for six, three breaths, then good night.

- **No score, no timer, no fail state, no fast action** — the whole point is a calm wind-down for an adult who plays to switch off.
- **Gentle pace** — dragged pieces ease after the pointer, arrow keys nudge the selected piece slowly, nothing rushes, flashes, or startles.
- **Smooth dimming and quieting** — one dark veil deepens with progress and the synthesized hum glides down with it, never in a jump.
- **Keyboard + mouse** — drag pieces with the mouse, click one to select it, ← → to nudge it, M to mute, R to begin another quiet session after good night.

## Play it

Serve the game folder with any static server and open it in desktop Chrome, for example:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

Screenshots are staged with `?shot=start|settling|dimmed|breathing` — real renders of the game's own code in a fixed scene. `?selftest=1` runs the logic checks and reports in the document title.

## Layout

- `game/index.html` — the page shell
- `game/src/main.js` — bootstrap and the frame loop
- `game/src/puzzle.js` — the rules: pieces, settling, dimming, the breathing cue
- `game/src/render.js` — all canvas drawing: dusk sky, moon dial, dream glyphs
- `game/src/config.js` — tuning and the dusk palette
- `game/src/audio.js` — synthesized WebAudio hum and chime, no audio files
- `game/src/input.js` — mouse drag and keyboard
- `game/src/shots.js` — staged screenshot scenes and the self-test
- `main.ts` — the make.fun entrypoint: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — 4 real renders of the game

Everything is original: the idea, the art, the sounds, and the names. No libraries, no network, no copied assets.
