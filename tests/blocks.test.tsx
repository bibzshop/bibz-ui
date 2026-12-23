import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionGlobalConfig } from "motion/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CommandCenterRecent, CommandCenterRun } from "@/registry/blocks/ui/command-center";
import { CsvImport } from "@/registry/blocks/ui/csv-import";
import { DashboardShell } from "@/registry/blocks/ui/dashboard-shell";
import { EnvEditor, type EnvEntry } from "@/registry/blocks/ui/env-editor";
import { type FileItem, FileManager } from "@/registry/blocks/ui/file-manager";
import { Inbox, type InboxMessage } from "@/registry/blocks/ui/inbox";
import { DEFAULT_INTEGRATIONS, Integrations } from "@/registry/blocks/ui/integrations";
import { IpAllowlist } from "@/registry/blocks/ui/ip-allowlist";
import { TableInvoices } from "@/registry/blocks/ui/table-invoices";
import { TeamMembers } from "@/registry/blocks/ui/team-members";

// A step of a form leaves before the next one comes, and happy-dom runs no animation.
MotionGlobalConfig.skipAnimations = true;

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** Radix menus open on the pointer, not on the click. */
const openMenu = (trigger: HTMLElement) => {
  fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: "mouse" });
  fireEvent.click(trigger);
};

describe("EnvEditor", () => {
  const shared: EnvEntry = {
    id: "saved-1",
    key: "DATABASE_URL",
    value: "postgres://prod",
    scopes: ["production", "development"],
    comment: "The main one",
  };
  function paste(entries: EnvEntry[], text: string) {
    const onChange = vi.fn<(next: EnvEntry[]) => void>();
    render(<EnvEditor defaultValue={entries} onChange={onChange} />);
    openMenu(screen.getByRole("button", { name: "Import and export" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Paste a .env file" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Content of the file" }), { target: { value: text } });
    fireEvent.click(screen.getByRole("button", { name: "Import" }));
    return onChange.mock.calls[0]?.[0] ?? [];
  }

  it("leaves production alone when a development file is pasted", () => {
    const next = paste([shared], "DATABASE_URL=postgres://local");
    expect(next).toHaveLength(2);
    expect(next.find((entry) => entry.id === "saved-1")).toEqual({ ...shared, scopes: ["production"] });
    expect(next.find((entry) => entry.id !== "saved-1")).toMatchObject({
      value: "postgres://local",
      scopes: ["development"],
      comment: "The main one",
    });
  });

  it("replaces an entry that only applies where the file goes", () => {
    const next = paste([{ ...shared, scopes: ["development"] }], "DATABASE_URL=postgres://local");
    expect(next).toHaveLength(1);
    expect(next[0]).toMatchObject({ id: "saved-1", value: "postgres://local", scopes: ["development"] });
  });
});

