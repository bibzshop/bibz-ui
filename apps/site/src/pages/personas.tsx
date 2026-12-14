/**
 * Persona studio: build an agent's character with the library's PersonaCreator (presets, design,
 * kind, the whole wardrobe, the palette, a live stage for every mood), see the same character in
 * every design and kind at once, pick one from a wall of random characters, and copy the code of
 * the current look.
 */
import { useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import {
  DEFAULT_PERSONA_LOOK,
  PERSONA_DESIGNS,
  PERSONA_KINDS,
  PERSONA_MOODS,
  PERSONA_PART_KEYS,
  PERSONA_PARTS,
  PERSONA_PRESETS,
  PERSONA_SUPPORT,
  Persona,
  type PersonaDesign,
  type PersonaLook,
  type PersonaMood,
  randomPersonaLook,
  readPersonaLook,
} from "@/registry/agents/ui/persona/persona";
import { DEFAULT_PERSONA_CREATOR_LABELS, PersonaCreator } from "@/registry/agents/ui/persona-creator";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Dices } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { CodeBlock } from "../code-block";
import { Page, PageHeader, Panel } from "../page";

const DESIGN_NAME = DEFAULT_PERSONA_CREATOR_LABELS.designs;
const KIND_NAME = DEFAULT_PERSONA_CREATOR_LABELS.kinds;

const DESIGN_BLURB: Record<PersonaDesign, string> = {
  pixel: "A dithered sprite, dressed head to toe.",
  bitmap: "The original dot-matrix bot.",
  morph: "A living mass of dark, glossy goo that never holds its shape.",
  paper: "Hand-cut layers, pinned arms, stop-motion moves.",
  line: "Ink that draws itself, hatching and one spot colour.",
};

const ASSET_COUNT = PERSONA_PART_KEYS.reduce((n, k) => n + PERSONA_PARTS[k].length, 0);
const WALL_SIZE = 40;

