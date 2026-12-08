/**
 * The DOM half of the vault: the aisles as an index, the material bench where
 * real components change style, and the way out (browse, build a theme).
 */
import { animate, createTimeline, stagger, text } from "animejs";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Avatar, AvatarFallback, AvatarGroup } from "@/registry/base/ui/avatar";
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
import { Kbd, KbdGroup } from "@/registry/base/ui/kbd";
import { Label } from "@/registry/base/ui/label";
import { Progress } from "@/registry/base/ui/progress";
import { Slider } from "@/registry/base/ui/slider";
import { Switch } from "@/registry/base/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { ArrowRight, Check, Copy, GitBranch, Palette } from "@/registry/core/lib/icons";
import { SKINS } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { installCommand } from "../../catalog";
import { type Aisle, SHOWCASED } from "./vault-layout";

/** A number that counts up the first time it scrolls into view. */
function Count({ value, reduced }: { value: number; reduced: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    el.textContent = "0";
    const counter = { n: 0 };
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      io.disconnect();
      animate(counter, {
        n: value,
        duration: 1100,
        ease: "outExpo",
        onUpdate: () => {
          el.textContent = String(Math.round(counter.n));
        },
      });
    });
    io.observe(el);
    return () => io.disconnect();
  }, [value, reduced]);
  return <span ref={ref}>{value}</span>;
}

export function AislesSection({ aisles, reduced }: { aisles: readonly Aisle[]; reduced: boolean }) {
  return (
    <section id="aisles" aria-labelledby="aisles-title" className="border-t border-line">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-8 sm:py-28">
        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr] lg:items-end">
          <h2
            id="aisles-title"
            className="text-4xl leading-[0.95] font-semibold tracking-tight type-display sm:text-6xl"
          >
            {aisles.length} aisles, {SHOWCASED.length} components.
          </h2>
          <p className="max-w-xl text-lg text-muted-foreground">
            Each family has its own aisle in the vault. Every slab you passed is a component you can install on its own,
            with the shadcn CLI or from <code className="font-mono text-foreground">@bibzshop/ui</code>.
          </p>
        </div>
        <ol className="mt-14 border-t border-line">
          {aisles.map((a, i) => (
            <li
              key={a.id}
              className="grid gap-x-8 gap-y-3 border-b border-line py-8 md:grid-cols-[3rem_1.1fr_7rem_1.6fr] md:items-baseline"
            >
              <span className="text-sm text-muted-foreground tabular-nums">{i + 1}</span>
              <div>
                <Link
                  to={`/components#${a.id}`}
                  className="text-3xl font-semibold tracking-tight type-display underline-offset-8 hover:underline sm:text-4xl"
                >
                  {a.name}
                </Link>
                <p className="mt-2 max-w-sm text-muted-foreground">{a.blurb}</p>
              </div>
              <div className="text-5xl font-semibold text-primary tabular-nums type-display">
                <Count value={a.items.length} reduced={reduced} />
              </div>
              <ul className="flex flex-wrap gap-2" aria-label={`Some of ${a.name}`}>
                {a.items.slice(0, 7).map((e) => (
                  <li key={e.name}>
                    <Link
                      to={`/components/${e.name}`}
                      className="inline-block rounded-(--badge-radius) border border-line bg-surface-raised px-2.5 py-1 text-sm transition-colors surface-raised hover:border-primary hover:text-primary"
                    >
                      {e.title ?? e.name}
                    </Link>
                  </li>
                ))}
                {a.items.length > 7 && (
                  <li>
                    <Link
                      to={`/components#${a.id}`}
                      className="inline-block px-2.5 py-1 text-sm text-muted-foreground hover:text-foreground"
                    >
                      and {a.items.length - 7} more
                    </Link>
                  </li>
                )}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Specimen() {
  const [notify, setNotify] = useState(true);
  return (
    <Card className="w-full max-w-md" data-part>
      <CardHeader>
        <CardTitle>Release 2.4</CardTitle>
        <CardDescription>Ship the new billing flow to every workspace.</CardDescription>
        <CardAction>
          <Badge variant="secondary">
            <GitBranch /> main
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-5">
        <div data-part>
          <Tabs defaultValue="rollout">
            <TabsList>
              <TabsTrigger value="rollout">Rollout</TabsTrigger>
              <TabsTrigger value="checks">Checks</TabsTrigger>
              <TabsTrigger value="notes">Notes</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        <div className="grid gap-2" data-part>
          <Label htmlFor="vault-a-name">Release name</Label>
          <Input id="vault-a-name" defaultValue="Billing, second pass" />
        </div>
        <div className="grid gap-3" data-part>
          <div className="flex items-center justify-between text-sm">
            <span>Traffic on the new version</span>
            <span className="text-muted-foreground tabular-nums">40%</span>
          </div>
          <Slider defaultValue={[40]} max={100} step={5} aria-label="Traffic on the new version" />
          <Progress value={72} aria-label="Checks passed" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3" data-part>
          <div className="flex items-center gap-2">
            <Switch id="vault-a-notify" checked={notify} onCheckedChange={setNotify} />
            <Label htmlFor="vault-a-notify">Tell the team</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox id="vault-a-gate" defaultChecked />
            <Label htmlFor="vault-a-gate">Wait for review</Label>
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex flex-wrap items-center justify-between gap-3" data-part>
        <AvatarGroup>
          {["LZ", "MK", "AR"].map((n) => (
            <Avatar key={n}>
              <AvatarFallback>{n}</AvatarFallback>
            </Avatar>
          ))}
        </AvatarGroup>
        <div className="flex items-center gap-2">
          <KbdGroup className="mr-1 hidden sm:inline-flex">
            <Kbd>⌘</Kbd>
            <Kbd>↵</Kbd>
          </KbdGroup>
          <Button variant="ghost" size="sm">
            Cancel
          </Button>
          <Button size="sm">Ship it</Button>
        </div>
      </CardFooter>
    </Card>
  );
}

export function MaterialsSection({
  skin,
  onSkin,
  reduced,
}: {
  skin: string;
  onSkin: (id: string) => void;
  reduced: boolean;
}) {
  const bench = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLSpanElement>(null);
  const first = useRef(true);
  const current = SKINS.find((s) => s.id === skin) ?? SKINS[0];

  // Re-materialise the bench the way the vault does: parts flip in, one by one.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced || !bench.current) return;
    const parts = bench.current.querySelectorAll("[data-part]");
    const tl = createTimeline();
    tl.add(parts, {
      rotateX: [-70, 0],
      opacity: [0, 1],
      duration: 650,
      ease: "outQuart",
      delay: stagger(55),
    });
    if (name.current) {
      tl.add(name.current, { innerHTML: text.scrambleText({ chars: "blocks" }), duration: 600 }, 0);
    }
    return () => {
      tl.revert();
    };
  }, [skin, reduced]);

  return (
    <section
      id="materials"
      aria-labelledby="materials-title"
      className="border-t border-line bg-surface-base surface-base"
    >
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <h2
            id="materials-title"
            className="text-4xl leading-[0.95] font-semibold tracking-tight type-display sm:text-6xl"
          >
            Same components, {SKINS.length} materials.
          </h2>
          <p className="mt-5 max-w-lg text-lg text-muted-foreground">
            A style is a whole design language: surfaces, shapes, depth, type, motion. Pick one and the card on the
            right, the vault above and this page all change with it. The component code stays the same.
          </p>
          <div role="radiogroup" aria-label="Style" className="mt-10 grid gap-1 sm:grid-cols-2">
            {SKINS.map((s) => {
              const on = s.id === skin;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => onSkin(s.id)}
                  className={cn(
                    "group flex items-center gap-3 rounded-(--button-radius) px-3 py-2.5 text-left outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    on ? "bg-primary text-primary-foreground" : "hover:bg-accent",
                  )}
                >
                  <span className="flex shrink-0 -space-x-1.5">
                    {s.swatch.map((c) => (
                      <span key={c} className="size-4 rounded-full border border-line" style={{ background: c }} />
                    ))}
                  </span>
                  <span className="font-medium">{s.name}</span>
                  {on && <Check className="ml-auto size-4" />}
                </button>
              );
            })}
          </div>
          <p className="mt-6 min-h-12 max-w-lg text-sm text-muted-foreground" aria-live="polite">
            <span key={skin} ref={name} className="font-medium text-foreground">
              {current.name}
            </span>
            . {current.description}
          </p>
        </div>
        <div ref={bench} className="flex items-center justify-center [perspective:1100px]">
          <Specimen />
        </div>
      </div>
    </section>
  );
}

