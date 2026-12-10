/**
 * Zero-dependency WebGL2 renderer for FlexCarousel.
 *
 * Renders an infinite horizontal card ribbon where cards flow through
 * liquid-glass edge distortion (curved refraction, velocity squeeze/skew,
 * RGB chromatic dispersion). Clicking a card centers and expands it while
 * neighbors part sideways and the edge-bend melts away.
 */

export interface CarouselCardInstance {
  /** Center X in CSS px relative to viewport center. */
  x: number;
  /** Vertical lift in CSS px. */
  y: number;
  /** Width & height in CSS px. */
  w: number;
  h: number;
  /** Atlas cell origin (u0, v0). */
  uvX: number;
  uvY: number;
  /** Focus state for this card (0..1). */
  focused: number;
  /** Selected state (0 or 1). */
  selected: number;
}

export interface CarouselUniforms {
  width: number;
  height: number;
  velocity: number;
  edgeBend: number;
  velocitySkew: number;
  dispersion: number;
  focusGlobal: number;
  uvCellW: number;
  uvCellH: number;
  accent: readonly [number, number, number];
}

const VERT_SRC = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aUv;

layout(location = 2) in vec4 iRect;   // (x, y, w, h)
layout(location = 3) in vec4 iMeta;   // (uvX, uvY, focused, selected)

uniform vec2 uViewport;
uniform float uVelocity;
uniform float uEdgeBend;
uniform float uVelocitySkew;
uniform float uFocusGlobal;

out vec2 vUv;
out vec2 vAtlasUv;
out float vEdgeAmount;
out float vEdgeSign;
out float vFocused;
out float vSelected;
out float vAlpha;

