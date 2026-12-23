"use client";

/**
 * IconPicker — pick an icon (a searchable grid over a curated list) and a
 * colour (swatches) in a popover. The value is ids, not components:
 * `{ icon: "rocket", color: "#3b82f6" }`, so it can be stored as is; render it
 * back with `<IconPickerIcon icon={…} color={…} />`. The grid is only rendered
 * while the popover is open.
 *
 * Props: `value` / `defaultValue` / `onValueChange` (`{ icon, color }`, both
 * `string | null`), `icons` (categories `{ name, items: { id, icon, keywords? }[] }`;
 * default `ICON_PICKER_CATEGORIES`, about 90 icons from the library's module),
 * `colors` (hex or `oklch()` swatches; `[]` hides the row), `columns` (default 7),
 * `closeOnPick` (default true: an icon closes, a colour does not), `open` /
 * `onOpenChange`, `labels`, `disabled`.
 *
 * Parts: IconPicker, IconPickerTrigger (`asChild`), IconPickerContent,
 * IconPickerColors, IconPickerSearch, IconPickerGrid, IconPickerIcon.
 *
 *   <IconPicker value={folder} onValueChange={(v) => save(v)} />
 *
 * From Myne's `memento` `folder-icon-picker.tsx` (the curated categories, the
 * search, the colour row, ids rather than components); Lucide imports moved to
 * the icon module, the colours to the `color-picker` swatches, the folder
 * fallbacks removed; grid arrow keys are new.
 */
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { Button } from "@/registry/base/ui/button";
import { ColorPicker, ColorPickerSwatches } from "@/registry/base/ui/color-picker";
import { Input } from "@/registry/base/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import {
  Archive,
  Book,
  Bookmark,
  BookOpen,
  Bot,
  Box,
  Brain,
  Briefcase,
  Calendar,
  Camera,
  Car,
  ChartColumn,
  ChartLine,
  Clapperboard,
  ClipboardList,
  Code,
  Coffee,
  Compass,
  Cpu,
  Database,
  Dumbbell,
  Feather,
  Files,
  FileText,
  Film,
  Flag,
  Flame,
  FlaskConical,
  Folder,
  Gamepad2,
  Gem,
  Globe,
  GraduationCap,
  Hash,
  Headphones,
  Heart,
  House,
  type IconComponent,
  Image,
  Key,
  Layers,
  Leaf,
  Library,
  Lightbulb,
  Link,
  ListTodo,
  Lock,
  Mail,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  Moon,
  Mountain,
  Music,
  Newspaper,
  Notebook,
  NotebookPen,
  Package,
  Palette,
  PenTool,
  PiggyBank,
  Pin,
  Plane,
  Puzzle,
  Rocket,
  Search,
  Settings,
  Shield,
  ShoppingCart,
  Sparkles,
  Star,
  Sun,
  Tag,
  Target,
  Terminal,
  Trophy,
  User,
  Users,
  Utensils,
  Wallet,
  Wrench,
  X,
  Zap,
} from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";

export interface IconPickerItem {
  /** The stored id (kebab-case Lucide name by convention). */
  id: string;
  icon: IconComponent;
  /** Extra words the search matches. */
  keywords?: string;
}

export interface IconPickerCategory {
  name: string;
  items: readonly IconPickerItem[];
}

export interface IconPickerValue {
  icon: string | null;
  color: string | null;
}

const item = (id: string, icon: IconComponent, keywords: string): IconPickerItem => ({ id, icon, keywords });

