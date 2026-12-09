/**
 * The theme builder's canvas: a small product screen made of library pieces,
 * so every axis (colours, style, icons, fonts, mode) shows at once.
 */
import type { ReactNode } from "react";
import { Button } from "@/registry/base/ui/button";
import {
  ArrowUpRight,
  Bell,
  Check,
  MessageSquare,
  Plus,
  Search,
  Send,
  Settings,
  Sparkles,
} from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

function Card({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "rounded-(--card-radius) border border-line bg-card p-5 text-card-foreground surface-card shadow-(--card-shadow)",
        className,
      )}
    >
      {title && <div className="mb-3 font-medium type-display">{title}</div>}
      {children}
    </div>
  );
}

const STATS = [
  { label: "Revenue", value: "€48.2k", delta: "+12%" },
  { label: "Active users", value: "2,914", delta: "+4%" },
  { label: "Churn", value: "1.8%", delta: "−0.3%" },
];

const TASKS = [
  { title: "Ship the theme builder", done: true },
  { title: "Port the kanban from Maestro", done: true },
  { title: "Write the Gantt demo", done: false },
];

export function ThemePreview() {
  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <label className="flex h-9 min-w-40 flex-1 items-center gap-2 rounded-md border border-input bg-field px-3 text-sm">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            className="w-full min-w-0 bg-transparent outline-none placeholder:text-muted-foreground"
            placeholder="Search…"
          />
        </label>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" aria-label="Notifications">
            <Bell />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Settings">
            <Settings />
          </Button>
          <Button>
            <Plus /> New project
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {STATS.map((s) => (
          <Card key={s.label}>
            <div className="text-sm text-muted-foreground">{s.label}</div>
            <div className="mt-1 text-3xl font-semibold type-display">{s.value}</div>
            <div className="mt-2 inline-flex items-center gap-1 rounded-pill bg-success/12 px-2 py-0.5 text-xs text-success">
              <ArrowUpRight className="size-3" /> {s.delta}
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_1fr]">
        <Card title="Weekly activity">
          <div className="flex h-40 items-end gap-2">
            {[40, 64, 52, 80, 72, 96, 60].map((h, i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <div
                  className="w-full rounded-t-sm bg-chart-1 animate-rise"
                  style={{ height: `${h}%`, opacity: 0.45 + h / 200, ["--stagger" as string]: i }}
                />
                <span className="text-[10px] text-muted-foreground">{"MTWTFSS"[i]}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Today">
          <ul className="space-y-2">
            {TASKS.map((t) => (
              <li key={t.title} className="flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-accent">
                <span
                  className={cn(
                    "grid size-5 place-items-center rounded-sm border border-line-strong",
                    t.done && "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  {t.done && <Check className="size-3.5" />}
                </span>
                <span className={cn("text-sm", t.done && "text-muted-foreground line-through")}>{t.title}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-2">
            <Button size="sm">Save</Button>
            <Button size="sm" variant="secondary">
              Later
            </Button>
            <Button size="sm" variant="ghost">
              Cancel
            </Button>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="Assistant">
          <div className="space-y-3 text-sm">
            <div className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-primary-foreground">
              Summarise this week for me.
            </div>
            <div className="flex gap-2">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted">
                <Sparkles className="size-4 text-primary" />
              </span>
              <div className="rounded-2xl rounded-tl-sm border border-line bg-surface-raised px-3 py-2">
                Revenue is up 12%, two projects shipped, and the Gantt demo is the one task left.
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-input bg-field px-3 py-2">
              <MessageSquare className="size-4 text-muted-foreground" />
              <span className="flex-1 text-muted-foreground">Ask anything…</span>
              <Button size="icon-sm" aria-label="Send">
                <Send />
              </Button>
            </div>
          </div>
        </Card>
        <Card title="Typography">
          <div className="space-y-2">
            <div className="text-2xl font-semibold type-display">The quick brown fox</div>
            <p className="text-sm text-muted-foreground">
              Body text in the chosen face. Every style sets its own shape, depth and rhythm; the palette only tints.
            </p>
            <pre className="overflow-x-auto rounded-md border border-line bg-surface-sunken p-3 font-mono text-xs">
              {`const theme = { skin: "glass", palette: "ocean" };`}
            </pre>
          </div>
        </Card>
      </div>
    </div>
  );
}
