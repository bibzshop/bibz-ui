/**
 * Fragment shaders on plain 2D canvases. The page owns ONE WebGL2 context, off
 * screen: every effect draws its frame there, then copies it on its own canvas.
 * A browser keeps sixteen contexts and kills the oldest; twenty effects on a page
 * cost one here, and a program is compiled once however many canvases run it.
 *
 * Without WebGL2, `paintShader` answers `false` and the effect shows its fallback.
 */
import { createFrameLoop, type FrameLoop } from "./frames";

/** A number, a vector, or a flat list for an array of vectors. */
export type ShaderValue = number | readonly number[] | Float32Array;
export type ShaderUniforms = Readonly<Record<string, ShaderValue | ShaderPicture | null | undefined>>;

/** A picture a shader reads: rasterised once, uploaded once. */
export interface ShaderPicture {
  readonly source: HTMLCanvasElement;
  /** Bump it when `source` was drawn again. */
  version: number;
}

interface Program {
  readonly handle: WebGLProgram;
  readonly uniforms: ReadonlyMap<string, { location: WebGLUniformLocation; type: number }>;
}

interface Renderer {
  readonly gl: WebGL2RenderingContext;
  readonly canvas: HTMLCanvasElement;
  readonly programs: Map<string, Program | null>;
  readonly textures: WeakMap<ShaderPicture, { texture: WebGLTexture; version: number }>;
}

const VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
}`;

/**
 * What every shader starts with. `uSize`: the box in CSS px, `uDpr`: canvas pixels
 * per CSS px, `uTime`: seconds. Colours leave premultiplied (`ink(rgb, alpha)`).
 */
const HEADER = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uSize;
uniform vec2 uPixels;
uniform float uDpr;
uniform float uTime;
out vec4 outColor;
const float PI = 3.14159265;
/** CSS px from the top left corner. */
vec2 pixel() { return vec2(gl_FragCoord.x, uPixels.y - gl_FragCoord.y) / uDpr; }
/** The same place on a scale that fits a poster and a thin band alike. */
vec2 centred(vec2 px) { return (px - 0.5 * uSize) / (0.5 * sqrt(uSize.x * uSize.y)); }
vec4 ink(vec3 rgb, float a) { return vec4(rgb * a, a); }
uint scramble(uvec2 v) {
  uint h = v.x * 374761393u + v.y * 668265263u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  return h ^ (h >> 16u);
}
float hash(vec2 p) { return float(scramble(uvec2(ivec2(floor(p)))) & 0xffffu) / 65535.0; }
/** Gradient noise whose gradients turn with \`t\`: it boils in place instead of sliding. -1…1. */
float flow(vec2 p, float t) {
  vec2 i = floor(p);
  vec2 f = p - i;
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float v[4];
  for (int k = 0; k < 4; k++) {
    vec2 o = vec2(float(k & 1), float(k >> 1));
    float a = hash(i + o) * 2.0 * PI + t;
    v[k] = dot(vec2(cos(a), sin(a)), f - o);
  }
  return 1.45 * mix(mix(v[0], v[1], u.x), mix(v[2], v[3], u.x), u.y);
}
/** Rank of a cell in the ordered 8×8 matrix, 0…1. */
float bayer(ivec2 p) {
  int m = 0;
  for (int k = 0; k < 3; k++) {
    int x = (p.x >> k) & 1;
    int y = (p.y >> k) & 1;
    m |= ((x ^ y) << (5 - 2 * k)) | (y << (4 - 2 * k));
  }
  return (float(m) + 0.5) / 64.0;
}
/** OKLab to sRGB: colours mixed there never pass through grey. */
vec3 fromLab(vec3 c) {
  vec3 l = vec3(
    c.x + 0.3963377774 * c.y + 0.2158037573 * c.z,
    c.x - 0.1055613458 * c.y - 0.0638541728 * c.z,
    c.x - 0.0894841775 * c.y - 1.2914855480 * c.z);
  l = l * l * l;
  vec3 rgb = clamp(vec3(
    4.0767416621 * l.x - 3.3077115913 * l.y + 0.2309699292 * l.z,
    -1.2684380046 * l.x + 2.6097574011 * l.y - 0.3413193965 * l.z,
    -0.0041960863 * l.x - 0.7034186147 * l.y + 1.7076147010 * l.z), 0.0, 1.0);
  return mix(rgb * 12.92, 1.055 * pow(rgb, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, rgb));
}
`;

/** `undefined`: not asked yet. `null`: this browser has no WebGL2. */
let renderer: Renderer | null | undefined;

