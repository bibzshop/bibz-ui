"use client";

/**
 * Chat — a full chat screen assembled from the AI parts: the conversation (user and
 * agent turns, activity threads, sources, citations, actions, follow-ups), an empty
 * state with starter prompts, and the composer (attachments, dictation, model
 * picker, submit/stop). It holds only the draft; messages, status and every action
 * come in as props, so any runtime (the AI SDK, your own stream) can drive it.
 * Props: `turns`, `status`, `onSubmit({ text, files })`, `onStop`, `suggestions`,
 * `starters`, `models`/`selectedModelId`/`onSelectModel`, `agentName`, `avatar`,
 * `faviconUrl`, `onSpeak`, `onRegenerate` (the last answer), `onFeedback(turnKey, value)`,
 * `attachments`, `speech`, `placeholder`, `header`, `emptyState`.
 * The composer stays at the bottom (the thread fades under it, and it clears a
 * phone's home bar); a button brings the reader back down when they scroll up.
 *
 * Its own parts ship with it and work alone: `UserTurn` (`user-turn`), `AgentTurn`
 * (`agent-turn`: activity threads, prose, sources, follow-ups) and `TurnActions`
 * (`turn-actions`: copy, listen, cost).
 */
import * as React from "react";

import type { ChatStatus } from "@/registry/ai/lib/ai-types";
import { type AgentTurnData, AgentTurn } from "@/registry/ai/ui/agent-turn";
import type { TurnFeedback } from "@/registry/ai/ui/turn-actions";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/registry/ai/ui/conversation";
import { type ModelOption, ModelSelector } from "@/registry/ai/ui/model-selector";
import {
  PromptInput,
  PromptInputActionAddAttachments,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuTrigger,
  PromptInputAttachments,
  PromptInputFooter,
  PromptInputHeader,
  type PromptInputMessage,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "@/registry/ai/ui/prompt-input";
import type { FaviconUrl } from "@/registry/ai/ui/sources";
import { SpeechInput } from "@/registry/ai/ui/speech-input";
import { Suggestion, Suggestions } from "@/registry/ai/ui/suggestion";
import { UserTurn } from "@/registry/ai/ui/user-turn";
import { Sparkles } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

/** One turn of the conversation: a user message, or everything the agent did after it. */
export type ChatTurn =
  | { readonly kind: "user"; readonly key: string; readonly text: string }
  | ({ readonly kind: "agent" } & AgentTurnData);

export interface ChatStarter {
  readonly title: string;
  readonly description?: string | undefined;
  /** Sent as is; the title when absent. */
  readonly prompt?: string | undefined;
}

export interface ChatProps {
  readonly turns: readonly ChatTurn[];
  readonly status?: ChatStatus | undefined;
  readonly onSubmit: (message: PromptInputMessage) => void | Promise<void>;
  /** Stop the answer: the send button turns into stop while it streams. */
  readonly onStop?: (() => void) | undefined;
  /** Follow-ups under the last answer. */
  readonly suggestions?: readonly string[] | undefined;
  /** Prompts offered on an empty conversation. */
  readonly starters?: readonly ChatStarter[] | undefined;
  readonly models?: readonly ModelOption[] | undefined;
  readonly selectedModelId?: string | undefined;
  readonly onSelectModel?: ((modelId: string | undefined) => void) | undefined;
  readonly agentName?: string | undefined;
  readonly avatar?: React.ReactNode | undefined;
  readonly faviconUrl?: FaviconUrl;
  readonly onSpeak?: ((text: string, signal: AbortSignal) => Promise<void>) | undefined;
  /** Regenerate the last answer: a button under it. */
  readonly onRegenerate?: (() => void) | undefined;
  /** Thumbs under each answer; `null` when a rating is taken back. */
  readonly onFeedback?: ((turnKey: string, value: TurnFeedback | null) => void) | undefined;
  /** Let the user attach files (picker, paste, drop). */
  readonly attachments?: boolean | undefined;
  /** Show the dictation button (browser recognition, or `onAudioRecorded`). */
  readonly speech?: boolean | undefined;
  readonly onAudioRecorded?: ((audio: Blob) => Promise<string>) | undefined;
  readonly placeholder?: string | undefined;
  /** Above the thread: a title bar, your own actions. */
  readonly header?: React.ReactNode | undefined;
  /** Replaces the default empty state. */
  readonly emptyState?: React.ReactNode | undefined;
  readonly emptyTitle?: string | undefined;
  readonly emptyDescription?: string | undefined;
  readonly className?: string | undefined;
}

export function Chat({
  turns,
  status = "ready",
  onSubmit,
  onStop,
  suggestions,
  starters,
  models,
  selectedModelId,
  onSelectModel,
  agentName,
  avatar,
  faviconUrl,
  onSpeak,
  onRegenerate,
  onFeedback,
  attachments = false,
  speech = false,
  onAudioRecorded,
  placeholder = "Ask anything…",
  header,
  emptyState,
  emptyTitle = "How can I help?",
  emptyDescription = "Ask a question, or start from one of these.",
  className,
}: ChatProps) {
  const [draft, setDraft] = React.useState("");
  const busy = status === "submitted" || status === "streaming";

  const send = (message: PromptInputMessage) => {
    if (!message.text.trim() && message.files.length === 0) return;
    setDraft("");
    return onSubmit(message);
  };
  const sendText = (text: string) => void send({ text, files: [] });

  const lastAgent = turns.findLastIndex((t) => t.kind === "agent");

  return (
    <div className={cn("@container/chat flex size-full min-h-0 flex-col", className)}>
      {header}
      {turns.length === 0 ? (
        // Outside the sticky scroller: an empty thread reads from the top.
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-6 @md/chat:px-4">
          {emptyState ?? (
            <ConversationEmptyState className="min-h-64 p-2 md:p-4">
              <div className="flex w-full max-w-lg flex-col items-center gap-4 text-center">
                <span className="flex size-9 animate-pop-in items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Sparkles className="size-5" />
                </span>
                <div className="animate-enter space-y-1 [--stagger:1]">
                  <h3 className="font-medium text-lg tracking-tight">{emptyTitle}</h3>
                  <p className="text-muted-foreground text-sm">{emptyDescription}</p>
                </div>
                {starters && starters.length > 0 ? (
                  <Suggestions className="grid w-full gap-2 @md/chat:grid-cols-2 [&_[data-slot=suggestion]]:h-full">
                    {starters.map((s) => (
                      <Suggestion
                        key={s.title}
                        title={s.title}
                        description={s.description}
                        disabled={busy}
                        onClick={() => sendText(s.prompt ?? s.title)}
                      />
                    ))}
                  </Suggestions>
                ) : null}
              </div>
            </ConversationEmptyState>
          )}
        </div>
      ) : (
        <Conversation className="min-h-0">
          <ConversationContent className="mx-auto w-full max-w-3xl gap-6 px-3 pt-6 pb-10 @md/chat:px-4">
            {turns.map((turn, i) =>
              turn.kind === "user" ? (
                <UserTurn key={turn.key} text={turn.text} />
              ) : (
                <AgentTurn
                  key={turn.key}
                  turn={turn}
                  agentName={agentName}
                  avatar={avatar}
                  faviconUrl={faviconUrl}
                  onSpeak={onSpeak}
                  isLast={i === lastAgent && i === turns.length - 1}
                  suggestions={suggestions}
                  onPickSuggestion={busy ? undefined : sendText}
                  onRegenerate={onRegenerate && i === lastAgent && !busy ? onRegenerate : undefined}
                  onFeedback={onFeedback ? (value) => onFeedback(turn.key, value) : undefined}
                />
              ),
            )}
          </ConversationContent>
          <ConversationScrollButton className="z-10" />
        </Conversation>
      )}

      {/* The thread fades out under the composer rather than being cut by a line. */}
      <div className="relative mx-auto w-full max-w-3xl shrink-0 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] @md/chat:px-4 @md/chat:pb-4">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 -top-8 h-8 bg-linear-to-t from-background to-transparent"
        />
        <PromptInput onSubmit={send} multiple globalDrop={false}>
          {attachments ? (
            <PromptInputHeader>
              <PromptInputAttachments />
            </PromptInputHeader>
          ) : null}
          <PromptInputTextarea
            value={draft}
            onChange={(e) => setDraft(e.currentTarget.value)}
            placeholder={placeholder}
          />
          <PromptInputFooter>
            <PromptInputTools>
              {attachments ? (
                <PromptInputActionMenu>
                  <PromptInputActionMenuTrigger />
                  <PromptInputActionMenuContent>
                    <PromptInputActionAddAttachments />
                  </PromptInputActionMenuContent>
                </PromptInputActionMenu>
              ) : null}
              {speech ? (
                <SpeechInput
                  size="icon-sm"
                  onTranscriptionChange={(text) => setDraft((d) => (d ? `${d} ${text}` : text))}
                  onAudioRecorded={onAudioRecorded}
                />
              ) : null}
              {models && models.length > 0 ? (
                <ModelSelector
                  models={models}
                  selectedModelId={selectedModelId}
                  onSelectModel={onSelectModel}
                  compact
                  className="border-0 bg-transparent shadow-none"
                />
              ) : null}
            </PromptInputTools>
            <PromptInputSubmit
              status={status}
              onStop={onStop}
              disabled={!busy && !attachments && draft.trim().length === 0}
            />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  );
}
