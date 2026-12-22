/**
 * The filter bar's model, free of React: which operators a field type has, what a
 * condition says in words, and `filterItems` to run the conditions on an array.
 * Use it on its own to filter on a server from the same `FilterCondition[]`.
 */
import type * as React from "react";

export type FilterFieldType = "text" | "number" | "date" | "select" | "boolean";

export type FilterOperator =
  | "contains"
  | "not_contains"
  | "is"
  | "is_not"
  | "any_of"
  | "none_of"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "between"
  | "before"
  | "after"
  | "empty"
  | "not_empty";

/**
 * By operator: text and `is` on a text field take a string, numbers a number, dates
 * `"YYYY-MM-DD"`, `any_of` / `none_of` a `string[]`, `between` a pair, `empty` nothing.
 */
export type FilterValue = string | number | boolean | readonly string[] | readonly [number, number] | null;

export interface FilterOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
}

export interface FilterField<T = unknown> {
  id: string;
  label: string;
  type: FilterFieldType;
  icon?: React.ReactNode;
  /** The choices of a `select` field. */
  options?: readonly FilterOption[];
  /** The operators offered, the first one by default. Default: all those of the type. */
  operators?: readonly FilterOperator[];
  /** Written after a number: `€`, `ms`. */
  unit?: string;
  placeholder?: string;
  /** What `filterItems` reads. Default: `item[field.id]`. */
  getValue?: (item: T) => unknown;
}

export interface FilterCondition {
  id: string;
  field: string;
  operator: FilterOperator;
  value: FilterValue;
}

export const FILTER_OPERATORS: Readonly<Record<FilterFieldType, readonly FilterOperator[]>> = {
  text: ["contains", "not_contains", "is", "is_not", "empty", "not_empty"],
  number: ["is", "is_not", "gt", "gte", "lt", "lte", "between", "empty", "not_empty"],
  date: ["is", "before", "after", "between", "empty", "not_empty"],
  select: ["any_of", "none_of", "empty", "not_empty"],
  boolean: ["is"],
};

export interface FilterBarLabels {
  bar: string;
  add: string;
  clear: string;
  search: string;
  noField: string;
  noOption: string;
  choose: string;
  apply: string;
  back: string;
  yes: string;
  no: string;
  from: string;
  to: string;
  and: string;
  operatorOf: (field: string) => string;
  valueOf: (field: string) => string;
  remove: (condition: string) => string;
  added: (condition: string) => string;
  removed: (condition: string) => string;
  cleared: string;
  views: string;
  allItems: string;
  unsaved: string;
  saveView: string;
  viewName: string;
  save: string;
  /** `any_of` and `none_of` read `[one value, several]`. */
  operators: Readonly<Record<FilterOperator, string | readonly [string, string]>>;
}

export const FILTER_BAR_LABELS: FilterBarLabels = {
  bar: "Filters",
  add: "Filter",
  clear: "Clear",
  search: "Filter by…",
  noField: "No such field",
  noOption: "No match",
  choose: "Choose…",
  apply: "Apply",
  back: "All fields",
  yes: "Yes",
  no: "No",
  from: "From",
  to: "To",
  and: "and",
  operatorOf: (field) => `${field} operator`,
  valueOf: (field) => `${field} value`,
  remove: (condition) => `Remove filter: ${condition}`,
  added: (condition) => `Filter added: ${condition}`,
  removed: (condition) => `Filter removed: ${condition}`,
  cleared: "All filters removed",
  views: "Saved views",
  allItems: "All items",
  unsaved: "Unsaved view",
  saveView: "Save view",
  viewName: "View name",
  save: "Save",
  operators: {
    contains: "contains",
    not_contains: "does not contain",
    is: "is",
    is_not: "is not",
    any_of: ["is", "is any of"],
    none_of: ["is not", "is none of"],
    gt: "is over",
    gte: "is at least",
    lt: "is under",
    lte: "is at most",
    between: "is between",
    before: "is before",
    after: "is after",
    empty: "is empty",
    not_empty: "is not empty",
  },
};

export const takesNoValue = (operator: FilterOperator) => operator === "empty" || operator === "not_empty";

/** False while a value is still to choose: such a condition filters nothing. */
export function isFilterComplete({ operator, value }: FilterCondition): boolean {
  if (takesNoValue(operator)) return true;
  if (Array.isArray(value)) return operator === "between" ? value.length === 2 : value.length > 0;
  return value !== null && value !== "";
}

/** The same value under another operator, or `null` when it no longer fits. */
export function valueForOperator(value: FilterValue, from: FilterOperator, to: FilterOperator): FilterValue {
  if (takesNoValue(to)) return null;
  if (to === "between") return from === "between" ? value : null;
  if (from === "between") return Array.isArray(value) ? (value[0] ?? null) : null;
  return value;
}

