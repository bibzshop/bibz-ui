/**
 * Dashboard widgets as data: a widget declares a `kind` and the renderer of that
 * kind draws its payload. Tones are meanings, never colours — the renderer maps
 * them onto the style's status roles.
 */

export const WIDGET_KINDS = ["stat", "list", "progress", "chart", "heatmap", "timeline", "spotlight"] as const;
export type WidgetKind = (typeof WIDGET_KINDS)[number];

/** Default grid span: sm = a quarter row, md = half, lg = the whole row. */
export type WidgetSize = "sm" | "md" | "lg";

export type WidgetTone = "default" | "success" | "warning" | "info" | "destructive";

export type WidgetNumberFormat = "int" | "currency" | "percent" | "duration";

interface WidgetPayloadBase {
  /** Phrase shown when there is nothing to show. */
  readonly empty?: string;
}

export interface StatItem {
  readonly label: string;
  readonly value: number;
  readonly format?: WidgetNumberFormat;
  /** ISO 4217, with `format: "currency"`. */
  readonly currency?: string;
  /** Digits after the point. Default: what the format needs (none for a percent). */
  readonly decimals?: number;
  readonly tone?: WidgetTone;
  readonly hint?: string;
  readonly href?: string;
  /** Recent values, oldest first (≤ 31) — a sparkline under the number. */
  readonly trend?: readonly number[];
  /** Change vs the previous period, in percent (signed) — an arrow chip. */
  readonly delta?: number;
  /** A drop is good news (errors, latency, churn): the chip's colours swap. */
  readonly lowerIsBetter?: boolean;
}
export interface StatData extends WidgetPayloadBase {
  readonly items: readonly StatItem[];
}

export interface ListItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly meta?: string;
  readonly tone?: WidgetTone;
  readonly href?: string;
  readonly image?: string;
  /** ISO datetime, rendered relative. */
  readonly at?: string;
}
export interface ListData extends WidgetPayloadBase {
  readonly items: readonly ListItem[];
  /** The full count when `items` is a cut. */
  readonly total?: number;
}

/** One part of a progress bar: who made how much of `value`. */
export interface ProgressItemSegment {
  readonly label: string;
  readonly value: number;
  readonly tone?: WidgetTone;
}
export interface ProgressItem {
  readonly label: string;
  readonly value: number;
  readonly max: number;
  readonly format?: WidgetNumberFormat;
  readonly currency?: string;
  /** Digits after the point. Default: what the format needs (none for a percent). */
  readonly decimals?: number;
  readonly tone?: WidgetTone;
  readonly hint?: string;
  /** The bar split into parts (≤ 4) summing to `value`. Bars only. */
  readonly segments?: readonly ProgressItemSegment[];
}
export interface ProgressData extends WidgetPayloadBase {
  readonly items: readonly ProgressItem[];
  /** `ring` = concentric rings (≤ 3 items read best); default bars. */
  readonly display?: "bar" | "ring";
  /** Short facts printed under the bars. */
  readonly legend?: readonly string[];
}

export interface ChartSeries {
  readonly label: string;
  readonly values: readonly number[];
}
export interface ChartData extends WidgetPayloadBase {
  /** `donut` reads `series[0]` against the `x` labels. */
  readonly type: "bar" | "line" | "area" | "donut";
  readonly x: readonly string[];
  readonly series: readonly ChartSeries[];
  readonly format?: WidgetNumberFormat;
  readonly currency?: string;
  /** `categorical` = one colour per series from `--cat-*`; else sequential `--chart-*`. */
  readonly palette?: "sequential" | "categorical";
}

export interface HeatmapDay {
  /** `YYYY-MM-DD`. */
  readonly date: string;
  readonly value: number;
}
export interface HeatmapData extends WidgetPayloadBase {
  readonly days: readonly HeatmapDay[];
  /** What one unit is ("tasks", "notes"). */
  readonly unit: string;
  readonly legend?: readonly string[];
}

export interface TimelineBlock {
  readonly id: string;
  readonly start: string;
  readonly end: string;
  readonly title: string;
  readonly tone?: WidgetTone;
  readonly href?: string;
}
export interface TimelineData extends WidgetPayloadBase {
  readonly from: string;
  readonly to: string;
  readonly now?: string;
  readonly blocks: readonly TimelineBlock[];
  /** Hatch the free time between blocks. */
  readonly gaps?: boolean;
  /** A line under the strip ("Tomorrow: 9:00 Stand-up"). */
  readonly kicker?: string;
}

export interface SpotlightAction {
  readonly label: string;
  readonly href: string;
}
export interface SpotlightData extends WidgetPayloadBase {
  readonly title: string;
  readonly kicker?: string;
  readonly body?: string;
  readonly image?: string;
  /** Render `body` as a quotation. */
  readonly quote?: boolean;
  readonly href?: string;
  readonly actions?: readonly SpotlightAction[];
}

export interface WidgetDataByKind {
  readonly stat: StatData;
  readonly list: ListData;
  readonly progress: ProgressData;
  readonly chart: ChartData;
  readonly heatmap: HeatmapData;
  readonly timeline: TimelineData;
  readonly spotlight: SpotlightData;
}
export type WidgetData = WidgetDataByKind[WidgetKind];

/** One tile of the dashboard. `kind: "custom"` renders the tile's `children`. */
export interface DashboardWidget {
  readonly key: string;
  readonly title: string;
  /** A short line under the title ("Last 7 days"). */
  readonly description?: string;
  readonly kind: WidgetKind | "custom";
  readonly size: WidgetSize;
  /** Default height in grid rows (56 px each); default by kind (3 to 5). */
  readonly rows?: number;
  /** "Open" link on the tile header. */
  readonly href?: string;
  /** Any CSS colour for the tile's accent; default the primary. */
  readonly accent?: string;
  readonly hidden?: boolean;
}

export const DASHBOARD_BREAKPOINTS = ["lg", "md", "sm", "xs"] as const;
export type DashboardBreakpoint = (typeof DASHBOARD_BREAKPOINTS)[number];

/** One tile's place on the grid, in grid units (react-grid-layout's `{ i, x, y, w, h }`). */
export interface DashboardGridItem {
  /** The widget key. */
  readonly i: string;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** Placements per breakpoint; a widget absent from one gets an auto spot there. */
export type DashboardGridLayout = {
  readonly [B in DashboardBreakpoint]?: readonly DashboardGridItem[] | undefined;
};
