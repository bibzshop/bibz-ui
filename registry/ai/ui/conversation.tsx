"use client";

/**
 * Conversation — the scrolling thread that sticks to the bottom while content streams in, stops
 * following as soon as the reader scrolls up, and offers a button back down with the number of
 * messages that arrived meanwhile. `ConversationComposer` holds the composer over the bottom of the
 * thread: it slides away (down, fading) when the reader scrolls up, and comes back when they scroll
 * down, reach the bottom, tap where it was, or start typing; it rides above a phone's keyboard
 * (`visualViewport`) and clears the home bar. Reduced motion: it fades in place.
 * Parts: `Conversation`, `ConversationContent`, `ConversationEmptyState`, `ConversationComposer`
 * (`autoHide`, `hideAfter`), `ConversationScrollButton` (`count`, `streaming`, `label`,
 * `newLabel`), `ConversationDownload`; `useConversationComposer()` reads and drives the composer.
 */
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { StickToBottom, useStickToBottomContext } from "use-stick-to-bottom";

import type { MessageLike } from "@/registry/ai/lib/ai-types";
import { Button } from "@/registry/base/ui/button";
import { Empty } from "@/registry/base/ui/empty";
import { ArrowDownIcon, DownloadIcon } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

interface ComposerState {
  height: number;
  hidden: boolean;
}

interface ComposerContextValue {
  state: ComposerState;
  setState: (next: ComposerState) => void;
  /** Set by the composer: brings it back (and focuses its field when asked). */
  revealRef: { current: ((focus?: boolean) => void) | null };
}

const ComposerContext = createContext<ComposerContextValue | null>(null);

/** The composer's height and visibility, and `reveal(focus?)`; inert outside a `Conversation`. */
export function useConversationComposer() {
  const ctx = useContext(ComposerContext);
  return {
    hidden: ctx?.state.hidden ?? false,
    height: ctx?.state.height ?? 0,
    reveal: (focus?: boolean) => ctx?.revealRef.current?.(focus),
  };
}

export type ConversationProps = ComponentProps<typeof StickToBottom>;

export const Conversation = ({ className, style, ...props }: ConversationProps) => {
  const [state, setStateRaw] = useState<ComposerState>({ height: 0, hidden: false });
  const revealRef = useRef<((focus?: boolean) => void) | null>(null);
  const setState = useCallback(
    (next: ComposerState) =>
      setStateRaw((prev) => (prev.height === next.height && prev.hidden === next.hidden ? prev : next)),
    [],
  );
  const value = useMemo(() => ({ state, setState, revealRef }), [state, setState]);
  return (
    <ComposerContext.Provider value={value}>
      <StickToBottom
        className={cn("relative min-h-0 flex-1 overflow-y-hidden", className)}
        // A thread that opens is already at its end; only what streams in glides.
        initial="instant"
        resize="smooth"
        role="log"
        style={
          {
            // The thread keeps room for the composer even while it hides: no jump when it slides.
            "--conversation-composer-space": `${state.height}px`,
            "--conversation-composer-h": state.hidden ? "0px" : `${state.height}px`,
            ...style,
          } as CSSProperties
        }
        {...props}
      />
    </ComposerContext.Provider>
  );
};

export type ConversationContentProps = ComponentProps<typeof StickToBottom.Content>;

export const ConversationContent = ({ className, scrollClassName, ...props }: ConversationContentProps) => {
  const { scrollRef } = useStickToBottomContext();
  // The scroller belongs to the library: the arrow keys need it to take focus.
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.tabIndex = 0;
  }, [scrollRef]);
  return (
    <StickToBottom.Content
      className={cn("flex flex-col gap-8 p-4 pb-[calc(var(--conversation-composer-space,0px)+1rem)]", className)}
      scrollClassName={cn(
        "overscroll-contain outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        scrollClassName,
      )}
      {...props}
    />
  );
};

export type ConversationEmptyStateProps = ComponentProps<"div"> & {
  title?: string;
  description?: string;
  icon?: ReactNode;
};

export const ConversationEmptyState = ({
  className,
  title = "No messages yet",
  description = "Start a conversation to see messages here",
  icon,
  children,
  ...props
}: ConversationEmptyStateProps) => (
  <Empty className={cn("size-full gap-3 rounded-none p-8 text-wrap md:p-8", className)} {...props}>
    {children ?? (
      <>
        {icon && <div className="text-muted-foreground">{icon}</div>}
        <div className="space-y-1">
          <h3 className="font-medium text-sm">{title}</h3>
          {description && <p className="text-muted-foreground text-sm">{description}</p>}
        </div>
      </>
    )}
  </Empty>
);

export type ConversationComposerProps = ComponentProps<"div"> & {
  /** Slide away while the reader scrolls up. Default true. */
  autoHide?: boolean;
  /** How far up (px) the reader scrolls before it hides. Default 56. */
  hideAfter?: number;
};

const TYPING_TARGETS = "input, textarea, select, [contenteditable=true], [contenteditable='']";

