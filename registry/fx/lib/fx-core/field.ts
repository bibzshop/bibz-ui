/**
 * The procedural field the dither and the ascii share: slow interfering sine
 * ridges, plus a swell travelling left to right (`wave`). Ordered dithering
 * needs gradients to resolve, so ridges and not noise.
 *
 * Every term is a sine of (something of the column) + (something of the row):
 * the angle-sum identity turns it into products of per-column and per-row
 * tables, so a cell costs a few multiplications and no `Math.sin`.
 */
let tables = new Float32Array(0);

/** Fills `out` (`cols × rows`, luminance around 0.5) for time `t` in ms. `contrast` scales the swing. */
export function sineField(
  out: Float32Array,
  cols: number,
  rows: number,
  t: number,
  wave: number,
  contrast: number,
): void {
  const w = Math.max(0, Math.min(1, wave));
  const base = (1 - w * 0.55) * contrast;
  const swell = w * 0.62 * contrast;
  if (tables.length < cols * 5) tables = new Float32Array(cols * 5);
  const c = tables;
  for (let x = 0; x < cols; x += 1) {
    const u = x / cols;
    const travel = u * 2.4 - t * 0.00042;
    const envelope = Math.sin(u * 1.1 + t * 0.00011) * swell;
    const cross = u * 5.2 + t * 0.00017;
    c[x * 5] = 0.5 + Math.sin(u * 3.1 + t * 0.00013) * 0.28 * base;
    c[x * 5 + 1] = Math.sin(cross) * 0.18 * base;
    c[x * 5 + 2] = Math.cos(cross) * 0.18 * base;
    c[x * 5 + 3] = Math.sin(travel) * envelope;
    c[x * 5 + 4] = Math.cos(travel) * envelope;
  }
  for (let y = 0, i = 0; y < rows; y += 1) {
    const v = y / rows;
    const own = Math.sin(v * 4.3 - t * 0.00009) * 0.24 * base;
    const crossCos = Math.cos(v * 5.2);
    const crossSin = Math.sin(v * 5.2);
    const bend = Math.sin(v * 2.1) * 0.9;
    const bendCos = Math.cos(bend);
    const bendSin = Math.sin(bend);
    for (let x = 0, k = 0; x < cols; x += 1, k += 5, i += 1)
      out[i] = c[k]! + own + c[k + 1]! * crossCos + c[k + 2]! * crossSin + c[k + 3]! * bendCos + c[k + 4]! * bendSin;
  }
}
