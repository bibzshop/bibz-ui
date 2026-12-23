"use client";

/**
 * Whiteboard viewer — a scene drawn once as a static SVG (Excalidraw's
 * `exportToSvg`), for cards, thumbnails and previews: no editor, no canvas
 * listeners. Light or dark follows the nearest `.dark`; the background stays the
 * container's. A dotted placeholder holds the place while it renders, on the
 * server and in jsdom.
 * Props: `scene`, `theme`, `padding`, `inlineFonts`, `assetPath`, `fallback`, `label`.
 *
 *   <WhiteboardViewer scene={{ skeleton }} className="aspect-video" label="Login flow" />
 */
import * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import {
  sceneElements,
  useDarkMode,
  useExcalidraw,
  type WhiteboardScene,
  type WhiteboardTheme,
} from "@/registry/whiteboard/lib/whiteboard-core";

export interface WhiteboardViewerProps extends Omit<React.ComponentProps<"div">, "children"> {
  scene: WhiteboardScene;
  /** `auto` follows the nearest `.dark` ancestor. */
  theme?: WhiteboardTheme;
  /** Space around the drawing, in scene pixels. */
  padding?: number;
  /** Embed the hand-drawn fonts in the SVG (fetched once). `false` uses the page's fonts. */
  inlineFonts?: boolean;
  /** Where Excalidraw's `fonts/` folder is served (see `whiteboard`). */
  assetPath?: string;
  /** Replaces the placeholder. */
  fallback?: React.ReactNode;
  /** Accessible name of the drawing. */
  label?: string;
}

function WhiteboardViewer({
  scene,
  theme = "auto",
  padding = 16,
  inlineFonts = true,
  assetPath,
  fallback,
  label = "Drawing",
  className,
  ...props
}: WhiteboardViewerProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const holder = React.useRef<HTMLDivElement>(null);
  const { module, status } = useExcalidraw(assetPath);
  const dark = useDarkMode(ref, theme);
  const [drawn, setDrawn] = React.useState(false);
  // Text is measured with the fonts at hand: draw once more when the hand-drawn fonts
  // have loaded (the first SVG's own @font-face rules load them).
  const [fontsLoaded, setFontsLoaded] = React.useState(false);

  React.useEffect(() => {
    if (!module || fontsLoaded) return;
    const fonts = document.fonts;
    // The page's own fonts finish loading too: only one the drawing is written in counts.
    const onDone = (event: FontFaceSetLoadEvent) => {
      const drawing = holder.current?.innerHTML ?? "";
      if (event.fontfaces.some((face) => drawing.includes(face.family.replace(/["']/g, "")))) setFontsLoaded(true);
    };
    fonts.addEventListener("loadingdone", onDone);
    return () => fonts.removeEventListener("loadingdone", onDone);
  }, [module, fontsLoaded]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `fontsLoaded` only triggers the redraw
  React.useEffect(() => {
    if (!module) return;
    let live = true;
    const elements = sceneElements(module, scene);
    module
      .exportToSvg({
        elements,
        files: scene.files ?? null,
        appState: { ...scene.appState, exportBackground: false, exportWithDarkMode: dark },
        exportPadding: padding,
        skipInliningFonts: inlineFonts ? undefined : true,
      })
      .then((svg: SVGSVGElement) => {
        if (!live || !holder.current) return;
        svg.removeAttribute("width");
        svg.removeAttribute("height");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("class", "block size-full");
        holder.current.replaceChildren(svg);
        setDrawn(true);
      })
      .catch(() => live && setDrawn(false));
    return () => {
      live = false;
    };
  }, [module, scene, dark, padding, inlineFonts, fontsLoaded]);

  return (
    <div
      ref={ref}
      role="img"
      aria-label={label}
      data-slot="whiteboard-viewer"
      data-status={drawn ? "ready" : status}
      className={cn("relative min-h-24 overflow-hidden", className)}
      {...props}
    >
      <div ref={holder} data-slot="whiteboard-viewer-drawing" className="absolute inset-0" />
      {drawn
        ? null
        : (fallback ?? (
            <div
              data-slot="whiteboard-viewer-fallback"
              className={cn(
                "absolute inset-0 bg-[radial-gradient(var(--line)_1px,transparent_1px)] bg-size-[16px_16px]",
                status === "loading" && "animate-pulse",
              )}
            />
          ))}
    </div>
  );
}

export { WhiteboardViewer };
