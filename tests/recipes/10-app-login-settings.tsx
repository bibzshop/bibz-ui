/**
 * App with login, shell and settings: three ready-made screens wired together
 * Add: auth-login app-shell settings-page
 * Signed out, `AuthLogin` (its callbacks return an error message to show it); signed in, `AppShell` with `SettingsPage` as its page when the user opens settings. Each template keeps its fixtures until you pass your data.
 */
import * as React from "react";
import { AppShell } from "@/registry/blocks/ui/app-shell";
import { AuthLogin } from "@/registry/blocks/ui/auth-login";
import { SettingsPage } from "@/registry/blocks/ui/settings-page";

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
        {page === "settings" ? <SettingsPage /> : undefined}
      </AppShell>
    </div>
  );
}
