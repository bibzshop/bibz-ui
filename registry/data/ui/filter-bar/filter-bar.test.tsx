import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FilterBar, type FilterCondition, type FilterField, filterItems } from "./filter-bar";
import { describeCondition, valueForOperator } from "./filter-model";

interface Row {
  id: number;
  name: string;
  tags: string[];
  price: number | null;
  day: string | Date;
  open: boolean;
}

const ROWS: Row[] = [
  { id: 1, name: "Blue lamp", tags: ["light"], price: 40, day: "2026-12-01", open: true },
  { id: 2, name: "Oak table", tags: ["wood", "large"], price: 320, day: new Date(2026, 11, 15), open: false },
  { id: 3, name: "Red lamp", tags: [], price: null, day: "2027-01-03", open: true },
];
const FIELDS: FilterField<Row>[] = [
  { id: "name", label: "Name", type: "text" },
  {
    id: "tags",
    label: "Tags",
    type: "select",
    options: [
      { value: "light", label: "Light" },
      { value: "wood", label: "Wood" },
    ],
  },
  { id: "price", label: "Price", type: "number", unit: "€" },
  { id: "day", label: "Day", type: "date" },
  { id: "open", label: "Open", type: "boolean" },
];
const cond = (field: string, operator: FilterCondition["operator"], value: FilterCondition["value"]) =>
  ({ id: `${field}-${operator}`, field, operator, value }) satisfies FilterCondition;
const ids = (...filters: FilterCondition[]) => filterItems(ROWS, filters, FIELDS).map((r) => r.id);

describe("filterItems", () => {
  it("reads every field type", () => {
    expect(ids(cond("name", "contains", "LAMP"))).toEqual([1, 3]);
    expect(ids(cond("tags", "any_of", ["wood", "light"]))).toEqual([1, 2]);
    expect(ids(cond("tags", "none_of", ["wood"]))).toEqual([1, 3]);
    expect(ids(cond("price", "between", [500, 40]))).toEqual([1, 2]);
    expect(ids(cond("price", "empty", null))).toEqual([3]);
    expect(ids(cond("day", "between", ["2026-12-01", "2026-12-31"]))).toEqual([1, 2]);
    expect(ids(cond("day", "is", "2026-12-15"))).toEqual([2]);
    expect(ids(cond("open", "is", false))).toEqual([2]);
  });

  it("meets every condition, and skips the ones without a value or a field", () => {
    expect(ids(cond("name", "contains", "lamp"), cond("price", "lte", 40))).toEqual([1]);
    expect(ids(cond("name", "contains", ""), cond("tags", "any_of", []), cond("gone", "is", "x"))).toEqual([1, 2, 3]);
  });
});

describe("conditions in words", () => {
  it("says the operator in the singular or the plural", () => {
    const tags = FIELDS[1] as FilterField;
    expect(describeCondition(tags, cond("tags", "any_of", ["wood"]))).toBe("Tags is Wood");
    expect(describeCondition(tags, cond("tags", "none_of", ["wood", "light"]))).toBe("Tags is none of Wood, Light");
    expect(describeCondition(FIELDS[2] as FilterField, cond("price", "gte", 1200))).toBe("Price is at least 1,200 €");
  });

  it("keeps a value that still fits the new operator", () => {
    expect(valueForOperator(5, "gt", "lt")).toBe(5);
    expect(valueForOperator([1, 9], "between", "gt")).toBe(1);
    expect(valueForOperator(5, "gt", "between")).toBeNull();
    expect(valueForOperator("a", "is", "empty")).toBeNull();
  });
});

describe("FilterBar", () => {
  afterEach(cleanup);

  it("is one tab stop, and Delete removes the chip under the focus", () => {
    const onChange = vi.fn();
    render(
      <FilterBar
        fields={FIELDS}
        defaultValue={[cond("name", "contains", "lamp"), cond("price", "gt", 10)]}
        onValueChange={onChange}
      />,
    );
    const buttons = screen.getAllByRole("button");
    expect(buttons.filter((b) => b.tabIndex === 0)).toHaveLength(1);
    const first = screen.getByRole("button", { name: "Name operator: contains" });
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowRight" });
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Name value: lamp");
    fireEvent.keyDown(document.activeElement as Element, { key: "Delete" });
    expect(onChange).toHaveBeenLastCalledWith([cond("price", "gt", 10)]);
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Price operator: is over");
    expect(screen.getByRole("status").textContent).toBe("Filter removed: Name contains lamp");
  });
});
