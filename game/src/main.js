// Lullock — bootstrap and the frame loop. The canvas fills the window, the
// puzzle owns the rules, the renderer owns the picture, the audio owns the
// quiet. A session is one slow rotating puzzle that dims and quiets as its
// pieces settle, then closes on a short breathing cue.
import { CONFIG } from './config.js';
import { LullockPuzzle } from './puzzle.js';
import { LullockRenderer } from './render.js';
import { LullockInput } from './input.js';
import { LullockAudio } from './audio.js';
import { applyShot, runSelfTest } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);

const puzzle = new LullockPuzzle(Number(params.get('seed') || 7));
const renderer = new LullockRenderer(canvas);
const audio = new LullockAudio();

// Settling a piece chimes softly and lets the hum glide a little quieter.
puzzle.onSettle = () => {
  audio.chime();
  audio.setProgress(puzzle.progress);
  announce(`Dream settled. ${puzzle.settledCount} of ${puzzle.pieces.length} dreams home.`);
};
puzzle.onAllSettled = () => {
  audio.setProgress(1);
  announce('All dreams are home. Breathe in, breathe out.');
};

const input = new LullockInput(canvas, renderer, puzzle, audio, () => {
  // The first gesture is also what wakes the sound; nothing plays unasked.
});

function announce(message) {
  if (status) status.textContent = message;
}

function fit() {
  renderer.resizeToWindow();
}
window.addEventListener('resize', fit);
fit();

// ?shot= stages a fixed scene for a screenshot; ?selftest=1 checks the
// rules and reports in the document title, for a headless run.
applyShot(puzzle, params);
if (params.get('selftest') === '1') {
  const test = runSelfTest();
  document.title = `SELFTEST ${test.passed}/${test.total} ${test.passed === test.total ? 'PASS' : 'FAIL'}`;
  console.log(`SELFTEST ${test.passed}/${test.total}`);
  for (const result of test.results) {
    console.log(`${result.ok ? 'ok  ' : 'FAIL'} ${result.name}`);
  }
}

let lastNow = performance.now();
function frame(now) {
  const dtSec = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  input.update(dtSec);
  puzzle.updateBreathing(dtSec);
  renderer.draw(puzzle, now / 1000);
  requestAnimationFrame(frame);
}
// The frame loop runs for every scene, staged or live, so a screenshot is
// always a live render of the game's own code.
requestAnimationFrame(frame);