describe("Ids", () => {
  it("never meet a saved one, on http too", () => {
    vi.stubGlobal("crypto", { getRandomValues: crypto.getRandomValues.bind(crypto) });
    try {
      const onChange = vi.fn<(rules: { id: string }[]) => void>();
      render(<IpAllowlist defaultRules={[]} onRulesChange={onChange} />);
      for (const cidr of ["10.0.0.1/32", "10.0.0.2/32"]) {
        fireEvent.click(screen.getAllByRole("button", { name: /^Add/ })[0] as HTMLElement);
        const dialog = within(screen.getByRole("dialog"));
        fireEvent.change(dialog.getAllByRole("textbox")[0] as HTMLElement, { target: { value: cidr } });
        fireEvent.click(dialog.getByRole("button", { name: "Add address" }));
      }
      const ids = onChange.mock.calls.at(-1)?.[0].map((rule) => rule.id) ?? [];
      expect(new Set(ids).size).toBe(2);
      for (const id of ids) expect(id).toMatch(/^ip-[\w-]{12,}$/);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("FileManager", () => {
  const folder = (id: string, parentId: string | null): FileItem => ({
    id,
    name: id,
    kind: "folder",
    parentId,
    updatedAt: new Date(2026, 11, 1),
  });

  it("does not offer to move a folder into itself or into one it holds", () => {
    const items = [folder("Work", null), folder("Drafts", "Work"), folder("Old", "Drafts"), folder("Home", null)];
    render(<FileManager items={items} onMove={() => {}} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Work" }));
    openMenu(screen.getByRole("button", { name: "Move" }));
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent?.trim())).toEqual(["Home"]);
  });

  it("opens a folder that is inside itself", () => {
    render(<FileManager items={[folder("A", "B"), folder("B", "A")]} defaultFolder="A" />);
    expect(screen.getAllByText("B").length).toBeGreaterThan(0);
  });
});

describe("TeamMembers", () => {
  it("shows the members once they are loaded", () => {
    const { rerender } = render(<TeamMembers loading />);
    expect(screen.queryByText(/of 12 seats/)).toBeNull();
    const member = {
      id: "1",
      name: "Ada Lovelace",
      email: "ada@example.com",
      role: "owner",
      status: "active",
      twoFactor: true,
      lastActive: "now",
    } as const;
    rerender(<TeamMembers members={[member]} invites={[]} />);
    expect(screen.getByText("Ada Lovelace")).toBeTruthy();
    expect(screen.getByText("1 of 12 seats")).toBeTruthy();
    expect(screen.queryByText("Camille Durand")).toBeNull();
  });
});

describe("Inbox", () => {
  const now = new Date(2026, 11, 22, 12);
  const mail = (id: string): InboxMessage => {
    const from = { name: `Sender ${id}` };
    const thread = [{ id: `${id}-1`, from, date: now, body: "Hi" }];
    return { id, folder: "inbox", from, subject: `Subject ${id}`, preview: "Hi", date: now, thread };
  };
  const messages = ["a", "b", "c"].map(mail);

  it("acts once while a key is held", () => {
    const onArchive = vi.fn();
    render(<Inbox messages={messages} now={now} defaultValue="a" onArchive={onArchive} />);
    const row = document.querySelector("[data-row=a]") as HTMLElement;
    fireEvent.keyDown(row, { key: "e" });
    fireEvent.keyDown(row, { key: "e", repeat: true });
    expect(onArchive).toHaveBeenCalledTimes(1);
  });

  it("keeps a reply for each message", () => {
    render(<Inbox messages={messages} now={now} defaultValue="a" onReply={() => {}} />);
    const reply = () => document.querySelector("[data-inbox-reply]") as HTMLTextAreaElement;
    fireEvent.change(reply(), { target: { value: "For a" } });
    fireEvent.click(document.querySelector("[data-row=b]") as HTMLElement);
    expect(reply().value).toBe("");
    fireEvent.click(document.querySelector("[data-row=a]") as HTMLElement);
    expect(reply().value).toBe("For a");
    fireEvent.submit(reply().closest("form") as HTMLFormElement);
    fireEvent.click(document.querySelector("[data-row=b]") as HTMLElement);
    fireEvent.click(document.querySelector("[data-row=a]") as HTMLElement);
    expect(reply().value).toBe("");
  });

  it("gives the second archive its own time to undo", () => {
    vi.useFakeTimers();
    render(<Inbox messages={messages} now={now} defaultValue="a" onArchive={() => {}} onUndo={() => {}} />);
    const archive = (id: string) =>
      fireEvent.keyDown(document.querySelector(`[data-row=${id}]`) as HTMLElement, { key: "e" });
    archive("a");
    act(() => vi.advanceTimersByTime(5000));
    archive("b");
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByRole("button", { name: /Undo/ })).toBeTruthy();
    act(() => vi.advanceTimersByTime(1500));
    expect(screen.queryByRole("button", { name: /Undo/ })).toBeNull();
  });
});

describe("CsvImport", () => {
  const fields = [
    { key: "name", label: "Name", required: true, type: "text" as const },
    { key: "email", label: "Email", required: true, type: "email" as const },
  ];

  it("reaches every row with a problem", () => {
    const rows = Array.from({ length: 120 }, (_, i) => `Person ${i},not-an-email`);
    render(<CsvImport fields={fields} defaultCsv={["Name,Email", ...rows].join("\n")} defaultStep={3} />);
    const last = () => screen.queryByRole("textbox", { name: "Email, row 120" });
    expect(last()).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show more" }));
    fireEvent.click(screen.getByRole("button", { name: "Show more" }));
    expect(last()).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
  });

  it("forgets a correction once its field reads another column", async () => {
    const onImport = vi.fn();
    const csv = "Name,Email,Second\nAda,wrong,ada@second.com";
    render(<CsvImport fields={fields} defaultCsv={csv} defaultStep={3} onImport={onImport} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Email, row 1" }), { target: { value: "ada@first.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    openMenu(await screen.findByRole("combobox", { name: "Where Second goes" }));
    fireEvent.click(screen.getByRole("option", { name: "Email" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.click(await screen.findByRole("button", { name: "Import 1 row" }));
    expect(onImport).toHaveBeenCalledWith([{ name: "Ada", email: "ada@second.com" }]);
  });
});

describe("TableInvoices", () => {
  it("loads again on `refreshKey`, not on a new function", async () => {
    const page = { rows: [], total: 0 };
    const first = vi.fn(async () => page);
    const second = vi.fn(async () => page);
    const { rerender } = render(<TableInvoices fetcher={first} refreshKey={1} />);
    await act(async () => {});
    expect(first).toHaveBeenCalledTimes(1);
    rerender(<TableInvoices fetcher={second} refreshKey={1} />);
    await act(async () => {});
    expect(second).not.toHaveBeenCalled();
    rerender(<TableInvoices fetcher={second} refreshKey={2} />);
    await act(async () => {});
    expect(second).toHaveBeenCalledTimes(1);
  });
});

describe("DashboardShell", () => {
  const views = () => ["Sources", "Uptime"].filter((name) => screen.queryByRole("button", { name }));

  it("never puts sample views next to real figures", () => {
    const { rerender } = render(<DashboardShell />);
    expect(views()).toEqual(["Sources", "Uptime"]);
    rerender(<DashboardShell loading />);
    expect(views()).toEqual([]);
    rerender(<DashboardShell data={{}} defaultView="uptime" />);
    expect(views()).toEqual([]);
    const uptime = { services: [{ name: "Billing API", days: [] }], title: "Up since Monday" };
    rerender(<DashboardShell data={{}} uptime={uptime} />);
    expect(views()).toEqual(["Uptime"]);
    fireEvent.click(screen.getByRole("button", { name: "Uptime" }));
    expect(screen.getByText("Billing API")).toBeTruthy();
  });
});

describe("Actions without a callback", () => {
  const at = new Date(2026, 11, 22);

  it("CommandCenter: a run and a result are text without `onOpen`", () => {
    const run = { id: "1", agent: { id: "a", name: "Ada" }, title: "Fix the build", step: "Reading", startedAt: at };
    const parts = (onOpen?: (id: string) => void) => (
      <ul>
        <CommandCenterRun run={run} onOpen={onOpen} />
        <li>
          <CommandCenterRecent items={[{ id: "2", title: "Shipped", status: "done", at }]} onOpen={onOpen} />
        </li>
      </ul>
    );
    const { rerender } = render(parts());
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.getByText("Fix the build")).toBeTruthy();
    const open = vi.fn();
    rerender(parts(open));
    for (const button of screen.getAllByRole("button")) fireEvent.click(button);
    expect(open.mock.calls).toEqual([["1"], ["2"]]);
  });

  it("Integrations: no test button without `onTestConnection`", () => {
    const id = DEFAULT_INTEGRATIONS[0]?.id ?? "";
    render(<Integrations defaultSelectedId={id} />);
    expect(screen.queryByRole("button", { name: "Test connection" })).toBeNull();
    cleanup();
    render(<Integrations defaultSelectedId={id} onTestConnection={async () => ({ ok: true, detail: "Fine" })} />);
    expect(screen.getByRole("button", { name: "Test connection" })).toBeTruthy();
  });
});
