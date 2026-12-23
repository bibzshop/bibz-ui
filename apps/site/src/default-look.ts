import type { Theme } from "@/registry/core/lib/theme";

/** What a first visit wears: read by the provider, and by the build for the script of the first paint. */
export const DEFAULT_LOOK: Partial<Theme> = { fonts: { body: "geist", display: "geist", code: "geist-mono" } };
