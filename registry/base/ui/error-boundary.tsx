"use client";

/**
 * ErrorBoundary — keeps a render error inside the part that threw: that part
 * shows a fallback (built on `empty`: a message, the details in a disclosure,
 * "Try again") and the rest of the page goes on. Retry remounts the children;
 * a change in `resetKeys` (the route, the record shown) clears the error too.
 *
 * Props: `fallback` (a node, or `({ error, reset }) => node`; default
 * `<ErrorFallback>`), `resetKeys` (array compared item by item), `onError(error,
 * info)` (report it), `onReset()`, `labels` (for the default fallback).
 *
 * Parts: ErrorBoundary, ErrorFallback (`error`, `onRetry`, `title`,
 * `description`, `details` (default true), `labels`), ErrorFallbackDetails,
 * `useErrorBoundary()` (`showBoundary(error)`: send an async error, from an
 * effect or a handler, to the nearest boundary).
 *
 *   <ErrorBoundary resetKeys={[viewId]} onError={report}><View /></ErrorBoundary>
 *
 * From Maestro (`lib/error-boundary.tsx`: reset key, remount on retry, log in
 * `componentDidCatch`; `app/error-boundary.tsx` and `view-fallback.tsx`: the
 * fallback, `role="alert"`). Its origins, i18n and shell frame removed.
 */
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/registry/base/ui/empty";
import { ChevronRight, CircleAlert, RotateCcw } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

const DEFAULT_LABELS = {
  title: "Something went wrong",
  description: "This part of the page failed to load. The rest still works.",
  retry: "Try again",
  details: "Details",
};
export type ErrorFallbackLabels = typeof DEFAULT_LABELS;

export interface ErrorFallbackRenderProps {
  error: unknown;
  reset(): void;
}

export interface ErrorBoundaryProps {
  children?: React.ReactNode;
  fallback?: React.ReactNode | ((props: ErrorFallbackRenderProps) => React.ReactNode);
  resetKeys?: readonly unknown[];
  onError?(error: unknown, info: React.ErrorInfo): void;
  onReset?(): void;
  labels?: Partial<ErrorFallbackLabels>;
}

interface BoundaryState {
  error: unknown;
  failed: boolean;
  resetKeys: readonly unknown[] | undefined;
  /** Bumped by `reset`: remounts the children from scratch. */
  attempt: number;
}

const changed = (a: readonly unknown[] = [], b: readonly unknown[] = []) =>
  a.length !== b.length || a.some((item, i) => !Object.is(item, b[i]));

class ErrorBoundary extends React.Component<ErrorBoundaryProps, BoundaryState> {
  override state: BoundaryState = { error: undefined, failed: false, resetKeys: this.props.resetKeys, attempt: 0 };

  static getDerivedStateFromError(error: unknown): Partial<BoundaryState> {
    return { error, failed: true };
  }

  static getDerivedStateFromProps(props: ErrorBoundaryProps, state: BoundaryState): Partial<BoundaryState> | null {
    // Another target: the previous one's error does not concern it.
    if (changed(props.resetKeys, state.resetKeys)) {
      return { resetKeys: props.resetKeys, error: undefined, failed: false };
    }
    return null;
  }

  override componentDidCatch(error: unknown, info: React.ErrorInfo): void {
    this.props.onError?.(error, info);
  }

  private readonly reset = (): void => {
    this.props.onReset?.();
    this.setState((state) => ({ error: undefined, failed: false, attempt: state.attempt + 1 }));
  };

  override render(): React.ReactNode {
    if (this.state.failed) {
      const { fallback, labels } = this.props;
      const props = { error: this.state.error, reset: this.reset };
      if (typeof fallback === "function") return fallback(props);
      if (fallback !== undefined) return fallback;
      return <ErrorFallback error={props.error} onRetry={props.reset} labels={labels} />;
    }
    return <React.Fragment key={this.state.attempt}>{this.props.children}</React.Fragment>;
  }
}

const messageOf = (error: unknown) =>
  error instanceof Error ? `${error.name}: ${error.message}` : typeof error === "string" ? error : String(error);

/** The error's message and stack, in a disclosure. */
function ErrorFallbackDetails({
  error,
  label = DEFAULT_LABELS.details,
  className,
  ...props
}: React.ComponentProps<"details"> & { error: unknown; label?: React.ReactNode }) {
  const stack = error instanceof Error ? error.stack : undefined;
  return (
    <details
      data-slot="error-fallback-details"
      className={cn("group/details flex w-full flex-col items-center text-xs", className)}
      {...props}
    >
      <summary className="relative mx-auto flex w-fit cursor-pointer list-none items-center gap-1 rounded-(--button-radius) px-1.5 py-0.5 text-muted-foreground outline-none after:absolute after:-inset-1.5 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <ChevronRight
          aria-hidden
          className="size-3.5 transition-[rotate] duration-(--nerve-release) ease-(--nerve-ease-release) group-open/details:rotate-90 motion-reduced:transition-none"
        />
        {label}
      </summary>
      <pre
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll container needs the keyboard
        tabIndex={0}
        className="animate-enter mt-2 max-h-40 w-full overflow-auto rounded-(--field-radius) border border-line-subtle bg-surface-sunken p-3 text-left font-mono text-2xs leading-relaxed break-words whitespace-pre-wrap text-muted-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        {stack ?? messageOf(error)}
      </pre>
    </details>
  );
}

/** The default fallback, on `empty`; usable on its own (a failed query, a lazy chunk that did not load). */
function ErrorFallback({
  error,
  onRetry,
  title,
  description,
  details = true,
  labels: labelsProp,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"div">, "title"> & {
  error?: unknown;
  onRetry?(): void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  details?: boolean;
  labels?: Partial<ErrorFallbackLabels>;
}) {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  return (
    <Empty role="alert" variant="card" size="sm" data-slot="error-fallback" className={className} {...props}>
      <EmptyHeader>
        <EmptyMedia variant="icon" className="text-destructive">
          <CircleAlert />
        </EmptyMedia>
        <EmptyTitle>{title ?? labels.title}</EmptyTitle>
        <EmptyDescription>{description ?? labels.description}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        {onRetry ? (
          <Button variant="outline" size="sm" data-slot="error-fallback-retry" onClick={onRetry}>
            <RotateCcw />
            {labels.retry}
          </Button>
        ) : null}
        {children}
        {details && error !== undefined ? <ErrorFallbackDetails error={error} label={labels.details} /> : null}
      </EmptyContent>
    </Empty>
  );
}

/** `showBoundary(error)` hands an error from an effect or a handler to the nearest boundary. */
function useErrorBoundary() {
  const [error, setError] = React.useState<{ value: unknown } | null>(null);
  if (error) throw error.value;
  return { showBoundary: React.useCallback((value: unknown) => setError({ value }), []) };
}

export { ErrorBoundary, ErrorFallback, ErrorFallbackDetails, useErrorBoundary };
