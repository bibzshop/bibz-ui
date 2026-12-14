"use client";

/**
 * Message scroller — an agentic conversation scroll container with four behaviours:
 * turn anchoring (pins a new user prompt near the top with dynamic breathing room
 * underneath while the answer streams in), smart stream tracking (auto-follows output
 * without fighting manual scroll-up), jitter-free history prepend (restores exact
 * scroll offset when older messages load above), and a hairline jump rail with hover
 * previews (hidden in a narrow scroller, where the padding tightens too). `effect` sets the
 * floating parts' material (the page's by default). Parts: `MessageScroller`,
 * `MessageScrollerContent`, `MessageScrollerTurn`, `MessageScrollerRail`,
 * `MessageScrollerJumpButton`, `useMessageScroller`.
 */
import { AnimatePresence, motion } from "motion/react";
import type * as React from "react";
import {
  Children,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Button } from "@/registry/base/ui/button";
import { Spinner } from "@/registry/base/ui/spinner";
import { ArrowDownIcon, ArrowUpIcon } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import {
  type ComponentEffect,
  cn,
  type EffectProp,
  effectClass,
  effectProps,
  useActiveEffect,
} from "@/registry/core/lib/utils";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export type MessageScrollerTurnRole = "user" | "assistant" | "system";

export interface MessageScrollerTurnEntry {
  readonly id: string;
  readonly role: MessageScrollerTurnRole;
  readonly label?: string;
  readonly element: HTMLElement;
}

export interface MessageScrollerLabels {
  readonly region: string;
  readonly jumpToLatest: string;
  readonly streaming: string;
  readonly newMessages: (count: number) => string;
  readonly loadOlder: string;
  readonly loadingOlder: string;
  readonly rail: string;
  readonly roleUser: string;
  readonly roleAssistant: string;
  readonly roleSystem: string;
}

const defaultLabels: MessageScrollerLabels = {
  region: "Conversation",
  jumpToLatest: "Jump to latest",
  streaming: "Streaming…",
  newMessages: (count) => `${count} new`,
  loadOlder: "Load earlier messages",
  loadingOlder: "Loading earlier messages…",
  rail: "Jump to turn",
  roleUser: "You",
  roleAssistant: "Assistant",
  roleSystem: "System",
};

export interface MessageScrollerContextValue {
  readonly isAtBottom: boolean;
  readonly isTracking: boolean;
  readonly isStreaming: boolean;
  readonly activeTurnId: string | null;
  readonly highlightedTurnId: string | null;
  readonly anchoredTurnId: string | null;
  readonly spacerHeight: number;
  readonly unreadCount: number;
  readonly turns: readonly MessageScrollerTurnEntry[];
  readonly hasMore: boolean;
  readonly isLoadingOlder: boolean;
  readonly autoLoadOlder: boolean;
  readonly labels: MessageScrollerLabels;
  /** The effect in force: the `effect` prop, else the page's. */
  readonly effect: ComponentEffect;
  readonly viewportRef: React.RefObject<HTMLDivElement | null>;
  readonly innerRef: React.RefObject<HTMLDivElement | null>;
  readonly scrollToBottom: (behavior?: ScrollBehavior) => void;
  readonly scrollToTurn: (id: string, behavior?: ScrollBehavior) => void;
  readonly anchorTurn: (id: string, behavior?: ScrollBehavior) => void;
  readonly loadOlder: () => void;
  readonly registerTurn: (entry: MessageScrollerTurnEntry) => void;
  readonly unregisterTurn: (id: string) => void;
  readonly handleViewportScroll: () => void;
  readonly handleViewportWheel: (event: React.WheelEvent<HTMLDivElement>) => void;
  readonly handleViewportPointerDown: () => void;
}

const MessageScrollerContext = createContext<MessageScrollerContextValue | null>(null);

export function useMessageScroller(): MessageScrollerContextValue {
  const ctx = useContext(MessageScrollerContext);
  if (!ctx) {
    throw new Error("MessageScroller parts must be used inside <MessageScroller>.");
  }
  return ctx;
}