/** The composer's place over the bottom of the thread; see the file header. */
export const ConversationComposer = ({
  autoHide = true,
  hideAfter = 56,
  className,
  children,
  onPointerDown,
  onFocus,
  style,
  ...props
}: ConversationComposerProps) => {
  const ctx = useContext(ComposerContext);
  const setState = ctx?.setState;
  const { scrollRef, isAtBottom } = useStickToBottomContext();
  const ref = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState(false);
  const [height, setHeight] = useState(0);
  const [lift, setLift] = useState(0);
  const hiddenRef = useRef(hidden);
  hiddenRef.current = hidden;

  const reveal = useCallback((focus?: boolean) => {
    setHidden(false);
    if (focus) {
      ref.current
        ?.querySelector<HTMLElement>("[data-slot=prompt-input-control], textarea, [contenteditable=true]")
        ?.focus({
          preventScroll: true,
        });
    }
  }, []);

  useEffect(() => {
    if (!ctx) return;
    ctx.revealRef.current = reveal;
    return () => {
      if (ctx.revealRef.current === reveal) ctx.revealRef.current = null;
    };
  }, [ctx, reveal]);

  useEffect(() => {
    setState?.({ height, hidden });
  }, [height, hidden, setState]);

  // Its height, for the thread's bottom room and the scroll button's place.
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setHeight(Math.round(node.offsetHeight)));
    observer.observe(node);
    setHeight(Math.round(node.offsetHeight));
    return () => observer.disconnect();
  }, []);

  // Up hides, down shows; the bottom always shows.
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!autoHide || !scroller) return;
    let last = scroller.scrollTop;
    let up = 0;
    let down = 0;
    const onScroll = () => {
      const top = scroller.scrollTop;
      const delta = top - last;
      last = top;
      const nearBottom = scroller.scrollHeight - top - scroller.clientHeight < 24;
      if (nearBottom) {
        up = 0;
        if (hiddenRef.current) setHidden(false);
        return;
      }
      if (delta < 0) {
        up -= delta;
        down = 0;
        // Not while the person is writing: the field keeps its place under their fingers.
        const writing = ref.current?.contains(document.activeElement) ?? false;
        if (up > hideAfter && !hiddenRef.current && !writing) setHidden(true);
      } else if (delta > 0) {
        down += delta;
        up = 0;
        if (down > 24 && hiddenRef.current) setHidden(false);
      }
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller.removeEventListener("scroll", onScroll);
  }, [autoHide, hideAfter, scrollRef]);

  useEffect(() => {
    if (isAtBottom) setHidden(false);
  }, [isAtBottom]);

  // Typing anywhere (outside another field) brings it back with the caret in it.
  useEffect(() => {
    if (!autoHide) return;
    const onKey = (event: KeyboardEvent) => {
      if (!hiddenRef.current || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key.length !== 1) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest(TYPING_TARGETS)) return;
      reveal(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [autoHide, reveal]);

  // A phone's keyboard covers the bottom of the layout viewport: ride above it.
  useEffect(() => {
    const viewport = typeof window === "undefined" ? undefined : window.visualViewport;
    const node = ref.current;
    if (!viewport || !node) return;
    let current = 0;
    const update = () => {
      const focused = node.contains(document.activeElement);
      // Only a keyboard counts: the visual viewport shrinks well below the layout one.
      const keyboard = window.innerHeight - viewport.height > 80;
      const bottom = node.getBoundingClientRect().bottom + current;
      const visibleBottom = viewport.offsetTop + viewport.height;
      const next = focused && keyboard ? Math.max(0, Math.round(bottom - visibleBottom)) : 0;
      if (next !== current) {
        current = next;
        setLift(next);
      }
    };
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    node.addEventListener("focusin", update);
    node.addEventListener("focusout", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      node.removeEventListener("focusin", update);
      node.removeEventListener("focusout", update);
    };
  }, []);

  return (
    <div
      ref={ref}
      data-slot="conversation-composer"
      data-hidden={hidden || undefined}
      className={cn(
        "absolute inset-x-0 bottom-0 z-20 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
        // The thread fades out under the composer rather than being cut by a line.
        "before:pointer-events-none before:absolute before:inset-x-0 before:-top-8 before:bottom-0 before:bg-linear-to-t before:from-background before:from-60% before:to-transparent before:transition-opacity before:duration-base",
        hidden && "cursor-pointer before:opacity-0",
        className,
      )}
      style={{ transform: lift ? `translateY(-${lift}px)` : undefined, ...style }}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (hiddenRef.current) {
          event.preventDefault();
          reveal(true);
        }
      }}
      onFocus={(event) => {
        onFocus?.(event);
        if (hiddenRef.current) setHidden(false);
      }}
      onWheel={(event) => {
        // Tucked away, its place still scrolls the thread.
        if (hiddenRef.current) scrollRef.current?.scrollBy({ top: event.deltaY });
      }}
      {...props}
    >
      <span
        aria-hidden
        data-slot="conversation-composer-handle"
        className={cn(
          "absolute bottom-[max(0.5rem,env(safe-area-inset-bottom))] left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-muted-foreground/35 opacity-0 transition-opacity duration-base",
          hidden && "opacity-100 delay-150",
        )}
      />
      <div
        data-slot="conversation-composer-panel"
        className={cn(
          "relative transition-[translate,opacity] duration-slow ease-enter motion-reduced:transition-opacity",
          hidden &&
            "pointer-events-none translate-y-[calc(100%+1.5rem)] opacity-0 ease-exit motion-reduced:translate-y-0",
        )}
      >
        {children}
      </div>
    </div>
  );
};

