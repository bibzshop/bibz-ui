"use client";
/**
 * AnimatedIcons — 36 hand-crafted animated SVG icons powered by `motion/react`
 * and the active style's motion roles (`useMotionPreset`).
 *
 * Exports a unified `<AnimatedGlyph name={...} />` with graceful fallback to a
 * static icon, individual named exports (`BellMotionIcon`, `CheckMotionIcon`,
 * …), and the `ANIMATED_ICON_NAMES` catalogue.
 *
 * Props: `name` (on AnimatedGlyph), `trigger` ("hover" | "click" | "active" |
 * "loop"), `active`, `size`, `strokeWidth`, `fallback`, `label`, `className`.
 */
import { type Easing, motion, type Transition } from "motion/react";
import * as React from "react";

import { Circle } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";
import { useOnScreen, useReducedMotion } from "@/registry/motion/lib/view";

export const ANIMATED_ICON_NAMES = [
  "bell",
  "check",
  "copy",
  "search",
  "settings",
  "trash",
  "send",
  "sparkles",
  "sun",
  "moon",
  "lock",
  "unlock",
  "heart",
  "star",
  "refresh",
  "download",
  "upload",
  "eye",
  "mic",
  "play",
  "pause",
  "plus",
  "x",
  "menu",
  "arrow-right",
  "arrow-up-right",
  "chevron-down",
  "home",
  "folder",
  "terminal",
  "zap",
  "shield",
  "inbox",
  "calendar",
  "users",
  "layers",
] as const;

export type AnimatedIconName = (typeof ANIMATED_ICON_NAMES)[number];
export type AnimatedIconTrigger = "hover" | "click" | "active" | "loop";

export interface MotionIconProps extends Omit<React.SVGProps<SVGSVGElement>, "ref" | "name"> {
  trigger?: AnimatedIconTrigger;
  active?: boolean;
  size?: number | string;
  strokeWidth?: number;
  label?: string;
}

export interface AnimatedGlyphProps extends MotionIconProps {
  name: AnimatedIconName | (string & {});
  fallback?: React.ComponentType<React.SVGProps<SVGSVGElement>> | React.ReactNode;
}

interface GlyphContext {
  playing: boolean;
  loop: boolean;
  duration: number;
  spring: Transition;
  ease: Easing;
}

type GlyphRenderer = (ctx: GlyphContext) => React.ReactNode;

function loopTransition(ctx: GlyphContext, base: Transition, repeatDelay = 0.85): Transition {
  return ctx.loop ? { ...base, repeat: Number.POSITIVE_INFINITY, repeatDelay } : base;
}

const ORIGIN_CENTER = { transformOrigin: "12px 12px" } as const;

