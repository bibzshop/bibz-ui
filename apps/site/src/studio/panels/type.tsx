/** Faces picked as a pair, then the icons that go with them. */
import { Label } from "@/registry/base/ui/label";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/registry/base/ui/native-select";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Switch } from "@/registry/base/ui/switch";
import {
  FONT_GENRES,
  type FontChoice,
  type FontId,
  type FontRole,
  fontFamily,
  fontsFor,
} from "@/registry/core/lib/fonts";
import { Check, type IconSet, type IconStroke } from "@/registry/core/lib/icons";
import { DEFAULT_THEME, type Theme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { loadFont } from "../../fonts";
import { IconSetHint } from "../../icon-set-hint";
import { fontName } from "../describe";
import { PAIRINGS } from "../pairings";
import { useStudioContext } from "../state";
import { Fold, Folds, Section } from "../ui";

const FACES: readonly { role: FontRole; name: string }[] = [
  { role: "display", name: "Titles" },
  { role: "body", name: "Text" },
  { role: "code", name: "Code" },
];

const SETS: readonly { value: IconSet; label: string }[] = [
  { value: "lucide", label: "Lucide" },
  { value: "tabler", label: "Tabler" },
  { value: "phosphor", label: "Phosphor" },
  { value: "hugeicons", label: "Huge" },
  { value: "remix", label: "Remix" },
];

function PairRow({
  display,
  body,
  label,
  selected,
  onSelect,
}: {
  display: FontChoice;
  body: FontChoice;
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      ref={(el) => {
        if (el) for (const face of [display, body]) if (face !== "style") void loadFont(face as FontId);
      }}
      className={cn(
        "flex w-full items-center gap-3 border-b border-line px-1 py-2.5 text-left outline-none transition-colors duration-fast last:border-b-0 hover:bg-accent/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
      )}
    >
      <span
        aria-hidden
        className="w-14 shrink-0 text-[28px] leading-none"
        style={{ fontFamily: fontFamily(display) ?? "var(--type-display)" }}
      >
        Aa
      </span>
      <span className="min-w-0 flex-1">
        <span
          className="block truncate text-[15px] leading-tight font-semibold"
          style={{ fontFamily: fontFamily(display) ?? "var(--type-display)" }}
        >
          {display === "style" ? label : fontName(display)}
        </span>
        <span
          className="block truncate text-xs text-muted-foreground"
          style={{ fontFamily: fontFamily(body) ?? "var(--type-body)" }}
        >
          {body === "style" ? "The faces the style was drawn with" : `with ${fontName(body)}`}
        </span>
      </span>
      <Check className={cn("size-4 shrink-0 text-primary", !selected && "invisible")} />
    </button>
  );
}

export function TypePanel() {
  const { theme, edit } = useStudioContext();
  const { display, body, code } = theme.fonts;
  const own = display === "style" && body === "style";
  const pair = PAIRINGS.find((p) => p.display === display && p.body === body);
  const setIcons = (patch: Partial<Theme["icons"]>) => edit((t) => ({ ...t, icons: { ...t.icons, ...patch } }));
  return (
    <>
      <Section title="Pairing">
        <div className="-mt-1">
          <PairRow
            display="style"
            body="style"
            label="Style's own"
            selected={own}
            onSelect={() => edit((t) => ({ ...t, fonts: { ...DEFAULT_THEME.fonts } }))}
          />
          {!own && !pair && <PairRow display={display} body={body} label="Yours" selected onSelect={() => undefined} />}
          {PAIRINGS.map((p) => (
            <PairRow
              key={p.id}
              display={p.display}
              body={p.body}
              label={p.id}
              selected={pair === p}
              onSelect={() => edit((t) => ({ ...t, fonts: { display: p.display, body: p.body, code: p.code } }))}
            />
          ))}
        </div>
      </Section>

      <Section title="Icons" action={<IconSetHint />}>
        <SegmentedControl<IconSet>
          label="Icon set"
          stretch
          size="sm"
          value={theme.icons.set}
          onValueChange={(set) => setIcons({ set })}
          options={SETS}
        />
        <SegmentedControl<IconStroke>
          label="Icon weight"
          stretch
          size="sm"
          value={theme.icons.stroke}
          onValueChange={(stroke) => setIcons({ stroke })}
          options={[
            { value: "light", label: "Light" },
            { value: "regular", label: "Regular" },
            { value: "bold", label: "Bold" },
          ]}
        />
        {theme.icons.set === "phosphor" && (
          <Label className="leading-normal font-normal flex h-8 items-center justify-between text-[13px]">
            Two tones
            <Switch checked={theme.icons.duotone} onCheckedChange={(duotone) => setIcons({ duotone })} />
          </Label>
        )}
      </Section>

      <Folds>
        <Fold title="Each face" summary={[display, body, code].some((f) => f !== "style") ? undefined : "style's own"}>
          {FACES.map(({ role, name }) => (
            <Label
              key={role}
              className="leading-normal font-normal grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-3 text-[13px]"
            >
              {name}
              <NativeSelect
                size="sm"
                className="w-full"
                value={theme.fonts[role]}
                onChange={(e) => {
                  const face = e.target.value as FontChoice;
                  edit((t) => ({ ...t, fonts: { ...t.fonts, [role]: face } }));
                }}
              >
                <NativeSelectOption value="style">Style's own</NativeSelectOption>
                {FONT_GENRES.map((genre) => {
                  const fonts = fontsFor(role).filter((f) => f.genre === genre.id);
                  return fonts.length ? (
                    <NativeSelectOptGroup key={genre.id} label={genre.name}>
                      {fonts.map((f) => (
                        <NativeSelectOption key={f.id} value={f.id}>
                          {f.name}
                        </NativeSelectOption>
                      ))}
                    </NativeSelectOptGroup>
                  ) : null;
                })}
              </NativeSelect>
            </Label>
          ))}
        </Fold>
      </Folds>
    </>
  );
}
