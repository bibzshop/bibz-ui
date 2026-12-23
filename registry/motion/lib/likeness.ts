/**
 * An element as pixels, for an effect that takes it apart: its boxes, borders,
 * pictures and lines of text, drawn where they stand on a canvas. Close enough
 * for something in motion; what CSS paints on top (shadows, masks, gradients of
 * a background) is left out.
 */

/** Past this many elements the likeness is not worth its time. */
const MOST = 400;

function box(ctx: CanvasRenderingContext2D, r: DOMRect, style: CSSStyleDeclaration) {
  const radius = Math.min(Number.parseFloat(style.borderTopLeftRadius) || 0, r.width / 2, r.height / 2);
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.width, r.height, radius);
}

function picture(ctx: CanvasRenderingContext2D, r: DOMRect, el: HTMLImageElement | HTMLCanvasElement, fit: string) {
  const w = el instanceof HTMLImageElement ? el.naturalWidth : el.width;
  const h = el instanceof HTMLImageElement ? el.naturalHeight : el.height;
  if (!w || !h) return;
  const scale = fit === "cover" ? Math.max(r.width / w, r.height / h) : Math.min(r.width / w, r.height / h);
  const [dw, dh] = fit === "fill" ? [r.width, r.height] : [w * scale, h * scale];
  ctx.drawImage(el, r.x + (r.width - dw) / 2, r.y + (r.height - dh) / 2, dw, dh);
}

function words(ctx: CanvasRenderingContext2D, node: Text, style: CSSStyleDeclaration) {
  ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  ctx.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
  ctx.fillStyle = style.color;
  ctx.textBaseline = "alphabetic";
  const range = document.createRange();
  for (const word of node.data.matchAll(/\S+/g)) {
    range.setStart(node, word.index);
    range.setEnd(node, word.index + word[0].length);
    const r = range.getBoundingClientRect();
    if (r.width === 0) continue;
    const text = style.textTransform === "uppercase" ? word[0].toUpperCase() : word[0];
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = ctx.measureText(text);
    ctx.fillText(text, r.x, r.y + (r.height + up - down) / 2);
  }
}

/** Draws `root` on a new canvas of its size, `ratio` pixels per CSS px. */
export function likeness(root: HTMLElement, ratio = 1): HTMLCanvasElement {
  const origin = root.getBoundingClientRect();
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(origin.width * ratio));
  canvas.height = Math.max(1, Math.round(origin.height * ratio));
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.scale(ratio, ratio);
  ctx.translate(-origin.x, -origin.y);

  let seen = 0;
  const visit = (el: Element, alpha: number) => {
    if (++seen > MOST) return;
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") return;
    const shown = alpha * (Number.parseFloat(style.opacity) || 0);
    if (shown === 0) return;
    const r = el.getBoundingClientRect();
    ctx.globalAlpha = shown;
    if (r.width > 1.5 && r.height > 1.5) {
      box(ctx, r, style);
      ctx.fillStyle = style.backgroundColor;
      ctx.fill();
      const cut = style.overflow !== "visible" || el instanceof HTMLImageElement;
      ctx.save();
      if (cut) ctx.clip();
      if (el instanceof HTMLImageElement || el instanceof HTMLCanvasElement) picture(ctx, r, el, style.objectFit);
      else if (el instanceof SVGElement) {
        // An icon is a few strokes of one colour: a ring holds its place.
        ctx.globalAlpha = shown * 0.8;
        ctx.strokeStyle = style.color;
        ctx.lineWidth = Math.max(1, r.width / 10);
        ctx.beginPath();
        ctx.arc(r.x + r.width / 2, r.y + r.height / 2, r.width * 0.36, 0, 7);
        ctx.stroke();
      } else {
        for (const child of el.childNodes) {
          ctx.globalAlpha = shown;
          if (child instanceof Text) words(ctx, child, style);
          else if (child instanceof Element) visit(child, shown);
        }
      }
      ctx.restore();
      ctx.globalAlpha = shown;
      const line = Number.parseFloat(style.borderTopWidth) || 0;
      if (line > 0 && style.borderTopStyle !== "none") {
        box(ctx, new DOMRect(r.x + line / 2, r.y + line / 2, r.width - line, r.height - line), style);
        ctx.strokeStyle = style.borderTopColor;
        ctx.lineWidth = line;
        ctx.stroke();
      }
    }
  };
  // The effect's own box may be faded or cut by the effect itself: only what is in it counts.
  for (const child of root.childNodes) {
    if (child instanceof Text) words(ctx, child, getComputedStyle(root));
    else if (child instanceof Element) visit(child, 1);
  }
  return canvas;
}
