"use client";
/**
 * Auth login — a finished sign-in screen on the `auth-shell` pattern: email
 * and password (with "Forgot password?"), or a magic link instead, a row of
 * OAuth buttons, a passkey button, field and form errors, a "check your
 * inbox" state after a link is sent. Adapted from Myne's `login-form.tsx`;
 * presentational: no auth client, every action is a callback that may return
 * an error message.
 *
 *   <AuthLogin
 *     providers={[{ id: "sso", label: "Continue with SSO", icon: <Building2 /> }]}
 *     onSubmit={async ({ email, password }) => (await signIn(email, password)).error?.message}
 *     onForgotPassword={() => navigate("/forgot")} onSignUp={() => navigate("/signup")} />
 *
 * The fixtures (brand, providers, aside copy) are at the top; replace them by props.
 */
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/registry/base/ui/field";
import { Input } from "@/registry/base/ui/input";
import { Label } from "@/registry/base/ui/label";
import { PasswordInput } from "@/registry/base/ui/password-input";
import { Fingerprint, KeyRound, Mail, MailOpen, NotebookPen } from "@/registry/core/lib/icons";
import { cn, effectClass, effectProps, type EffectProp } from "@/registry/core/lib/utils";
import {
  AuthAlert,
  AuthAside,
  AuthBrand,
  AuthDescription,
  AuthDivider,
  AuthFooter,
  AuthHeader,
  AuthLink,
  type AuthProviderOption,
  AuthProviderButton,
  AuthProviders,
  AuthShell,
  AuthStep,
  AuthSubmit,
  AuthSwitch,
  AuthTitle,
} from "@/registry/patterns/ui/auth-shell";

// ── Data ────────────────────────────────────────────────────────────────────

/** A neutral monogram standing in for a provider's mark: put the real logo from your own assets. */
function Monogram({ letter }: { letter: string }) {
  return (
    <span
      aria-hidden
      className="flex size-4 items-center justify-center rounded-sm bg-foreground text-[0.6rem] font-bold text-background"
    >
      {letter}
    </span>
  );
}

const PROVIDERS: AuthProviderOption[] = [
  { id: "google", label: "Google", icon: <Monogram letter="G" /> },
  { id: "github", label: "GitHub", icon: <Monogram letter="H" /> },
];

const BRAND = <AuthBrand logo={<NotebookPen />} name="Fieldnote" />;

const ASIDE = (
  <AuthAside
    eyebrow="Fieldnote for teams"
    headline="Every decision, written down once."
    tagline="Meeting notes, specs and decisions in one searchable place, linked to the work they shaped."
    meta={["SOC 2 Type II", "EU data residency", "99.95% uptime"]}
    footer={
      <figure className="mt-4 max-w-md rounded-(--card-radius) border border-line bg-background/70 p-4 text-sm">
        <blockquote className="text-pretty">
          “We stopped re-arguing last quarter’s decisions. The answer is one search away.”
        </blockquote>
        <figcaption className="mt-2 text-xs text-muted-foreground">Inès Moreau, Head of Product at Halden</figcaption>
      </figure>
    }
  />
);

const FOOTER = (
  <AuthFooter>
    <span>© 2026 Fieldnote</span>
    <a href="#terms">Terms</a>
    <a href="#privacy">Privacy</a>
    <a href="#help">Help</a>
  </AuthFooter>
);

// ── Presentation ────────────────────────────────────────────────────────────

export interface AuthLoginValues {
  email: string;
  password: string;
  remember: boolean;
}

export interface AuthLoginLabels {
  step: string;
  title: string;
  description: string;
  email: string;
  password: string;
  remember: string;
  forgot: string;
  submit: string;
  submitting: string;
  magicTitle: string;
  magicDescription: string;
  magicSubmit: string;
  magicSubmitting: string;
  usePassword: string;
  useMagicLink: string;
  passkey: string;
  continueWith: (provider: string) => string;
  divider: string;
  noAccount: string;
  signUp: string;
  sentTitle: string;
  sentDescription: (email: string) => string;
  resend: string;
  back: string;
  emailRequired: string;
  emailInvalid: string;
  passwordRequired: string;
}

export const AUTH_LOGIN_LABELS: AuthLoginLabels = {
  step: "Welcome back",
  title: "Sign in to Fieldnote",
  description: "Use your work email, or continue with your provider.",
  email: "Email",
  password: "Password",
  remember: "Keep me signed in for 30 days",
  forgot: "Forgot password?",
  submit: "Sign in",
  submitting: "Signing in…",
  magicTitle: "Sign in with a link",
  magicDescription: "We’ll email you a link that signs you in, no password needed.",
  magicSubmit: "Email me a link",
  magicSubmitting: "Sending…",
  usePassword: "Use a password instead",
  useMagicLink: "Email me a sign-in link instead",
  passkey: "Sign in with a passkey",
  continueWith: (provider) => `Continue with ${provider}`,
  divider: "or",
  noAccount: "New to Fieldnote?",
  signUp: "Create an account",
  sentTitle: "Check your inbox",
  sentDescription: (email) => `We sent a sign-in link to ${email}. It expires in 15 minutes.`,
  resend: "Resend the link",
  back: "Back to sign in",
  emailRequired: "Enter your email address.",
  emailInvalid: "That doesn’t look like an email address.",
  passwordRequired: "Enter your password.",
};

