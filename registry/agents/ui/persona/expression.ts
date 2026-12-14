// What each mood does to a persona, said once for every design: the eyes and mouth it makes,
// how the body moves, the tint it takes and the sign that floats by it (z for sleep, ! for
// attention…). The designs draw these in their own idiom. Pure.
import type { Pt } from "./geometry";
import type { PersonaMood, PersonaWork } from "./types";

export type EyeState = "open" | "closed" | "happy" | "wide" | "x" | "half" | "up";
export type MouthState = "smile" | "flat" | "open" | "o" | "grin" | "zigzag" | "chew" | "small";
/** CSS motion of the body (`persona-<name>` keyframes). */
export type BodyMotion = "breathe" | "bob" | "bounce" | "shake" | "sway" | "lean" | "doze" | "nod";
export type MoodSign = "zzz" | "dots" | "keys" | "bang" | "sparkles" | "waves" | "crumbs" | "bolt";
export type MoodTint = "none" | "warning" | "destructive" | "success" | "info";

export interface Expression {
  eyes: EyeState;
  mouth: MouthState;
  motion: BodyMotion;
  sign?: MoodSign;
  tint: MoodTint;
  /** How lively the procedural designs are, 0–1.5. */
  energy: number;
  blink: boolean;
}

export function personaExpression(mood: PersonaMood, work: PersonaWork = "typing"): Expression {
  switch (mood) {
    case "idle":
      return { eyes: "open", mouth: "smile", motion: "breathe", tint: "none", energy: 0.45, blink: true };
    case "sleeping":
      return { eyes: "closed", mouth: "small", motion: "doze", sign: "zzz", tint: "none", energy: 0.15, blink: false };
    case "working":
      return {
        eyes: work === "thinking" ? "up" : "half",
        mouth: "flat",
        motion: "nod",
        sign: work === "thinking" ? "dots" : "keys",
        tint: "none",
        energy: 0.8,
        blink: true,
      };
    case "attention":
      return { eyes: "wide", mouth: "o", motion: "lean", sign: "bang", tint: "warning", energy: 1, blink: false };
    case "celebrating":
      return {
        eyes: "happy",
        mouth: "grin",
        motion: "bounce",
        sign: "sparkles",
        tint: "none",
        energy: 1.4,
        blink: false,
      };
    case "listening":
      return { eyes: "open", mouth: "small", motion: "sway", sign: "waves", tint: "info", energy: 0.6, blink: true };
    case "eating":
      return { eyes: "happy", mouth: "chew", motion: "bob", sign: "crumbs", tint: "none", energy: 0.9, blink: false };
    case "error":
      return {
        eyes: "x",
        mouth: "zigzag",
        motion: "shake",
        sign: "bolt",
        tint: "destructive",
        energy: 1.2,
        blink: false,
      };
  }
}

/** Where a mood's sign floats: beside the head, top right. */
export function signAnchor(head: { cx: number; cy: number; rx: number; ry: number }): Pt {
  return [head.cx + head.rx + 8, head.cy - head.ry + 2];
}
