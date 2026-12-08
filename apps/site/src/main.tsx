import "@fontsource-variable/dm-sans";
import "@fontsource-variable/figtree";
import "@fontsource-variable/fira-code";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@fontsource-variable/ibm-plex-sans";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/manrope";
import "@fontsource-variable/nunito";
import "@fontsource-variable/onest";
import "@fontsource-variable/space-grotesk";
import "@fontsource/ibm-plex-mono";
import "@fontsource/pixelify-sans";
import "@fontsource/silkscreen";
import "@fontsource/vt323";
import "./styles.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { allIconSets } from "@/registry/core/lib/icons/icon-sets";
import { ThemeProvider } from "@/registry/core/lib/theme";
import { router } from "./router";

const root = document.getElementById("root");
if (!root) throw new Error("#root missing");
createRoot(root).render(
  <StrictMode>
    <ThemeProvider
      iconSets={allIconSets}
      defaultTheme={{ fonts: { body: "geist", display: "geist", code: "geist-mono" } }}
    >
      <RouterProvider router={router} />
    </ThemeProvider>
  </StrictMode>,
);
