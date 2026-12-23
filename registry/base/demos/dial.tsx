import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import {
  Dial,
  type DialAppearance,
  type DialBackdrop,
  type DialGesture,
  type DialHandle,
  DialHotspot,
  type DialItem,
  DialLayer,
  type DialProps,
  DialRing,
  type DialShape,
  type DialSize,
  DialSlider,
  DialTrigger,
  type DialVariant,
} from "@/registry/base/ui/dial";
import { Label } from "@/registry/base/ui/label";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Slider } from "@/registry/base/ui/slider";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  Monitor,
  Moon,
  Settings2,
  SlidersHorizontal,
  Sun,
  Underline,
  X,
} from "@/registry/core/lib/icons";

const ACCENTS: DialItem[] = [
  { value: "ember", label: "Ember", color: "oklch(0.68 0.19 40)" },
  { value: "citrus", label: "Citrus", color: "oklch(0.86 0.17 95)" },
  { value: "moss", label: "Moss", color: "oklch(0.66 0.15 145)" },
  { value: "lagoon", label: "Lagoon", color: "oklch(0.7 0.12 200)" },
  { value: "indigo", label: "Indigo", color: "oklch(0.55 0.2 270)" },
  { value: "orchid", label: "Orchid", color: "oklch(0.68 0.19 320)" },
];
const FONTS: DialItem[] = ["Inter", "Geist", "Lora", "Mono", "Serif", "Rounded", "Display"].map((v) => ({
  value: v.toLowerCase(),
  label: v,
}));
const DENSITY: DialItem[] = ["Compact", "Cozy", "Roomy"].map((v) => ({ value: v.toLowerCase(), label: v }));
const SPEED: DialItem[] = ["0.5×", "0.75×", "1×", "1.25×", "1.5×", "2×"].map((v) => ({ value: v, label: v }));
const MODE: DialItem[] = [
  { value: "light", label: "Light", icon: <Sun /> },
  { value: "dark", label: "Dark", icon: <Moon /> },
  { value: "system", label: "System", icon: <Monitor /> },
];
const ALIGN: DialItem[] = [
  { value: "left", label: "Left", icon: <AlignLeft /> },
  { value: "center", label: "Center", icon: <AlignCenter /> },
  { value: "right", label: "Right", icon: <AlignRight /> },
];
const WEIGHT: DialItem[] = [
  { value: "regular", label: "Regular", icon: <Underline /> },
  { value: "bold", label: "Bold", icon: <Bold /> },
  { value: "italic", label: "Italic", icon: <Italic /> },
];

/** What the rings set, shown on a card so every notch is visible. */
function useLook() {
  const [accent, setAccent] = React.useState("lagoon");
  const [font, setFont] = React.useState("inter");
  const [density, setDensity] = React.useState("cozy");
  const [speed, setSpeed] = React.useState("1×");
  const [mode, setMode] = React.useState("light");
  const [radius, setRadius] = React.useState(14);
  return {
    accent,
    setAccent,
    font,
    setFont,
    density,
    setDensity,
    speed,
    setSpeed,
    mode,
    setMode,
    radius,
    setRadius,
  };
}

const labelOf = (items: DialItem[], value: string) => items.find((item) => item.value === value)?.label ?? value;

function Card({ look, hint }: { look: ReturnType<typeof useLook>; hint: string }) {
  const color = ACCENTS.find((a) => a.value === look.accent)?.color;
  const pad = look.density === "compact" ? "p-3" : look.density === "roomy" ? "p-6" : "p-4";
  return (
    <div
      className={`w-64 border border-line bg-card shadow-(--card-shadow) surface-card transition-[padding,border-radius] duration-base ${pad}`}
      style={{ borderRadius: look.radius }}
    >
      <div className="mb-3 h-1.5 w-14 rounded-full transition-colors duration-base" style={{ background: color }} />
      <p className="text-sm font-semibold text-foreground">{hint}</p>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {(
          [
            ["Accent", labelOf(ACCENTS, look.accent)],
            ["Font", labelOf(FONTS, look.font)],
            ["Density", labelOf(DENSITY, look.density)],
            ["Speed", look.speed],
            ["Mode", labelOf(MODE, look.mode)],
            ["Radius", `${look.radius}px`],
          ] as const
        ).map(([name, value]) => (
          <React.Fragment key={name}>
            <dt>{name}</dt>
            <dd className="text-right text-foreground tabular-nums">{value}</dd>
          </React.Fragment>
        ))}
      </dl>
    </div>
  );
}