function compareDomOrder(a: MessageScrollerTurnEntry, b: MessageScrollerTurnEntry): number {
  if (a.element === b.element) return 0;
  const pos = a.element.compareDocumentPosition(b.element);
  if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
  if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
  return 0;
}

function hasChildOfType(children: React.ReactNode, target: React.ElementType): boolean {
  let found = false;
  Children.forEach(children, (child) => {
    if (isValidElement(child) && child.type === target) {
      found = true;
    }
  });
  return found;
}

function snippetOf(entry: MessageScrollerTurnEntry): string {
  if (entry.label && entry.label.trim().length > 0) return entry.label.trim();
  const text = entry.element.textContent?.replace(/\s+/g, " ").trim() ?? "";
  return text.length > 110 ? `${text.slice(0, 107)}…` : text;
}

export interface MessageScrollerProps extends React.ComponentProps<"div"> {
  /** Whether an assistant response is actively streaming. */
  isStreaming?: boolean;
  /** Pin newly appended user turns near the top with breathing room underneath. */
  anchorNewUserTurn?: boolean;
  /** Top offset in px when anchoring a user turn. */
  anchorTopOffset?: number;
  /** Pixel tolerance from the bottom to count as "at bottom". */
  followThreshold?: number;
  /** Whether older messages are available above the current history. */
  hasMore?: boolean;
  /** Loading indicator for history prepend. */
  isLoadingOlder?: boolean;
  /** Called to prepend older messages. Scroll position is preserved automatically. */
  onLoadOlder?: () => void | Promise<void>;
  /** Trigger `onLoadOlder` automatically via an IntersectionObserver at the top. */
  autoLoadOlder?: boolean;
  /** Show the right-edge hairline jump rail automatically when not composed manually. */
  showRail?: boolean;
  /** Show the floating jump-to-latest pill automatically when not composed manually. */
  showJumpButton?: boolean;
  /** Called whenever smart stream tracking engages or pauses. */
  onTrackingChange?: (tracking: boolean) => void;
  labels?: Partial<MessageScrollerLabels>;
  /** The jump pill's and rail preview's material; defaults to the page's effect. */
  effect?: EffectProp;
}

