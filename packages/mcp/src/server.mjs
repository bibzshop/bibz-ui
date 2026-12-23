#!/usr/bin/env node
/**
 * Bibz UI MCP server — read-only, over stdio. It reads the library from the
 * checkout it lives in (or `BIBZ_UI_ROOT`), so it is never out of date and
 * needs no build and no network.
 *
 *   list_categories    shelves and sub-categories with counts, descriptions & examples
 *   browse_category    every component in a shelf (and optional sub-category / effect filter)
 *   search_components  ranked keyword/tag/use-case search with category & effect filters
 *   get_component      description, category, tags, effects, install command, files, props, usage
 *   list_styles        brand & design styles, palettes, presets
 *   get_theme_setup    the setup steps, the rules, the theme axes
 *
 * `.mcp.json`: { "mcpServers": { "bibz": { "command": "node", "args": ["<bibz-ui>/packages/mcp/src/server.mjs"] } } }
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { PRIMITIVES } from "../../../scripts/primitives/index.mjs";
import {
  CATEGORY_DESCRIPTIONS,
  describeItem,
  engineGuide,
  listCategories,
  loadCatalog,
  loadEngine,
  loadTheme,
  PRIMITIVES_GUIDE,
  renderEngine,
  RULES,
  SETUP,
} from "./catalog.mjs";

const root = process.env.BIBZ_UI_ROOT ?? join(dirname(fileURLToPath(import.meta.url)), "../../..");
const catalog = loadCatalog(root);
const text = (value) => ({ content: [{ type: "text", text: value }] });

const STOP = new Set([
  "a",
  "an",
  "and",
  "the",
  "of",
  "for",
  "with",
  "to",
  "in",
  "on",
  "or",
  "is",
  "as",
  "my",
  "from",
  "by",
  "ui",
  "component",
  "components",
  "de",
  "du",
  "des",
  "le",
  "la",
  "les",
  "un",
  "une",
  "pour",
  "avec",
  "et",
  "ou",
]);

/** Words people say (English & French) for things the library names otherwise. */
const ALIASES = {
  // Motion & FX
  animated: "motion",
  animation: "motion",
  animate: "motion",
  animations: "motion",
  background: "backgrounds effects",
  backgrounds: "backgrounds effects",
  backdrop: "backgrounds effects",
  texture: "effects dither",
  effect: "effects",
  effet: "effects",
  effets: "effects",
  fond: "backgrounds effects",
  glass: "liquid-glass effect-surface",
  frosted: "liquid-glass",
  verre: "liquid-glass",
  flou: "liquid-glass",
  grain: "grainient",
  aurora: "mesh-gradient",
  secrecy: "dither-veil privacy",
  secret: "dither-veil env-editor privacy",
  secrets: "dither-veil env-editor privacy",
  mask: "dither-veil privacy",
  masquer: "dither-veil privacy show-more",
  redact: "dither-veil privacy",
  privacy: "dither-veil privacy",

  // Overlays & Feedback
  confirm: "confirm-dialog alert-dialog",
  confirmer: "confirm-dialog alert-dialog",
  delete: "confirm-dialog",
  supprimer: "confirm-dialog",
  modal: "dialog",
  popup: "dialog popover",
  fenetre: "dialog",
  modale: "dialog",
  toast: "sonner",
  snackbar: "sonner",
  alert: "alert sonner",
  alerte: "alert banner sonner",
  notification: "notification-center sonner",
  notifications: "notification-center sonner",
  loader: "spinner loader action-loader",
  loading: "spinner skeleton action-loader",
  empty: "empty dither-empty-state",
  vide: "empty dither-empty-state",
  chargement: "spinner skeleton",
  menu: "dropdown-menu context-menu menubar",
  dropdown: "dropdown-menu select combobox",
  tiroir: "drawer sheet",
  panneau: "sheet drawer",
  walkthrough: "tour",

  // Forms & Inputs
  datepicker: "date-picker calendar",
  date: "date-picker calendar",
  combobox: "combobox command",
  autocomplete: "combobox",
  search: "search-input command",
  recherche: "search-input command",
  palette: "command",
  cmdk: "command",
  upload: "file-upload",
  dropzone: "file-upload",
  telechargement: "file-upload",
  otp: "input-otp auth-otp",
  "2fa": "input-otp auth-otp qr-code",
  mfa: "input-otp auth-otp",
  price: "money-field pricing",
  prix: "money-field pricing",
  tarifs: "pricing",
  currency: "money-field",
  color: "color-picker",
  colour: "color-picker",
  couleur: "color-picker",
  shortcut: "shortcut-recorder kbd",
  hotkey: "shortcut-recorder kbd",
  keybinding: "shortcut-recorder",
  rating: "rating",
  stars: "rating",
  formulaire: "forms",
  formulaires: "forms",
  champ: "forms field input",
  champs: "forms field input",

  // Data, Tables, Grids & Viz
  dnd: "drag sortable kanban",
  dragdrop: "drag sortable kanban",
  grid: "grids data-table media-grid",
  grille: "grids media-grid data-table",
  bento: "media-grid",
  masonry: "media-grid",
  gallery: "media-grid accordion-gallery lightbox flex-carousel",
  galerie: "media-grid accordion-gallery lightbox flex-carousel",
  tableau: "tables data-table table",
  tableaux: "tables data-table table",
  graphique: "charts chart",
  graphiques: "charts chart",
  courbe: "charts chart",
  kpi: "stat-card number-ticker",
  metric: "stat-card chart",
  metrics: "stat-card chart dashboard",
  stats: "stat-card number-ticker",
  sparkline: "micro-chart data-cells",
  uptime: "status-bars",
  heatmap: "activity-heatmap",
  funnel: "sankey-chart",
  roadmap: "gantt gantt-roadmap views-roadmap",
  timeline: "timeline activity-feed gantt changelog-timeline",
  history: "activity-feed changelog-timeline",
  historique: "activity-feed changelog-timeline",
  event: "activity-feed big-calendar",
  events: "activity-feed big-calendar",
  calendrier: "calendars big-calendar calendar",
  planning: "calendars big-calendar calendar-planning gantt",
  board: "boards kanban",
  tache: "kanban task",
  taches: "kanban task",
  commentaire: "comment-thread",
  commentaires: "comment-thread",
  editeur: "editors markdown-editor",
  bulk: "action-bar",
  selection: "action-bar",
  filter: "filter-bar data-table",
  filters: "filter-bar data-table",
  filtre: "filter-bar data-table",
  filtres: "filter-bar data-table",
  truncate: "show-more",
  infinite: "virtual-list",
  virtual: "virtual-list table-virtual",
  ago: "relative-time",
  toc: "table-of-contents",
  sommaire: "table-of-contents",
  mail: "inbox email-composer",
  mails: "inbox email-composer",
  drive: "file-manager",
  landing: "landing-hero landing-features landing-footer",
  vitrine: "landing-hero landing-features landing-footer",
  hero: "landing-hero",
  footer: "landing-footer",
  syntax: "code-block",
  markdown: "markdown-editor message rich-text-viewer",
  json: "json-inspector",
  csv: "csv-import",
  import: "csv-import",
  split: "resizable image-compare",

  // Flow
  workflow: "flow",
  pipeline: "flow",
  diagram: "flow sankey-chart",
  node: "flow-node flow-nodes flow",
  flux: "flow",

  // AI & Agents
  assistant: "chatbot chat",
  bot: "agent-mascot agent-card",
  steps: "run stepper timeline",
  trace: "run activity-thread",
  tool: "tool run",
  running: "run action-loader tool",
  approve: "approval-card",
  approval: "approval-card",
  character: "persona persona-creator",
  persona: "persona persona-creator",
  llm: "model-selector",
  voice: "voice-pill speech-input",
  voix: "voice-pill speech-input",
  dictation: "speech-input voice-pill",
  micro: "speech-input voice-pill",
  terminal: "log-view",
  console: "log-view log-stream",
  journal: "log-view log-stream",
  journaux: "log-stream log-view",
  diff: "diff-viewer",
  code: "code-block",
  fichier: "file-tree file-upload",
  fichiers: "file-tree file-upload",
  folder: "file-tree path-field",

  // Navigation, Layout, Auth, Ops & Product
  carte: "card stat-card poster-card",
  cartes: "card choice-cards",
  onglet: "tabs",
  onglets: "tabs",
  barre: "sidebar mobile-dock progress",
  bouton: "button",
  boutons: "button button-group",
  etiquette: "badge",
  authentification: "auth auth-login auth-shell",
  connexion: "auth auth-login",
  inscription: "auth auth-signup",
  login: "auth-login auth-shell password-input",
  signin: "auth-login auth-shell",
  signup: "auth-signup auth-shell",
  register: "auth auth-signup",
  parametres: "settings settings-page",
  reglages: "settings settings-page",
  billing: "billing pricing table-invoices",
  invoice: "table-invoices billing",
  invoices: "table-invoices billing",
  subscription: "billing pricing",
  plans: "pricing",
  firewall: "ip-allowlist",
  dotenv: "env-editor",
  env: "env-editor",
  apikey: "api-keys",
  cle: "api-keys",
  cles: "api-keys",
  equipe: "team-members",
  membres: "team-members table-users",
  facture: "table-invoices billing",
  factures: "table-invoices billing",
  utilisateurs: "table-users",
  erreur: "error-pages error-boundary",
  404: "error-pages",
  500: "error-pages",
  tinder: "duel",
  versus: "duel",
  voting: "duel",
  swipe: "swipe-actions duel",
  odometer: "number-roll",
  counter: "number-ticker stepper",
};

