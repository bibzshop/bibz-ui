/**
 * The material layer: what surfaces are made of (each tile is a real card in
 * that material, over a backdrop it can refract), its settings with what each
 * one does, and the reveal overlays play when they open, with triggers to try.
 */
import { Button } from "@/registry/base/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/registry/base/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/registry/base/ui/popover";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { MATERIALS, materialDef, REVEALS, resolveMaterial, resolveReveal } from "@/registry/core/lib/engine";
import type { Theme } from "@/registry/core/lib/theme";
import {
  Field,
  LayerIntro,
  type LayerProps,
  Note,
  OptionCard,
  Section,
  SliderField,
  ThemeTile,
  TileSample,
} from "./ui";

const PARAM_WORDS: Record<string, string> = {
  frost: "How much the pane blurs what is behind it.",
  fill: "How opaque the pane is: low lets the backdrop through.",
  variant: "Organic bends softly, crystal has sharp facets, mercury is a dense metal.",
  liquidity: "How strongly the edges bend the light behind them.",
  chroma: "Rainbow split at the edges, like a prism.",
  cell: "The size of one pixel of the surface.",
  dither: "How strong the dither pattern is.",
  iris: "How much the foil shifts colour as you move.",
  hue: "Turns the foil's colours around the wheel.",
  misregister: "How far the two inks are off each other.",
  grain: "The texture of the stock.",
  puff: "How inflated the volumes look.",
};

/** The backdrop a material is shown over: translucent ones need something to show through. */
const tileTheme = (theme: Theme, id: Theme["material"]["id"]): Theme => {
  const def = materialDef(id === "auto" ? "solid" : id);
  return {
    ...theme,
    material: { id, params: theme.material.id === id ? theme.material.params : {}, reveal: "auto" },
    atmosphere: def.backdrop ? { ...theme.atmosphere, backdrop: "orbs" } : theme.atmosphere,
  };
};

export function MaterialLayer({ theme, onChange }: LayerProps) {
  const { id, params, reveal } = theme.material;
  const resolved = resolveMaterial(theme.material);
  const def = materialDef(resolved);
  const activeReveal = resolveReveal(theme.material);
  const setMaterial = (patch: Partial<Theme["material"]>) =>
    onChange((t) => ({ ...t, material: { ...t.material, ...patch } }));
  const setParam = (key: string, value: number | string) => setMaterial({ params: { ...params, [key]: value } });
  const plainBackdrop = ["style", "plain"].includes(theme.atmosphere.backdrop);

  return (
    <div>
      <LayerIntro
        title="Material"
        lead="What every surface is made of: cards, menus, dialogs, side rails. The style decides the colours and lines; the material decides whether a surface is opaque, frosted glass, liquid, pixels, foil, print, paper or clay. It also decides how an overlay appears when it opens (its reveal)."
        affects={["cards", "menus and popovers", "dialogs", "rails", "buttons on press"]}
      />

      <Section title="Pick a material" hint="Each tile is a card made of that material.">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {(["auto", ...MATERIALS.map((m) => m.id)] as Theme["material"]["id"][]).map((mid) => {
            const m = mid === "auto" ? null : materialDef(mid);
            return (
              <OptionCard
                key={mid}
                selected={id === mid}
                onSelect={() => setMaterial({ id: mid, params: {} })}
                title={m?.name ?? "As styled"}
                meta={m ? `reveal: ${REVEALS.find((r) => r.id === m.reveal)?.name ?? m.reveal}` : "the style's own"}
                description={m?.description ?? "Whatever the style is made of (solid for most)."}
                preview={
                  <ThemeTile theme={tileTheme(theme, mid)} className="h-20">
                    <TileSample title={m?.name ?? "Style"} />
                  </ThemeTile>
                }
              />
            );
          })}
        </div>
        {def.backdrop && plainBackdrop && (
          <Note
            action={
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => onChange((t) => ({ ...t, atmosphere: { ...t.atmosphere, backdrop: "orbs" } }))}
              >
                Use Orbs
              </Button>
            }
          >
            {def.name} shows what is behind it, and your page ground is plain. Give it something to refract: the Orbs
            backdrop (Atmosphere layer) is made for it.
          </Note>
        )}
      </Section>

      {def.params.length > 0 && (
        <Section title={`${def.name} settings`} hint="Each setting is a number in the theme's JSON.">
          {def.params.map((p) =>
            "options" in p ? (
              <Field key={p.key} label={p.name} hint={PARAM_WORDS[p.key]}>
                <SegmentedControl<string>
                  label={p.name}
                  stretch
                  size="sm"
                  value={String(params[p.key] ?? p.default)}
                  onValueChange={(v) => setParam(p.key, v)}
                  options={p.options.map((o) => ({ value: o, label: o }))}
                />
              </Field>
            ) : (
              <SliderField
                key={p.key}
                label={p.name}
                hint={PARAM_WORDS[p.key]}
                value={Number(params[p.key] ?? p.default)}
                min={p.min}
                max={p.max}
                step={p.step}
                onChange={(v) => setParam(p.key, v)}
              />
            ),
          )}
          {Object.keys(params).length > 0 && (
            <Button type="button" size="xs" variant="ghost" onClick={() => setMaterial({ params: {} })}>
              Back to the defaults
            </Button>
          )}
        </Section>
      )}

      <Section
        title="Reveal"
        hint="How a menu, popover or dialog appears out of the button that opened it. Each material has its own; any material can take any reveal."
      >
        <div className="grid grid-cols-2 gap-2">
          <OptionCard
            selected={reveal === "auto"}
            onSelect={() => setMaterial({ reveal: "auto" })}
            title="Material's own"
            meta={REVEALS.find((r) => r.id === def.reveal)?.name}
            description={`${def.name} uses ${REVEALS.find((r) => r.id === def.reveal)?.name.toLowerCase() ?? def.reveal}.`}
          />
          {REVEALS.map((r) => (
            <OptionCard
              key={r.id}
              selected={reveal === r.id}
              onSelect={() => setMaterial({ reveal: r.id })}
              title={r.name}
              description={r.description}
            />
          ))}
        </div>
        <div className="space-y-2 rounded-(--card-radius) border border-line bg-surface-sunken p-3">
          <div className="text-xs font-medium">
            Try it: overlays open with{" "}
            <span className="text-primary">{REVEALS.find((r) => r.id === activeReveal)?.name}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button size="sm" variant="outline">
                  Popover
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-60">
                <PopoverTitle>{def.name}</PopoverTitle>
                <PopoverDescription>{def.description}</PopoverDescription>
              </PopoverContent>
            </Popover>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="outline">
                  Menu
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem>Rename</DropdownMenuItem>
                <DropdownMenuItem>Duplicate</DropdownMenuItem>
                <DropdownMenuItem>Archive</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Dialog>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                  Dialog
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{def.name} dialog</DialogTitle>
                  <DialogDescription>It appeared with the {activeReveal} reveal.</DialogDescription>
                </DialogHeader>
              </DialogContent>
            </Dialog>
          </div>
          {activeReveal === "none" && (
            <p className="text-[11px] text-muted-foreground">
              No reveal: overlays follow the motion preset (Motion layer).
            </p>
          )}
        </div>
      </Section>
    </div>
  );
}
