// Lullock — staged scenes for screenshots, and a small self-test.
// ?shot=start shows the bright opening, ?shot=settling a half-dimmed dial,
// ?shot=dimmed the dial nearly dark with seven dreams home, and
// ?shot=breathing the closing breathing cue. Every staged scene is a real
// render of the game's own code in a fixed state, nothing composited.
// ?selftest=1 runs the logic checks and reports in the document title.
import { CONFIG } from './config.js';
import { PHASE, LullockPuzzle, angleDiffDeg } from './puzzle.js';

export function applyShot(puzzle, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed') || 7);
  puzzle.restart(seed);
  if (shot === 'start') {
    return true;
  }
  if (shot === 'settling') {
    settleFirst(puzzle, 4);
    return true;
  }
  if (shot === 'dimmed') {
    settleFirst(puzzle, 7);
    return true;
  }
  if (shot === 'breathing') {
    settleFirst(puzzle, 8);
    // Stage the cue mid-inhale, so the breathing circle reads at a glance.
    puzzle.breathElapsed = CONFIG.breathInSec / 2;
    return true;
  }
  return false;
}

// Settle the first n pieces by moving each straight onto its home.
function settleFirst(puzzle, count) {
  for (let i = 0; i < count && i < puzzle.pieces.length; i++) {
    const piece = puzzle.pieces[i];
    piece.angleDeg = piece.homeDeg;
    puzzle.maybeSettle(piece);
  }
}

// Logic checks that run without a browser gesture or a sound device.
export function runSelfTest() {
  const results = [];
  const check = (name, ok) => results.push({ name, ok: !!ok });

  const fresh = new LullockPuzzle(7);
  check('eight pieces', fresh.pieces.length === 8);
  check('none settled at start', fresh.settledCount === 0);
  check('no dim at start', fresh.dimAmount === 0);
  check('playing phase at start', fresh.phase === PHASE.PLAYING);

  const piece = fresh.pieces[0];
  piece.angleDeg = piece.homeDeg + 3;
  fresh.maybeSettle(piece);
  check('piece settles near home', piece.settled === true);
  check('progress counts the settled piece', fresh.settledCount === 1);
  check('dim grows with progress', fresh.dimAmount > 0 && fresh.dimAmount < CONFIG.maxDim);

  const far = fresh.pieces[1];
  far.angleDeg = far.homeDeg + 60;
  fresh.maybeSettle(far);
  check('piece far from home does not settle', far.settled === false);
  check('angle wrap is shortest', angleDiffDeg(350, 10) === -20 && angleDiffDeg(10, 350) === 20);

  const full = new LullockPuzzle(7);
  for (const p of full.pieces) {
    p.angleDeg = p.homeDeg;
    full.maybeSettle(p);
  }
  check('all settled opens breathing', full.phase === PHASE.BREATHING);
  check('fully dimmed at the end', Math.abs(full.dimAmount - CONFIG.maxDim) < 0.001);
  full.updateBreathing(CONFIG.breathInSec + CONFIG.breathOutSec);
  check('one breath completes', full.breathIndex === 1 && full.breathPhase === 'in');
  for (let i = 0; i < CONFIG.breathCount - 1; i++) {
    full.updateBreathing(CONFIG.breathInSec + CONFIG.breathOutSec);
  }
  check('three breaths close on good night', full.phase === PHASE.NIGHT);
  full.restart(11);
  check('restart opens a fresh session', full.phase === PHASE.PLAYING && full.settledCount === 0);

  const passed = results.filter((r) => r.ok).length;
  return { passed, total: results.length, results };
}
