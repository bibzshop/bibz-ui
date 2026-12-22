"use client";

/**
 * Chat — a full chat screen assembled from the AI parts: the conversation (user and
 * agent turns, activity threads, sources, citations, actions, follow-ups), an empty
 * state with starter prompts, and the composer (attachments, dictation, model
 * picker, submit/stop; the draft and its files stay when the thread fills or empties). It holds only the draft (in the composer: typing renders nothing of the
 * thread); messages, status and every action
 * come in as props, so any runtime (the AI SDK, your own stream) can drive it.
 * Props: `turns`, `status`, `onSubmit({ text, files })`, `onStop`, `suggestions`,
 * `starters`, `models`/`selectedModelId`/`onSelectModel`, `agentName`, `avatar`,
 * `faviconUrl`, `onSpeak`, `onRegenerate` (the last answer), `onFeedback(turnKey, value)`,
 * `attachments`, `speech`, `tools` (rows of the add menu), `contextUsage` (a ring),
 * `placeholder`, `queue`, `header`, `emptyState`, `autoHideComposer`, `effect`.
 * The composer sits over the bottom of the thread (which fades under it), slides away while
 * the reader scrolls up and comes back as they scroll down, tap its place or type; it rides
 * above a phone's keyboard and clears the home bar. A button brings the reader back down,
 * with the number of messages that arrived meanwhile.
 *
 * Its own parts ship with it and work alone: `UserTurn` (`user-turn`), `AgentTurn`
 * (`agent-turn`: activity threads, prose, sources, follow-ups) and `TurnActions`
 * (`turn-actions`: copy, listen, cost).
 */
import * as React from "react";

import type { ChatStatus } from "@/registry/ai/lib/ai-types";
import { AgentTurn, type AgentTurnData, type AgentTurnProps } from "@/registry/ai/ui/agent-turn";
import {
  Conversation,
  ConversationComposer,
  ConversationContent,
  ConversationEmptyState,
  type ConversationProps,
  ConversationScrollButton,
  useConversationComposer,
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
  PromptInputUsage,
} from "@/registry/ai/ui/prompt-input";
import type { FaviconUrl } from "@/registry/ai/ui/sources";
import { SpeechInput } from "@/registry/ai/ui/speech-input";
import { Suggestion, Suggestions } from "@/registry/ai/ui/suggestion";
import type { TurnFeedback } from "@/registry/ai/ui/turn-actions";
import { UserTurn } from "@/registry/ai/ui/user-turn";
import { Sparkles } from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";

/** One turn of the conversation: a user message, or everything the agent did after it. */
export type ChatTurn =
  { readonly kind: "user"; readonly key: string; readonly text: string } | ({ readonly kind: "agent" } & AgentTurnData);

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
  /** How full the model's context is: a ring in the composer. */
  readonly contextUsage?: { readonly used: number; readonly total: number } | undefined;
  /** More rows in the composer's add menu (`PromptInputActionMenuItem`s: tools, connectors). */
  readonly tools?: React.ReactNode | undefined;
  /** Enter sends while an answer streams too: your runtime queues the message, or steers with it. */
  readonly queue?: boolean | undefined;
  /** The composer slides away while the reader scrolls up. Default true. */
  readonly autoHideComposer?: boolean | undefined;
  /** The composer's material; defaults to the page's effect. */
  readonly effect?: EffectProp | undefined;
  readonly className?: string | undefined;
}

const UserRow = React.memo(UserTurn);

/** A turn renders again when it changes, not when the one below it streams. */
const AgentRow = React.memo(function AgentRow({
  onRate,
  ...props
}: Omit<AgentTurnProps, "onFeedback"> & {
  readonly onRate?: ((turnKey: string, value: TurnFeedback | null) => void) | undefined;
}) {
  const { key } = props.turn;
  return <AgentTurn {...props} onFeedback={onRate ? (value) => onRate(key, value) : undefined} />;
});

type ComposerProps = Pick<
  ChatProps,
  | "attachments"
  | "contextUsage"
  | "effect"
  | "models"
  | "onAudioRecorded"
  | "onSelectModel"
  | "onStop"
  | "placeholder"
  | "queue"
  | "selectedModelId"
  | "speech"
  | "status"
  | "tools"
> & { readonly onSend: (message: PromptInputMessage) => void | Promise<void> };

