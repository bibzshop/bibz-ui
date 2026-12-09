/**
 * ActionLoader — a small animated glyph that says what an agent is doing, with an optional
 * shimmering label: think, tool, write, search, success, error. Several designs per action.
 *
 *   <ActionLoader action="tool" variant="dither" label="Reading 3 files" />
 *
 * Props: `action`, `variant`, `size` (`sm` 16 | `default` 20 | `lg` 32 px), `label` (shimmers
 * while the action runs; static for success and error), `tone` (`auto` follows the action).
 * Decorative glyph: the label speaks. OS reduced motion: a still frame.
 */
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";

export const LOADER_ACTIONS = ["think", "tool", "write", "search", "success", "error"] as const;
export type LoaderAction = (typeof LOADER_ACTIONS)[number];

export const LOADER_VARIANTS = ["dots", "dither", "pixel", "orbit", "bar", "glyph"] as const;
export type LoaderVariant = (typeof LOADER_VARIANTS)[number];

export type LoaderSize = "sm" | "default" | "lg";

export interface ActionLoaderProps extends Omit<React.ComponentProps<"span">, "children"> {
  action?: LoaderAction;
  variant?: LoaderVariant;
  size?: LoaderSize;
  label?: React.ReactNode;
  tone?: "auto" | "muted" | "primary";
}

// Placeholder until the real glyphs land: the public API above is the contract.
export function ActionLoader({
  action = "think",
  variant = "dots",
  size = "default",
  label,
  tone = "auto",
  className,
  ...props
}: ActionLoaderProps) {
  return (
    <span
      data-slot="action-loader"
      data-action={action}
      data-variant={variant}
      data-size={size}
      data-tone={tone}
      className={cn("inline-flex items-center gap-2", className)}
      {...props}
    >
      <span aria-hidden className="size-2 animate-pulse rounded-full bg-current" />
      {label ? <span data-slot="action-loader-label">{label}</span> : null}
    </span>
  );
}
