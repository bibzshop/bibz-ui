/**
 * The Signal field: one fixed full-viewport WebGL2 canvas that the whole site
 * is cut out of. Loaded lazily by the frame; returns `null` where WebGL2 or
 * the shaders are unavailable, and the frame keeps its CSS fallback. What it
 * draws around (headline, calm zones, solid window, scroll sections) comes
 * from `host.ts`, which the pages fill in.
 *
 * Budget: the field pass runs at cell resolution (~15k fragments); the mark
 * pass is one full-screen triangle at DPR ≤ 1.5 (≤ 3.2 Mpx) doing a fetch and
 * a few ops per pixel. The loop stops when the tab is hidden and runs at half
 * rate on content pages; with reduced motion it paints one still frame per
 * scroll section, theme, page or size.
 */
import { parseCssColor } from "@/registry/fx/lib/dither-kit/colors";
import { watchTheme } from "@/registry/fx/lib/dither-kit/theme-watch";
import { prefersReducedMotion, watchReducedMotion } from "@/registry/fx/lib/fx-core/liveness";
import { fieldGain, lookOf } from "../looks";
import { fieldHost as host, onFieldChanged, setFieldRegimeIndex } from "./host";
import { FIELD, MARKS, VERTEX } from "./shaders";

export interface FieldEvents {
  readonly onReady: () => void;
  /** The GPU context is gone: the frame shows its CSS fallback again. */
  readonly onLost: () => void;
}

export interface FieldHandle {
  readonly destroy: () => void;
}

const MAX_DPR = 1.5;
const MAX_PIXELS = 3_200_000;
const ASSEMBLE_MS = 2600;
const STILL_TIME = 14;
/** On content pages the field is a backdrop: a little dimmer. */
const QUIET = 0.8;

type Rgb = [number, number, number];

function program(gl: WebGL2RenderingContext, fragment: string): WebGLProgram | null {
  const make = (type: number, src: string) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn(gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  };
  const vs = make(gl.VERTEX_SHADER, VERTEX);
  const fs = make(gl.FRAGMENT_SHADER, fragment);
  const p = gl.createProgram();
  if (!vs || !fs || !p) return null;
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
}

const smooth = (x: number) => x * x * (3 - 2 * x);