function MessageScroller({
  isStreaming = false,
  anchorNewUserTurn = true,
  anchorTopOffset = 20,
  followThreshold = 48,
  hasMore = false,
  isLoadingOlder = false,
  onLoadOlder,
  autoLoadOlder = false,
  showRail = true,
  showJumpButton = true,
  onTrackingChange,
  labels: labelsProp,
  className,
  children,
  effect,
  ...props
}: MessageScrollerProps) {
  const m = useMotionPreset();
  const labels = useMemo(() => ({ ...defaultLabels, ...labelsProp }), [labelsProp]);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);

  const fx = useActiveEffect(effect);
  const [turns, setTurns] = useState<MessageScrollerTurnEntry[]>([]);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [isTracking, setIsTrackingState] = useState(true);
  const [activeTurnId, setActiveTurnId] = useState<string | null>(null);
  const [highlightedTurnId, setHighlightedTurnId] = useState<string | null>(null);
  const [anchoredTurnId, setAnchoredTurnId] = useState<string | null>(null);
  const [spacerHeight, setSpacerHeight] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  const turnsMapRef = useRef(new Map<string, MessageScrollerTurnEntry>());
  const programmaticUntilRef = useRef(0);
  const highlightTimerRef = useRef<number | null>(null);
  const isTrackingRef = useRef(isTracking);
  const anchoredTurnIdRef = useRef(anchoredTurnId);
  const spacerHeightRef = useRef(spacerHeight);
  const onTrackingChangeRef = useRef(onTrackingChange);
  const onLoadOlderRef = useRef(onLoadOlder);

  isTrackingRef.current = isTracking;
  anchoredTurnIdRef.current = anchoredTurnId;
  spacerHeightRef.current = spacerHeight;
  onTrackingChangeRef.current = onTrackingChange;
  onLoadOlderRef.current = onLoadOlder;

  // Snapshot for jitter-free history prepend & turn-change detection
  const prevFirstTurnIdRef = useRef<string | null>(null);
  const prevLastTurnIdRef = useRef<string | null>(null);
  const prevTurnCountRef = useRef(0);
  const prevScrollHeightRef = useRef(0);
  const prevScrollTopRef = useRef(0);

  const setTracking = useCallback((next: boolean) => {
    if (isTrackingRef.current === next) return;
    isTrackingRef.current = next;
    setIsTrackingState(next);
    onTrackingChangeRef.current?.(next);
  }, []);

  const markProgrammatic = useCallback((durationMs = 360) => {
    programmaticUntilRef.current = Date.now() + durationMs;
  }, []);

  const safeScrollTo = useCallback(
    (top: number, behavior?: ScrollBehavior) => {
      const el = viewportRef.current;
      if (!el) return;
      const resolvedBehavior: ScrollBehavior = behavior ?? (m.reduced ? "auto" : "smooth");
      markProgrammatic(resolvedBehavior === "smooth" ? 420 : 120);
      if (typeof el.scrollTo === "function") {
        el.scrollTo({ top, behavior: resolvedBehavior });
      } else {
        el.scrollTop = top;
      }
    },
    [m.reduced, markProgrammatic],
  );

  const recomputeSpacer = useCallback(
    (targetId: string | null): number => {
      const viewport = viewportRef.current;
      const inner = innerRef.current;
      if (!viewport || !inner || !targetId) {
        setSpacerHeight(0);
        return 0;
      }
      const entry = turnsMapRef.current.get(targetId);
      if (!entry) {
        setSpacerHeight(0);
        return 0;
      }
      const contentHeightWithoutSpacer = Math.max(0, inner.scrollHeight - spacerHeightRef.current);
      const tailHeight = Math.max(0, contentHeightWithoutSpacer - entry.element.offsetTop);
      const needed = Math.max(0, Math.round(viewport.clientHeight - tailHeight - anchorTopOffset));
      setSpacerHeight(needed);
      return needed;
    },
    [anchorTopOffset],
  );

  const computeActiveTurn = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport || turns.length === 0) return;
    const anchorY = viewport.scrollTop + viewport.clientHeight * 0.28;
    let chosen: string | null = turns[0]?.id ?? null;
    for (const entry of turns) {
      if (entry.element.offsetTop <= anchorY) {
        chosen = entry.id;
      } else {
        break;
      }
    }
    setActiveTurnId(chosen);
  }, [turns]);

  const scrollToBottom = useCallback(
    (behavior?: ScrollBehavior) => {
      const el = viewportRef.current;
      if (!el) return;
      setTracking(true);
      setIsAtBottom(true);
      setUnreadCount(0);
      safeScrollTo(Math.max(0, el.scrollHeight - el.clientHeight), behavior);
    },
    [safeScrollTo, setTracking],
  );

  const anchorTurn = useCallback(
    (id: string, behavior?: ScrollBehavior) => {
      const viewport = viewportRef.current;
      const entry = turnsMapRef.current.get(id);
      if (!viewport || !entry) return;
      setAnchoredTurnId(id);
      anchoredTurnIdRef.current = id;
      recomputeSpacer(id);
      setTracking(true);
      setUnreadCount(0);
      const targetTop = Math.max(0, entry.element.offsetTop - anchorTopOffset);
      requestAnimationFrame(() => {
        safeScrollTo(targetTop, behavior);
      });
    },
    [anchorTopOffset, recomputeSpacer, safeScrollTo, setTracking],
  );

  const scrollToTurn = useCallback(
    (id: string, behavior?: ScrollBehavior) => {
      const viewport = viewportRef.current;
      const entry = turnsMapRef.current.get(id);
      if (!viewport || !entry) return;
      setTracking(false);
      setActiveTurnId(id);
      setHighlightedTurnId(id);
      if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = window.setTimeout(() => {
        setHighlightedTurnId((curr) => (curr === id ? null : curr));
      }, 1500);
      const targetTop = Math.max(0, entry.element.offsetTop - anchorTopOffset);
      safeScrollTo(targetTop, behavior);
    },
    [anchorTopOffset, safeScrollTo, setTracking],
  );

  const loadOlder = useCallback(() => {
    const el = viewportRef.current;
    if (el) {
      prevScrollHeightRef.current = el.scrollHeight;
      prevScrollTopRef.current = el.scrollTop;
    }
    void onLoadOlderRef.current?.();
  }, []);

  const syncTurnsList = useCallback(() => {
    const ordered = Array.from(turnsMapRef.current.values()).sort(compareDomOrder);
    setTurns(ordered);
  }, []);

  const registerTurn = useCallback(
    (entry: MessageScrollerTurnEntry) => {
      const existing = turnsMapRef.current.get(entry.id);
      if (
        existing &&
        existing.element === entry.element &&
        existing.role === entry.role &&
        existing.label === entry.label
      ) {
        return;
      }
      turnsMapRef.current.set(entry.id, entry);
      syncTurnsList();
    },
    [syncTurnsList],
  );

  const unregisterTurn = useCallback(
    (id: string) => {
      if (!turnsMapRef.current.delete(id)) return;
      syncTurnsList();
    },
    [syncTurnsList],
  );

  // Jitter-free history prepend + new-turn anchoring + unread counting
  useIsomorphicLayoutEffect(() => {
    const viewport = viewportRef.current;
    const first = turns[0];
    const last = turns[turns.length - 1];
    const prevFirstId = prevFirstTurnIdRef.current;
    const prevLastId = prevLastTurnIdRef.current;
    const prevCount = prevTurnCountRef.current;

    if (viewport && turns.length > prevCount && prevCount > 0) {
      const wasPrepended =
        first && prevFirstId !== null && first.id !== prevFirstId && turns.some((t) => t.id === prevFirstId);

      if (wasPrepended) {
        const delta = viewport.scrollHeight - prevScrollHeightRef.current;
        if (delta > 0) {
          markProgrammatic(120);
          viewport.scrollTop = prevScrollTopRef.current + delta;
        }
      } else if (last && last.id !== prevLastId) {
        const added = turns.length - prevCount;
        if (anchorNewUserTurn && last.role === "user") {
          anchorTurn(last.id);
        } else if (isTrackingRef.current) {
          if (anchoredTurnIdRef.current) {
            const remaining = recomputeSpacer(anchoredTurnIdRef.current);
            if (remaining === 0) {
              setAnchoredTurnId(null);
              anchoredTurnIdRef.current = null;
              scrollToBottom("auto");
            }
          } else {
            scrollToBottom("smooth");
          }
        } else {
          setUnreadCount((n) => n + added);
        }
      }
    }

    if (viewport) {
      prevScrollHeightRef.current = viewport.scrollHeight;
      prevScrollTopRef.current = viewport.scrollTop;
    }
    prevFirstTurnIdRef.current = first?.id ?? null;
    prevLastTurnIdRef.current = last?.id ?? null;
    prevTurnCountRef.current = turns.length;
    computeActiveTurn();
  }, [turns, anchorNewUserTurn, anchorTurn, computeActiveTurn, markProgrammatic, recomputeSpacer, scrollToBottom]);

  // Follow streamed content growth via ResizeObserver on inner content
  useEffect(() => {
    const inner = innerRef.current;
    const viewport = viewportRef.current;
    if (!inner || !viewport || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      if (anchoredTurnIdRef.current) {
        const remaining = recomputeSpacer(anchoredTurnIdRef.current);
        if (remaining > 0) return;
        setAnchoredTurnId(null);
        anchoredTurnIdRef.current = null;
      }
      if (isTrackingRef.current) {
        markProgrammatic(80);
        viewport.scrollTop = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
        setIsAtBottom(true);
      } else {
        const distance = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;
        setIsAtBottom(distance <= followThreshold);
      }
      prevScrollHeightRef.current = viewport.scrollHeight;
      prevScrollTopRef.current = viewport.scrollTop;
    });

    observer.observe(inner);
    return () => observer.disconnect();
  }, [followThreshold, markProgrammatic, recomputeSpacer]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const handleViewportScroll = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    prevScrollHeightRef.current = el.scrollHeight;
    prevScrollTopRef.current = el.scrollTop;
    computeActiveTurn();

    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const atBottom = distance <= followThreshold;
    setIsAtBottom(atBottom);

    if (Date.now() < programmaticUntilRef.current) return;

    if (atBottom) {
      setTracking(true);
      setUnreadCount(0);
    } else if (isTrackingRef.current) {
      setTracking(false);
    }
  }, [computeActiveTurn, followThreshold, setTracking]);

  const handleViewportWheel = useCallback(
    (event: React.WheelEvent<HTMLDivElement>) => {
      if (event.deltaY < 0 && isTrackingRef.current) {
        setTracking(false);
        if (anchoredTurnIdRef.current) {
          setAnchoredTurnId(null);
          anchoredTurnIdRef.current = null;
          setSpacerHeight(0);
        }
      }
    },
    [setTracking],
  );

  const handleViewportPointerDown = useCallback(() => {
    if (anchoredTurnIdRef.current) {
      setAnchoredTurnId(null);
      anchoredTurnIdRef.current = null;
    }
  }, []);

  const hasExplicitRail = hasChildOfType(children, MessageScrollerRail);
  const hasExplicitJump = hasChildOfType(children, MessageScrollerJumpButton);

  const value: MessageScrollerContextValue = {
    isAtBottom,
    isTracking,
    isStreaming,
    activeTurnId,
    highlightedTurnId,
    anchoredTurnId,
    spacerHeight,
    unreadCount,
    turns,
    hasMore,
    isLoadingOlder,
    autoLoadOlder,
    labels,
    effect: fx,
    viewportRef,
    innerRef,
    scrollToBottom,
    scrollToTurn,
    anchorTurn,
    loadOlder,
    registerTurn,
    unregisterTurn,
    handleViewportScroll,
    handleViewportWheel,
    handleViewportPointerDown,
  };

  return (
    <MessageScrollerContext.Provider value={value}>
      <div
        role="region"
        aria-label={labels.region}
        data-slot="message-scroller"
        data-tracking={isTracking}
        data-streaming={isStreaming || undefined}
        {...effectProps(effect)}
        className={cn("@container/scroller relative flex min-h-0 flex-1 flex-col overflow-hidden", className)}
        {...props}
      >
        {children}
        {showRail && !hasExplicitRail && <MessageScrollerRail />}
        {showJumpButton && !hasExplicitJump && <MessageScrollerJumpButton />}
      </div>
    </MessageScrollerContext.Provider>
  );
}

