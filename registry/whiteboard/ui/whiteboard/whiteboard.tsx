"use client";

/**
 * Whiteboard — an Excalidraw canvas (MIT) that follows the active style: light or
 * dark from the nearest `.dark`, UI colours, fonts and radius from the roles
 * (`whiteboard.css`). Excalidraw is imported on the client only, after mount; a
 * static fallback holds its place while it loads, on the server and in jsdom.
 *
 * Parts: Whiteboard (root and state: `scene` + `onSceneChange` or `defaultScene`,
 * `viewMode`, `grid`, `zen`, `theme`, `nativeToolbar`, `fit`, `assetPath`),
 * WhiteboardCanvas (the editor: `topRight`, `fallback`, Excalidraw children as a
 * function of the loaded module, `excalidrawProps`), WhiteboardOverlay (a slot
 * over the canvas: `position`), WhiteboardFallback, useWhiteboard() (state and API),
 * useWhiteboardInsert() (adds skeleton elements at the centre of the view).
 *
 *   <Whiteboard defaultScene={{ skeleton }} nativeToolbar={false} className="h-[480px]">
 *     <WhiteboardCanvas topRight={<WhiteboardExportMenu />} />
 *     <WhiteboardOverlay position="top"><WhiteboardToolbar /></WhiteboardOverlay>
 *   </Whiteboard>
 */
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI, ExcalidrawProps, ToolType } from "@excalidraw/excalidraw/types";
import * as React from "react";
import { Slot } from "@/registry/core/lib/slot";

import { cn } from "@/registry/core/lib/utils";
import {
  type ExcalidrawElementSkeleton,
  type ExcalidrawModule,
  sceneElements,
  useDarkMode,
  useExcalidraw,
  type WhiteboardScene,
  type WhiteboardStatus,
  type WhiteboardTheme,
} from "@/registry/whiteboard/lib/whiteboard-core";

export type WhiteboardTool = ToolType;

export interface WhiteboardContextValue {
  module: ExcalidrawModule | null;
  status: WhiteboardStatus;
  api: ExcalidrawImperativeAPI | null;
  setApi: (api: ExcalidrawImperativeAPI) => void;
  dark: boolean;
  activeTool: WhiteboardTool | null;
  setActiveToolState: (tool: WhiteboardTool) => void;
  /** Switches the canvas tool (no-op until the canvas is ready). */
  setTool: (tool: WhiteboardTool) => void;
  scene: WhiteboardScene | undefined;
  controlled: boolean;
  onSceneChange?: (scene: WhiteboardScene) => void;
  viewMode?: boolean;
  grid?: boolean;
  zen?: boolean;
  name?: string;
  nativeToolbar: boolean;
  fit: boolean;
}

const WhiteboardContext = React.createContext<WhiteboardContextValue | null>(null);

/** The whiteboard's state and Excalidraw API, for parts and custom controls inside `<Whiteboard>`. */
function useWhiteboard(): WhiteboardContextValue {
  const ctx = React.useContext(WhiteboardContext);
  if (!ctx) throw new Error("useWhiteboard must be used inside <Whiteboard>");
  return ctx;
}

export interface WhiteboardProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  /** Controlled scene; pair with `onSceneChange`. */
  scene?: WhiteboardScene;
  /** Uncontrolled initial scene. */
  defaultScene?: WhiteboardScene;
  /** Called when the elements, files or background change (not on every pointer move). */
  onSceneChange?: (scene: WhiteboardScene) => void;
  /** Read-only: pan and zoom, no editing. */
  viewMode?: boolean;
  grid?: boolean;
  zen?: boolean;
  /** `auto` follows the nearest `.dark` ancestor. */
  theme?: WhiteboardTheme;
  /** `false` hides Excalidraw's shape toolbar (use `WhiteboardToolbar` instead). */
  nativeToolbar?: boolean;
  /** Where Excalidraw's `fonts/` folder is served, to self-host the fonts (otherwise a CDN). */
  assetPath?: string;
  /** The drawing's name (exports use it as the file name). */
  name?: string;
  /** Zoom the initial scene to fit the view (never above 100%). Default true. */
  fit?: boolean;
  asChild?: boolean;
}

