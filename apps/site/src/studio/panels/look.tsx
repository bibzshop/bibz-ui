/** Where a theme starts: type a word, or pick a look. Yours come first. */
import { memo, useState } from "react";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/registry/base/ui/input-group";
import { ArrowRight, Trash2, Wand2 } from "@/registry/core/lib/icons";
import type { Theme } from "@/registry/core/lib/theme";
import { PRESETS } from "../../presets";
import { saved, useStudioContext } from "../state";
import { same, themeFromWord } from "../theme-ops";
import { Mini, Pick, Section } from "../ui";

const LookTile = memo(function LookTile({
  theme,
  selected,
  wear,
}: {
  theme: Theme;
  selected: boolean;
  wear: (theme: Theme) => void;
}) {
  return (
    <Pick label={theme.name} selected={selected} onSelect={() => wear(theme)} caption={false}>
      <Mini theme={theme} name={theme.name} />
    </Pick>
  );
});

/** The mode is the viewer's: it does not make another look of it. */
const isWorn = (theme: Theme, look: Theme) =>
  theme.name === look.name && same({ ...theme, mode: "light" }, { ...look, mode: "light" });

export function LookPanel() {
  const { theme, wear, forget } = useStudioContext();
  const [word, setWord] = useState("");
  const mine = saved.use();
  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (word.trim()) wear(themeFromWord(word));
        }}
      >
        <InputGroup>
          <InputGroupAddon>
            <Wand2 />
          </InputGroupAddon>
          <InputGroupInput
            aria-label="A theme from a word"
            placeholder="A word: ember, glacier, your name…"
            autoComplete="off"
            maxLength={24}
            value={word}
            onChange={(e) => setWord(e.target.value)}
          />
          {word.trim() && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton type="submit" size="icon-xs" aria-label="Draw this theme">
                <ArrowRight />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
      </form>

      {mine.length > 0 && (
        <Section title="Yours">
          <div data-studio-tiles className="grid grid-cols-2">
            {mine.map((s) => (
              <div key={s.id} className="group/mine relative">
                <LookTile theme={s.theme} selected={isWorn(theme, s.theme)} wear={wear} />
                <button
                  type="button"
                  aria-label={`Delete ${s.theme.name}`}
                  onClick={() => forget(s.id)}
                  className="absolute top-2.5 right-2.5 z-20 grid size-7 place-items-center rounded-full border border-line bg-popover text-muted-foreground opacity-0 transition-opacity duration-fast group-focus-within/mine:opacity-100 group-hover/mine:opacity-100 hover:text-destructive focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:opacity-100"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        </Section>
      )}

      <Section title="Ready made">
        <div data-studio-tiles className="grid grid-cols-2">
          {PRESETS.map(({ id, theme: preset }) => (
            <LookTile key={id} theme={preset} selected={isWorn(theme, preset)} wear={wear} />
          ))}
        </div>
      </Section>
    </>
  );
}
