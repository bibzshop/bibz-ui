/**
 * What the pages tell the field. There is one field for the whole site (the
 * frame owns the canvas); a page registers the elements the field should know
 * about while it is mounted, and the engine reads them every frame it needs to.
 * Kept out of the engine so pages never import the WebGL code.
 */
export interface FieldHeadline {
  readonly el: HTMLElement;
  /** The lines to cut out of the field, in the element's font. */
  readonly lines: () => readonly string[];
}

export interface FieldSection {
  readonly el: HTMLElement;
  /** 0 noise, 1 scanlines, 2 solid, 3 terrain. */
  readonly regime: number;
}

type Listener = () => void;

const changed = new Set<Listener>();
const regimeListeners = new Set<Listener>();
let regimeIndex = 0;

export const fieldHost = {
  headline: null as FieldHeadline | null,
  /** Elements over which the field goes quiet (text or objects sitting on it). */
  calm: new Set<HTMLElement>(),
  /** Where the solid sits in the solid regime. */
  solid: null as HTMLElement | null,
  /** Scroll sections, each with its regime; empty on pages with a single regime. */
  sections: [] as FieldSection[],
  /** The regime of a page without sections. */
  regime: 0,
  /** Content pages: the field is a backdrop, dimmer and at half the frame rate. */
  quiet: false,
};

/** A page changed what it registers: the engine re-reads on its next frame. */
export function fieldChanged(): void {
  for (const l of changed) l();
}

export function onFieldChanged(l: Listener): () => void {
  changed.add(l);
  return () => changed.delete(l);
}

export function setFieldRegimeIndex(index: number): void {
  if (index === regimeIndex) return;
  regimeIndex = index;
  for (const l of regimeListeners) l();
}

export const fieldRegimeIndex = () => regimeIndex;

export function onFieldRegime(l: Listener): () => void {
  regimeListeners.add(l);
  return () => regimeListeners.delete(l);
}
