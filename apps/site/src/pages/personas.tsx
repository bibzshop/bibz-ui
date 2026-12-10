/**
 * Persona studio: build an agent's character with the library's PersonaCreator (design, kind,
 * traits, colour, a live stage for every mood), see the same persona in every design and kind at
 * once, and copy the code of the current look.
 */
import { useState } from "react";
import { useSearchParams } from "react-router";
import {
  DEFAULT_PERSONA_LOOK,
  PERSONA_DESIGNS,
  PERSONA_KINDS,
  PERSONA_MOODS,
  PERSONA_PRESETS,
  Persona,
  type PersonaDesign,
  type PersonaLook,
  type PersonaMood,
  readPersonaLook,
} from "@/registry/agents/ui/persona/persona";
import { PersonaCreator } from "@/registry/agents/ui/persona-creator";
import { Badge } from "@/registry/base/ui/badge";
import { cn } from "@/registry/core/lib/utils";
import { CodeBlock } from "../code-block";
import { Page, PageHeader, Panel } from "../page";

const DESIGN: Record<PersonaDesign, { name: string; blurb: string }> = {
  pixel: { name: "Pixel", blurb: "Myne's dithered critter, dressed head to toe." },
  lowpoly: { name: "Low poly", blurb: "A faceted mesh, turned in the light, spinning when it celebrates." },
  morph: { name: "Morph", blurb: "A living drop of liquid that never holds the same shape." },
  clay: { name: "Clay", blurb: "Inflated, soft, glossy: a toy you could squeeze." },
  paper: { name: "Paper", blurb: "Hand-cut layers, pinned arms, stop-motion moves." },
  line: { name: "Line", blurb: "Ink that draws itself, hatching and one spot colour." },
  bitmap: { name: "Bitmap", blurb: "The original dot-matrix bot." },
};

const KIND_NAME = { robot: "Robot", creature: "Creature", spirit: "Spirit", orb: "Orb", humanoid: "Humanoid" };

function snippet(look: PersonaLook, mood: PersonaMood): string {
  const fields = `design: "${look.design}", kind: "${look.kind}", eyes: "${look.eyes}", hat: "${look.hat}", color: "${look.color}"`;
  return `import { Persona, type PersonaLook } from "@/components/persona/persona";

const look: PersonaLook = { ${fields} };

<Persona look={look} mood="${mood}" size={160} label="My agent" />

// In the agent editor, the draft carries it: { ...draft, persona: look }`;
}

export function PersonasPage() {
  const [params] = useSearchParams();
  const [look, setLook] = useState<PersonaLook>(() =>
    readPersonaLook(Object.fromEntries(params), PERSONA_PRESETS[0]?.look ?? DEFAULT_PERSONA_LOOK),
  );
  const [mood, setMood] = useState<PersonaMood>(() => {
    const m = params.get("mood");
    return (PERSONA_MOODS as readonly string[]).includes(m ?? "") ? (m as PersonaMood) : "idle";
  });
  return (
    <Page>
      <PageHeader
        title="Personas"
        lead={
          <>
            Give an agent a character. {PERSONA_DESIGNS.length} art directions, each drawn its own way — not a filter
            over one drawing — × {PERSONA_KINDS.length} kinds, playing the {PERSONA_MOODS.length} moods an agent goes
            through. The look is plain JSON: the agent editor stores it and every avatar follows.
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Start from:</span>
          {PERSONA_PRESETS.map((p, i) => (
            <button
              key={p.name}
              type="button"
              onClick={() => setLook(p.look)}
              className="flex items-center gap-1.5 rounded-full border border-line bg-card py-0.5 ps-0.5 pe-3 text-sm transition-colors hover:border-line-strong"
            >
              <span className="grid size-7 place-items-center overflow-hidden rounded-full bg-muted">
                <Persona look={p.look} framing="head" size={28} frozen seed={i} />
              </span>
              {p.name}
              <span className="text-xs text-muted-foreground">{DESIGN[p.look.design].name}</span>
            </button>
          ))}
        </div>
      </PageHeader>

      <Panel>
        <PersonaCreator
          value={look}
          onValueChange={setLook}
          mood={mood}
          onMoodChange={setMood}
          className="[--persona-sticky-top:4.5rem]"
        />
      </Panel>

      <Panel>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight type-display">Every design, every kind</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Same eyes, hat, colour and mood; pick any cell to make it yours.
            </p>
          </div>
          <Badge variant="soft" size="md">
            {DESIGN[look.design].name} · {KIND_NAME[look.kind]} · {mood}
          </Badge>
        </div>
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
                  <span className="text-sm font-medium">{DESIGN[d].name}</span>
                  <span className="text-xs leading-snug text-muted-foreground">{DESIGN[d].blurb}</span>
                </div>
                {PERSONA_KINDS.map((k, col) => {
                  const on = look.design === d && look.kind === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={on}
                      aria-label={`${DESIGN[d].name} ${KIND_NAME[k]}`}
                      onClick={() => setLook({ ...look, design: d, kind: k })}
                      className={cn(
                        "grid aspect-square place-items-center rounded-(--card-radius) border border-line-subtle bg-surface-sunken transition-colors hover:border-line-strong",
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
        <CodeBlock code={snippet(look, mood)} file="persona.tsx" dense />
      </Panel>
    </Page>
  );
}
