"use client";

/**
 * Command center — the home of an agent app. It opens on the one thing that matters: what needs you.
 * Then the runs in progress, what finished, and a prompt that stays at the bottom to start another.
 *
 *   <CommandCenter needs={needs} runs={runs} recent={recent} agents={agents}
 *     onSubmit={({ text, agentId }) => start(text, agentId)} />
 *
 * Props: `needs` (`{ id, agent, title, since, content }[]`, oldest first: `content` is what answers it,
 * an `approval-card` for instance), `runs` (`{ id, agent, title, action, step, done?, total?,
 * startedAt }[]`), `recent` (`{ id, title, status, result?, at }[]`), `agents` (the choice under the
 * prompt), `agentId` / `defaultAgentId` / `onAgentChange`, `onSubmit({ text, agentId })`, `onOpen(id)`
 * (without it the runs and the results are plain text), `onStop(id)`, `suggestions` (shown when all is quiet), `offline`, `loading`, `locale`.
 * Parts: CommandCenter, CommandCenterNeed, CommandCenterRun, CommandCenterRecent, CommandCenterPrompt.
 * `/` goes to the prompt.
 */
import * as React from "react";
import { AgentAvatar } from "@/registry/agents/ui/agent-avatar";
import type { BotLook } from "@/registry/agents/ui/agent-mascot/agent-mascot";
import { ActionLoader } from "@/registry/ai/ui/action-loader";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "@/registry/ai/ui/prompt-input";
import { RunStatusMark } from "@/registry/ai/ui/run";
import { Suggestion, Suggestions } from "@/registry/ai/ui/suggestion";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { Button } from "@/registry/base/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/base/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { IconButton } from "@/registry/base/ui/icon-button";
import { RelativeTime } from "@/registry/base/ui/relative-time";
import { Skeleton } from "@/registry/base/ui/skeleton";
import { ChevronDown, CircleStop, WifiOff } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export interface CommandAgent {
  id: string;
  name: string;
  look?: BotLook;
  /** What it is good at, in the menu. */
  role?: string;
}
export interface CommandNeed {
  id: string;
  agent: CommandAgent;
  title: React.ReactNode;
  since: Date;
  /** What answers it: an approval, a question, a diff with its buttons. */
  content: React.ReactNode;
}
export interface CommandRun {
  id: string;
  agent: CommandAgent;
  title: string;
  action?: "think" | "tool" | "write" | "search";
  /** What it is doing right now. */
  step: string;
  done?: number;
  total?: number;
  startedAt: Date;
}
export interface CommandResult {
  id: string;
  title: string;
  status: "done" | "failed" | "stopped";
  result?: React.ReactNode;
  at: Date;
}

const rowButton =
  "cursor-pointer rounded-md text-left outline-none transition-colors duration-fast focus-visible:ring-2 focus-visible:ring-ring";

function Heading({ children, count }: { children: React.ReactNode; count?: number }) {
  return (
    <h2 className="flex items-baseline gap-2 text-sm font-medium">
      {children}
      {count ? <span className="font-normal text-muted-foreground tabular-nums">{count}</span> : null}
    </h2>
  );
}