function Whiteboard({
  scene,
  defaultScene,
  onSceneChange,
  viewMode,
  grid,
  zen,
  theme = "auto",
  nativeToolbar = true,
  assetPath,
  name,
  fit = true,
  asChild,
  className,
  ref: forwardedRef,
  ...props
}: WhiteboardProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  // The consumer's ref and ours (useDarkMode reads it): both get the element.
  const setRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      ref.current = node;
      if (typeof forwardedRef === "function") return forwardedRef(node);
      if (forwardedRef) forwardedRef.current = node;
    },
    [forwardedRef],
  );
  const { module, status } = useExcalidraw(assetPath);
  const dark = useDarkMode(ref, theme);
  const [api, setApi] = React.useState<ExcalidrawImperativeAPI | null>(null);
  const [activeTool, setActiveToolState] = React.useState<WhiteboardTool | null>(null);
  const [initial] = React.useState(() => scene ?? defaultScene);

  const setTool = React.useCallback(
    (tool: WhiteboardTool) => {
      if (!api) return;
      api.setActiveTool(tool === "image" ? { type: "image", insertOnCanvasDirectly: true } : { type: tool });
    },
    [api],
  );

  const value = React.useMemo<WhiteboardContextValue>(
    () => ({
      module,
      status,
      api,
      setApi,
      dark,
      activeTool,
      setActiveToolState,
      setTool,
      scene: scene ?? initial,
      controlled: scene !== undefined,
      onSceneChange,
      viewMode,
      grid,
      zen,
      name,
      nativeToolbar,
      fit,
    }),
    [
      module,
      status,
      api,
      dark,
      activeTool,
      setTool,
      scene,
      initial,
      onSceneChange,
      viewMode,
      grid,
      zen,
      name,
      nativeToolbar,
      fit,
    ],
  );

  const Comp = asChild ? Slot : "div";
  return (
    <WhiteboardContext.Provider value={value}>
      <Comp
        {...props}
        ref={setRef}
        data-slot="whiteboard"
        data-status={status}
        data-theme={dark ? "dark" : "light"}
        data-native-toolbar={nativeToolbar ? undefined : "false"}
        data-view-mode={viewMode || undefined}
        className={cn(
          "relative isolate min-h-80 overflow-hidden rounded-(--card-radius) border border-line bg-background text-foreground",
          className,
        )}
      />
    </WhiteboardContext.Provider>
  );
}

export interface WhiteboardFallbackProps extends React.ComponentProps<"div"> {
  status?: WhiteboardStatus;
}

const FALLBACK_LABEL: Record<WhiteboardStatus, string> = {
  loading: "Loading the whiteboard…",
  ready: "",
  unsupported: "The whiteboard opens in a browser with canvas support.",
  error: "The whiteboard could not load.",
};

/** The static stand-in: a dotted ground and a status line. */
function WhiteboardFallback({ status = "loading", className, children, ...props }: WhiteboardFallbackProps) {
  return (
    <div
      role="status"
      aria-busy={status === "loading" || undefined}
      data-slot="whiteboard-fallback"
      data-status={status}
      className={cn(
        "absolute inset-0 flex items-center justify-center bg-[radial-gradient(var(--line)_1px,transparent_1px)] bg-size-[20px_20px] text-sm text-muted-foreground",
        className,
      )}
      {...props}
    >
      {children ?? (
        <span
          className={cn(
            "max-w-[calc(100%-2rem)] rounded-(--badge-radius) bg-background px-3 py-1.5 text-center text-balance",
            status === "loading" && "animate-pulse",
          )}
        >
          {FALLBACK_LABEL[status]}
        </span>
      )}
    </div>
  );
}

export interface WhiteboardCanvasProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** Rendered in Excalidraw's top-right corner (export menu, collaborators). */
  topRight?: React.ReactNode;
  /** Replaces the default fallback. */
  fallback?: React.ReactNode;
  /** Excalidraw children (MainMenu, Footer, WelcomeScreen, Sidebar), taken from the loaded module. */
  children?: (excalidraw: ExcalidrawModule) => React.ReactNode;
  /** Any other Excalidraw prop (langCode, onPointerUpdate, UIOptions…). */
  excalidrawProps?: Partial<ExcalidrawProps>;
}

