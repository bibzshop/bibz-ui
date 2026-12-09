import { useState } from "react";

import {
  AgentMascot,
  BOT_MOODS,
  BOT_RENDERS,
  BOT_SIZES,
  type BotLook,
  type BotMood,
  type BotRender,
  type BotWorkMode,
  DEFAULT_BOT_LOOK,
  DEFAULT_MENTOR_LOOK,
  randomBotLook,
  seededRng,
} from "@/registry/agents/ui/agent-mascot/agent-mascot";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { ToggleGroup, ToggleGroupItem } from "@/registry/base/ui/toggle-group";

const MOOD_LABELS: Record<BotMood, string> = {
  idle: "Idle",
  sleeping: "Sleeping",
  working: "Working",
  attention: "Attention",
  celebrating: "Celebrating",
  listening: "Listening",
  eating: "Eating",
  error: "Error",
};

const RENDER_LABELS: Record<BotRender, string> = {
  dots: "Dots",
  dither: "Dither",
  pixel: "Pixel",
  morph: "Morph",
  lowpoly: "Low poly",
  crt: "CRT",
};

const GALLERY_MOODS: BotMood[] = ["idle", "working", "celebrating", "error"];

const LOOKS: { name: string; look: BotLook }[] = [
  { name: "Default", look: DEFAULT_BOT_LOOK },
  { name: "Mentor", look: DEFAULT_MENTOR_LOOK },
  {
    name: "TV head, crown",
    look: { ...DEFAULT_BOT_LOOK, head: "tv", hat: "crown", eyes: "pixel", color: "gold", dots: "square" },
  },
  {
    name: "Round, cat ears, glasses",
    look: { ...DEFAULT_BOT_LOOK, head: "round", ears: "cat", face: "glasses", color: "flamingo", trait: "bounce" },
  },
  {
    name: "Wizard on a wheel",
    look: { ...DEFAULT_BOT_LOOK, head: "dome", hat: "wizard", body: "wheel", eyes: "visor", color: "amethyst" },
  },
  { name: "Random (seed 3)", look: randomBotLook(seededRng(3)) },
  { name: "Random (seed 11)", look: randomBotLook(seededRng(11)) },
  { name: "Random (seed 42)", look: randomBotLook(seededRng(42)) },
];

export const layout = "padded";