export interface MessageScrollerContentProps extends React.ComponentProps<"div"> {
  /** Class applied to the inner turns stack container. */
  innerClassName?: string;
}

function MessageScrollerContent({ className, innerClassName, children, ...props }: MessageScrollerContentProps) {
  const {
    viewportRef,
    innerRef,
    spacerHeight,
    hasMore,
    isLoadingOlder,
    autoLoadOlder,
    loadOlder,
    labels,
    handleViewportScroll,
    handleViewportWheel,
    handleViewportPointerDown,
  } = useMessageScroller();

  const topSentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!autoLoadOlder || !hasMore || isLoadingOlder) return;
    const sentinel = topSentinelRef.current;
    const viewport = viewportRef.current;
    if (!sentinel || !viewport || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          loadOlder();
        }
      },
      { root: viewport, rootMargin: "48px 0px 0px 0px", threshold: 0.1 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [autoLoadOlder, hasMore, isLoadingOlder, loadOlder, viewportRef]);

  return (
    <div
      ref={viewportRef}
      role="log"
      aria-live="polite"
      data-slot="message-scroller-content"
      onScroll={handleViewportScroll}
      onWheel={handleViewportWheel}
      onPointerDown={handleViewportPointerDown}
      className={cn(
        "relative min-h-0 flex-1 overflow-y-auto overscroll-contain outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset",
        className,
      )}
      {...props}
    >
      <div
        ref={innerRef}
        className={cn("flex flex-col gap-5 p-4 pr-9 @max-sm/scroller:gap-4 @max-sm/scroller:px-3", innerClassName)}
      >
        {hasMore && (
          <div
            ref={topSentinelRef}
            data-slot="message-scroller-load-older"
            className="flex items-center justify-center py-1"
          >
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={isLoadingOlder}
              onClick={loadOlder}
              className="rounded-pill text-muted-foreground hover:text-foreground"
            >
              {isLoadingOlder ? <Spinner className="size-3" /> : <ArrowUpIcon className="size-3" />}
              <span>{isLoadingOlder ? labels.loadingOlder : labels.loadOlder}</span>
            </Button>
          </div>
        )}

        {children}

        {spacerHeight > 0 && (
          <div
            aria-hidden
            data-slot="message-scroller-spacer"
            className="shrink-0 transition-[height] duration-fast ease-standard motion-reduced:transition-none"
            style={{ height: `${spacerHeight}px` }}
          />
        )}
      </div>
    </div>
  );
}

