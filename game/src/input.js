// Lullock — keyboard and mouse. Drag a piece around the dial, click one to
// select it and nudge it with the arrow keys. Nothing here is fast: a drag
// eases, a key press nudges, and R starts a fresh session after good night.
import { CONFIG } from './config.js';
import { clampAngleDeg, angleDiffDeg, PHASE } from './puzzle.js';

export class LullockInput {
  constructor(canvas, renderer, puzzle, audio, onFirstGesture) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.puzzle = puzzle;
    this.audio = audio;
    this.onFirstGesture = onFirstGesture;
    this.dragged = null;
    this.keys = new Set();
    this.attach();
  }

  pointerAngle(clientX, clientY) {
    const scene = this.renderer.toScene(clientX, clientY);
    const dx = scene.x - CONFIG.dialCenterX;
    const dy = scene.y - CONFIG.dialCenterY;
    return clampAngleDeg((Math.atan2(dy, dx) * 180) / Math.PI + 90);
  }

  attach() {
    const canvas = this.canvas;

    canvas.addEventListener('pointerdown', (event) => {
      this.onFirstGesture();
      this.audio.ensureStarted();
      if (this.puzzle.phase !== PHASE.PLAYING) return;
      const angle = this.pointerAngle(event.clientX, event.clientY);
      const piece = this.puzzle.pieceAtAngle(angle, 16);
      if (piece) {
        this.dragged = piece;
        this.puzzle.selectPiece(piece);
        canvas.setPointerCapture(event.pointerId);
      } else {
        this.puzzle.selectPiece(null);
      }
    });

    canvas.addEventListener('pointermove', (event) => {
      if (!this.dragged) return;
      this.puzzle.dragPiece(this.dragged, this.pointerAngle(event.clientX, event.clientY));
    });

    const endDrag = () => {
      this.dragged = null;
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    window.addEventListener('keydown', (event) => {
      this.onFirstGesture();
      this.audio.ensureStarted();
      if (event.key === 'm' || event.key === 'M') {
        this.audio.toggleMute();
        return;
      }
      if (event.key === 'r' || event.key === 'R') {
        if (this.puzzle.phase === PHASE.NIGHT) this.puzzle.restart();
        return;
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        this.keys.add(event.key);
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key);
    });
  }

  // Called every frame: held arrow keys nudge the selected piece slowly.
  update(dtSec) {
    if (this.keys.has('ArrowLeft')) this.puzzle.nudgeSelected(-1, dtSec);
    if (this.keys.has('ArrowRight')) this.puzzle.nudgeSelected(1, dtSec);
  }
}
