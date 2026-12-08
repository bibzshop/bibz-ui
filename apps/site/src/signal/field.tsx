/**
 * The React side of the Signal field: the one canvas the frame mounts, and the
 * hooks a page uses to tell the field what to draw around. The WebGL engine is
 * a lazy chunk; until it runs (and wherever WebGL2 is missing) a CSS dot field
 * stands in.
 */
import { type RefObject, useEffect, useRef, useSyncExternalStore } from "react";
import { cn } from "@/registry/core/lib/utils";
import type { FieldHandle } from "./field/engine";
import { fieldChanged, fieldHost, fieldRegimeIndex, onFieldRegime } from "./field/host";

let fieldReady = false;
const readyListeners = new Set<() => void>();
function setFieldReady(value: boolean) {
  fieldReady = value;
  for (const l of readyListeners) l();
}

/** True once the GPU field is painting (the headline then hands its ink over to it). */
export function useFieldReady(): boolean {
  return useSyncExternalStore(
    (cb) => {
      readyListeners.add(cb);
      return () => readyListeners.delete(cb);
    },
    () => fieldReady,
    () => false,
  );
}

/** The regime the field is in right now (an index into `REGIMES`). */
export function useFieldRegime(): number {
  return useSyncExternalStore(onFieldRegime, fieldRegimeIndex, () => 0);
}

export function SignalField() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ready = useFieldReady();

  useEffect(() => {
    let handle: FieldHandle | null = null;
    let cancelled = false;
    void import("./field/engine").then(({ startField }) => {
      const el = canvas.current;
      if (cancelled || !el) return;
      handle = startField(el, { onReady: () => setFieldReady(true), onLost: () => setFieldReady(false) });
    });
    return () => {
      cancelled = true;
      handle?.destroy();
      setFieldReady(false);
    };
  }, []);

  return (
    <>
      <div
        aria-hidden
        className={cn(
          "pointer-events-none fixed inset-0 z-0 transition-opacity duration-700",
          ready ? "opacity-0" : "opacity-100",
        )}
        style={{
          backgroundImage:
            "radial-gradient(circle at center, color-mix(in oklab, var(--foreground) 26%, transparent) 0 1.4px, transparent 1.8px)",
          backgroundSize: "11px 11px",
          maskImage: "radial-gradient(ellipse 80% 70% at 70% 45%, black, transparent)",
        }}
      />
      <canvas
        ref={canvas}
        aria-hidden
        className={cn(
          "pointer-events-none fixed inset-0 z-0 size-full transition-opacity duration-500",
          ready ? "opacity-100" : "opacity-0",
        )}
      />
    </>
  );
}

/** The page's regime when it has no scroll sections, and whether the field is a backdrop there. */
export function useFieldPage(regime: number, quiet = true) {
  useEffect(() => {
    fieldHost.regime = regime;
    fieldHost.quiet = quiet;
    fieldChanged();
  }, [regime, quiet]);
}

/** Cuts the element's text out of the field, in the element's own font. */
export function useFieldHeadline(ref: RefObject<HTMLElement | null>, lines: readonly string[]) {
  const key = lines.join("\n");
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    fieldHost.headline = { el, lines: () => key.split("\n") };
    fieldChanged();
    return () => {
      if (fieldHost.headline?.el === el) fieldHost.headline = null;
      fieldChanged();
    };
  }, [ref, key]);
}

/** The field goes quiet under this element (the four nearest the viewport count). */
export function useFieldCalm(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    fieldHost.calm.add(el);
    fieldChanged();
    return () => {
      fieldHost.calm.delete(el);
      fieldChanged();
    };
  }, [ref]);
}

/** The window the solid regime draws its object in. */
export function useFieldSolid(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    fieldHost.solid = el;
    fieldChanged();
    return () => {
      if (fieldHost.solid === el) fieldHost.solid = null;
      fieldChanged();
    };
  }, [ref]);
}

/** A scroll section and the regime the field takes while it crosses the middle of the screen. */
export function useFieldSection(ref: RefObject<HTMLElement | null>, regime: number) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const section = { el, regime };
    fieldHost.sections = [...fieldHost.sections, section].sort((a, b) =>
      a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    );
    fieldChanged();
    return () => {
      fieldHost.sections = fieldHost.sections.filter((s) => s !== section);
      fieldChanged();
    };
  }, [ref, regime]);
}