export function startField(canvas: HTMLCanvasElement, events: FieldEvents): FieldHandle | null {
  let ctx: WebGL2RenderingContext | null = null;
  try {
    ctx = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    });
  } catch {
    ctx = null;
  }
  if (!ctx) return null;
  const gl = ctx;
  const fieldProg = program(gl, FIELD);
  const markProg = program(gl, MARKS);
  if (!fieldProg || !markProg) return null;

  const uniforms = (p: WebGLProgram, names: readonly string[]) =>
    Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)])) as Record<
      string,
      WebGLUniformLocation | null
    >;
  const uf = uniforms(fieldProg, [
    "uView",
    "uRegime",
    "uPointer",
    "uHead",
    "uHeadMix",
    "uSolid",
    "uGain",
    "uCalm",
    "uMask",
  ]);
  const um = uniforms(markProg, ["uView", "uSize", "uMark", "uFg", "uAccent", "uBg", "uField"]);

  gl.bindVertexArray(gl.createVertexArray());
  gl.disable(gl.BLEND);

  const fieldTex = gl.createTexture();
  const fbo = gl.createFramebuffer();
  const maskTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, maskTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));

  // ── state ──────────────────────────────────────────────────────────────
  let W = 1;
  let H = 1;
  let dpr = 1;
  let cell = 12;
  let cols = 1;
  let rows = 1;
  let look = lookOf(document.documentElement.dataset.skin);
  let fg: Rgb = [0.1, 0.1, 0.1];
  let accent: Rgb = [0.9, 0.5, 0.1];
  let bg: Rgb = [1, 1, 1];
  let gain = 1;
  let reduced = prefersReducedMotion(canvas);
  let hasMask = false;
  let head = [0, 0, 1, 1];
  const calm = new Float32Array(16);
  let solid = [0, 0, 100];
  let regimeTarget = 0;
  let regime = 0;
  let lastRegimeIndex = -1;
  let dirty = true;
  let lastHeadline: HTMLElement | null = null;
  let odd = false;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0, s: 0, ts: 0, moved: -1e9 };
  const t0 = performance.now();
  let assembleStart = -1;
  let raf = 0;
  let ready = false;
  let dead = false;

  function readTheme() {
    const root = document.documentElement;
    const style = getComputedStyle(root);
    const color = (name: string, fb: Rgb): Rgb => {
      const c = parseCssColor(style.getPropertyValue(name));
      return c ? [c[0], c[1], c[2]] : fb;
    };
    fg = color("--foreground", fg);
    accent = color("--primary", accent);
    bg = color("--background", bg);
    const g = Number.parseFloat(style.getPropertyValue("--texture-gain"));
    // Never below the floor: a style that sets its texture to 0 keeps its field.
    gain = fieldGain(g);
    const next = lookOf(root.dataset.skin);
    if (next !== look) {
      look = next;
      resize();
    }
  }

  function resize() {
    W = Math.max(1, canvas.clientWidth);
    H = Math.max(1, canvas.clientHeight);
    dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR, Math.sqrt(MAX_PIXELS / (W * H)));
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    cell = look.cell * (W < 640 ? 0.72 : 1);
    cols = Math.ceil(W / cell);
    rows = Math.ceil(H / cell);
    gl.bindTexture(gl.TEXTURE_2D, fieldTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const filter = look.mark === 2 ? gl.LINEAR : gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fieldTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  let maskToken = 0;
  async function buildMask() {
    const token = ++maskToken;
    const h = host.headline;
    if (!h) {
      hasMask = false;
      lastHeadline = null;
      return;
    }
    const lines = h.lines();
    const cs = getComputedStyle(h.el);
    const font = (size: number) => `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
    try {
      await document.fonts.load(font(100), lines.join(""));
    } catch {
      // A font that fails to load leaves its fallback: still a headline.
    }
    if (token !== maskToken || dead) return;
    const rect = h.el.getBoundingClientRect();
    const scale = 2 / cell;
    const cw = Math.max(8, Math.round(rect.width * scale));
    const ch = Math.max(8, Math.round(rect.height * scale));
    const c = document.createElement("canvas");
    c.width = cw;
    c.height = ch;
    const g = c.getContext("2d");
    if (!g) return;
    g.font = font(100);
    const metrics = lines.map((l) => g.measureText(l));
    const lineH = Math.max(...metrics.map((m) => m.actualBoundingBoxAscent + m.actualBoundingBoxDescent));
    const gap = lineH * 0.16;
    const total = lineH * lines.length + gap * (lines.length - 1);
    const widest = Math.max(...metrics.map((m) => m.actualBoundingBoxRight + m.actualBoundingBoxLeft));
    const k = Math.min((cw * 0.995) / widest, ch / total);
    g.font = font(100 * k);
    g.fillStyle = "#fff";
    g.textBaseline = "alphabetic";
    lines.forEach((line, i) => {
      const m = metrics[i];
      if (!m) return;
      const top = i * (lineH + gap) * k;
      g.fillText(line, m.actualBoundingBoxLeft * k, top + m.actualBoundingBoxAscent * k);
    });
    gl.bindTexture(gl.TEXTURE_2D, maskTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    head = [rect.left, rect.top + window.scrollY, rect.width, rect.height];
    hasMask = true;
    // A headline that was not there a moment ago assembles out of the field again.
    if (h.el !== lastHeadline) assembleStart = performance.now();
    lastHeadline = h.el;
    kick();
  }

  function layout() {
    dirty = false;
    calm.fill(0);
    let n = 0;
    for (const el of host.calm) {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > H || r.width === 0) continue;
      calm.set([r.left, r.top, r.right, r.bottom], n * 4);
      if (++n === 4) break;
    }
    const s = host.solid?.getBoundingClientRect();
    if (s && s.width > 0) solid = [s.left + s.width / 2, s.top + s.height / 2, Math.min(s.width, s.height) * 0.5];
    const mid = H * 0.5;
    const sections = host.sections;
    let target = sections[0]?.regime ?? host.regime;
    sections.forEach((section, i) => {
      const r = section.el.getBoundingClientRect();
      if (r.top > mid) return;
      target = section.regime;
      const next = sections[i + 1];
      if (next && r.bottom > mid) {
        const frac = (mid - r.top) / Math.max(r.height, 1);
        const edge = Math.min(1, Math.max(0, (frac - 0.78) / 0.22));
        target = section.regime + (next.regime - section.regime) * smooth(edge);
      }
    });
    regimeTarget = target;
  }

  function draw(now: number) {
    if (dirty) layout();
    const time = reduced ? STILL_TIME : (now - t0) / 1000;
    if (reduced) {
      regime = Math.round(regimeTarget);
      pointer.s = 0;
    } else {
      regime += (regimeTarget - regime) * 0.12;
      if (Math.abs(regimeTarget - regime) < 0.001) regime = regimeTarget;
      if (now - pointer.moved > 2600) {
        // Nobody at the controls: the magnet drifts on its own.
        const k = time * 0.33;
        pointer.tx = W * (0.62 + 0.26 * Math.sin(k));
        pointer.ty = H * (0.48 + 0.3 * Math.sin(k * 1.7 + 0.6));
        pointer.ts = 0.5;
      }
      pointer.x += (pointer.tx - pointer.x) * 0.14;
      pointer.y += (pointer.ty - pointer.y) * 0.14;
      pointer.s += (pointer.ts - pointer.s) * 0.06;
    }
    const assemble = reduced ? 1 : assembleStart < 0 ? 0 : Math.min(1, (now - assembleStart) / ASSEMBLE_MS);
    const ease = 1 - (1 - assemble) ** 3;
    const index = Math.round(regime);
    if (index !== lastRegimeIndex) {
      lastRegimeIndex = index;
      setFieldRegimeIndex(index);
    }

    gl.useProgram(fieldProg);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, cols, rows);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, maskTex);
    gl.uniform1i(uf.uMask ?? null, 0);
    gl.uniform4f(uf.uView ?? null, W, H, cell, time);
    gl.uniform1f(uf.uRegime ?? null, regime);
    gl.uniform4f(uf.uPointer ?? null, pointer.x, pointer.y, pointer.s, 0);
    gl.uniform4f(uf.uHead ?? null, head[0] ?? 0, head[1] ?? 0, head[2] ?? 1, head[3] ?? 1);
    gl.uniform3f(uf.uHeadMix ?? null, ease, hasMask ? 1 : 0, window.scrollY);
    gl.uniform4f(uf.uSolid ?? null, solid[0] ?? 0, solid[1] ?? 0, solid[2] ?? 100, look.solid);
    gl.uniform1f(uf.uGain ?? null, host.quiet ? gain * QUIET : gain);
    gl.uniform4fv(uf.uCalm ?? null, calm);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.useProgram(markProg);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D, fieldTex);
    gl.uniform1i(um.uField ?? null, 0);
    gl.uniform4f(um.uView ?? null, W, H, cell, dpr);
    gl.uniform2f(um.uSize ?? null, cols, rows);
    gl.uniform1i(um.uMark ?? null, look.mark);
    gl.uniform3f(um.uFg ?? null, ...fg);
    gl.uniform3f(um.uAccent ?? null, ...accent);
    gl.uniform3f(um.uBg ?? null, ...bg);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (!ready) {
      ready = true;
      events.onReady();
    }
  }

  function frame(now: number) {
    raf = 0;
    if (dead) return;
    odd = !odd;
    // A backdrop does not need sixty frames a second.
    if (!host.quiet || odd || reduced) draw(now);
    if (!reduced && document.visibilityState === "visible") raf = requestAnimationFrame(frame);
  }

  function kick() {
    if (!raf && !dead) raf = requestAnimationFrame(frame);
  }

  // ── events ─────────────────────────────────────────────────────────────
  const onScroll = () => {
    dirty = true;
    kick();
  };
  const onResize = () => {
    resize();
    dirty = true;
    void buildMask();
    kick();
  };
  const onPointer = (e: PointerEvent) => {
    pointer.tx = e.clientX;
    pointer.ty = e.clientY;
    pointer.ts = 1;
    pointer.moved = performance.now();
  };
  const onLeave = () => {
    pointer.moved = -1e9;
  };
  const onVisibility = () => kick();
  const onLost = (e: Event) => {
    e.preventDefault();
    destroy();
    events.onLost();
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize);
  window.addEventListener("pointermove", onPointer, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("webglcontextlost", onLost);
  const stopTheme = watchTheme(() => {
    // Let the new attributes cascade before reading the variables.
    requestAnimationFrame(() => {
      readTheme();
      dirty = true;
      void buildMask();
      kick();
    });
  });
  const stopReduced = watchReducedMotion(() => {
    reduced = prefersReducedMotion(canvas);
    kick();
  });
  const fontsReady = () => {
    dirty = true;
    void buildMask();
  };
  void document.fonts.ready.then(fontsReady);
  // A page arrived, left, or moved what it registers.
  const stopHost = onFieldChanged(() => {
    dirty = true;
    void buildMask();
    kick();
  });
  // Content that loads late moves the registered boxes without a scroll.
  const sizes = new ResizeObserver(() => {
    dirty = true;
    kick();
  });
  sizes.observe(document.body);

  readTheme();
  resize();
  pointer.x = pointer.tx = W * 0.7;
  pointer.y = pointer.ty = H * 0.5;
  void buildMask();
  kick();

  function destroy() {
    if (dead) return;
    dead = true;
    if (raf) cancelAnimationFrame(raf);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("pointermove", onPointer);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    document.removeEventListener("visibilitychange", onVisibility);
    canvas.removeEventListener("webglcontextlost", onLost);
    stopTheme();
    stopReduced();
    stopHost();
    sizes.disconnect();
  }

  return { destroy };
}
