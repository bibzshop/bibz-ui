/**
 * Where inside its box an effect is allowed to show — a mask, shared by every
 * engine, because the thing that keeps a texture tasteful is rarely the
 * texture: it is where it is allowed to be.
 *
 * `edges`  — clear in the middle, present only around the rim. For a surface you
 *            read over for an hour: texture in the periphery, nothing behind the text.
 * `soft`   — a wide, edgeless wash. Ambient backdrop, not an object.
 * `band`   — a horizontal strip fading out top and bottom, for inline activity.
 * `corner` — anchored bottom-right, gone by the top-left. For a small tile whose
 *            content hugs the top-left (a label over a number): the texture is
 *            unmistakably present, and never behind the glyphs that carry the value.
 * `side-*` — solid at one outer edge, gone by the far side.
 * `full`   — no mask at all: an artwork panel that IS the effect.
 */
export type EffectShape = "edges" | "soft" | "band" | "corner" | "side-left" | "side-right" | "full";

export const EFFECT_MASKS: Record<EffectShape, string | undefined> = {
  edges: "radial-gradient(ellipse 78% 68% at 50% 50%, transparent 38%, #000 100%)",
  soft: "radial-gradient(ellipse 70% 100% at 50% 50%, #000 0%, transparent 72%)",
  band: "linear-gradient(to bottom, transparent 0%, #000 45%, #000 55%, transparent 100%)",
  // Origin at the corner, not the centre — a centred ellipse on a 4:1 tile
  // clips flat against the short edges and reads as a pasted rectangle.
  corner: "radial-gradient(ellipse 128% 164% at 100% 108%, #000 0%, #000 18%, transparent 68%)",
  // Horizontal only, solid at the panel's outer edge. The vertical fade is the
  // *container's* job (see `ChatBackdrop`): an ellipse doing both axes at once
  // is never fully transparent at the panel's own top and bottom, which shows
  // up as a hard rectangular cut the moment the panel is not full-bleed.
  "side-left": "linear-gradient(to right, #000 0%, #000 8%, transparent 78%)",
  "side-right": "linear-gradient(to left, #000 0%, #000 8%, transparent 78%)",
  full: undefined,
};
