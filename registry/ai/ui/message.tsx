"use client";

/**
 * Message — one chat message: `from="user"` sits right in a bubble, `from="assistant"`
 * runs full width. Parts: `MessageContent`, `MessageResponse` (streaming markdown via
 * Streamdown; its code fences are `CodeBlock`s, coloured as they stream), `MessageActions` / `MessageAction`,
 * `MessageBranch*` (switch between alternative answers), `MessageToolbar`.
 * `MessageResponse` takes Streamdown's props. Its code options hold for the `CodeBlock`s: `lineNumbers` (off by
 * default), `codeBlockMaxHeight` (none by default), `controls` (`code.copy`), `codeBlockRawLanguages` and
 * `plugins.renderers`. Not `shikiTheme` (the colours are the style's), the code's download button, nor a fence's
 * `startLine`: for those give your own `components={{ code }}`. Keep `components` out of the render, or memoised.
 * `MessageContent` takes `effect`: the user's bubble wears it (inherits the global effect);
 * the assistant's prose, which has no bubble, never does.
 */
import type { ComponentProps, CSSProperties, HTMLAttributes, ReactElement } from "react";
import {
  Children,
  createContext,
  isValidElement,
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { type Components, defaultComponents, Streamdown, StreamdownContext } from "streamdown";
import type { MessageRole } from "@/registry/ai/lib/ai-types";
import { streamdownCode } from "@/registry/ai/lib/streamdown-code";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLanguage,
} from "@/registry/ai/ui/code-block";
import { useScrollFocus } from "@/registry/base/lib/scroll-focus";
import { Button } from "@/registry/base/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/registry/base/ui/tooltip";
import { ChevronLeftIcon, ChevronRightIcon } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

export type MessageProps = HTMLAttributes<HTMLDivElement> & {
  from: MessageRole;
};

const MessageRoleContext = createContext<MessageRole>("assistant");

export const Message = ({ className, from, ...props }: MessageProps) => (
  <MessageRoleContext.Provider value={from}>
    <div
      data-slot="message"
      data-role={from}
      className={cn(
        "group group/message flex w-full min-w-0 flex-col gap-2",
        from === "user" ? "is-user ml-auto max-w-[88%] justify-end sm:max-w-[80%]" : "is-assistant",
        className,
      )}
      {...props}
    />
  </MessageRoleContext.Provider>
);

export type MessageContentProps = HTMLAttributes<HTMLDivElement> & {
  /** The user's bubble material; inherits the global effect. Ignored for the assistant. */
  effect?: EffectProp;
};

