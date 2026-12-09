/**
 * The pure model of a swiped row (no React): axis detection, rubber band,
 * the reveal-then-fire rule, the release decision and the trackpad inertia
 * filter. A NEGATIVE offset is a swipe to the left (it reveals the end side).
 *
 * Two steps: a gesture from rest stops at the notch (the row sticks at the
 * width of its plate and nothing fires, whatever the speed). Only a second
 * gesture, from the open row and to the same side, arms and fires past the
 * threshold; a click on the revealed plate fires too.
 *
 * Trackpad: the web does not see the scroll phase, so the end of a gesture
 * and its inertia are read from the SHAPE of the deltas: macOS momentum is a
 * run of deltas that never rise; a new gesture starts with rising deltas.
 *
 * From Maestro (`sidebar/swipe-model.ts`, values from its `SwipeRow.swift`);
 * the reveal width is now a parameter (several actions per side).
 */

export const WHEEL_QUIET_MS = 150;
export const WHEEL_STREAM_GAP_MS = 400;
export const INERTIA_RUN = 5;
const INERTIA_SHARE = 0.6;
const WHEEL_TOLERANCE = 1;
const WHEEL_JUMP_FACTOR = 1.5;
const WHEEL_JUMP_FLOOR = 4;

export interface WheelTrack {
  lastAt: number;
  lastAbs: number;
  /** Largest delta since the last start. */
  peak: number;
  /** Deltas in a row that do not rise. */
  falling: number;
  /** Deltas in a row that rise. */
  rising: number;
}

export function newWheelTrack(): WheelTrack {
  return { lastAt: Number.NEGATIVE_INFINITY, lastAbs: 0, peak: 0, falling: 0, rising: 0 };
}

export interface WheelVerdict {
  /** A stream starts: long silence, a jump, or rising deltas (a new gesture). */
  fresh: boolean;
  /** A falling run that looks like momentum: the fingers are up. */
  inertia: boolean;
}

/** Files a delta (absolute value, `now` in ms) in the track and says what it is. */
export function feedWheel(track: WheelTrack, now: number, abs: number): WheelVerdict {
  const gap = now - track.lastAt;
  const jump = abs > track.lastAbs * WHEEL_JUMP_FACTOR + WHEEL_JUMP_FLOOR;
  if (gap > WHEEL_STREAM_GAP_MS || jump) {
    track.peak = abs;
    track.falling = 0;
    track.rising = 0;
    track.lastAt = now;
    track.lastAbs = abs;
    return { fresh: true, inertia: false };
  }
  if (abs <= track.lastAbs + WHEEL_TOLERANCE) {
    track.falling += 1;
    track.rising = 0;
  } else {
    track.rising += 1;
    track.falling = 0;
  }
  track.peak = Math.max(track.peak, abs);
  track.lastAt = now;
  track.lastAbs = abs;
  return {
    fresh: track.rising >= 2,
    inertia: track.falling >= INERTIA_RUN && abs <= track.peak * INERTIA_SHARE,
  };
}

/** The swipe direction: `left` reveals the end side, `right` the start side. */
export type SwipeDirection = "left" | "right";
export type SwipeSource = "trackpad" | "mouse" | "touch";
export type SwipeAxis = "pending" | "horizontal" | "vertical";

/** Width of one action plate. */
export const SWIPE_PLATE = 74;
const FIRE_MARGIN = 56;
const FIRE_SHARE = 0.56;
const RUBBER_BEYOND = 0.32;
const REVEAL_OVERSHOOT = 24;
const RUBBER_EDGE_SHARE = 0.18;
const RUBBER_EDGE_MAX = 14;
const DETECT = {
  trackpad: { distance: 5, ratio: 2 },
  mouse: { distance: 8, ratio: 1.5 },
  touch: { distance: 8, ratio: 1.15 },
} as const;
const MOMENTUM_GAIN = 0.08;
const MOMENTUM_CAP = 44;
const PLATE_SCALE_FROM = 0.7;
export const PLATE_IDLE_OPACITY = 0.86;

