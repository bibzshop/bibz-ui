"use client";

/**
 * QrCode — a QR code drawn as one SVG path (`uqr` computes the module matrix),
 * in the theme's ink: `text-foreground` modules on a `bg-background` plate by
 * default, so it follows every style. Scanners read best dark on light: pass
 * `className` to force that where the code must scan from a dark theme.
 *
 * Props: `value`, `size` (px, default 176), `level` (`L` | `M` | `Q` | `H`;
 * default `M`, `H` when there is a logo), `margin` (quiet zone in modules,
 * default 4), `label` (accessible name, default the value), `logo` (a node
 * centred over the code; the modules under it are cleared), `logoSize`
 * (fraction of the code, default 0.22).
 *
 * Parts: QrCode (the figure; `children` go after the code, e.g. a download
 * button), QrCodeDownload (`format` `svg` | `png`, `filename`, `asChild`),
 * `qrPath(value, level)`. The downloaded file carries the code, not the logo.
 *
 *   <QrCode value={otpauthUri} label="Scan with your authenticator" />
 *
 * From Myne's `auth/qr-code.tsx` (one path, crisp edges, a quiet zone); the
 * fixed white plate replaced by theme tokens; level, margin, logo and download are new.
 */
import { Slot } from "radix-ui";
import * as React from "react";
import { encode } from "uqr";

import { Button } from "@/registry/base/ui/button";
import { Download } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export type QrLevel = "L" | "M" | "Q" | "H";

/** The modules of `value` as one SVG path in a `size`×`size` box; `clear` empties a centred square of that many modules. */
function qrPath(value: string, level: QrLevel = "M", clear = 0): { size: number; d: string } {
  const { size, data } = encode(value, { ecc: level, border: 0 });
  const from = Math.floor((size - clear) / 2);
  const to = from + clear;
  let d = "";
  data.forEach((row, y) => {
    row.forEach((on, x) => {
      if (!on) return;
      if (clear > 0 && x >= from && x < to && y >= from && y < to) return;
      d += `M${x} ${y}h1v1h-1z`;
    });
  });
  return { size, d };
}

const QrCodeContext = React.createContext<{ svg: React.RefObject<SVGSVGElement | null>; value: string } | null>(null);

export interface QrCodeProps extends Omit<React.ComponentProps<"figure">, "children"> {
  value: string;
  size?: number;
  level?: QrLevel;
  margin?: number;
  label?: string;
  logo?: React.ReactNode;
  logoSize?: number;
  children?: React.ReactNode;
}

function QrCode({
  value,
  size = 176,
  level,
  margin = 4,
  label,
  logo,
  logoSize = 0.22,
  className,
  style,
  children,
  ...props
}: QrCodeProps) {
  const svg = React.useRef<SVGSVGElement>(null);
  const ecc = level ?? (logo ? "H" : "M");
  const hasLogo = Boolean(logo);
  const { modules, d, clear } = React.useMemo(() => {
    const plain = encode(value, { ecc, border: 0 }).size;
    // Same parity as the grid, so the cleared square sits on its centre.
    const clear = hasLogo ? Math.round((plain * logoSize) / 2) * 2 + (plain % 2) : 0;
    return { ...qrPath(value, ecc, clear), modules: plain, clear };
  }, [value, ecc, hasLogo, logoSize]);
  const box = modules + margin * 2;

  return (
    <QrCodeContext.Provider value={{ svg, value }}>
      <figure
        data-slot="qr-code"
        className={cn("inline-flex flex-col items-center gap-3", className)}
        style={style}
        {...props}
      >
        <div
          data-slot="qr-code-plate"
          className="relative overflow-hidden rounded-(--card-radius) bg-background text-foreground"
          style={{ width: size, height: size }}
        >
          <svg
            ref={svg}
            role="img"
            aria-label={label ?? value}
            viewBox={`${-margin} ${-margin} ${box} ${box}`}
            width={size}
            height={size}
            shapeRendering="crispEdges"
            data-slot="qr-code-svg"
            className="block"
          >
            <rect x={-margin} y={-margin} width={box} height={box} fill="transparent" data-qr-plate="" />
            <path d={d} fill="currentColor" />
          </svg>
          {logo ? (
            <div
              data-slot="qr-code-logo"
              className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center [&>img]:size-full [&>svg]:size-full"
              style={{ width: (size * clear) / box, height: (size * clear) / box }}
            >
              {logo}
            </div>
          ) : null}
        </div>
        {children}
      </figure>
    </QrCodeContext.Provider>
  );
}

/** The SVG with its theme colours written in, standalone. */
function standalone(svg: SVGSVGElement): string {
  const plate = svg.parentElement ? getComputedStyle(svg.parentElement) : null;
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.querySelector("[data-qr-plate]")?.setAttribute("fill", plate?.backgroundColor ?? "white");
  copy.querySelector("path")?.setAttribute("fill", plate?.color ?? "black");
  return new XMLSerializer().serializeToString(copy);
}

async function toPng(svgText: string, px: number): Promise<Blob | null> {
  const url = URL.createObjectURL(new Blob([svgText], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = px;
    canvas.height = px;
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.imageSmoothingEnabled = false;
    context.drawImage(image, 0, 0, px, px);
    return await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Saves the code as a file. Inside `<QrCode>`. */
function QrCodeDownload({
  format = "png",
  filename = "qr-code",
  scale = 4,
  asChild = false,
  onClick,
  children,
  ...props
}: React.ComponentProps<typeof Button> & {
  format?: "svg" | "png";
  filename?: string;
  /** PNG pixels per CSS pixel. */
  scale?: number;
  asChild?: boolean;
}) {
  const context = React.useContext(QrCodeContext);
  const save = async () => {
    const svg = context?.svg.current;
    if (!svg) return;
    const text = standalone(svg);
    const blob =
      format === "svg"
        ? new Blob([text], { type: "image/svg+xml" })
        : await toPng(text, svg.width.baseVal.value * scale);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${filename}.${format}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };
  const Comp = asChild ? Slot.Root : Button;
  return (
    <Comp
      data-slot="qr-code-download"
      {...(asChild ? {} : { variant: "outline" as const, size: "sm" as const })}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (!event.defaultPrevented) void save();
      }}
      {...props}
    >
      {children ?? (
        <>
          <Download aria-hidden />
          Download {format.toUpperCase()}
        </>
      )}
    </Comp>
  );
}

export { QrCode, QrCodeDownload, qrPath };