const normalize = (value) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
/** `running` → `run`, `uploads` → `upload`; a word of three letters is left alone. */
const stem = (word) =>
  word.length < 4 ? word : word.replace(/(ing|ed|es|s)$/, "").replace(/([bdgmnprt])\1$/, "$1") || word;
const wordsOf = (value) =>
  normalize(value)
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !STOP.has(w));
const same = (a, b) => a === b || (Math.min(a.length, b.length) > 3 && (a.startsWith(b) || b.startsWith(a)));

/** The forms of a word to look for, and the items its alias names outright, best first. */
function expandTerm(rawWord) {
  const forms = new Set([stem(rawWord)]);
  const named = [];
  for (const part of (ALIASES[rawWord] ?? ALIASES[stem(rawWord)] ?? "").split(/\s+/).filter(Boolean)) {
    if (catalog.byName.has(part)) named.push(part);
    else for (const word of wordsOf(part)) forms.add(stem(word));
  }
  return { forms: [...forms], named };
}

function matchesCategoryFilter(item, category) {
  if (!category) return true;
  const wanted = normalize(category).trim();
  if (!wanted) return true;
  if (item.group && normalize(item.group) === wanted) return true;
  return (item.categories ?? []).some((c) => normalize(c) === wanted);
}

const indexed = catalog.items.map((item) => ({
  item,
  exact: new Set([item.name, ...item.categories.map(normalize), ...item.tags.map(normalize)]),
  name: wordsOf(item.name).map(stem),
  tags: wordsOf([...item.categories, ...item.tags].join(" ")).map(stem),
  place: wordsOf(`${item.shelf} ${item.group ?? ""}`).map(stem),
  uses: wordsOf(item.useCases.join(" ")).map(stem),
  body: wordsOf(`${item.title} ${item.description}`).map(stem),
}));