function WhiteboardCanvas({
  topRight,
  fallback,
  children,
  excalidrawProps,
  className,
  ...props
}: WhiteboardCanvasProps) {
  const ctx = useWhiteboard();
  const { module, status, api, setApi, setActiveToolState, scene, controlled, onSceneChange } = ctx;
  const lastVersion = React.useRef<number | null>(null);
  const emitted = React.useRef<WhiteboardScene | undefined>(scene);

  // Read once per loaded module; later controlled changes go through updateScene.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the scene is the initial data only
  const initialData = React.useMemo(() => {
    if (!module) return null;
    const elements = sceneElements(module, scene);
    lastVersion.current = module.hashElementsVersion(elements);
    return {
      elements,
      appState: { viewBackgroundColor: "transparent", ...scene?.appState },
      files: scene?.files,
      scrollToContent: !ctx.fit,
    };
  }, [module]);

  React.useEffect(() => {
    if (!controlled || !api || !module || !scene || scene === emitted.current) return;
    emitted.current = scene;
    const elements = sceneElements(module, scene);
    lastVersion.current = module.hashElementsVersion(elements);
    if (scene.files) api.addFiles(Object.values(scene.files));
    api.updateScene({
      elements,
      appState: scene.appState?.viewBackgroundColor
        ? { viewBackgroundColor: scene.appState.viewBackgroundColor }
        : undefined,
    });
  }, [controlled, api, module, scene]);

  // Skeleton text is measured when converted, often before Excalidraw's fonts have loaded.
  // Excalidraw starts loading the scene's fonts as it lays the scene out (its first change):
  // once they are ready, measure the text again, once.
  React.useEffect(() => {
    if (!api || !module || !initialData?.elements.some((el) => el.type === "text")) return;
    let live = true;
    const off = api.onChange(() => {
      off();
      void document.fonts.ready.then(() => {
        if (!live) return;
        const elements = module.restoreElements(api.getSceneElementsIncludingDeleted(), null, {
          refreshDimensions: true,
          repairBindings: true,
        });
        api.updateScene({ elements, captureUpdate: module.CaptureUpdateAction.NEVER });
      });
    });
    return () => {
      live = false;
      off();
    };
  }, [api, module, initialData]);

  // Fit once Excalidraw has laid the scene out (its first change), with the container measured.
  React.useEffect(() => {
    if (!api || !ctx.fit) return;
    let frame = 0;
    const off = api.onChange((elements) => {
      off();
      if (elements.length === 0) return;
      frame = requestAnimationFrame(() => {
        api.refresh();
        api.scrollToContent(undefined, { fitToViewport: true, viewportZoomFactor: 0.85, maxZoom: 1, animate: false });
      });
    });
    return () => {
      off();
      cancelAnimationFrame(frame);
    };
  }, [api, ctx.fit]);

  const onChange = React.useCallback<NonNullable<ExcalidrawProps["onChange"]>>(
    (elements, appState, files) => {
      if (appState.activeTool.type !== "custom") setActiveToolState(appState.activeTool.type);
      excalidrawProps?.onChange?.(elements, appState, files);
      if (!onSceneChange || !module) return;
      const version = module.hashElementsVersion(elements);
      if (version === lastVersion.current) return;
      lastVersion.current = version;
      const next: WhiteboardScene = {
        elements,
        appState: { viewBackgroundColor: appState.viewBackgroundColor },
        files,
      };
      emitted.current = next;
      onSceneChange(next);
    },
    [module, onSceneChange, setActiveToolState, excalidrawProps?.onChange],
  );

  // Excalidraw leaves its menu button without a name, and names the zoom readout without its figure.
  const root = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = root.current;
    if (!el || !api) return;
    const name = () => {
      const menu = el.querySelector(".main-menu-trigger:not([aria-label])");
      menu?.setAttribute("aria-label", "Menu");
      el.querySelector(".reset-zoom-button[aria-label]")?.removeAttribute("aria-label");
    };
    name();
    const observer = new MutationObserver(name);
    observer.observe(el, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [api]);

  const ready = status === "ready" && module && initialData;
  return (
    <div ref={root} data-slot="whiteboard-canvas" className={cn("absolute inset-0 isolate", className)} {...props}>
      {ready ? (
        <module.Excalidraw
          {...excalidrawProps}
          initialData={initialData}
          excalidrawAPI={(next) => {
            setApi(next);
            excalidrawProps?.excalidrawAPI?.(next);
          }}
          onChange={onChange}
          theme={ctx.dark ? "dark" : "light"}
          viewModeEnabled={ctx.viewMode}
          gridModeEnabled={ctx.grid}
          zenModeEnabled={ctx.zen}
          name={ctx.name}
          renderTopRightUI={
            topRight === undefined
              ? excalidrawProps?.renderTopRightUI
              : () => (
                  <div data-slot="whiteboard-top-right" className="flex items-center gap-2">
                    {topRight}
                  </div>
                )
          }
          UIOptions={{
            ...excalidrawProps?.UIOptions,
            canvasActions: {
              toggleTheme: false,
              saveToActiveFile: false,
              ...excalidrawProps?.UIOptions?.canvasActions,
            },
          }}
        >
          {children?.(module)}
        </module.Excalidraw>
      ) : (
        (fallback ?? <WhiteboardFallback status={status} />)
      )}
    </div>
  );
}