/** The composer holds the draft, so a keystroke renders this and nothing of the thread. */
function ChatComposer({
  attachments,
  contextUsage,
  effect,
  models,
  onAudioRecorded,
  onSelectModel,
  onSend,
  onStop,
  placeholder,
  queue,
  selectedModelId,
  speech,
  status,
  tools,
}: ComposerProps) {
  const [draft, setDraft] = React.useState("");
  const send = (message: PromptInputMessage) => {
    if (!message.text.trim() && message.files.length === 0) return undefined;
    setDraft("");
    return onSend(message);
  };
  return (
    <PromptInput onSubmit={send} multiple globalDrop={false} status={status} queue={queue} effect={effect}>
      {attachments ? (
        <PromptInputHeader>
          <PromptInputAttachments />
        </PromptInputHeader>
      ) : null}
      <PromptInputTextarea value={draft} onChange={(e) => setDraft(e.currentTarget.value)} placeholder={placeholder} />
      <PromptInputFooter>
        <PromptInputTools>
          {attachments || tools ? (
            <PromptInputActionMenu>
              <PromptInputActionMenuTrigger />
              <PromptInputActionMenuContent>
                {attachments ? <PromptInputActionAddAttachments /> : null}
                {tools}
              </PromptInputActionMenuContent>
            </PromptInputActionMenu>
          ) : null}
          {models && models.length > 0 ? (
            <ModelSelector
              models={models}
              selectedModelId={selectedModelId}
              onSelectModel={onSelectModel}
              compact
              side="top"
              effect={effect}
            />
          ) : null}
        </PromptInputTools>
        <PromptInputTools>
          {contextUsage ? <PromptInputUsage used={contextUsage.used} total={contextUsage.total} /> : null}
          {speech ? (
            <SpeechInput
              size="icon-sm"
              onTranscriptionChange={(text) => setDraft((d) => (d ? `${d} ${text}` : text))}
              onAudioRecorded={onAudioRecorded}
            />
          ) : null}
          <PromptInputSubmit status={status} onStop={onStop} />
        </PromptInputTools>
      </PromptInputFooter>
    </PromptInput>
  );
}

type ThreadHandle = Extract<ConversationProps["contextRef"], React.RefObject<unknown>>;

/** Stands in for the thread while it is empty: its own scroller, which reads from the top. */
function EmptyThread({ thread, children }: { thread: ThreadHandle; children: React.ReactNode }) {
  const { reveal } = useConversationComposer();
  const show = React.useRef(reveal);
  show.current = reveal;
  // A thread cleared while its reader was scrolled up: the composer comes back, and the next answer is followed.
  React.useEffect(() => {
    show.current();
    void thread.current?.scrollToBottom("instant");
  }, [thread]);
  return (
    <div className="flex size-full flex-col overflow-y-auto px-3 pt-6 pb-[calc(var(--conversation-composer-space,0px)+1.5rem)] @md/chat:px-4">
      {children}
    </div>
  );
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
  contextUsage,
  tools,
  queue = false,
  autoHideComposer = true,
  effect,
  className,
}: ChatProps) {
  const busy = status === "submitted" || status === "streaming";

  // The app's handlers may change at every render: the turns read the latest without rendering for it.
  const latest = React.useRef({ onSubmit, onRegenerate, onFeedback, onSpeak });
  latest.current = { onSubmit, onRegenerate, onFeedback, onSpeak };
  const [stable] = React.useState(() => ({
    sendText: (text: string) => void latest.current.onSubmit({ text, files: [] }),
    regenerate: () => latest.current.onRegenerate?.(),
    rate: (key: string, value: TurnFeedback | null) => latest.current.onFeedback?.(key, value),
    speak: (text: string, signal: AbortSignal) => latest.current.onSpeak?.(text, signal) ?? Promise.resolve(),
  }));

  const lastAgent = turns.findLastIndex((t) => t.kind === "agent");
  const empty = turns.length === 0;
  const thread: ThreadHandle = React.useRef(null);

  return (
    <div className={cn("@container/chat flex size-full min-h-0 flex-col", className)}>
      {header}
      {/* One place for the composer, thread or no thread: moved, it would lose the draft and the files. */}
      <Conversation contextRef={thread} className="min-h-0">
        {empty ? (
          <EmptyThread thread={thread}>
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
                          onClick={() => stable.sendText(s.prompt ?? s.title)}
                        />
                      ))}
                    </Suggestions>
                  ) : null}
                </div>
              </ConversationEmptyState>
            )}
          </EmptyThread>
        ) : (
          <ConversationContent className="mx-auto w-full max-w-3xl gap-6 px-3 pt-6 @md/chat:px-4">
            {turns.map((turn, i) =>
              turn.kind === "user" ? (
                <UserRow key={turn.key} text={turn.text} />
              ) : (
                <AgentRow
                  key={turn.key}
                  turn={turn}
                  agentName={agentName}
                  avatar={avatar}
                  faviconUrl={faviconUrl}
                  onSpeak={onSpeak && stable.speak}
                  isLast={i === lastAgent && i === turns.length - 1}
                  suggestions={i === lastAgent ? suggestions : undefined}
                  onPickSuggestion={busy ? undefined : stable.sendText}
                  onRegenerate={onRegenerate && i === lastAgent && !busy ? stable.regenerate : undefined}
                  onRate={onFeedback && stable.rate}
                />
              ),
            )}
          </ConversationContent>
        )}
        {empty ? null : <ConversationScrollButton streaming={busy} />}
        <ConversationComposer autoHide={autoHideComposer && !empty}>
          <div className="mx-auto w-full max-w-3xl px-3 @md/chat:px-4 @md/chat:pb-1">
            <ChatComposer
              attachments={attachments}
              contextUsage={contextUsage}
              effect={effect}
              models={models}
              onAudioRecorded={onAudioRecorded}
              onSelectModel={onSelectModel}
              onSend={onSubmit}
              onStop={onStop}
              placeholder={placeholder}
              queue={queue}
              selectedModelId={selectedModelId}
              speech={speech}
              status={status}
              tools={tools}
            />
          </div>
        </ConversationComposer>
      </Conversation>
    </div>
  );
}
