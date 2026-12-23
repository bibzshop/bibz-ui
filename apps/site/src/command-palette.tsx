/**
 * ⌘K: everything the site holds. Without a query, what you opened last and the pages; with one,
 * the components and blocks ranked by `search.ts`, the pages, the sections of the docs, and what
 * can be done from here (a style, a palette, light or dark, a primitive library).
 */
import { type ReactNode, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/registry/base/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/registry/base/ui/dialog";
import { NERVES, RENDERS } from "@/registry/core/lib/engine";
import { BookOpen, Clock, CornerDownLeft, Moon, Package, Palette, Shapes, Sun } from "@/registry/core/lib/icons";
import { useTheme } from "@/registry/core/lib/theme";
import { PALETTES, type PaletteId, SKINS } from "@/registry/core/lib/theme-options";
import { type Entry, entry, PRIMITIVES, shelfOf } from "./catalog";
import { DOCS } from "./docs/contents";
import { MORE, NAV } from "./nav";
import { PRESETS } from "./presets";
import { preload } from "./routes";
import { closest, norm, search } from "./search";
import { palette, primitives, recent, remember } from "./stores";
import { pickStyle, withNerves, withRender } from "./studio/axis-ops";

interface Row {
  readonly id: string;
  readonly label: string;
  readonly hint?: string;
  readonly icon?: ReactNode;
  readonly keywords?: string;
  /** Where it goes, or what it does. */
  readonly to?: string;
  readonly run?: () => void;
}

const PAGES: readonly Row[] = [...NAV, ...MORE].map((n) => ({
  id: `page:${n.to}`,
  label: n.label,
  hint: n.line,
  keywords: n.line,
  to: n.to,
}));

const SECTIONS: readonly Row[] = DOCS.flatMap((page) => [
  { id: `doc:${page.path}`, label: page.title, hint: "Docs", icon: <BookOpen />, keywords: page.line, to: page.path },
  ...page.sections.map((s) => ({
    id: `doc:${page.path}#${s.id}`,
    label: s.title,
    hint: page.title,
    icon: <BookOpen />,
    keywords: s.keywords ?? "",
    to: `${page.path}#${s.id}`,
  })),
]);

const component = (e: Entry): Row => ({
  id: `item:${e.name}`,
  label: e.title ?? e.name,
  hint: shelfOf(e)?.name,
  to: `/components/${e.name}`,
});

/** The rows whose words all start a word of the label or of the keywords. */
function pick(rows: readonly Row[], query: string, max: number): readonly Row[] {
  const words = norm(query).split(/\s+/).filter(Boolean);
  const hit = (text: string, w: string) => text.startsWith(w) || text.includes(` ${w}`);
  return rows
    .map((row) => {
      const label = norm(row.label);
      const more = norm(row.keywords ?? "");
      if (!words.every((w) => hit(label, w) || hit(more, w))) return { row, s: 0 };
      return { row, s: words.every((w) => hit(label, w)) ? 2 : 1 };
    })
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, max)
    .map((r) => r.row);
}

