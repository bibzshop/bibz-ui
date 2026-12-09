// happy-dom lacks a few browser APIs some components touch on mount.
const g = globalThis as Record<string, unknown>;
g.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
g.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
};
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}
HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;

// happy-dom@21 rejects `animation.finished` with AbortError when motion-dom cancels WAAPI animations on unmount.
if (typeof Element !== "undefined" && typeof Element.prototype.animate === "function") {
  const nativeAnimate = Element.prototype.animate;
  Element.prototype.animate = function patchedAnimate(...args) {
    const anim = nativeAnimate.apply(this, args);
    anim?.finished?.catch(() => {});
    return anim;
  };
}