const GLYPHS: Record<AnimatedIconName, GlyphRenderer> = {
  bell: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration * 1.15, ease: ctx.ease });
    return (
      <>
        <motion.path
          d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"
          style={{ transformOrigin: "12px 3px" }}
          animate={ctx.playing ? { rotate: [0, -14, 12, -8, 5, 0] } : { rotate: 0 }}
          transition={t}
        />
        <motion.path
          d="M10.3 21a1.94 1.94 0 0 0 3.4 0"
          animate={ctx.playing ? { x: [0, 2, -2, 1.2, -0.8, 0] } : { x: 0 }}
          transition={t}
        />
      </>
    );
  },

  check: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <motion.g animate={ctx.playing ? { scale: [0.92, 1.08, 1] } : { scale: 1 }} style={ORIGIN_CENTER} transition={t}>
        <motion.path
          d="M4.5 12.75l5 5 10-10.5"
          animate={ctx.playing ? { pathLength: [0, 1], opacity: [0.35, 1] } : { pathLength: 1, opacity: 1 }}
          transition={t}
        />
      </motion.g>
    );
  },

  copy: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <>
        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
        <motion.rect
          x="8"
          y="8"
          width="14"
          height="14"
          rx="2"
          animate={ctx.playing ? { x: [0, -2.2, 0], y: [0, -2.2, 0] } : { x: 0, y: 0 }}
          transition={t}
        />
      </>
    );
  },

  search: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration * 1.1, ease: ctx.ease });
    return (
      <motion.g
        style={ORIGIN_CENTER}
        animate={
          ctx.playing
            ? { rotate: [0, -10, 7, 0], scale: [1, 1.08, 1], x: [0, -1, 1, 0] }
            : { rotate: 0, scale: 1, x: 0 }
        }
        transition={t}
      >
        <circle cx="11" cy="11" r="7.5" />
        <path d="m20.5 20.5-4.1-4.1" />
      </motion.g>
    );
  },

  settings: (ctx) => {
    const t = ctx.loop
      ? { duration: ctx.duration * 3.2, ease: "linear" as const, repeat: Number.POSITIVE_INFINITY }
      : { duration: ctx.duration * 1.1, ease: ctx.ease };
    return (
      <motion.g
        style={ORIGIN_CENTER}
        animate={ctx.playing ? { rotate: ctx.loop ? 360 : 90 } : { rotate: 0 }}
        transition={t}
      >
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
      </motion.g>
    );
  },

  trash: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <>
        <motion.g
          style={{ transformOrigin: "18px 6px" }}
          animate={ctx.playing ? { y: [0, -2, 0], rotate: [0, -12, 0] } : { y: 0, rotate: 0 }}
          transition={t}
        >
          <path d="M3 6h18" />
          <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        </motion.g>
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
        <motion.path d="M10 11v6" animate={ctx.playing ? { y: [0, 0.8, 0] } : { y: 0 }} transition={t} />
        <motion.path d="M14 11v6" animate={ctx.playing ? { y: [0, 0.8, 0] } : { y: 0 }} transition={t} />
      </>
    );
  },

  send: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration * 1.05, ease: ctx.ease });
    return (
      <motion.g
        style={ORIGIN_CENTER}
        animate={
          ctx.playing ? { x: [0, 2.8, -0.8, 0], y: [0, -2.8, 0.8, 0], scale: [1, 0.94, 1] } : { x: 0, y: 0, scale: 1 }
        }
        transition={t}
      >
        <path d="M21.5 2.5 11 13" />
        <path d="M21.5 2.5 14.5 21.5 11 13 2.5 9.5 21.5 2.5Z" />
      </motion.g>
    );
  },

  sparkles: (ctx) => {
    const tMain = loopTransition(ctx, { duration: ctx.duration * 1.1, ease: ctx.ease });
    const tSmall = loopTransition(ctx, { duration: ctx.duration * 0.9, delay: 0.08, ease: ctx.ease });
    const tTiny = loopTransition(ctx, { duration: ctx.duration * 0.9, delay: 0.16, ease: ctx.ease });
    return (
      <>
        <motion.path
          d="M11 3l1.7 5.3L18 10l-5.3 1.7L11 17l-1.7-5.3L4 10l5.3-1.7Z"
          style={{ transformOrigin: "11px 10px" }}
          animate={ctx.playing ? { scale: [1, 1.14, 0.95, 1], rotate: [0, 12, 0] } : { scale: 1, rotate: 0 }}
          transition={tMain}
        />
        <motion.path
          d="M19 15v4M17 17h4"
          style={{ transformOrigin: "19px 17px" }}
          animate={ctx.playing ? { scale: [1, 1.35, 0.65, 1], opacity: [1, 0.45, 1] } : { scale: 1, opacity: 1 }}
          transition={tSmall}
        />
        <motion.path
          d="M5 17v3M3.5 18.5h3"
          style={{ transformOrigin: "5px 18.5px" }}
          animate={ctx.playing ? { scale: [1, 0.65, 1.35, 1], opacity: [1, 0.45, 1] } : { scale: 1, opacity: 1 }}
          transition={tTiny}
        />
      </>
    );
  },

  sun: (ctx) => {
    const tRays = ctx.loop
      ? { duration: ctx.duration * 4, ease: "linear" as const, repeat: Number.POSITIVE_INFINITY }
      : { duration: ctx.duration * 1.1, ease: ctx.ease };
    const tCore = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <>
        <motion.circle
          cx="12"
          cy="12"
          r="4"
          style={ORIGIN_CENTER}
          animate={ctx.playing ? { scale: [1, 1.12, 1] } : { scale: 1 }}
          transition={tCore}
        />
        <motion.g
          style={ORIGIN_CENTER}
          animate={ctx.playing ? { rotate: ctx.loop ? 360 : 45 } : { rotate: 0 }}
          transition={tRays}
        >
          <path d="M12 2.5v2" />
          <path d="M12 19.5v2" />
          <path d="m4.93 4.93 1.41 1.41" />
          <path d="m17.66 17.66 1.41 1.41" />
          <path d="M2.5 12h2" />
          <path d="M19.5 12h2" />
          <path d="m6.34 17.66-1.41 1.41" />
          <path d="m19.07 4.93-1.41 1.41" />
        </motion.g>
      </>
    );
  },

  moon: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration * 1.15, ease: ctx.ease });
    return (
      <motion.path
        d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a6.5 6.5 0 0 0 10.7 10.7Z"
        style={ORIGIN_CENTER}
        animate={ctx.playing ? { rotate: [0, -14, 9, -4, 0] } : { rotate: 0 }}
        transition={t}
      />
    );
  },

  lock: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <>
        <motion.path
          d="M8 11V7a4 4 0 0 1 8 0v4"
          animate={ctx.playing ? { y: [0, -2.5, 0] } : { y: 0 }}
          transition={t}
        />
        <motion.rect
          x="4"
          y="11"
          width="16"
          height="10"
          rx="2"
          style={{ transformOrigin: "12px 16px" }}
          animate={ctx.playing ? { scale: [1, 0.96, 1.03, 1] } : { scale: 1 }}
          transition={t}
        />
        <circle cx="12" cy="16" r="1" />
      </>
    );
  },

  unlock: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <>
        <motion.path
          d="M8 11V7a4 4 0 0 1 7.6-1.7"
          style={{ transformOrigin: "8px 11px" }}
          animate={ctx.playing ? { y: [0, -1.8, 0], rotate: [0, -12, 0] } : { y: 0, rotate: 0 }}
          transition={t}
        />
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <circle cx="12" cy="16" r="1" />
      </>
    );
  },

  heart: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration * 1.15, ease: ctx.ease });
    return (
      <motion.path
        d="M19.5 12.57 12 20l-7.5-7.43a5 5 0 0 1 7.5-6.57 5 5 0 0 1 7.5 6.57Z"
        style={ORIGIN_CENTER}
        animate={ctx.playing ? { scale: [1, 1.2, 0.96, 1.14, 1] } : { scale: 1 }}
        transition={t}
      />
    );
  },

  star: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <motion.path
        d="M12 2.5l2.9 5.88 6.5.94-4.7 4.58 1.1 6.47L12 17.3l-5.8 3.07 1.1-6.47-4.7-4.58 6.5-.94Z"
        style={ORIGIN_CENTER}
        animate={ctx.playing ? { scale: [1, 1.18, 0.95, 1], rotate: [0, -10, 8, 0] } : { scale: 1, rotate: 0 }}
        transition={t}
      />
    );
  },

  refresh: (ctx) => {
    const t = ctx.loop
      ? { duration: ctx.duration * 2.2, ease: "linear" as const, repeat: Number.POSITIVE_INFINITY }
      : { duration: ctx.duration * 1.1, ease: ctx.ease };
    return (
      <motion.g
        style={ORIGIN_CENTER}
        animate={ctx.playing ? { rotate: ctx.loop ? 360 : 180 } : { rotate: 0 }}
        transition={t}
      >
        <path d="M20 11a8 8 0 0 0-14.5-4.7L3 9" />
        <path d="M3 4v5h5" />
        <path d="M4 13a8 8 0 0 0 14.5 4.7L21 15" />
        <path d="M21 20v-5h-5" />
      </motion.g>
    );
  },

  download: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <>
        <path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
        <motion.g animate={ctx.playing ? { y: [0, 3, -0.5, 0] } : { y: 0 }} transition={t}>
          <path d="M12 3v12" />
          <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
        </motion.g>
      </>
    );
  },

  upload: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <>
        <path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
        <motion.g animate={ctx.playing ? { y: [0, -3, 0.5, 0] } : { y: 0 }} transition={t}>
          <path d="M12 15V3" />
          <path d="m7.5 7.5 4.5-4.5 4.5 4.5" />
        </motion.g>
      </>
    );
  },

  eye: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <motion.g style={ORIGIN_CENTER} animate={ctx.playing ? { scaleY: [1, 0.12, 1] } : { scaleY: 1 }} transition={t}>
        <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
        <motion.circle
          cx="12"
          cy="12"
          r="3"
          style={ORIGIN_CENTER}
          animate={ctx.playing ? { scale: [1, 0.7, 1] } : { scale: 1 }}
          transition={t}
        />
      </motion.g>
    );
  },

  mic: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <>
        <motion.rect
          x="9"
          y="2.5"
          width="6"
          height="11"
          rx="3"
          animate={ctx.playing ? { y: [0, -1.6, 0] } : { y: 0 }}
          transition={t}
        />
        <path d="M5 10.5v1.5a7 7 0 0 0 14 0v-1.5" />
        <path d="M12 19v3" />
        <path d="M8.5 22h7" />
        <motion.path
          d="M2.5 8.5a6 6 0 0 0 0 5"
          animate={ctx.playing ? { opacity: [0.2, 1, 0.2], x: [0, -1, 0] } : { opacity: 0.35, x: 0 }}
          transition={t}
        />
        <motion.path
          d="M21.5 8.5a6 6 0 0 1 0 5"
          animate={ctx.playing ? { opacity: [0.2, 1, 0.2], x: [0, 1, 0] } : { opacity: 0.35, x: 0 }}
          transition={t}
        />
      </>
    );
  },

  play: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <motion.path
        d="M6.5 4.8a1 1 0 0 1 1.5-.86l11.2 6.7a1 1 0 0 1 0 1.72L8 19.06a1 1 0 0 1-1.5-.86Z"
        style={ORIGIN_CENTER}
        animate={ctx.playing ? { x: [0, 2, 0], scale: [1, 1.08, 1] } : { x: 0, scale: 1 }}
        transition={t}
      />
    );
  },

  pause: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <>
        <motion.rect
          x="6"
          y="4.5"
          width="4"
          height="15"
          rx="1"
          animate={ctx.playing ? { y: [0, -2, 0] } : { y: 0 }}
          transition={t}
        />
        <motion.rect
          x="14"
          y="4.5"
          width="4"
          height="15"
          rx="1"
          animate={ctx.playing ? { y: [0, 2, 0] } : { y: 0 }}
          transition={t}
        />
      </>
    );
  },

  plus: (ctx) => {
    const t = loopTransition(ctx, ctx.spring);
    return (
      <motion.g
        style={ORIGIN_CENTER}
        animate={ctx.playing ? { rotate: ctx.loop ? [0, 90, 0] : 90 } : { rotate: 0 }}
        transition={t}
      >
        <path d="M5 12h14" />
        <path d="M12 5v14" />
      </motion.g>
    );
  },

  x: (ctx) => {
    const t = loopTransition(ctx, ctx.spring);
    return (
      <motion.g
        style={ORIGIN_CENTER}
        animate={ctx.playing ? { rotate: ctx.loop ? [0, 90, 0] : 90 } : { rotate: 0 }}
        transition={t}
      >
        <path d="M6 6l12 12" />
        <path d="M18 6l-12 12" />
      </motion.g>
    );
  },

  menu: (ctx) => {
    const t1 = loopTransition(ctx, { duration: ctx.duration * 0.9, ease: ctx.ease });
    const t2 = loopTransition(ctx, { duration: ctx.duration * 0.9, delay: 0.06, ease: ctx.ease });
    const t3 = loopTransition(ctx, { duration: ctx.duration * 0.9, delay: 0.12, ease: ctx.ease });
    return (
      <>
        <motion.path d="M4 6h16" animate={ctx.playing ? { x: [0, 2.5, 0] } : { x: 0 }} transition={t1} />
        <motion.path d="M4 12h16" animate={ctx.playing ? { x: [0, -2.5, 0] } : { x: 0 }} transition={t2} />
        <motion.path d="M4 18h16" animate={ctx.playing ? { x: [0, 2.5, 0] } : { x: 0 }} transition={t3} />
      </>
    );
  },

  "arrow-right": (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <motion.g animate={ctx.playing ? { x: [0, 3.2, 0] } : { x: 0 }} transition={t}>
        <path d="M5 12h14" />
        <path d="m13 6 6 6-6 6" />
      </motion.g>
    );
  },

  "arrow-up-right": (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <motion.g animate={ctx.playing ? { x: [0, 2.5, 0], y: [0, -2.5, 0] } : { x: 0, y: 0 }} transition={t}>
        <path d="M7 17 17 7" />
        <path d="M8 7h9v9" />
      </motion.g>
    );
  },

  "chevron-down": (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return <motion.path d="m6 9 6 6 6-6" animate={ctx.playing ? { y: [0, 3, 0] } : { y: 0 }} transition={t} />;
  },

  home: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <>
        <motion.path d="M3 10.5 12 3l9 7.5" animate={ctx.playing ? { y: [0, -1.6, 0] } : { y: 0 }} transition={t} />
        <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
        <motion.path
          d="M9.5 21v-6a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v6"
          style={{ transformOrigin: "12px 21px" }}
          animate={ctx.playing ? { scaleY: [1, 0.84, 1] } : { scaleY: 1 }}
          transition={t}
        />
      </>
    );
  },

  folder: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <>
        <path d="M3 7a2 2 0 0 1 2-2h4.6a2 2 0 0 1 1.6.8l1.2 1.6a2 2 0 0 0 1.6.8H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
        <motion.path
          d="M3 10.5h18"
          animate={ctx.playing ? { y: [0, -1.5, 0], opacity: [0.6, 1, 0.6] } : { y: 0, opacity: 0.7 }}
          transition={t}
        />
      </>
    );
  },

  terminal: (ctx) => {
    const tPrompt = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    const tCursor = loopTransition(ctx, { duration: ctx.duration * 1.2, ease: "linear" });
    return (
      <>
        <motion.path
          d="M4.5 17.5 10 12 4.5 6.5"
          animate={ctx.playing ? { x: [0, 1.8, 0] } : { x: 0 }}
          transition={tPrompt}
        />
        <motion.path
          d="M12.5 18.5h7"
          animate={ctx.playing ? { opacity: [1, 0, 1, 0, 1] } : { opacity: 1 }}
          transition={tCursor}
        />
      </>
    );
  },

  zap: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <motion.path
        d="M13 2 4.5 13.5h6.5L10 22l9.5-11.5H13Z"
        style={ORIGIN_CENTER}
        animate={ctx.playing ? { scale: [1, 1.15, 0.94, 1.07, 1], rotate: [0, -6, 5, 0] } : { scale: 1, rotate: 0 }}
        transition={t}
      />
    );
  },

  shield: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <motion.g style={ORIGIN_CENTER} animate={ctx.playing ? { scale: [1, 1.08, 1] } : { scale: 1 }} transition={t}>
        <path d="M12 2.5 4.5 5.8v5.7c0 5 3.2 8.7 7.5 10 4.3-1.3 7.5-5 7.5-10V5.8Z" />
        <motion.path
          d="m9 12 2 2 4-4"
          animate={ctx.playing ? { pathLength: [0, 1], opacity: [0.35, 1] } : { pathLength: 1, opacity: 1 }}
          transition={t}
        />
      </motion.g>
    );
  },

  inbox: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <motion.g animate={ctx.playing ? { y: [0, 1.4, 0] } : { y: 0 }} transition={t}>
        <path d="M5.2 4.5h13.6a1.5 1.5 0 0 1 1.48 1.26L21 13v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5l.72-7.24A1.5 1.5 0 0 1 5.2 4.5Z" />
        <motion.path
          d="M3.2 13h5.3l1.5 2.5h4l1.5-2.5h5.3"
          animate={ctx.playing ? { y: [0, 1.2, 0] } : { y: 0 }}
          transition={t}
        />
      </motion.g>
    );
  },

  calendar: (ctx) => {
    const tFrame = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    const tDot1 = loopTransition(ctx, { duration: ctx.duration * 0.8, ease: ctx.ease });
    const tDot2 = loopTransition(ctx, { duration: ctx.duration * 0.8, delay: 0.08, ease: ctx.ease });
    const tDot3 = loopTransition(ctx, { duration: ctx.duration * 0.8, delay: 0.16, ease: ctx.ease });
    return (
      <>
        <motion.g animate={ctx.playing ? { y: [0, -1, 0] } : { y: 0 }} transition={tFrame}>
          <rect x="3" y="4.5" width="18" height="16.5" rx="2" />
          <path d="M8 2.5v4" />
          <path d="M16 2.5v4" />
          <path d="M3 9.5h18" />
        </motion.g>
        <motion.circle
          cx="8"
          cy="14"
          r="0.8"
          fill="currentColor"
          style={{ transformOrigin: "8px 14px" }}
          animate={ctx.playing ? { scale: [1, 1.6, 1] } : { scale: 1 }}
          transition={tDot1}
        />
        <motion.circle
          cx="12"
          cy="14"
          r="0.8"
          fill="currentColor"
          style={{ transformOrigin: "12px 14px" }}
          animate={ctx.playing ? { scale: [1, 1.6, 1] } : { scale: 1 }}
          transition={tDot2}
        />
        <motion.circle
          cx="16"
          cy="14"
          r="0.8"
          fill="currentColor"
          style={{ transformOrigin: "16px 14px" }}
          animate={ctx.playing ? { scale: [1, 1.6, 1] } : { scale: 1 }}
          transition={tDot3}
        />
      </>
    );
  },

  users: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <>
        <motion.g animate={ctx.playing ? { y: [0, -1.2, 0] } : { y: 0 }} transition={t}>
          <circle cx="9" cy="7.5" r="3.5" />
          <path d="M2.5 20.5V19a4.5 4.5 0 0 1 4.5-4.5h4A4.5 4.5 0 0 1 15.5 19v1.5" />
        </motion.g>
        <motion.g animate={ctx.playing ? { x: [0, 1.6, 0] } : { x: 0 }} transition={t}>
          <path d="M16 4.3a3.2 3.2 0 0 1 0 6.4" />
          <path d="M21.5 20.5V19a4.2 4.2 0 0 0-3-4" />
        </motion.g>
      </>
    );
  },

  layers: (ctx) => {
    const t = loopTransition(ctx, { duration: ctx.duration, ease: ctx.ease });
    return (
      <>
        <motion.path
          d="M12 2.5 2.5 7.5 12 12.5l9.5-5Z"
          animate={ctx.playing ? { y: [0, -1.8, 0] } : { y: 0 }}
          transition={t}
        />
        <path d="m2.5 12.25 9.5 5 9.5-5" />
        <motion.path d="m2.5 16.75 9.5 5 9.5-5" animate={ctx.playing ? { y: [0, 1.8, 0] } : { y: 0 }} transition={t} />
      </>
    );
  },
};

