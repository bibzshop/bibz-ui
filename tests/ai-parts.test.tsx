import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CodeBlock } from "@/registry/ai/ui/code-block";
import { LogStream, type LogStreamEntry } from "@/registry/ai/ui/log-stream";
import { MessageResponse } from "@/registry/ai/ui/message";
import { RunRow } from "@/registry/ai/ui/run";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const Chart = () => <p>A chart</p>;

const FENCE = "```ts\nconst a = 1;\n```";

describe("MessageResponse", () => {
  it("draws again when `components` changes", () => {
    const a = { strong: () => <b>first</b> };
    const b = { strong: () => <b>second</b> };
    const { rerender } = render(<MessageResponse components={a}>{"**x**"}</MessageResponse>);
    expect(screen.getByText("first")).toBeTruthy();
    rerender(<MessageResponse components={b}>{"**x**"}</MessageResponse>);
    expect(screen.getByText("second")).toBeTruthy();
  });

  it("passes Streamdown's code options to the code block", async () => {
    const copy = () => screen.queryByRole("button", { name: "Copy code" });
    const content = (root: HTMLElement) => root.querySelector("[data-slot=code-block-content]") as HTMLElement;
    const plain = render(<MessageResponse>{FENCE}</MessageResponse>);
    expect(copy()).toBeTruthy();
    expect(content(plain.container).querySelector("[class*=counter-reset]")).toBeNull();
    plain.unmount();

    const set = render(
      <MessageResponse lineNumbers codeBlockMaxHeight={200} controls={{ code: { copy: false } }}>
        {FENCE}
      </MessageResponse>,
    );
    expect(copy()).toBeNull();
    expect(content(set.container).querySelector("[class*=counter-reset]")).toBeTruthy();
    const block = set.container.querySelector("[data-slot=code-block]") as HTMLElement;
    expect(block.style.getPropertyValue("--code-max-height")).toBe("200px");
    set.unmount();

    const raw = render(<MessageResponse codeBlockRawLanguages={["ts"]}>{FENCE}</MessageResponse>);
    expect(raw.container.querySelector("[data-streamdown=raw-code-block]")).toBeTruthy();
    raw.unmount();

    render(
      <MessageResponse plugins={{ renderers: [{ language: ["ts"], component: Chart }] }}>{FENCE}</MessageResponse>,
    );
    await waitFor(() => expect(screen.getByText("A chart")).toBeTruthy());
  });

  it("lets the keyboard scroll a wide table", async () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(private run: () => void) {}
        observe() {
          queueMicrotask(this.run);
        }
        unobserve() {}
        disconnect() {}
      },
    );
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(900);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(300);
    render(<MessageResponse>{"| a | b |\n| - | - |\n| 1 | 2 |"}</MessageResponse>);
    const box = screen.getByRole("table").parentElement as HTMLElement;
    await waitFor(() => expect(box.tabIndex).toBe(0));
  });
});

describe("CodeBlock", () => {
  it("is named by its language and is no landmark", () => {
    render(<CodeBlock code="a" language="ts" />);
    render(<CodeBlock code="b" language="text" labels={{ code: "Extrait" }} />);
    expect(screen.queryByRole("region")).toBeNull();
    expect(screen.getByRole("group", { name: "Code, ts" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Extrait" })).toBeTruthy();
  });
});

describe("RunRow", () => {
  it("passes its other props to a static row", () => {
    const click = vi.fn();
    render(<RunRow static label="Read a file" id="row" title="Read" data-kind="read" onClick={click} />);
    const row = document.getElementById("row") as HTMLElement;
    expect(row.title).toBe("Read");
    expect(row.dataset.kind).toBe("read");
    fireEvent.click(row);
    expect(click).toHaveBeenCalled();
  });
});

describe("LogStream", () => {
  const entries: LogStreamEntry[] = Array.from({ length: 12 }, (_, i) => ({
    id: `l${i}`,
    timestamp: "10:00:00",
    level: "info",
    message: `Line ${i}`,
    durationMs: 10,
  }));

  it("jumps on a tap that no pointer move came before", () => {
    const { container } = render(<LogStream entries={entries} />);
    fireEvent.click(container.querySelector("[data-slot=log-stream-ticks]") as HTMLElement, { clientX: 0 });
    expect(container.querySelector("[data-slot=log-stream-row][data-expanded]")).toBeTruthy();
  });

  it("goes on to the end while the lines grow as they are laid out", async () => {
    let height = 1000;
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(() => height);
    const { container } = render(<LogStream entries={entries} />);
    const list = container.querySelector("[data-slot=log-stream-list]") as HTMLElement;
    expect(list.scrollTop).toBe(1000);
    height = 1400;
    await waitFor(() => expect(list.scrollTop).toBe(1400));
  });
});
