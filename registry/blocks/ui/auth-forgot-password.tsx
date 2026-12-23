"use client";
/**
 * Auth forgot password — ask for a reset link, then "check your inbox", on
 * the `auth-shell` pattern; and, with `step="reset"`, the page the link opens:
 * a new password with the strength meter and a confirmation. Adapted from
 * Myne's `forgot-password-form.tsx` and `reset-password-form.tsx`;
 * presentational: callbacks return an error message when they fail.
 *
 *   <AuthForgotPassword onRequest={(email) => api.requestReset(email)} onBack={() => navigate("/login")} />
 *   <AuthForgotPassword step="reset" onReset={(password) => api.reset(token, password)} />
 */
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/registry/base/ui/field";
import { Input } from "@/registry/base/ui/input";
import { PasswordInput, PasswordStrength } from "@/registry/base/ui/password-input";
import { AUTH_SCENE_SHELL, AuthScene } from "@/registry/blocks/ui/auth-scene";
import { ArrowLeft, CircleCheck, MailOpen, NotebookPen } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import {
  AuthAlert,
  AuthBrand,
  AuthDescription,
  AuthFooter,
  AuthHeader,
  AuthLink,
  AuthShell,
  AuthSubmit,
  AuthTitle,
} from "@/registry/patterns/ui/auth-shell";

const BRAND = <AuthBrand logo={<NotebookPen />} name="Fieldnote" />;

const ASIDE = (
  <AuthScene scene="trail" title="Your pages are where you left them.">
    A new password signs you out everywhere else. Nothing in your workspace changes.
  </AuthScene>
);

const FOOTER = (
  <AuthFooter>
    <span>© 2026 Fieldnote</span>
    <a href="#privacy">Privacy</a>
    <a href="#help">Help</a>
  </AuthFooter>
);

export interface AuthForgotPasswordLabels {
  title: string;
  description: string;
  email: string;
  submit: string;
  submitting: string;
  sentTitle: string;
  sentDescription: (email: string) => string;
  resend: string;
  resetTitle: string;
  resetDescription: string;
  newPassword: string;
  confirm: string;
  resetSubmit: string;
  resetSubmitting: string;
  doneTitle: string;
  doneDescription: string;
  continue: string;
  back: string;
  emailInvalid: string;
  tooShort: (min: number) => string;
  mismatch: string;
}

export const AUTH_FORGOT_PASSWORD_LABELS: AuthForgotPasswordLabels = {
  title: "Reset your password",
  description: "We’ll email you a link to choose a new one.",
  email: "Email",
  submit: "Send reset link",
  submitting: "Sending…",
  sentTitle: "Check your inbox",
  sentDescription: (email) =>
    `If an account exists for ${email}, a reset link is on its way. It expires in 30 minutes.`,
  resend: "Send it again",
  resetTitle: "Choose a new password",
  resetDescription: "Your other devices will be signed out.",
  newPassword: "New password",
  confirm: "Confirm the new password",
  resetSubmit: "Update password",
  resetSubmitting: "Updating…",
  doneTitle: "Password updated",
  doneDescription: "You can now sign in with your new password.",
  continue: "Continue to sign in",
  back: "Back to sign in",
  emailInvalid: "Enter a valid email address.",
  tooShort: (min) => `Use at least ${min} characters.`,
  mismatch: "The two passwords don’t match.",
};

/** A callback may return (or resolve to) an error message; anything else means it worked. */
type Outcome = unknown;

