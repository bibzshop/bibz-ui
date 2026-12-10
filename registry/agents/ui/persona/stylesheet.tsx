// The persona's stylesheet, rendered once per page through React 19's hoisted <style>: the tone
// variables every design reads (all from theme roles and the persona's accent `--pa`), the mood
// tints, the CSS motion of the body and of the signs, the line design's self-drawing, the paper
// design's stop-motion, and the shade ramps of the low-poly facets. Reduced motion, frozen and
// off-screen personas do not animate.
import type { Tone } from "./anatomy";

const TONES: Record<Tone, string> = {
  base: "var(--pb)",
  dark: "color-mix(in oklab, var(--pb) 74%, black)",
  deep: "color-mix(in oklab, var(--pb) 46%, black)",
  light: "color-mix(in oklab, var(--pb) 52%, white)",
  paper: "color-mix(in oklab, var(--pb) 9%, white)",
  screen: "color-mix(in oklab, var(--pb) 16%, #0b0c12)",
  glow: "color-mix(in oklab, var(--pb) 38%, white)",
  gold: "color-mix(in oklab, var(--warning, #eda100) 88%, white)",
  leaf: "var(--success, #1baf7a)",
  ink: "color-mix(in oklab, var(--pb) 14%, #111118)",
  blush: "color-mix(in oklab, var(--cat-5, #e87ba4) 65%, transparent)",
  alert: "var(--destructive, #e34948)",
  fg: "color-mix(in oklab, var(--foreground) 72%, transparent)",
};

/** Facet shade levels of the low-poly design: 0 darkest. */
export const PERSONA_SHADE_LEVELS = 10;

function shadeRamps(): string {
  const out: string[] = [];
  for (const tone of Object.keys(TONES)) {
    for (let k = 0; k < PERSONA_SHADE_LEVELS; k++) {
      const s = k / (PERSONA_SHADE_LEVELS - 1);
      const v =
        s < 0.62
          ? `color-mix(in oklab, var(--t-${tone}) ${Math.round(50 + (s / 0.62) * 50)}%, black)`
          : `color-mix(in oklab, var(--t-${tone}) ${Math.round(100 - ((s - 0.62) / 0.38) * 42)}%, white)`;
      out.push(`--s-${tone}-${k}:${v};`);
    }
  }
  return out.join("");
}

const keyframes = `
@keyframes pz-breathe{from{transform:scale(1,1)}to{transform:scale(1.03,.97)}}
@keyframes pz-doze{from{transform:scale(1,1)}to{transform:translateY(1px) scale(1.05,.94)}}
@keyframes pz-nod{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(1.6px) rotate(-2.5deg)}}
@keyframes pz-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
@keyframes pz-bounce{0%,100%{transform:translateY(0) scale(1.09,.9)}22%{transform:translateY(-10px) scale(.93,1.08)}48%{transform:translateY(-14px) scale(1,1)}76%{transform:translateY(-3px) scale(.98,1.03)}}
@keyframes pz-shake{0%,42%,100%{transform:translateX(0)}6%{transform:translateX(-3px) rotate(-2deg)}12%{transform:translateX(3px) rotate(2deg)}18%{transform:translateX(-2.4px)}24%{transform:translateX(2.4px)}30%{transform:translateX(-1px)}36%{transform:translateX(1px)}}
@keyframes pz-sway{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}
@keyframes pz-lean{0%{transform:translateY(0) rotate(0)}14%{transform:translateY(-6px) rotate(-5deg)}26%,100%{transform:translateY(-2px) rotate(-3deg)}}
@keyframes pz-float{from{transform:translateY(1.5px)}to{transform:translateY(-4px)}}
@keyframes pz-shadow{from{transform:scale(1,1);opacity:1}to{transform:scale(.82,.8);opacity:.6}}
@keyframes pz-blink{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.08)}}
@keyframes pz-chew{from{transform:scaleY(1)}to{transform:scaleY(.3)}}
@keyframes pz-rise{0%{opacity:0;transform:translate(0,4px) scale(.7)}30%{opacity:1}100%{opacity:0;transform:translate(5px,-9px) scale(1.1)}}
@keyframes pz-pulse{0%,100%{opacity:.35;transform:scale(.82)}50%{opacity:1;transform:scale(1.12)}}
@keyframes pz-pop{0%{opacity:0;transform:scale(.3)}14%{opacity:1;transform:scale(1.3)}26%,100%{transform:scale(1)}}
@keyframes pz-twinkle{0%,100%{opacity:.15;transform:scale(.3) rotate(0)}50%{opacity:1;transform:scale(1.12) rotate(45deg)}}
@keyframes pz-fall{0%{opacity:0;transform:translateY(-3px)}20%{opacity:1}100%{opacity:0;transform:translateY(10px) rotate(90deg)}}
@keyframes pz-flicker{0%,40%,100%{opacity:1}46%{opacity:.15}52%{opacity:1}64%{opacity:.35}70%{opacity:1}}
@keyframes pz-press{0%,100%{transform:translateY(0)}50%{transform:translateY(1.6px);opacity:.45}}
@keyframes pz-draw{to{stroke-dashoffset:0}}
@keyframes pz-orbit{to{transform:rotate(360deg)}}
@keyframes pz-wobble{0%,100%{transform:rotate(-1.2deg)}50%{transform:rotate(1.2deg)}}
@keyframes pz-swing{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}}
`;

