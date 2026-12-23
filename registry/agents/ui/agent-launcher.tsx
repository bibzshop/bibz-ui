/**
 * AgentLauncher — the launch dialog: pick an agent from a strip of faces (it
 * types while you type), write the task, adjust model, permission mode and
 * project under it, launch. Presentational: it reports the choice
 * through `onLaunch`, it runs nothing. Adapted from Maestro
 * (`features/agents/launcher.tsx`), Leo's own code: the stores, RPC, launch
 * card and i18n became props.
 *
 *   <AgentLauncher open={open} onOpenChange={setOpen} agents={agents}
 *     projects={projects} models={models} onLaunch={(launch) => start(launch)} />
 *
 * Enter launches, Shift+Enter is a new line, Escape closes.
 *
 * Parts: AgentLauncher (the Dialog), AgentLauncherPanel (the same content
 * inline). Props: `agents` (AgentSummary + optional `permissionMode`),
 * `agentId` / `defaultAgentId` / `onAgentChange`, `projects`, `models`,
 * `defaultProjectId`, `onLaunch({ agentId, projectId, prompt, model,
 * permissionMode })`, `pending`, `labels`.
 */
import * as React from "react";

import { AgentAvatar } from "@/registry/agents/ui/agent-avatar";
import type { AgentSummary } from "@/registry/agents/ui/agent-card";
import { AgentMascot, DEFAULT_BOT_LOOK } from "@/registry/agents/ui/agent-mascot/agent-mascot";
import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { Button } from "@/registry/base/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/registry/base/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Textarea } from "@/registry/base/ui/textarea";
import { ChevronDown, Cpu, Folder, Play, ShieldCheck } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type LaunchPermissionMode = "normal" | "plan" | "acceptEdits" | "bypassPermissions";

export interface LaunchableAgent extends AgentSummary {
  permissionMode?: LaunchPermissionMode;
}

export interface AgentLaunch {
  agentId: string;
  projectId: string | undefined;
  prompt: string;
  /** Undefined: the agent's own model. */
  model: string | undefined;
  permissionMode: LaunchPermissionMode;
}

export interface AgentLauncherLabels {
  title: string;
  description: string;
  agents: string;
  model: string;
  defaultModel: string;
  mode: string;
  modes: Record<LaunchPermissionMode, string>;
  project: string;
  noProject: string;
  prompt: (agent: string) => string;
  /** The launch button's tooltip. */
  keys: string;
  launch: string;
  launching: string;
}

const DEFAULT_LABELS: AgentLauncherLabels = {
  title: "Launch an agent",
  description: "Pick an agent, say what to do, launch.",
  agents: "Agents",
  model: "Model",
  defaultModel: "Agent's model",
  mode: "Permission mode",
  modes: { normal: "Normal", plan: "Plan", acceptEdits: "Auto-edit", bypassPermissions: "No guard rails" },
  project: "Project",
  noProject: "No project",
  prompt: (agent) => `What should ${agent} do?`,
  keys: "Enter launches, Shift+Enter is a new line",
  launch: "Launch",
  launching: "Launching…",
};

const MODES: readonly LaunchPermissionMode[] = ["normal", "plan", "acceptEdits", "bypassPermissions"];