/** Something waiting for you: one line, and the answer inside. */
export function CommandCenterNeed({
  need,
  locale,
  className,
  ...props
}: Omit<React.ComponentProps<typeof Collapsible>, "children"> & { need: CommandNeed; locale?: string }) {
  return (
    <Collapsible
      data-slot="command-center-need"
      className={cn("group/need border-t border-line", className)}
      {...props}
    >
      <CollapsibleTrigger
        className={cn(rowButton, "flex min-h-14 w-full items-center gap-3 py-2 hover:text-foreground")}
      >
        <AgentAvatar
          name={need.agent.name}
          look={need.agent.look}
          status="waiting"
          render="lowpoly"
          className="ml-[3px]"
        />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-medium text-pretty">{need.title}</span>
          <span className="block text-xs text-muted-foreground">
            {need.agent.name}, <RelativeTime date={need.since} locale={locale} tooltip={false} />
          </span>
        </span>
        <ChevronDown
          aria-hidden
          className="size-4 shrink-0 text-muted-foreground transition-transform duration-base group-data-[state=open]/need:rotate-180 motion-reduced:transition-none"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="overflow-hidden">
        <div className="pt-1 pb-5 @xl/command:pl-11">{need.content}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}

/** The steps as short bars: gone, now, to come. */
function Steps({ done, total }: { done: number; total: number }) {
  return (
    <span
      role="img"
      aria-label={`Step ${Math.min(done + 1, total)} of ${total}`}
      className="flex w-20 shrink-0 gap-[3px] @xl/command:w-28"
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={`${i}/${total}`}
          className={cn(
            "h-1 flex-1 rounded-full transition-colors duration-slow",
            i < done ? "bg-primary" : i === done ? "bg-primary/50 motion-safe:animate-pulse" : "bg-muted-foreground/25",
          )}
        />
      ))}
    </span>
  );
}

/** A run in progress: who, on what, and the step it is at. */
export function CommandCenterRun({
  run,
  locale,
  onOpen,
  onStop,
  className,
  ...props
}: React.ComponentProps<"li"> & {
  run: CommandRun;
  locale?: string;
  onOpen?: (id: string) => void;
  onStop?: (id: string) => void;
}) {
  return (
    <li
      data-slot="command-center-run"
      className={cn("group/run flex min-h-16 items-center gap-3 border-t border-line py-2.5", className)}
      {...props}
    >
      <AgentAvatar name={run.agent.name} look={run.agent.look} status="working" render="lowpoly" className="ml-[3px]" />
      <div className="min-w-0 flex-1">
        {onOpen ? (
          <button
            type="button"
            onClick={() => onOpen(run.id)}
            className={cn(rowButton, "block max-w-full truncate text-[15px] font-medium hover:underline")}
          >
            {run.title}
          </button>
        ) : (
          <p className="truncate text-[15px] font-medium">{run.title}</p>
        )}
        <ActionLoader action={run.action ?? "think"} size="sm" label={run.step} className="max-w-full text-[13px]" />
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        {run.total ? (
          <span className="@max-[22rem]/command:hidden">
            <Steps done={run.done ?? 0} total={run.total} />
          </span>
        ) : null}
        <RelativeTime
          date={run.startedAt}
          locale={locale}
          format="narrow"
          className="text-xs text-muted-foreground tabular-nums"
        />
      </div>
      {onStop ? (
        <IconButton label={`Stop: ${run.title}`} size="sm" onClick={() => onStop(run.id)} className="-mr-1.5">
          <CircleStop />
        </IconButton>
      ) : null}
    </li>
  );
}

