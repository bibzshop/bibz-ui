import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./styles.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { allIconSets } from "@/registry/core/lib/icons/icon-sets";
import { ThemeProvider } from "@/registry/core/lib/theme";
import { FontLoader } from "./fonts";
import { router } from "./router";

const root = document.getElementById("root");
if (!root) throw new Error("#root missing");
createRoot(root).render(
  <StrictMode>
    <ThemeProvider
      iconSets={allIconSets}
      defaultTheme={{ fonts: { body: "geist", display: "geist", code: "geist-mono" } }}
    >
      <FontLoader />
      <RouterProvider router={router} />
    </ThemeProvider>
  </StrictMode>,
);