/** A callback may return (or resolve to) an error message; anything else means it worked. */
type Outcome = unknown;

export interface AuthLoginProps {
  layout?: "centered" | "split";
  /** "password" (default) or "magic-link"; controlled with `onModeChange`. */
  mode?: "password" | "magic-link";
  defaultMode?: "password" | "magic-link";
  onModeChange?: (mode: "password" | "magic-link") => void;
  providers?: AuthProviderOption[];
  /** Marks a provider id, or "email" or "passkey", with "Last used". */
  lastUsed?: string;
  onProvider?: (id: string) => Outcome;
  /** The passkey button calls this; `null` hides the button. */
  onPasskey?: (() => Outcome) | null;
  onSubmit?: (values: AuthLoginValues) => Outcome;
  /** The magic-link option calls this; `null` hides the option. */
  onMagicLink?: ((email: string) => Outcome) | null;
  onForgotPassword?: () => void;
  onSignUp?: () => void;
  /** A form-level error from outside (an expired session, a locked account). */
  error?: string;
  defaultEmail?: string;
  brand?: React.ReactNode;
  aside?: React.ReactNode;
  footer?: React.ReactNode;
  labels?: Partial<AuthLoginLabels>;
  /** Visual material & interaction effect applied to the auth surface and controls. */
  effect?: EffectProp;
  className?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthLogin({
  layout = "centered",
  mode: modeProp,
  defaultMode = "password",
  onModeChange,
  providers = PROVIDERS,
  lastUsed,
  onProvider,
  onPasskey = () => {},
  onSubmit,
  onMagicLink = () => {},
  onForgotPassword,
  onSignUp,
  error,
  defaultEmail = "",
  brand = BRAND,
  aside = ASIDE,
  footer = FOOTER,
  labels: labelsProp,
  effect,
  className,
}: AuthLoginProps) {
  const scopedEffect = effect && effect !== "inherit" ? effect : undefined;
  const l = { ...AUTH_LOGIN_LABELS, ...labelsProp };
  const id = React.useId();
  const [innerMode, setInnerMode] = React.useState(defaultMode);
  const mode = modeProp ?? innerMode;
  const setMode = (next: "password" | "magic-link") => {
    if (modeProp === undefined) setInnerMode(next);
    onModeChange?.(next);
    setErrors({});
    setFormError(undefined);
  };
  const [email, setEmail] = React.useState(defaultEmail);
  const [password, setPassword] = React.useState("");
  const [remember, setRemember] = React.useState(true);
  const [errors, setErrors] = React.useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = React.useState<string | undefined>(undefined);
  const [pending, setPending] = React.useState<string | null>(null);
  const [sentTo, setSentTo] = React.useState<string | null>(null);

  const run = async (key: string, action: () => Outcome) => {
    setPending(key);
    setFormError(undefined);
    try {
      const answer = await action();
      const message = typeof answer === "string" ? answer : undefined;
      if (message) setFormError(message);
      return !message;
    } finally {
      setPending(null);
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    if (!email.trim()) next.email = l.emailRequired;
    else if (!EMAIL.test(email.trim())) next.email = l.emailInvalid;
    if (mode === "password" && !password) next.password = l.passwordRequired;
    setErrors(next);
    if (next.email || next.password) return;
    if (mode === "magic-link") {
      if (onMagicLink && (await run("magic", () => onMagicLink(email.trim())))) setSentTo(email.trim());
      return;
    }
    await run("submit", () => onSubmit?.({ email: email.trim(), password, remember }));
  };

  if (sentTo) {
    return (
      <AuthShell
        layout={layout}
        brand={brand}
        aside={aside}
        footer={footer}
        data-effect={scopedEffect}
        className={className}
      >
        <div
          data-slot="auth-login-sent"
          {...effectProps(effect)}
          className={cn(
            "flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary transition-colors duration-base ease-standard",
            effectClass(effect),
          )}
        >
          <MailOpen aria-hidden className="size-5" />
        </div>
        <AuthHeader>
          <AuthTitle>{l.sentTitle}</AuthTitle>
          <AuthDescription>{l.sentDescription(sentTo)}</AuthDescription>
        </AuthHeader>
        {formError ? <AuthAlert>{formError}</AuthAlert> : null}
        <div className="flex flex-col gap-2">
          <Button
            variant="outline"
            className="h-10"
            disabled={pending !== null}
            onClick={() => void run("magic", () => onMagicLink?.(sentTo))}
          >
            <Mail aria-hidden />
            {l.resend}
          </Button>
          <Button variant="ghost" className="h-10" onClick={() => setSentTo(null)}>
            {l.back}
          </Button>
        </div>
      </AuthShell>
    );
  }

  const shownError = formError ?? error;
  const magic = mode === "magic-link";

  return (
    <AuthShell
      layout={layout}
      brand={brand}
      aside={aside}
      footer={footer}
      data-effect={scopedEffect}
      className={className}
    >
      <AuthHeader>
        <AuthStep>{l.step}</AuthStep>
        <AuthTitle>{magic ? l.magicTitle : l.title}</AuthTitle>
        <AuthDescription>{magic ? l.magicDescription : l.description}</AuthDescription>
      </AuthHeader>

      {providers.length > 0 || onPasskey ? (
        <>
          <AuthProviders columns={providers.length === 2 ? 2 : 1}>
            {providers.map((p) => (
              <AuthProviderButton
                key={p.id}
                icon={p.icon}
                lastUsed={lastUsed === p.id}
                pending={pending === p.id}
                disabled={pending !== null}
                onClick={() => void run(p.id, () => onProvider?.(p.id))}
              >
                {providers.length === 2 ? p.label : l.continueWith(p.label)}
              </AuthProviderButton>
            ))}
            {onPasskey ? (
              <AuthProviderButton
                icon={<Fingerprint aria-hidden />}
                lastUsed={lastUsed === "passkey"}
                pending={pending === "passkey"}
                pendingLabel="Waiting for your device…"
                disabled={pending !== null}
                className={providers.length === 2 ? "col-span-2" : undefined}
                onClick={() => void run("passkey", onPasskey)}
              >
                {l.passkey}
              </AuthProviderButton>
            ) : null}
          </AuthProviders>
          <AuthDivider>{l.divider}</AuthDivider>
        </>
      ) : null}

      <form data-slot="auth-login-form" noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-5">
        {shownError ? <AuthAlert>{shownError}</AuthAlert> : null}
        <FieldGroup className="gap-4">
          <Field data-invalid={errors.email ? true : undefined}>
            <FieldLabel htmlFor={`${id}-email`}>{l.email}</FieldLabel>
            <Input
              id={`${id}-email`}
              type="email"
              inputMode="email"
              autoComplete="email webauthn"
              placeholder="you@company.com"
              value={email}
              aria-invalid={errors.email ? true : undefined}
              onChange={(e) => setEmail(e.target.value)}
            />
            {errors.email ? <FieldError>{errors.email}</FieldError> : null}
          </Field>
          {magic ? null : (
            <Field data-invalid={errors.password ? true : undefined}>
              <div className="flex items-center justify-between gap-3">
                <FieldLabel htmlFor={`${id}-password`}>{l.password}</FieldLabel>
                {onForgotPassword ? (
                  <AuthLink className="text-xs" onClick={onForgotPassword}>
                    {l.forgot}
                  </AuthLink>
                ) : null}
              </div>
              <PasswordInput
                id={`${id}-password`}
                autoComplete="current-password"
                value={password}
                aria-invalid={errors.password ? true : undefined}
                onChange={(e) => setPassword(e.target.value)}
              />
              {errors.password ? <FieldError>{errors.password}</FieldError> : null}
            </Field>
          )}
          {magic ? null : (
            <div className="flex items-center gap-2">
              <Checkbox id={`${id}-remember`} checked={remember} onCheckedChange={(v) => setRemember(v === true)} />
              <Label htmlFor={`${id}-remember`} className="font-normal text-muted-foreground">
                {l.remember}
              </Label>
            </div>
          )}
        </FieldGroup>
        <AuthSubmit
          pending={pending === "submit" || pending === "magic"}
          pendingLabel={magic ? l.magicSubmitting : l.submitting}
          disabled={pending !== null}
          {...effectProps(effect)}
          className={effectClass(effect)}
        >
          {magic ? l.magicSubmit : l.submit}
        </AuthSubmit>
        {onMagicLink ? (
          <AuthLink className="self-center" onClick={() => setMode(magic ? "password" : "magic-link")}>
            {magic ? (
              <span className="inline-flex items-center gap-1.5">
                <KeyRound aria-hidden className="size-3.5" />
                {l.usePassword}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <Mail aria-hidden className="size-3.5" />
                {l.useMagicLink}
              </span>
            )}
          </AuthLink>
        ) : null}
      </form>

      {onSignUp ? (
        <AuthSwitch>
          {l.noAccount}{" "}
          <button type="button" onClick={onSignUp}>
            {l.signUp}
          </button>
        </AuthSwitch>
      ) : null}
    </AuthShell>
  );
}
