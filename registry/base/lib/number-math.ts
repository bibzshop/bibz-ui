/**
 * Number helpers shared by Stepper, DurationField and MoneyField: no floating-point drift
 * (0.1 + 0.2 stays 0.3), and typed input that accepts a comma as well as a dot.
 */

/** Decimal places of a number (`0.01` → 2, `1e-7` → 7, `5` → 0). */
export function decimalsOf(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const text = String(value);
  const exponent = /e-(\d+)$/i.exec(text);
  const mantissa = text.replace(/e-?\d+$/i, "");
  const fraction = mantissa.split(".")[1]?.length ?? 0;
  return fraction + (exponent ? Number(exponent[1]) : 0);
}

export function clamp(value: number, min?: number, max?: number): number {
  let next = value;
  if (min !== undefined && next < min) next = min;
  if (max !== undefined && next > max) next = max;
  return next;
}

/** Rounds `value` to the nearest multiple of `step`, counted from `origin` (the lower bound). */
export function snapToStep(value: number, step: number, origin = 0): number {
  if (!(step > 0)) return value;
  const decimals = Math.max(decimalsOf(step), decimalsOf(origin), decimalsOf(value));
  const snapped = Math.round((value - origin) / step) * step + origin;
  return Number(snapped.toFixed(Math.min(decimals, 12)));
}

/** Reads a typed number ("0,10", "1 500.5", "-3"); `undefined` when it is not one. */
export function parseDecimal(text: string): number | undefined {
  const cleaned = text
    .replace(/[\s  ]/g, "")
    .replace(/[^\d.,+-]/g, "")
    .replace(",", ".");
  if (cleaned === "" || !/^[+-]?(\d+\.?\d*|\.\d+)$/.test(cleaned)) return undefined;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : undefined;
}

/** Applies step, origin and bounds to a typed value. */
export function normalizeNumber(
  value: number,
  options: { step?: number | undefined; min?: number | undefined; max?: number | undefined },
): number {
  const { step, min, max } = options;
  const snapped = step === undefined ? value : snapToStep(value, step, min ?? 0);
  const bounded = clamp(snapped, min, max);
  // An upper bound off the grid falls back to the grid"s last step.
  if (step !== undefined && max !== undefined && bounded === max) {
    return snapToStep(Math.floor((max - (min ?? 0)) / step + 1e-9) * step + (min ?? 0), step);
  }
  return bounded;
}

/** `a + b` without floating-point drift (0.29 + 0.01 = 0.3). */
export function addExact(a: number, b: number): number {
  return Number((a + b).toFixed(Math.min(Math.max(decimalsOf(a), decimalsOf(b)), 12)));
}
