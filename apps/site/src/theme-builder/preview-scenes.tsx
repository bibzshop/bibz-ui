/**
 * Four interactive, realistic showcase scenes for the Theme Studio preview canvas:
 * 1. Dashboard & Analytics — KPIs, NumberRoll, Sparklines, StatusBars, DotMeter, PaceBar, tasks
 * 2. AI & Agents — AgentAvatars, ActionLoader, Tool call card, ContextGauge, prompt composer
 * 3. Components & Forms — Buttons, Badges, Inputs, Switches, Sliders, ChoiceCards, Alerts, DitherVeil
 * 4. Surfaces & Type — Typography specimen, elevation ladder, EffectSurface gallery, token matrix
 *
 * Uses @container breakpoints so Desktop / Tablet / Mobile viewport switches reflow cleanly.
 */
import { useMemo, useState } from "react";
import { AgentAvatar } from "@/registry/agents/ui/agent-avatar";
import { randomBotLook, seededRng } from "@/registry/agents/ui/agent-mascot/agent-mascot";
import { ActionLoader, type LoaderAction, type LoaderVariant } from "@/registry/ai/ui/action-loader";
import { ContextGauge, ContextGaugeBar, ContextGaugeHeader, ContextGaugeLegend } from "@/registry/ai/ui/context-gauge";
import { Tool, ToolContent, ToolHeader, ToolInput, ToolOutput } from "@/registry/ai/ui/tool";
import { Alert, AlertDescription, AlertTitle } from "@/registry/base/ui/alert";
import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/registry/base/ui/card";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { type ChoiceCardItem, ChoiceCards } from "@/registry/base/ui/choice-cards";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/registry/base/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Input } from "@/registry/base/ui/input";
import { Kbd, KbdGroup } from "@/registry/base/ui/kbd";
import { PaceBar } from "@/registry/base/ui/pace-bar";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/registry/base/ui/popover";
import { Progress } from "@/registry/base/ui/progress";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Slider } from "@/registry/base/ui/slider";
import {
  StatCard,
  StatCardChart,
  StatCardDelta,
  StatCardHeader,
  StatCardHelper,
  StatCardIcon,
  StatCardLabel,
  StatCardValue,
} from "@/registry/base/ui/stat-card";
import { StatusCapsule, type StatusCapsuleStatus } from "@/registry/base/ui/status-capsule";
import { StatusMark, type StatusMarkStatus } from "@/registry/base/ui/status-mark";
import { Switch } from "@/registry/base/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Bell,
  Bot,
  CheckCircle2,
  Cpu,
  Flame,
  Info,
  Layers,
  MessageSquare,
  Plus,
  Search,
  Send,
  Server,
  Shield,
  Sparkles,
  TrendingUp,
  Users,
  Zap,
} from "@/registry/core/lib/icons";
import { resolveThemeEffect, type Theme } from "@/registry/core/lib/theme";
import { SKINS } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { Sparkline } from "@/registry/data/ui/micro-chart";
import { StatusBars, type StatusDay } from "@/registry/data/ui/status-bars";
import { DitherGauge } from "@/registry/fx/ui/dither-gauge";
import { DitherVeil } from "@/registry/fx/ui/dither-veil";
import { DotMeter, type DotMeterItem } from "@/registry/fx/ui/dot-meter";
import { EffectSurface } from "@/registry/fx/ui/effect-surface";
import { NumberRoll } from "@/registry/motion/ui/number-roll";
import { fontLabel } from "./theme-utils";

/* ── Shared deterministic fixtures ───────────────────────────────────────── */

const UPTIME_DAYS: readonly StatusDay[] = Array.from({ length: 42 }, (_, i) => {
  const dayNum = i + 1;
  const date = `2026-11-${String((dayNum % 28) + 1).padStart(2, "0")}`;
  if (i === 14) {
    return {
      date,
      status: "degraded",
      uptime: 99.1,
      responseTimeMs: 184,
      incidents: [
        {
          id: "inc-1",
          title: "Elevated p95 latency in eu-west",
          status: "degraded",
          startedAt: "14:12 UTC",
          duration: "11m",
          summary: "Autoscaler warmed 4 standby replicas; p95 normalized.",
          resolved: true,
        },
      ],
    };
  }
  if (i === 29) {
    return { date, status: "maintenance", uptime: 100, responseTimeMs: 41 };
  }
  return { date, status: "operational", uptime: 100, responseTimeMs: 32 + (i % 9) };
});

