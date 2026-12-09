/** The ambient field's cadence: how many frames per second, and when to freeze. Nothing runs when nothing moves. */
import { ditherTokens as T } from "@/registry/fx/lib/dither-kit/tokens";

export interface AmbientCadence {
  /** Target frames per second while the loop runs. */
  fps: number;
  /** Seconds without a gesture or state change before freezing (0 fps); `null`: never. */
  calmAfter: number | null;
}

/**
 * Cadence from activity (0–1), attention (0–1) and window focus: 24 fps at
 * work, 10 at rest; frozen after 4 s of calm, or 30 s without a gesture while
 * work or attention is on. Window in the background: 4 fps at work, 6 at rest,
 * frozen after 1 s. A gesture or a state change restarts it.
 */
export function ambientCadence(input: { activity: number; attention: number; focused: boolean }): AmbientCadence {
  const { fps, calmDelay, calmDelayBackground, calmDelayWork } = T.ambient;
  const working = input.activity >= T.embers.quietActivity;
  const attending = input.attention > 0;
  const calm = !working && !attending;
  if (input.focused) {
    return { fps: working ? fps.work : fps.rest, calmAfter: calm ? calmDelay : calmDelayWork };
  }
  return {
    fps: working ? fps.backgroundWork : fps.background,
    calmAfter: calmDelayBackground,
  };
}

/** The ambient field's gain: intensity / reference (capped), modulated by the Texture dial. */
export function ambientGain(intensity: number, themeDither: number): number {
  const { referenceIntensity, maxGain, themeReference } = T.ambient;
  const own = Math.min(Math.max(intensity / referenceIntensity, 0), maxGain);
  const theme = Math.min(Math.max(themeDither / themeReference, 0), 1.5);
  return own * theme;
}