export function ExitSection() {
  const [copied, setCopied] = useState(false);
  const command = installCommand("button");
  return (
    <section aria-labelledby="exit-title" className="border-t border-line">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-8 sm:py-28">
        <h2
          id="exit-title"
          className="max-w-3xl text-4xl leading-[0.95] font-semibold tracking-tight type-display sm:text-6xl"
        >
          Take what you need out of the vault.
        </h2>
        <div className="mt-12 grid gap-4 md:grid-cols-[1.3fr_1fr]">
          <Link
            to="/components"
            className="group flex min-h-64 flex-col justify-between rounded-(--card-radius) bg-primary p-8 text-primary-foreground shadow-(--card-shadow) transition-transform hover:-translate-y-0.5"
          >
            <span className="text-lg">Every component, with its demo, props and source.</span>
            <span className="flex items-end justify-between gap-4">
              <span className="text-4xl font-semibold tracking-tight type-display sm:text-5xl">Browse components</span>
              <ArrowRight className="size-8 shrink-0 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
          <Link
            to="/theme"
            className="group flex min-h-64 flex-col justify-between rounded-(--card-radius) border border-line bg-card p-8 surface-card shadow-(--card-shadow) transition-transform hover:-translate-y-0.5"
          >
            <span className="text-lg text-muted-foreground">Style, palette, icons and fonts, saved as one preset.</span>
            <span className="flex items-end justify-between gap-4">
              <span className="text-4xl font-semibold tracking-tight type-display sm:text-5xl">Build a theme</span>
              <Palette className="size-8 shrink-0 text-primary" />
            </span>
          </Link>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-(--card-radius) border border-line bg-surface-sunken px-5 py-4">
          <code className="min-w-0 flex-1 truncate font-mono text-sm">{command}</code>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void navigator.clipboard?.writeText(command).then(() => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1500);
              });
            }}
          >
            {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      </div>
    </section>
  );
}