function getRenderer(): Renderer | null {
  if (renderer !== undefined) return renderer;
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
  } catch {
    gl = null;
  }
  // A GPU reset takes everything with it: the next frame starts over.
  canvas.addEventListener("webglcontextlost", () => {
    if (renderer?.canvas === canvas) renderer = undefined;
  });
  renderer = gl ? { gl, canvas, programs: new Map(), textures: new WeakMap() } : null;
  if (gl) gl.bindVertexArray(gl.createVertexArray());
  return renderer;
}

function getProgram({ gl, programs }: Renderer, fragment: string, vertex = VERTEX): Program | null {
  const key = vertex + fragment;
  const known = programs.get(key);
  if (known !== undefined) return known;
  const handle = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, HEADER + fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) continue;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
    gl.attachShader(handle, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(handle);
  if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
    programs.set(key, null);
    return null;
  }
  const uniforms = new Map<string, { location: WebGLUniformLocation; type: number }>();
  const count = gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(handle, i);
    const location = info && gl.getUniformLocation(handle, info.name);
    if (info && location) uniforms.set(info.name.replace("[0]", ""), { location, type: info.type });
  }
  const program = { handle, uniforms };
  programs.set(key, program);
  return program;
}

function bindPicture({ gl, textures }: Renderer, picture: ShaderPicture, unit: number): void {
  gl.activeTexture(gl.TEXTURE0 + unit);
  const known = textures.get(picture);
  const texture = known?.texture ?? gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  if (known?.version === picture.version) return;
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture.source);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  textures.set(picture, { texture, version: picture.version });
}

/** A cloud of points: where each goes (`gl_VertexID` says which), and how many. */
export interface ShaderPoints {
  /** After `POINTS_HEADER`: sets `gl_Position`, `gl_PointSize` and its own `out`s. */
  readonly vertex: string;
  readonly count: number;
}