function Chip({
  label,
  value,
  icon,
  danger,
  current,
  items,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  danger?: boolean;
  /** The key of the chosen item. */
  current: string;
  items: { key: string; label: React.ReactNode; onSelect: () => void }[];
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="xs"
          aria-label={`${label}: ${value}`}
          data-slot="agent-launcher-chip"
          data-danger={danger || undefined}
          className="max-w-full min-w-0 gap-1.5 px-2 tracking-normal text-muted-foreground normal-case data-danger:text-destructive"
        >
          {icon}
          <span className="truncate font-normal">{value}</span>
          <ChevronDown aria-hidden="true" className="size-3 opacity-70" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-48">
        <DropdownMenuRadioGroup value={current} onValueChange={(key) => items.find((i) => i.key === key)?.onSelect()}>
          {items.map((item) => (
            <DropdownMenuRadioItem key={item.key} value={item.key}>
              {item.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export interface AgentLauncherPanelProps extends Omit<React.ComponentProps<"div">, "defaultValue"> {
  agents: readonly LaunchableAgent[];
  agentId?: string;
  defaultAgentId?: string;
  onAgentChange?: (agentId: string) => void;
  projects?: readonly { value: string; label: string }[];
  defaultProjectId?: string;
  models?: readonly { id: string; name: string }[];
  onLaunch?: (launch: AgentLaunch) => void;
  /** Shows "Launching…" and blocks a second launch. */
  pending?: boolean;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  labels?: Partial<Omit<AgentLauncherLabels, "modes">> & { modes?: Partial<AgentLauncherLabels["modes"]> };
}

function AgentLauncherPanel({
  agents,
  agentId,
  defaultAgentId,
  onAgentChange,
  projects = [],
  defaultProjectId,
  models = [],
  onLaunch,
  pending = false,
  effect = "inherit",
  labels: labelsInput,
  className,
  ...props
}: AgentLauncherPanelProps) {
  const l = { ...DEFAULT_LABELS, ...labelsInput, modes: { ...DEFAULT_LABELS.modes, ...labelsInput?.modes } };
  const [ownAgent, setOwnAgent] = React.useState(defaultAgentId ?? agents[0]?.id);
  const currentId = agentId ?? ownAgent;
  const agent = agents.find((a) => a.id === currentId) ?? agents[0];
  const [project, setProject] = React.useState(defaultProjectId ?? projects[0]?.value);
  const [model, setModel] = React.useState<string | undefined>(undefined);
  const [mode, setMode] = React.useState<LaunchPermissionMode | undefined>(undefined);
  const [prompt, setPrompt] = React.useState("");
  const [typingAt, setTypingAt] = React.useState(0);
  const [, rerender] = React.useState(0);
  const typing = Date.now() - typingAt < 1200;
  React.useEffect(() => {
    if (!typing) return;
    const timer = setTimeout(() => rerender((n) => n + 1), 1200);
    return () => clearTimeout(timer);
  }, [typing]);
  if (!agent) return null;
  const permission = mode ?? agent.permissionMode ?? "normal";
  const choose = (id: string) => {
    if (agentId === undefined) setOwnAgent(id);
    onAgentChange?.(id);
    setModel(undefined);
    setMode(undefined);
  };
  const launch = () => {
    if (pending || prompt.trim() === "") return;
    onLaunch?.({ agentId: agent.id, projectId: project, prompt: prompt.trim(), model, permissionMode: permission });
  };
  const modelName = model ? (models.find((m) => m.id === model)?.name ?? model) : (agent.model ?? l.defaultModel);
  return (
    <div
      data-slot="agent-launcher"
      {...effectProps(effect)}
      className={cn("flex min-w-0 flex-col", effectClass(effect), className)}
      {...props}
    >
      <div
        role="tablist"
        aria-label={l.agents}
        data-slot="agent-launcher-agents"
        className="scroll-fade-x relative flex gap-1 overflow-x-auto border-b border-line px-3 py-2 [scrollbar-width:none]"
        onKeyDown={(event) => {
          if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
          const at = agents.findIndex((a) => a.id === agent.id);
          const next = agents[(at + (event.key === "ArrowRight" ? 1 : -1) + agents.length) % agents.length];
          if (!next) return;
          event.preventDefault();
          choose(next.id);
          (event.currentTarget.querySelector(`[data-agent="${next.id}"]`) as HTMLElement | null)?.focus();
        }}
      >
        <SelectionMark active='[aria-selected="true"]' className="rounded-full border-2 border-primary" />
        {agents.map((a) => {
          const active = a.id === agent.id;
          return (
            <button
              key={a.id}
              type="button"
              role="tab"
              data-agent={a.id}
              aria-selected={active}
              title={a.name}
              tabIndex={active ? 0 : -1}
              onClick={() => choose(a.id)}
              className="relative grid shrink-0 cursor-pointer place-items-center rounded-full p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="sr-only">{a.name}</span>
              <AgentAvatar
                name={a.name}
                {...(a.look ? { look: a.look } : {})}
                {...(a.avatarSrc ? { src: a.avatarSrc } : {})}
                animate="never"
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-3 p-4">
        <div
          data-slot="agent-launcher-stage"
          {...effectProps(effect)}
          className={cn(
            "grid h-16 w-20 shrink-0 place-items-center overflow-hidden rounded-(--shape-lg) bg-muted",
            effectClass(effect),
          )}
        >
          <AgentMascot
            look={agent.look ?? DEFAULT_BOT_LOOK}
            mood={pending ? "celebrating" : typing ? "working" : "idle"}
            work="typing"
            frozen={!pending && !typing}
            size={40}
            seed={11}
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="m-0 truncate text-base type-display">{agent.name}</div>
          {agent.description ? (
            <p className="m-0 line-clamp-2 text-sm text-muted-foreground">{agent.description}</p>
          ) : null}
        </div>
      </div>
      <div className="flex flex-col gap-2 px-4 pb-4">
        <Textarea
          data-slot="agent-launcher-prompt"
          aria-label={l.prompt(agent.name)}
          placeholder={l.prompt(agent.name)}
          rows={2}
          value={prompt}
          onChange={(event) => {
            setPrompt(event.target.value);
            setTypingAt(Date.now());
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              launch();
            }
          }}
          className="max-h-40 min-h-16"
        />
        <div className="flex flex-wrap items-center gap-1">
          <div className="-ml-2 flex min-w-0 flex-1 flex-wrap items-center">
            <Chip
              label={l.model}
              value={modelName}
              current={model ?? ""}
              icon={<Cpu aria-hidden="true" />}
              items={[
                { key: "", label: l.defaultModel, onSelect: () => setModel(undefined) },
                ...models.map((m) => ({ key: m.id, label: m.name, onSelect: () => setModel(m.id) })),
              ]}
            />
            <Chip
              label={l.mode}
              value={l.modes[permission]}
              current={permission}
              icon={<ShieldCheck aria-hidden="true" />}
              danger={permission === "bypassPermissions"}
              items={MODES.map((m) => ({ key: m, label: l.modes[m], onSelect: () => setMode(m) }))}
            />
            <Chip
              label={l.project}
              value={projects.find((p) => p.value === project)?.label ?? l.noProject}
              current={project ?? ""}
              icon={<Folder aria-hidden="true" />}
              items={projects.map((p) => ({ key: p.value, label: p.label, onSelect: () => setProject(p.value) }))}
            />
          </div>
          <Button size="sm" onClick={launch} disabled={pending || prompt.trim() === ""} title={l.keys}>
            <Play aria-hidden="true" />
            {pending ? l.launching : l.launch}
          </Button>
        </div>
      </div>
    </div>
  );
}

export interface AgentLauncherProps extends AgentLauncherPanelProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/** The launcher in a Dialog. */
function AgentLauncher({ open, defaultOpen, onOpenChange, labels, ...props }: AgentLauncherProps) {
  const l = { ...DEFAULT_LABELS, ...labels };
  return (
    <Dialog
      {...(open !== undefined ? { open } : {})}
      {...(defaultOpen !== undefined ? { defaultOpen } : {})}
      {...(onOpenChange ? { onOpenChange } : {})}
    >
      <DialogContent className="gap-0 p-0 [--dialog-pad:1rem] sm:max-w-xl" showCloseButton>
        <DialogTitle className="px-4 pt-4 pb-1 text-base">{l.title}</DialogTitle>
        <DialogDescription className="sr-only">{l.description}</DialogDescription>
        <AgentLauncherPanel {...props} {...(labels ? { labels } : {})} />
      </DialogContent>
    </Dialog>
  );
}

export { AgentLauncher, AgentLauncherPanel };
