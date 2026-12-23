"use client";
/**
 * Auth signup — a finished sign-up screen on the `auth-shell` pattern: name,
 * work email, password with the library's strength meter and requirement
 * checklist (shown once the field is used), terms consent, OAuth buttons and a passkey option, field errors
 * and a server error ("this email already has an account"), then a "confirm
 * your email" state. Adapted from Myne's `register-form.tsx`; presentational:
 * every action is a callback that may return an error message.
 *
 *   <AuthSignup onSubmit={async (v) => (await register(v)).error?.message}
 *     onSignIn={() => navigate("/login")} onEnterCode={() => navigate("/verify")} />
 *
 * The fixtures (brand, providers, aside copy) are at the top; replace them by props.
 */
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/registry/base/ui/field";
import { Input } from "@/registry/base/ui/input";
import { Label } from "@/registry/base/ui/label";
import {
  PasswordInput,
  PasswordRequirements,
  PasswordStrength,
  passwordRequirements,
} from "@/registry/base/ui/password-input";
import { AUTH_SCENE_SHELL, AuthScene } from "@/registry/blocks/ui/auth-scene";
import { Fingerprint, GitBranch, MailOpen, NotebookPen } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import {
  AuthAlert,
  AuthBrand,
  AuthDescription,
  AuthDivider,
  AuthFooter,
  AuthHeader,
  AuthLink,
  AuthProviderButton,
  type AuthProviderOption,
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
      className="flex size-4 items-center justify-center rounded-sm bg-foreground text-2xs font-bold text-background"
    >
      {letter}
    </span>
  );
}

const PROVIDERS: AuthProviderOption[] = [
  { id: "google", label: "Google", icon: <Monogram letter="G" /> },
  { id: "github", label: "GitHub", icon: <GitBranch aria-hidden /> },
];

const BRAND = <AuthBrand logo={<NotebookPen />} name="Fieldnote" />;

