/** Behaviours of the base controls that a demo render does not show: forms, loading, touch typing, hydration. */
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import * as React from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Alert } from "@/registry/base/ui/alert";
import { Button } from "@/registry/base/ui/button";
import { ChoiceCards } from "@/registry/base/ui/choice-cards";
import { ColorPicker } from "@/registry/base/ui/color-picker";
import { Combobox } from "@/registry/base/ui/combobox";
import { CommandDialog, CommandInput, CommandItem, CommandList } from "@/registry/base/ui/command";
import { DatePicker } from "@/registry/base/ui/date-picker";
import { DateTimePicker } from "@/registry/base/ui/date-time-picker";
import { ImageSelect } from "@/registry/base/ui/image-select";
import { MoneyField } from "@/registry/base/ui/money-field";
import { MultiSelect } from "@/registry/base/ui/multi-select";
import { NumberScrubber } from "@/registry/base/ui/number-scrubber";
import { Rating } from "@/registry/base/ui/rating";
import { RelativeTime } from "@/registry/base/ui/relative-time";
import { ShortcutRecorder } from "@/registry/base/ui/shortcut-recorder";
import { TagsInput } from "@/registry/base/ui/tags-input";
import { TimeField } from "@/registry/base/ui/time-field";
import { ScrollProgress } from "@/registry/motion/ui/scroll-progress";
import { TextTypewriter } from "@/registry/motion/ui/text-typewriter";

type Parts = Record<string, React.ElementType>;
const LIBRARIES = {
  radix: import.meta.glob<Parts>("../registry/base/ui/{autocomplete,number-field,dropdown-menu}.tsx"),
  "base-ui": import.meta.glob<Parts>("../registry/base/ui/{autocomplete,number-field,dropdown-menu}.base-ui.tsx", {
    query: "?primitives=base-ui",
  }),
  "ui-sdk": import.meta.glob<Parts>("../registry/base/ui/{autocomplete,number-field,dropdown-menu}.ui-sdk.tsx", {
    query: "?primitives=ui-sdk",
  }),
};
const libraries = Object.keys(LIBRARIES) as (keyof typeof LIBRARIES)[];
const parts = async (library: keyof typeof LIBRARIES, file: string) =>
  (await LIBRARIES[library][`../registry/base/ui/${file}${library === "radix" ? "" : `.${library}`}.tsx`]?.()) as Parts;

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const OPTIONS = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
];
const none = () => {};

