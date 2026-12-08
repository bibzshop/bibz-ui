/**
 * The data table's profile: one plain object describing the columns (type,
 * label, sort, filter, search, edit…), shareable with a server that derives its
 * query allowlist from the same keys. `defineGrid` only adds inference.
 */

/** Cell data type: picks the renderer and the inline editor. */
export type GridDataType = "text" | "number" | "date" | "boolean" | "enum" | "image" | "graph";

/** Semantic colour name. Resolved to theme tokens by the table, never a raw colour. */
export type GridColor = "violet" | "blue" | "green" | "amber" | "red" | "grey" | "sky";

export interface GridEnumOption {
  readonly value: string;
  readonly label: string;
  readonly color?: GridColor;
}

interface GridColumnBase {
  readonly label: string;
  readonly sort?: boolean;
  readonly filter?: boolean;
  readonly search?: boolean;
  readonly edit?: boolean;
  /** Hidden by default; still user-toggleable unless `hideable: false`. */
  readonly hidden?: boolean;
  readonly hideable?: boolean;
  /** No resize, pinned left. */
  readonly locked?: boolean;
  readonly width?: number;
  readonly align?: "left" | "center" | "right";
}

/** Discriminated on `type`: an enum column cannot compile without options. */
export type GridColumn =
  | (GridColumnBase & { type: "enum"; options: readonly GridEnumOption[] })
  | (GridColumnBase & { type: "date"; format?: string | ((date: Date) => string) })
  | (GridColumnBase & { type: "number"; precision?: number; unit?: string })
  | (GridColumnBase & { type: "text" | "boolean" | "image" | "graph" });

export interface GridProfile<TRow = unknown> {
  /** Stable id, handed back with persisted state. */
  readonly id: string;
  /** Column keys are the row fields (and the allowlist a server may derive). */
  readonly columns: Readonly<Record<string, GridColumn>>;
  readonly ops?: { readonly create?: boolean; readonly update?: boolean; readonly delete?: boolean };
  readonly defaultSort?: { readonly id: string; readonly desc: boolean };
  readonly pageSize?: number;
  /** "compact" = tight 32px rows. */
  readonly density?: "compact" | "comfortable";
  /** Conditional row tint. */
  readonly rowColor?: (row: TRow) => GridColor | null;
  /** @internal binds TRow for inference; never read at runtime. */
  readonly __row?: TRow;
}

/** Identity factory: inference and a stable authoring surface. */
export const defineGrid = <TRow>(profile: GridProfile<TRow>): GridProfile<TRow> => profile;

/** What a server-mode table asks for. */
export interface GridQuery {
  readonly search: string;
  readonly sort: { readonly id: string; readonly desc: boolean } | null;
  readonly filters: Readonly<Record<string, string>>;
  readonly page: number;
  readonly pageSize: number;
}

/** One page of a server-mode answer. */
export interface Paginated<T> {
  readonly rows: T[];
  readonly total: number;
}

/** The layout a user changes, handed out for the caller to persist. */
export interface DataTableState {
  /** Column widths in px, by column id. */
  readonly widths: Readonly<Record<string, number>>;
  /** Column ids the user hid or showed, `false` = hidden. */
  readonly visibility: Readonly<Record<string, boolean>>;
  /** The enum column rows are tinted by; "" = the profile's own rule. */
  readonly colorColumn: string;
  /** Column ids in the user's order (`reorderableColumns`); empty = the profile's. */
  readonly order?: readonly string[];
}

/** GridQuery → flat query-string record: search, page, pageSize, sort=<id>.<dir>, filter.<id>=<v>. */
export const gridQueryToParams = (q: GridQuery): Record<string, string> => {
  const out: Record<string, string> = { page: String(q.page), pageSize: String(q.pageSize) };
  if (q.search) out.search = q.search;
  if (q.sort) out.sort = `${q.sort.id}.${q.sort.desc ? "desc" : "asc"}`;
  for (const [k, v] of Object.entries(q.filters)) if (v !== "") out[`filter.${k}`] = v;
  return out;
};
