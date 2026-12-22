/** The stage's sheet of parts: every button and badge, what floats drawn open, the faces and the icons. */
import { Alert, AlertDescription, AlertTitle } from "@/registry/base/ui/alert";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/registry/base/ui/card";
import { Kbd } from "@/registry/base/ui/kbd";
import { Tabs, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import {
  Bell,
  Bot,
  Calendar,
  CheckCircle2,
  Cloud,
  Copy,
  Folder,
  Heart,
  Home,
  Image,
  Lock,
  Mail,
  Pencil,
  Search,
  Settings,
  Shield,
  Sparkles,
  Star,
  Trash2,
  TriangleAlert,
  User,
} from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

const ICONS = [
  Home,
  Search,
  Bell,
  Mail,
  Calendar,
  User,
  Settings,
  Heart,
  Star,
  Folder,
  Image,
  Bot,
  Sparkles,
  Shield,
  Lock,
  Cloud,
  Pencil,
  Copy,
];

const MENU = [
  { label: "Rename", icon: Pencil, keys: "R" },
  { label: "Duplicate", icon: Copy, keys: "D" },
  { label: "Find", icon: Search, keys: "F" },
] as const;

const DEPTHS = [
  { name: "Well", cls: "bg-surface-sunken surface-sunken" },
  { name: "Card", cls: "bg-card surface-card shadow-(--card-shadow)" },
  { name: "Menu", cls: "bg-popover surface-overlay shadow-(--overlay-shadow)" },
] as const;

export function KitScene() {
  return (
    <div data-enter className="mx-auto grid w-full max-w-5xl gap-4 p-4 @3xl:grid-cols-2 @3xl:p-6">
      <Card>
        <CardContent className="space-y-3">
          <h2 className="text-4xl leading-tight font-semibold text-balance type-display">The quiet part, out loud</h2>
          <p className="leading-relaxed text-pretty">
            Body text, as most of an interface is written. It should be read without being noticed.
          </p>
          <p className="text-sm text-muted-foreground">Quiet text for the rest: 0123456789, 14:32, $1,204.50.</p>
          <p className="font-mono text-sm">const theme = parseTheme(json);</p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <Button>Primary</Button>
            <Button variant="soft">Soft</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Delete</Button>
            <Button loading>Saving</Button>
            <Button disabled>Disabled</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge>Default</Badge>
            <Badge variant="soft">Soft</Badge>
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
          <Tabs defaultValue="week">
            <TabsList>
              <TabsTrigger aria-controls={undefined} value="day">
                Day
              </TabsTrigger>
              <TabsTrigger aria-controls={undefined} value="week">
                Week
              </TabsTrigger>
              <TabsTrigger aria-controls={undefined} value="month">
                Month
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-start justify-center gap-5 py-4 @3xl:col-span-2">
        <div className="w-52 rounded-(--overlay-radius) border border-line bg-popover p-1 text-popover-foreground shadow-(--overlay-shadow) surface-overlay">
          {MENU.map(({ label, icon: Icon, keys }, i) => (
            <div
              key={label}
              className={cn(
                "flex h-8 items-center gap-2 rounded-[max(0px,calc(var(--overlay-radius)-4px))] px-2 text-sm",
                i === 0 && "bg-accent text-accent-foreground",
              )}
            >
              <Icon className="size-4 text-muted-foreground" /> {label}
              <Kbd className="ml-auto">{keys}</Kbd>
            </div>
          ))}
          <div className="-mx-1 my-1 h-px bg-line" />
          <div className="flex h-8 items-center gap-2 px-2 text-sm text-destructive">
            <Trash2 className="size-4" /> Delete
          </div>
        </div>
        <div className="w-80 space-y-4 rounded-(--overlay-radius) border border-line bg-surface-floating p-5 text-foreground shadow-(--overlay-shadow) surface-floating">
          <div className="space-y-1">
            <h3 className="font-semibold type-display">Publish the changes?</h3>
            <p className="text-sm text-muted-foreground">Everyone on the team will see them.</p>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm">
              Not yet
            </Button>
            <Button size="sm">Publish</Button>
          </div>
        </div>
        <div className="w-72 space-y-3">
          <Alert variant="success">
            <CheckCircle2 />
            <AlertTitle>Saved</AlertTitle>
            <AlertDescription>Your changes are live.</AlertDescription>
          </Alert>
          <Alert variant="warning">
            <TriangleAlert />
            <AlertTitle>Almost full</AlertTitle>
            <AlertDescription>92% of the space is used.</AlertDescription>
          </Alert>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Icons</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-6 gap-4 @xl:grid-cols-9">
          {ICONS.map((Icon, i) => (
            <Icon key={i} aria-hidden className="mx-auto size-5" />
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Depth</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-3 gap-4">
          {DEPTHS.map((d) => (
            <div key={d.name} className={cn("rounded-(--card-radius) border border-line p-4 text-sm", d.cls)}>
              {d.name}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
