/**
 * The title and description of each page, in the tab and in shared links. The build writes the
 * same ones into a static file per page (`build/plugins.ts`), for what reads no JavaScript.
 */
import { useLayoutEffect } from "react";

export const SITE = "Bibz UI";
export const TAGLINE = "React components that change their whole look with one switch.";

const setMeta = (selector: string, value: string) =>
  document.head.querySelector<HTMLMetaElement>(selector)?.setAttribute("content", value);

export function Meta({ title, description = TAGLINE }: { title?: string; description?: string }) {
  const full = title ? `${title} · ${SITE}` : `${SITE}: ${TAGLINE}`;
  useLayoutEffect(() => {
    document.title = full;
    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', title ?? SITE);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[property="og:url"]', location.origin + location.pathname);
  }, [full, title, description]);
  return null;
}