describe("a disabled field is not submitted", () => {
  const submitted = (field: React.ReactElement) => {
    const { container, unmount } = render(<form>{field}</form>);
    const sent = new FormData(container.querySelector("form") as HTMLFormElement).has("field");
    unmount();
    return sent;
  };
  const FIELDS: Record<string, (disabled: boolean) => React.ReactElement> = {
    "money-field": (disabled) => (
      <MoneyField label="Price" currency="EUR" value={3} onValueChange={none} name="field" disabled={disabled} />
    ),
    "multi-select": (disabled) => (
      <MultiSelect label="Tags" options={OPTIONS} value={["a"]} onValueChange={none} name="field" disabled={disabled} />
    ),
    combobox: (disabled) => (
      <Combobox label="Letter" options={OPTIONS} defaultValue="a" name="field" disabled={disabled} />
    ),
    "date-picker": (disabled) => <DatePicker defaultValue={new Date(2026, 1, 3)} name="field" disabled={disabled} />,
    "date-time-picker": (disabled) => (
      <DateTimePicker defaultValue={new Date(2026, 1, 3)} name="field" disabled={disabled} />
    ),
    "image-select": (disabled) => (
      <ImageSelect
        aria-label="Cover"
        options={OPTIONS.map((option) => ({ ...option, src: "data:," }))}
        defaultValue="a"
        name="field"
        disabled={disabled}
      />
    ),
    "number-scrubber": (disabled) => <NumberScrubber label="Size" defaultValue={3} name="field" disabled={disabled} />,
    "choice-cards": (disabled) => (
      <ChoiceCards
        aria-label="Plan"
        items={OPTIONS.map(({ value, label }) => ({ value, title: label }))}
        defaultValue="a"
        name="field"
        disabled={disabled}
      />
    ),
    "color-picker": (disabled) => <ColorPicker defaultValue="#ff0000" name="field" disabled={disabled} />,
    rating: (disabled) => <Rating defaultValue={3} name="field" disabled={disabled} />,
    "tags-input": (disabled) => <TagsInput label="Tags" defaultValue={["a"]} name="field" disabled={disabled} />,
  };
  it.each(Object.keys(FIELDS))("%s", (name) => {
    expect(submitted(FIELDS[name]!(false)), "enabled").toBe(true);
    expect(submitted(FIELDS[name]!(true)), "disabled").toBe(false);
  });

  it.each(libraries)("number-field and autocomplete on %s", async (library) => {
    const { NumberField } = await parts(library, "number-field");
    const { Autocomplete } = await parts(library, "autocomplete");
    for (const [Field, value] of [
      [NumberField!, 3],
      [Autocomplete!, "Alpha"],
    ] as const) {
      const field = (disabled: boolean) => (
        <Field
          aria-label="Field"
          label="Field"
          items={["Alpha"]}
          defaultValue={value}
          name="field"
          disabled={disabled}
        />
      );
      expect(submitted(field(false)), "enabled").toBe(true);
      expect(submitted(field(true)), "disabled").toBe(false);
    }
  });
});

describe("a loading Button", () => {
  it("does nothing, and keeps its presses from the row around it", () => {
    const [press, key, row] = [vi.fn(), vi.fn(), vi.fn()];
    render(
      <div onClick={row} onKeyDown={row}>
        <Button loading onClick={press} onKeyDown={key}>
          Save
        </Button>
      </div>,
    );
    const button = screen.getByRole("button");
    fireEvent.click(button);
    for (const pressed of ["Enter", " "]) expect(fireEvent.keyDown(button, { key: pressed })).toBe(false);
    fireEvent.keyDown(button, { key: "ArrowDown" });
    expect(press).not.toHaveBeenCalled();
    expect(key).not.toHaveBeenCalled();
    expect(row).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(button, { key: "Tab" });
    expect(key).toHaveBeenCalledTimes(1);
  });

  it.each(libraries)("does not open the menu it triggers on %s", async (library) => {
    const menu = await parts(library, "dropdown-menu");
    const [Menu, Trigger, Content, Item] = [
      menu.DropdownMenu!,
      menu.DropdownMenuTrigger!,
      menu.DropdownMenuContent!,
      menu.DropdownMenuItem!,
    ];
    const page = (loading: boolean) => (
      <Menu>
        <Trigger asChild>
          <Button loading={loading}>Export</Button>
        </Trigger>
        <Content>
          <Item>CSV</Item>
        </Content>
      </Menu>
    );
    const { rerender } = render(page(true));
    const button = screen.getByRole("button");
    // One at a time: a second press would close what the first one opened.
    const presses = ["Enter", " ", "ArrowDown", "ArrowUp"].map((key) => () => {
      if (fireEvent.keyDown(button, { key }) && key === "Enter") fireEvent.click(button);
    });
    const mouse = () => {
      fireEvent.pointerDown(button, { button: 0 });
      fireEvent.mouseDown(button, { button: 0 });
      fireEvent.click(button);
    };
    for (const press of [...presses, mouse]) {
      press();
      await act(async () => {});
      expect(screen.queryByText("CSV")).toBeNull();
    }
    rerender(page(false));
    fireEvent.keyDown(button, { key: "ArrowDown" });
    await waitFor(() => expect(screen.queryByText("CSV")).not.toBeNull());
  });
});

