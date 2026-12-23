/**
 * App with login, shell, documents and settings: ready-made screens wired together
 * Add: auth-login app-shell page-shell settings-page button
 * Signed out, `AuthLogin` (its callbacks return an error message to show it); signed in, `AppShell` with one template per page. Each template keeps its sample data until you pass yours.
 */
import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { AppShell } from "@/registry/blocks/ui/app-shell";
import { AuthLogin } from "@/registry/blocks/ui/auth-login";
import { PageShell } from "@/registry/blocks/ui/page-shell";
import { SettingsPage } from "@/registry/blocks/ui/settings-page";

/** Pages the shell shows; without one it keeps its own home page. */
const PAGES: Record<string, React.ReactNode> = {
  docs: (
    <PageShell
      title="Documents"
      hideToolbar
      items={[]}
      emptyTitle="No documents yet"
      emptyDescription="Write the first one, or drop a file here."
      emptyAction={<Button size="sm">New document</Button>}
    />
  ),
  settings: <SettingsPage />,
};

export default function App() {
  const [signedIn, setSignedIn] = React.useState(false);
  const [page, setPage] = React.useState("home");

  if (!signedIn) {
    return (
      <AuthLogin
        onSubmit={async ({ email, password }) => {
          if (!email || password.length < 8) return "Wrong email or password.";
          setSignedIn(true);
        }}
        onForgotPassword={() => {}}
      />
    );
  }

  return (
    <div className="h-svh">
      <AppShell active={page} onNavigate={setPage} onSignOut={() => setSignedIn(false)}>
        {PAGES[page]}
      </AppShell>
    </div>
  );
}