const ASIDE = (
  <AuthScene scene="balloon" title="You leave with everything.">
    Import from Docs or Markdown today, export the same way whenever you like. Up to ten people during the trial.
  </AuthScene>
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

export interface AuthSignupValues {
  name: string;
  email: string;
  password: string;
}

export interface AuthSignupLabels {
  /** A short line above the title; empty by default. */
  step: string;
  title: string;
  description: string;
  name: string;
  email: string;
  password: string;
  terms: React.ReactNode;
  submit: string;
  submitting: string;
  passkey: string;
  divider: string;
  haveAccount: string;
  signIn: string;
  sentTitle: string;
  sentDescription: (email: string) => string;
  enterCode: string;
  back: string;
  nameRequired: string;
  emailRequired: string;
  emailInvalid: string;
  passwordWeak: string;
  termsRequired: string;
}

export const AUTH_SIGNUP_LABELS: AuthSignupLabels = {
  step: "",
  title: "Create your account",
  description: "Free for 14 days, no card needed.",
  name: "Full name",
  email: "Work email",
  password: "Password",
  terms: (
    <>
      I agree to the <a href="#terms">Terms of Service</a> and the <a href="#privacy">Privacy Policy</a>.
    </>
  ),
  submit: "Create account",
  submitting: "Creating your account…",
  passkey: "Sign up with a passkey",
  divider: "or",
  haveAccount: "Already have an account?",
  signIn: "Sign in",
  sentTitle: "Confirm your email",
  sentDescription: (email) => `We sent a 6-digit code and a confirmation link to ${email}.`,
  enterCode: "Enter the code",
  back: "Use a different email",
  nameRequired: "Tell us your name.",
  emailRequired: "Enter your work email.",
  emailInvalid: "That doesn’t look like an email address.",
  passwordWeak: "Choose a password that meets every requirement.",
  termsRequired: "Accept the terms to continue.",
};

/** A callback may return (or resolve to) an error message; anything else means it worked. */
type Outcome = unknown;

export interface AuthSignupProps {
  layout?: "centered" | "split";
  providers?: AuthProviderOption[];
  onProvider?: (id: string) => Outcome;
  /** Adds a passkey button that calls this. */
  onPasskey?: (() => Outcome) | null;
  onSubmit?: (values: AuthSignupValues) => Outcome;
  onSignIn?: () => void;
  /** The "Enter the code" button of the confirmation state (e.g. go to `auth-otp`). */
  onEnterCode?: (email: string) => void;
  /** Minimum password length, also given to the strength meter. */
  minLength?: number;
  error?: string;
  defaultValues?: Partial<AuthSignupValues>;
  brand?: React.ReactNode;
  aside?: React.ReactNode;
  footer?: React.ReactNode;
  labels?: Partial<AuthSignupLabels>;
  /** Visual material & interaction effect applied to the auth surface and controls. */
  effect?: EffectProp;
  className?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthSignup({
  layout = "centered",
  providers = PROVIDERS,
  onProvider,
  onPasskey = null,
  onSubmit,
  onSignIn,
  onEnterCode,
  minLength = 10,
  error,
  defaultValues,
  brand = BRAND,
  aside = ASIDE,
  footer = FOOTER,
  labels: labelsProp,
  effect,
  className,
}: AuthSignupProps) {
  const scopedEffect = effect && effect !== "inherit" ? effect : undefined;
  const l = { ...AUTH_SIGNUP_LABELS, ...labelsProp };
  const id = React.useId();
  const [values, setValues] = React.useState<AuthSignupValues>({
    name: defaultValues?.name ?? "",
    email: defaultValues?.email ?? "",
    password: defaultValues?.password ?? "",
  });
  // The rules only show once the field is used: before that they are noise.
  const [passwordUsed, setPasswordUsed] = React.useState(Boolean(defaultValues?.password));
  const [terms, setTerms] = React.useState(false);
  const [errors, setErrors] = React.useState<Partial<Record<keyof AuthSignupValues | "terms", string>>>({});
  const [formError, setFormError] = React.useState<string | undefined>(undefined);
  const [pending, setPending] = React.useState<string | null>(null);
  const [sentTo, setSentTo] = React.useState<string | null>(null);

  const set = (key: keyof AuthSignupValues) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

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

  const rules = React.useMemo(() => passwordRequirements(minLength), [minLength]);
  const meets = (pw: string) => rules.every((rule) => rule.test(pw));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    if (!values.name.trim()) next.name = l.nameRequired;
    if (!values.email.trim()) next.email = l.emailRequired;
    else if (!EMAIL.test(values.email.trim())) next.email = l.emailInvalid;
    if (!meets(values.password)) next.password = l.passwordWeak;
    if (!terms) next.terms = l.termsRequired;
    setErrors(next);
    if (Object.keys(next).length) return;
    const clean = { ...values, name: values.name.trim(), email: values.email.trim() };
    if (await run("submit", () => onSubmit?.(clean))) setSentTo(clean.email);
  };

  if (sentTo) {
    return (
      <AuthShell
        layout={layout}
        brand={brand}
        aside={aside}
        footer={footer}
        data-effect={scopedEffect}
        className={cn(layout === "split" && AUTH_SCENE_SHELL, className)}
      >
        <div
          data-slot="auth-signup-sent"
          {...effectProps(effect)}
          className={cn(
            "flex size-11 items-center justify-center rounded-(--button-radius) border border-line bg-surface-raised text-foreground shadow-raised surface-raised",
            effectClass(effect),
          )}
        >
          <MailOpen aria-hidden className="size-5" />
        </div>
        <AuthHeader>
          <AuthTitle>{l.sentTitle}</AuthTitle>
          <AuthDescription>{l.sentDescription(sentTo)}</AuthDescription>
        </AuthHeader>
        <div className="flex flex-col gap-2">
          {onEnterCode ? (
            <Button className="h-10" onClick={() => onEnterCode(sentTo)}>
              {l.enterCode}
            </Button>
          ) : null}
          <Button variant="ghost" className="h-10" onClick={() => setSentTo(null)}>
            {l.back}
          </Button>
        </div>
      </AuthShell>
    );
  }

  const shownError = formError ?? error;
  const showRules = passwordUsed || Boolean(errors.password);

  return (
    <AuthShell
      layout={layout}
      brand={brand}
      aside={aside}
      footer={footer}
      data-effect={scopedEffect}
      className={cn(layout === "split" && AUTH_SCENE_SHELL, className)}
    >
      <AuthHeader>
        {l.step ? <AuthStep>{l.step}</AuthStep> : null}
        <AuthTitle>{l.title}</AuthTitle>
        <AuthDescription>{l.description}</AuthDescription>
      </AuthHeader>

      {providers.length > 0 || onPasskey ? (
        <>
          <AuthProviders columns={providers.length === 2 ? 2 : 1}>
            {providers.map((p) => (
              <AuthProviderButton
                key={p.id}
                icon={p.icon}
                pending={pending === p.id}
                disabled={pending !== null}
                onClick={() => void run(p.id, () => onProvider?.(p.id))}
              >
                {p.label}
              </AuthProviderButton>
            ))}
            {onPasskey ? (
              <AuthProviderButton
                icon={<Fingerprint aria-hidden />}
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

      <form data-slot="auth-signup-form" noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-5">
        {shownError ? (
          <AuthAlert>
            {shownError}{" "}
            {onSignIn ? (
              <AuthLink className="text-current underline" onClick={onSignIn}>
                {l.signIn}
              </AuthLink>
            ) : null}
          </AuthAlert>
        ) : null}
        <FieldGroup className="gap-4">
          <Field data-invalid={errors.name ? true : undefined}>
            <FieldLabel htmlFor={`${id}-name`}>{l.name}</FieldLabel>
            <Input
              id={`${id}-name`}
              autoComplete="name"
              placeholder="Camille Durand"
              value={values.name}
              aria-invalid={errors.name ? true : undefined}
              onChange={set("name")}
            />
            {errors.name ? <FieldError>{errors.name}</FieldError> : null}
          </Field>
          <Field data-invalid={errors.email ? true : undefined}>
            <FieldLabel htmlFor={`${id}-email`}>{l.email}</FieldLabel>
            <Input
              id={`${id}-email`}
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="camille@company.com"
              value={values.email}
              aria-invalid={errors.email ? true : undefined}
              onChange={set("email")}
            />
            {errors.email ? <FieldError>{errors.email}</FieldError> : null}
          </Field>
          <Field data-invalid={errors.password ? true : undefined}>
            <FieldLabel htmlFor={`${id}-password`}>{l.password}</FieldLabel>
            <PasswordInput
              id={`${id}-password`}
              autoComplete="new-password"
              value={values.password}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={showRules ? `${id}-password-rules` : undefined}
              onFocus={() => setPasswordUsed(true)}
              onChange={set("password")}
            />
            {showRules ? (
              <div className="animate-in space-y-2 duration-base fade-in motion-reduce:animate-none">
                <PasswordStrength value={values.password} minLength={minLength} />
                <PasswordRequirements id={`${id}-password-rules`} value={values.password} requirements={rules} />
              </div>
            ) : null}
            {errors.password ? <FieldError>{errors.password}</FieldError> : null}
          </Field>
          <Field data-invalid={errors.terms ? true : undefined}>
            <div className="flex items-start gap-2">
              <Checkbox
                id={`${id}-terms`}
                checked={terms}
                aria-invalid={errors.terms ? true : undefined}
                onCheckedChange={(v) => setTerms(v === true)}
                className="mt-0.5"
              />
              <Label
                htmlFor={`${id}-terms`}
                className="block leading-snug font-normal text-muted-foreground [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4"
              >
                {l.terms}
              </Label>
            </div>
            {errors.terms ? <FieldError>{errors.terms}</FieldError> : null}
          </Field>
        </FieldGroup>
        <AuthSubmit
          pending={pending === "submit"}
          pendingLabel={l.submitting}
          disabled={pending !== null}
          {...effectProps(effect)}
          className={effectClass(effect)}
        >
          {l.submit}
        </AuthSubmit>
      </form>

      {onSignIn ? (
        <AuthSwitch>
          {l.haveAccount}{" "}
          <button type="button" onClick={onSignIn}>
            {l.signIn}
          </button>
        </AuthSwitch>
      ) : null}
    </AuthShell>
  );
}