/** What one word of the query is worth on an item: its name > a tag > its shelf > a use case > its description. */
function pointsOf(entry, { forms, named }) {
  const rank = named.indexOf(entry.item.name);
  if (rank >= 0) return Math.max(12, 16 - rank);
  const hit = (words) => words.some((w) => forms.some((f) => same(w, f)));
  if (hit(entry.name)) return 12;
  if (forms.some((f) => entry.exact.has(f)) || hit(entry.tags)) return 8;
  if (hit(entry.place)) return 5;
  if (hit(entry.uses)) return 4;
  return hit(entry.body) ? 2 : 0;
}

/**
 * Ranked by how many query words hit, a rare word ("invoice") weighing more than a common
 * one ("page"), then where they hit. What scores far under the best is left out: an agent
 * reads the whole answer.
 */
function search(query, { shelf, category, effectAware } = {}) {
  const words = wordsOf(query);
  const phrase = words.join("-");
  const terms = words.map((word) => {
    const wanted = expandTerm(word);
    const points = indexed.map((entry) => pointsOf(entry, wanted));
    return { points, weight: Math.log(1 + indexed.length / (1 + points.filter(Boolean).length)) };
  });
  const hits = [];
  indexed.forEach(({ item, name, exact }, at) => {
    if (shelf ? item.shelf !== shelf : item.internal) return;
    if (category && !matchesCategoryFilter(item, category)) return;
    if (effectAware !== undefined && item.effectAware !== effectAware) return;
    let score = 0;
    for (const { points, weight } of terms) if (points[at]) score += weight * (10 + points[at]);
    if (!score) return;
    // The query is the item's name, or one of its tags word for word.
    if (item.name === phrase) score *= 1.6;
    else if (exact.has(phrase)) score *= 1.3;
    hits.push({ item, score: score - name.length });
  });
  hits.sort((a, b) => b.score - a.score);
  return hits.filter(({ score }) => score >= hits[0].score * 0.45);
}