export default function AgentMascotDemo() {
  const [mood, setMood] = useState<BotMood>("working");
  const [work, setWork] = useState<BotWorkMode>("thinking");
  const [render, setRender] = useState<BotRender>("dots");
  return (
    <div className="flex flex-col items-center gap-6">
      <AgentMascot
        look={DEFAULT_BOT_LOOK}
        mood={mood}
        work={work}
        render={render}
        size={BOT_SIZES.large}
        label={`Agent, ${mood}, ${RENDER_LABELS[render]} style`}
      />
      <SegmentedControl
        label="Render style"
        size="sm"
        value={render}
        onValueChange={setRender}
        options={BOT_RENDERS.map((r) => ({ value: r, label: RENDER_LABELS[r] }))}
      />
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={mood}
        onValueChange={(v) => v && setMood(v as BotMood)}
        aria-label="Mood"
        className="flex-wrap justify-center"
      >
        {BOT_MOODS.map((m) => (
          <ToggleGroupItem key={m} value={m}>
            {MOOD_LABELS[m]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <SegmentedControl
        label="Work mode"
        size="sm"
        value={work}
        onValueChange={setWork}
        disabled={mood !== "working"}
        options={[
          { value: "thinking", label: "Thinking" },
          { value: "typing", label: "Typing" },
        ]}
      />
    </div>
  );
}

export const variants = {
  "Render styles": () => (
    <div className="grid grid-cols-[auto_repeat(4,minmax(0,1fr))] items-center gap-x-6 gap-y-4">
      <span />
      {GALLERY_MOODS.map((m) => (
        <span key={m} className="text-center text-muted-foreground text-xs">
          {MOOD_LABELS[m]}
        </span>
      ))}
      {BOT_RENDERS.map((r, row) => (
        <div key={r} className="contents">
          <span className="font-medium text-muted-foreground text-xs">{RENDER_LABELS[r]}</span>
          {GALLERY_MOODS.map((m, col) => (
            <div key={m} className="flex justify-center">
              <AgentMascot
                look={LOOKS[row % LOOKS.length]!.look}
                mood={m}
                render={r}
                seed={row * 7 + col * 3 + 1}
                label={`${RENDER_LABELS[r]}, ${MOOD_LABELS[m]}`}
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  ),
  "Render styles, avatars": () => (
    <div className="flex flex-wrap items-end justify-center gap-6">
      {BOT_RENDERS.map((r, i) => (
        <figure key={r} className="flex flex-col items-center gap-2">
          <AgentMascot
            look={DEFAULT_MENTOR_LOOK}
            mood="idle"
            framing="head"
            render={r}
            size={BOT_SIZES.large}
            seed={i + 1}
            label={`Mentor, ${RENDER_LABELS[r]}`}
          />
          <figcaption className="text-muted-foreground text-xs">{RENDER_LABELS[r]}</figcaption>
        </figure>
      ))}
    </div>
  ),
  Moods: () => (
    <div className="flex flex-wrap justify-center gap-x-8 gap-y-5">
      {BOT_MOODS.map((m, i) => (
        <figure key={m} className="flex flex-col items-center gap-2">
          <AgentMascot look={DEFAULT_BOT_LOOK} mood={m} seed={i * 7 + 1} label={MOOD_LABELS[m]} />
          <figcaption className="text-muted-foreground text-xs">{MOOD_LABELS[m]}</figcaption>
        </figure>
      ))}
    </div>
  ),
  Looks: () => (
    <div className="flex flex-wrap justify-center gap-x-8 gap-y-5">
      {LOOKS.map(({ name, look }, i) => (
        <figure key={name} className="flex flex-col items-center gap-2">
          <AgentMascot look={look} mood="idle" seed={i * 5 + 2} label={name} />
          <figcaption className="text-center text-muted-foreground text-xs">{name}</figcaption>
        </figure>
      ))}
    </div>
  ),
  "Head framing (avatar)": () => (
    <div className="flex items-end gap-4">
      {(["badge", "small", "medium", "large"] as const).map((s) => (
        <figure key={s} className="flex flex-col items-center gap-2">
          <AgentMascot
            look={DEFAULT_MENTOR_LOOK}
            mood="idle"
            framing="head"
            size={BOT_SIZES[s]}
            frozen
            label="Mentor"
          />
          <figcaption className="text-muted-foreground text-xs">
            {s} · {BOT_SIZES[s]}px
          </figcaption>
        </figure>
      ))}
    </div>
  ),
  "Custom colours": () => (
    <div className="flex flex-wrap items-center gap-6">
      <AgentMascot
        look={DEFAULT_BOT_LOOK}
        mood="celebrating"
        seed={4}
        label="Accent from the colors prop"
        colors={{ accent: "var(--chart-3)", hot: "var(--chart-4)" }}
      />
      <AgentMascot
        look={DEFAULT_BOT_LOOK}
        mood="listening"
        seed={9}
        label="Accent from a custom property"
        className="[--agent-mascot-accent:var(--chart-2)]"
      />
      <span className="text-success">
        <AgentMascot
          look={DEFAULT_BOT_LOOK}
          mood="idle"
          seed={13}
          label="Accent from currentColor"
          colors={{ accent: "currentColor" }}
        />
      </span>
    </div>
  ),
  Frozen: () => (
    <div className="flex flex-wrap items-center gap-6">
      <AgentMascot look={DEFAULT_BOT_LOOK} mood="error" frozen background label="Error, telling instant" />
      <AgentMascot look={LOOKS[2]!.look} mood="eating" frozen background label="Eating, telling instant" />
      <AgentMascot look={LOOKS[3]!.look} mood="idle" frozen={1003.2} background label="Idle at t = 1003.2 s" />
    </div>
  ),
};

export const props = [
  {
    name: "look",
    type: "BotLook",
    default: "—",
    description:
      "Parts (head, eyes, mouth, antenna, ears, hat, face, neck, body, dots, trait) and color (`accent` follows the theme, or a preset).",
  },
  {
    name: "mood",
    type: '"idle" | "sleeping" | "working" | "attention" | "celebrating" | "listening" | "eating" | "error"',
    default: "—",
    description: "What the mascot is doing; changes dissolve into each other.",
  },
  {
    name: "work",
    type: '"thinking" | "typing"',
    default: '"typing"',
    description: "Sub-mode of `working`: thought bubble or tiny keyboard.",
  },
  {
    name: "size",
    type: "number",
    default: "54 (BOT_SIZES.medium)",
    description: "Head height, antenna included, in CSS px.",
  },
  {
    name: "framing",
    type: '"stage" | "head"',
    default: '"stage"',
    description: "The whole scene with its props, or the head alone (avatar).",
  },
  {
    name: "frozen",
    type: "boolean | number",
    default: "—",
    description: "One frame, no loop: `true` for the mood's telling instant, a number for a time in seconds.",
  },
  {
    name: "label",
    type: "string",
    default: "—",
    description: "Accessible name (role img). Without it the mascot is decorative (aria-hidden).",
  },
  {
    name: "seed",
    type: "number",
    default: "0",
    description: "Offsets the clock so mascots side by side do not blink together.",
  },
  { name: "background", type: "boolean", default: "false", description: "Faint unlit dots around the mascot." },
  {
    name: "colors",
    type: "Partial<BotColors>",
    default: "—",
    description:
      "CSS colours (accent, hot, ink, faint, amber, red, water, leaf) that win over the theme and `--agent-mascot-*`.",
  },
  {
    name: "render",
    type: '"dots" | "dither" | "pixel" | "morph" | "lowpoly" | "crt"',
    default: '"dots"',
    description:
      "How the grid is painted: dot matrix, 1-bit trame, 8-bit sprite, liquid blob, faceted gem or phosphor tube. Every mood and part works in each; reduced motion gives a still frame.",
  },
  {
    name: "className",
    type: "string",
    default: "—",
    description: "Classes on the canvas; also where `--agent-mascot-*` overrides go.",
  },
  {
    name: "...props",
    type: 'React.ComponentProps<"canvas">',
    default: "—",
    description: "Any other canvas attribute (id, title, onClick, ref…).",
  },
];
