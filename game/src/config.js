// Lullock — tuning and palette. One quiet place for every number the game
// leans on, so the feel can be retuned without touching the rules.
export const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 800,
  // The dial the dream pieces travel on.
  dialRadius: 250,
  dialCenterX: 640,
  dialCenterY: 430,
  pieceRadius: 46,
  // A piece settles when it rests this close to its glowing home.
  settleWindowDeg: 7,
  // How fast a dragged piece follows the pointer (0..1, lower is dreamier).
  dragEase: 0.16,
  // Arrow keys nudge the selected piece this many degrees per second.
  nudgeDegPerSec: 26,
  // The scene darkens this much when every piece has settled.
  maxDim: 0.58,
  // Ambient hum volume at the start and at the end of a session.
  humStartGain: 0.16,
  humEndGain: 0.03,
  // Breathing cue: seconds to breathe in, seconds to breathe out, breaths.
  breathInSec: 4,
  breathOutSec: 6,
  breathCount: 3,
};

// A low-contrast dusk palette that stays readable as the scene dims.
export const PALETTE = {
  skyTop: '#232743',
  skyBottom: '#14162a',
  dialRing: '#3a3f63',
  dialTrack: '#2c3050',
  homeGlow: '#e8d5a2',
  textSoft: '#c9c4e2',
  textDim: '#8f8bb0',
  hint: '#7d79a3',
  breathRing: '#b8b3d9',
  goodNight: '#e8d5a2',
  // One soft colour per dream piece, all muted, none shouting.
  pieces: ['#e8d5a2', '#b3c6e8', '#d9a7a0', '#a8c3a0', '#c9a8d9', '#e8b3a0', '#a0c9c3', '#d9c9a8'],
};

// The eight dream pieces. Each is drawn by render.js from its shape name;
// each has a home angle on the dial, spaced evenly around the circle.
export const PIECES = [
  { id: 'moon', label: 'Moon', shape: 'crescent', homeDeg: 0 },
  { id: 'star', label: 'Star', shape: 'star', homeDeg: 45 },
  { id: 'cloud', label: 'Cloud', shape: 'cloud', homeDeg: 90 },
  { id: 'comet', label: 'Comet', shape: 'comet', homeDeg: 135 },
  { id: 'feather', label: 'Feather', shape: 'feather', homeDeg: 180 },
  { id: 'lantern', label: 'Lantern', shape: 'lantern', homeDeg: 225 },
  { id: 'wave', label: 'Wave', shape: 'wave', homeDeg: 270 },
  { id: 'leaf', label: 'Leaf', shape: 'leaf', homeDeg: 315 },
];
