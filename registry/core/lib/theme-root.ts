"use client";
import { createContext } from "react";

/**
 * The element whose theme the components below wear: `null` for the page, the box
 * of a `ThemeScope` inside one. CSS follows by itself; this is for what JavaScript draws.
 *
 * In a file of its own: a server component reads `lib/utils` for `cn`, and a context
 * cannot be created there.
 */
export const ThemeRootContext = createContext<HTMLElement | null>(null);