function Time(props: Partial<React.ComponentProps<typeof TimeField>>) {
  const [value, setValue] = React.useState("");
  return (
    <>
      <TimeField value={value} onChange={setValue} {...props} />
      <output>{value}</output>
    </>
  );
}

describe("times", () => {
  it("allows Now when max is now", () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 5, 10, 14, 32, 20) });
    const max = new Date();
    vi.setSystemTime(new Date(2026, 5, 10, 14, 32, 45));
    const onValueChange = vi.fn();
    const { rerender } = render(<DateTimePicker open max={max} min={max} onValueChange={onValueChange} />);
    const now = () => screen.getByRole<HTMLButtonElement>("button", { name: "Now" });
    expect(now().disabled).toBe(false);
    fireEvent.click(now());
    expect(onValueChange).toHaveBeenCalledWith(new Date(2026, 5, 10, 14, 32));
    rerender(<DateTimePicker open max={new Date(2026, 5, 10, 14, 31, 59)} />);
    expect(now().disabled).toBe(true);
  });

  const value = () => screen.getByRole("status").textContent;

  it("is typed with a soft keyboard that reports no key", () => {
    render(<Time />);
    const [hours, minutes] = screen.getAllByRole<HTMLInputElement>("spinbutton") as [
      HTMLInputElement,
      HTMLInputElement,
    ];
    expect(hours.tagName).toBe("INPUT");
    expect(hours.inputMode).toBe("numeric");
    const type = (field: HTMLInputElement, data: string) => {
      fireEvent.keyDown(field, { key: "Unidentified", keyCode: 229 });
      fireEvent.input(field, { target: { value: field.value + data }, data, inputType: "insertText" });
    };
    act(() => hours.focus());
    type(hours, "1");
    type(hours, "7");
    expect(document.activeElement).toBe(minutes);
    type(minutes, "4");
    type(minutes, "3");
    expect(value()).toBe("17:43");
    expect([hours.value, minutes.value]).toEqual(["17", "43"]);
    fireEvent.input(minutes, { target: { value: "4" }, inputType: "deleteContentBackward" });
    expect(value()).toBe("");
  });

  it("is typed and stepped with a keyboard", () => {
    render(<Time format="12h" />);
    const [hours, minutes, period] = screen.getAllByRole("spinbutton") as [HTMLElement, HTMLElement, HTMLElement];
    fireEvent.keyDown(hours, { key: "9" });
    fireEvent.keyDown(minutes, { key: "ArrowDown" });
    fireEvent.keyDown(period, { key: "p" });
    expect(value()).toBe("21:59");
    expect(period.getAttribute("aria-valuetext")).toBe("PM");
  });

  it("gives a finger the keyboard on a segment and the list on the clock", () => {
    render(<Time />);
    const [hours] = screen.getAllByRole("spinbutton") as [HTMLElement];
    fireEvent.pointerDown(hours, { pointerType: "touch" });
    fireEvent.click(hours);
    expect(screen.queryByRole("listbox", { name: "Hours" })).toBeNull();
    const group = screen.getByRole("group", { name: "Time" });
    fireEvent.pointerDown(group, { pointerType: "touch" });
    fireEvent.click(group);
    expect(screen.queryByRole("listbox", { name: "Hours" })).not.toBeNull();
  });

  it("replaces the server's words after hydration", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-06-10T10:00:00Z") });
    const app = <RelativeTime date="2026-06-10T09:56:00Z" locale="en-US" tooltip={false} />;
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = renderToString(app);
    expect(host.textContent).toBe("4 minutes ago");
    vi.setSystemTime(new Date("2026-06-10T10:03:10Z"));
    const errors = vi.spyOn(console, "error").mockImplementation(none);
    const root = await act(async () => hydrateRoot(host, app));
    expect(host.textContent).toBe("7 minutes ago");
    expect(errors).not.toHaveBeenCalled();
    act(() => root.unmount());
    host.remove();
  });
});

