"use client";

/**
 * Meter — a reading within a known range (disk used, battery, a score): not a
 * task's progress (use `progress`). The bar looks like `progress`.
 * Props: `value`, `min` (0), `max` (100), `format` (`Intl.NumberFormatOptions`, or
 * a function of the value; default: the percent between min and max), `locale`,
 * `getValueLabel(value, { formatted, percent, min, max })` for screen readers,
 * `size` (sm | md | lg), `tone` (default | success | warning | destructive | info).
 * Parts: Meter, MeterLabel, MeterValue (children: `(formatted, value) => node`),
 * MeterTrack, MeterIndicator. Without children it renders the track alone.
 *
 *   <Meter value={72} max={128} format={{ style: "unit", unit: "gigabyte" }}>
 *     <MeterLabel>Storage</MeterLabel>
 *     <MeterValue />
 *     <MeterTrack><MeterIndicator /></MeterTrack>
 *   </Meter>
 *
 * UI SDK twin of `meter.tsx` (docs/primitives.md): Meter, which labels the root from
 * MeterLabel itself. The text is formatted here, so both libraries read the same.
 */
import {
  MeterIndicator as MeterIndicatorPrimitive,
  MeterLabel as MeterLabelPrimitive,
  Meter as MeterPrimitive,
  MeterTrack as MeterTrackPrimitive,
  MeterValue as MeterValuePrimitive,
} from "@ui-sdk/react/meter";
import * as React from "react";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type MeterSize = "sm" | "md" | "lg";
export type MeterTone = "default" | "success" | "warning" | "destructive" | "info";
export type MeterFormat = Intl.NumberFormatOptions | ((value: number) => string);
export interface MeterValueDetails {
  formatted: string;
  percent: number;
  min: number;
  max: number;
}

export interface MeterProps extends Omit<React.ComponentProps<"div">, "children"> {
  value: number;
  min?: number;
  max?: number;
  format?: MeterFormat;
  locale?: string;
  /** What screen readers announce, when the formatted value says too little ("3 of 12 files"). */
  getValueLabel?: (value: number, details: MeterValueDetails) => string;
  size?: MeterSize;
  tone?: MeterTone;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  children?: React.ReactNode;
}

const METER_SIZE_CLASS: Record<MeterSize, string> = {
  sm: "h-[calc(var(--progress-size)*0.625)]",
  md: "h-(--progress-size)",
  lg: "h-[calc(var(--progress-size)*1.5)]",
};

const METER_TRACK_TONE: Record<MeterTone, string> = {
  default: "bg-primary/20",
  success: "bg-success/20",
  warning: "bg-warning/25",
  destructive: "bg-destructive/20",
  info: "bg-info/20",
};

const METER_FILL_TONE: Record<MeterTone, string> = {
  default: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  destructive: "bg-destructive",
  info: "bg-info",
};

/** The reading: where the value sits (0–100) and its text. A percent format reads the position, any other the value. */
function meterReading(value: number, min: number, max: number, format?: MeterFormat, locale?: string) {
  const clamped = Math.min(max, Math.max(min, value));
  const percent = max > min ? ((clamped - min) / (max - min)) * 100 : 0;
  let formatted: string;
  if (typeof format === "function") formatted = format(value);
  else if (!format || format.style === "percent")
    formatted = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0, ...format }).format(
      percent / 100,
    );
  else formatted = new Intl.NumberFormat(locale, format).format(value);
  return { clamped, percent, formatted };
}

const MeterContext = React.createContext<{
  value: number;
  percent: number;
  formatted: string;
  size: MeterSize;
  tone: MeterTone;
}>({
  value: 0,
  percent: 0,
  formatted: "",
  size: "md",
  tone: "default",
});

function Meter({
  value,
  min = 0,
  max = 100,
  format,
  locale,
  getValueLabel,
  size = "md",
  tone = "default",
  effect,
  className,
  children,
  ...props
}: MeterProps) {
  const { percent, formatted } = meterReading(value, min, max, format, locale);
  const valueText = getValueLabel ? getValueLabel(value, { formatted, percent, min, max }) : formatted;
  return (
    <MeterContext.Provider value={{ value, percent, formatted, size, tone }}>
      <MeterPrimitive
        value={value}
        min={min}
        max={max}
        locale={locale}
        format={() => formatted}
        getValueLabel={() => valueText}
        data-size={size}
        data-tone={tone}
        {...effectProps(effect)}
        className={cn(
          "grid w-full grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 text-sm",
          effectClass(effect),
          className,
        )}
        {...props}
      >
        {children ?? (
          <MeterTrack>
            <MeterIndicator />
          </MeterTrack>
        )}
      </MeterPrimitive>
    </MeterContext.Provider>
  );
}

function MeterLabel({ className, ...props }: React.ComponentProps<"span">) {
  return <MeterLabelPrimitive className={cn("col-start-1 font-medium text-foreground", className)} {...props} />;
}

function MeterValue({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"span">, "children"> & {
  children?: React.ReactNode | ((formatted: string, value: number) => React.ReactNode);
}) {
  const { formatted, value } = React.useContext(MeterContext);
  return (
    <MeterValuePrimitive
      aria-hidden
      className={cn("col-start-2 justify-self-end font-mono text-xs text-muted-foreground tabular-nums", className)}
      {...props}
    >
      {typeof children === "function" ? children(formatted, value) : (children ?? formatted)}
    </MeterValuePrimitive>
  );
}

function MeterTrack({ className, ...props }: React.ComponentProps<"div">) {
  const { size, tone } = React.useContext(MeterContext);
  return (
    <MeterTrackPrimitive
      className={cn(
        "relative col-span-full w-full overflow-hidden rounded-(--progress-radius) border-(length:--progress-line-width) border-(--progress-line) shadow-(--progress-shadow) transition-colors duration-fast ease-standard",
        METER_SIZE_CLASS[size],
        METER_TRACK_TONE[tone],
        className,
      )}
      {...props}
    />
  );
}

function MeterIndicator({ className, style, ...props }: React.ComponentProps<"div">) {
  const { percent, tone } = React.useContext(MeterContext);
  const gauge = {
    "--progress-at": `${percent}%`,
    clipPath: `inset(0 ${100 - percent}% 0 0 round var(--progress-radius))`,
    ...style,
  } as React.CSSProperties;
  return (
    <MeterIndicatorPrimitive
      className={cn(
        // Uncovered up to the value, as `progress`: what it is drawn with never slides.
        "h-full w-full rounded-(--progress-radius) bg-[image:var(--progress-sheen)] [mask-image:var(--progress-mask)] transition-[clip-path,background-color] duration-slow ease-enter motion-reduced:transition-none",
        METER_FILL_TONE[tone],
        className,
      )}
      // The primitive sizes it to the value; the clip already does that, so its own style is dropped.
      render={(indicatorProps) => <div {...indicatorProps} style={gauge} />}
      {...props}
    />
  );
}

export { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue };
