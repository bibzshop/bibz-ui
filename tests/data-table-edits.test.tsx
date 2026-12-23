import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "@/registry/data/ui/data-table/data-table";
import { defineGrid } from "@/registry/data/ui/data-table/types";

afterEach(cleanup);

interface Row {
  id: string;
  name: string;
  due: Date;
}
const profile = defineGrid<Row>({
  id: "people",
  columns: { name: { type: "text", label: "Name", edit: true }, due: { type: "date", label: "Due" } },
  ops: { delete: true },
});
const start = [
  { id: "a", name: "Ada" },
  { id: "b", name: "Bob" },
];
/** New rows and new dates at each call, as an inline `data` gives. */
const fresh = (rows = start): Row[] => rows.map((row) => ({ ...row, due: new Date(2026, 11, 1) }));

async function rename(from: string, to: string) {
  fireEvent.click(screen.getByText(from));
  const field = screen.getByRole("textbox", { name: "Name" });
  fireEvent.change(field, { target: { value: to } });
  await act(async () => {
    fireEvent.keyDown(field, { key: "Enter" });
  });
}

describe("DataTable, client rows and optimistic edits", () => {
  it("keeps a saved edit when the parent renders again with the old rows", async () => {
    const save = async () => {};
    const { rerender } = render(<DataTable profile={profile} data={fresh()} onUpdate={save} />);
    await rename("Ada", "Grace");
    expect(screen.getByText("Grace")).toBeTruthy();
    rerender(<DataTable profile={profile} data={fresh()} onUpdate={save} />);
    expect(screen.getByText("Grace")).toBeTruthy();
    // Edited again: the rows still hold the first value.
    await rename("Grace", "Edith");
    rerender(<DataTable profile={profile} data={fresh()} onUpdate={save} />);
    expect(screen.getByText("Edith")).toBeTruthy();
  });

  it("keeps an edit when the parent renders while it is saving", async () => {
    let done = () => {};
    const save = () => new Promise<void>((resolve) => (done = resolve));
    const { rerender } = render(<DataTable profile={profile} data={fresh()} onUpdate={save} />);
    await rename("Ada", "Grace");
    rerender(<DataTable profile={profile} data={fresh()} onUpdate={save} />);
    await act(async () => done());
    expect(screen.getByText("Grace")).toBeTruthy();
  });

  it("follows the rows as soon as they say something else", async () => {
    const save = async () => {};
    const { rerender } = render(<DataTable profile={profile} data={fresh()} onUpdate={save} />);
    await rename("Ada", "grace");
    // The server wrote it its own way.
    const next = [{ id: "a", name: "Grace H." }, start[1] as (typeof start)[0]];
    rerender(<DataTable profile={profile} data={fresh(next)} onUpdate={save} />);
    expect(screen.getByText("Grace H.")).toBeTruthy();
    // And back: the edit is over, it does not come up again.
    rerender(<DataTable profile={profile} data={fresh()} onUpdate={save} />);
    expect(screen.getByText("Ada")).toBeTruthy();
  });

  it("keeps a deleted row away until the rows drop it, then shows it if it comes back", async () => {
    const table = (rows: Row[]) => <DataTable profile={profile} data={rows} selectable onDelete={async () => {}} />;
    const { rerender } = render(table(fresh()));
    fireEvent.click(screen.getAllByRole("checkbox")[1] as HTMLElement);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    });
    expect(screen.queryByText("Ada")).toBeNull();
    rerender(table(fresh()));
    expect(screen.queryByText("Ada")).toBeNull();
    rerender(table(fresh([start[1] as (typeof start)[0]])));
    rerender(table(fresh()));
    expect(screen.getByText("Ada")).toBeTruthy();
  });

  it("keeps the rows and an open edit when the column drag arrives", async () => {
    render(<DataTable profile={profile} data={fresh()} reorderableColumns onUpdate={async () => {}} />);
    const box = document.querySelector("[data-slot=table-container]");
    fireEvent.click(screen.getByText("Ada"));
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Half typ" } });
    await waitFor(() => expect(screen.getAllByRole("button", { name: /Move/ }).length).toBeGreaterThan(0), {
      timeout: 10_000,
    });
    expect(document.querySelector("[data-slot=table-container]")).toBe(box);
    expect((screen.getByRole("textbox", { name: "Name" }) as HTMLInputElement).value).toBe("Half typ");
  });
});