export function operatorLabel(operator: FilterOperator, value: FilterValue, labels: FilterBarLabels): string {
  const label = labels.operators[operator];
  return typeof label === "string" ? label : label[Array.isArray(value) && value.length > 1 ? 1 : 0];
}

const DAY = /^(\d{4})-(\d{2})-(\d{2})/;

/** `"YYYY-MM-DD"` → that day at midnight, local time (`new Date(string)` would read UTC). */
export function parseDay(day: unknown): Date | undefined {
  const m = typeof day === "string" ? DAY.exec(day) : null;
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : undefined;
}

export function toDay(date: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export function formatFilterValue(
  field: FilterField<never> | FilterField,
  { operator, value }: Pick<FilterCondition, "operator" | "value">,
  labels: FilterBarLabels = FILTER_BAR_LABELS,
  locale = "en-US",
): string {
  if (takesNoValue(operator)) return "";
  if (value === null || value === "" || (Array.isArray(value) && !value.length)) return labels.choose;
  const one = (v: unknown): string => {
    if (field.type === "boolean") return v === true ? labels.yes : labels.no;
    if (field.type === "select") return field.options?.find((o) => o.value === v)?.label ?? String(v);
    if (field.type === "date")
      return parseDay(v)?.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }) ?? String(v);
    if (field.type === "number") {
      const n = Number(v).toLocaleString(locale);
      return field.unit ? `${n} ${field.unit}` : n;
    }
    return String(v);
  };
  if (!Array.isArray(value)) return one(value);
  if (operator === "between") return `${one(value[0])} ${labels.and} ${one(value[1])}`;
  return value.length > 2 ? `${one(value[0])}, ${one(value[1])} +${value.length - 2}` : value.map(one).join(", ");
}

/** The whole condition in words: "Status is any of Open, Paused". */
export function describeCondition(
  field: FilterField<never> | FilterField,
  condition: Pick<FilterCondition, "operator" | "value">,
  labels: FilterBarLabels = FILTER_BAR_LABELS,
  locale?: string,
): string {
  const operator = operatorLabel(condition.operator, condition.value, labels);
  return `${field.label} ${operator} ${formatFilterValue(field, condition, labels, locale)}`.trim();
}

const isEmpty = (v: unknown) => v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length);

function matches(raw: unknown, type: FilterFieldType, { operator, value }: FilterCondition): boolean {
  if (operator === "empty") return isEmpty(raw);
  if (operator === "not_empty") return !isEmpty(raw);
  if (type === "select") {
    const own = (Array.isArray(raw) ? raw : isEmpty(raw) ? [] : [raw]).map(String);
    const hit = (value as readonly string[]).some((v) => own.includes(v));
    return operator === "none_of" ? !hit : hit;
  }
  if (type === "boolean") return Boolean(raw) === value;
  if (type === "text") {
    const own = String(raw ?? "").toLowerCase();
    const wanted = String(value).toLowerCase();
    if (operator === "contains") return own.includes(wanted);
    if (operator === "not_contains") return !own.includes(wanted);
    return operator === "is_not" ? own !== wanted : own === wanted;
  }
  if (isEmpty(raw)) return operator === "is_not";
  // Days compare as text: "YYYY-MM-DD" sorts like the dates themselves.
  const day = type === "date";
  const read = (v: unknown) => (day ? (v instanceof Date ? toDay(v) : String(v).slice(0, 10)) : Number(v));
  const own = read(raw);
  if (operator === "between") {
    const [low, high] = (value as readonly (string | number)[]).map(read).sort((a, b) => (a < b ? -1 : 1));
    return low !== undefined && high !== undefined && own >= low && own <= high;
  }
  const wanted = read(value);
  switch (operator) {
    case "gt":
    case "after":
      return own > wanted;
    case "lt":
    case "before":
      return own < wanted;
    case "gte":
      return own >= wanted;
    case "lte":
      return own <= wanted;
    case "is_not":
      return own !== wanted;
    default:
      return own === wanted;
  }
}

/** The items that meet every complete condition. */
export function filterItems<T>(
  items: readonly T[],
  conditions: readonly FilterCondition[],
  fields: readonly FilterField<T>[],
): T[] {
  const active = conditions.flatMap((condition) => {
    const field = fields.find((f) => f.id === condition.field);
    return field && isFilterComplete(condition) ? [{ condition, field }] : [];
  });
  return items.filter((item) =>
    active.every(({ condition, field }) =>
      matches(
        field.getValue ? field.getValue(item) : (item as Record<string, unknown>)[field.id],
        field.type,
        condition,
      ),
    ),
  );
}

/** Same conditions, whatever their ids. */
export function sameFilters(a: readonly FilterCondition[], b: readonly FilterCondition[]): boolean {
  const key = (list: readonly FilterCondition[]) => JSON.stringify(list.map((c) => [c.field, c.operator, c.value]));
  return a.length === b.length && key(a) === key(b);
}

let serial = 0;
export const createFilterId = () => `f${Date.now().toString(36)}${(serial++).toString(36)}`;
