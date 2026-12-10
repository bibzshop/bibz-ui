/**
 * Whiteboard core — what the whiteboard items share: the scene type, the lazy
 * Excalidraw loader (client only, never in a DOM without a 2D canvas), the
 * light/dark mode read from the nearest `.dark` ancestor, and the conversion of
 * a scene (elements or skeletons) into Excalidraw elements.
 *
 * Fonts: Excalidraw fetches its hand-drawn fonts from `window.EXCALIDRAW_ASSET_PATH`
 * first and from a CDN (esm.sh) as a fallback. To self-host them, copy
 * `node_modules/@excalidraw/excalidraw/dist/prod/fonts` into your public folder
 * and pass `assetPath="/"` (the folder that holds `fonts/`).
 */
import type { ExcalidrawElementSkeleton } from "@excalidraw/excalidraw/data/transform";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { AppState, BinaryFiles } from "@excalidraw/excalidraw/types";
import * as React from "react";

export type ExcalidrawModule = typeof import("@excalidraw/excalidraw");
export type { ExcalidrawElementSkeleton };

/** A scene: full Excalidraw elements, skeletons (`{ type: "rectangle", x, y, label }`), or both. */
export interface WhiteboardScene {
  elements?: readonly ExcalidrawElement[];
  /** Shorthand elements, converted on load with `convertToExcalidrawElements`. */
  skeleton?: readonly ExcalidrawElementSkeleton[];
  appState?: Partial<AppState>;
  files?: BinaryFiles;
}

export type WhiteboardTheme = "light" | "dark" | "auto";

declare global {
  interface Window {
    EXCALIDRAW_ASSET_PATH?: string | string[];
  }
}

let modulePromise: Promise<ExcalidrawModule> | null = null;

/** Imports Excalidraw once; `assetPath` (where `fonts/` is served) is set before the first import. */
export function loadExcalidraw(assetPath?: string): Promise<ExcalidrawModule> {
  if (assetPath && typeof window !== "undefined" && window.EXCALIDRAW_ASSET_PATH === undefined) {
    window.EXCALIDRAW_ASSET_PATH = assetPath;
  }
  modulePromise ??= import("@excalidraw/excalidraw").catch((error: unknown) => {
    modulePromise = null;
    throw error;
  });
  return modulePromise;
}

let canvasSupport: boolean | undefined;

/** Excalidraw draws on a 2D canvas: without one (SSR, jsdom, happy-dom) the static fallback stays. */
export function canDrawCanvas(): boolean {
  if (canvasSupport !== undefined) return canvasSupport;
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  try {
    canvasSupport = document.createElement("canvas").getContext("2d") != null;
  } catch {
    canvasSupport = false;
  }
  return canvasSupport;
}

export type WhiteboardStatus = "loading" | "ready" | "unsupported" | "error";

/** The Excalidraw module once loaded, and where the loading stands. */
export function useExcalidraw(assetPath?: string) {
  const [state, setState] = React.useState<{ module: ExcalidrawModule | null; status: WhiteboardStatus }>({
    module: null,
    status: "loading",
  });
  React.useEffect(() => {
    if (!canDrawCanvas()) {
      setState({ module: null, status: "unsupported" });
      return;
    }
    let live = true;
    loadExcalidraw(assetPath).then(
      (module) => live && setState({ module, status: "ready" }),
      () => live && setState({ module: null, status: "error" }),
    );
    return () => {
      live = false;
    };
  }, [assetPath]);
  return state;
}

/** `true` when the element sits under a `.dark` ancestor; follows the class as it changes. */
export function useDarkMode(ref: React.RefObject<HTMLElement | null>, theme: WhiteboardTheme = "auto") {
  const [dark, setDark] = React.useState(theme === "dark");
  React.useEffect(() => {
    if (theme !== "auto") {
      setDark(theme === "dark");
      return;
    }
    const node = ref.current;
    if (!node) return;
    const read = () => setDark(node.closest(".dark") != null);
    read();
    const observer = new MutationObserver(read);
    for (let el: HTMLElement | null = node; el; el = el.parentElement) {
      observer.observe(el, { attributes: true, attributeFilter: ["class"] });
    }
    return () => observer.disconnect();
  }, [ref, theme]);
  return dark;
}

/** The scene's elements, skeletons converted, ready for `initialData` or `updateScene`. */
export function sceneElements(module: ExcalidrawModule, scene?: WhiteboardScene): ExcalidrawElement[] {
  if (!scene) return [];
  const converted = scene.skeleton?.length
    ? module.convertToExcalidrawElements([...scene.skeleton], { regenerateIds: false })
    : [];
  return [...(scene.elements ?? []), ...converted];
}

/** Opens a download of `blob` named `fileName`. */
export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