const POINTS_HEADER = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uSize;
uniform vec2 uPixels;
uniform float uDpr;
uniform float uTime;
const float PI = 3.14159265;
uint scramble(uint v) {
  uint h = v * 374761393u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  return h ^ (h >> 16u);
}
/** A steady 0…1 for point \`i\`; another \`k\`, another number. */
float dice(int i, int k) { return float(scramble(uint(i) * 7u + uint(k)) & 0xffffu) / 65535.0; }
/** CSS px from the top left corner to clip space. */
vec4 place(vec2 px) { return vec4(px / uSize * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0); }
`;

/**
 * Draws `fragment` over the whole of `ctx`'s canvas, or once per point when `points` is
 * given. `false` when it could not.
 */
export function paintShader(
  ctx: CanvasRenderingContext2D,
  fragment: string,
  uniforms: ShaderUniforms,
  points?: ShaderPoints,
): boolean {
  const shared = getRenderer();
  const vertex = points && POINTS_HEADER + points.vertex;
  const program = shared && !shared.gl.isContextLost() ? getProgram(shared, fragment, vertex) : null;
  if (!shared || !program) return false;
  const { gl, canvas } = shared;
  const { width, height } = ctx.canvas;
  // Grows to the largest effect of the page and stays there: a resize throws the buffer away.
  if (canvas.width < width) canvas.width = width;
  if (canvas.height < height) canvas.height = height;
  gl.viewport(0, 0, width, height);
  // biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call, not a React hook.
  gl.useProgram(program.handle);
  let unit = 0;
  try {
    for (const [name, { location, type }] of program.uniforms) {
      const value = name === "uPixels" ? [width, height] : uniforms[name];
      if (value === undefined || value === null) continue;
      if (typeof value === "number") gl.uniform1f(location, value);
      else if ("source" in value) {
        bindPicture(shared, value, unit);
        gl.uniform1i(location, unit++);
      } else if (type === gl.FLOAT_VEC2) gl.uniform2fv(location, value as Float32Array);
      else if (type === gl.FLOAT_VEC3) gl.uniform3fv(location, value as Float32Array);
      else if (type === gl.FLOAT_VEC4) gl.uniform4fv(location, value as Float32Array);
      else gl.uniform1fv(location, value as Float32Array);
    }
  } catch {
    // A picture from another origin may not be read.
    return false;
  }
  if (points) {
    // Grains lie over one another; the buffer still holds what the last effect drew.
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.POINTS, 0, points.count);
    gl.disable(gl.BLEND);
  } else gl.drawArrays(gl.TRIANGLES, 0, 3);
  ctx.globalCompositeOperation = "copy";
  ctx.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
  return true;
}

/** A shader picture out of an image, at most `max` px a side. `null` while it has no size. */
export function shaderPicture(img: HTMLImageElement, max = 1024): ShaderPicture | null {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h) return null;
  const scale = Math.min(1, max / Math.max(w, h));
  const source = document.createElement("canvas");
  source.width = Math.max(1, Math.round(w * scale));
  source.height = Math.max(1, Math.round(h * scale));
  source.getContext("2d")?.drawImage(img, 0, 0, source.width, source.height);
  return { source, version: 0 };
}

export interface ShaderLoopOptions {
  /** The box the canvas fills: its size, its theme, and whether it is on screen. */
  readonly host: Element;
  readonly canvas: HTMLCanvasElement;
  readonly fragment: string;
  readonly fps: number;
  readonly animated?: boolean;
  /** Canvas pixels per CSS px. Default: the screen's, 2 at most. */
  readonly ratio?: (width: number, height: number) => number;
  /** Reads the theme: once at first, then on every change. */
  readonly retint?: () => void;
  /** The frame's values. `time` in seconds. */
  readonly uniforms: (time: number, dt: number, size: { width: number; height: number }) => ShaderUniforms;
  /** Whether the frame was painted; `false` once means the fallback stays. */
  readonly onPaint?: (painted: boolean) => void;
}

/** The most pixels an effect fills: a wall of colour does not need Retina. */
const MOST_PIXELS = 2.6e6;

export function screenRatio(width: number, height: number, most = 2): number {
  return Math.min(window.devicePixelRatio || 1, most, Math.sqrt(MOST_PIXELS / Math.max(1, width * height)));
}

/** Keeps a canvas painted by a shader: `createFrameLoop` around `paintShader`. */
export function createShaderLoop(options: ShaderLoopOptions): FrameLoop | null {
  const { host, canvas, fragment, fps, animated, uniforms, onPaint } = options;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const size = { width: 1, height: 1 };
  let ratio = 1;
  let painted: boolean | undefined;
  return createFrameLoop(host, {
    fps,
    ...(animated === undefined ? {} : { animated }),
    resize(width, height) {
      size.width = width;
      size.height = height;
      ratio = (options.ratio ?? screenRatio)(width, height);
      canvas.width = Math.max(1, Math.ceil(width * ratio - 0.01));
      canvas.height = Math.max(1, Math.ceil(height * ratio - 0.01));
      canvas.style.width = `${canvas.width / ratio}px`;
      canvas.style.height = `${canvas.height / ratio}px`;
    },
    retint: () => options.retint?.(),
    draw(time, dt) {
      const seconds = time / 1000;
      const done = paintShader(ctx, fragment, {
        uSize: [size.width, size.height],
        uDpr: ratio,
        uTime: seconds,
        ...uniforms(seconds, dt / 1000, size),
      });
      if (done !== painted) onPaint?.(done);
      painted = done;
    },
  });
}

/** The pointer over `host`, eased: an effect leans towards it instead of jumping. */
export interface EasedPointer {
  /** CSS px from the host's top left. */
  x: number;
  y: number;
  /** 0 away, 1 under a moving pointer. */
  energy: number;
  /** Advances by `dt` seconds. Read once per frame, before drawing. */
  step(dt: number): EasedPointer;
  dispose(): void;
}

/** Follows the pointer from the window: a layer behind content never receives its events. */
export function easedPointer(host: Element, linger = 0.9): EasedPointer {
  let clientX = 0;
  let clientY = 0;
  let inside = false;
  let known = false;
  const onMove = (event: PointerEvent) => {
    clientX = event.clientX;
    clientY = event.clientY;
    known = true;
    const box = host.getBoundingClientRect();
    inside = clientX >= box.left && clientX <= box.right && clientY >= box.top && clientY <= box.bottom;
  };
  const onLeave = () => {
    inside = false;
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  return {
    x: 0,
    y: 0,
    energy: 0,
    step(dt) {
      if (!known) return this;
      if (inside) {
        const box = host.getBoundingClientRect();
        const k = this.energy < 0.01 ? 1 : 1 - Math.exp(-dt * 9);
        this.x += (clientX - box.left - this.x) * k;
        this.y += (clientY - box.top - this.y) * k;
      }
      this.energy += ((inside ? 1 : 0) - this.energy) * (1 - Math.exp(-dt / (inside ? 0.18 : linger / 3)));
      if (!inside && this.energy < 0.004) this.energy = 0;
      return this;
    },
    dispose() {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    },
  };
}
