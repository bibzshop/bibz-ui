"use client";

/**
 * QrCode — a QR code drawn as one SVG path (`uqr` computes the module matrix),
 * in the theme's own pair, always dark on light: in a dark theme the plate is
 * the text colour and the modules are the page's, because a code that does not
 * scan is a picture of a code.
 *
 * Props: `value`, `size` (px, default 176), `level` (`L` | `M` | `Q` | `H`;
 * default `M`, `H` when there is a logo), `margin` (quiet zone in modules,
 * default 4), `label` (accessible name, default the value), `logo` (a node
 * centred over the code; the modules under it are cleared), `logoSize`
 * (fraction of the code, default 0.22), `live` (viewfinder frame & live
 * styling), `refreshInterval` (seconds; shows a countdown progress bar & ring
 * and invokes `onRefresh`), `onRefresh`, `scanLine` (subtle scan sweep across
 * the frame; defaults to `true` when `live` is set).
 *
 * Parts: QrCode (the figure; `children` go after the code, e.g. a download
 * button), QrCodeDownload (`format` `svg` | `png`, `filename`, `asChild`),
 * `qrPath(value, level)`. The downloaded file carries the code, not the logo.
 *
 *   <QrCode value={otpauthUri} label="Scan with your authenticator" />
 *
 * From Myne's `auth/qr-code.tsx` (one path, crisp edges, a quiet zone); the
 * fixed white plate replaced by theme tokens; level, margin, logo, download,
 * live refresh and scan sweep are extensions.
 */
import { motion } from "motion/react";
import * as React from "react";
import { encode } from "uqr";
import { Button } from "@/registry/base/ui/button";
import { Download } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { Slot } from "@/registry/core/lib/slot";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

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
  /** Enable live viewfinder framing and default scan sweep. */
  live?: boolean;
  /** Auto-refresh cadence in seconds; renders a subtle countdown indicator and invokes `onRefresh`. */
  refreshInterval?: number;
  /** Called each time `refreshInterval` completes. */
  onRefresh?: () => void;
  /** Subtle animated scan line sweeping across the QR plate. Defaults to `live`. */
  scanLine?: boolean;
  /** Material surface effect modifier applied to the QR plate. */
  effect?: EffectProp;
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
  live = false,
  refreshInterval,
  onRefresh,
  scanLine,
  effect,
  className,
  style,
  children,
  ...props
}: QrCodeProps) {
  const svg = React.useRef<SVGSVGElement>(null);
  const m = useMotionPreset();
  const ecc = level ?? (logo ? "H" : "M");
  const hasLogo = Boolean(logo);
  const { modules, d, clear } = React.useMemo(() => {
    const plain = encode(value, { ecc, border: 0 }).size;
    // Same parity as the grid, so the cleared square sits on its centre.
    const clear = hasLogo ? Math.round((plain * logoSize) / 2) * 2 + (plain % 2) : 0;
    return { ...qrPath(value, ecc, clear), modules: plain, clear };
  }, [value, ecc, hasLogo, logoSize]);
  const box = modules + margin * 2;

  const hasRefresh = typeof refreshInterval === "number" && refreshInterval > 0;
  const intervalSeconds = hasRefresh ? Math.max(1, Math.round(refreshInterval)) : 0;
  const showScan = scanLine ?? live;

  const onRefreshRef = React.useRef(onRefresh);
  onRefreshRef.current = onRefresh;

  const [remaining, setRemaining] = React.useState(intervalSeconds);
  const [cycle, setCycle] = React.useState(0);

  React.useEffect(() => {
    if (!hasRefresh || intervalSeconds <= 0) return;
    setRemaining(intervalSeconds);
    const id = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setCycle((c) => c + 1);
          onRefreshRef.current?.();
          return intervalSeconds;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [hasRefresh, intervalSeconds]);

  const progressFraction = hasRefresh && intervalSeconds > 0 ? remaining / intervalSeconds : 0;

  return (
    <QrCodeContext.Provider value={{ svg, value }}>
      <figure
        data-slot="qr-code"
        data-live={live || undefined}
        className={cn("inline-flex flex-col items-center gap-3", className)}
        style={style}
        {...props}
      >
        <div
          data-slot="qr-code-plate"
          data-fx-surface=""
          {...effectProps(effect)}
          className={cn(
            "relative overflow-hidden rounded-(--card-radius) bg-background text-foreground ring-1 ring-line dark:bg-foreground dark:text-background dark:ring-0",
            effectClass(effect),
          )}
          style={{
            width: size,
            height: size,
            // A corner never cuts into the code: it stays within what the quiet zone can give.
            borderRadius: `min(var(--card-radius), ${Math.round(((size * margin) / box) * 2.5)}px)`,
          }}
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

          {live ? (
            <div aria-hidden data-slot="qr-code-frame" className="pointer-events-none absolute inset-2.5">
              <span className="absolute top-0 left-0 size-3 border-t-2 border-l-2 border-current/70" />
              <span className="absolute top-0 right-0 size-3 border-t-2 border-r-2 border-current/70" />
              <span className="absolute bottom-0 left-0 size-3 border-b-2 border-l-2 border-current/70" />
              <span className="absolute right-0 bottom-0 size-3 border-r-2 border-b-2 border-current/70" />
            </div>
          ) : null}

          {showScan && !m.reduced ? (
            <motion.div
              aria-hidden
              data-slot="qr-code-scan-line"
              initial={{ y: -8 }}
              animate={{ y: size - 4 }}
              transition={{ duration: 2.6, repeat: Number.POSITIVE_INFINITY, repeatType: "reverse", ease: "easeInOut" }}
              className="pointer-events-none absolute inset-x-0 top-0 h-6 bg-gradient-to-b from-transparent via-current/20 to-transparent"
            >
              <span className="absolute inset-x-2 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-transparent via-current/80 to-transparent" />
            </motion.div>
          ) : null}

          {hasRefresh ? (
            <div
              aria-hidden
              data-slot="qr-code-progress"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-muted"
            >
              <motion.div
                key={`${cycle}-${intervalSeconds}`}
                initial={{ scaleX: 1 }}
                animate={{ scaleX: m.reduced ? progressFraction : 0 }}
                transition={m.reduced ? { duration: 0 } : { duration: intervalSeconds, ease: "linear" }}
                style={{ transformOrigin: "left center" }}
                className="size-full bg-primary"
              />
            </div>
          ) : null}
        </div>

        {hasRefresh ? (
          <div
            data-slot="qr-code-countdown"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums"
          >
            <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 -rotate-90 text-primary">
              <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.75" className="opacity-25" />
              <circle
                cx="8"
                cy="8"
                r="6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray={`${progressFraction} 1`}
                className="transition-[stroke-dasharray] duration-slow ease-standard motion-reduced:transition-none"
              />
            </svg>
            <span>Refreshes in {remaining}s</span>
          </div>
        ) : null}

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
  const Comp = asChild ? Slot : Button;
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
