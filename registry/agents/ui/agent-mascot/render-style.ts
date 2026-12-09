// How the mascot's grid is painted: the same 47×27 cells, six renderers.
// `dots` is the original dot matrix; the others read the same grid, so every part and mood works
// in every style.

export const BOT_RENDERS = ["dots", "dither", "pixel", "morph", "lowpoly", "crt"] as const;
export type BotRender = (typeof BOT_RENDERS)[number];
export const DEFAULT_BOT_RENDER: BotRender = "dots";