export type ConversationScrollButtonProps = ComponentProps<typeof Button> & {
  label?: string;
  /** New messages since the reader left the bottom; counted from the thread's rows when absent. */
  count?: number;
  /** An answer is streaming: a pulsing dot. */
  streaming?: boolean;
  newLabel?: (count: number) => string;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
};

export const ConversationScrollButton = ({
  className,
  label = "Jump to latest",
  count: countProp,
  streaming = false,
  newLabel = (n) => (n === 1 ? "1 new message" : `${n} new messages`),
  effect = "inherit",
  ...props
}: ConversationScrollButtonProps) => {
  const { isAtBottom, scrollToBottom, contentRef } = useStickToBottomContext();
  const [counted, setCounted] = useState(0);

  // Rows added to the thread since the reader left the bottom.
  useEffect(() => {
    const content = contentRef.current;
    if (isAtBottom || !content || countProp !== undefined) {
      setCounted(0);
      return;
    }
    const baseline = content.childElementCount;
    const observer = new MutationObserver(() => setCounted(Math.max(0, content.childElementCount - baseline)));
    observer.observe(content, { childList: true });
    return () => observer.disconnect();
  }, [isAtBottom, contentRef, countProp]);

  const count = countProp ?? counted;
  const handleScrollToBottom = useCallback(() => {
    void scrollToBottom();
  }, [scrollToBottom]);
  const text = count > 0 ? newLabel(count) : undefined;

  // Always mounted, so it can fade and drop out instead of vanishing.
  return (
    <Button
      {...effectProps(effect)}
      className={cn(
        "absolute bottom-[calc(var(--conversation-composer-h,0px)+0.75rem)] left-[50%] z-30 translate-x-[-50%] rounded-full bg-surface-floating text-foreground shadow-floating surface-floating hover:bg-accent pointer-coarse:size-11",
        "transition-[opacity,translate,scale] duration-base ease-standard",
        text && "w-auto gap-1.5 px-3 pointer-coarse:w-auto",
        isAtBottom && "pointer-events-none translate-y-1 scale-95 opacity-0 duration-fast",
        effectClass(effect),
        className,
      )}
      onClick={handleScrollToBottom}
      size="icon"
      type="button"
      variant="outline"
      aria-label={text ? `${label} (${text})` : label}
      aria-hidden={isAtBottom || undefined}
      tabIndex={isAtBottom ? -1 : undefined}
      title={label}
      data-state={isAtBottom ? "hidden" : "visible"}
      {...props}
    >
      {streaming ? (
        <span aria-hidden className="relative flex size-2">
          <span className="absolute inset-0 animate-ping rounded-full bg-primary/60 motion-reduced:animate-none" />
          <span className="relative size-2 rounded-full bg-primary" />
        </span>
      ) : null}
      {text ? <span className="font-medium text-xs">{text}</span> : null}
      <ArrowDownIcon className="size-4" />
    </Button>
  );
};

const getMessageText = (message: MessageLike): string =>
  message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");

export type ConversationDownloadProps = Omit<ComponentProps<typeof Button>, "onClick"> & {
  messages: MessageLike[];
  filename?: string;
  label?: string;
  formatMessage?: (message: MessageLike, index: number) => string;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
};

const defaultFormatMessage = (message: MessageLike): string => {
  const roleLabel = message.role.charAt(0).toUpperCase() + message.role.slice(1);
  return `**${roleLabel}:** ${getMessageText(message)}`;
};

export const messagesToMarkdown = (
  messages: MessageLike[],
  formatMessage: (message: MessageLike, index: number) => string = defaultFormatMessage,
): string => messages.map((msg, i) => formatMessage(msg, i)).join("\n\n");

export const ConversationDownload = ({
  messages,
  filename = "conversation.md",
  label = "Download the conversation",
  formatMessage = defaultFormatMessage,
  effect = "inherit",
  className,
  children,
  ...props
}: ConversationDownloadProps) => {
  const handleDownload = useCallback(() => {
    const markdown = messagesToMarkdown(messages, formatMessage);
    const blob = new Blob([markdown], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, [messages, filename, formatMessage]);

  return (
    <Button
      {...effectProps(effect)}
      className={cn(
        "absolute top-4 right-4 rounded-full dark:bg-background dark:hover:bg-muted",
        effectClass(effect),
        className,
      )}
      onClick={handleDownload}
      size="icon"
      type="button"
      variant="outline"
      aria-label={label}
      title={label}
      {...props}
    >
      {children ?? <DownloadIcon className="size-4" />}
    </Button>
  );
};