export function CommandCenterRecent({
  items,
  locale,
  onOpen,
  className,
  ...props
}: React.ComponentProps<"ul"> & { items: CommandResult[]; locale?: string; onOpen?: (id: string) => void }) {
  return (
    <ul data-slot="command-center-recent" className={cn("-mx-2 grid grid-cols-1", className)} {...props}>
      {items.map((item) => {
        const row = "flex w-full items-start gap-2.5 px-2 py-2";
        const line = (
          <>
            <span className="flex h-5 shrink-0 items-center">
              <RunStatusMark status={item.status} />
            </span>
            <span className="min-w-0 flex-1 text-sm">
              <span className="block truncate">{item.title}</span>
              {item.result ? (
                <span
                  className={cn(
                    "block truncate text-xs tabular-nums",
                    item.status === "failed" ? "text-destructive" : "text-muted-foreground",
                  )}
                >
                  {item.result}
                </span>
              ) : null}
            </span>
            <RelativeTime
              date={item.at}
              locale={locale}
              format="narrow"
              tooltip={false}
              className="shrink-0 pt-0.5 text-xs text-muted-foreground tabular-nums"
            />
          </>
        );
        return (
          <li key={item.id}>
            {onOpen ? (
              <button
                type="button"
                onClick={() => onOpen(item.id)}
                className={cn(rowButton, row, "hover:bg-accent/60")}
              >
                {line}
              </button>
            ) : (
              <div className={row}>{line}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** The prompt, and who will do it. */
export function CommandCenterPrompt({
  agents,
  agentId,
  onAgentChange,
  onSubmit,
  placeholder = "What should happen next?",
  disabled,
  className,
}: {
  agents: CommandAgent[];
  agentId?: string;
  onAgentChange: (id: string) => void;
  onSubmit?: (request: { text: string; agentId?: string }) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}) {
  const agent = agents.find((a) => a.id === agentId) ?? agents[0];
  return (
    <PromptInput
      className={className}
      onSubmit={({ text }) => {
        if (text.trim()) onSubmit?.({ text: text.trim(), agentId: agent?.id });
      }}
    >
      <PromptInputTextarea placeholder={placeholder} aria-label={placeholder} disabled={disabled} />
      <PromptInputFooter>
        <PromptInputTools>
          {agent ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="ghost" size="sm" aria-label={`Agent: ${agent.name}`}>
                  <AgentAvatar name={agent.name} look={agent.look} size="sm" indicator="none" render="lowpoly" />
                  {agent.name}
                  <ChevronDown />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-64">
                <DropdownMenuRadioGroup value={agent.id} onValueChange={onAgentChange}>
                  {agents.map((item) => (
                    <DropdownMenuRadioItem key={item.id} value={item.id}>
                      <AgentAvatar name={item.name} look={item.look} size="sm" indicator="none" render="lowpoly" />
                      <span className="min-w-0">
                        <span className="block font-medium">{item.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">{item.role}</span>
                      </span>
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </PromptInputTools>
        <PromptInputSubmit disabled={disabled} />
      </PromptInputFooter>
    </PromptInput>
  );
}

export interface CommandCenterProps extends Omit<React.ComponentProps<"div">, "onSubmit"> {
  needs?: CommandNeed[];
  runs?: CommandRun[];
  recent?: CommandResult[];
  agents?: CommandAgent[];
  agentId?: string;
  defaultAgentId?: string;
  onAgentChange?: (id: string) => void;
  onSubmit?: (request: { text: string; agentId?: string }) => void;
  onOpen?: (id: string) => void;
  onStop?: (id: string) => void;
  /** First steps when nothing runs and nothing waits; a click sends one. */
  suggestions?: { title: string; description?: string }[];
  /** The machine the agents run on does not answer. */
  offline?: React.ReactNode;
  loading?: boolean;
  placeholder?: string;
  locale?: string;
}

export function CommandCenter({
  needs = [],
  runs = [],
  recent = [],
  agents = [],
  agentId: agentIdProp,
  defaultAgentId,
  onAgentChange,
  onSubmit,
  onOpen,
  onStop,
  suggestions = [],
  offline,
  loading = false,
  placeholder,
  locale,
  className,
  onKeyDown,
  ...props
}: CommandCenterProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const [agentId, setAgentId] = useControllableState({
    value: agentIdProp,
    defaultValue: defaultAgentId ?? agents[0]?.id ?? "",
    onChange: onAgentChange,
  });
  // The oldest one is open; the choice then belongs to the person.
  const [open, setOpen] = React.useState<string | null | undefined>(undefined);
  const shown = open === undefined || (open && !needs.some((need) => need.id === open)) ? needs[0]?.id : open;
  const quiet = !needs.length && !runs.length;
  const title = loading
    ? "One moment"
    : needs.length
      ? `${needs.length === 1 ? "One thing needs" : `${needs.length} things need`} you`
      : runs.length
        ? "Nothing needs you"
        : "All quiet";
  const line = loading
    ? "Asking your agents where they are."
    : runs.length
      ? `${runs.length} ${runs.length === 1 ? "run" : "runs"} in progress.`
      : offline
        ? "No run in progress that we know of."
        : "No run in progress. Start one below.";

  return (
    <div
      ref={root}
      data-slot="command-center"
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key !== "/" || event.defaultPrevented || event.metaKey || event.ctrlKey) return;
        if ((event.target as HTMLElement).closest("input, textarea, [contenteditable=true], [role=menu]")) return;
        event.preventDefault();
        root.current?.querySelector<HTMLElement>("[data-slot=command-center-prompt] textarea")?.focus();
      }}
      className={cn(
        "@container/command flex size-full min-h-[30rem] flex-col overflow-hidden text-foreground",
        className,
      )}
      {...props}
    >
      <div
        aria-busy={loading || undefined}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain [mask-image:linear-gradient(to_bottom,black_calc(100%-2rem),transparent)]"
      >
        <div className="mx-auto grid w-full max-w-6xl gap-x-16 gap-y-10 px-4 pt-8 pb-14 @3xl/command:px-8 @3xl/command:pt-12 @5xl/command:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="grid min-w-0 grid-cols-1 content-start gap-10">
            <header>
              <h1 className="type-display text-3xl leading-tight font-heading text-balance @3xl/command:text-4xl">
                {title}
              </h1>
              <p className="mt-1.5 text-muted-foreground">{line}</p>
              {offline ? (
                <p role="status" className="mt-4 flex items-start gap-2 text-sm text-warning">
                  <WifiOff aria-hidden className="mt-0.5 size-4 shrink-0" />
                  <span>{offline}</span>
                </p>
              ) : null}
            </header>
            {loading ? (
              <div className="grid gap-5">
                {[70, 55, 62].map((width) => (
                  <div key={width} className="flex items-center gap-3">
                    <Skeleton className="size-8 rounded-full" />
                    <div className="grid flex-1 gap-2">
                      <Skeleton className="h-4" style={{ width: `${width}%` }} />
                      <Skeleton className="h-3 w-1/4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
            {needs.length && !loading ? (
              <section aria-label="Needs you" className="border-b border-line">
                {needs.map((need) => (
                  <CommandCenterNeed
                    key={need.id}
                    need={need}
                    locale={locale}
                    open={need.id === shown}
                    onOpenChange={(on) => setOpen(on ? need.id : null)}
                  />
                ))}
              </section>
            ) : null}
            {runs.length && !loading ? (
              <section aria-label="In progress">
                <Heading count={runs.length}>In progress</Heading>
                <ul className="mt-2 border-b border-line">
                  {runs.map((run) => (
                    <CommandCenterRun key={run.id} run={run} locale={locale} onOpen={onOpen} onStop={onStop} />
                  ))}
                </ul>
              </section>
            ) : null}
            {quiet && !loading && suggestions.length ? (
              <Suggestions className="max-w-xl">
                {suggestions.map((item) => (
                  <Suggestion
                    key={item.title}
                    title={item.title}
                    description={item.description}
                    disabled={Boolean(offline)}
                    onClick={() => onSubmit?.({ text: item.title, agentId: agentId || undefined })}
                  />
                ))}
              </Suggestions>
            ) : null}
          </div>
          {recent.length && !loading ? (
            <section aria-label="Finished" className="min-w-0 @5xl/command:pt-3">
              <Heading>Finished</Heading>
              <CommandCenterRecent className="mt-2" items={recent} locale={locale} onOpen={onOpen} />
            </section>
          ) : null}
        </div>
      </div>
      <div
        data-slot="command-center-prompt"
        className="mx-auto grid w-full max-w-6xl shrink-0 gap-x-16 px-4 pb-4 @3xl/command:px-8 @3xl/command:pb-6 @5xl/command:grid-cols-[minmax(0,1fr)_18rem]"
      >
        <CommandCenterPrompt
          agents={agents}
          agentId={agentId}
          onAgentChange={setAgentId}
          onSubmit={onSubmit}
          placeholder={placeholder}
          disabled={Boolean(offline)}
        />
      </div>
    </div>
  );
}
