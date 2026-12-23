"use client";

/**
 * Whiteboard export menu — PNG, SVG or JSON (`.excalidraw`) of the scene, through
 * Excalidraw's own exporters. Downloads the file, or hands it to `onExport`.
 * Parts: WhiteboardExportMenu (`formats`, `fileName`, `dark`, `background`,
 * `onExport`; children replace the trigger), WhiteboardExportMenuItem (one
 * format), useWhiteboardExport() (the same export without a menu).
 *
 *   <WhiteboardCanvas topRight={<WhiteboardExportMenu fileName="roadmap" />} />
 */
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Braces, Download, FileCode, FileImage } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { downloadBlob } from "@/registry/whiteboard/lib/whiteboard-core";
import { useWhiteboard } from "@/registry/whiteboard/ui/whiteboard/whiteboard";

export type WhiteboardExportFormat = "png" | "svg" | "json";

export interface WhiteboardExportOptions {
  /** Without extension; defaults to the whiteboard's `name`, then "whiteboard". */
  fileName?: string;
  /** Dark export (Excalidraw inverts the drawing). */
  dark?: boolean;
  /** Paint the background; a transparent scene exports on white. */
  background?: boolean;
  /** Receives the file instead of downloading it. */
  onExport?: (blob: Blob, format: WhiteboardExportFormat, fileName: string) => void;
}

const EXTENSION: Record<WhiteboardExportFormat, string> = { png: "png", svg: "svg", json: "excalidraw" };

/** `exportScene(format)` for the enclosing whiteboard; `ready` once the canvas is. */
function useWhiteboardExport(options: WhiteboardExportOptions = {}) {
  const { api, module, name } = useWhiteboard();
  const { fileName, dark = false, background = true, onExport } = options;

  const exportScene = React.useCallback(
    async (format: WhiteboardExportFormat) => {
      if (!api || !module) return null;
      const elements = api.getSceneElements();
      const files = api.getFiles();
      const state = api.getAppState();
      const appState = {
        ...state,
        exportBackground: background,
        exportWithDarkMode: dark,
        // A dark export inverts the whole image, background included: a transparent scene exports on white.
        viewBackgroundColor: state.viewBackgroundColor === "transparent" ? "#ffffff" : state.viewBackgroundColor,
      };
      let blob: Blob;
      if (format === "png") {
        blob = await module.exportToBlob({ elements, appState, files, mimeType: "image/png", exportPadding: 16 });
      } else if (format === "svg") {
        const svg = await module.exportToSvg({ elements, appState, files, exportPadding: 16 });
        blob = new Blob([svg.outerHTML], { type: "image/svg+xml" });
      } else {
        blob = new Blob([module.serializeAsJSON(elements, state, files, "local")], { type: "application/json" });
      }
      const file = `${fileName ?? name ?? "whiteboard"}.${EXTENSION[format]}`;
      if (onExport) onExport(blob, format, file);
      else downloadBlob(blob, file);
      return blob;
    },
    [api, module, name, fileName, dark, background, onExport],
  );

  return { exportScene, ready: api !== null && module !== null };
}

const ExportContext = React.createContext<ReturnType<typeof useWhiteboardExport> | null>(null);

const ITEMS: Record<WhiteboardExportFormat, { label: string; icon: React.ReactNode }> = {
  png: { label: "Image", icon: <FileImage /> },
  svg: { label: "Vector", icon: <FileCode /> },
  json: { label: "Editable drawing", icon: <Braces /> },
};

export interface WhiteboardExportMenuProps extends WhiteboardExportOptions {
  formats?: readonly WhiteboardExportFormat[];
  /** The menu's items; defaults to one per format. */
  items?: React.ReactNode;
  /** A custom trigger (one element, used as child). */
  children?: React.ReactElement;
  align?: React.ComponentProps<typeof DropdownMenuContent>["align"];
  className?: string;
}

function WhiteboardExportMenu({
  formats = ["png", "svg", "json"],
  items,
  children,
  align = "end",
  className,
  ...options
}: WhiteboardExportMenuProps) {
  const exporter = useWhiteboardExport(options);
  return (
    <ExportContext.Provider value={exporter}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild disabled={!exporter.ready}>
          {children ?? (
            <Button variant="outline" size="sm" data-slot="whiteboard-export-trigger">
              <Download />
              Export
            </Button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align={align} data-slot="whiteboard-export-menu" className={cn("min-w-56", className)}>
          <DropdownMenuLabel>Export as</DropdownMenuLabel>
          {items ?? formats.map((format) => <WhiteboardExportMenuItem key={format} format={format} />)}
        </DropdownMenuContent>
      </DropdownMenu>
    </ExportContext.Provider>
  );
}

export interface WhiteboardExportMenuItemProps extends Omit<React.ComponentProps<typeof DropdownMenuItem>, "onSelect"> {
  format: WhiteboardExportFormat;
}

function WhiteboardExportMenuItem({ format, children, ...props }: WhiteboardExportMenuItemProps) {
  const exporter = React.useContext(ExportContext);
  if (!exporter) throw new Error("WhiteboardExportMenuItem must be used inside <WhiteboardExportMenu>");
  return (
    <DropdownMenuItem
      data-slot="whiteboard-export-item"
      data-format={format}
      onSelect={() => void exporter.exportScene(format)}
      {...props}
    >
      {children ?? (
        <>
          {ITEMS[format].icon}
          {ITEMS[format].label}
          <DropdownMenuShortcut className="tracking-normal">.{EXTENSION[format]}</DropdownMenuShortcut>
        </>
      )}
    </DropdownMenuItem>
  );
}

export { useWhiteboardExport, WhiteboardExportMenu, WhiteboardExportMenuItem };