/** How wide each side opens (0: no action on that side). */
export interface SwipeReveal {
  left: number;
  right: number;
}

export function fireDistance(width: number, reveal: number): number {
  return Math.max(reveal + FIRE_MARGIN, width * FIRE_SHARE);
}

/** Which axis? Undecided while the move stays under the source's minimum distance. */
export function detectAxis(source: SwipeSource, dx: number, dy: number): SwipeAxis {
  const { distance, ratio } = DETECT[source];
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (Math.max(ax, ay) < distance) return "pending";
  return ax > ratio * ay ? "horizontal" : "vertical";
}

/** The gesture starts from an open row (`base`) and goes to the same side: only it can arm. */
export function isSecondStep(raw: number, base: number): boolean {
  return base !== 0 && raw !== 0 && Math.sign(base) === Math.sign(raw);
}

/**
 * The shown offset for a raw one. First step: free to the notch, then a short
 * rubber band. Second step: free to the fire threshold, rubber band after. A
 * side without actions only gives a light rubber band. `elastic: false`
 * (reduced motion): a hard stop.
 */
export function displayOffset(raw: number, width: number, reveal: SwipeReveal, elastic = true, base = 0): number {
  if (raw === 0) return 0;
  const direction: SwipeDirection = raw < 0 ? "left" : "right";
  const sign = raw < 0 ? -1 : 1;
  const distance = Math.abs(raw);
  const notch = reveal[direction];
  if (notch === 0) return elastic ? sign * Math.min(distance * RUBBER_EDGE_SHARE, RUBBER_EDGE_MAX) : 0;
  if (!isSecondStep(raw, base)) {
    if (distance <= notch) return raw;
    const beyond = elastic ? Math.min(notch + (distance - notch) * RUBBER_BEYOND, notch + REVEAL_OVERSHOOT) : notch;
    return sign * beyond;
  }
  const limit = fireDistance(width, notch);
  if (distance <= limit) return raw;
  const beyond = elastic ? limit + (distance - limit) * RUBBER_BEYOND : limit;
  return sign * Math.min(beyond, width);
}

export interface PlateLook {
  direction: SwipeDirection;
  /** Revealed width. */
  reveal: number;
  armed: boolean;
  /** Fade of the icons and labels, 0 to 1. */
  shown: number;
  /** Scale of the icons and labels, 0.7 to 1. */
  scale: number;
  opacity: number;
}

/** `canFire`: the current gesture is a second step (only it arms the plate). */
export function plateLook(offset: number, width: number, notch: number, canFire = true): PlateLook {
  const reveal = Math.abs(offset);
  const shown = Math.min(1, reveal / Math.max(1, notch * 0.75));
  const armed = canFire && notch > 0 && reveal >= fireDistance(width, notch);
  return {
    direction: offset < 0 ? "left" : "right",
    reveal,
    armed,
    shown,
    scale: PLATE_SCALE_FROM + (1 - PLATE_SCALE_FROM) * shown,
    opacity: armed ? 1 : PLATE_IDLE_OPACITY,
  };
}

export type ReleaseOutcome = "fire" | "open" | "close";

/**
 * On release: armed (second step only) fires; otherwise a flick opens (reach
 * plus momentum past half the notch) or closes. `velocity` in px/s; `base`:
 * the offset the gesture started from.
 */
export function releaseOutcome(
  offset: number,
  velocity: number,
  width: number,
  reveal: SwipeReveal,
  base = 0,
): ReleaseOutcome {
  if (offset === 0) return "close";
  const notch = reveal[offset < 0 ? "left" : "right"];
  if (notch === 0) return "close";
  if (isSecondStep(offset, base) && Math.abs(offset) >= fireDistance(width, notch)) return "fire";
  const boost = Math.max(-MOMENTUM_CAP, Math.min(MOMENTUM_CAP, velocity * MOMENTUM_GAIN));
  const reach = Math.abs(offset + boost);
  const same = Math.sign(offset + boost) === Math.sign(offset);
  return same && reach > notch * 0.5 ? "open" : "close";
}