function isAnimatedIconName(name: string): name is AnimatedIconName {
  return Object.hasOwn(GLYPHS, name);
}

function AnimatedIconBase({
  name,
  trigger = "hover",
  active = false,
  size = 20,
  strokeWidth = 2,
  label,
  className,
  onMouseEnter,
  onMouseLeave,
  onClick,
  ...props
}: MotionIconProps & { name: AnimatedIconName }) {
  const preset = useMotionPreset();
  const ref = React.useRef<SVGSVGElement>(null);
  const reduced = useReducedMotion(ref);
  const onScreen = useOnScreen(ref, trigger === "loop");
  const [hovered, setHovered] = React.useState(false);
  const [clicked, setClicked] = React.useState(false);
  const [cycle, setCycle] = React.useState(0);
  const timerRef = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  React.useEffect(() => () => clearTimeout(timerRef.current), []);

  const duration = Math.max(0.35, preset.duration.slower);
  const loop = trigger === "loop" && !reduced;
  const playing =
    !reduced && ((loop && onScreen) || active || (trigger === "hover" && hovered) || (trigger === "click" && clicked));

  const handleMouseEnter = (event: React.MouseEvent<SVGSVGElement>) => {
    if (trigger === "hover") setHovered(true);
    onMouseEnter?.(event);
  };

  const handleMouseLeave = (event: React.MouseEvent<SVGSVGElement>) => {
    if (trigger === "hover") setHovered(false);
    onMouseLeave?.(event);
  };

  const handleClick = (event: React.MouseEvent<SVGSVGElement>) => {
    if (trigger === "click") {
      clearTimeout(timerRef.current);
      setCycle((c) => c + 1);
      setClicked(true);
      timerRef.current = setTimeout(() => setClicked(false), Math.round(duration * 1250));
    }
    onClick?.(event);
  };

  const renderGlyph = GLYPHS[name];

  return (
    <svg
      ref={ref}
      data-slot="animated-icons"
      data-icon={name}
      data-trigger={trigger}
      data-playing={playing ? "true" : "false"}
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("inline-block shrink-0 overflow-visible", className)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      {...props}
    >
      <g key={trigger === "click" ? cycle : "static"}>
        {renderGlyph({
          playing,
          loop,
          duration,
          spring: preset.spring.snappy,
          ease: preset.ease.emphasized,
        })}
      </g>
    </svg>
  );
}

