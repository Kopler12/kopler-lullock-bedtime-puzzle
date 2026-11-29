// Lullock — the puzzle itself: one slow rotating dial, eight dream pieces,
// no score, no timer, no fail state. A piece is dragged around the dial to
// its glowing home; when it rests there it settles, the scene dims a little
// and the hum quiets a little. When all eight have settled, the session
// closes on a short breathing cue.
import { CONFIG, PIECES } from './config.js';

export const PHASE = {
  PLAYING: 'playing',
  BREATHING: 'breathing',
  NIGHT: 'night',
};

// Small deterministic shuffle so a staged screenshot always shows the same
// starting scatter, and every fresh session feels new.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function angleDiffDeg(a, b) {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

export function clampAngleDeg(a) {
  let v = a % 360;
  if (v < 0) v += 360;
  return v;
}

export class LullockPuzzle {
  constructor(seed = 7) {
    this.seed = seed;
    this.phase = PHASE.PLAYING;
    this.pieces = PIECES.map((def) => ({ ...def, angleDeg: def.homeDeg, settled: false }));
    this.scatter(seed);
    this.selectedId = null;
    // Breathing cue bookkeeping.
    this.breathIndex = 0;
    this.breathPhase = 'in';
    this.breathElapsed = 0;
    this.onSettle = null;
    this.onAllSettled = null;
  }

  // Scatter every piece away from its home by a whole number of 15-degree
  // steps, never closer than 30 degrees, so the opening is a real puzzle
  // but no piece starts already home.
  scatter(seed) {
    const rand = mulberry32(seed);
    for (const piece of this.pieces) {
      let offset = 0;
      while (Math.abs(offset) < 30) offset = Math.floor(rand() * 24) * 15 - 180;
      piece.angleDeg = clampAngleDeg(piece.homeDeg + offset);
      piece.settled = false;
    }
  }

  get settledCount() {
    return this.pieces.filter((p) => p.settled).length;
  }

  get progress() {
    return this.settledCount / this.pieces.length;
  }

  // How dark the scene is right now: 0 at the first turn, CONFIG.maxDim
  // when the last piece settles. It only ever moves smoothly, with progress.
  get dimAmount() {
    return CONFIG.maxDim * this.progress;
  }

  pieceAtAngle(pointerAngleDeg, toleranceDeg = 14) {
    let best = null;
    let bestDiff = toleranceDeg;
    for (const piece of this.pieces) {
      if (piece.settled) continue;
      const d = Math.abs(angleDiffDeg(pointerAngleDeg, piece.angleDeg));
      if (d < bestDiff) {
        best = piece;
        bestDiff = d;
      }
    }
    return best;
  }

  selectPiece(piece) {
    this.selectedId = piece ? piece.id : null;
  }

  // Ease a dragged piece toward the pointer's angle around the dial.
  dragPiece(piece, pointerAngleDeg) {
    if (!piece || piece.settled || this.phase !== PHASE.PLAYING) return;
    const diff = angleDiffDeg(pointerAngleDeg, piece.angleDeg);
    piece.angleDeg = clampAngleDeg(piece.angleDeg + diff * CONFIG.dragEase);
    this.maybeSettle(piece);
  }

  // Arrow keys nudge the selected piece slowly, never in a jump.
  nudgeSelected(direction, dtSec) {
    if (this.phase !== PHASE.PLAYING) return;
    const piece = this.pieces.find((p) => p.id === this.selectedId && !p.settled);
    if (!piece) return;
    piece.angleDeg = clampAngleDeg(piece.angleDeg + direction * CONFIG.nudgeDegPerSec * dtSec);
    this.maybeSettle(piece);
  }

  maybeSettle(piece) {
    if (piece.settled) return;
    if (Math.abs(angleDiffDeg(piece.angleDeg, piece.homeDeg)) <= CONFIG.settleWindowDeg) {
      piece.angleDeg = piece.homeDeg;
      piece.settled = true;
      if (this.selectedId === piece.id) this.selectedId = null;
      if (this.onSettle) this.onSettle(piece);
      if (this.settledCount === this.pieces.length) this.beginBreathing();
    }
  }

  beginBreathing() {
    this.phase = PHASE.BREATHING;
    this.breathIndex = 0;
    this.breathPhase = 'in';
    this.breathElapsed = 0;
    if (this.onAllSettled) this.onAllSettled();
  }

  // Advance the breathing cue, consuming the whole time step even when it
  // spans a phase boundary, so a long frame never eats part of a breath.
  updateBreathing(dtSec) {
    if (this.phase !== PHASE.BREATHING) return;
    let remaining = dtSec;
    while (remaining > 0 && this.phase === PHASE.BREATHING) {
      const phaseLength = this.breathPhase === 'in' ? CONFIG.breathInSec : CONFIG.breathOutSec;
      const leftInPhase = phaseLength - this.breathElapsed;
      if (remaining < leftInPhase) {
        this.breathElapsed += remaining;
        remaining = 0;
      } else {
        remaining -= leftInPhase;
        this.breathElapsed = 0;
        if (this.breathPhase === 'in') {
          this.breathPhase = 'out';
        } else {
          this.breathPhase = 'in';
          this.breathIndex += 1;
          if (this.breathIndex >= CONFIG.breathCount) this.phase = PHASE.NIGHT;
        }
      }
    }
  }

  // 0..1 through the current inhale or exhale, for the breathing circle.
  get breathT() {
    const phaseLength = this.breathPhase === 'in' ? CONFIG.breathInSec : CONFIG.breathOutSec;
    return Math.min(1, this.breathElapsed / phaseLength);
  }

  restart(seed = Date.now() % 100000) {
    this.phase = PHASE.PLAYING;
    this.breathIndex = 0;
    this.breathPhase = 'in';
    this.breathElapsed = 0;
    this.selectedId = null;
    this.scatter(seed);
  }
}
