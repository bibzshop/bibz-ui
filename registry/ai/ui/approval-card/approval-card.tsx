"use client";

/**
 * Approval card — the prompt that asks a person to decide on something an agent wants to do (run a
 * tool, apply a plan, answer a question), guarded against misclicks. Copied from Maestro
 * (`packages/ui/src/guardians/decision-card.tsx`), detached from its contract, i18n and RPC.
 *
 * The guard: the buttons accept nothing for `armDelayMs` (a bar fills meanwhile); the card re-arms
 * when its content changes or the window comes back to the front; a click only counts when a
 * trusted pointer press born after arming precedes it; a key only counts when it was pressed after
 * arming and is not an auto-repeat; it resolves once.
 *
 *   <ApprovalCard options={permissionOptions} onResolve={({ optionId }) => answer(optionId)}>
 *     <ApprovalCardHeader><ApprovalCardEyebrow>Permission</ApprovalCardEyebrow><ApprovalCardArmIndicator /></ApprovalCardHeader>
 *     <ApprovalCardTitle>Run a command</ApprovalCardTitle>
 *     <ApprovalCardContent>…</ApprovalCardContent>
 *     <ApprovalCardActions />
 *   </ApprovalCard>
 *
 * Props: `options` ({ id, label, tone: primary | neutral | danger, shortcut? }), `onResolve`,
 * `armDelayMs` (800), `pointerOnly` (ignore the keyboard entirely, Maestro's strict mode),
 * `shortcutScope` ("card" | "document" | "none"), `disabled`, `labels`.
 * Parts: ApprovalCardHeader, ApprovalCardEyebrow, ApprovalCardArmIndicator, ApprovalCardTitle,
 * ApprovalCardContent, ApprovalCardActions, ApprovalCardOption, ApprovalCardHint.
 * Ready-made bodies: `approval-variants.tsx`; several pending decisions: `approval-stack.tsx`.
 */
import { Slot } from "radix-ui";
import type * as React from "react";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";

import {
  DEFAULT_ARM_DELAY_MS,
  isEditableTarget,
  isTrustedEvent,
  MAX_CLICK_SPAN_MS,
  POINTER_TYPES,
} from "@/registry/ai/ui/approval-card/gesture";
import { Button } from "@/registry/base/ui/button";
import { Kbd } from "@/registry/base/ui/kbd";
import { cn } from "@/registry/core/lib/utils";

export type ApprovalTone = "primary" | "neutral" | "danger";

export interface ApprovalOption {
  id: string;
  label: string;
  /** primary: filled (allow); neutral: outlined (allow always, keep planning); danger: outlined in the destructive ink (deny). */
  tone?: ApprovalTone;
  /** One key that picks this option once armed (e.g. "y"). */
  shortcut?: string;
}

export interface ApprovalResolution {
  optionId: string;
  /** How the answer was given. */
  via: "pointer" | "touch" | "keyboard";
  /** Time from the start of arming to the answer, never below the arm delay. */
  armedMs: number;
  /** ISO timestamp. */
  at: string;
}

export interface ApprovalCardLabels {
  arming: string;
  armed: string;
  resolved: string;
  hint: string;
  pointerOnlyHint: string;
}

const defaultLabels: ApprovalCardLabels = {
  arming: "Read first…",
  armed: "Ready",
  resolved: "Answered",
  hint: "The buttons unlock after a moment, so a stray click or key cannot answer.",
  pointerOnlyHint: "Answer with the pointer: the keyboard cannot answer this card.",
};

/** The usual answers to a tool permission. */
export const permissionOptions: ApprovalOption[] = [
  { id: "deny", label: "Deny", tone: "danger", shortcut: "n" },
  { id: "allow-always", label: "Always allow", tone: "neutral", shortcut: "a" },
  { id: "allow", label: "Allow once", tone: "primary", shortcut: "y" },
];

interface ApprovalCardContextValue {
  armed: boolean;
  resolved: boolean;
  usable: boolean;
  epoch: number;
  barStarted: boolean;
  armDelayMs: number;
  options: readonly ApprovalOption[];
  pointerOnly: boolean;
  labels: ApprovalCardLabels;
  titleId: string;
  contentRef: React.RefObject<HTMLDivElement | null>;
  checkContent: () => void;
  optionHandlers: (optionId: string) => {
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => void;
    onMouseDown: (event: React.MouseEvent<HTMLButtonElement>) => void;
    onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => void;
    onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  };
}

const ApprovalCardContext = createContext<ApprovalCardContextValue | null>(null);

export function useApprovalCard() {
  const ctx = useContext(ApprovalCardContext);
  if (!ctx) throw new Error("ApprovalCard parts must be used inside <ApprovalCard>.");
  return ctx;
}

