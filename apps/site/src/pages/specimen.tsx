/**
 * Specimen (`/specimen`, and a scene of the Studio): the parts a style is recognised by, on one
 * screen. The page is what `scripts/specimen.mjs` photographs, one image per style and mode.
 * What to look at: the top bar must stay quiet, the lone button may show off, the two charts, the
 * gauges and the picture must read as printed with the same marks.
 */
import * as React from "react";
import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { ButtonGroup } from "@/registry/base/ui/button-group";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/registry/base/ui/card";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { Input } from "@/registry/base/ui/input";
import { Label } from "@/registry/base/ui/label";
import { Progress } from "@/registry/base/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/registry/base/ui/radio-group";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { Slider } from "@/registry/base/ui/slider";
import { Switch } from "@/registry/base/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/registry/base/ui/toggle-group";
import {
  ArrowRight,
  Bell,
  Bold,
  Check,
  Download,
  Italic,
  Plus,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Underline,
} from "@/registry/core/lib/icons";
import ChartDemo, { variants as charts } from "@/registry/data/demos/chart";
import { Donut, ProgressRing, SparkBars, Sparkline } from "@/registry/data/ui/micro-chart";

const TREND = [12, 15, 13, 18, 17, 22, 21, 26, 24, 31, 29, 36];
const Bars = Object.values(charts)[0] as React.ComponentType;

const RANGES = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
] as const;

/** The specimen itself, laid out by the room it has: the page, or the Studio's stage. */
export function Specimen() {
  const id = React.useId();
  const [range, setRange] = React.useState<"day" | "week" | "month">("week");
  return (
    <div className="min-h-full text-foreground">
      <header className="flex h-14 items-center gap-2 border-b border-line px-4 @3xl:px-6">
        <span className="font-display text-base font-semibold">Northwind</span>
        <Tabs defaultValue="overview" className="ml-6 @max-3xl:hidden">
          <TabsList variant="underline">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="orders">Orders</TabsTrigger>
            <TabsTrigger value="stock">Stock</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" size="icon-sm" aria-label="Search">
            <Search />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Notifications">
            <Bell />
          </Button>
          <Button size="sm">
            <Plus /> New order
          </Button>
          <Avatar className="size-8">
            <AvatarFallback>MK</AvatarFallback>
          </Avatar>
        </div>
      </header>

      <main className="grid items-start gap-5 p-4 @3xl:grid-cols-2 @3xl:p-6 @6xl:grid-cols-[1.25fr_1fr_1fr]">
        <section
          className="col-span-full flex flex-wrap items-end justify-between gap-x-6 gap-y-4"
          data-render-role="hero"
        >
          <div>
            <h1 className="type-display text-4xl">Orders are up a third</h1>
            <p className="mt-2 max-w-lg text-muted-foreground">
              Eleven stores, one ledger. Everything that shipped this week, and what is still on the shelf.
            </p>
          </div>
          <Button size="lg">
            Open the report <ArrowRight data-nudge="right" />
          </Button>
        </section>

        <div className="flex min-w-0 flex-col gap-5 @3xl:@max-6xl:col-span-full">
          <ChartDemo />
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
              <Donut
                size={92}
                data={[
                  { label: "Shipped", value: 52 },
                  { label: "Packed", value: 28 },
                  { label: "Late", value: 20 },
                ]}
              />
              <ProgressRing value={68} size={76} />
              <Sparkline values={TREND} className="h-12 w-28" />
              <SparkBars values={TREND} className="h-12 w-28" />
            </CardContent>
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Buttons</CardTitle>
              <CardDescription>Twelve variants, one press.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-2">
                <Button>Save</Button>
                <Button variant="gradient">
                  <Sparkles /> Generate
                </Button>
                <Button variant="inverse">Inverse</Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="elevated">Elevated</Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="soft">Soft</Button>
                <Button variant="glass">Glass</Button>
                <Button variant="keycap">Keycap</Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="destructive">
                  <Trash2 /> Delete
                </Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="link">Link</Button>
              </div>
              <ButtonGroup>
                <Button variant="outline" size="sm">
                  <Download /> Export
                </Button>
                <Button variant="outline" size="sm">
                  Share
                </Button>
                <Button variant="outline" size="icon-sm" aria-label="Settings">
                  <Settings />
                </Button>
              </ButtonGroup>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex flex-col gap-4">
              <Tabs defaultValue="account">
                <TabsList>
                  <TabsTrigger value="account">Account</TabsTrigger>
                  <TabsTrigger value="password">Password</TabsTrigger>
                  <TabsTrigger value="billing">Billing</TabsTrigger>
                </TabsList>
                <TabsContent value="account" className="text-sm text-muted-foreground">
                  Name, email and photo.
                </TabsContent>
              </Tabs>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <SegmentedControl label="Range" options={RANGES} value={range} onValueChange={setRange} />
                <ToggleGroup type="multiple" variant="outline" size="sm" defaultValue={["bold"]}>
                  <ToggleGroupItem value="bold" aria-label="Bold">
                    <Bold />
                  </ToggleGroupItem>
                  <ToggleGroupItem value="italic" aria-label="Italic">
                    <Italic />
                  </ToggleGroupItem>
                  <ToggleGroupItem value="underline" aria-label="Underline">
                    <Underline />
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Preferences</CardTitle>
              <CardDescription>What a style does to a form.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={id}>Store</Label>
                  <Input id={id} defaultValue="Rue des Martyrs" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Plan</Label>
                  <Select defaultValue="team">
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="solo">Solo</SelectItem>
                      <SelectItem value="team">Team</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Slider defaultValue={[62]} aria-label="Volume" />
              <Slider defaultValue={[24, 70]} aria-label="Price" />
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                <Label className="gap-2.5">
                  <Switch defaultChecked /> Alerts
                </Label>
                <Label className="gap-2.5">
                  <Switch /> Digest
                </Label>
                <Label className="gap-2">
                  <Checkbox defaultChecked /> Agree
                </Label>
                <Label className="gap-2">
                  <Checkbox /> Later
                </Label>
              </div>
              <RadioGroup defaultValue="b" className="flex gap-5">
                <Label className="gap-2">
                  <RadioGroupItem value="a" /> Pick up
                </Label>
                <Label className="gap-2">
                  <RadioGroupItem value="b" /> Delivery
                </Label>
              </RadioGroup>
              <Progress value={64} />
              <Progress value={38} size="lg" tone="success" />
              <div className="flex flex-wrap gap-1.5">
                <Badge>New</Badge>
                <Badge variant="secondary">Draft</Badge>
                <Badge variant="outline">v3.1</Badge>
                <Badge variant="success">
                  <Check /> Paid
                </Badge>
                <Badge variant="warning">Late</Badge>
                <Badge variant="soft">Beta</Badge>
              </div>
            </CardContent>
          </Card>
          <Bars />
        </div>
      </main>
    </div>
  );
}

export function SpecimenPage() {
  return (
    <div className="@container min-h-dvh surface-page">
      <Specimen />
    </div>
  );
}