function Stage({
  hold = true,
  hint,
  busy = false,
  tall = false,
  opener = <DialTrigger />,
  ...dial
}: Omit<DialProps, "children"> & {
  hold?: boolean;
  hint: string;
  busy?: boolean;
  tall?: boolean;
  /** What opens the rings: the round button by default. */
  opener?: React.ReactNode;
}) {
  const look = useLook();
  return (
    <div
      className={`relative w-full overflow-hidden ${tall ? "h-[min(600px,82svh)]" : "h-[min(460px,72svh)]"} rounded-(--card-radius) border border-line bg-muted/40`}
    >
      {busy ? (
        <div aria-hidden className="absolute inset-0">
          <div
            className="absolute -top-16 -left-10 size-72 rounded-full blur-2xl"
            style={{ background: ACCENTS[0]?.color }}
          />
          <div
            className="absolute right-0 bottom-0 size-80 rounded-full blur-2xl"
            style={{ background: ACCENTS[4]?.color }}
          />
          <div
            className="absolute top-1/3 left-1/2 size-56 rounded-full blur-2xl"
            style={{ background: ACCENTS[3]?.color }}
          />
        </div>
      ) : null}
      {/* Away from the rings, which open from the bottom right. */}
      <div className="relative grid h-full content-start justify-items-start p-4 sm:p-6">
        <Card look={look} hint={hint} />
      </div>
      <Dial strategy="absolute" {...dial}>
        {opener}
        <DialLayer>
          <DialRing label="Density" items={DENSITY} value={look.density} onValueChange={look.setDensity} />
          <DialRing label="Font" items={FONTS} value={look.font} onValueChange={look.setFont} />
          <DialRing label="Accent" items={ACCENTS} value={look.accent} onValueChange={look.setAccent} />
        </DialLayer>
        {hold ? (
          <DialLayer on="hold">
            <DialRing label="Mode" items={MODE} value={look.mode} onValueChange={look.setMode} />
            <DialSlider
              label="Radius"
              min={0}
              max={28}
              value={look.radius}
              onValueChange={look.setRadius}
              format={(v) => `${v}px`}
            />
            <DialRing label="Speed" items={SPEED} value={look.speed} onValueChange={look.setSpeed} />
          </DialLayer>
        ) : null}
      </Dial>
    </div>
  );
}

function Setting({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  unit = "",
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  unit?: string;
}) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between">
        <Label>{label}</Label>
        <span className="text-xs text-muted-foreground tabular-nums">
          {value}
          {unit}
        </span>
      </div>
      <Slider value={[value]} min={min} max={max} step={step} onValueChange={(v) => onChange(v[0] ?? value)} />
    </div>
  );
}

/** Every setting of the Dial on one panel, the rings kept open to watch them change. Above the
 *  stage when there is room; on a phone, a button folds it out over the stage. */