const ICON_PICKER_CATEGORIES: readonly IconPickerCategory[] = [
  {
    name: "Documents",
    items: [
      item("folder", Folder, "folder directory"),
      item("archive", Archive, "archive box old"),
      item("book", Book, "book reading"),
      item("book-open", BookOpen, "book open reading study"),
      item("notebook", Notebook, "notebook journal diary"),
      item("notebook-pen", NotebookPen, "notebook write journal"),
      item("file-text", FileText, "file document page text"),
      item("files", Files, "files documents copies"),
      item("library", Library, "library books collection"),
      item("newspaper", Newspaper, "news article press"),
      item("bookmark", Bookmark, "bookmark saved"),
      item("tag", Tag, "tag label"),
    ],
  },
  {
    name: "Work",
    items: [
      item("briefcase", Briefcase, "work business job"),
      item("chart-column", ChartColumn, "chart stats metrics data"),
      item("chart-line", ChartLine, "chart growth trend"),
      item("calendar", Calendar, "calendar schedule date agenda"),
      item("target", Target, "target goal focus"),
      item("rocket", Rocket, "rocket launch project ship"),
      item("lightbulb", Lightbulb, "idea light bulb inspiration"),
      item("wrench", Wrench, "tool repair build"),
      item("settings", Settings, "settings gear config"),
      item("package", Package, "package box release"),
      item("clipboard-list", ClipboardList, "clipboard tasks checklist"),
      item("list-todo", ListTodo, "todo tasks list"),
    ],
  },
  {
    name: "Tech",
    items: [
      item("code", Code, "code programming dev"),
      item("terminal", Terminal, "terminal shell cli"),
      item("globe", Globe, "web internet world"),
      item("lock", Lock, "lock private secure"),
      item("key", Key, "key password secret"),
      item("zap", Zap, "lightning fast power"),
      item("puzzle", Puzzle, "puzzle plugin piece"),
      item("flask-conical", FlaskConical, "lab science experiment test"),
      item("shield", Shield, "security protect"),
      item("database", Database, "database storage data"),
      item("cpu", Cpu, "cpu hardware chip"),
      item("bot", Bot, "robot ai agent"),
    ],
  },
  {
    name: "Life",
    items: [
      item("house", House, "home house personal"),
      item("user", User, "person me profile"),
      item("users", Users, "people team group"),
      item("heart", Heart, "love health favorite"),
      item("coffee", Coffee, "coffee break cafe"),
      item("leaf", Leaf, "nature plant garden"),
      item("palette", Palette, "art design paint"),
      item("camera", Camera, "photo picture"),
      item("image", Image, "image picture gallery"),
      item("film", Film, "movie film video"),
      item("clapperboard", Clapperboard, "movie cinema"),
      item("headphones", Headphones, "audio podcast"),
      item("music", Music, "music song"),
      item("gamepad-2", Gamepad2, "game play gaming"),
      item("graduation-cap", GraduationCap, "school study education"),
      item("brain", Brain, "brain mind think"),
      item("dumbbell", Dumbbell, "sport gym fitness"),
      item("utensils", Utensils, "food recipe cooking"),
      item("shopping-cart", ShoppingCart, "shopping buy"),
      item("wallet", Wallet, "money finance wallet"),
      item("piggy-bank", PiggyBank, "savings money budget"),
      item("plane", Plane, "travel flight trip"),
      item("car", Car, "car drive"),
      item("mountain", Mountain, "mountain hike outdoor"),
    ],
  },
  {
    name: "Marks",
    items: [
      item("star", Star, "star favorite"),
      item("flame", Flame, "fire hot urgent"),
      item("trophy", Trophy, "trophy win milestone"),
      item("pin", Pin, "pin important"),
      item("flag", Flag, "flag mark"),
      item("sparkles", Sparkles, "sparkles magic new"),
      item("gem", Gem, "gem premium"),
      item("mail", Mail, "mail email letter"),
      item("message-circle", MessageCircle, "chat comment message"),
      item("map", MapIcon, "map travel roadmap"),
      item("map-pin", MapPin, "location place"),
      item("compass", Compass, "compass explore"),
      item("sun", Sun, "sun day"),
      item("moon", Moon, "moon night"),
      item("feather", Feather, "feather write light"),
      item("pen-tool", PenTool, "pen design draw"),
      item("hash", Hash, "hash number"),
      item("link", Link, "link reference"),
      item("layers", Layers, "layers stack"),
      item("box", Box, "box container"),
    ],
  },
];

