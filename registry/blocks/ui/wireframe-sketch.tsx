"use client";

/**
 * Wireframe sketch — a page wireframe on a whiteboard: a desktop frame with a
 * nav, a hero, a call to action and cards; a UI kit to drop more blocks; a
 * Sketchy/Clean switch that redraws every shape; export. On the `whiteboard`
 * family (Excalidraw).
 * Props: `title`, `scene` (defaults to a landing page), `kit` (library entries), `onSceneChange`.
 */
import * as React from "react";

import { ToggleGroup, ToggleGroupItem } from "@/registry/base/ui/toggle-group";
import { LayoutTemplate } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import {
  type ExcalidrawElementSkeleton,
  useWhiteboard,
  Whiteboard,
  WhiteboardCanvas,
  WhiteboardOverlay,
  type WhiteboardScene,
} from "@/registry/whiteboard/ui/whiteboard/whiteboard";
import { WhiteboardExportMenu } from "@/registry/whiteboard/ui/whiteboard-export-menu";
import { WhiteboardLibrary, type WhiteboardLibraryEntry } from "@/registry/whiteboard/ui/whiteboard-library";

const MUTED = "#868e96";

const box = (
  id: string,
  x: number,
  y: number,
  width: number,
  height: number,
  text?: string,
): ExcalidrawElementSkeleton => ({
  type: "rectangle",
  id,
  x,
  y,
  width,
  height,
  ...(text ? { label: { text, fontSize: 16 } } : {}),
});

/** An image placeholder: a box crossed corner to corner. */
const image = (id: string, x: number, y: number, width: number, height: number): ExcalidrawElementSkeleton[] => [
  box(id, x, y, width, height),
  {
    type: "line",
    x,
    y,
    points: [
      [0, 0],
      [width, height],
    ],
    strokeColor: MUTED,
  },
  {
    type: "line",
    x: x + width,
    y,
    points: [
      [0, 0],
      [-width, height],
    ],
    strokeColor: MUTED,
  },
];

const text = (x: number, y: number, value: string, fontSize = 16, strokeColor?: string): ExcalidrawElementSkeleton => ({
  type: "text",
  x,
  y,
  text: value,
  fontSize,
  ...(strokeColor ? { strokeColor } : {}),
});

const landing: WhiteboardScene = {
  skeleton: [
    box("nav", 20, 20, 920, 56),
    text(40, 36, "◆ Acme", 20),
    text(600, 38, "Product   Pricing   Docs"),
    box("login", 830, 30, 90, 36, "Sign in"),
    text(60, 130, "Ship faster with less", 36),
    text(60, 184, "A short promise in one line, then a second\nline that explains who it is for.", 18, MUTED),
    box("cta", 60, 260, 170, 48, "Get started"),
    box("demo", 250, 260, 150, 48, "Watch demo"),
    ...image("hero", 520, 110, 400, 230),
    ...[0, 1, 2].flatMap((i) => [
      box(`card-${i}`, 20 + i * 312, 380, 296, 200),
      ...image(`card-img-${i}`, 36 + i * 312, 396, 264, 100),
      text(36 + i * 312, 512, `Feature ${i + 1}`, 20),
      text(36 + i * 312, 544, "One line of detail", 16, MUTED),
    ]),
    {
      type: "frame",
      x: 0,
      y: 0,
      width: 960,
      height: 600,
      name: "Desktop · Landing",
      children: ["nav", "login", "cta", "demo", "hero", "card-0", "card-1", "card-2"],
    },
  ],
};

/** UI kit entries for the library panel. */
const wireframeKit: readonly WhiteboardLibraryEntry[] = [
  { id: "button", name: "Button", skeleton: [box("k-button", 0, 0, 140, 44, "Button")] },
  {
    id: "input",
    name: "Input",
    skeleton: [box("k-input", 0, 0, 240, 44), text(12, 12, "Placeholder", 16, MUTED)],
  },
  { id: "image", name: "Image", skeleton: image("k-image", 0, 0, 200, 130) },
  {
    id: "card",
    name: "Card",
    skeleton: [
      box("k-card", 0, 0, 220, 150),
      text(16, 16, "Title", 20),
      text(16, 52, "Some detail\nand more", 16, MUTED),
    ],
  },
  {
    id: "nav",
    name: "Nav bar",
    skeleton: [box("k-nav", 0, 0, 480, 48), text(16, 12, "◆ Brand", 18), text(260, 14, "Link   Link   Link")],
  },
  {
    id: "avatar",
    name: "Avatar row",
    skeleton: [{ type: "ellipse", x: 0, y: 0, width: 48, height: 48 }, text(64, 12, "Name Surname", 18)],
  },
];

/** Sketchy (rough lines) or Clean (straight): redraws every shape and sets the style of the next ones. */
function SketchStyleSwitch() {
  const { api, module, status } = useWhiteboard();
  const [style, setStyle] = React.useState("sketchy");
  const apply = (next: string) => {
    if (!next || !api || !module) return;
    setStyle(next);
    const roughness = next === "clean" ? 0 : 1;
    api.updateScene({
      elements: api.getSceneElementsIncludingDeleted().map((el) => module.newElementWith(el, { roughness })),
      appState: { currentItemRoughness: roughness },
      captureUpdate: module.CaptureUpdateAction.IMMEDIATELY,
    });
  };
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      value={style}
      onValueChange={apply}
      disabled={status !== "ready"}
      aria-label="Line style"
      data-slot="wireframe-style"
    >
      <ToggleGroupItem value="sketchy">Sketchy</ToggleGroupItem>
      <ToggleGroupItem value="clean">Clean</ToggleGroupItem>
    </ToggleGroup>
  );
}

export interface WireframeSketchProps extends React.ComponentProps<"section"> {
  /** Where Excalidraw's `fonts/` folder is served (see `whiteboard`); otherwise a CDN. */
  assetPath?: string;
  title?: string;
  scene?: WhiteboardScene;
  kit?: readonly WhiteboardLibraryEntry[];
  onSceneChange?: (scene: WhiteboardScene) => void;
}

function WireframeSketch({
  assetPath,
  title = "Landing page",
  scene = landing,
  kit = wireframeKit,
  onSceneChange,
  className,
  ...props
}: WireframeSketchProps) {
  return (
    <section
      data-slot="wireframe-sketch"
      className={cn(
        "overflow-hidden rounded-(--card-radius) border border-line bg-card surface-card text-card-foreground shadow-(--card-shadow)",
        className,
      )}
      {...props}
    >
      <Whiteboard
        assetPath={assetPath}
        defaultScene={scene}
        onSceneChange={onSceneChange}
        name={title}
        className="flex h-[clamp(28rem,calc(100dvh-9rem),52rem)] flex-col rounded-none border-0"
      >
        <header className="flex items-center gap-3 sm:flex-wrap border-b border-line px-4 py-2.5">
          <LayoutTemplate className="size-4 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-sm font-semibold">{title}</h2>
            <p className="text-xs text-muted-foreground max-sm:hidden">Wireframe · drop blocks from the kit</p>
          </div>
          <SketchStyleSwitch />
          <WhiteboardExportMenu fileName={`wireframe-${title.toLowerCase().replace(/\s+/g, "-")}`} />
        </header>
        <div className="relative flex-1">
          <WhiteboardCanvas />
          <WhiteboardOverlay position="right" className="max-sm:hidden">
            <WhiteboardLibrary title="UI kit" items={kit} />
          </WhiteboardOverlay>
        </div>
      </Whiteboard>
    </section>
  );
}

export { WireframeSketch, wireframeKit };
