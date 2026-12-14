import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MarkdownEditor } from "./markdown-editor";

afterEach(cleanup);

const slot = (container: HTMLElement, name: string) => container.querySelector(`[data-slot="${name}"]`);

describe("MarkdownEditor mode switch", () => {
  it("starts on the source and switches to the formatted text, keeping the editor mounted", () => {
    const { container } = render(
      <MarkdownEditor initialValue={"# Title\n\nSome **bold** text."} onChange={() => {}} />,
    );
    expect(slot(container, "markdown-editor")?.getAttribute("data-mode")).toBe("write");
    expect(slot(container, "markdown-editor-preview")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    expect(screen.getByRole("button", { name: "Preview" }).getAttribute("aria-pressed")).toBe("true");
    expect(slot(container, "markdown-editor-source")?.hasAttribute("hidden")).toBe(true);
    expect(slot(container, "markdown-editor-source")?.querySelector(".cm-editor")).not.toBeNull();
    expect(slot(container, "markdown-editor-preview")?.querySelector("h1")?.textContent).toBe("Title");

    fireEvent.click(screen.getByRole("button", { name: "Split" }));
    expect(slot(container, "markdown-editor-source")?.hasAttribute("hidden")).toBe(false);
    expect(slot(container, "markdown-editor-preview")).not.toBeNull();
  });

  it("is controlled by `mode` and reports with `onModeChange`", () => {
    const onModeChange = vi.fn();
    const { container } = render(
      <MarkdownEditor
        initialValue="x"
        onChange={() => {}}
        mode="preview"
        onModeChange={onModeChange}
        modes={["write", "preview"]}
      />,
    );
    expect(screen.queryByRole("button", { name: "Split" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Write" }));
    expect(onModeChange).toHaveBeenCalledWith("write");
    // Controlled: nothing changes until the parent passes the new mode.
    expect(slot(container, "markdown-editor")?.getAttribute("data-mode")).toBe("preview");
  });

  it("hides the switch with `showModeSwitch={false}`", () => {
    const { container } = render(<MarkdownEditor initialValue="x" onChange={() => {}} showModeSwitch={false} />);
    expect(slot(container, "markdown-editor-toolbar")).toBeNull();
    expect(screen.queryByRole("button", { name: "Preview" })).toBeNull();
  });
});
