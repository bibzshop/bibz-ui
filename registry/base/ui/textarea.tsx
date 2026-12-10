"use client";

/**
 * Textarea — a multi-line text field with size presets, optional auto-resize, character counter, and material effects.
 * Props: `size` (sm | md | lg), `autoResize`, `showCount`, `effect`, plus native `<textarea>` props.
 */
import * as React from "react";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type TextareaSize = "sm" | "md" | "lg";

const TEXTAREA_SIZE_CLASS: Record<TextareaSize, string> = {
  sm: "min-h-14 px-2.5 py-1.5 text-xs",
  md: "min-h-16 px-3 py-2 text-base md:text-sm",
  lg: "min-h-24 px-3.5 py-2.5 text-base",
};

export interface TextareaProps extends React.ComponentProps<"textarea"> {
  /** Field padding & text scale (`sm` | `md` | `lg`). Defaults to `md`. */
  size?: TextareaSize;
  /** Automatically grows height to fit content. Defaults to `true`. */
  autoResize?: boolean;
  /** Displays a tabular character counter (shows `length / maxLength` when `maxLength` is set). */
  showCount?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function Textarea({
  className,
  size = "md",
  autoResize = true,
  showCount = false,
  effect,
  value,
  defaultValue,
  maxLength,
  onChange,
  ref,
  ...props
}: TextareaProps) {
  const innerRef = React.useRef<HTMLTextAreaElement | null>(null);
  const [uncontrolledLength, setUncontrolledLength] = React.useState(() =>
    typeof defaultValue === "string" ? defaultValue.length : String(defaultValue ?? "").length,
  );

  const length = value !== undefined ? String(value).length : uncontrolledLength;
  const nearLimit = maxLength !== undefined && length >= maxLength;

  const setRefs = React.useCallback(
    (node: HTMLTextAreaElement | null) => {
      innerRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  const syncHeight = React.useCallback(() => {
    const el = innerRef.current;
    if (!el || !autoResize) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [autoResize]);

  React.useLayoutEffect(() => {
    if (autoResize && value !== undefined) syncHeight();
  }, [autoResize, value, syncHeight]);

  const handleChange: React.ChangeEventHandler<HTMLTextAreaElement> = (event) => {
    if (value === undefined) setUncontrolledLength(event.target.value.length);
    if (autoResize) syncHeight();
    onChange?.(event);
  };

  const field = (
    <textarea
      ref={setRefs}
      data-slot="textarea"
      data-size={size}
      value={value}
      defaultValue={defaultValue}
      maxLength={maxLength}
      onChange={handleChange}
      {...effectProps(effect)}
      className={cn(
        "flex w-full rounded-(--field-radius) border border-input bg-field shadow-(--field-shadow) transition-[border-color,color,box-shadow,background-color] duration-fast ease-standard outline-none placeholder:text-muted-foreground hover:border-line-strong focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
        autoResize && "field-sizing-content resize-none",
        TEXTAREA_SIZE_CLASS[size],
        effectClass(effect),
        !showCount && className,
      )}
      {...props}
    />
  );

  if (!showCount) return field;

  return (
    <div data-slot="textarea-wrapper" className={cn("flex w-full flex-col gap-1.5", className)}>
      {field}
      <div
        data-slot="textarea-count"
        aria-live="polite"
        className={cn(
          "self-end font-mono text-xs tabular-nums",
          nearLimit ? "text-destructive" : "text-muted-foreground",
        )}
      >
        {maxLength !== undefined ? `${length} / ${maxLength}` : length}
      </div>
    </div>
  );
}

export { Textarea };