describe("callbacks and labels", () => {
  it("dismisses an Alert once on a double click", () => {
    const onDismiss = vi.fn();
    const animations: { onfinish?: () => void }[] = [];
    vi.spyOn(Element.prototype, "animate").mockImplementation(() => {
      animations.push({});
      return animations.at(-1) as unknown as Animation;
    });
    render(
      <Alert dismissible onDismiss={onDismiss}>
        Saved
      </Alert>,
    );
    const cross = screen.getByRole("button", { name: "Dismiss alert" });
    fireEvent.click(cross);
    fireEvent.click(cross);
    act(() => {
      for (const animation of animations) animation.onfinish?.();
    });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("calls the consumer's onDayMouseEnter, with or without a range in progress", () => {
    const onDayMouseEnter = vi.fn();
    render(
      <DatePicker
        open
        mode="range"
        locale="en-US"
        numberOfMonths={1}
        defaultValue={{ from: new Date(2026, 5, 10), to: undefined }}
        calendarProps={{ onDayMouseEnter }}
      />,
    );
    const day = (n: number) =>
      screen.getAllByRole("button").find((button) => button.textContent === String(n)) as HTMLElement;
    fireEvent.mouseEnter(day(14));
    expect(onDayMouseEnter).toHaveBeenCalledTimes(1);
    expect(onDayMouseEnter.mock.calls[0]?.[0]).toEqual(new Date(2026, 5, 14));
    expect(document.querySelectorAll('[class*="bg-selected/60"]').length).toBeGreaterThan(0);
  });

  it("reads a ShortcutRecorder change label given as a string or as a function", () => {
    const name = () => screen.getAllByRole("button")[0]?.textContent;
    const { rerender } = render(<ShortcutRecorder value="Mod+KeyK" labels={{ change: "Edit it" }} />);
    expect(name()).toContain("Edit it");
    rerender(<ShortcutRecorder value="Mod+KeyK" labels={{ change: (chord) => `Change ${chord}` }} />);
    expect(name()).toContain("Change Mod+KeyK");
  });

  it("hands the filter of a CommandDialog to its list", () => {
    const list = (shouldFilter?: boolean) => (
      <CommandDialog open shouldFilter={shouldFilter}>
        <CommandInput placeholder="Search" />
        <CommandList>
          <CommandItem>Alpha</CommandItem>
        </CommandList>
      </CommandDialog>
    );
    render(list(false));
    fireEvent.change(screen.getByPlaceholderText("Search"), { target: { value: "zzz" } });
    expect(screen.queryByText("Alpha")).not.toBeNull();
    cleanup();
    render(list());
    fireEvent.change(screen.getByPlaceholderText("Search"), { target: { value: "zzz" } });
    expect(screen.queryByText("Alpha")).toBeNull();
  });
});

describe("motion", () => {
  it("types the same line twice without a key clash", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(none);
    render(<TextTypewriter words={["Again", "Again"]} />);
    expect(errors).not.toHaveBeenCalled();
  });

  it("follows content that grows without a scroll", async () => {
    const resized: (() => void)[] = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          resized.push(callback);
        }
        observe() {}
        disconnect() {}
      },
    );
    const box = document.body.appendChild(document.createElement("div"));
    let height = 200;
    Object.defineProperties(box, {
      scrollHeight: { get: () => height },
      clientHeight: { get: () => 100 },
      scrollTop: { get: () => 100 },
    });
    const { container } = render(<ScrollProgress container={box} smooth={0} />);
    const bar = container.firstElementChild as HTMLElement;
    await waitFor(() => expect(bar.style.transform).toBe("scaleX(1)"));
    height = 300;
    for (const callback of resized) callback();
    expect(bar.style.transform).toBe("scaleX(0.5)");
    box.remove();
    vi.unstubAllGlobals();
  });
});