export interface MessageScrollerTurnProps extends Omit<React.ComponentProps<"div">, "id" | "role"> {
  /** Stable unique identifier for the turn. */
  id: string;
  role: MessageScrollerTurnRole;
  /** Short snippet shown when hovering this turn on the minimap rail. */
  label?: string;
}

function MessageScrollerTurn({ id, role, label, className, children, ...props }: MessageScrollerTurnProps) {
  const { registerTurn, unregisterTurn, activeTurnId, highlightedTurnId, anchoredTurnId } = useMessageScroller();
  const ref = useRef<HTMLDivElement | null>(null);

  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    registerTurn({ id, role, label, element: el });
    return () => unregisterTurn(id);
  }, [id, role, label, registerTurn, unregisterTurn]);

  const isActive = activeTurnId === id;
  const isHighlighted = highlightedTurnId === id;
  const isAnchored = anchoredTurnId === id;

  return (
    <div
      ref={ref}
      id={id}
      data-slot="message-scroller-turn"
      data-turn-id={id}
      data-role={role}
      data-active={isActive || undefined}
      data-anchored={isAnchored || undefined}
      data-highlighted={isHighlighted || undefined}
      className={cn(
        "scroll-mt-5 rounded-(--card-radius) transition-[box-shadow,background-color] duration-base ease-standard",
        isHighlighted && "bg-accent/35 ring-1 ring-primary/40",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface MessageScrollerRailProps extends React.ComponentProps<"nav"> {
  /** Maximum number of ticks rendered in the rail (oldest collapse cleanly when exceeded). */
  maxTicks?: number;
}

function MessageScrollerRail({ maxTicks = 40, className, ...props }: MessageScrollerRailProps) {
  const { turns, activeTurnId, scrollToTurn, labels, effect: fx } = useMessageScroller();
  const m = useMotionPreset();
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  if (turns.length === 0) return null;

  const visibleTurns = turns.length > maxTicks ? turns.slice(turns.length - maxTicks) : turns;
  const hoveredTurn = hoveredId ? (visibleTurns.find((t) => t.id === hoveredId) ?? null) : null;
  const hoveredIndex = hoveredTurn ? turns.findIndex((t) => t.id === hoveredTurn.id) : -1;

  const roleLabel = (role: MessageScrollerTurnRole) =>
    role === "user" ? labels.roleUser : role === "assistant" ? labels.roleAssistant : labels.roleSystem;

  return (
    <nav
      aria-label={labels.rail}
      data-slot="message-scroller-rail"
      onMouseLeave={() => setHoveredId(null)}
      className={cn(
        "pointer-events-auto absolute top-4 right-2 bottom-4 z-10 flex flex-col items-end justify-center @max-sm/scroller:hidden",
        className,
      )}
      {...props}
    >
      <AnimatePresence>
        {hoveredTurn && (
          <motion.div
            key={hoveredTurn.id}
            data-slot="message-scroller-rail-preview"
            initial={{ opacity: 0, x: m.distance * 0.5, scale: m.scaleEnter }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: m.distance * 0.4, scale: m.scaleEnter }}
            transition={m.transition.fast}
            className={cn(
              "pointer-events-none absolute top-1/2 right-7 z-20 w-56 -translate-y-1/2 rounded-(--card-radius) border border-line bg-surface-floating p-2.5 text-foreground shadow-floating surface-floating",
              fx === "glass" && effectClass("glass"),
            )}
          >
            <div className="mb-1 flex items-center justify-between gap-2 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              <span>{roleLabel(hoveredTurn.role)}</span>
              <span className="font-mono tabular-nums">#{hoveredIndex + 1}</span>
            </div>
            <p className="line-clamp-2 text-xs leading-snug text-foreground">{snippetOf(hoveredTurn)}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex max-h-full flex-col items-end gap-1 overflow-y-auto py-1">
        {visibleTurns.map((turn, idx) => {
          const isActive = turn.id === activeTurnId;
          const isHovered = turn.id === hoveredId;
          const isUser = turn.role === "user";
          return (
            <button
              key={turn.id}
              type="button"
              data-slot="message-scroller-rail-tick"
              data-role={turn.role}
              data-active={isActive || undefined}
              aria-current={isActive ? "true" : undefined}
              aria-label={`${roleLabel(turn.role)} #${idx + 1}: ${snippetOf(turn)}`}
              onMouseEnter={() => setHoveredId(turn.id)}
              onFocus={() => setHoveredId(turn.id)}
              onBlur={() => setHoveredId((curr) => (curr === turn.id ? null : curr))}
              onClick={() => scrollToTurn(turn.id)}
              className="group flex h-2.5 cursor-pointer items-center justify-end pl-2 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <span
                className={cn(
                  "block rounded-full transition-[width,height,background-color,opacity] duration-fast ease-standard",
                  isUser ? "h-[2px] w-3.5 bg-foreground/55" : "h-[2px] w-2 bg-muted-foreground/45",
                  isActive && "h-[2.5px] w-4 bg-primary opacity-100",
                  isHovered && "h-[2.5px] w-5 bg-foreground opacity-100",
                )}
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export interface MessageScrollerJumpButtonProps extends Omit<React.ComponentProps<typeof Button>, "onClick"> {
  label?: string;
  /** Force visibility (useful for previews or custom conditions). */
  forceShow?: boolean;
}

function MessageScrollerJumpButton({
  label,
  forceShow = false,
  className,
  children,
  ...props
}: MessageScrollerJumpButtonProps) {
  const { isAtBottom, isStreaming, unreadCount, scrollToBottom, labels, effect: fx } = useMessageScroller();
  const m = useMotionPreset();
  const visible = forceShow || !isAtBottom;

  const text =
    label ?? (unreadCount > 0 ? labels.newMessages(unreadCount) : isStreaming ? labels.streaming : labels.jumpToLatest);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="jump-to-latest"
          initial={{ opacity: 0, y: m.distance, scale: m.scaleEnter }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: m.distance * 0.6, scale: m.scaleEnter }}
          transition={m.spring.snappy}
          className="pointer-events-none absolute right-0 bottom-3 left-0 z-20 flex justify-center"
        >
          <Button
            type="button"
            variant="outline"
            size="xs"
            data-slot="message-scroller-jump-button"
            onClick={() => scrollToBottom("smooth")}
            className={cn(
              "pointer-events-auto h-7 gap-1.5 rounded-pill border-line-strong bg-surface-floating px-3 text-foreground shadow-floating surface-floating hover:bg-accent pointer-coarse:h-10 pointer-coarse:px-4",
              fx === "glass" && effectClass("glass"),
              className,
            )}
            {...props}
          >
            {children ?? (
              <>
                {isStreaming && (
                  <span
                    aria-hidden
                    className="size-1.5 rounded-full bg-primary animate-pulse motion-reduced:animate-none"
                  />
                )}
                <span>{text}</span>
                <ArrowDownIcon className="size-3" />
              </>
            )}
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export { MessageScroller, MessageScrollerContent, MessageScrollerJumpButton, MessageScrollerRail, MessageScrollerTurn };
