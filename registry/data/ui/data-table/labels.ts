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
  previousPage: string;
  nextPage: string;
  colorRows: string;
  colorBy: (column: string) => string;
  colorRowsBy: string;
  colorAuto: string;
  columns: string;
  toggleColumns: string;
  clickToEdit: string;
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
  previousPage: "Previous page",
  nextPage: "Next page",
  colorRows: "Color rows",
  colorBy: (c) => `Color: ${c}`,
  colorRowsBy: "Color rows by",
  colorAuto: "Auto / Default",
  columns: "Columns",
  toggleColumns: "Toggle columns",
  clickToEdit: "Click to edit",
};

export const DataTableLabelsContext = React.createContext<DataTableLabels>(DATA_TABLE_LABELS);

export const useDataTableLabels = (): DataTableLabels => React.useContext(DataTableLabelsContext);
