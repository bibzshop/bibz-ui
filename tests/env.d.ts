// `import.meta.glob` for the tests: vite is only resolvable from apps/site, so
// `vite/client` cannot be referenced from the root tsconfig.
interface ImportMeta {
  glob<T>(pattern: string | string[], options: { eager: true; import?: string }): Record<string, T>;
  glob<T>(pattern: string | string[], options?: { eager?: false; import?: string }): Record<string, () => Promise<T>>;
}

// Demos import an item's stylesheet (the site's Vite handles it).
declare module "*.css";
