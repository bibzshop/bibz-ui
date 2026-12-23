/**
 * Gives a WebGL context back to the browser, which keeps sixteen of them for the
 * whole page and otherwise frees one only when its canvas is collected. Waits a
 * task and checks the canvas really left: React StrictMode mounts an effect
 * twice on the same canvas, and a lost context cannot be asked for again.
 */
export function releaseWebgl(gl: WebGL2RenderingContext): void {
  const canvas = gl.canvas;
  setTimeout(() => {
    if (canvas instanceof HTMLCanvasElement && !canvas.isConnected)
      gl.getExtension("WEBGL_lose_context")?.loseContext();
  }, 0);
}
