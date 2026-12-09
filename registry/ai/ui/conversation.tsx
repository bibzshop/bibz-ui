"use client";

/**
 * Conversation — the scrolling thread that sticks to the bottom while content
 * streams in, stops following as soon as the reader scrolls up, and offers a
 * button back down. Parts: `Conversation`, `ConversationContent`,
 * `ConversationEmptyState`, `ConversationScrollButton`, `ConversationDownload`.
 */
import type { ComponentProps, ReactNode } from "react";
import { useCallback } from "react";
import { StickToBottom, useStickToBottomContext } from "use-stick-to-bottom";

import type { MessageLike } from "@/registry/ai/lib/ai-types";
import { Button } from "@/registry/base/ui/button";
import { Empty } from "@/registry/base/ui/empty";
import { ArrowDownIcon, DownloadIcon } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export type ConversationProps = ComponentProps<typeof StickToBottom>;

export const Conversation = ({ className, ...props }: ConversationProps) => (
  <StickToBottom
    className={cn("relative min-h-0 flex-1 overflow-y-hidden", className)}
    initial="smooth"
    resize="smooth"
    role="log"
    {...props}
  />
);

export type ConversationContentProps = ComponentProps<typeof StickToBottom.Content>;

export const ConversationContent = ({ className, ...props }: ConversationContentProps) => (
  <StickToBottom.Content className={cn("flex flex-col gap-8 p-4", className)} {...props} />
);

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

export type ConversationScrollButtonProps = ComponentProps<typeof Button> & {
  label?: string;
};

export const ConversationScrollButton = ({
  className,
  label = "Scroll to the latest message",
  ...props
}: ConversationScrollButtonProps) => {
  const { isAtBottom, scrollToBottom } = useStickToBottomContext();

  const handleScrollToBottom = useCallback(() => {
    void scrollToBottom();
  }, [scrollToBottom]);

  // Always mounted, so it can fade and drop out instead of vanishing.
  return (
    <Button
      className={cn(
        "absolute bottom-4 left-[50%] translate-x-[-50%] rounded-full shadow-(--card-shadow) dark:bg-background dark:hover:bg-muted",
        "transition-[opacity,translate,scale] duration-base ease-standard",
        isAtBottom && "pointer-events-none translate-y-2 scale-90 opacity-0",
        className,
      )}
      onClick={handleScrollToBottom}
      size="icon"
      type="button"
      variant="outline"
      aria-label={label}
      aria-hidden={isAtBottom || undefined}
      tabIndex={isAtBottom ? -1 : undefined}
      title={label}
      data-state={isAtBottom ? "hidden" : "visible"}
      {...props}
    >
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
      className={cn("absolute top-4 right-4 rounded-full dark:bg-background dark:hover:bg-muted", className)}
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