function formatHitLine(item, { includeTags = false } = {}) {
  const loc = `${item.shelf}${item.group ? `/${item.group}` : ""}`;
  const fx = item.effectAware ? " [fx]" : "";
  const tags = includeTags && item.tags?.length ? ` (${item.tags.slice(0, 4).join(", ")})` : "";
  return `- ${item.name} [${loc}]${fx}: ${item.description}${tags}`;
}

function suggestCategoriesFor(query) {
  const terms = wordsOf(query).flatMap((word) => expandTerm(word).forms);
  if (!terms.length) return [];
  const cats = listCategories(catalog);
  const scored = [];
  for (const c of cats) {
    const words = wordsOf(`${c.shelf} ${c.group ?? ""} ${c.description} ${c.examples.join(" ")}`).map(stem);
    let hits = 0;
    for (const t of terms) if (words.some((w) => same(w, t))) hits++;
    if (hits > 0) scored.push({ cat: c, hits });
  }
  return scored
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 4)
    .map(({ cat }) => `${cat.shelf}${cat.group ? `/${cat.group}` : ""} (${cat.count})`);
}

const server = new McpServer({ name: "bibz-ui", version: "0.2.0" });

server.registerTool(
  "list_categories",
  {
    description:
      "Start here to explore Bibz UI's taxonomy: lists shelves and sub-categories with item counts, one-line descriptions, and representative component examples. Follow up with browse_category or search_components.",
    inputSchema: {
      shelf: z.enum(catalog.shelves).optional().describe("Optional shelf to inspect in detail."),
    },
  },
  async ({ shelf }) => {
    const entries = listCategories(catalog, shelf);
    if (!entries.length) {
      return text(
        `No categorized components found for shelf "${shelf}". Component shelves: Primitives, Patterns, Templates, Data, Flow, AI, Agents, Motion, Effects.`,
      );
    }
    const byShelf = new Map();
    for (const entry of entries) {
      if (!byShelf.has(entry.shelf)) byShelf.set(entry.shelf, []);
      byShelf.get(entry.shelf).push(entry);
    }
    const out = [
      "# Bibz UI Categories",
      "",
      "Call `browse_category(shelf, category?)` to list every item in a category, or `search_components(query)` to search across all shelves.",
    ];
    for (const [shelfName, groups] of byShelf) {
      const total = groups.reduce((n, g) => n + g.count, 0);
      out.push("", `## ${shelfName} (${total})`);
      if (CATEGORY_DESCRIPTIONS[shelfName]) out.push(CATEGORY_DESCRIPTIONS[shelfName]);
      for (const g of groups) {
        const label = g.group ? `\`${g.group}\`` : "`all`";
        const ex = g.examples.map((n) => `\`${n}\``).join(", ");
        out.push(`- ${label} (${g.count}): ${g.description} — e.g. ${ex}`);
      }
    }
    return text(out.join("\n"));
  },
);