/** Mid-lightness, mid-chroma swatches: legible on light and dark styles alike. Data, chosen by the user. */
const ICON_PICKER_COLORS = [
  "oklch(0.65 0.2 25)",
  "oklch(0.72 0.17 55)",
  "oklch(0.8 0.16 85)",
  "oklch(0.7 0.17 145)",
  "oklch(0.72 0.12 190)",
  "oklch(0.66 0.16 250)",
  "oklch(0.64 0.2 295)",
  "oklch(0.7 0.19 350)",
  "oklch(0.62 0.02 260)",
];

const DEFAULT_LABELS = {
  trigger: "Choose an icon",
  search: "Search icons…",
  empty: "No matching icons.",
  colors: "Colour",
  defaultColor: "Default colour",
  icons: "Icons",
  reset: "Reset",
};
export type IconPickerLabels = typeof DEFAULT_LABELS;

export interface IconPickerProps {
  value?: IconPickerValue;
  defaultValue?: IconPickerValue;
  onValueChange?(value: IconPickerValue): void;
  icons?: readonly IconPickerCategory[];
  colors?: readonly string[];
  columns?: number;
  closeOnPick?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?(open: boolean): void;
  labels?: Partial<IconPickerLabels>;
  disabled?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  children?: React.ReactNode;
}

interface IconPickerContextValue {
  value: IconPickerValue;
  setValue(value: IconPickerValue): void;
  setOpen(open: boolean): void;
  query: string;
  setQuery(query: string): void;
  labels: IconPickerLabels;
  props: IconPickerProps;
}

const IconPickerContext = React.createContext<IconPickerContextValue | null>(null);

function useIconPicker() {
  const context = React.useContext(IconPickerContext);
  if (!context) throw new Error("IconPicker parts must be inside <IconPicker>.");
  return context;
}

const EMPTY: IconPickerValue = { icon: null, color: null };

function IconPicker(props: IconPickerProps) {
  const [value, setValue] = useControllableState({
    value: props.value,
    defaultValue: props.defaultValue ?? EMPTY,
    onChange: props.onValueChange,
  });
  const [open, setOpenState] = useControllableState({
    value: props.open,
    defaultValue: props.defaultOpen ?? false,
    onChange: props.onOpenChange,
  });
  const [query, setQuery] = React.useState("");
  const setOpen = (next: boolean) => {
    setOpenState(next && !props.disabled);
    if (!next) setQuery("");
  };
  return (
    <IconPickerContext.Provider
      value={{ value, setValue, setOpen, query, setQuery, labels: { ...DEFAULT_LABELS, ...props.labels }, props }}
    >
      <Popover open={open} onOpenChange={setOpen}>
        {props.children ?? (
          <>
            <IconPickerTrigger />
            <IconPickerContent />
          </>
        )}
      </Popover>
    </IconPickerContext.Provider>
  );
}

/** The icon of an id, from the given categories (default: the curated list). */
function findIcon(id: string | null | undefined, icons: readonly IconPickerCategory[] = ICON_PICKER_CATEGORIES) {
  if (!id) return undefined;
  for (const category of icons) {
    const found = category.items.find((i) => i.id === id);
    if (found) return found.icon;
  }
  return undefined;
}

/** Renders a stored `{ icon, color }`; `fallback` when the id is unknown or empty. */
function IconPickerIcon({
  icon,
  color,
  icons,
  fallback = null,
  className,
  style,
  ...props
}: Omit<React.ComponentProps<"svg">, "color"> & {
  icon: string | null | undefined;
  color?: string | null;
  icons?: readonly IconPickerCategory[];
  fallback?: React.ReactNode;
}) {
  const Icon = findIcon(icon, icons);
  if (!Icon) return <>{fallback}</>;
  return (
    <Icon
      data-slot="icon-picker-icon"
      aria-hidden
      className={cn("size-4 shrink-0", className)}
      style={color ? { color, ...style } : style}
      {...props}
    />
  );
}

