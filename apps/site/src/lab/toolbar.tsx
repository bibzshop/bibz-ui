/** The lab's one toolbar. What does not fit the width moves into "More". */
import { type ReactNode, type RefObject, useId } from "react";
import { useCopy } from "@/registry/base/ui/copy-button";
import { IconButton } from "@/registry/base/ui/icon-button";
import { Input } from "@/registry/base/ui/input";
import { Kbd } from "@/registry/base/ui/kbd";
import { Label } from "@/registry/base/ui/label";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/registry/base/ui/native-select";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/registry/base/ui/popover";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Switch } from "@/registry/base/ui/switch";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Laptop,
  Link2,
  Maximize,
  Minimize,
  Moon,
  MoveHorizontal,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Tablet,
  Terminal,
} from "@/registry/core/lib/icons";
import { EFFECT_STYLES, resolveThemeRender, type Theme, type ThemeEffect } from "@/registry/core/lib/theme";
import { PALETTES, type PaletteId, type SkinId } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import type { EffectSurfaceKind } from "@/registry/fx/ui/effect-surface";
import { installManyCommand, PACKAGE_MANAGERS, type PackageManager, PRIMITIVES, type PrimitivesId } from "../catalog";
import { STYLE_GROUPS } from "../signal/style-switch";
import { packageManager } from "../stores";
import { NervesPick, RenderPick, RenderSwatch } from "../studio/axes";
import { isRenderEffect, pickStyle, withEffect, withNerves, withRender } from "../studio/axis-ops";
import { AUDIT_SHELVES } from "./audit";
import { Picker } from "./picker";
import { BACKDROPS, type LabView, nameOf, type Scene, WIDTH, ZOOMS } from "./scene";

const VIEWS = [
  { value: "bench", label: "Live" },
  { value: "states", label: "States" },
  { value: "audit", label: "Audit" },
] as const;
const PRESET_WIDTHS = [
  { value: "0", label: "Fill the canvas", icon: <MoveHorizontal /> },
  { value: "1280", label: "Laptop, 1280 px", icon: <Laptop /> },
  { value: "768", label: "Tablet, 768 px", icon: <Tablet /> },
  { value: "390", label: "Phone, 390 px", icon: <Smartphone /> },
] as const;

export const SHORTCUTS = [
  ["P", "Pick a component"],
  ["[  ]", "Previous, next"],
  ["S", "Live or states"],
  ["D", "Light or dark"],
  ["C", "Compare light and dark"],
  ["1 – 4", "Width"],
  ["F", "Full screen"],
  ["L", "Copy the link"],
] as const;

export interface ToolbarProps {
  scene: Scene;
  onScene: (patch: Partial<Scene>) => void;
  theme: Theme;
  onTheme: (update: (t: Theme) => Theme) => void;
  dark: boolean;
  lib: PrimitivesId;
  onLib: (lib: PrimitivesId) => void;
  onStep: (by: 1 | -1) => void;
  picking: boolean;
  onPicking: (open: boolean) => void;
  full: boolean;
  onFull: () => void;
  link: () => string;
  /** Written by the bench while the width moves. */
  widthInput: RefObject<HTMLInputElement | null>;
  zoomLabel: RefObject<HTMLOptionElement | null>;
}

function StyleOptions() {
  return STYLE_GROUPS.map((g) => (
    <NativeSelectOptGroup key={g.kind} label={g.label}>
      {g.skins.map((s) => (
        <NativeSelectOption key={s.id} value={s.id}>
          {s.name}
        </NativeSelectOption>
      ))}
    </NativeSelectOptGroup>
  ));
}

function StyleSelect({ theme, onTheme, className }: Pick<ToolbarProps, "theme" | "onTheme"> & { className?: string }) {
  return (
    <NativeSelect
      size="sm"
      aria-label="Style"
      className={className}
      value={theme.skin}
      onChange={(e) => onTheme((t) => pickStyle(t, e.target.value as SkinId))}
    >
      <StyleOptions />
    </NativeSelect>
  );
}

