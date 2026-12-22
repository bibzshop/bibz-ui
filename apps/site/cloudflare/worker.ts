/**
 * The pages: files of `dist/` are served without it; only a path that matches none lands here.
 * It gets its own HTML when the build wrote one (`/components/button/index.html`, the app under
 * the page's title and description), the app otherwise.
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
    if (FILES_ONLY.some((prefix) => url.pathname.startsWith(prefix))) return new Response("Not found", { status: 404 });
    // `html_handling: "none"` serves exact file paths only: "/" and the pages land here.
    const path = url.pathname.replace(/\/+$/, "");
    const page = await env.ASSETS.fetch(new Request(new URL(`${path}/index.html`, url), request));
    if (page.status !== 404 || path === "") return page;
    return env.ASSETS.fetch(new Request(new URL("/index.html", url), request));
  },
};
