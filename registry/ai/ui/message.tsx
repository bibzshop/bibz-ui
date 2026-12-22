"use client";

/**
 * Message — one chat message: `from="user"` sits right in a bubble, `from="assistant"`
 * runs full width. Parts: `MessageContent`, `MessageResponse` (streaming markdown via
 * Streamdown; its code fences are `CodeBlock`s, coloured as they stream), `MessageActions` / `MessageAction`,
 * `MessageBranch*` (switch between alternative answers), `MessageToolbar`.
 * `MessageContent` takes `effect`: the user's bubble wears it (inherits the global effect);
 * the assistant's prose, which has no bubble, never does.
 */
import type { ComponentProps, HTMLAttributes, ReactElement } from "react";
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
import { type Components, defaultComponents, Streamdown } from "streamdown";
import type { MessageRole } from "@/registry/ai/lib/ai-types";
import { streamdownCode } from "@/registry/ai/lib/streamdown-code";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLanguage,
} from "@/registry/ai/ui/code-block";
import { Button } from "@/registry/base/ui/button";
import { ButtonGroup, ButtonGroupText } from "@/registry/base/ui/button-group";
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
        "group flex w-full min-w-0 max-w-[95%] flex-col gap-2",
        from === "user" ? "is-user ml-auto justify-end" : "is-assistant",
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
        "flex w-fit min-w-0 max-w-full flex-col gap-2 overflow-hidden break-words text-sm",
        "group-[.is-user]:ml-auto group-[.is-user]:rounded-(--card-radius) group-[.is-user]:bg-secondary group-[.is-user]:px-3.5 group-[.is-user]:py-2 group-[.is-user]:text-secondary-foreground",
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
  <div className={cn("flex items-center gap-1", className)} {...props}>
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
  ...props
}: MessageActionProps) => {
  const button = (
    <Button size={size} type="button" variant={variant} {...props}>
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

export type MessageBranchSelectorProps = ComponentProps<typeof ButtonGroup>;

export const MessageBranchSelector = ({ className, ...props }: MessageBranchSelectorProps) => {
  const { totalBranches } = useMessageBranch();

  // Don't render if there's only one branch
  if (totalBranches <= 1) {
    return null;
  }

  return (
    <ButtonGroup
      className={cn("[&>*:not(:first-child)]:rounded-l-md [&>*:not(:last-child)]:rounded-r-md", className)}
      orientation="horizontal"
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
    <ButtonGroupText
      className={cn("border-none bg-transparent text-muted-foreground shadow-none", className)}
      {...props}
    >
      {format(currentBranch + 1, totalBranches)}
    </ButtonGroupText>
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

/** A fence is a `CodeBlock`; code in a sentence is a quiet chip that wraps with it. */
function MarkdownCode({ node, className, children, ...props }: CodeProps) {
  if (!("data-block" in props)) {
    return (
      <code
        data-slot="inline-code"
        className={cn("rounded-sm bg-muted box-decoration-clone px-1 py-0.5 font-mono text-[0.875em]", className)}
        {...props}
      >
        {children}
      </code>
    );
  }
  const language = /language-(\S+)/.exec(className ?? "")?.[1] ?? "";
  const Default = defaultComponents.code;
  if (language === DIAGRAM && Default) {
    return (
      <Default className={className} {...({ node } as object)} {...props}>
        {children}
      </Default>
    );
  }
  return (
    <CodeBlock code={textOf(children)} language={language || "text"} effect="none" className="my-3">
      <CodeBlockHeader>
        <CodeBlockLanguage />
        <CodeBlockActions>
          <CodeBlockCopyButton />
        </CodeBlockActions>
      </CodeBlockHeader>
    </CodeBlock>
  );
}

const responseComponents = { code: MarkdownCode } as Components;

export const MessageResponse = memo(
  ({ className, components, ...props }: MessageResponseProps) => {
    const merged = useMemo(
      () => (components ? { ...responseComponents, ...components } : responseComponents),
      [components],
    );
    return (
      <Streamdown
        className={cn(
          "size-full [&>*:first-child]:mt-0 [&>*:last-child]:mb-0",
          // Tailwind's reset strips the list markers, and Streamdown leaves them to the page.
          "[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5",
          "[&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5",
          "[&_li]:my-1 [&_li]:marker:text-muted-foreground",
          "[&_ul_ul]:my-1 [&_ol_ol]:my-1",
          "[&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground",
          className,
        )}
        plugins={streamdownPlugins}
        components={merged}
        {...props}
      />
    );
  },
  (prevProps, nextProps) =>
    prevProps.children === nextProps.children && nextProps.isAnimating === prevProps.isAnimating,
);

MessageResponse.displayName = "MessageResponse";

export type MessageToolbarProps = ComponentProps<"div">;

export const MessageToolbar = ({ className, children, ...props }: MessageToolbarProps) => (
  <div className={cn("mt-4 flex w-full items-center justify-between gap-4", className)} {...props}>
    {children}
  </div>
);
