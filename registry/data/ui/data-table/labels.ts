import * as React from "react";

/** Every string the data table shows, in English by default. Pass `labels` to translate. */
export interface DataTableLabels {
  search: string;
  empty: string;
  noMatch: string;
  noMatchHint: string;
  clearFilters: string;
  errorTitle: string;
  retry: string;
  details: string;
  selected: (count: number) => string;
  delete: string;
  clearSelection: string;
  selectAll: string;
  selectRow: string;
  clearFilter: (column: string) => string;
  rows: (count: number) => string;
  rowsPerPage: string;
  page: (page: number, of: number) => string;
  /** The rows shown, beside the pager. */
  range: (from: number, to: number, total: number) => string;
  previousPage: string;
  nextPage: string;
  colorRows: string;
  colorBy: (column: string) => string;
  colorRowsBy: string;
  /** The profile's own `rowColor` rule. */
  colorAuto: string;
  colorNone: string;
  columns: string;
  toggleColumns: string;
  clickToEdit: string;
  /** A cell whose `onUpdate` threw; its value went back. */
  saveFailed: string;
  clearSearch: string;
  yes: string;
  no: string;
  emptyCell: string;
  resizeColumn: (column: string) => string;
  moveColumn: (column: string) => string;
  loading: string;
  actions: string;
  clearAll: string;
  searchChip: string;
  noOptions: string;
  min: string;
  max: string;
  from: string;
  to: string;
  contains: string;
  apply: string;
  reset: string;
  showColumn: (column: string) => string;
  moveUp: (column: string) => string;
  moveDown: (column: string) => string;
  density: string;
  densities: { compact: string; comfortable: string };
  views: string;
  allRows: string;
  saveView: string;
  viewName: string;
  updateView: (name: string) => string;
  deleteView: (name: string) => string;
  modified: string;
  expandAll: string;
  collapseAll: string;
  expandRow: string;
  collapseRow: string;
}

export const DATA_TABLE_LABELS: DataTableLabels = {
  search: "Search…",
  empty: "No results.",
  noMatch: "Nothing matches",
  noMatchHint: "Try another search or clear the filters.",
  clearFilters: "Clear filters",
  errorTitle: "Couldn't load this table",
  retry: "Retry",
  details: "Details",
  selected: (n) => `${n} selected`,
  delete: "Delete",
  clearSelection: "Clear selection",
  selectAll: "Select all",
  selectRow: "Select row",
  clearFilter: (c) => `Clear ${c} filter`,
  rows: (n) => `${n.toLocaleString("en")} row${n === 1 ? "" : "s"}`,
  rowsPerPage: "Rows per page",
  page: (p, of) => `Page ${p} of ${of}`,
  range: (from, to, total) =>
    `${from.toLocaleString("en")}–${to.toLocaleString("en")} of ${total.toLocaleString("en")}`,
  previousPage: "Previous page",
  nextPage: "Next page",
  colorRows: "Color rows",
  colorBy: (c) => `Color: ${c}`,
  colorRowsBy: "Color rows by",
  colorAuto: "Default",
  colorNone: "None",
  columns: "Columns",
  toggleColumns: "Toggle columns",
  clickToEdit: "Click to edit",
  saveFailed: "Not saved, try again",
  clearSearch: "Clear search",
  yes: "Yes",
  no: "No",
  emptyCell: "Empty",
  resizeColumn: (c) => `Resize ${c}`,
  moveColumn: (c) => `Move ${c}`,
  loading: "Loading",
  actions: "Actions",
  clearAll: "Clear all",
  searchChip: "Search",
  noOptions: "No options",
  min: "Min",
  max: "Max",
  from: "From",
  to: "To",
  contains: "Contains…",
  apply: "Apply",
  reset: "Reset",
  showColumn: (c) => `Show ${c}`,
  moveUp: (c) => `Move ${c} up`,
  moveDown: (c) => `Move ${c} down`,
  density: "Density",
  densities: { compact: "Compact", comfortable: "Comfortable" },
  views: "Views",
  allRows: "All rows",
  saveView: "Save view",
  viewName: "View name",
  updateView: (n) => `Update "${n}"`,
  deleteView: (n) => `Delete view ${n}`,
  modified: "Modified",
  expandAll: "Expand all",
  collapseAll: "Collapse all",
  expandRow: "Expand row",
  collapseRow: "Collapse row",
};

export const DataTableLabelsContext = React.createContext<DataTableLabels>(DATA_TABLE_LABELS);

export const useDataTableLabels = (): DataTableLabels => React.useContext(DataTableLabelsContext);

/** The locale dates and numbers are written in; `undefined` = the reader's own. */
export const DataTableLocaleContext = React.createContext<string | undefined>(undefined);

export const useDataTableLocale = (): string | undefined => React.useContext(DataTableLocaleContext);
