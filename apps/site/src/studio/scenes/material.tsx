/**
 * The material lab: every surface level made of the active material, laid on a
 * test card so translucency, frost and refraction have something to show
 * against, controls to press, and a bench that opens real overlays to play the
 * reveal. Picking a reveal or a material replays it by itself.
 */
import { useRef, useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { Card } from "@/registry/base/ui/card";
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
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/registry/base/ui/popover";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Switch } from "@/registry/base/ui/switch";
import { materialDef, REVEALS, resolveMaterial, resolveReveal } from "@/registry/core/lib/engine";
import type { Theme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { backdropName } from "../describe";
import { useAutoplay } from "../state";
import { Spot } from "../ui";
import { Bench, DialogSpecimen, FigureCard, MenuSpecimen, ReplayButton } from "./parts";

type Ground = "auto" | "card" | "theme";

/** Bold shapes and fine stripes: what a pane blurs, tints and bends is easy to read against them. */
const TEST_CARD = [
  "radial-gradient(circle 8rem at 10% 22%, var(--chart-1) 98%, transparent)",
  "radial-gradient(circle 6rem at 46% 12%, var(--chart-3) 98%, transparent)",
  "radial-gradient(circle 9rem at 84% 34%, var(--chart-2) 98%, transparent)",
  "radial-gradient(circle 10rem at 30% 96%, var(--chart-4) 98%, transparent)",
  "radial-gradient(circle 7rem at 72% 92%, var(--chart-5) 98%, transparent)",
  "repeating-linear-gradient(90deg, color-mix(in oklab, var(--foreground) 70%, transparent) 0 2px, transparent 2px 26px)",
].join(", ");

/** Opens `open`-controlled overlays from outside: closed, then open again so the reveal plays. */
export function useOverlayDemo(lingerMs?: number) {
  const [open, setOpen] = useState(false);
  const timers = useRef<number[]>([]);
  const play = () => {
    for (const t of timers.current) window.clearTimeout(t);
    setOpen(false);
    timers.current = [window.setTimeout(() => setOpen(true), 140)];
    if (lingerMs) timers.current.push(window.setTimeout(() => setOpen(false), 140 + lingerMs));
  };
  const show = () => setOpen(true);
  return { open, setOpen, play, show };
}

const MATERIAL_KEYS = ["material", "texture", "skin"] as const;

function Level({ name, use, children }: { name: string; use: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Spot on={MATERIAL_KEYS} label={name} className="w-fit max-w-full">
        {children}
      </Spot>
      <div className="w-fit rounded-sm bg-background/85 px-1.5 py-0.5 font-mono text-[10.5px] text-muted-foreground">
        <span className="text-foreground">{name}</span> · {use}
      </div>
    </div>
  );
}

export function MaterialScene({ theme }: { theme: Theme }) {
  const def = materialDef(resolveMaterial(theme.material));
  const reveal = resolveReveal(theme.material);
  const revealName = REVEALS.find((r) => r.id === reveal)?.name ?? reveal;
  const plainGround = ["style", "plain"].includes(theme.atmosphere.backdrop);
  const [ground, setGround] = useState<Ground>("auto");
  const testCard = ground === "card" || (ground === "auto" && def.backdrop && plainGround);
  const menu = useOverlayDemo();
  useAutoplay(["reveal", "material.id"], menu.play);
  // Liquidity, dispersion and the variant only bend light on real overlays: bring one up to look at.
  useAutoplay(
    ["material.liquidity", "material.chroma", "material.variant", "material.cell", "material.steps"],
    menu.show,
  );

  return (
    <div className="space-y-3">
      <Bench
        bare
        title={`Surfaces · ${def.name}`}
        lead={
          testCard
            ? `${def.description} Shown over a test card: shapes and stripes make blur, tint and refraction readable.`
            : `${def.description} Shown over your page ground (${backdropName(theme.atmosphere.backdrop).toLowerCase()}).`
        }
        action={
          <SegmentedControl<Ground>
            label="What is behind the surfaces"
            size="sm"
            value={ground}
            onValueChange={setGround}
            options={[
              {
                value: "auto",
                label: "Auto",
                title: "A test card when the material is translucent and the ground is plain",
              },
              { value: "card", label: "Test card", title: "Bold shapes and stripes behind the surfaces" },
              { value: "theme", label: "Theme ground", title: "Exactly what the theme paints" },
            ]}
          />
        }
        bodyClassName="relative"
      >
        {testCard && (
          <div
            aria-hidden
            className="absolute inset-0 rounded-(--card-radius) border border-line bg-background"
            style={{ backgroundImage: TEST_CARD }}
          />
        )}
        <div className="relative grid gap-x-6 gap-y-7 p-2 sm:grid-cols-2 xl:grid-cols-4 xl:p-6">
          <Level name="Card" use="cards, panels">
            <FigureCard className="w-64 max-w-full" />
          </Level>
          <Level name="Raised" use="hovered cards">
            <Card variant="elevated" interactive padding="none" className="w-56 max-w-full gap-2 p-4">
              <div className="text-sm font-semibold">Quarterly report</div>
              <p className="text-sm text-muted-foreground">Hover me: liquid follows the pointer.</p>
              <div className="flex gap-2">
                <Button size="sm">Open</Button>
                <Button size="sm" variant="outline">
                  Share
                </Button>
              </div>
            </Card>
          </Level>
          <Level name="Overlay" use="menus, popovers">
            <MenuSpecimen />
          </Level>
          <Level name="Floating" use="dialogs, sheets">
            <DialogSpecimen className="w-64 max-w-full" />
          </Level>
        </div>
      </Bench>

      <div className="grid gap-3 xl:grid-cols-2">
        <Bench
          title={`Reveal · ${revealName}`}
          lead={
            reveal === "none"
              ? "No reveal: overlays simply follow the motion preset. Pick one in the bubble to see it here."
              : `${REVEALS.find((r) => r.id === reveal)?.description} Open any of these, or press play.`
          }
          action={<ReplayButton onClick={menu.play}>Play</ReplayButton>}
          bodyClassName="flex flex-wrap items-start gap-2"
        >
          <Spot on={["reveal", "material.id"]} label="Opens with the reveal" className="flex flex-wrap gap-2">
            <DropdownMenu open={menu.open} onOpenChange={menu.setOpen} modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">Menu</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48">
                <DropdownMenuLabel>{def.name}</DropdownMenuLabel>
                <DropdownMenuItem>Rename</DropdownMenuItem>
                <DropdownMenuItem>Duplicate</DropdownMenuItem>
                <DropdownMenuItem>Move to…</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem>Archive</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline">Popover</Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-64">
                <PopoverTitle>{def.name}</PopoverTitle>
                <PopoverDescription>{def.description}</PopoverDescription>
              </PopoverContent>
            </Popover>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline">Dialog</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{def.name} dialog</DialogTitle>
                  <DialogDescription>
                    A floating surface, opened with the {revealName.toLowerCase()} reveal.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button>Done</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </Spot>
        </Bench>

        <Bench
          title="Controls"
          lead="Controls follow the material with no prop: liquid swells on press, clay sinks, pixel drops onto its shadow. Press and hold."
        >
          <Spot
            on={MATERIAL_KEYS}
            label="Controls"
            className={cn("flex w-fit max-w-full flex-wrap items-center gap-3")}
          >
            <Button className="press">Press me</Button>
            <Button variant="outline" className="press">
              And me
            </Button>
            <Switch defaultChecked aria-label="A switch" />
            <Input defaultValue="A field" className="w-36" aria-label="A field" />
          </Spot>
        </Bench>
      </div>
    </div>
  );
}