export function CommandPalette() {
  const open = palette.use();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const [query, setQuery] = useState("");
  const seen = recent.use();

  const actions = useMemo<readonly Row[]>(
    () => [
      ...(["light", "dark", "system"] as const).map((mode) => ({
        id: `mode:${mode}`,
        label: mode === "system" ? "Follow the system's light or dark" : `Switch to ${mode} mode`,
        icon: mode === "light" ? <Sun /> : <Moon />,
        keywords: "theme appearance mode night day",
        run: () => setTheme((t) => ({ ...t, mode })),
      })),
      ...PRESETS.map((p) => ({
        id: `look:${p.id}`,
        label: `Look: ${p.theme.name}`,
        icon: <Palette />,
        keywords: "theme preset wear",
        run: () => setTheme(p.theme),
      })),
      ...SKINS.map((s) => ({
        id: `style:${s.id}`,
        label: `Style: ${s.name}`,
        icon: <Shapes />,
        keywords: `theme skin design ${s.kind} switch`,
        run: () => setTheme((t) => pickStyle(t, s.id)),
      })),
      ...NERVES.map((n) => ({
        id: `nerves:${n.id}`,
        label: `Behaviour: ${n.name}`,
        hint: n.description,
        icon: <Shapes />,
        keywords: "theme nerves motion spring feel",
        run: () => setTheme((t) => withNerves(t, n.id)),
      })),
      ...RENDERS.map((r) => ({
        id: `render:${r.id}`,
        label: `Render: ${r.name}`,
        hint: r.description,
        icon: <Shapes />,
        keywords: "theme texture pattern dither",
        run: () => setTheme((t) => withRender(t, r.id)),
      })),
      ...PALETTES.filter((p) => p.id !== "custom").map((p) => ({
        id: `palette:${p.id}`,
        label: `Palette: ${p.name}`,
        icon: (
          <span aria-hidden className="flex size-4 overflow-hidden rounded-full border border-line">
            {p.swatch.map((c) => (
              <span key={c} className="flex-1" style={{ background: c }} />
            ))}
          </span>
        ),
        keywords: "theme colour color accent switch",
        run: () => setTheme((t) => ({ ...t, palette: p.id as PaletteId })),
      })),
      ...PRIMITIVES.map((p) => ({
        id: `lib:${p.id}`,
        label: `Run the demos on ${p.title}`,
        icon: <Package />,
        keywords: "primitives library headless switch",
        run: () => primitives.set(p.id),
      })),
    ],
    [setTheme],
  );

  const asked = query.trim() !== "";
  const groups = useMemo<readonly { name: string; rows: readonly Row[] }[]>(() => {
    if (!asked) {
      const last = seen.flatMap((to): Row[] => {
        const item = to.startsWith("/components/") ? entry(to.slice(12)) : undefined;
        if (item) return [{ ...component(item), id: `recent:${to}`, icon: <Clock /> }];
        const page = [...PAGES, ...SECTIONS].find((p) => p.to === to);
        return page ? [{ ...page, id: `recent:${to}`, icon: <Clock /> }] : [];
      });
      const dark = document.documentElement.classList.contains("dark");
      return [
        { name: "Recent", rows: last },
        { name: "Pages", rows: PAGES },
        { name: "Theme", rows: actions.filter((a) => a.id === (dark ? "mode:light" : "mode:dark")) },
      ];
    }
    const found = search(query);
    const blocks = found.filter((e) => e.family === "blocks");
    const parts = found.filter((e) => e.family !== "blocks");
    const like = found.length === 0 ? closest(query) : [];
    const pages = pick(PAGES, query, 4);
    const direct = pages.some((p) => norm(p.label).startsWith(norm(query)));
    // The name of a style or a palette says what is wanted: wearing it comes first.
    const doing = { name: "Do", rows: pick(actions, query, 6) };
    const named = doing.rows.some((r) => norm(r.label.split(": ")[1] ?? "").startsWith(norm(query)));
    const lists = [
      ...(named ? [{ ...doing, rows: doing.rows.slice(0, 3) }] : []),
      { name: "Components", rows: parts.slice(0, 8).map(component) },
      { name: "Blocks", rows: blocks.slice(0, 5).map(component) },
      { name: "Docs", rows: pick(SECTIONS, query, 5) },
      ...(named ? [] : [doing]),
    ];
    const page = { name: "Pages", rows: pages };
    const all = direct ? [page, ...lists] : [...lists, page];
    return all.some((g) => g.rows.length > 0)
      ? all
      : [{ name: "Nothing by that name. Close to it:", rows: like.map(component) }];
  }, [asked, query, seen, actions]);

  const close = () => {
    palette.set(false);
    // The list keeps its place while the dialog fades.
    window.setTimeout(() => setQuery(""), 200);
  };
  const act = (row: Row) => {
    if (row.run) {
      row.run();
      if (!row.id.startsWith("lib:")) return;
    }
    close();
    if (row.to) {
      remember(row.to);
      void navigate(row.to, { viewTransition: true });
    }
  };
  const total = groups.reduce((n, g) => n + g.rows.length, 0);
  const active = (row: Row) =>
    row.id === `style:${theme.skin}` || row.id === `palette:${theme.palette}` || row.id === `mode:${theme.mode}`;

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? palette.set(true) : close())}>
      <DialogContent
        className="top-4 translate-y-0 gap-0 overflow-hidden p-0 sm:top-[14vh] sm:max-w-xl"
        showCloseButton={false}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Search</DialogTitle>
          <DialogDescription>Search the components, the blocks, the docs, and what the site can do.</DialogDescription>
        </DialogHeader>
        {/* `CommandDialog` would filter the rows a second time: the ranking here is the site's own. */}
        <Command
          shouldFilter={false}
          className="bg-transparent **:data-[slot=command-input-wrapper]:h-13 **:data-[slot=command-input-wrapper]:px-4 **:data-[slot=command-item]:min-h-10 **:data-[slot=command-item]:px-3 **:data-[slot=command-list]:max-h-[min(26rem,60dvh)] [&_[cmdk-group-heading]]:px-3"
        >
          <CommandInput placeholder="A component, a need, a style…" value={query} onValueChange={setQuery} />
          <CommandList>
            {total === 0 && (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                Nothing matches “{query.trim()}”. Try what it does: “pick a date”, “long list”, “chat”.
              </p>
            )}
            {groups
              .filter((g) => g.rows.length > 0)
              .map((g) => (
                <CommandGroup key={g.name} heading={g.name}>
                  {g.rows.map((row) => (
                    <CommandItem
                      key={row.id}
                      value={row.id}
                      onSelect={() => act(row)}
                      onPointerEnter={() => row.to && preload(row.to)}
                    >
                      {row.icon}
                      <span className="shrink-0">{row.label}</span>
                      {row.hint && (
                        <span className="ml-auto truncate pl-6 text-xs text-muted-foreground">{row.hint}</span>
                      )}
                      {active(row) && <span className="ml-auto text-xs text-muted-foreground">on</span>}
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
          </CommandList>
          <div className="flex items-center gap-4 border-t border-line px-4 py-2 text-xs text-muted-foreground max-sm:hidden">
            <span>↑↓ to move</span>
            <span className="flex items-center gap-1">
              <CornerDownLeft className="size-3" /> to open
            </span>
            <span className="ml-auto">esc to close</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