void main() {
  float halfW = uViewport.x * 0.5;
  float halfH = uViewport.y * 0.5;

  // Base pixel coordinate of this vertex
  vec2 px = vec2(iRect.x + aPos.x * iRect.z, iRect.y + aPos.y * iRect.w);

  // Melt distortion smoothly when a card is expanded in focus
  float bendStrength = uEdgeBend * (1.0 - uFocusGlobal * 0.92);

  // Normalized horizontal position (-1..1 across viewport)
  float nx = px.x / max(1.0, halfW);
  float absNx = abs(nx);
  float edge = smoothstep(0.42, 1.08, absNx);

  // Liquid-glass edge lens: compress horizontally and curve vertically toward glass rim
  float squeeze = 1.0 - edge * edge * 0.24 * bendStrength;
  float curvedY = px.y * (1.0 + edge * edge * 0.18 * bendStrength * (0.6 + abs(aPos.y)));
  float curvedX = px.x * squeeze;

  // Smooth, bounded velocity-reactive slant along motion (0 when uVelocitySkew == 0)
  float vRaw = uVelocity / 1600.0;
  float vNorm = tanh(vRaw);
  float skewAmt = uVelocitySkew * (1.0 - uFocusGlobal);
  curvedX += aPos.y * vNorm * 16.0 * skewAmt;
  curvedY *= 1.0 - abs(vNorm) * 0.04 * skewAmt * (1.0 - iMeta.z);

  // Subtle Z lift for focused card
  float z = iMeta.z * 0.25 - edge * 0.15;

  vUv = aUv;
  vAtlasUv = iMeta.xy;
  vEdgeAmount = clamp(edge * bendStrength + abs(vNorm) * 0.22 * skewAmt, 0.0, 1.0);
  vEdgeSign = nx >= 0.0 ? 1.0 : -1.0;
  vFocused = iMeta.z;
  vSelected = iMeta.w;
  vAlpha = 1.0 - smoothstep(0.92, 1.18, absNx) * (1.0 - iMeta.z);

  gl_Position = vec4(curvedX / halfW, curvedY / halfH, -z, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

uniform sampler2D uAtlas;
uniform vec2 uUvCell;
uniform float uDispersion;
uniform vec3 uAccent;

in vec2 vUv;
in vec2 vAtlasUv;
in float vEdgeAmount;
in float vEdgeSign;
in float vFocused;
in float vSelected;
in float vAlpha;

out vec4 fragColor;

float roundedCard(vec2 uv) {
  vec2 p = abs(uv - 0.5) * 2.0;
  vec2 r = vec2(0.11, 0.085);
  float d = length(max(p - (1.0 - r), 0.0) / r);
  float aa = fwidth(d) * 1.4 + 0.015;
  return 1.0 - smoothstep(1.0 - aa, 1.0 + aa, d);
}

void main() {
  if (vAlpha < 0.01) discard;
  float mask = roundedCard(vUv);
  if (mask < 0.01) discard;

  // Liquid glass UV warp + chromatic RGB dispersion near viewport edges
  vec2 uvFlipped = vec2(vUv.x, 1.0 - vUv.y);
  float glassRefract = vEdgeAmount * vEdgeAmount * 0.045;
  vec2 refracted = uvFlipped;
  refracted.x = clamp(refracted.x + vEdgeSign * glassRefract * (vUv.x - 0.5), 0.01, 0.99);

  float disp = vEdgeAmount * uDispersion * 0.022;
  float r = texture(uAtlas, vAtlasUv + clamp(refracted + vec2(disp * vEdgeSign, 0.0), 0.005, 0.995) * uUvCell).r;
  float g = texture(uAtlas, vAtlasUv + refracted * uUvCell).g;
  float b = texture(uAtlas, vAtlasUv + clamp(refracted - vec2(disp * vEdgeSign, 0.0), 0.005, 0.995) * uUvCell).b;
  vec3 col = vec3(r, g, b);

  // Liquid glass specular caustic sheen along bent edges
  float caustic = pow(vEdgeAmount, 1.5) * (0.55 + 0.45 * sin(vUv.y * 3.14159));
  col += mix(vec3(0.95, 0.98, 1.0), uAccent, 0.25) * caustic * 0.26;

  // Crisp subtle glass border
  vec2 e = min(vUv, 1.0 - vUv);
  float rim = 1.0 - smoothstep(0.0, 0.032, min(e.x, e.y));
  col += vec3(1.0) * rim * (0.1 + vEdgeAmount * 0.16);

  // Selected / focused highlight border
  if (vSelected > 0.5 || vFocused > 0.5) {
    float ring = 1.0 - smoothstep(0.0, 0.035, min(e.x, e.y));
    col = mix(col, uAccent, ring * max(vSelected, vFocused * 0.65));
  }

  // Slight dimming of non-focused cards when one card is expanded
  fragColor = vec4(col, mask * vAlpha);
}
`;

const MAX_CARDS = 64;
const FLOATS_PER_CARD = 8;

function makeGrid(segX: number, segY: number) {
  const verts: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let iy = 0; iy <= segY; iy += 1) {
    const v = iy / segY;
    for (let ix = 0; ix <= segX; ix += 1) {
      const u = ix / segX;
      verts.push(u - 0.5, v - 0.5);
      uvs.push(u, v);
    }
  }
  const stride = segX + 1;
  for (let iy = 0; iy < segY; iy += 1) {
    for (let ix = 0; ix < segX; ix += 1) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }
  return {
    verts: new Float32Array(verts),
    uvs: new Float32Array(uvs),
    indices: new Uint16Array(indices),
  };
}

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

export interface FlexCarouselWebgl {
  uploadAtlas: (canvas: HTMLCanvasElement) => void;
  render: (cards: readonly CarouselCardInstance[], u: CarouselUniforms) => void;
  dispose: () => void;
}

export function createFlexCarouselWebgl(canvas: HTMLCanvasElement): FlexCarouselWebgl | null {
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      depth: true,
      premultipliedAlpha: false,
    });
  } catch {
    gl = null;
  }
  if (!gl) return null;

  const vs = compile(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }

  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }

  const grid = makeGrid(12, 12);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const posBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, grid.verts, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const uvBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
  gl.bufferData(gl.ARRAY_BUFFER, grid.uvs, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);

  const idxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, grid.indices, gl.STATIC_DRAW);

  const data = new Float32Array(MAX_CARDS * FLOATS_PER_CARD);
  const instBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);

  const stride = FLOATS_PER_CARD * 4;
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, 0);
  gl.vertexAttribDivisor(2, 1);

  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 4, gl.FLOAT, false, stride, 16);
  gl.vertexAttribDivisor(3, 1);

  gl.bindVertexArray(null);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const loc = {
    uViewport: gl.getUniformLocation(prog, "uViewport"),
    uVelocity: gl.getUniformLocation(prog, "uVelocity"),
    uEdgeBend: gl.getUniformLocation(prog, "uEdgeBend"),
    uVelocitySkew: gl.getUniformLocation(prog, "uVelocitySkew"),
    uFocusGlobal: gl.getUniformLocation(prog, "uFocusGlobal"),
    uAtlas: gl.getUniformLocation(prog, "uAtlas"),
    uUvCell: gl.getUniformLocation(prog, "uUvCell"),
    uDispersion: gl.getUniformLocation(prog, "uDispersion"),
    uAccent: gl.getUniformLocation(prog, "uAccent"),
  };

  const ctx = gl;

  return {
    uploadAtlas(atlasCanvas) {
      ctx.bindTexture(ctx.TEXTURE_2D, texture);
      ctx.texImage2D(ctx.TEXTURE_2D, 0, ctx.RGBA, ctx.RGBA, ctx.UNSIGNED_BYTE, atlasCanvas);
    },
    render(cards, u) {
      const count = Math.min(cards.length, MAX_CARDS);
      for (let i = 0; i < count; i += 1) {
        const c = cards[i]!;
        const o = i * FLOATS_PER_CARD;
        data[o + 0] = c.x;
        data[o + 1] = c.y;
        data[o + 2] = c.w;
        data[o + 3] = c.h;
        data[o + 4] = c.uvX;
        data[o + 5] = c.uvY;
        data[o + 6] = c.focused;
        data[o + 7] = c.selected;
      }

      ctx.viewport(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.clearColor(0, 0, 0, 0);
      ctx.clear(ctx.COLOR_BUFFER_BIT | ctx.DEPTH_BUFFER_BIT);
      ctx.enable(ctx.DEPTH_TEST);
      ctx.depthFunc(ctx.LEQUAL);
      ctx.enable(ctx.BLEND);
      ctx.blendFunc(ctx.SRC_ALPHA, ctx.ONE_MINUS_SRC_ALPHA);

      // biome-ignore lint/correctness/useHookAtTopLevel: WebGL2RenderingContext.useProgram is not a React hook
      ctx.useProgram(prog);
      ctx.uniform2f(loc.uViewport, u.width, u.height);
      ctx.uniform1f(loc.uVelocity, u.velocity);
      ctx.uniform1f(loc.uEdgeBend, u.edgeBend);
      ctx.uniform1f(loc.uVelocitySkew, u.velocitySkew);
      ctx.uniform1f(loc.uFocusGlobal, u.focusGlobal);
      ctx.uniform2f(loc.uUvCell, u.uvCellW, u.uvCellH);
      ctx.uniform1f(loc.uDispersion, u.dispersion);
      ctx.uniform3f(loc.uAccent, u.accent[0], u.accent[1], u.accent[2]);

      ctx.activeTexture(ctx.TEXTURE0);
      ctx.bindTexture(ctx.TEXTURE_2D, texture);
      ctx.uniform1i(loc.uAtlas, 0);

      ctx.bindVertexArray(vao);
      ctx.bindBuffer(ctx.ARRAY_BUFFER, instBuf);
      ctx.bufferSubData(ctx.ARRAY_BUFFER, 0, data.subarray(0, count * FLOATS_PER_CARD));
      ctx.drawElementsInstanced(ctx.TRIANGLES, grid.indices.length, ctx.UNSIGNED_SHORT, 0, count);
      ctx.bindVertexArray(null);
    },
    dispose() {
      ctx.deleteTexture(texture);
      ctx.deleteBuffer(posBuf);
      ctx.deleteBuffer(uvBuf);
      ctx.deleteBuffer(idxBuf);
      ctx.deleteBuffer(instBuf);
      ctx.deleteVertexArray(vao);
      ctx.deleteProgram(prog);
    },
  };
}