export function AnimatedGlyph({
  name,
  fallback,
  size = 20,
  strokeWidth = 2,
  label,
  className,
  ...props
}: AnimatedGlyphProps) {
  if (isAnimatedIconName(name)) {
    return (
      <AnimatedIconBase
        name={name}
        size={size}
        strokeWidth={strokeWidth}
        label={label}
        className={className}
        {...props}
      />
    );
  }

  if (fallback !== undefined) {
    if (typeof fallback === "function") {
      const FallbackComponent = fallback;
      return (
        <FallbackComponent
          data-slot="animated-icons"
          data-icon={name}
          width={size}
          height={size}
          strokeWidth={strokeWidth}
          role={label ? "img" : undefined}
          aria-label={label}
          aria-hidden={label ? undefined : true}
          className={cn("inline-block shrink-0", className)}
        />
      );
    }
    return <>{fallback}</>;
  }

  return (
    <Circle
      data-slot="animated-icons"
      data-icon={name}
      size={size}
      strokeWidth={strokeWidth}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("inline-block shrink-0", className)}
    />
  );
}

export function BellMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="bell" {...props} />;
}
export function CheckMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="check" {...props} />;
}
export function CopyMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="copy" {...props} />;
}
export function SearchMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="search" {...props} />;
}
export function SettingsMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="settings" {...props} />;
}
export function TrashMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="trash" {...props} />;
}
export function SendMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="send" {...props} />;
}
export function SparklesMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="sparkles" {...props} />;
}
export function SunMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="sun" {...props} />;
}
export function MoonMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="moon" {...props} />;
}
export function LockMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="lock" {...props} />;
}
export function UnlockMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="unlock" {...props} />;
}
export function HeartMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="heart" {...props} />;
}
export function StarMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="star" {...props} />;
}
export function RefreshMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="refresh" {...props} />;
}
export function DownloadMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="download" {...props} />;
}
export function UploadMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="upload" {...props} />;
}
export function EyeMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="eye" {...props} />;
}
export function MicMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="mic" {...props} />;
}
export function PlayMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="play" {...props} />;
}
export function PauseMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="pause" {...props} />;
}
export function PlusMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="plus" {...props} />;
}
export function XMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="x" {...props} />;
}
export function MenuMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="menu" {...props} />;
}
export function ArrowRightMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="arrow-right" {...props} />;
}
export function ArrowUpRightMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="arrow-up-right" {...props} />;
}
export function ChevronDownMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="chevron-down" {...props} />;
}
export function HomeMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="home" {...props} />;
}
export function FolderMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="folder" {...props} />;
}
export function TerminalMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="terminal" {...props} />;
}
export function ZapMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="zap" {...props} />;
}
export function ShieldMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="shield" {...props} />;
}
export function InboxMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="inbox" {...props} />;
}
export function CalendarMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="calendar" {...props} />;
}
export function UsersMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="users" {...props} />;
}
export function LayersMotionIcon(props: MotionIconProps) {
  return <AnimatedIconBase name="layers" {...props} />;
}