const MOVES: Record<string, string> = {
  breathe: "pz-breathe 3.2s var(--pz-ease,ease-in-out) infinite alternate",
  doze: "pz-doze 4.6s var(--pz-ease,ease-in-out) infinite alternate",
  nod: "pz-nod 1.15s var(--pz-ease,ease-in-out) infinite",
  bob: "pz-bob .7s var(--pz-ease,ease-in-out) infinite",
  bounce: "pz-bounce .95s var(--pz-ease,cubic-bezier(.3,.7,.4,1)) infinite",
  shake: "pz-shake 1.5s var(--pz-ease,ease-out) infinite",
  sway: "pz-sway 2.2s var(--pz-ease,ease-in-out) infinite alternate",
  lean: "pz-lean 1.8s var(--pz-ease,cubic-bezier(.2,.8,.3,1)) infinite",
};

const SIGNS: Record<string, string> = {
  rise: "pz-rise 2.1s ease-out infinite",
  pulse: "pz-pulse 1.2s ease-in-out infinite",
  pop: "pz-pop 1.8s ease-out infinite",
  twinkle: "pz-twinkle 1.4s ease-in-out infinite",
  fall: "pz-fall 1.1s ease-in infinite",
  flicker: "pz-flicker 1.1s linear infinite",
  press: "pz-press .5s ease-in-out infinite",
};

const R = "[data-slot=persona]";
const A = `${R}.pz-anim`;

export const PERSONA_CSS = [
  `${R}{--pb:var(--pa);${Object.entries(TONES)
    .map(([k, v]) => `--t-${k}:${v};`)
    .join("")}}`,
  `${R}[data-tint=warning]{--pb:color-mix(in oklab,var(--pa) 58%,var(--warning,#eda100))}`,
  `${R}[data-tint=destructive]{--pb:color-mix(in oklab,var(--pa) 38%,var(--destructive,#e34948))}`,
  `${R}[data-tint=info]{--pb:color-mix(in oklab,var(--pa) 82%,var(--info,#2a78d6))}`,
  `${R}[data-design=lowpoly]{${shadeRamps()}}`,
  `${R} [data-tone]{transition:fill .5s,stroke .5s}`,
  `${R} .pz-body,${R} .pz-float,${R} .pz-shadow,${R} .pz-eye,${R} .pz-chew,${R} .pz-sign>*,${R} .pz-spin{transform-box:fill-box;transform-origin:50% 100%}`,
  `${R} .pz-eye,${R} .pz-chew,${R} .pz-sign>*,${R} .pz-spin{transform-origin:50% 50%}`,
  keyframes,
  ...Object.entries(MOVES).map(
    ([k, v]) => `${A}[data-move=${k}] .pz-body{animation:${v};animation-delay:var(--pz-delay,0s)}`,
  ),
  ...Object.entries(SIGNS).map(([k, v]) => `${A} .pz-sign>[data-anim=${k}]{animation:${v}}`),
  `${A} .pz-float{animation:pz-float 3.4s ease-in-out infinite alternate;animation-delay:var(--pz-delay,0s)}`,
  `${A} .pz-float-shadow{transform-box:fill-box;transform-origin:50% 50%;animation:pz-shadow 3.4s ease-in-out infinite alternate;animation-delay:var(--pz-delay,0s)}`,
  `${A} .pz-blink .pz-eye{animation:pz-blink 4.6s linear infinite;animation-delay:var(--pz-delay,0s)}`,
  `${A} .pz-chew{animation:pz-chew .32s ease-in-out infinite alternate}`,
  `${A} .pz-spin{animation:pz-orbit 9s linear infinite}`,
  `${A} .pz-wobble{transform-box:fill-box;transform-origin:50% 50%;animation:pz-wobble .9s steps(2,jump-none) infinite}`,
  `${A} .pz-swing{transform-box:fill-box;transform-origin:50% 10%;animation:pz-swing 1.3s steps(2,jump-none) infinite;animation-delay:var(--pz-delay,0s)}`,
  // Paper moves in stop motion.
  `${A}[data-design=paper]{--pz-ease:steps(3,jump-both)}`,
  `${A}[data-design=paper] .pz-sign>*{animation-timing-function:steps(3,jump-both)}`,
  // The line design draws itself, stroke by stroke.
  `${A} .pz-draw{stroke-dasharray:1 1;stroke-dashoffset:1;animation:pz-draw var(--pz-draw,.9s) cubic-bezier(.6,.1,.3,1) forwards;animation-delay:var(--i,0s)}`,
  `${R}[data-paused] *{animation-play-state:paused!important}`,
  `@media (prefers-reduced-motion:reduce){${R} *{animation:none!important;stroke-dasharray:none!important}}`,
  `[data-motion=reduced] ${R} *,[data-motion=none] ${R} *{animation:none!important;stroke-dasharray:none!important}`,
].join("\n");

/** The stylesheet, hoisted and deduplicated by React (one copy per page). */
export function PersonaStyles() {
  return (
    <style href="bibz-persona" precedence="default">
      {PERSONA_CSS}
    </style>
  );
}
