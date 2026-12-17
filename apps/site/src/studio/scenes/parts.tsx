/**
 * What the stage's scenes are built from: `Bench` (a titled part of a scene,
 * with its replay button) and the specimens: a settings form, a figure, a team
 * list, a strip of controls, and a menu and a dialog drawn open in place.
 */
import type { ReactNode } from "react";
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
import { Input } from "@/registry/base/ui/input";
import { NativeSelect, NativeSelectOption } from "@/registry/base/ui/native-select";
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
import { Switch } from "@/registry/base/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { Copy, Pencil, Play, Plus, Search, Settings, Trash2, TrendingUp, Users } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { Sparkline } from "@/registry/data/ui/micro-chart";
import { PANEL } from "../../page";

export function Bench({
  title,
  lead,
  action,
  bare = false,
  className,
  bodyClassName,
  children,
}: {
  title: string;
  /** One line: what this part shows. */
  lead?: ReactNode;
  action?: ReactNode;
  /** No panel behind it: the page ground shows through. */
  bare?: boolean;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("flex min-w-0 flex-col", !bare && PANEL, className)}>
      <header
        className={cn(
          "flex items-start justify-between gap-3 px-4 pt-3.5",
          bare ? "pb-2" : "border-b border-line pb-3",
        )}
      >
        <div className="min-w-0">
          <h3 className="font-mono text-[11px] tracking-[0.09em] text-muted-foreground uppercase">{title}</h3>
          {lead && <p className="mt-1 text-[13px] leading-snug text-foreground">{lead}</p>}
        </div>
        {action}
      </header>
      <div className={cn("min-w-0 flex-1 p-4", bodyClassName)}>{children}</div>
    </section>
  );
}

export function ReplayButton({ onClick, children = "Replay" }: { onClick: () => void; children?: ReactNode }) {
  return (
    <Button type="button" size="xs" variant="outline" onClick={onClick} className="shrink-0">
      <Play /> {children}
    </Button>
  );
}

/* ── specimens ───────────────────────────────────────────────────────────── */

export function FormCard({ className }: { className?: string }) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Workspace</CardTitle>
        <CardDescription>Name, region and who can see it.</CardDescription>
        <CardAction>
          <Badge variant="soft">Pro</Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-4">
        <Tabs defaultValue="general">
          <TabsList>
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="members">Members</TabsTrigger>
            <TabsTrigger value="billing">Billing</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 text-sm">
            <label htmlFor="specimen-name" className="block font-medium">
              Name
            </label>
            <Input id="specimen-name" defaultValue="Northwind studio" />
          </div>
          <div className="space-y-1.5 text-sm">
            <label htmlFor="specimen-region" className="block font-medium">
              Region
            </label>
            <NativeSelect id="specimen-region" defaultValue="eu">
              <NativeSelectOption value="eu">Europe (Paris)</NativeSelectOption>
              <NativeSelectOption value="us">United States (Ohio)</NativeSelectOption>
            </NativeSelect>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="specimen-public" className="text-sm">
            <span className="block font-medium">Public link</span>
            <span className="block text-muted-foreground">Anyone with the link can view.</span>
          </label>
          <Switch id="specimen-public" defaultChecked />
        </div>
        <div className="space-y-2">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-medium">Seats</span>
            <span className="font-mono text-xs text-muted-foreground">12 of 20</span>
          </div>
          <Slider defaultValue={[12]} max={20} aria-label="Seats" />
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Checkbox id="specimen-digest" defaultChecked />
          <label htmlFor="specimen-digest">Email me a weekly digest</label>
        </div>
      </CardContent>
      <CardFooter className="justify-end gap-2">
        <Button variant="outline">Cancel</Button>
        <Button>Save changes</Button>
      </CardFooter>
    </Card>
  );
}

export function FigureCard({ className }: { className?: string }) {
  return (
    <StatCard interactive className={className}>
      <StatCardHeader>
        <StatCardLabel>Monthly revenue</StatCardLabel>
        <StatCardIcon>
          <TrendingUp />
        </StatCardIcon>
      </StatCardHeader>
      <StatCardValue>€48,240</StatCardValue>
      <StatCardHelper>
        <StatCardDelta value={14.2} />
        vs last month
      </StatCardHelper>
      <StatCardChart>
        <Sparkline values={[28, 34, 31, 44, 48, 52, 49, 63, 71, 78]} variant="area" tone="chart-1" label="Revenue" />
      </StatCardChart>
    </StatCard>
  );
}

const TEAM = [
  { id: "al", name: "Ada Lindqvist", role: "Owner", badge: "success", status: "Online" },
  { id: "mk", name: "Malik Kone", role: "Design", badge: "warning", status: "Away" },
  { id: "js", name: "Jun Sato", role: "Engineering", badge: "info", status: "In review" },
] as const;

export function TeamCard({ className }: { className?: string }) {
  return (
    <Card padding="sm" className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Users className="size-4 text-muted-foreground" /> Team
        </CardTitle>
        <CardAction>
          <Button size="xs" variant="outline">
            <Plus /> Invite
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {TEAM.map((m) => (
          <div key={m.id} className="flex items-center gap-2.5">
            <Avatar size="md">
              <AvatarFallback className="text-[11px] uppercase">{m.id}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{m.name}</div>
              <div className="truncate text-xs text-muted-foreground">{m.role}</div>
            </div>
            <Badge variant={m.badge} size="sm" dot>
              {m.status}
            </Badge>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function ControlsStrip({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <Button>Primary</Button>
      <Button variant="soft">Soft</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="destructive">Delete</Button>
      <Button variant="outline" size="icon" aria-label="Settings">
        <Settings />
      </Button>
    </div>
  );
}

export function BadgeStrip({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      <Badge>Default</Badge>
      <Badge variant="soft">Soft</Badge>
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
      <Badge variant="destructive">Danger</Badge>
    </div>
  );
}

const MENU_ITEMS = [
  { label: "Rename", icon: Pencil },
  { label: "Duplicate", icon: Copy },
  { label: "Find in files", icon: Search },
] as const;

/** A menu drawn open in place: the overlay surface, without a trigger to keep open. */
export function MenuSpecimen({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "w-48 rounded-(--overlay-radius) border bg-popover p-1 text-popover-foreground shadow-(--overlay-shadow) surface-overlay",
        className,
      )}
    >
      <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">Project</div>
      {MENU_ITEMS.map(({ label, icon: Icon }, i) => (
        <div
          key={label}
          className={cn(
            "flex items-center gap-2 rounded-sm px-2 py-1.5 text-sm",
            i === 0 && "bg-accent text-accent-foreground",
          )}
        >
          <Icon className="size-4 text-muted-foreground" /> {label}
        </div>
      ))}
      <div className="-mx-1 my-1 h-px bg-border" />
      <div className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-destructive">
        <Trash2 className="size-4" /> Delete
      </div>
    </div>
  );
}

/** A dialog drawn open in place: the floating surface. */
export function DialogSpecimen({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "w-72 space-y-3 rounded-(--overlay-radius) border bg-surface-floating p-5 text-foreground shadow-(--overlay-shadow) surface-floating",
        className,
      )}
    >
      <div className="space-y-1">
        <div className="text-base leading-tight font-semibold type-display">Publish changes?</div>
        <p className="text-sm text-muted-foreground">Everyone on the team will see the new version.</p>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm">
          Not yet
        </Button>
        <Button size="sm">Publish</Button>
      </div>
    </div>
  );
}
