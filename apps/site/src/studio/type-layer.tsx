/**
 * The type and icons layer: the three faces (display, body, code) with a
 * specimen of each, and the icon set with its stroke.
 */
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
import {
  Bell,
  Check,
  Flame,
  Heart,
  type IconStroke,
  Layers,
  Search,
  Settings,
  Shield,
  Sparkles,
  Terminal,
  User,
  Zap,
} from "@/registry/core/lib/icons";
import { DEFAULT_THEME, type Theme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { loadFont } from "../fonts";
import { IconSetHint } from "../icon-set-hint";
import { ICON_SET_LABELS, ICON_SETS } from "../theme-builder/theme-utils";
import { fontName } from "./describe";
import { LayerIntro, type LayerProps, OptionCard, Section } from "./ui";

const ICONS = [Search, Bell, Heart, Settings, User, Sparkles, Layers, Zap, Shield, Terminal, Flame, Check];

const ROLES: readonly { role: FontRole; label: string; hint: string; sample: string; className: string }[] = [
  {
    role: "display",
    label: "Display",
    hint: "Headings, titles, big numbers.",
    sample: "Design languages, composed.",
    className: "text-xl leading-tight font-semibold",
  },
  {
    role: "body",
    label: "Body",
    hint: "Text, labels, buttons: most of the interface.",
    sample: "Sphinx of black quartz, judge my vow. 0123456789",
    className: "text-sm leading-relaxed",
  },
  {
    role: "code",
    label: "Code",
    hint: "Code blocks, keys, numbers in tables.",
    sample: "const theme = parseTheme(json);",
    className: "text-xs",
  },
];

function FacePicker({ role, label, hint, sample, className, theme, onChange }: (typeof ROLES)[number] & LayerProps) {
  const value = theme.fonts[role];
  const family = value === "style" ? undefined : fontFamily(value);
  const fallback =
    role === "display" ? "var(--type-display)" : role === "code" ? "var(--type-code)" : "var(--type-body)";
  return (
    <div className="space-y-2 rounded-(--card-radius) border border-line bg-card p-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold">{label}</span>
        <span className="text-[11px] text-muted-foreground">{hint}</span>
      </div>
      <div className={cn("truncate", className)} style={{ fontFamily: family ?? fallback }}>
        {sample}
      </div>
      <NativeSelect
        size="sm"
        aria-label={`${label} face`}
        className="w-full"
        value={value}
        onChange={(e) => {
          const next = e.target.value as FontChoice;
          if (next !== "style") void loadFont(next as FontId);
          onChange((t) => ({ ...t, fonts: { ...t.fonts, [role]: next } }));
        }}
      >
        <NativeSelectOption value="style">The style's face</NativeSelectOption>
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
      <div className="font-mono text-[10px] text-muted-foreground">{fontName(value)}</div>
    </div>
  );
}

export function TypeLayer({ theme, onChange }: LayerProps) {
  const custom = (Object.keys(theme.fonts) as FontRole[]).some((r) => theme.fonts[r] !== "style");
  return (
    <div>
      <LayerIntro
        title="Type & icons"
        lead="Three faces (display, body, code), all self-hosted and loaded only when used, and one icon set behind the library's single icon import: switching the set redraws every icon."
        affects={["headings", "text", "code", "every icon"]}
      />

      <Section
        title="Faces"
        hint="The style's face is what the style was designed with."
        action={
          custom && (
            <button
              type="button"
              className="text-xs text-primary hover:underline"
              onClick={() => onChange((t: Theme) => ({ ...t, fonts: { ...DEFAULT_THEME.fonts } }))}
            >
              Back to the style's
            </button>
          )
        }
      >
        <div className="space-y-2">
          {ROLES.map((r) => (
            <FacePicker key={r.role} {...r} theme={theme} onChange={onChange} />
          ))}
        </div>
      </Section>

      <Section title="Icons" hint="Five libraries, the same names everywhere." action={<IconSetHint />}>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {ICON_SETS.map((set) => (
            <OptionCard
              key={set}
              selected={theme.icons.set === set}
              onSelect={() => onChange((t) => ({ ...t, icons: { ...t.icons, set } }))}
              title={ICON_SET_LABELS[set]}
            />
          ))}
        </div>
        <div className="grid grid-cols-6 gap-1.5 rounded-(--card-radius) border border-line bg-surface-sunken p-2.5">
          {ICONS.map((Icon, i) => (
            <span key={i} className="grid h-9 place-items-center rounded-sm bg-card/70">
              <Icon className="size-4.5" />
            </span>
          ))}
        </div>
        <SegmentedControl<IconStroke>
          label="Stroke"
          stretch
          size="sm"
          value={theme.icons.stroke}
          onValueChange={(stroke) => onChange((t) => ({ ...t, icons: { ...t.icons, stroke } }))}
          options={[
            { value: "light", label: "Light" },
            { value: "regular", label: "Regular" },
            { value: "bold", label: "Bold" },
          ]}
        />
        <div className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface-sunken px-3 py-2">
          <span className="min-w-0">
            <label htmlFor="studio-duotone" className="block text-xs font-medium">
              Duotone
            </label>
            <span className="block text-[11px] text-muted-foreground">
              {theme.icons.set === "phosphor" ? "A second, lighter tone inside each icon." : "Phosphor only."}
            </span>
          </span>
          <Switch
            id="studio-duotone"
            checked={theme.icons.duotone}
            disabled={theme.icons.set !== "phosphor"}
            onCheckedChange={(duotone) => onChange((t) => ({ ...t, icons: { ...t.icons, duotone } }))}
          />
        </div>
      </Section>
    </div>
  );
}
