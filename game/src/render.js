// Lullock — all canvas drawing. One soft dusk scene: a star field, a moon
// dial with eight dream pieces, and, at the end, a breathing circle. The
// palette is low-contrast on purpose, and the dimming is one dark veil whose
// opacity follows progress, so nothing ever jumps darker in a single frame.
import { CONFIG, PALETTE, PIECES } from './config.js';
import { PHASE, clampAngleDeg } from './puzzle.js';

function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class LullockRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = [];
    for (let i = 0; i < 90; i++) {
      // Fixed scatter: the same sky every session, no flicker between loads.
      const x = (i * 137.5 + 53) % CONFIG.canvasWidth;
      const y = (i * 89.3 + 31) % 620;
      this.stars.push({ x, y, r: 0.6 + ((i * 7) % 10) / 9, tw: (i % 5) * 0.7 });
    }
  }

  resizeToWindow() {
    const scale = Math.min(window.innerWidth / CONFIG.canvasWidth, window.innerHeight / CONFIG.canvasHeight);
    this.canvas.width = Math.round(CONFIG.canvasWidth * scale);
    this.canvas.height = Math.round(CONFIG.canvasHeight * scale);
    this.canvas.style.width = `${this.canvas.width}px`;
    this.canvas.style.height = `${this.canvas.height}px`;
  }

  // Convert a client (mouse) position into the 1280x800 scene's coordinates.
  toScene(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CONFIG.canvasWidth,
      y: ((clientY - rect.top) / rect.height) * CONFIG.canvasHeight,
    };
  }

  draw(puzzle, nowSec) {
    const ctx = this.ctx;
    const { canvasWidth: W, canvasHeight: H } = CONFIG;
    ctx.setTransform(this.canvas.width / W, 0, 0, this.canvas.height / H, 0, 0);

    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    this.drawStars(nowSec, puzzle.dimAmount);
    // Once the last piece settles, the dial has done its job: it steps
    // aside so the breathing cue owns the screen, uncluttered.
    if (puzzle.phase === PHASE.BREATHING) this.drawBreathing(puzzle);
    else if (puzzle.phase !== PHASE.NIGHT) this.drawDial(puzzle, nowSec);
    if (puzzle.phase === PHASE.NIGHT) this.drawGoodNight(puzzle);
    this.drawChrome(puzzle);

    // The dimming veil: one translucent layer over the whole scene, its
    // opacity set only by progress, so the darkening is always gradual.
    if (puzzle.dimAmount > 0.001) {
      ctx.fillStyle = `rgba(8, 9, 22, ${puzzle.dimAmount.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  drawStars(nowSec, dim) {
    const ctx = this.ctx;
    for (const star of this.stars) {
      // A slow twinkle, softened as the scene dims — never a blink.
      const twinkle = 0.55 + 0.45 * Math.sin(nowSec * 0.5 + star.tw);
      const alpha = Math.max(0.12, (0.75 * twinkle) * (1 - dim * 0.7));
      ctx.fillStyle = `rgba(216, 214, 240, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // One sleepy moon, high and small, watching the dial.
    ctx.fillStyle = 'rgba(232, 213, 162, 0.9)';
    ctx.beginPath();
    ctx.arc(1080, 110, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(20, 22, 42, 0.55)';
    ctx.beginPath();
    ctx.arc(1068, 102, 30, 0, Math.PI * 2);
    ctx.fill();
  }

  drawDial(puzzle, nowSec) {
    const ctx = this.ctx;
    const { dialCenterX: cx, dialCenterY: cy, dialRadius: R } = CONFIG;

    // The track the pieces travel on, and the faint ring behind it.
    ctx.strokeStyle = PALETTE.dialTrack;
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.dialRing;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, R + 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 18, 0, Math.PI * 2);
    ctx.stroke();

    // Each home glows softly, brighter when its piece is near.
    for (const piece of puzzle.pieces) {
      const hx = cx + R * Math.cos(degToRad(piece.homeDeg - 90));
      const hy = cy + R * Math.sin(degToRad(piece.homeDeg - 90));
      const near = piece.settled ? 1 : Math.max(0, 1 - Math.abs(this.angleDiff(piece)) / 40);
      const glow = 0.18 + 0.55 * near;
      ctx.fillStyle = `rgba(232, 213, 162, ${glow.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(hx, hy, piece.settled ? 12 : 8, 0, Math.PI * 2);
      ctx.fill();
      if (!piece.settled) {
        ctx.strokeStyle = `rgba(232, 213, 162, ${0.35 + 0.3 * near})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.arc(hx, hy, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // The pieces themselves, riding the track.
    for (const piece of puzzle.pieces) this.drawPiece(puzzle, piece, nowSec);

    // The still centre: a small moon that never moves, for the eye to rest on.
    ctx.fillStyle = 'rgba(201, 196, 226, 0.16)';
    ctx.beginPath();
    ctx.arc(cx, cy, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(232, 213, 162, 0.85)';
    ctx.beginPath();
    ctx.arc(cx, cy, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(35, 39, 67, 0.6)';
    ctx.beginPath();
    ctx.arc(cx - 12, cy - 8, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  angleDiff(piece) {
    let d = (piece.angleDeg - piece.homeDeg) % 360;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    return d;
  }

  drawPiece(puzzle, piece, nowSec) {
    const ctx = this.ctx;
    const { dialCenterX: cx, dialCenterY: cy, dialRadius: R, pieceRadius: pr } = CONFIG;
    const x = cx + R * Math.cos(degToRad(piece.angleDeg - 90));
    const y = cy + R * Math.sin(degToRad(piece.angleDeg - 90));
    const color = PALETTE.pieces[PIECES.findIndex((p) => p.id === piece.id) % PALETTE.pieces.length];

    // A soft disc under the glyph; settled pieces rest a little brighter.
    const isSelected = puzzle.selectedId === piece.id;
    ctx.fillStyle = piece.settled ? 'rgba(232, 213, 162, 0.28)' : 'rgba(58, 63, 99, 0.55)';
    ctx.beginPath();
    ctx.arc(x, y, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isSelected ? 'rgba(232, 213, 162, 0.9)' : 'rgba(201, 196, 226, 0.35)';
    ctx.lineWidth = isSelected ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(x, y, pr, 0, Math.PI * 2);
    ctx.stroke();

    // The glyph itself, drawn in the piece's own soft colour.
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    this.drawGlyph(piece.shape, pr * 0.52, nowSec);
    ctx.restore();

    if (piece.settled) {
      // The label sits on the piece's open side: above it when the piece
      // hangs low on the dial, so it never crowds the progress dots below.
      const labelY = y > CONFIG.dialCenterY ? y - pr - 14 : y + pr + 22;
      ctx.fillStyle = 'rgba(232, 213, 162, 0.9)';
      ctx.font = '20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('· settled ·', x, labelY);
    }
  }

  // Eight small original glyphs, each drawn from canvas paths alone.
  drawGlyph(shape, s, nowSec) {
    const ctx = this.ctx;
    switch (shape) {
      case 'crescent':
        ctx.beginPath();
        ctx.arc(0, 0, s, 0.6, Math.PI * 2 - 0.6);
        ctx.arc(s * 0.45, -s * 0.25, s * 0.85, Math.PI * 0.5, Math.PI * 1.6, true);
        ctx.closePath();
        ctx.fill();
        break;
      case 'star': {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? s : s * 0.45;
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'cloud':
        ctx.beginPath();
        ctx.arc(-s * 0.45, s * 0.15, s * 0.42, 0, Math.PI * 2);
        ctx.arc(0, -s * 0.2, s * 0.55, 0, Math.PI * 2);
        ctx.arc(s * 0.5, s * 0.15, s * 0.42, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'comet':
        ctx.beginPath();
        ctx.moveTo(-s, s * 0.5);
        ctx.lineTo(s * 0.4, -s * 0.1);
        ctx.lineTo(s, -s * 0.5);
        ctx.lineTo(s * 0.5, s * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.arc(s * 0.55, -s * 0.55, s * 0.28, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'feather':
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 0.35, s * 0.95, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(0, s);
        ctx.stroke();
        break;
      case 'lantern':
        roundRect(ctx, -s * 0.55, -s * 0.7, s * 1.1, s * 1.4, s * 0.25);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.7);
        ctx.lineTo(0, -s * 1.05);
        ctx.stroke();
        break;
      case 'wave':
        ctx.beginPath();
        for (let i = 0; i <= 24; i++) {
          const x = -s + (i / 24) * 2 * s;
          const y = Math.sin((i / 24) * Math.PI * 2) * s * 0.35;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.lineTo(s, s * 0.5);
        ctx.lineTo(-s, s * 0.5);
        ctx.closePath();
        ctx.fill();
        break;
      case 'leaf':
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(s * 0.9, 0, 0, s);
        ctx.quadraticCurveTo(-s * 0.9, 0, 0, -s);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.8);
        ctx.lineTo(0, s * 0.8);
        ctx.stroke();
        break;
      default:
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2);
        ctx.fill();
    }
  }

  drawBreathing(puzzle) {
    const ctx = this.ctx;
    const { canvasWidth: W, canvasHeight: H } = CONFIG;
    // The breathing circle grows on the inhale and shrinks on the exhale,
    // paced to slow breaths — never a flash, never a jump.
    const t = puzzle.breathT;
    const radius = puzzle.breathPhase === 'in' ? 70 + 90 * t : 160 - 90 * t;
    ctx.strokeStyle = PALETTE.breathRing;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(W / 2, H / 2 - 20, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(184, 179, 217, 0.12)';
    ctx.beginPath();
    ctx.arc(W / 2, H / 2 - 20, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.textSoft;
    ctx.textAlign = 'center';
    ctx.font = '34px Georgia, serif';
    ctx.fillText(puzzle.breathPhase === 'in' ? 'Breathe in…' : 'Breathe out…', W / 2, H / 2 - 20);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '17px Georgia, serif';
    ctx.fillText(`Breath ${Math.min(puzzle.breathIndex + 1, CONFIG.breathCount)} of ${CONFIG.breathCount} — slow, no rush`, W / 2, H / 2 + 190);
  }

  drawGoodNight() {
    const ctx = this.ctx;
    const { canvasWidth: W, canvasHeight: H } = CONFIG;
    ctx.fillStyle = PALETTE.goodNight;
    ctx.textAlign = 'center';
    ctx.font = '52px Georgia, serif';
    ctx.fillText('Good night.', W / 2, H / 2 - 10);
    ctx.fillStyle = PALETTE.textSoft;
    ctx.font = '20px Georgia, serif';
    ctx.fillText('The dial is quiet. Sleep well.', W / 2, H / 2 + 40);
    ctx.fillStyle = PALETTE.hint;
    ctx.font = '16px Georgia, serif';
    ctx.fillText('Press R to begin another quiet session', W / 2, H / 2 + 90);
  }

  drawChrome(puzzle) {
    const ctx = this.ctx;
    const { canvasWidth: W } = CONFIG;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.textSoft;
    ctx.font = '44px Georgia, serif';
    ctx.fillText('Lullock', W / 2, 62);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '17px Georgia, serif';
    ctx.fillText('a bedtime puzzle that dims you to sleep', W / 2, 92);

    if (puzzle.phase === PHASE.PLAYING) {
      ctx.fillStyle = PALETTE.hint;
      ctx.font = '16px Georgia, serif';
      ctx.fillText('Drag each dream piece to its glowing home · ← → nudge the selected piece · no rush', W / 2, 758);
      // Eight small dots: quiet progress, not a score.
      for (let i = 0; i < puzzle.pieces.length; i++) {
        const x = W / 2 - 84 + i * 24;
        ctx.fillStyle = i < puzzle.settledCount ? 'rgba(232, 213, 162, 0.95)' : 'rgba(143, 139, 176, 0.45)';
        ctx.beginPath();
        ctx.arc(x, 722, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (puzzle.phase === PHASE.BREATHING) {
      ctx.fillStyle = PALETTE.hint;
      ctx.font = '16px Georgia, serif';
      ctx.fillText('All eight dreams are home. Now just breathe.', W / 2, 758);
    }
  }
}