/** A seeded generator (mulberry32): the same wall for the same seed. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wall(seed: number): PersonaLook[] {
  const rng = seeded(seed);
  return Array.from({ length: WALL_SIZE }, (_, i) => {
    const design = PERSONA_DESIGNS[i % PERSONA_DESIGNS.length] ?? "pixel";
    return randomPersonaLook(rng, { design }, PERSONA_SUPPORT[design]);
  });
}

function snippet(look: PersonaLook, mood: PersonaMood): string {
  const { bitmap: _bitmap, ...plain } = look;
  const fields = Object.entries(plain)
    .map(([key, value]) => `  ${key}: "${value}",`)
    .join("\n");
  return `import { Persona, type PersonaLook } from "@/components/persona/persona";

const look: PersonaLook = {
${fields}
};

<Persona look={look} mood="${mood}" size={160} label="My agent" />

// In the agent editor, the draft carries it: { ...draft, persona: look }`;
}

function SectionTitle({ title, lead, children }: { title: string; lead: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight type-display">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{lead}</p>
      </div>
      {children}
    </div>
  );
}

export function PersonasPage() {
  const [params] = useSearchParams();
  const start = PERSONA_PRESETS[0]?.look ?? DEFAULT_PERSONA_LOOK;
  const [look, setLook] = useState<PersonaLook>(() => readPersonaLook(Object.fromEntries(params), start));
  const [mood, setMood] = useState<PersonaMood>(() => {
    const m = params.get("mood");
    return (PERSONA_MOODS as readonly string[]).includes(m ?? "") ? (m as PersonaMood) : "idle";
  });
  const [seed, setSeed] = useState(7);
  const crowd = useMemo(() => wall(seed), [seed]);
  const studio = useRef<HTMLElement>(null);
  const load = (next: PersonaLook) => {
    setLook(next);
    studio.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return (
    <Page>
      <PageHeader
        title="Personas"
        lead={
          <>
            Give an agent a character. {PERSONA_DESIGNS.length} art directions, each drawn its own way — not a filter
            over one drawing — × {PERSONA_KINDS.length} kinds, dressed from a kit of {ASSET_COUNT} assets across{" "}
            {PERSONA_PART_KEYS.length} parts, playing the {PERSONA_MOODS.length} moods an agent goes through. The look
            is plain JSON: the agent editor stores it and every avatar follows.
          </>
        }
      />

      <Panel ref={studio} className="scroll-mt-16">
        <PersonaCreator
          value={look}
          onValueChange={setLook}
          defaultValue={start}
          mood={mood}
          onMoodChange={setMood}
          className="[--persona-sticky-top:4.5rem]"
        />
      </Panel>

      <Panel>
        <SectionTitle
          title="The wall"
          lead="Forty characters rolled from the kit, eight per design. Pick one to load it into the studio."
        >
          <Button variant="outline" size="sm" onClick={() => setSeed((s) => s + 1)}>
            <Dices />
            Roll again
          </Button>
        </SectionTitle>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2">
          {crowd.map((member, i) => (
            <button
              key={i}
              type="button"
              aria-label={`${DESIGN_NAME[member.design]} ${KIND_NAME[member.kind]}`}
              title={`${DESIGN_NAME[member.design]} · ${KIND_NAME[member.kind]}`}
              onClick={() => load(member)}
              className="group/cell relative grid aspect-square cursor-pointer place-items-center rounded-(--card-radius) border border-line-subtle bg-surface-sunken transition-colors hover:border-line-strong"
            >
              <Persona look={member} size={120} seed={i} frozen className="!size-[82%]" />
              <span className="absolute inset-x-0 bottom-1 text-center font-mono text-[0.625rem] text-muted-foreground opacity-0 transition-opacity group-hover/cell:opacity-100">
                {DESIGN_NAME[member.design]}
              </span>
            </button>
          ))}
        </div>
      </Panel>

      <Panel>
        <SectionTitle
          title="Every design, every kind"
          lead="Same wardrobe, colours and mood; pick any cell to make it yours."
        >
          <Badge variant="soft" size="md">
            {DESIGN_NAME[look.design]} · {KIND_NAME[look.kind]} · {mood}
          </Badge>
        </SectionTitle>
        <div className="overflow-x-auto">
          <div className="grid min-w-[44rem] grid-cols-[9rem_repeat(5,minmax(0,1fr))] gap-1.5">
            <span />
            {PERSONA_KINDS.map((k) => (
              <span key={k} className="pb-1 text-center font-mono text-xs text-muted-foreground">
                {KIND_NAME[k]}
              </span>
            ))}
            {PERSONA_DESIGNS.map((d, row) => (
              <div key={d} className="contents">
                <div className="flex flex-col justify-center gap-1 pe-2">
                  <span className="text-sm font-medium">{DESIGN_NAME[d]}</span>
                  <span className="text-xs leading-snug text-muted-foreground">{DESIGN_BLURB[d]}</span>
                </div>
                {PERSONA_KINDS.map((k, col) => {
                  const on = look.design === d && look.kind === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={on}
                      aria-label={`${DESIGN_NAME[d]} ${KIND_NAME[k]}`}
                      onClick={() => setLook({ ...look, design: d, kind: k })}
                      className={cn(
                        "grid aspect-square cursor-pointer place-items-center rounded-(--card-radius) border border-line-subtle bg-surface-sunken transition-colors hover:border-line-strong",
                        on && "border-primary bg-[color-mix(in_oklab,var(--primary)_8%,var(--card))]",
                      )}
                    >
                      <Persona
                        look={{ ...look, design: d, kind: k }}
                        mood={mood}
                        size={150}
                        seed={row * 5 + col}
                        className="!size-[88%]"
                      />
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </Panel>

      <Panel>
        <h2 className="mb-1 text-xl font-semibold tracking-tight type-display">Use it</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          <code className="font-mono text-xs">pnpm dlx shadcn@latest add @bibz/persona @bibz/persona-creator</code>
        </p>
        <CodeBlock code={snippet(look, mood)} file="persona.tsx" />
      </Panel>
    </Page>
  );
}