interface PressRecord {
  kind: "pointer" | "touch" | "keyboard";
  trusted: boolean;
  repeat: boolean;
  at: number;
}

export interface ApprovalCardProps extends Omit<React.ComponentProps<"section">, "onKeyDown"> {
  options: readonly ApprovalOption[];
  onResolve: (resolution: ApprovalResolution) => void;
  /** Time before the buttons accept an answer, in ms. */
  armDelayMs?: number;
  /** Ignore the keyboard entirely: only a pointer can answer (Enter and Space do nothing). */
  pointerOnly?: boolean;
  /** Where option shortcuts listen: inside the card, on the whole document (outside text fields), or nowhere. */
  shortcutScope?: "card" | "document" | "none";
  /** Never arms (e.g. while the answer cannot be sent). */
  disabled?: boolean;
  labels?: Partial<ApprovalCardLabels>;
  asChild?: boolean;
  onKeyDown?: React.KeyboardEventHandler<HTMLElement>;
}

function ApprovalCard({
  options,
  onResolve,
  armDelayMs = DEFAULT_ARM_DELAY_MS,
  pointerOnly = false,
  shortcutScope = "card",
  disabled = false,
  labels: labelsProp,
  asChild = false,
  className,
  onKeyDown,
  children,
  ...props
}: ApprovalCardProps) {
  const labels = useMemo(() => ({ ...defaultLabels, ...labelsProp }), [labelsProp]);
  const delay = Math.max(0, armDelayMs);
  const titleId = useId();
  const rootRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [armed, setArmed] = useState(false);
  const [resolved, setResolved] = useState(false);
  // Changes at every re-arm: restarts the timer and the bar.
  const [epoch, setEpoch] = useState(0);
  const [barStartedFor, setBarStartedFor] = useState(-1);

  // Synchronous truth read by the handlers (React state may be one render late).
  const armedAtRef = useRef<number | null>(null);
  const armStartRef = useRef(0);
  const resolvedRef = useRef(false);
  const pressRef = useRef<PressRecord | null>(null);
  const onResolveRef = useRef(onResolve);
  onResolveRef.current = onResolve;

  const rearm = useCallback(() => {
    armedAtRef.current = null;
    setArmed(false);
    setEpoch((n) => n + 1);
  }, []);

  // The arm timer.
  useEffect(() => {
    armedAtRef.current = null;
    armStartRef.current = performance.now();
    setArmed(false);
    const frame = requestAnimationFrame(() => setBarStartedFor(epoch));
    const timer = disabled
      ? undefined
      : window.setTimeout(() => {
          armedAtRef.current = performance.now();
          setArmed(true);
        }, delay);
    return () => {
      cancelAnimationFrame(frame);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [delay, epoch, disabled]);

  // Re-arm when the title, the content or the options change (the content is compared by its
  // rendered text, including when it changes by itself while streaming).
  const optionsKey = options.map((o) => `${o.id}\u0000${o.label}\u0000${o.tone ?? ""}`).join("\u0001");
  const signatureRef = useRef<string | null>(null);
  const checkContent = useCallback(() => {
    const title = rootRef.current?.querySelector(`[id="${CSS.escape(titleId)}"]`)?.textContent ?? "";
    const signature = `${title}\u0002${contentRef.current?.textContent ?? ""}\u0002${optionsKey}`;
    if (signatureRef.current === null) {
      signatureRef.current = signature;
    } else if (signatureRef.current !== signature) {
      signatureRef.current = signature;
      resolvedRef.current = false;
      setResolved(false);
      rearm();
    }
  }, [optionsKey, rearm, titleId]);
  useEffect(() => {
    checkContent();
    const node = rootRef.current;
    if (!node) return;
    const observer = new MutationObserver(checkContent);
    observer.observe(node, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, [checkContent]);

  // Re-arm when the window comes back: the click that gives focus back to the window answers nothing.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "visible") rearm();
      else {
        armedAtRef.current = null;
        setArmed(false);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", rearm);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", rearm);
    };
  }, [rearm]);

  const finish = useCallback(
    (optionId: string, kind: PressRecord["kind"]) => {
      resolvedRef.current = true;
      setResolved(true);
      const now = performance.now();
      onResolveRef.current({
        optionId,
        via: kind,
        armedMs: Math.max(Math.round(now - armStartRef.current), delay),
        at: new Date().toISOString(),
      });
    },
    [delay],
  );

  /** A press born after arming, trusted, and not a held key repeating. */
  const pressCounts = useCallback((press: PressRecord | null, now: number) => {
    const armedAt = armedAtRef.current;
    if (armedAt === null || resolvedRef.current || !press) return false;
    if (!press.trusted || press.repeat) return false;
    if (press.at < armedAt) return false;
    return now - press.at <= MAX_CLICK_SPAN_MS;
  }, []);

  const optionHandlers = useCallback(
    (optionId: string) => ({
      onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
        if (!POINTER_TYPES.includes(event.pointerType)) return;
        pressRef.current = {
          kind: event.pointerType === "touch" ? "touch" : "pointer",
          trusted: isTrustedEvent(event.nativeEvent),
          repeat: false,
          at: performance.now(),
        };
      },
      // Never steal the focus from where the person is typing.
      onMouseDown: (event: React.MouseEvent<HTMLButtonElement>) => event.preventDefault(),
      onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        if (pointerOnly) {
          event.preventDefault();
          return;
        }
        pressRef.current = {
          kind: "keyboard",
          trusted: isTrustedEvent(event.nativeEvent),
          repeat: event.repeat,
          at: performance.now(),
        };
      },
      onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
        const press = pressRef.current;
        pressRef.current = null;
        const now = performance.now();
        if (!isTrustedEvent(event.nativeEvent)) return;
        // A pointer click counts its presses (`detail` > 0); a key-made click has 0.
        const fromKeyboard = event.detail === 0;
        if (fromKeyboard !== (press?.kind === "keyboard")) return;
        if (fromKeyboard && pointerOnly) return;
        if (!pressCounts(press, now) || !press) return;
        finish(optionId, press.kind);
      },
    }),
    [finish, pointerOnly, pressCounts],
  );

  // Option shortcuts: one plain key, pressed after arming, not repeating, outside text fields.
  useEffect(() => {
    if (pointerOnly || shortcutScope === "none") return;
    const byKey = new Map(options.filter((o) => o.shortcut).map((o) => [o.shortcut?.toLowerCase() ?? "", o.id]));
    if (byKey.size === 0) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      const optionId = byKey.get(event.key.toLowerCase());
      if (!optionId || isEditableTarget(event.target)) return;
      if (shortcutScope === "card" && !rootRef.current?.contains(event.target as Node)) return;
      const press: PressRecord = {
        kind: "keyboard",
        trusted: isTrustedEvent(event),
        repeat: event.repeat,
        at: performance.now(),
      };
      if (!pressCounts(press, press.at)) return;
      event.preventDefault();
      finish(optionId, "keyboard");
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [options, pointerOnly, shortcutScope, pressCounts, finish]);

  const value = useMemo<ApprovalCardContextValue>(
    () => ({
      armed,
      resolved,
      usable: armed && !resolved,
      epoch,
      barStarted: barStartedFor === epoch || armed,
      armDelayMs: delay,
      options,
      pointerOnly,
      labels,
      titleId,
      contentRef,
      checkContent,
      optionHandlers,
    }),
    [armed, resolved, epoch, barStartedFor, delay, options, pointerOnly, labels, titleId, checkContent, optionHandlers],
  );

  const Comp = asChild ? Slot.Root : "section";
  return (
    <ApprovalCardContext.Provider value={value}>
      <Comp
        ref={rootRef}
        data-slot="approval-card"
        data-armed={armed}
        data-resolved={resolved}
        aria-labelledby={titleId}
        className={cn(
          "grid gap-3 rounded-(--card-radius) border border-line bg-card p-4 text-card-foreground shadow-(--card-shadow) surface-card",
          className,
        )}
        onKeyDown={(event: React.KeyboardEvent<HTMLElement>) => {
          onKeyDown?.(event);
          // In strict mode, Enter and Space never reach an option, even one with the focus.
          if (pointerOnly && (event.key === "Enter" || event.key === " ")) {
            const target = event.target as HTMLElement;
            if (target.closest('[data-slot="approval-card-option"]')) event.preventDefault();
          }
        }}
        {...props}
      >
        {children}
      </Comp>
    </ApprovalCardContext.Provider>
  );
}

function ApprovalCardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="approval-card-header"
      className={cn("flex min-w-0 items-center gap-2 text-muted-foreground text-xs", className)}
      {...props}
    />
  );
}

/** The small label above the title ("Permission", "Plan", "Question"), with a waiting dot. */
function ApprovalCardEyebrow({ className, children, ...props }: React.ComponentProps<"span">) {
  const { resolved } = useApprovalCard();
  return (
    <span
      data-slot="approval-card-eyebrow"
      className={cn("flex min-w-0 items-center gap-2 font-medium text-warning-ink", className)}
      {...props}
    >
      <span
        aria-hidden
        className={cn(
          "size-2 shrink-0 rounded-full bg-warning",
          resolved ? "bg-muted-foreground" : "animate-pulse motion-reduced:animate-none",
        )}
      />
      <span className="truncate">{children}</span>
    </span>
  );
}

/** "Read first…" with a bar that fills over the arm delay, then "Ready". */
function ApprovalCardArmIndicator({ className, ...props }: React.ComponentProps<"span">) {
  const { armed, resolved, epoch, barStarted, armDelayMs, labels } = useApprovalCard();
  return (
    <span
      data-slot="approval-card-arm-indicator"
      className={cn("ml-auto flex shrink-0 items-center gap-2", className)}
      {...props}
    >
      <span aria-live="polite">{resolved ? labels.resolved : armed ? labels.armed : labels.arming}</span>
      <span aria-hidden className="relative block h-0.5 w-12 overflow-hidden rounded-full bg-line-strong">
        <span
          key={epoch}
          style={{ transitionDuration: `${armDelayMs}ms` }}
          className={cn(
            "absolute inset-0 origin-left bg-muted-foreground transition-transform ease-linear motion-reduced:transition-none",
            barStarted ? "scale-x-100" : "scale-x-0",
          )}
        />
      </span>
    </span>
  );
}

