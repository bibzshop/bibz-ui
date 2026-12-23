/** The arrow keys walk through the site's catalogue, whatever the demo on the page does with the focus. */
import { afterEach, describe, expect, it } from "vitest";
import { browseKey } from "../apps/site/src/browse-keys";

const press = (key: string, selector = "main", state = {}, mod = {}) =>
  browseKey(
    {
      key,
      metaKey: false,
      ctrlKey: false,
      altKey: false,
      shiftKey: false,
      target: document.querySelector(selector),
      ...mod,
    },
    { browsing: false, touched: false, ...state },
  );

afterEach(() => {
  document.body.innerHTML = "";
});

describe("browseKey", () => {
  const page = (overlay = "") => {
    document.body.innerHTML = `<main></main><div data-demo-stage><button id="demo"></button><input></div>${overlay}`;
  };
  const menu = '<div role="menu" data-state="open"><a id="item"></a></div>';

  it("steps with left and right, and leaves up and down to scrolling", () => {
    page();
    expect(press("ArrowLeft")).toBe(-1);
    expect(press("ArrowRight")).toBe(1);
    expect(press("ArrowDown")).toBe(0);
    expect(press("ArrowRight", "main", {}, { metaKey: true })).toBe(0);
  });
  it("is not held by a demo that took the focus by itself", () => {
    page(menu);
    for (const at of ["#demo", "input", "#item"]) expect(press("ArrowRight", at)).toBe(1);
  });
  it("leaves the arrows to what the reader is using", () => {
    page(menu);
    for (const at of ["main", "#demo", "input", "#item"]) expect(press("ArrowRight", at, { touched: true })).toBe(0);
  });
  it("steps with up and down from the list, even when a demo takes the focus on the way", () => {
    page(`<nav data-component-nav><a id="link"></a></nav>${menu}`);
    expect(press("ArrowDown", "#link", { touched: true })).toBe(1);
    expect(press("ArrowUp", "#link")).toBe(-1);
    expect(press("ArrowDown", "#item", { walking: true })).toBe(1);
    expect(press("ArrowDown", "#item", { walking: true, touched: true })).toBe(0);
  });
  it("takes the four arrows in browse mode, but not from a field or a menu in use", () => {
    page(menu);
    const browse = { browsing: true, touched: true };
    expect(press("ArrowUp", "#demo", browse)).toBe(-1);
    expect(press("ArrowDown", "main", browse)).toBe(1);
    expect(press("ArrowDown", "input", browse)).toBe(0);
    expect(press("ArrowDown", "#item", browse)).toBe(0);
  });
  it("leaves browse mode with Escape, once the open menu is closed", () => {
    page(menu);
    expect(press("Escape")).toBe(0);
    expect(press("Escape", "main", { browsing: true })).toBe("exit");
    expect(press("Escape", "#item", { browsing: true, touched: true })).toBe(0);
    page();
    expect(press("Escape", "main", { browsing: true, touched: true })).toBe("exit");
  });
});