function Playground() {
  const [variant, setVariant] = React.useState<DialVariant>("corner");
  const [shape, setShape] = React.useState<DialShape>("arc");
  const [appearance, setAppearance] = React.useState<DialAppearance>("segments");
  const [size, setSize] = React.useState<DialSize>("md");
  const [backdrop, setBackdrop] = React.useState<DialBackdrop>("scrim");
  const [span, setSpan] = React.useState(0);
  const [rotate, setRotate] = React.useState(0);
  const [thickness, setThickness] = React.useState(0);
  const [gap, setGap] = React.useState(6);
  const [itemSize, setItemSize] = React.useState(88);
  const [squash, setSquash] = React.useState(0.62);
  const [open, setOpen] = React.useState<"tap" | "hold" | null>("tap");
  const [panel, setPanel] = React.useState(false);
  const [opener, setOpener] = React.useState<"button" | DialGesture>("button");
  return (
    <div className="@container w-full">
      <div className="relative grid gap-4">
        <Button
          variant="secondary"
          size="sm"
          className="absolute top-3 left-3 z-[60] shadow-sm @xl:hidden"
          aria-expanded={panel}
          onClick={() => setPanel((p) => !p)}
        >
          {panel ? <X /> : <Settings2 />}
          {panel ? "Close" : "Settings"}
        </Button>
        <div
          className={`${panel ? "grid" : "hidden"} absolute inset-x-3 top-14 z-[60] max-h-[calc(100%-4.5rem)] content-start gap-3 overflow-auto rounded-(--card-radius) border border-line bg-card p-3 shadow-(--card-shadow) @xl:static @xl:grid @xl:max-h-none @xl:grid-cols-2 @xl:gap-4 @xl:p-4 @xl:shadow-none`}
        >
          <SegmentedControl
            label="Variant"
            size="sm"
            value={variant}
            onValueChange={setVariant}
            options={[
              { value: "corner", label: "Corner" },
              { value: "edge", label: "Edge" },
              { value: "fullscreen", label: "Full" },
              { value: "floating", label: "Float" },
            ]}
          />
          <SegmentedControl
            label="Shape"
            size="sm"
            value={shape}
            onValueChange={setShape}
            options={[
              { value: "arc", label: "Arc" },
              { value: "oval", label: "Oval" },
              { value: "line", label: "Line" },
            ]}
          />
          <SegmentedControl
            label="Appearance"
            size="sm"
            value={appearance}
            onValueChange={setAppearance}
            options={[
              { value: "segments", label: "Tiles" },
              { value: "track", label: "Track" },
              { value: "glass", label: "Glass" },
              { value: "minimal", label: "Min" },
            ]}
          />
          <div className="grid grid-cols-2 gap-3">
            <SegmentedControl
              label="Size"
              size="sm"
              value={size}
              onValueChange={setSize}
              options={[
                { value: "sm", label: "S" },
                { value: "md", label: "M" },
                { value: "lg", label: "L" },
              ]}
            />
            <SegmentedControl
              label="Backdrop"
              size="sm"
              value={backdrop}
              onValueChange={setBackdrop}
              options={[
                { value: "scrim", label: "Halo" },
                { value: "veil", label: "Veil" },
                { value: "none", label: "—" },
              ]}
            />
          </div>
          <SegmentedControl
            label="Open with"
            size="sm"
            value={opener}
            onValueChange={setOpener}
            options={[
              { value: "button", label: "Button" },
              { value: "tap", label: "Tap" },
              { value: "double-tap", label: "2× tap" },
              { value: "hold", label: "Hold" },
              { value: "swipe", label: "Swipe" },
            ]}
          />
          <Setting
            label={shape === "line" ? "Length (0: auto)" : "Span (0: auto)"}
            value={span}
            min={0}
            max={shape === "line" ? 720 : 360}
            step={shape === "line" ? 10 : 5}
            unit={shape === "line" ? "px" : "°"}
            onChange={setSpan}
          />
          <Setting label="Rotate" value={rotate} min={-90} max={90} step={5} unit="°" onChange={setRotate} />
          <Setting label="Thickness (0: auto)" value={thickness} min={0} max={96} unit="px" onChange={setThickness} />
          <Setting label="Gap" value={gap} min={0} max={24} unit="px" onChange={setGap} />
          <Setting label="Item size" value={itemSize} min={48} max={160} unit="px" onChange={setItemSize} />
          {shape === "oval" ? (
            <Setting label="Squash" value={squash} min={0.3} max={1} step={0.02} onChange={setSquash} />
          ) : null}
        </div>
        <Stage
          tall
          hint={opener === "button" ? "Change a setting, the rings follow" : `No button: ${opener} the corner or side`}
          opener={opener === "button" ? <DialTrigger /> : <DialHotspot gesture={opener} />}
          hold={opener === "button"}
          variant={variant}
          anchor={variant === "edge" ? "right" : "bottom-right"}
          shape={shape}
          appearance={appearance}
          size={size}
          backdrop={backdrop}
          span={span || undefined}
          rotate={rotate}
          thickness={thickness || undefined}
          gap={gap}
          itemSize={itemSize}
          squash={squash}
          open={open}
          onOpenChange={setOpen}
        />
      </div>
    </div>
  );
}

const PLANS: DialItem[] = [
  {
    value: "free",
    label: "Free",
    content: "One project, community support. Everything you need to try it out.",
  },
  {
    value: "pro",
    label: "Pro",
    content: "Unlimited projects, priority support and version history for 90 days.",
  },
  {
    value: "team",
    label: "Team",
    content: "Shared workspaces, roles and a single bill. Up to 50 seats.",
  },
  {
    value: "scale",
    label: "Scale",
    content: "SSO, audit logs and an uptime SLA. Volume pricing past 50 seats.",
  },
];
const BILLING: DialItem[] = [
  { value: "monthly", label: "Monthly", content: "Pay as you go, cancel at any time." },
  { value: "yearly", label: "Yearly", content: "Two months free, billed once a year." },
];

