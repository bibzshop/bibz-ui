/**
 * The site's changelog keeps up with the package: its newest release is the
 * version of @bibzshop/ui, and every item a change names exists in the registry.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { RELEASES } from "../apps/site/src/changelog";

const root = join(import.meta.dirname, "..");
const pkg = JSON.parse(readFileSync(join(root, "packages/ui/package.json"), "utf8")) as { version: string };
const items = new Set(
  readdirSync(join(root, "registry"), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .flatMap((d) => {
      try {
        const reg = JSON.parse(readFileSync(join(root, "registry", d.name, "registry.json"), "utf8"));
        return (reg.items as { name: string }[]).map((i) => i.name);
      } catch {
        return [];
      }
    }),
);

describe("changelog", () => {
  it("opens on the package's version", () => {
    expect(RELEASES[0]?.version).toBe(pkg.version);
  });

  it("lists each version once, newest first", () => {
    const versions = RELEASES.map((r) => r.version);
    expect(new Set(versions).size).toBe(versions.length);
    const sorted = [...versions].sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    expect(versions).toEqual(sorted);
  });

  it("names only registry items", () => {
    const refs = RELEASES.flatMap((r) => r.changes.flatMap((c) => c.ref?.split(" · ") ?? []));
    expect(refs.filter((name) => !items.has(name))).toEqual([]);
  });
});