const QUOTA_ITEMS: readonly DotMeterItem[] = [
  { id: "compute", label: "Inference GPUs", value: 68, max: 100, tone: "primary", detail: "68 of 100 nodes" },
  { id: "tokens", label: "Token budget", value: 84, max: 100, tone: "auto", detail: "8.4M / 10M tokens" },
  { id: "storage", label: "Vector index", value: 42, max: 100, tone: "chart-2", detail: "42 GB / 100 GB" },
];

const DEPLOY_STATUS_CYCLE: readonly { status: StatusCapsuleStatus; label: string; detail: string }[] = [
  { status: "success", label: "All systems live", detail: "v4.12" },
  { status: "running", label: "Deploying canary", detail: "64%" },
  { status: "warning", label: "Rate limit near", detail: "82%" },
];

/* ── 1. Dashboard & Analytics Scene ──────────────────────────────────────── */

export function DashboardScene() {
  const [period, setPeriod] = useState<"7d" | "30d" | "90d">("30d");
  const [statusIdx, setStatusIdx] = useState(0);
  const [tasks, setTasks] = useState<
    { id: string; title: string; status: StatusMarkStatus; checked: boolean; owner: string }[]
  >([
    { id: "t1", title: "Ship 19 design styles & effect axis", status: "done", checked: true, owner: "LC" },
    { id: "t2", title: "Verify OKLCH contrast across dark palettes", status: "running", checked: false, owner: "AM" },
    { id: "t3", title: "Publish v2 registry presets bundle", status: "pending", checked: false, owner: "SR" },
  ]);

  const multiplier = period === "7d" ? 0.28 : period === "30d" ? 1 : 2.9;
  const revenue = Math.round(48_240 * multiplier);
  const activeUsers = Math.round(14_820 * (period === "7d" ? 0.65 : period === "30d" ? 1 : 1.42));
  const latency = period === "7d" ? 34 : period === "30d" ? 38 : 41;
  const capsule = DEPLOY_STATUS_CYCLE[statusIdx] ?? DEPLOY_STATUS_CYCLE[0]!;

  const toggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, checked: !t.checked, status: !t.checked ? "done" : "pending" } : t)),
    );
  };

  return (
    <div className="space-y-4">
      {/* App Header Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-44 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search workspaces, deploys, logs…" className="pl-8.5 pr-12" />
          <KbdGroup className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2">
            <Kbd>⌘K</Kbd>
          </KbdGroup>
        </div>

        <button
          type="button"
          onClick={() => setStatusIdx((i) => (i + 1) % DEPLOY_STATUS_CYCLE.length)}
          title="Click to cycle live status capsule"
          className="cursor-pointer rounded-pill focus-visible:outline-2 focus-visible:outline-ring"
        >
          <StatusCapsule status={capsule.status} label={capsule.label} detail={capsule.detail} />
        </button>

        <SegmentedControl<"7d" | "30d" | "90d">
          label="Timeframe"
          size="sm"
          value={period}
          onValueChange={setPeriod}
          options={[
            { value: "7d", label: "7D" },
            { value: "30d", label: "30D" },
            { value: "90d", label: "90D" },
          ]}
        />

        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="icon-sm" aria-label="Notifications">
            <Bell />
          </Button>
          <Button size="sm">
            <Plus /> Deploy
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-3 @md:grid-cols-3">
        <StatCard interactive>
          <StatCardHeader>
            <StatCardLabel>Monthly revenue</StatCardLabel>
            <StatCardIcon>
              <TrendingUp />
            </StatCardIcon>
          </StatCardHeader>
          <StatCardValue>
            <NumberRoll value={revenue} format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }} />
          </StatCardValue>
          <StatCardHelper>
            <StatCardDelta value={14.2} />
            <span>vs previous period</span>
          </StatCardHelper>
          <StatCardChart>
            <Sparkline
              values={period === "7d" ? [32, 41, 38, 49, 52, 61, 64] : [28, 34, 31, 44, 48, 52, 49, 63, 71, 78]}
              variant="area"
              tone="chart-1"
              label="Revenue trend"
            />
          </StatCardChart>
        </StatCard>

        <StatCard interactive>
          <StatCardHeader>
            <StatCardLabel>Active builders</StatCardLabel>
            <StatCardIcon>
              <Users />
            </StatCardIcon>
          </StatCardHeader>
          <StatCardValue>
            <NumberRoll value={activeUsers} />
          </StatCardValue>
          <StatCardHelper>
            <StatCardDelta value={6.8} />
            <span>across 312 teams</span>
          </StatCardHelper>
          <StatCardChart>
            <Sparkline
              values={period === "7d" ? [50, 54, 52, 61, 65, 69, 73] : [40, 46, 49, 51, 57, 62, 60, 68, 74, 81]}
              variant="bars"
              tone="primary"
              label="Active users"
            />
          </StatCardChart>
        </StatCard>

        <StatCard interactive>
          <StatCardHeader>
            <StatCardLabel>Edge p95 latency</StatCardLabel>
            <StatCardIcon>
              <Activity />
            </StatCardIcon>
          </StatCardHeader>
          <StatCardValue>
            <NumberRoll value={latency} suffix=" ms" />
          </StatCardValue>
          <StatCardHelper>
            <StatCardDelta value={-8.4} invert />
            <span>global average</span>
          </StatCardHelper>
          <StatCardChart>
            <Sparkline
              values={[48, 46, 44, 45, 42, 39, 41, 37, 36, latency]}
              variant="area"
              tone="success"
              label="Latency trend"
            />
          </StatCardChart>
        </StatCard>
      </div>

      {/* Uptime Monitor + Dot Matrix Quotas */}
      <div className="grid gap-3 @xl:grid-cols-[1.35fr_1fr]">
        <StatusBars
          name="API Gateway"
          description="eu-west · follows active effect"
          days={UPTIME_DAYS}
          barHeight={30}
        />
        <DotMeter label="Cluster allocations" items={QUOTA_ITEMS} columns={20} size="sm" />
      </div>

      {/* Sprint Pace + Interactive Checklist */}
      <div className="grid gap-3 @lg:grid-cols-2">
        <Card padding="sm">
          <CardHeader>
            <CardTitle className="text-base">Release budget pace</CardTitle>
            <CardDescription>Live spend against monthly compute target.</CardDescription>
            <CardAction>
              <Badge variant="soft" dot>
                On track
              </Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="space-y-4">
            <PaceBar
              value={6200}
              target={10000}
              elapsed={66}
              kind="limit"
              format={(v) => `€${v.toLocaleString("en")}`}
            />
            <PaceBar value={84} target={100} elapsed={66} kind="goal" size="sm" format={(v) => `${v} components`} />
          </CardContent>
        </Card>

        <Card padding="sm">
          <CardHeader>
            <CardTitle className="text-base">Release checklist</CardTitle>
            <CardDescription>Toggle items to preview checkbox &amp; status motion.</CardDescription>
            <CardAction>
              <Badge variant="outline" size="sm" className="font-mono">
                {tasks.filter((t) => t.checked).length}/{tasks.length}
              </Badge>
            </CardAction>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1.5">
              {tasks.map((task) => (
                <li
                  key={task.id}
                  className="flex items-center gap-2.5 rounded-md px-2 py-1.5 transition-colors hover:bg-accent/50"
                >
                  <Checkbox checked={task.checked} onCheckedChange={() => toggleTask(task.id)} id={task.id} />
                  <StatusMark status={task.status} progress={task.status === "running" ? 0.68 : undefined} size={15} />
                  <label
                    htmlFor={task.id}
                    className={cn(
                      "flex-1 cursor-pointer truncate text-sm",
                      task.checked && "text-muted-foreground line-through",
                    )}
                  >
                    {task.title}
                  </label>
                  <Avatar size="xs">
                    <AvatarFallback className="text-[10px]">{task.owner}</AvatarFallback>
                  </Avatar>
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter className="gap-2">
            <Button size="sm">Ship release</Button>
            <Button size="sm" variant="soft">
              Stage
            </Button>
            <Button size="sm" variant="ghost">
              Diff
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

/* ── 2. AI & Agents Scene ────────────────────────────────────────────────── */

export function AiAgentsScene() {
  const [loaderAction, setLoaderAction] = useState<LoaderAction>("think");
  const [loaderVariant, setLoaderVariant] = useState<LoaderVariant>("dither");
  const [prompt, setPrompt] = useState("");

  const looks = useMemo(
    () => ({
      architect: randomBotLook(seededRng(17)),
      reviewer: randomBotLook(seededRng(42)),
      designer: randomBotLook(seededRng(89)),
    }),
    [],
  );

  return (
    <div className="space-y-4">
      {/* Agent Roster Strip */}
      <Card padding="sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bot className="size-4 text-primary" /> Active agent squad
          </CardTitle>
          <CardDescription>Mascots and rings automatically mirror your theme palette and effect.</CardDescription>
          <CardAction>
            <Badge variant="success" dot>
              3 online
            </Badge>
          </CardAction>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2.5 @md:grid-cols-3">
            {[
              { name: "Architect", role: "Design tokens", look: looks.architect, status: "working" as const },
              { name: "Reviewer", role: "Contrast audit", look: looks.reviewer, status: "done" as const },
              { name: "Synthesizer", role: "Preset export", look: looks.designer, status: "waiting" as const },
            ].map((agent) => (
              <div
                key={agent.name}
                className="flex items-center gap-3 rounded-(--card-radius) border border-line bg-surface-raised p-2.5 transition-colors hover:border-line-strong"
              >
                <AgentAvatar name={agent.name} look={agent.look} status={agent.status} size="lg" />
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-foreground">{agent.name}</div>
                  <div className="truncate text-xs text-muted-foreground">{agent.role}</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Conversation + Tool Execution */}
      <div className="grid gap-3 @xl:grid-cols-[1.3fr_1fr]">
        <Card padding="sm">
          <CardHeader>
            <CardTitle className="text-base">Assistant turn</CardTitle>
            <CardDescription>Live ActionLoader + collapsible Tool call output.</CardDescription>
            <CardAction>
              <Badge variant="outline" size="sm" className="font-mono">
                claude-opus-4
              </Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3.5 py-2 text-sm text-primary-foreground">
              Audit the active palette contrast and generate a preset JSON.
            </div>

            <div className="space-y-2.5 rounded-(--card-radius) border border-line bg-surface-raised p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <ActionLoader
                  action={loaderAction}
                  variant={loaderVariant}
                  label={
                    loaderAction === "think"
                      ? "Evaluating OKLCH contrast ratios…"
                      : loaderAction === "tool"
                        ? "Running style-contract validator…"
                        : loaderAction === "search"
                          ? "Scanning 19 design styles…"
                          : "All tokens passed WCAG AA"
                  }
                />
                <div className="flex items-center gap-1">
                  {(["think", "tool", "search", "success"] as const).map((act) => (
                    <Button
                      key={act}
                      type="button"
                      size="xs"
                      variant={loaderAction === act ? "soft" : "ghost"}
                      onClick={() => setLoaderAction(act)}
                    >
                      {act}
                    </Button>
                  ))}
                </div>
              </div>

              <Tool defaultOpen={false} className="mb-0">
                <ToolHeader type="tool-audit_tokens" title="audit_theme_tokens" state="output-available" />
                <ToolContent>
                  <ToolInput input={{ scope: "all-roles", standard: "WCAG-AA" }} />
                  <ToolOutput output={{ contrastMin: 7.4, checkedRoles: 28, status: "pass" }} errorText={undefined} />
                </ToolContent>
              </Tool>

              <p className="text-sm leading-relaxed text-foreground">
                Verified all 28 semantic roles in both light and dark modes. Primary contrast is{" "}
                <span className="font-mono font-medium text-primary">7.4:1</span> and ready to export.
              </p>
            </div>

            {/* Composer */}
            <div className="flex items-center gap-2 rounded-(--field-radius) border border-input bg-field px-2.5 py-1.5 shadow-(--field-shadow)">
              <MessageSquare className="size-4 shrink-0 text-muted-foreground" />
              <input
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask the agent to refine tokens or generate a preset…"
                className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              <Button size="icon-sm" aria-label="Send prompt" onClick={() => setPrompt("")}>
                <Send />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Right AI Column: Context Gauge + Loader Variants */}
        <div className="space-y-3">
          <Card padding="sm">
            <CardHeader>
              <CardTitle className="text-base">Context window</CardTitle>
              <CardDescription>Adapts to flat, dot, or dither global effect.</CardDescription>
            </CardHeader>
            <CardContent>
              <ContextGauge
                total={200_000}
                segments={[
                  { id: "sys", label: "System", tokens: 14_200 },
                  { id: "tools", label: "Tools", tokens: 28_600 },
                  { id: "messages", label: "Messages", tokens: 64_800 },
                  { id: "files", label: "Registry", tokens: 20_800 },
                ]}
              >
                <ContextGaugeHeader />
                <ContextGaugeBar />
                <ContextGaugeLegend />
              </ContextGauge>
            </CardContent>
          </Card>

          <Card padding="sm">
            <CardHeader>
              <CardTitle className="text-base">Loader design</CardTitle>
              <CardDescription>Switch the animated glyph style live.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <SegmentedControl<LoaderVariant>
                label="Action loader variant"
                stretch
                size="sm"
                value={loaderVariant}
                onValueChange={setLoaderVariant}
                options={[
                  { value: "dots", label: "Dots" },
                  { value: "dither", label: "Dither" },
                  { value: "orbit", label: "Orbit" },
                  { value: "pixel", label: "Pixel" },
                ]}
              />
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Badge variant="soft" size="sm">
                  <Sparkles /> Stream ready
                </Badge>
                <Badge variant="outline" size="sm">
                  <Cpu /> 128k ctx
                </Badge>
                <Badge variant="info" size="sm">
                  <Shield /> Guarded
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ── 3. Components & Forms Scene ─────────────────────────────────────────── */

const PLAN_ITEMS: readonly ChoiceCardItem[] = [
  {
    value: "starter",
    title: "Starter",
    description: "Core primitives & flat base.",
    icon: <Layers className="size-4" />,
    meta: "Free",
  },
  {
    value: "studio",
    title: "Studio",
    description: "All 19 styles & FX layers.",
    icon: <Sparkles className="size-4" />,
    badge: "Popular",
    meta: "€24/mo",
  },
  {
    value: "scale",
    title: "Enterprise",
    description: "Custom brand tokens & SLA.",
    icon: <Server className="size-4" />,
    meta: "Custom",
  },
];

export function ComponentsScene() {
  const [loadingBtn, setLoadingBtn] = useState(false);
  const [sliderVal, setSliderVal] = useState([68]);
  const [plan, setPlan] = useState("studio");
  const [notifications, setNotifications] = useState(true);
  const [autoSync, setAutoSync] = useState(true);

  return (
    <div className="space-y-4">
      {/* Buttons + Badges */}
      <Card padding="sm">
        <CardHeader>
          <CardTitle className="text-base">Actions &amp; status primitives</CardTitle>
          <CardDescription>Every button variant, badge tone, and interactive state.</CardDescription>
          <CardAction>
            <Button size="xs" variant="outline" onClick={() => setLoadingBtn((v) => !v)}>
              {loadingBtn ? "Stop loading" : "Test loading"}
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button loading={loadingBtn} loadingText="Saving…">
              <Zap /> Primary
            </Button>
            <Button variant="soft">Soft</Button>
            <Button variant="elevated">Elevated</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Destructive</Button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Badge>Default</Badge>
            <Badge variant="soft" dot>
              Soft
            </Badge>
            <Badge variant="secondary">Secondary</Badge>
            <Badge variant="outline">Outline</Badge>
            <Badge variant="success" dot>
              Success
            </Badge>
            <Badge variant="warning" dot>
              Warning
            </Badge>
            <Badge variant="info" dot>
              Info
            </Badge>
            <Badge variant="destructive" dot>
              Critical
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Interactive Form Controls + Tabs */}
      <div className="grid gap-3 @lg:grid-cols-2">
        <Card padding="sm">
          <CardHeader>
            <CardTitle className="text-base">Form controls</CardTitle>
            <CardDescription>Inputs, switches, sliders, and progress tones.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5">
            <div className="grid gap-2 @sm:grid-cols-2">
              <Input defaultValue="Bibz Studio" aria-label="Workspace name" />
              <Input variant="filled" placeholder="Filled input variant…" aria-label="Filled input" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">Rate limit threshold</span>
                <span className="font-mono text-muted-foreground tabular-nums">{sliderVal[0]}%</span>
              </div>
              <Slider value={sliderVal} onValueChange={setSliderVal} min={0} max={100} showValue="hover" />
            </div>

            <div className="space-y-2 pt-1">
              <Progress value={sliderVal[0] ?? 68} showValue />
              <div className="grid grid-cols-3 gap-2">
                <Progress value={88} tone="success" size="sm" />
                <Progress value={62} tone="warning" size="sm" />
                <Progress value={44} tone="info" size="sm" />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
              <div className="flex items-center gap-2 text-sm">
                <Switch id="preview-alerts-switch" checked={notifications} onCheckedChange={setNotifications} />
                <label htmlFor="preview-alerts-switch" className="cursor-pointer">
                  Deploy alerts
                </label>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Switch id="preview-autosync-switch" checked={autoSync} onCheckedChange={setAutoSync} />
                <label htmlFor="preview-autosync-switch" className="cursor-pointer">
                  Auto-sync tokens
                </label>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card padding="sm">
          <CardHeader>
            <CardTitle className="text-base">Tabs &amp; secrets</CardTitle>
            <CardDescription>Style-driven tab recipes and Bayer optical privacy shield.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5">
            <Tabs defaultValue="overview">
              <TabsList className="w-full">
                <TabsTrigger value="overview" className="flex-1">
                  Overview
                </TabsTrigger>
                <TabsTrigger value="tokens" className="flex-1">
                  Tokens
                </TabsTrigger>
                <TabsTrigger value="security" className="flex-1">
                  Security
                </TabsTrigger>
              </TabsList>
              <TabsContent value="overview" className="pt-2 text-xs leading-relaxed text-muted-foreground">
                Tabs adapt their geometry automatically — pill capsules, underlined hairlines, or raised tracks per
                style.
              </TabsContent>
              <TabsContent value="tokens" className="pt-2 font-mono text-xs text-muted-foreground">
                --card-radius · --field-shadow · --motion-ease-enter
              </TabsContent>
              <TabsContent value="security" className="pt-2 text-xs text-muted-foreground">
                Scoped signing keys are masked behind an 8×8 Bayer optical veil.
              </TabsContent>
            </Tabs>

            <div className="space-y-1.5">
              <div className="text-xs font-medium text-foreground">Signing secret (click to unveil)</div>
              <DitherVeil value="bibz_live_9f8a2c4e1b7d0a63" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Choice Cards */}
      <Card padding="sm">
        <CardHeader>
          <CardTitle className="text-base">Choice cards</CardTitle>
          <CardDescription>Spring selection borders with icon and metadata slots.</CardDescription>
        </CardHeader>
        <CardContent>
          <ChoiceCards value={plan} onValueChange={setPlan} columns={3} items={PLAN_ITEMS} />
        </CardContent>
      </Card>

      {/* Overlays: the material's reveal plays from each trigger */}
      <Card padding="sm">
        <CardHeader>
          <CardTitle className="text-base">Overlays</CardTitle>
          <CardDescription>Open each one to see the material and its reveal.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">Menu</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Workspace</DropdownMenuLabel>
              <DropdownMenuItem>Profile</DropdownMenuItem>
              <DropdownMenuItem>Settings</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Sign out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline">Popover</Button>
            </PopoverTrigger>
            <PopoverContent>
              <PopoverHeader>
                <PopoverTitle>Quick note</PopoverTitle>
                <PopoverDescription>A popover on the same surface level as menus.</PopoverDescription>
              </PopoverHeader>
            </PopoverContent>
          </Popover>
          <Dialog>
            <DialogTrigger asChild>
              <Button>Dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Publish theme</DialogTitle>
                <DialogDescription>A floating surface with its own reveal.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button>Publish</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>

      {/* Alerts Grid */}
      <div className="grid gap-2.5 @md:grid-cols-2">
        <Alert variant="info">
          <Info />
          <AlertTitle>Theme synced</AlertTitle>
          <AlertDescription>Every component inherits live surface, line, and effect tokens.</AlertDescription>
        </Alert>
        <Alert variant="success">
          <CheckCircle2 />
          <AlertTitle>Contrast verified</AlertTitle>
          <AlertDescription>Foreground and accent pairs meet WCAG AA legibility.</AlertDescription>
        </Alert>
        <Alert variant="warning">
          <AlertTriangle />
          <AlertTitle>High chroma warning</AlertTitle>
          <AlertDescription>Check readability on muted surfaces when chroma exceeds 1.4.</AlertDescription>
        </Alert>
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>Token drift detected</AlertTitle>
          <AlertDescription>Run pnpm gen to refresh exported preset schemas.</AlertDescription>
        </Alert>
      </div>
    </div>
  );
}

/* ── 4. Surfaces, Type & Effects Scene ───────────────────────────────────── */

export function SurfacesScene({ theme }: { readonly theme: Theme }) {
  const skinMeta = SKINS.find((s) => s.id === theme.skin);
  const resolvedEffect = resolveThemeEffect(theme);

  return (
    <div className="space-y-4">
      {/* Typography Specimen */}
      <Card padding="sm">
        <CardHeader>
          <CardTitle className="text-base">Typography &amp; rhythm</CardTitle>
          <CardDescription>
            Display: {fontLabel(theme.fonts.display)} · Body: {fontLabel(theme.fonts.body)} · Code:{" "}
            {fontLabel(theme.fonts.code)}
          </CardDescription>
          <CardAction>
            <Badge variant="outline" size="sm" className="font-mono">
              {skinMeta?.name ?? theme.skin}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="text-[clamp(1.6rem,3.2vw,2.5rem)] leading-[1.02] font-semibold tracking-tight type-display">
            One neutral base, nineteen design languages.
          </div>
          <p className="max-w-[62ch] text-sm leading-relaxed text-muted-foreground">
            Every surface elevation, corner radius, border hairline, shadow stack, and spring timing derives from
            semantic roles. Switch between Flat, Glass, Neumorphism, Clay, Brutalist, Linear, Claude, or Nothing without
            rewriting a single component.
          </p>
          <pre className="overflow-x-auto rounded-(--field-radius) border border-line bg-surface-sunken p-3 font-mono text-xs text-foreground">
            {`const theme = { skin: "${theme.skin}", effect: "${resolvedEffect}", palette: "${theme.palette}", icons: "${theme.icons.set}" };`}
          </pre>
        </CardContent>
      </Card>

      {/* Surface & Elevation Ladder */}
      <Card padding="sm">
        <CardHeader>
          <CardTitle className="text-base">Surface &amp; elevation ladder</CardTitle>
          <CardDescription>Compare how the active style separates depth across planes.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 @sm:grid-cols-2 @xl:grid-cols-4">
            <div className="flex flex-col justify-between gap-4 rounded-(--card-radius) border border-line bg-surface-sunken p-3.5">
              <span className="font-mono text-[11px] text-muted-foreground">surface-sunken</span>
              <span className="text-sm font-medium text-foreground">Recessed ground</span>
            </div>
            <div className="flex flex-col justify-between gap-4 rounded-(--card-radius) border border-line bg-background p-3.5">
              <span className="font-mono text-[11px] text-muted-foreground">background</span>
              <span className="text-sm font-medium text-foreground">Primary canvas</span>
            </div>
            <Card padding="sm" className="justify-between gap-4 p-3.5">
              <span className="font-mono text-[11px] text-muted-foreground">surface-card</span>
              <span className="text-sm font-medium text-foreground">Default card</span>
            </Card>
            <Card variant="elevated" interactive padding="sm" className="justify-between gap-4 p-3.5">
              <span className="font-mono text-[11px] text-muted-foreground">surface-raised</span>
              <span className="text-sm font-medium text-foreground">Hover to lift</span>
            </Card>
          </div>
        </CardContent>
      </Card>

      {/* Material Effects Gallery */}
      <Card padding="sm">
        <CardHeader>
          <CardTitle className="text-base">Material effect surfaces</CardTitle>
          <CardDescription>
            Live FX layers using your palette &amp; texture gain ({theme.texture.toFixed(2)}×).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 @sm:grid-cols-2 @xl:grid-cols-4">
            {(
              [
                { id: "glass", title: "Glass", desc: "Frosted rim & depth" },
                { id: "dither", title: "Dither", desc: "Bayer 8×8 halftone" },
                { id: "afterglow", title: "Afterglow", desc: "Hover hairline aura" },
                { id: "grainient", title: "Grainient", desc: "Warped mesh + grain" },
              ] as const
            ).map((fx) => (
              <EffectSurface
                key={fx.id}
                effect={fx.id}
                interactive
                active={resolvedEffect === fx.id}
                className="flex min-h-24 flex-col justify-between rounded-(--card-radius) border border-line p-3.5"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-medium text-foreground">{fx.title}</span>
                  {resolvedEffect === fx.id && (
                    <Badge variant="soft" size="sm">
                      Active
                    </Badge>
                  )}
                </div>
                <span className="text-xs text-muted-foreground">{fx.desc}</span>
              </EffectSurface>
            ))}
          </div>

          <div className="space-y-2 rounded-(--card-radius) border border-line bg-surface-sunken p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium text-foreground">
                <Flame className="size-3.5 text-primary" /> Live DitherGauge meter
              </span>
              <span className="font-mono text-muted-foreground">74%</span>
            </div>
            <DitherGauge value={0.74} label="Theme studio dither gauge" />
          </div>
        </CardContent>
      </Card>

      {/* Semantic & Chart Role Swatches */}
      <Card padding="sm">
        <CardHeader>
          <CardTitle className="text-base">Semantic &amp; chart palette</CardTitle>
          <CardDescription>All theme color tokens resolved live for this style and mode.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-2 @md:grid-cols-6">
            {[
              { name: "primary", cls: "bg-primary text-primary-foreground" },
              { name: "secondary", cls: "bg-secondary text-secondary-foreground" },
              { name: "accent", cls: "bg-accent text-accent-foreground" },
              { name: "success", cls: "bg-success text-background" },
              { name: "warning", cls: "bg-warning text-foreground" },
              { name: "destructive", cls: "bg-destructive-fill text-destructive-foreground" },
              { name: "info", cls: "bg-info text-background" },
              { name: "chart-1", cls: "bg-chart-1 text-background" },
              { name: "chart-2", cls: "bg-chart-2 text-background" },
              { name: "chart-3", cls: "bg-chart-3 text-background" },
              { name: "chart-4", cls: "bg-chart-4 text-background" },
              { name: "chart-5", cls: "bg-chart-5 text-background" },
            ].map((swatch) => (
              <div
                key={swatch.name}
                className={cn(
                  "flex h-12 items-end rounded-md border border-line/60 p-2 font-mono text-[10px] font-medium",
                  swatch.cls,
                )}
              >
                {swatch.name}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
