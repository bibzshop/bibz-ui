/**
 * The start layer: name the theme, start from a ready-made look (each tile is
 * drawn in that whole theme), or draw a coherent theme from any word.
 */
import { useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { resolveMaterial, seedTheme } from "@/registry/core/lib/engine";
import { Dices, RotateCcw, Wand2 } from "@/registry/core/lib/icons";
import { DEFAULT_THEME, parseTheme, slug } from "@/registry/core/lib/theme";
import { PRESETS } from "../presets";
import { animationName, materialName, skinName } from "./describe";
import { Field, LayerIntro, type LayerProps, OptionCard, Section, ThemeTile, TileSample } from "./ui";

const WORDS = ["harbour", "neon", "orchard", "glacier", "ember", "atlas", "velvet", "signal", "dune", "quartz"];

export function StartLayer({ theme, onChange }: LayerProps) {
  const [word, setWord] = useState("");
  const draw = (w: string) => onChange(parseTheme(seedTheme(w)));
  return (
    <div>
      <LayerIntro
        title="Start"
        lead="A theme is a stack of layers, each one plain JSON: style, colour, material, motion, atmosphere, type. Start from a finished look, or draw one from a word, then go through the layers on the left to change any of them. Every change applies to the whole site at once; undo is in the top bar."
      />

      <Section title="Name" hint="Used for the files and the registry item you export.">
        <Field label="Theme name" value={`@bibz/preset-${slug(theme.name)}`}>
          <Input
            aria-label="Theme name"
            value={theme.name}
            onChange={(e) => onChange((t) => ({ ...t, name: e.target.value }))}
            className="h-8 text-sm"
          />
        </Field>
      </Section>

      <Section
        title="Draw from a word"
        hint="Any word gives a whole theme: a material, a style that suits it, a hue, faces, a motion and an atmosphere. The same word always gives the same theme."
      >
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (word.trim()) draw(word);
          }}
        >
          <Input
            aria-label="A word"
            placeholder="harbour, neon, ember…"
            value={word}
            onChange={(e) => setWord(e.target.value)}
            className="h-8 text-sm"
          />
          <Button type="submit" size="sm" disabled={!word.trim()}>
            <Wand2 /> Draw
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-label="Draw from a random word"
            onClick={() => {
              const w = `${WORDS[Math.floor(Math.random() * WORDS.length)]}-${Math.floor(Math.random() * 1000)}`;
              setWord(w);
              draw(w);
            }}
          >
            <Dices />
          </Button>
        </form>
      </Section>

      <Section
        title={`Ready-made looks · ${PRESETS.length}`}
        hint="Each tile is drawn in that look. Picking one replaces every layer."
        action={
          <Button type="button" size="xs" variant="ghost" onClick={() => onChange(DEFAULT_THEME)}>
            <RotateCcw /> Default
          </Button>
        }
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {PRESETS.map(({ id, theme: preset }) => (
            <OptionCard
              key={id}
              selected={theme.name === preset.name}
              onSelect={() => onChange(preset)}
              title={preset.name}
              meta={`${skinName(preset.skin)} · ${materialName(resolveMaterial(preset.material))} · ${animationName(preset.animation)}`}
              preview={
                <ThemeTile theme={preset} className="h-24">
                  <TileSample title={preset.name} />
                </ThemeTile>
              }
            />
          ))}
        </div>
      </Section>
    </div>
  );
}
