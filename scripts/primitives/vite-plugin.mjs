/**
 * Renders registry code on another primitive library (docs/primitives.md), for the site
 * and the tests. A module imported with `?primitives=<id>` resolves each import inside
 * `registry/` to its twin for that library when one exists, and passes the query on, so
 * the whole tree below a demo runs on the library. `core/` stays shared (one theme
 * context for the page) except the files that have twins themselves.
 */
import { join } from "node:path";
import { DEFAULT_PRIMITIVES, OTHER_PRIMITIVES, ROOT, resolveFile } from "./index.mjs";

const registry = join(ROOT, "registry");
const core = join(registry, "core");
const QUERY = /[?&]primitives=([a-z-]+)/;

export function primitives() {
  return {
    name: "bibz-primitives",
    enforce: "pre",
    async resolveId(source, importer, options) {
      const id = importer && QUERY.exec(importer)?.[1];
      if (!id || id === DEFAULT_PRIMITIVES || !OTHER_PRIMITIVES.includes(id) || source.includes("?")) return null;
      const resolved = await this.resolve(source, importer.replace(/\?.*$/, ""), { ...options, skipSelf: true });
      if (!resolved || resolved.external) return resolved;
      const file = resolved.id.replace(/\?.*$/, "");
      if (!file.startsWith(registry) || !/\.(tsx?)$/.test(file)) return resolved;
      const twin = resolveFile(file, id);
      if (twin === file && file.startsWith(core)) return resolved;
      return `${twin}?primitives=${id}`;
    },
  };
}