server.registerTool(
  "browse_category",
  {
    description:
      'List every Bibz UI component in a shelf and optional sub-category (e.g. shelf="Data", category="tables" or shelf="Templates", category="ops"). Shows tags and [fx] badge for effect-aware components.',
    inputSchema: {
      shelf: z.enum(catalog.shelves).describe('Shelf name, e.g. "Primitives", "Data", "Templates", "AI", "Effects".'),
      category: z
        .string()
        .optional()
        .describe('Optional sub-category / group within the shelf, e.g. "forms", "tables", "grids", "ops", "chat".'),
      effectAware: z
        .boolean()
        .optional()
        .describe("When true, only return components that support the `effect` prop / global `data-effect`."),
    },
  },
  async ({ shelf, category, effectAware }) => {
    const shelfItems = catalog.items.filter((i) => i.shelf === shelf && (shelf === "Internal" || !i.internal));
    const filtered = shelfItems.filter((i) => {
      if (category && !matchesCategoryFilter(i, category)) return false;
      if (effectAware !== undefined && i.effectAware !== effectAware) return false;
      return true;
    });

    if (!filtered.length) {
      const validGroups = [...new Set(shelfItems.map((i) => i.group).filter(Boolean))];
      const hint = validGroups.length ? ` Available categories in ${shelf}: ${validGroups.join(", ")}.` : "";
      return text(
        `No items match shelf="${shelf}"${category ? `, category="${category}"` : ""}${effectAware !== undefined ? `, effectAware=${effectAware}` : ""}.${hint}`,
      );
    }

    const heading = category ? `${shelf} / ${category}` : shelf;
    const desc = (category && CATEGORY_DESCRIPTIONS[`${shelf}/${category}`]) || CATEGORY_DESCRIPTIONS[shelf];
    const out = [`## ${heading} (${filtered.length})`];
    if (desc) out.push(desc);
    out.push("");
    for (const item of filtered) {
      out.push(formatHitLine(item, { includeTags: true }));
    }
    out.push("", "Install: npx shadcn@latest add @bibz/<name> -y -o  |  Details: call `get_component(name)`");
    return text(out.join("\n"));
  },
);

server.registerTool(
  "search_components",
  {
    description:
      'Find Bibz UI components by need, tag, or use-case ("kanban", "animated text", "date picker", "secret mask", "tableau"). Supports shelf, category, and effectAware filters. Then call get_component.',
    inputSchema: {
      query: z.string().describe("One to four words describing the UI need (English or French)."),
      shelf: z.enum(catalog.shelves).optional().describe("Restrict to one shelf."),
      category: z
        .string()
        .optional()
        .describe('Restrict to a sub-category/group (e.g. "tables", "forms", "ops", "chat", "backgrounds").'),
      effectAware: z
        .boolean()
        .optional()
        .describe("When true, restrict to components supporting `effect` / `data-effect`."),
      limit: z.number().int().min(1).max(40).optional().describe("Default 8."),
    },
  },
  async ({ query, shelf, category, effectAware, limit = 8 }) => {
    const hits = search(query, { shelf, category, effectAware });
    if (!hits.length) {
      const suggested = suggestCategoriesFor(query);
      const suggestLine = suggested.length ? ` Closest categories: ${suggested.join(", ")}.` : "";
      return text(
        `Nothing matches "${query}".${suggestLine} Try \`list_categories\` or broaden your query. Shelves: ${catalog.shelves.join(", ")}.`,
      );
    }
    const lines = hits.slice(0, limit).map(({ item }) => formatHitLine(item));
    const more =
      hits.length > limit ? `\n(${hits.length - limit} more: raise limit or narrow with shelf/category)` : "";

    const catCounts = new Map();
    for (const { item } of hits) {
      const key = `${item.shelf}${item.group ? `/${item.group}` : ""}`;
      catCounts.set(key, (catCounts.get(key) ?? 0) + 1);
    }
    const catLine =
      catCounts.size > 1
        ? `\nCategories: ${[...catCounts.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 4)
            .map(([k, n]) => `${k} (${n})`)
            .join(", ")} (\`browse_category\` lists one whole).`
        : "";

    return text(`${lines.join("\n")}${more}${catLine}\n\nInstall: npx shadcn@latest add @bibz/<name> -y -o`);
  },
);