function PaletteSelect({
  theme,
  onTheme,
  className,
}: Pick<ToolbarProps, "theme" | "onTheme"> & { className?: string }) {
  return (
    <NativeSelect
      size="sm"
      aria-label="Palette"
      className={className}
      value={theme.palette}
      onChange={(e) => onTheme((t) => ({ ...t, palette: e.target.value as PaletteId }))}
    >
      {PALETTES.map((p) => (
        <NativeSelectOption key={p.id} value={p.id}>
          {p.name}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}

/** How the parts behave and what a tone is drawn with: two choices one has to see. */
function AxesMenu({ theme, onTheme, dark }: Pick<ToolbarProps, "theme" | "onTheme" | "dark">) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <IconButton label="Behaviour and render" size="sm" data-lab-axes>
          <RenderSwatch
            render={theme.texture > 0 ? resolveThemeRender(theme) : "plain"}
            dark={dark}
            className="size-[18px] rounded-[min(var(--button-radius),5px)] ring-1 ring-line-strong"
          />
        </IconButton>
      </PopoverTrigger>
      <PopoverContent
        align="center"
        className="max-h-[calc(100dvh-7rem)] w-[min(22rem,calc(100vw-1rem))] overflow-y-auto"
      >
        <PopoverTitle className="mb-2.5 text-[13px]">Behaviour</PopoverTitle>
        <NervesPick theme={theme} dense onPick={(nerves) => onTheme((t) => withNerves(t, nerves))} />
        <h3 className="mt-3 mb-2.5 border-t border-line pt-3.5 text-[13px] font-medium">Render</h3>
        <RenderPick theme={theme} dark={dark} dense onPick={(render) => onTheme((t) => withRender(t, render))} />
      </PopoverContent>
    </Popover>
  );
}

function CompareSelect({
  scene,
  onScene,
  theme,
  className,
}: Pick<ToolbarProps, "scene" | "onScene" | "theme"> & { className?: string }) {
  return (
    <NativeSelect
      size="sm"
      aria-label="Compare with"
      className={className}
      value={scene.split}
      onChange={(e) => onScene({ split: e.target.value as Scene["split"] })}
    >
      <NativeSelectOption value="">No comparison</NativeSelectOption>
      <NativeSelectOption value="mode">Light and dark</NativeSelectOption>
      {STYLE_GROUPS.map((g) => (
        <NativeSelectOptGroup key={g.kind} label={`${nameOf(theme.skin)} and…`}>
          {g.skins.map((s) => (
            <NativeSelectOption key={s.id} value={s.id} disabled={s.id === theme.skin}>
              {s.name}
            </NativeSelectOption>
          ))}
        </NativeSelectOptGroup>
      ))}
    </NativeSelect>
  );
}

function ZoomSelect({
  scene,
  onScene,
  zoomLabel,
  className,
}: Pick<ToolbarProps, "scene" | "onScene" | "zoomLabel"> & { className?: string }) {
  return (
    <NativeSelect
      size="sm"
      aria-label="Zoom"
      className={cn("tabular-nums", className)}
      value={String(scene.zoom)}
      onChange={(e) => onScene({ zoom: Number(e.target.value) })}
    >
      <option ref={zoomLabel} value="0" className="bg-[Canvas] text-[CanvasText]">
        Fit
      </option>
      {ZOOMS.map((z) => (
        <NativeSelectOption key={z} value={String(z)}>
          {z * 100}%
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}

function Widths({ scene, onScene, widthInput }: Pick<ToolbarProps, "scene" | "onScene" | "widthInput">) {
  return (
    <div className="flex items-center gap-1.5">
      <SegmentedControl
        label="Width"
        size="sm"
        iconOnly
        value={String(scene.w)}
        onValueChange={(v) => onScene({ w: Number(v) })}
        options={PRESET_WIDTHS}
      />
      <Input
        ref={widthInput}
        aria-label="Width in pixels"
        inputMode="numeric"
        maxLength={4}
        className="h-7 w-14 px-1.5 text-center text-xs tabular-nums"
        onFocus={(e) => e.target.select()}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        onBlur={(e) => {
          const w = Math.round(Number(e.target.value));
          if (e.target.value !== e.target.dataset.live && w > 0)
            onScene({ w: Math.min(WIDTH.max, Math.max(WIDTH.min, w)) });
          else e.target.value = e.target.dataset.live ?? "";
        }}
      />
    </div>
  );
}

function Row({ name, className, children }: { name: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-3 text-[13px]", className)}>
      <span className="text-muted-foreground">{name}</span>
      {children}
    </div>
  );
}

function More(p: ToolbarProps) {
  const { scene, onScene, theme, onTheme, lib, onLib } = p;
  const pm = packageManager.use();
  const rtl = useId();
  const audit = scene.view === "audit";
  return (
    <Popover>
      <PopoverTrigger asChild>
        <IconButton label="More settings" size="sm">
          <SlidersHorizontal />
        </IconButton>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="max-h-[min(38rem,calc(100dvh-7rem))] w-[min(21rem,calc(100vw-1rem))] overflow-y-auto"
      >
        <PopoverTitle className="sr-only">More settings</PopoverTitle>
        <div className="space-y-2.5">
          <Row name="View" className="min-[32rem]:hidden">
            <SegmentedControl<LabView>
              label="View"
              size="sm"
              stretch
              value={scene.view}
              onValueChange={(view) => onScene({ view })}
              options={VIEWS}
            />
          </Row>
          <Row name="Style" className="min-[56rem]:hidden">
            <StyleSelect theme={theme} onTheme={onTheme} className="w-full" />
          </Row>
          <Row name="Palette" className="min-[64rem]:hidden">
            <PaletteSelect theme={theme} onTheme={onTheme} className="w-full" />
          </Row>
          {!audit && (
            <Row name="Compare" className="min-[72rem]:hidden">
              <CompareSelect scene={scene} onScene={onScene} theme={theme} className="w-full" />
            </Row>
          )}
          {scene.view === "bench" && (
            <Row name="Width" className="min-[48rem]:hidden">
              <SegmentedControl
                label="Width"
                size="sm"
                iconOnly
                value={String(scene.w)}
                onValueChange={(v) => onScene({ w: Number(v) })}
                options={PRESET_WIDTHS}
              />
            </Row>
          )}
          {scene.view === "bench" && (
            <Row name="Zoom" className="min-[80rem]:hidden">
              <ZoomSelect scene={scene} onScene={onScene} zoomLabel={{ current: null }} className="w-full" />
            </Row>
          )}
          <Row name="Built on">
            <NativeSelect
              size="sm"
              aria-label="Primitive library"
              className="w-full"
              value={lib}
              onChange={(e) => onLib(e.target.value as PrimitivesId)}
            >
              {PRIMITIVES.map((x) => (
                <NativeSelectOption key={x.id} value={x.id}>
                  {x.title}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Row>
          <Row name="Light">
            <NativeSelect
              size="sm"
              aria-label="Effect of light"
              className="w-full"
              value={isRenderEffect(theme.effect) ? "auto" : theme.effect}
              onChange={(e) => onTheme((t) => withEffect(t, e.target.value as ThemeEffect))}
            >
              {EFFECT_STYLES.filter((x) => !isRenderEffect(x.id)).map((x) => (
                <NativeSelectOption key={x.id} value={x.id}>
                  {x.id === "auto" ? "None" : x.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Row>
          {scene.view === "bench" && (
            <>
              <Row name="Behind it">
                <NativeSelect
                  size="sm"
                  aria-label="Behind it"
                  className="w-full"
                  value={scene.backdrop}
                  onChange={(e) => onScene({ backdrop: e.target.value as EffectSurfaceKind })}
                >
                  {BACKDROPS.map((b) => (
                    <NativeSelectOption key={b.value} value={b.value}>
                      {b.label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Row>
              <div className="flex min-h-8 items-center justify-between text-[13px]">
                <Label htmlFor={rtl} className="text-[13px] font-normal text-muted-foreground">
                  Right to left
                </Label>
                <Switch id={rtl} checked={scene.rtl} onCheckedChange={(on) => onScene({ rtl: on })} />
              </div>
            </>
          )}
          <Row name="Install with">
            <NativeSelect
              size="sm"
              aria-label="Package manager"
              className="w-full"
              value={pm}
              onChange={(e) => packageManager.set(e.target.value as PackageManager)}
            >
              {PACKAGE_MANAGERS.map((x) => (
                <NativeSelectOption key={x} value={x}>
                  {x}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Row>
        </div>
        <dl className="mt-4 hidden space-y-1.5 border-t border-line pt-4 text-[13px] pointer-fine:block">
          {SHORTCUTS.map(([keys, what]) => (
            <div key={keys} className="flex items-center justify-between">
              <dt className="text-muted-foreground">{what}</dt>
              <dd>
                <Kbd>{keys}</Kbd>
              </dd>
            </div>
          ))}
        </dl>
      </PopoverContent>
    </Popover>
  );
}

function CopyIcon({ label, text, icon, id }: { label: string; text: () => string; icon: ReactNode; id: string }) {
  const { copied, copy } = useCopy();
  return (
    <>
      <IconButton label={label} size="sm" data-lab-copy={id} onClick={() => void copy(text())}>
        {copied ? <Check className="text-success" /> : icon}
      </IconButton>
      <span role="status" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </>
  );
}

const Rule = ({ className }: { className?: string }) => (
  <span aria-hidden className={cn("mx-0.5 h-5 w-px shrink-0 bg-line", className)} />
);

export function Toolbar(p: ToolbarProps) {
  const { scene, onScene, theme, onTheme, dark, onStep, full } = p;
  const pm = packageManager.use();
  const audit = scene.view === "audit";
  return (
    <header className={cn("shrink-0 border-b border-line bg-background", audit && "sticky top-12 z-20")}>
      <div
        role="toolbar"
        aria-label="Lab"
        data-tool-bar
        className="flex h-12 items-center gap-1.5 px-2 min-[64rem]:px-3"
      >
        {audit ? (
          <NativeSelect
            size="sm"
            aria-label="Shelf"
            className="w-48"
            value={scene.shelf}
            onChange={(e) => onScene({ shelf: e.target.value })}
          >
            <NativeSelectOption value="">Every primitive</NativeSelectOption>
            {AUDIT_SHELVES.map(({ shelf }) => (
              <NativeSelectOption key={shelf.id} value={shelf.id}>
                {shelf.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ) : (
          <>
            <Picker
              item={scene.item}
              onItem={(item) => onScene({ item })}
              open={p.picking}
              onOpenChange={p.onPicking}
            />
            <div className="hidden shrink-0 min-[42rem]:flex">
              <IconButton label="Previous component" size="sm" onClick={() => onStep(-1)}>
                <ChevronLeft />
              </IconButton>
              <IconButton label="Next component" size="sm" onClick={() => onStep(1)}>
                <ChevronRight />
              </IconButton>
            </div>
          </>
        )}
        <div className="hidden shrink-0 min-[32rem]:block">
          <SegmentedControl<LabView>
            label="View"
            size="sm"
            value={scene.view}
            onValueChange={(view) => onScene({ view })}
            options={VIEWS}
          />
        </div>
        <Rule className="hidden min-[56rem]:block" />
        <div className="hidden shrink-0 min-[56rem]:block">
          <StyleSelect theme={theme} onTheme={onTheme} className="w-32" />
        </div>
        <div className="hidden shrink-0 min-[64rem]:block">
          <PaletteSelect theme={theme} onTheme={onTheme} className="w-28" />
        </div>
        <AxesMenu theme={theme} onTheme={onTheme} dark={dark} />
        <IconButton
          label={dark ? "Switch to light" : "Switch to dark"}
          size="sm"
          onClick={() => onTheme((t) => ({ ...t, mode: dark ? "light" : "dark" }))}
        >
          {dark ? <Sun /> : <Moon />}
        </IconButton>
        {!audit && (
          <div className="hidden shrink-0 min-[72rem]:block">
            <CompareSelect scene={scene} onScene={onScene} theme={theme} className="w-40" />
          </div>
        )}
        <span className={cn("flex-1", !audit && "max-sm:hidden")} />
        {scene.view === "bench" && (
          <>
            <div className="hidden shrink-0 min-[48rem]:block">
              <Widths scene={scene} onScene={onScene} widthInput={p.widthInput} />
            </div>
            <div className="hidden shrink-0 min-[80rem]:block">
              <ZoomSelect scene={scene} onScene={onScene} zoomLabel={p.zoomLabel} className="w-28" />
            </div>
            <Rule className="hidden min-[48rem]:block" />
          </>
        )}
        <div className="flex shrink-0">
          {!audit && (
            <span className="hidden min-[32rem]:contents">
              <CopyIcon
                id="install"
                label="Copy the install command"
                icon={<Terminal />}
                text={() => installManyCommand([scene.item, `style-${theme.skin}`], pm)}
              />
            </span>
          )}
          <span className="hidden min-[28rem]:contents">
            <CopyIcon id="link" label="Copy a link to this scene" icon={<Link2 />} text={p.link} />
          </span>
          {!audit && (
            <span className="hidden min-[28rem]:contents">
              <IconButton label={full ? "Leave full screen" : "Full screen"} size="sm" onClick={p.onFull}>
                {full ? <Minimize /> : <Maximize />}
              </IconButton>
            </span>
          )}
          <More {...p} />
        </div>
      </div>
    </header>
  );
}