export interface WhiteboardInsertOptions {
  /** Scene point for the centre of the insert; defaults to the centre of the view. */
  at?: { x: number; y: number };
  /** Select what was inserted (and switch to the selection tool). Default true. */
  select?: boolean;
}

/** `insert(skeleton)`: adds shorthand elements to the canvas, centred, as one undoable step. */
function useWhiteboardInsert(): (
  skeleton: readonly ExcalidrawElementSkeleton[],
  options?: WhiteboardInsertOptions,
) => ExcalidrawElement[] {
  const { api, module } = useWhiteboard();
  return React.useCallback(
    (skeleton: readonly ExcalidrawElementSkeleton[], { at, select = true }: WhiteboardInsertOptions = {}) => {
      if (!api || !module || skeleton.length === 0) return [];
      const created = module.convertToExcalidrawElements([...skeleton], { regenerateIds: true });
      const { scrollX, scrollY, zoom, width, height } = api.getAppState();
      const target = at ?? { x: -scrollX + width / 2 / zoom.value, y: -scrollY + height / 2 / zoom.value };
      const [minX, minY, maxX, maxY] = module.getCommonBounds(created);
      const dx = target.x - (minX + maxX) / 2;
      const dy = target.y - (minY + maxY) / 2;
      const moved = created.map((el) => ({ ...el, x: el.x + dx, y: el.y + dy }));
      api.updateScene({
        elements: [...api.getSceneElementsIncludingDeleted(), ...moved],
        captureUpdate: module.CaptureUpdateAction.IMMEDIATELY,
      });
      if (select) {
        api.setActiveTool({ type: "selection" });
        api.updateScene({
          appState: { selectedElementIds: Object.fromEntries(moved.map((el) => [el.id, true as const])) },
        });
      }
      return moved;
    },
    [api, module],
  );
}

const POSITIONS = {
  "top-left": "top-3 left-3",
  top: "top-3 left-1/2 -translate-x-1/2",
  "top-right": "top-3 right-3",
  left: "top-1/2 left-3 -translate-y-1/2",
  right: "top-1/2 right-3 -translate-y-1/2",
  "bottom-left": "bottom-3 left-3",
  bottom: "bottom-3 left-1/2 -translate-x-1/2",
  "bottom-right": "right-3 bottom-3",
} as const;

export interface WhiteboardOverlayProps extends React.ComponentProps<"div"> {
  position?: keyof typeof POSITIONS;
  asChild?: boolean;
}

/** A slot floating over the canvas; only its content takes the pointer. */
function WhiteboardOverlay({ position = "top", asChild, className, ...props }: WhiteboardOverlayProps) {
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="whiteboard-overlay"
      data-position={position}
      className={cn(
        "pointer-events-none absolute z-10 flex max-w-[calc(100%-1.5rem)] *:pointer-events-auto",
        POSITIONS[position],
        className,
      )}
      {...props}
    />
  );
}

export type { ExcalidrawElementSkeleton, WhiteboardScene, WhiteboardStatus, WhiteboardTheme };
export { useWhiteboard, useWhiteboardInsert, Whiteboard, WhiteboardCanvas, WhiteboardFallback, WhiteboardOverlay };
