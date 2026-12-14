/**
 * Engine layers of the Theme Studio: material, animation, atmosphere, tweaks
 * and the Theme JSON editor. Every control writes one field of the `Theme`.
 */
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { NativeSelect, NativeSelectOption } from "@/registry/base/ui/native-select";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Slider } from "@/registry/base/ui/slider";
import { Textarea } from "@/registry/base/ui/textarea";
import {
  ANIMATIONS,
  BACKDROPS,
  type BackdropId,
  MATERIALS,
  materialDef,
  REVEALS,
  SHADER_LAYERS,
  SHADERS,
  SHADOW_KINDS,
  type ShaderId,
  type ShaderLayer,
  type ShadowKind,
  type TweakColors,
} from "@/registry/core/lib/engine";
import { Check, ChevronDown, ChevronRight, RotateCcw, X } from "@/registry/core/lib/icons";
import { parseTheme, type Theme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { GroupBlock, type WorkbenchControlProps } from "./workbench-controls";

function Field({ label, value, children }: { label: string; value?: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-foreground">{label}</span>
        {value !== undefined && <span className="font-mono text-muted-foreground tabular-nums">{value}</span>}
      </div>
      {children}
    </div>
  );
}

function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly { readonly id: string; readonly name: string }[];
  onChange: (id: string) => void;
}) {
  return (
    <Field label={label}>
      <NativeSelect
        size="sm"
        aria-label={label}
        className="w-full"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) => (
          <NativeSelectOption key={o.id} value={o.id}>
            {o.name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
}

function Pick({
  id,
  name,
  description,
  selected,
  onSelect,
}: {
  id: string;
  name: string;
  description: string;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(id)}
      className={cn(
        "flex items-start gap-2 rounded-(--card-radius) border border-line bg-card px-2.5 py-2 text-left transition-[border-color,background-color] duration-fast hover:border-line-strong hover:bg-accent/40 focus-visible:outline-2 focus-visible:outline-ring",
        selected && "border-primary bg-selected/60 ring-1 ring-primary/40",
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-medium text-foreground">{name}</span>
        <span className="block text-[11px] leading-snug text-muted-foreground">{description}</span>
      </span>
      {selected && <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />}
    </button>
  );
}

export function MaterialSection({ theme, onChange }: WorkbenchControlProps) {
  const { id, params, reveal } = theme.material;
  const def = materialDef(id === "auto" ? "solid" : id);
  const setMaterial = (patch: Partial<Theme["material"]>) =>
    onChange((t) => ({ ...t, material: { ...t.material, ...patch } }));
  const setParam = (key: string, value: number | string) => setMaterial({ params: { ...params, [key]: value } });

  return (
    <GroupBlock title="Material" hint="What surfaces are made of, and how overlays appear.">
      <Choice
        label="Material"
        value={id}
        onChange={(next) => setMaterial({ id: next as Theme["material"]["id"], params: {} })}
        options={[{ id: "auto", name: "Style" }, ...MATERIALS]}
      />
      <p className="text-[11px] leading-snug text-muted-foreground">
        {id === "auto" ? "The style as designed." : def.description}
      </p>
      {def.params.map((p) =>
        "options" in p ? (
          <Field key={p.key} label={p.name}>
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
          <Field key={p.key} label={p.name} value={Number(params[p.key] ?? p.default)}>
            <Slider
              aria-label={p.name}
              value={[Number(params[p.key] ?? p.default)]}
              min={p.min}
              max={p.max}
              step={p.step}
              onValueChange={([v]) => v !== undefined && setParam(p.key, v)}
            />
          </Field>
        ),
      )}
      <Choice
        label="Reveal"
        value={reveal}
        onChange={(next) => setMaterial({ reveal: next as Theme["material"]["reveal"] })}
        options={[{ id: "auto", name: "Auto (the material's own)" }, ...REVEALS]}
      />
    </GroupBlock>
  );
}

export function AnimationSection({ theme, onChange, onReplay }: WorkbenchControlProps & { onReplay: () => void }) {
  const current = typeof theme.animation === "string" ? theme.animation : "custom";
  const pick = (id: string) => onChange((t) => ({ ...t, animation: id as Theme["animation"] }));
  return (
    <GroupBlock
      title="Animation"
      hint="How things move."
      action={
        <Button type="button" variant="outline" size="xs" onClick={onReplay}>
          <RotateCcw className="size-3" /> Replay
        </Button>
      }
    >
      <div className="grid gap-1.5">
        <Pick
          id="auto"
          name="Style"
          description="The style's own motion."
          selected={current === "auto"}
          onSelect={pick}
        />
        {ANIMATIONS.map((a) => (
          <Pick
            key={a.id}
            id={a.id}
            name={a.name}
            description={a.description}
            selected={current === a.id}
            onSelect={pick}
          />
        ))}
      </div>
    </GroupBlock>
  );
}

export function AtmosphereSection({ theme, onChange }: WorkbenchControlProps) {
  const { backdrop, shaders, layer } = theme.atmosphere;
  const set = (patch: Partial<Theme["atmosphere"]>) =>
    onChange((t) => ({ ...t, atmosphere: { ...t.atmosphere, ...patch } }));
  const setShader = (id: ShaderId, amount: number) => {
    const { [id]: _drop, ...rest } = shaders;
    set({ shaders: amount > 0 ? { ...rest, [id]: amount } : rest });
  };
  return (
    <GroupBlock title="Atmosphere" hint="Backdrop and shaders, 0 is off.">
      <Choice
        label="Backdrop"
        value={backdrop}
        onChange={(v) => set({ backdrop: v as BackdropId })}
        options={BACKDROPS}
      />
      {SHADERS.map((s) => (
        <Field key={s.id} label={s.name} value={(shaders[s.id] ?? 0).toFixed(2)}>
          <Slider
            aria-label={s.name}
            value={[shaders[s.id] ?? 0]}
            min={0}
            max={1}
            step={0.05}
            onValueChange={([v]) => v !== undefined && setShader(s.id, v)}
          />
        </Field>
      ))}
      <Choice
        label="Shader layer"
        value={layer}
        onChange={(v) => set({ layer: v as ShaderLayer })}
        options={SHADER_LAYERS}
      />
    </GroupBlock>
  );
}

const TWEAK_COLORS = [
  ["page", "Page"],
  ["surface", "Surface"],
  ["text", "Text"],
  ["accent", "Accent"],
] as const satisfies readonly (readonly [keyof TweakColors, string])[];

export function TweaksSection({ theme, onChange }: WorkbenchControlProps) {
  const { radius, shadow = "style", colors = {} } = theme.tweaks;
  const set = (patch: Partial<Theme["tweaks"]>) => onChange((t) => ({ ...t, tweaks: { ...t.tweaks, ...patch } }));
  const setColor = (key: keyof TweakColors, value: string | undefined) => {
    const { [key]: _drop, ...rest } = colors;
    set({ colors: value ? { ...rest, [key]: value } : rest });
  };
  return (
    <GroupBlock title="Tweaks" hint="Radius, shadow and colours over the style.">
      <Field
        label="Radius"
        value={
          <span className="inline-flex items-center gap-1.5">
            {radius === undefined ? "Style" : `${radius}px`}
            <button
              type="button"
              disabled={radius === undefined}
              onClick={() => set({ radius: undefined })}
              className="text-primary disabled:opacity-40"
            >
              Style
            </button>
          </span>
        }
      >
        <Slider
          aria-label="Radius"
          value={[radius ?? 12]}
          min={0}
          max={40}
          step={1}
          onValueChange={([v]) => v !== undefined && set({ radius: v })}
        />
      </Field>
      <Choice label="Shadow" value={shadow} onChange={(v) => set({ shadow: v as ShadowKind })} options={SHADOW_KINDS} />
      <div className="grid grid-cols-2 gap-2">
        {TWEAK_COLORS.map(([key, label]) => {
          const value = colors[key];
          return (
            <div
              key={key}
              className="flex items-center gap-2 rounded-(--field-radius) border border-line bg-card px-2 py-1.5"
            >
              <input
                type="color"
                aria-label={`${label} colour`}
                value={value ?? "#808080"}
                onChange={(e) => setColor(key, e.target.value)}
                className={cn(
                  "size-6 shrink-0 cursor-pointer rounded-xs border border-line bg-transparent p-0",
                  !value && "opacity-40",
                )}
              />
              <span className="min-w-0 flex-1 text-xs">
                <span className="block font-medium text-foreground">{label}</span>
                <span className="block truncate font-mono text-[10px] text-muted-foreground">{value ?? "Style"}</span>
              </span>
              {value && (
                <button
                  type="button"
                  aria-label={`Clear ${label}`}
                  onClick={() => setColor(key, undefined)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </GroupBlock>
  );
}

function ThemeJsonSection({ theme, onChange }: WorkbenchControlProps) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(() => JSON.stringify(theme, null, 2));
  const [error, setError] = useState<string | null>(null);
  const editing = useRef(false);

  useEffect(() => {
    if (!editing.current) {
      setText(JSON.stringify(theme, null, 2));
      setError(null);
    }
  }, [theme]);

  const edit = (value: string) => {
    setText(value);
    try {
      const parsed: unknown = JSON.parse(value);
      setError(null);
      onChange(parseTheme(parsed));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invalid JSON");
    }
  };

  return (
    <section className="space-y-2 py-4 first:pt-1 last:pb-1">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 text-left"
      >
        <span>
          <span className="block text-xs font-semibold tracking-wider text-muted-foreground uppercase">Theme JSON</span>
          <span className="block text-xs text-muted-foreground/85">Edit by hand: it applies live.</span>
        </span>
        {open ? (
          <ChevronDown className="size-4 text-muted-foreground" />
        ) : (
          <ChevronRight className="size-4 text-muted-foreground" />
        )}
      </button>
      {open && (
        <>
          <Textarea
            aria-label="Theme JSON"
            spellCheck={false}
            rows={14}
            value={text}
            onFocus={() => {
              editing.current = true;
            }}
            onBlur={() => {
              editing.current = false;
              setText(JSON.stringify(theme, null, 2));
              setError(null);
            }}
            onChange={(e) => edit(e.target.value)}
            className="font-mono text-[11px] leading-snug"
          />
          {error && <p className="font-mono text-[11px] text-destructive">{error}</p>}
        </>
      )}
    </section>
  );
}

export function EngineControls({ onReplay, ...props }: WorkbenchControlProps & { onReplay: () => void }) {
  return (
    <>
      <MaterialSection {...props} />
      <AnimationSection {...props} onReplay={onReplay} />
      <AtmosphereSection {...props} />
      <TweaksSection {...props} />
      <ThemeJsonSection {...props} />
    </>
  );
}