/** The button: the current icon in its colour. `asChild` to open from your own element. */
function IconPickerTrigger({
  asChild = false,
  className,
  children,
  ...props
}: React.ComponentProps<typeof Button> & { asChild?: boolean }) {
  const { value, labels, props: root } = useIconPicker();
  if (asChild) {
    return (
      <PopoverTrigger asChild data-slot="icon-picker-trigger" {...props}>
        {children}
      </PopoverTrigger>
    );
  }
  return (
    <PopoverTrigger asChild>
      <Button
        data-slot="icon-picker-trigger"
        variant="outline"
        size="icon"
        effect={root.effect}
        aria-label={value.icon ? `${labels.trigger}: ${value.icon.replaceAll("-", " ")}` : labels.trigger}
        disabled={root.disabled}
        className={className}
        {...props}
      >
        {children ?? (
          <IconPickerIcon
            icon={value.icon}
            color={value.color}
            icons={root.icons}
            fallback={<Folder aria-hidden className="text-muted-foreground" />}
          />
        )}
      </Button>
    </PopoverTrigger>
  );
}

/** The popover: a header with reset, the colours, the search and the grid. */
function IconPickerContent({ className, children, ...props }: React.ComponentProps<typeof PopoverContent>) {
  const { value, setValue, setOpen, labels, props: root } = useIconPicker();
  const search = React.useRef<HTMLInputElement>(null);
  return (
    <PopoverContent
      aria-label={labels.trigger}
      align="start"
      sideOffset={6}
      collisionPadding={8}
      effect={root.effect}
      data-slot="icon-picker-content"
      className={cn("grid w-80 max-w-[calc(100vw-1rem)] gap-2.5 p-3", className)}
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        search.current?.focus({ preventScroll: true });
      }}
      {...props}
    >
      {children ?? (
        <>
          <div className="-mb-1 flex h-6 items-center justify-between gap-2">
            <span className="text-sm font-semibold">{labels.icons}</span>
            {value.icon || value.color ? (
              <Button
                size="xs"
                variant="ghost"
                className="-me-1 text-muted-foreground"
                onClick={() => {
                  setValue(EMPTY);
                  setOpen(false);
                }}
              >
                <X aria-hidden />
                {labels.reset}
              </Button>
            ) : null}
          </div>
          <IconPickerColors />
          <IconPickerSearch ref={search} />
          <IconPickerGrid />
        </>
      )}
    </PopoverContent>
  );
}

/** The colour row: a "default" chip and the `color-picker` swatches. */
function IconPickerColors({ className, ...props }: React.ComponentProps<"div">) {
  const { value, setValue, labels, props: root } = useIconPicker();
  const colors = root.colors ?? ICON_PICKER_COLORS;
  if (colors.length === 0) return null;
  return (
    <div
      role="group"
      aria-label={labels.colors}
      data-slot="icon-picker-colors"
      className={cn("flex items-center gap-1.5", className)}
      {...props}
    >
      <button
        type="button"
        aria-pressed={!value.color}
        aria-label={labels.defaultColor}
        title={labels.defaultColor}
        onClick={() => setValue({ ...value, color: null })}
        className="relative flex size-6 shrink-0 self-start items-center justify-center rounded-(--badge-radius) text-muted-foreground shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--text)_18%,transparent)] outline-none press after:absolute after:-inset-[3px] after:rounded-[calc(var(--badge-radius)+3px)] after:border-2 after:border-foreground after:opacity-0 after:transition-opacity after:duration-fast hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:scale-[0.82] aria-pressed:text-foreground aria-pressed:after:opacity-100 [&_svg]:size-3"
      >
        <X aria-hidden />
      </button>
      {/* Remounted per value: the swatches mark the colour only when there is one. */}
      <ColorPicker
        key={value.color ?? ""}
        {...(value.color ? { value: value.color } : {})}
        onValueChange={(color) => setValue({ ...value, color })}
      >
        <ColorPickerSwatches
          swatches={colors}
          className="min-w-0 flex-1 grid-cols-[repeat(auto-fit,minmax(1.25rem,1fr))] gap-1"
        />
      </ColorPicker>
    </div>
  );
}

