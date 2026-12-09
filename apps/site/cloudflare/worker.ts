/**
 * The SPA fallback: files of `dist/` are served without it; only a path that matches
 * none lands here and gets the app.
 *
 * Not `not_found_handling: "single-page-application"`: it would answer a missing
 * `/assets/*` chunk (a tab opened before a deploy) or a missing registry item
 * (`/r/<name>.json`, read by the shadcn CLI) with index.html in 200.
 */
interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

const FILES_ONLY = ["/assets/", "/r/"];

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (FILES_ONLY.some((prefix) => url.pathname.startsWith(prefix)))
      return new Response("Not found", { status: 404 });
    // "/" lands here too: `html_handling: "none"` serves exact file paths only.
    return env.ASSETS.fetch(new Request(new URL("/index.html", url), request));
  },
};