server.registerTool(
  "get_component",
  {
    description:
      "One Bibz UI item: description, category, tags, effect support, install command, where its files land, what it brings, its header documentation, props table and a usage snippet (imports as in a project).",
    inputSchema: {
      name: z.string().describe('The item name, e.g. "kanban" (with or without "@bibz/").'),
      primitives: z
        .enum(PRIMITIVES.map((p) => p.id))
        .optional()
        .describe("The headless library the project uses: radix (default), base-ui or ui-sdk. See get_theme_setup."),
    },
  },
  async ({ name, primitives }) => {
    const wanted = name.replace(/^@bibz\//, "").trim();
    const item = catalog.resolve(wanted);
    if (item)
      return text(
        `${item.name === wanted ? "" : `"${wanted}" is part of ${item.name} now.\n\n`}${describeItem(catalog, item, { primitives })}`,
      );
    const near = search(name)
      .slice(0, 5)
      .map((h) => h.item.name);
    return { ...text(`No item named "${name}".${near.length ? ` Close: ${near.join(", ")}.` : ""}`), isError: true };
  },
);

server.registerTool(
  "list_styles",
  {
    description:
      "The brand and design styles (with what each proposes for palette, icons and fonts), the palettes and the ready-made presets.",
  },
  async () => {
    const { styles, palettes, presets } = await loadTheme(root);
    const formatStyle = (s) => {
      const d = s.defaults;
      const wears = [
        d.palette && `palette ${d.palette}`,
        d.icons && `${d.icons.set} icons`,
        d.fonts && `fonts ${d.fonts.body}/${d.fonts.display}/${d.fonts.code}`,
      ];
      return `- ${s.id} (@bibz/style-${s.id}): ${s.description}${wears.some(Boolean) ? ` Proposes: ${wears.filter(Boolean).join(", ")}.` : ""}`;
    };
    const brandStyles = styles.filter((s) => s.kind === "brand");
    const designStyles = styles.filter((s) => s.kind !== "brand");
    const styleLines = ["## Styles — `withStyle(theme, id)`"];
    if (brandStyles.length) {
      styleLines.push("", "### Brand styles", ...brandStyles.map(formatStyle));
    }
    if (designStyles.length) {
      styleLines.push("", "### Design styles", ...designStyles.map(formatStyle));
    }

    return text(
      [
        ...styleLines,
        "",
        "## Palettes — `theme.palette`",
        ...palettes.map((p) => `- ${p.id}: ${p.description}`),
        "",
        "## Presets — `@bibz/preset-<id>`",
        ...presets.map((p) => `- ${p.id}: ${p.skin} style, ${p.palette} palette, ${p.icons.set} icons, ${p.mode} mode`),
      ].join("\n"),
    );
  },
);

server.registerTool(
  "get_theme_engine",
  {
    description:
      "To build or edit a theme: the layers (style, tweaks, material, animation, atmosphere), a Theme JSON example, the component contract, then every id an agent may write: materials with their params (range, default), reveals, animation presets, backdrops, atmosphere finishes, shadows.",
  },
  async () => text([engineGuide(root), "", "# Ids", "", renderEngine(await loadEngine(root))].join("\n")),
);

server.registerTool(
  "get_theme_setup",
  {
    description:
      "How to set a project up with Bibz UI (registry, theme, stylesheet, provider), how to pick the headless library (Radix, Base UI, UI SDK), the three rules, and the theme axes.",
  },
  async () =>
    text(
      [
        "## Setup",
        SETUP,
        "",
        "## Primitive libraries",
        PRIMITIVES_GUIDE,
        "",
        "## Rules",
        RULES,
        "",
        "## Theme layers (`Theme` in @/lib/theme; `useTheme()` → { theme, setTheme }); material, animation, atmosphere and tweaks: see get_theme_engine",
        "- style: `skin` — see list_styles; each needs `@bibz/style-<id>` and its CSS import (`./styles/bibz/skins/<id>.css`).",
        "- effect: `effect` — auto | none | glass | dither | afterglow | grainient | shimmer | dot (sets `data-effect` for effect-aware components).",
        '- colours: `palette` (+ `hue`, `chroma` when "custom"), `mode` light | dark | system.',
        "- icons: `icons.set` lucide | tabler | phosphor | hugeicons | remix, `icons.stroke` light | regular | bold. Non-Lucide sets: `@bibz/icons-all`, then `<ThemeProvider iconSets={allIconSets}>`.",
        '- fonts: `fonts.body|display|code` — "style" or a font id (`@bibz/font-<id>`, import its package once).',
      ].join("\n"),
    ),
);

await server.connect(new StdioServerTransport());
