/** Raw WebGL2 renderer (no library): one full-frame triangle and the shader of `shader.ts`. */
import { PATTERN_INDEX } from "@/registry/fx/lib/dither-kit/core";
import { ditherTokens as T } from "@/registry/fx/lib/dither-kit/tokens";
import { releaseWebgl } from "@/registry/fx/lib/fx-core/gl";
import type { DitherBackend, DitherFrame } from "./backend";
import { workWeight } from "./fields";
import { FRAGMENT_SOURCE, VERTEX_SOURCE } from "./shader";

const MODE_INDEX = { ambient: 0, embers: 1, scan: 2, noise: 3 } as const;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) === false) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Creates the WebGL2 renderer. `unavailable`: no WebGL2 context (the canvas can
 * still go 2D). `tainted`: the context exists but the shader failed (the canvas
 * can no longer give a 2D context: mount another one).
 */
export function createWebglBackend(canvas: HTMLCanvasElement): DitherBackend | "unavailable" | "tainted" {
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
  } catch {
    gl = null;
  }
  if (!gl) return "unavailable";
  const context = gl;

  const vs = compile(context, context.VERTEX_SHADER, VERTEX_SOURCE);
  const fs = compile(context, context.FRAGMENT_SHADER, FRAGMENT_SOURCE);
  const program = context.createProgram();
  if (!vs || !fs || !program) return "tainted";
  context.attachShader(program, vs);
  context.attachShader(program, fs);
  context.linkProgram(program);
  if (context.getProgramParameter(program, context.LINK_STATUS) === false) return "tainted";
  // biome-ignore lint/correctness/useHookAtTopLevel: `useProgram` is a WebGL call, not a React hook.
  context.useProgram(program);
  const vao = context.createVertexArray();
  context.bindVertexArray(vao);
  context.clearColor(0, 0, 0, 0);

  const loc = (name: string) => context.getUniformLocation(program, name);
  const uA = loc("uA");
  const uB = loc("uB");
  const uC = loc("uC");
  const uD = loc("uD");
  const uZone = loc("uZone");
  const uInk = loc("uInk");
  const uHot = loc("uHot");
  let dpr = 1;
  let disposed = false;

  return {
    kind: "webgl",
    resize(cssWidth, cssHeight, ratio) {
      dpr = ratio;
      canvas.width = Math.max(1, Math.round(cssWidth * ratio));
      canvas.height = Math.max(1, Math.round(cssHeight * ratio));
      context.viewport(0, 0, canvas.width, canvas.height);
    },
    draw(frame: DitherFrame) {
      if (disposed || context.isContextLost()) return;
      const { zone } = frame;
      context.uniform4f(uA, frame.width, frame.height, frame.time, dpr);
      context.uniform4f(uB, frame.cell, frame.gain, frame.activity, MODE_INDEX[frame.mode]);
      context.uniform4f(uC, frame.levels, PATTERN_INDEX[frame.pattern], frame.glow, workWeight(frame.activity));
      context.uniform4f(uD, frame.attention, T.ambient.pulseRate, frame.zoneFloor, 0);
      context.uniform4f(uZone, zone?.x0 ?? 0, zone?.y0 ?? 0, zone?.x1 ?? 0, zone?.y1 ?? 0);
      context.uniform4f(uInk, frame.ink[0], frame.ink[1], frame.ink[2], frame.ink[3]);
      context.uniform4f(uHot, frame.hot[0], frame.hot[1], frame.hot[2], frame.hot[3]);
      context.clear(context.COLOR_BUFFER_BIT);
      context.drawArrays(context.TRIANGLES, 0, 3);
    },
    clear() {
      if (disposed || context.isContextLost()) return;
      context.clear(context.COLOR_BUFFER_BIT);
    },
    dispose() {
      disposed = true;
      context.deleteProgram(program);
      context.deleteShader(vs);
      context.deleteShader(fs);
      context.deleteVertexArray(vao);
      releaseWebgl(context);
    },
  };
}