export interface AuthForgotPasswordProps {
  layout?: "centered" | "split";
  /** "request" (ask for the link, default) or "reset" (the page the link opens). */
  step?: "request" | "reset";
  onRequest?: (email: string) => Outcome;
  onReset?: (password: string) => Outcome;
  /** Back to sign in; also the button after a successful reset. */
  onBack?: () => void;
  minLength?: number;
  /** An error to show from the start, e.g. an expired link. */
  error?: string;
  defaultEmail?: string;
  brand?: React.ReactNode;
  aside?: React.ReactNode;
  footer?: React.ReactNode;
  labels?: Partial<AuthForgotPasswordLabels>;
  /** Visual material & interaction effect applied to the auth surface and controls. */
  effect?: EffectProp;
  className?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Badge({ children, effect }: { children: React.ReactNode; effect?: EffectProp }) {
  return (
    <div
      {...effectProps(effect)}
      className={cn(
        "flex size-11 items-center justify-center rounded-(--button-radius) border border-line bg-surface-raised text-foreground shadow-raised surface-raised [&_svg]:size-5",
        effectClass(effect),
      )}
    >
      {children}
    </div>
  );
}

export function AuthForgotPassword({
  layout = "centered",
  step = "request",
  onRequest,
  onReset,
  onBack,
  minLength = 10,
  error,
  defaultEmail = "",
  brand = BRAND,
  aside = ASIDE,
  footer = FOOTER,
  labels: labelsProp,
  effect,
  className,
}: AuthForgotPasswordProps) {
  const scopedEffect = effect && effect !== "inherit" ? effect : undefined;
  const l = { ...AUTH_FORGOT_PASSWORD_LABELS, ...labelsProp };
  const id = React.useId();
  const [email, setEmail] = React.useState(defaultEmail);
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [errors, setErrors] = React.useState<{ email?: string; password?: string; confirm?: string }>({});
  const [formError, setFormError] = React.useState<string | undefined>(error);
  const [pending, setPending] = React.useState(false);
  const [done, setDone] = React.useState(false);

  const run = async (action: () => Outcome) => {
    setPending(true);
    setFormError(undefined);
    try {
      const answer = await action();
      const message = typeof answer === "string" ? answer : undefined;
      if (message) setFormError(message);
      else setDone(true);
    } finally {
      setPending(false);
    }
  };

  const back = onBack ? (
    <AuthLink className="inline-flex items-center gap-1.5 self-center" onClick={onBack}>
      <ArrowLeft aria-hidden className="size-3.5" />
      {l.back}
    </AuthLink>
  ) : null;

  const shell = (children: React.ReactNode) => (
    <AuthShell
      layout={layout}
      brand={brand}
      aside={aside}
      footer={footer}
      data-effect={scopedEffect}
      className={cn(layout === "split" && AUTH_SCENE_SHELL, className)}
    >
      {children}
    </AuthShell>
  );

  if (step === "request" && done) {
    return shell(
      <>
        <Badge effect={effect}>
          <MailOpen aria-hidden />
        </Badge>
        <AuthHeader>
          <AuthTitle>{l.sentTitle}</AuthTitle>
          <AuthDescription>{l.sentDescription(email.trim())}</AuthDescription>
        </AuthHeader>
        {formError ? <AuthAlert>{formError}</AuthAlert> : null}
        <Button
          variant="outline"
          className="h-10"
          disabled={pending}
          onClick={() => void run(() => onRequest?.(email.trim()))}
        >
          {l.resend}
        </Button>
        {back}
      </>,
    );
  }

  if (step === "reset" && done) {
    return shell(
      <>
        <Badge effect={effect}>
          <CircleCheck aria-hidden />
        </Badge>
        <AuthHeader>
          <AuthTitle>{l.doneTitle}</AuthTitle>
          <AuthDescription>{l.doneDescription}</AuthDescription>
        </AuthHeader>
        {onBack ? (
          <Button className="h-10" onClick={onBack}>
            {l.continue}
          </Button>
        ) : null}
      </>,
    );
  }

  if (step === "reset") {
    return shell(
      <>
        <AuthHeader>
          <AuthTitle>{l.resetTitle}</AuthTitle>
          <AuthDescription>{l.resetDescription}</AuthDescription>
        </AuthHeader>
        <form
          data-slot="auth-reset-form"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            const next: typeof errors = {};
            if (password.length < minLength) next.password = l.tooShort(minLength);
            else if (confirm !== password) next.confirm = l.mismatch;
            setErrors(next);
            if (!next.password && !next.confirm) void run(() => onReset?.(password));
          }}
        >
          {formError ? <AuthAlert>{formError}</AuthAlert> : null}
          <FieldGroup className="gap-4">
            <Field data-invalid={errors.password ? true : undefined}>
              <FieldLabel htmlFor={`${id}-password`}>{l.newPassword}</FieldLabel>
              <PasswordInput
                id={`${id}-password`}
                autoComplete="new-password"
                value={password}
                aria-invalid={errors.password ? true : undefined}
                onChange={(e) => setPassword(e.target.value)}
              />
              <PasswordStrength value={password} minLength={minLength} />
              {errors.password ? <FieldError>{errors.password}</FieldError> : null}
            </Field>
            <Field data-invalid={errors.confirm ? true : undefined}>
              <FieldLabel htmlFor={`${id}-confirm`}>{l.confirm}</FieldLabel>
              <PasswordInput
                id={`${id}-confirm`}
                autoComplete="new-password"
                value={confirm}
                aria-invalid={errors.confirm ? true : undefined}
                onChange={(e) => setConfirm(e.target.value)}
              />
              {errors.confirm ? <FieldError>{errors.confirm}</FieldError> : null}
            </Field>
          </FieldGroup>
          <AuthSubmit
            pending={pending}
            pendingLabel={l.resetSubmitting}
            {...effectProps(effect)}
            className={effectClass(effect)}
          >
            {l.resetSubmit}
          </AuthSubmit>
        </form>
        {back}
      </>,
    );
  }

  return shell(
    <>
      <AuthHeader>
        <AuthTitle>{l.title}</AuthTitle>
        <AuthDescription>{l.description}</AuthDescription>
      </AuthHeader>
      <form
        data-slot="auth-forgot-form"
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          const bad = !EMAIL.test(email.trim());
          setErrors(bad ? { email: l.emailInvalid } : {});
          if (!bad) void run(() => onRequest?.(email.trim()));
        }}
      >
        {formError ? <AuthAlert>{formError}</AuthAlert> : null}
        <Field data-invalid={errors.email ? true : undefined}>
          <FieldLabel htmlFor={`${id}-email`}>{l.email}</FieldLabel>
          <Input
            id={`${id}-email`}
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            aria-invalid={errors.email ? true : undefined}
            onChange={(e) => setEmail(e.target.value)}
          />
          {errors.email ? <FieldError>{errors.email}</FieldError> : null}
        </Field>
        <AuthSubmit
          pending={pending}
          pendingLabel={l.submitting}
          {...effectProps(effect)}
          className={effectClass(effect)}
        >
          {l.submit}
        </AuthSubmit>
      </form>
      {back}
    </>,
  );
}