/** No button at all: any event of the page opens the dial where it happened. */
function AnyEventDemo() {
  const dial = React.useRef<DialHandle>(null);
  const [accent, setAccent] = React.useState("lagoon");
  const [font, setFont] = React.useState("inter");
  return (
    <div
      className="relative grid h-[min(460px,72svh)] w-full touch-manipulation place-items-center overflow-hidden rounded-(--card-radius) border border-line bg-muted/40 p-6 text-center select-none"
      onDoubleClick={(e) => dial.current?.open("tap", { x: e.clientX, y: e.clientY })}
      onContextMenu={(e) => {
        e.preventDefault();
        dial.current?.open("tap", { x: e.clientX, y: e.clientY });
      }}
    >
      <div>
        <div
          className="mx-auto mb-3 h-1.5 w-14 rounded-full"
          style={{ background: ACCENTS.find((a) => a.value === accent)?.color }}
        />
        <p className="text-sm font-semibold text-foreground">Double-click or right-click anywhere</p>
        <p className="text-xs text-muted-foreground tabular-nums">
          {accent} · {font}
        </p>
      </div>
      <Dial handle={dial} variant="floating" appearance="glass" strategy="absolute">
        <DialLayer>
          <DialRing label="Font" items={FONTS} value={font} onValueChange={setFont} />
          <DialRing label="Accent" items={ACCENTS} value={accent} onValueChange={setAccent} />
        </DialLayer>
      </Dial>
    </div>
  );
}

/** The page veiled like a dialog; each pick shows its own block in the free corner. */
function VeilDemo() {
  const [plan, setPlan] = React.useState("pro");
  const [billing, setBilling] = React.useState("yearly");
  return (
    <div className="relative h-[min(460px,72svh)] w-full overflow-hidden rounded-(--card-radius) border border-line bg-muted/40">
      <div className="grid h-full place-items-center p-6 text-center">
        <div>
          <p className="text-sm text-muted-foreground">Your plan</p>
          <p className="text-2xl font-semibold text-foreground">
            {PLANS.find((p) => p.value === plan)?.label} · {billing}
          </p>
        </div>
      </div>
      <Dial strategy="absolute" backdrop="veil" appearance="track">
        <DialTrigger />
        <DialLayer>
          <DialRing label="Billing" items={BILLING} value={billing} onValueChange={setBilling} />
          <DialRing label="Plan" items={PLANS} value={plan} onValueChange={setPlan} />
        </DialLayer>
      </Dial>
    </div>
  );
}

export default function DialDemo() {
  const stage = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState<DialProps["open"]>(null);
  // Open at first sight, but not in a hidden or inert copy of the demo.
  React.useEffect(() => {
    if (stage.current?.offsetParent && !stage.current.closest("[inert]")) setOpen("tap");
  }, []);
  return (
    <div ref={stage} className="w-full">
      <Stage variant="corner" appearance="segments" hint="Tap the cog, or hold it" open={open} onOpenChange={setOpen} />
    </div>
  );
}

