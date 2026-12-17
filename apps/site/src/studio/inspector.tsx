/**
 * Under the hood: what each layer resolves to, the attributes on <html> and
 * every custom property the theme writes, grouped, plus the log of what
 * changed in this session.
 */
import { useEffect, useState } from "react";
import { Badge } from "@/registry/base/ui/badge";
import { resolveMaterial, resolveReveal } from "@/registry/core/lib/engine";
import { ChevronDown, ChevronRight } from "@/registry/core/lib/icons";
import { resolveThemeEffect, type Theme, themeEngine, themeVars } from "@/registry/core/lib/theme";
import {
  animationName,
  atmosphereSummary,
  colorSummary,
  effectName,
  materialName,
  reachWords,
  revealName,
  skinName,
  typeSummary,
} from "./describe";
import type { LogEntry } from "./state";

function useHtmlAttributes(theme: Theme) {
  const [attrs, setAttrs] = useState<[string, string][]>([]);
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const el = document.documentElement;
      const list: [string, string][] = [...el.attributes]
        .filter((a) => a.name.startsWith("data-") && !a.name.startsWith("data-swipe"))
        .map((a) => [a.name, a.value]);
      if (el.classList.contains("dark")) list.push(["class", "dark"]);
      setAttrs(list.sort(([a], [b]) => a.localeCompare(b)));
    });
    return () => cancelAnimationFrame(id);
  }, [theme]);
  return attrs;
}

const GROUPS: readonly { id: string; label: string; test: (name: string) => boolean }[] = [
  { id: "motion", label: "Motion roles", test: (n) => n.startsWith("--motion-") },
  { id: "anim", label: "Animation poses", test: (n) => n.startsWith("--anim-") },
  {
    id: "surface",
    label: "Surfaces",
    test: (n) => n.startsWith("--surface-") || n.startsWith("--rail-") || n.startsWith("--control-"),
  },
  { id: "mat", label: "Material", test: (n) => n.startsWith("--mat-") },
  { id: "atmosphere", label: "Atmosphere", test: (n) => n.startsWith("--atmosphere-") },
  { id: "type", label: "Type and colour", test: () => true },
];

function VarGroup({ label, vars }: { label: string; vars: [string, string][] }) {
  const [open, setOpen] = useState(false);
  if (vars.length === 0) return null;
  return (
    <div className="rounded-md border border-line">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-xs"
      >
        <span className="flex items-center gap-1.5 font-medium">
          {open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          {label}
        </span>
        <span className="font-mono text-[10px] text-muted-foreground">{vars.length}</span>
      </button>
      {open && (
        <dl className="max-h-64 space-y-0.5 overflow-auto border-t border-line px-2.5 py-2 font-mono text-[10px]">
          {vars.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[minmax(0,13rem)_minmax(0,1fr)] gap-2">
              <dt className="truncate text-foreground" title={k}>
                {k}
              </dt>
              <dd className="truncate text-muted-foreground" title={v}>
                {v}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

const time = (at: number) =>
  new Date(at).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export function Inspector({ theme, log }: { theme: Theme; log: readonly LogEntry[] }) {
  const attrs = useHtmlAttributes(theme);
  const vars = Object.entries({ ...themeVars(theme), ...themeEngine(theme).vars });
  const grouped = GROUPS.map((g) => ({ ...g, vars: [] as [string, string][] }));
  for (const entry of vars) grouped.find((g) => g.test(entry[0]))?.vars.push(entry);

  const rows: [string, string, string][] = [
    ["Style", skinName(theme.skin), `data-skin="${theme.skin}"`],
    [
      "Colour",
      colorSummary(theme),
      theme.palette === "default" ? "no data-palette" : `data-palette="${theme.palette}"`,
    ],
    [
      "Material",
      materialName(theme.material.id),
      theme.material.id === "auto"
        ? `auto → ${resolveMaterial(theme.material)}`
        : `data-material="${theme.material.id}"`,
    ],
    ["Reveal", revealName(theme.material.reveal), `→ ${resolveReveal(theme.material)}`],
    [
      "Motion",
      theme.motion === "reduced" ? "Reduced" : animationName(theme.animation),
      theme.animation === "auto" ? "the style's motion roles" : "data-animation + --motion-*, --anim-*",
    ],
    ["Atmosphere", atmosphereSummary(theme), `reach: ${reachWords(theme)}`],
    [
      "Effect",
      theme.effect === "auto" ? "As styled" : effectName(theme.effect),
      `→ ${effectName(resolveThemeEffect(theme))} at ${theme.texture.toFixed(2)}×`,
    ],
    ["Type", typeSummary(theme), `${theme.icons.stroke} stroke`],
  ];

  return (
    <div className="space-y-5 p-4">
      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Each layer, resolved</h3>
        <p className="text-xs text-muted-foreground">
          "As styled" means the layer takes the style's own value; the third column is what reaches the page.
        </p>
        <table className="w-full text-xs">
          <tbody>
            {rows.map(([layer, chose, gets]) => (
              <tr key={layer} className="border-b border-line last:border-b-0">
                <th className="py-1.5 pr-2 text-left font-medium whitespace-nowrap">{layer}</th>
                <td className="py-1.5 pr-2">{chose}</td>
                <td className="py-1.5 text-right font-mono text-[10px] text-muted-foreground">{gets}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">On &lt;html&gt; right now</h3>
        <div className="flex flex-wrap gap-1.5">
          {attrs.map(([k, v]) => (
            <Badge key={k} variant="outline" size="sm" className="font-mono">
              {k}
              {v ? `="${v}"` : ""}
            </Badge>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Variables the theme writes · {vars.length}</h3>
        <p className="text-xs text-muted-foreground">
          Set inline on &lt;html&gt;; every component reads them, so nothing else needs to change.
        </p>
        <div className="space-y-1.5">
          {grouped.map((g) => (
            <VarGroup key={g.id} label={g.label} vars={g.vars} />
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">What changed</h3>
        {log.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nothing yet. Every change you make is listed here.</p>
        ) : (
          <ol className="space-y-1">
            {log.map((entry) => (
              <li key={entry.id} className="flex gap-2 text-xs">
                <span className="shrink-0 font-mono text-[10px] text-muted-foreground tabular-nums">
                  {time(entry.at)}
                </span>
                <span className="min-w-0 space-y-0.5">
                  {entry.changes.map((c) => (
                    <span key={c.key} className="flex items-baseline gap-1.5">
                      <span className="shrink-0 font-mono text-[10px] text-primary">{c.layer}</span>
                      <span>{c.text}</span>
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