export const MessageContent = ({ children, className, effect, ...props }: MessageContentProps) => {
  const role = useContext(MessageRoleContext);
  const fx = useActiveEffect(effect);
  const bubble = role === "user";
  return (
    <div
      data-slot="message-content"
      {...(bubble ? effectProps(effect) : {})}
      className={cn(
        "flex w-fit min-w-0 max-w-full flex-col gap-2 break-words text-[0.9375rem] leading-relaxed",
        "group-[.is-user]:ml-auto group-[.is-user]:rounded-[min(var(--card-radius),1.25rem)] group-[.is-user]:bg-secondary group-[.is-user]:px-3.5 group-[.is-user]:py-2 group-[.is-user]:text-secondary-foreground",
        "group-[.is-assistant]:w-full group-[.is-assistant]:text-foreground",
        bubble && effectClass(fx),
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export type MessageActionsProps = ComponentProps<"div">;

export const MessageActions = ({ className, children, ...props }: MessageActionsProps) => (
  // The icons line up with the text above them, not their hover boxes.
  <div
    className={cn(
      "flex items-center gap-0.5 group-[.is-assistant]:-ml-2 group-[.is-user]:-mr-2 group-[.is-user]:justify-end",
      className,
    )}
    {...props}
  >
    {children}
  </div>
);

export type MessageActionProps = ComponentProps<typeof Button> & {
  tooltip?: string;
  label?: string;
};

export const MessageAction = ({
  tooltip,
  children,
  label,
  variant = "ghost",
  size = "icon-sm",
  className,
  ...props
}: MessageActionProps) => {
  const button = (
    <Button
      size={size}
      type="button"
      variant={variant}
      className={cn(variant === "ghost" && "text-muted-foreground", className)}
      {...props}
    >
      {children}
      <span className="sr-only">{label || tooltip}</span>
    </Button>
  );

  if (tooltip) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>{button}</TooltipTrigger>
          <TooltipContent>
            <p>{tooltip}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return button;
};

interface MessageBranchContextType {
  currentBranch: number;
  totalBranches: number;
  goToPrevious: () => void;
  goToNext: () => void;
  branches: ReactElement[];
  setBranches: (branches: ReactElement[]) => void;
}

const MessageBranchContext = createContext<MessageBranchContextType | null>(null);

const useMessageBranch = () => {
  const context = useContext(MessageBranchContext);

  if (!context) {
    throw new Error("MessageBranch components must be used within MessageBranch");
  }

  return context;
};

export type MessageBranchProps = HTMLAttributes<HTMLDivElement> & {
  defaultBranch?: number;
  onBranchChange?: (branchIndex: number) => void;
};

export const MessageBranch = ({ defaultBranch = 0, onBranchChange, className, ...props }: MessageBranchProps) => {
  const [currentBranch, setCurrentBranch] = useState(defaultBranch);
  const [branches, setBranches] = useState<ReactElement[]>([]);

  const handleBranchChange = useCallback(
    (newBranch: number) => {
      setCurrentBranch(newBranch);
      onBranchChange?.(newBranch);
    },
    [onBranchChange],
  );

  const goToPrevious = useCallback(() => {
    const newBranch = currentBranch > 0 ? currentBranch - 1 : branches.length - 1;
    handleBranchChange(newBranch);
  }, [currentBranch, branches.length, handleBranchChange]);

  const goToNext = useCallback(() => {
    const newBranch = currentBranch < branches.length - 1 ? currentBranch + 1 : 0;
    handleBranchChange(newBranch);
  }, [currentBranch, branches.length, handleBranchChange]);

  const contextValue = useMemo<MessageBranchContextType>(
    () => ({
      branches,
      currentBranch,
      goToNext,
      goToPrevious,
      setBranches,
      totalBranches: branches.length,
    }),
    [branches, currentBranch, goToNext, goToPrevious],
  );

  return (
    <MessageBranchContext.Provider value={contextValue}>
      <div className={cn("grid w-full gap-2 [&>div]:pb-0", className)} {...props} />
    </MessageBranchContext.Provider>
  );
};

export type MessageBranchContentProps = HTMLAttributes<HTMLDivElement>;

export const MessageBranchContent = ({ children, ...props }: MessageBranchContentProps) => {
  const { currentBranch, setBranches, branches } = useMessageBranch();
  const childrenArray = useMemo(() => Children.toArray(children).filter(isValidElement), [children]);

  // Use useEffect to update branches when they change
  useEffect(() => {
    if (branches.length !== childrenArray.length) {
      setBranches(childrenArray);
    }
  }, [childrenArray, branches, setBranches]);

  return childrenArray.map((branch, index) => (
    <div
      className={cn("grid gap-2 overflow-hidden [&>div]:pb-0", index === currentBranch ? "block" : "hidden")}
      key={branch.key}
      {...props}
    >
      {branch}
    </div>
  ));
};

export type MessageBranchSelectorProps = ComponentProps<"div"> & { orientation?: "horizontal" | "vertical" };

export const MessageBranchSelector = ({ className, orientation: _, ...props }: MessageBranchSelectorProps) => {
  const { totalBranches } = useMessageBranch();

  // Don't render if there's only one branch
  if (totalBranches <= 1) {
    return null;
  }

  return (
    <div
      role="group"
      data-slot="message-branch-selector"
      className={cn("-ml-2 flex items-center text-muted-foreground", className)}
      {...props}
    />
  );
};

export type MessageBranchPreviousProps = ComponentProps<typeof Button> & { label?: string };

export const MessageBranchPrevious = ({
  children,
  label = "Previous branch",
  ...props
}: MessageBranchPreviousProps) => {
  const { goToPrevious, totalBranches } = useMessageBranch();

  return (
    <Button
      aria-label={label}
      disabled={totalBranches <= 1}
      onClick={goToPrevious}
      size="icon-sm"
      type="button"
      variant="ghost"
      {...props}
    >
      {children ?? <ChevronLeftIcon size={14} />}
    </Button>
  );
};

export type MessageBranchNextProps = ComponentProps<typeof Button> & { label?: string };

export const MessageBranchNext = ({ children, label = "Next branch", ...props }: MessageBranchNextProps) => {
  const { goToNext, totalBranches } = useMessageBranch();

  return (
    <Button
      aria-label={label}
      disabled={totalBranches <= 1}
      onClick={goToNext}
      size="icon-sm"
      type="button"
      variant="ghost"
      {...props}
    >
      {children ?? <ChevronRightIcon size={14} />}
    </Button>
  );
};

export type MessageBranchPageProps = HTMLAttributes<HTMLSpanElement> & {
  /** The "2 of 3" text. */
  format?: (current: number, total: number) => string;
};

export const MessageBranchPage = ({
  className,
  format = (current, total) => `${current} of ${total}`,
  ...props
}: MessageBranchPageProps) => {
  const { currentBranch, totalBranches } = useMessageBranch();

  return (
    <span className={cn("px-1 text-muted-foreground text-xs tabular-nums", className)} {...props}>
      {format(currentBranch + 1, totalBranches)}
    </span>
  );
};

export type MessageResponseProps = ComponentProps<typeof Streamdown>;

/** Code fences go through the shared highlighter. Pass `plugins` to add math, mermaid or CJK. */
const streamdownPlugins = { code: streamdownCode };

type CodeProps = ComponentProps<"code"> & { node?: unknown };

const textOf = (children: unknown): string => {
  if (typeof children === "string") return children;
  if (isValidElement<{ children?: unknown }>(children)) return textOf(children.props.children);
  return Array.isArray(children) ? children.map(textOf).join("") : "";
};

/** Fences the markdown's own renderer keeps: a diagram is drawn, not listed. */
const DIAGRAM = "mermaid";
/** The languages the app draws itself (`plugins.renderers`). */
const RenderedLanguages = createContext<readonly string[]>([]);

/** A fence is a `CodeBlock`; code in a sentence is a quiet chip that wraps with it. */
function MarkdownCode({ node, className, children, ...props }: CodeProps) {
  const { codeBlockMaxHeight, codeBlockRawLanguages, controls, lineNumbers } = useContext(StreamdownContext);
  const rendered = useContext(RenderedLanguages);
  if (!("data-block" in props)) {
    return (
      <code
        data-slot="inline-code"
        className={cn(
          "rounded-sm bg-muted box-decoration-clone px-[0.3em] py-[0.15em] font-mono text-[0.86em] text-foreground",
          className,
        )}
        {...props}
      >
        {children}
      </code>
    );
  }
  const language = /language-(\S+)/.exec(className ?? "")?.[1] ?? "";
  const Default = defaultComponents.code;
  const theirs = language === DIAGRAM || rendered.includes(language) || codeBlockRawLanguages?.includes(language);
  if (theirs && Default) {
    return (
      <Default className={className} {...({ node } as object)} {...props}>
        {children}
      </Default>
    );
  }
  const options = typeof controls === "object" ? (controls.code ?? true) : controls;
  const copy = typeof options === "object" ? (options.copy ?? true) : options;
  // Streamdown's own rule: 0 and Infinity mean no limit.
  const limited = codeBlockMaxHeight !== 0 && codeBlockMaxHeight !== Number.POSITIVE_INFINITY;
  const maxHeight = typeof codeBlockMaxHeight === "number" ? `${codeBlockMaxHeight}px` : codeBlockMaxHeight;
  return (
    <CodeBlock
      code={textOf(children)}
      language={language || "text"}
      showLineNumbers={lineNumbers}
      effect="none"
      className={cn("my-3", limited && "[&_[data-slot=code-block-content]]:max-h-(--code-max-height)")}
      style={limited ? ({ "--code-max-height": maxHeight } as CSSProperties) : undefined}
    >
      <CodeBlockHeader>
        <CodeBlockLanguage />
        {copy ? (
          <CodeBlockActions>
            <CodeBlockCopyButton onCopy={typeof copy === "object" ? copy.onCopy : undefined} />
          </CodeBlockActions>
        ) : null}
      </CodeBlockHeader>
    </CodeBlock>
  );
}

/** Streamdown's table, in a box the keyboard can scroll. */
function MarkdownTable({ node, ...props }: ComponentProps<"table"> & { node?: unknown }) {
  const focusable = useScrollFocus<HTMLElement>();
  const ref = useCallback(
    (box: HTMLDivElement | null) => focusable(box?.querySelector("table")?.parentElement ?? null),
    [focusable],
  );
  const Default = defaultComponents.table;
  return Default ? (
    <div
      ref={ref}
      className={cn(
        // One frame, the table's own. Its tools wait over the header's end for a pointer; without one they sit above.
        "group/table relative my-4 *:my-0 *:gap-1 *:rounded-none *:border-0 *:bg-transparent *:p-0 [&_table]:text-[0.875em]",
        "[&>div>div:last-child]:rounded-(--shape-lg) [&>div>div:last-child]:border-line [&>div>div:last-child]:bg-surface-raised",
        "[&>div>div:not(:last-child)]:rounded-md [&>div>div:not(:last-child)]:text-muted-foreground",
        "[@media(hover:hover)]:[&>div>div:not(:last-child)]:absolute [@media(hover:hover)]:[&>div>div:not(:last-child)]:top-1.5 [@media(hover:hover)]:[&>div>div:not(:last-child)]:right-1.5 [@media(hover:hover)]:[&>div>div:not(:last-child)]:z-10 [@media(hover:hover)]:[&>div>div:not(:last-child)]:bg-muted [@media(hover:hover)]:[&>div>div:not(:last-child)]:px-1 [@media(hover:hover)]:[&>div>div:not(:last-child)]:opacity-0",
        "[&>div>div:not(:last-child)]:transition-opacity [&>div>div:not(:last-child)]:duration-fast hover:[&>div>div:not(:last-child)]:opacity-100 focus-within:[&>div>div:not(:last-child)]:opacity-100",
      )}
    >
      <Default {...({ node } as object)} {...props} />
    </div>
  ) : (
    <table {...props} />
  );
}

const responseComponents = { code: MarkdownCode, table: MarkdownTable } as Components;

export const MessageResponse = memo(
  ({ className, components, plugins = streamdownPlugins, ...props }: MessageResponseProps) => {
    const merged = useMemo(
      () => (components ? { ...responseComponents, ...components } : responseComponents),
      [components],
    );
    const rendered = useMemo(() => plugins.renderers?.flatMap((renderer) => renderer.language) ?? [], [plugins]);
    return (
      <RenderedLanguages.Provider value={rendered}>
        <Streamdown
          lineNumbers={false}
          codeBlockMaxHeight={0}
          className={cn(
            "w-full min-w-0 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0",
            // A message is not a page: titles stay close to the text, set apart by space and the style's own weight.
            "[&_:is(h1,h2,h3,h4)]:mt-5 [&_:is(h1,h2,h3,h4)]:mb-1.5 [&_:is(h1,h2,h3,h4)]:font-heading [&_:is(h1,h2,h3,h4)]:text-balance [&_:is(h1,h2,h3,h4)]:leading-snug",
            "[&_h1]:text-[1.3em] [&_h2]:text-[1.17em] [&_h3]:text-[1.05em] [&_h4]:text-[1em]",
            // Tailwind's reset strips the list markers, and Streamdown leaves them to the page.
            "[&_:is(ul,ol)]:my-3 [&_:is(ul,ol)]:list-outside [&_:is(ul,ol)]:pl-[1.4em] [&_ul]:list-disc [&_ol]:list-decimal",
            "[&_li]:my-1 [&_li]:py-0 [&_li]:pl-[0.15em] [&_li]:marker:text-subtle-foreground [&_ol>li]:marker:tabular-nums",
            "[&_li_:is(ul,ol)]:my-1 [&_li_:is(ul,ol)]:pl-[1.2em]",
            "[&_hr]:my-5 [&_hr]:border-line",
            "[&_blockquote]:my-3 [&_blockquote]:border-l-2 [&_blockquote]:border-line-strong [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground [&_blockquote]:not-italic",
            className,
          )}
          plugins={plugins}
          components={merged}
          {...props}
        />
      </RenderedLanguages.Provider>
    );
  },
  (prevProps, nextProps) =>
    prevProps.children === nextProps.children &&
    prevProps.isAnimating === nextProps.isAnimating &&
    prevProps.components === nextProps.components,
);

MessageResponse.displayName = "MessageResponse";

export type MessageToolbarProps = ComponentProps<"div">;

export const MessageToolbar = ({ className, children, ...props }: MessageToolbarProps) => (
  <div className={cn("flex w-full items-center justify-between gap-4", className)} {...props}>
    {children}
  </div>
);