export const variants = {
  "Playground: every setting": Playground,
  "Veil: each pick shows its block": VeilDemo,
  "No button: swipe in from the side": () => (
    <Stage
      variant="edge"
      anchor="right"
      appearance="track"
      hint="Swipe in from the right edge"
      opener={<DialHotspot gesture="swipe" />}
      hold={false}
    />
  ),
  "Any event: double-click anywhere": AnyEventDemo,
  "Straight rows from a corner": () => (
    <Stage variant="corner" shape="line" appearance="segments" hint="Rows you slide, like rulers" />
  ),
  "Oval along a side": () => (
    <Stage variant="edge" anchor="right" shape="oval" appearance="track" hint="A stretched half wheel" tall />
  ),
  "Track: a toothed bezel along a side": () => (
    <Stage variant="edge" anchor="right" appearance="track" hint="Half a wheel on the right edge" tall />
  ),
  "Glass over a busy page": () => (
    <Stage variant="corner" anchor="bottom-left" appearance="glass" hint="Frosted rings" busy />
  ),
  "Fullscreen: the wheels take the page": () => (
    <Stage variant="fullscreen" appearance="segments" hint="The pick is named in the middle" />
  ),
  "Floating and minimal: drag the button": () => (
    <Stage variant="floating" anchor="bottom-left" appearance="minimal" hint="Drag the cog anywhere" hold={false} />
  ),
  "Icons, small, from the top corner": () => {
    const [align, setAlign] = React.useState("left");
    const [weight, setWeight] = React.useState("regular");
    return (
      <div className="relative h-[340px] w-full overflow-hidden rounded-(--card-radius) border border-line bg-muted/40">
        <p
          className="grid h-full place-items-center p-10 text-lg text-foreground"
          style={{
            textAlign: align as React.CSSProperties["textAlign"],
            fontWeight: weight === "bold" ? 700 : 400,
            fontStyle: weight === "italic" ? "italic" : "normal",
          }}
        >
          Turn the rings to set this paragraph.
        </p>
        <Dial anchor="top-right" size="sm" appearance="track" strategy="absolute">
          <DialTrigger aria-label="Text settings">
            <SlidersHorizontal />
          </DialTrigger>
          <DialLayer>
            <DialRing label="Align" items={ALIGN} value={align} onValueChange={setAlign} />
            <DialRing label="Weight" items={WEIGHT} value={weight} onValueChange={setWeight} />
          </DialLayer>
        </Dial>
      </div>
    );
  },
};

export const props = [
  {
    name: "variant",
    type: '"corner" | "edge" | "fullscreen" | "floating"',
    default: '"corner"',
    description: "Dial: how the wheels open around the button.",
  },
  {
    name: "appearance",
    type: '"segments" | "track" | "glass" | "minimal"',
    default: '"segments"',
    description: "Dial: tiles, a toothed bezel under a lens, the same frosted, or names only.",
  },
  { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Dial: ring thickness and type size." },
  {
    name: "shape",
    type: '"arc" | "oval" | "line"',
    default: '"arc"',
    description: "Dial: round rings, stretched rings, or straight rows.",
  },
  {
    name: "span / rotate",
    type: "number",
    default: "the variant's",
    description: "Dial: degrees the rings cover (px for a line), and degrees to turn the fan.",
  },
  {
    name: "thickness / gap / itemSize",
    type: "number",
    default: "auto / 6 / 88",
    description: "Dial (thickness and itemSize also per ring): px across a ring, between rings, along a name.",
  },
  { name: "squash", type: "number", default: "0.62", description: "Dial: an oval's flatness, 0.3 to 1." },
  {
    name: "backdrop",
    type: '"scrim" | "veil" | "none"',
    default: '"scrim"',
    description: "Dial: a halo behind the rings, the whole page veiled like a dialog, or nothing.",
  },
  {
    name: "anchor",
    type: "corner or side",
    default: '"bottom-right"',
    description: "Dial: where the button sits (a side for edge).",
  },
  {
    name: "strategy",
    type: '"fixed" | "absolute"',
    default: '"fixed"',
    description: "Dial: over the window, or over a positioned parent.",
  },
  { name: "holdDelay", type: "number", default: "450", description: "Dial: ms of press before the hold layer opens." },
  {
    name: "handle",
    type: "Ref<{ open(layer?, at?), close(), toggle() }>",
    default: "—",
    description: "Dial: open it from any event; a floating dial opens at `at`.",
  },
  {
    name: "gesture / layer / reach",
    type: '"tap" | "double-tap" | "hold" | "swipe" / layer / number',
    default: '"tap" / "tap" / 56',
    description: "DialHotspot: a zone at the corner or side that opens the rings, no button needed.",
  },
  { name: "on", type: '"tap" | "hold"', default: '"tap"', description: "DialLayer: what opens it." },
  {
    name: "items",
    type: "{ value, label, icon?, color?, content? }[]",
    default: "—",
    description: "DialRing: the names round the ring; it loops. `content`: a block shown while picked.",
  },
  {
    name: "value / onValueChange",
    type: "string / (value) => void",
    default: "—",
    description: "DialRing: the pick, changed at every notch.",
  },
  { name: "onValueCommit", type: "(value) => void", default: "—", description: "DialRing: once the ring settles." },
  {
    name: "min / max / step / format",
    type: "number / (value) => string",
    default: "0 / 100 / 1",
    description: "DialSlider: a ring you drag a number along.",
  },
];