function ApprovalCardTitle({ className, ...props }: React.ComponentProps<"div">) {
  const { titleId } = useApprovalCard();
  return (
    <div
      id={titleId}
      data-slot="approval-card-title"
      className={cn("font-semibold text-base leading-snug", className)}
      {...props}
    />
  );
}

/** The detail: what will happen. A change of its text re-arms the card. */
function ApprovalCardContent({ className, ...props }: React.ComponentProps<"div">) {
  const { contentRef } = useApprovalCard();
  return (
    <div
      ref={contentRef}
      data-slot="approval-card-content"
      className={cn("grid min-w-0 gap-2 text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

/** The answer buttons; renders the card's options unless given children. */
function ApprovalCardActions({ className, children, ...props }: React.ComponentProps<"div">) {
  const { options } = useApprovalCard();
  return (
    <div
      data-slot="approval-card-actions"
      className={cn("flex flex-wrap items-center justify-end gap-2", className)}
      {...props}
    >
      {children ?? options.map((option) => <ApprovalCardOption key={option.id} option={option} />)}
    </div>
  );
}

const toneVariant = { primary: "default", neutral: "outline", danger: "outline" } as const;

export interface ApprovalCardOptionProps extends Omit<React.ComponentProps<typeof Button>, "onClick"> {
  option: ApprovalOption;
  /** Show the shortcut key next to the label. */
  showShortcut?: boolean;
}

/** One answer. Guarded: it does nothing until armed, and only on a real press. */
function ApprovalCardOption({ option, showShortcut = true, className, children, ...props }: ApprovalCardOptionProps) {
  const { usable, pointerOnly, optionHandlers } = useApprovalCard();
  const tone = option.tone ?? "neutral";
  const handlers = optionHandlers(option.id);
  return (
    <Button
      type="button"
      size="sm"
      variant={toneVariant[tone]}
      data-slot="approval-card-option"
      data-option-id={option.id}
      data-tone={tone}
      aria-disabled={!usable}
      aria-keyshortcuts={!pointerOnly && option.shortcut ? option.shortcut : undefined}
      className={cn(
        "select-none",
        tone === "primary" && "px-5",
        tone === "danger" && "text-destructive hover:bg-destructive/10 hover:text-destructive",
        !usable && "cursor-not-allowed opacity-50",
        className,
      )}
      {...props}
      {...handlers}
    >
      {children ?? option.label}
      {showShortcut && option.shortcut && !pointerOnly ? (
        <Kbd
          className={cn("ml-0.5 uppercase", tone === "primary" && "bg-primary-foreground/15 text-primary-foreground")}
        >
          {option.shortcut}
        </Kbd>
      ) : null}
    </Button>
  );
}

/** A quiet line saying why the buttons wait. */
function ApprovalCardHint({ className, children, ...props }: React.ComponentProps<"p">) {
  const { labels, pointerOnly } = useApprovalCard();
  return (
    <p data-slot="approval-card-hint" className={cn("text-subtle-foreground text-xs", className)} {...props}>
      {children ?? (pointerOnly ? labels.pointerOnlyHint : labels.hint)}
    </p>
  );
}

export {
  ApprovalCard,
  ApprovalCardActions,
  ApprovalCardArmIndicator,
  ApprovalCardContent,
  ApprovalCardEyebrow,
  ApprovalCardHeader,
  ApprovalCardHint,
  ApprovalCardOption,
  ApprovalCardTitle,
};