function IconPickerSearch({ className, ...props }: Omit<React.ComponentProps<"input">, "size">) {
  const { query, setQuery, labels } = useIconPicker();
  return (
    <div data-slot="icon-picker-search" className={cn("relative", className)}>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={labels.search}
        aria-label={labels.search}
        size="sm"
        className="pl-7"
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown") return;
          event.preventDefault();
          event.currentTarget
            .closest("[data-slot=icon-picker-content]")
            ?.querySelector<HTMLElement>('[data-icon-id][tabindex="0"]')
            ?.focus();
        }}
        {...props}
      />
    </div>
  );
}

/** The categories, filtered by the search; a radio group the arrows move through. */
function IconPickerGrid({ className, ...props }: React.ComponentProps<"div">) {
  const { value, setValue, setOpen, query, labels, props: root } = useIconPicker();
  const columns = root.columns ?? 7;
  const typed = query.trim().toLowerCase();
  const categories = React.useMemo(() => {
    const all = root.icons ?? ICON_PICKER_CATEGORIES;
    if (!typed) return all;
    return all
      .map((c) => ({
        name: c.name,
        items: c.items.filter((i) => i.id.includes(typed) || (i.keywords ?? "").toLowerCase().includes(typed)),
      }))
      .filter((c) => c.items.length > 0);
  }, [root.icons, typed]);
  const flat = categories.flatMap((c) => c.items);
  const focusable = value.icon && flat.some((i) => i.id === value.icon) ? value.icon : flat[0]?.id;

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns };
    const move = moves[event.key];
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("[data-icon-id]"));
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    let next = index;
    if (move !== undefined) next = Math.min(buttons.length - 1, Math.max(0, index + move));
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = buttons.length - 1;
    else return;
    event.preventDefault();
    buttons[next]?.focus();
  };

  if (flat.length === 0) {
    return <p className="py-6 text-center text-xs text-muted-foreground">{labels.empty}</p>;
  }
  return (
    <div
      role="radiogroup"
      aria-label={labels.icons}
      data-slot="icon-picker-grid"
      onKeyDown={onKeyDown}
      className={cn("-m-1 max-h-60 overflow-y-auto overscroll-contain p-1", className)}
      {...props}
    >
      {categories.map((category) => (
        <div
          key={category.name}
          // The picked icon keeps its own colour, so it sits on a tint any colour reads on.
          className="[--picked:color-mix(in_oklab,var(--primary)_10%,transparent)] mb-2.5 last:mb-0 [content-visibility:auto]"
        >
          <p className="mb-1 text-xs font-medium text-muted-foreground">{category.name}</p>
          <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
            {category.items.map(({ id, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="radio"
                data-icon-id={id}
                aria-checked={value.icon === id}
                aria-label={id.replaceAll("-", " ")}
                title={id.replaceAll("-", " ")}
                tabIndex={id === focusable ? 0 : -1}
                onClick={() => {
                  setValue({ ...value, icon: id });
                  if (root.closeOnPick ?? true) setOpen(false);
                }}
                className="flex aspect-square items-center justify-center rounded-(--button-radius) outline-none press hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-checked:bg-(--picked) aria-checked:shadow-[inset_0_0_0_1.5px_var(--primary)]"
              >
                <Icon aria-hidden className="size-4" style={value.color ? { color: value.color } : undefined} />
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export {
  ICON_PICKER_CATEGORIES,
  ICON_PICKER_COLORS,
  IconPicker,
  IconPickerColors,
  IconPickerContent,
  IconPickerGrid,
  IconPickerIcon,
  IconPickerSearch,
  IconPickerTrigger,
  useIconPicker,
};
