"use client";
/**
 * Auth OTP — the verification step after a sign-in or a sign-up, on the
 * `auth-shell` pattern: a 6-digit code in `input-otp` boxes (submitted when
 * complete), a resend link with a countdown, a backup-code mode, "trust this
 * device", and a wrong-code error that clears the boxes. Adapted from Myne's
 * `two-factor-form.tsx`; presentational: `onVerify` returns an error message
 * when the code is refused.
 *
 *   <AuthOtp destination="c•••@company.com"
 *     onVerify={async (code, { trust, backup }) => (await verify(code, trust)).error?.message}
 *     onResend={() => sendCode()} onBack={() => navigate("/login")} />
 */
import * as React from "react";

import { Checkbox } from "@/registry/base/ui/checkbox";
import { Field, FieldLabel } from "@/registry/base/ui/field";
import { Input } from "@/registry/base/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/registry/base/ui/input-otp";
import { Label } from "@/registry/base/ui/label";
import { AUTH_SCENE_SHELL, AuthScene } from "@/registry/blocks/ui/auth-scene";
import { ArrowLeft, NotebookPen } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import {
  AuthAlert,
  AuthBrand,
  AuthDescription,
  AuthFooter,
  AuthHeader,
  AuthLink,
  AuthShell,
  AuthStep,
  AuthSubmit,
  AuthTitle,
} from "@/registry/patterns/ui/auth-shell";

const BRAND = <AuthBrand logo={<NotebookPen />} name="Fieldnote" />;

const ASIDE = (
  <AuthScene scene="lighthouse" title="We never ask you for this code.">
    Not by phone, not in a chat. If somebody does, it isn’t us: close the page and write to security@fieldnote.app.
  </AuthScene>
);

const FOOTER = (
  <AuthFooter>
    <span>© 2026 Fieldnote</span>
    <a href="#privacy">Privacy</a>
    <a href="#help">Help</a>
  </AuthFooter>
);

export interface AuthOtpLabels {
  /** A short line above the title; empty by default. */
  step: string;
  title: string;
  description: (destination: string) => string;
  backupTitle: string;
  backupDescription: string;
  code: string;
  backupCode: string;
  trust: string;
  submit: string;
  submitting: string;
  resend: string;
  resendIn: (seconds: number) => string;
  resent: string;
  useBackup: string;
  useCode: string;
  back: string;
}

export const AUTH_OTP_LABELS: AuthOtpLabels = {
  step: "",
  title: "Enter your code",
  description: (destination) => `We sent it to ${destination}. It works for 10 minutes.`,
  backupTitle: "Use a backup code",
  backupDescription: "One of the ten you saved when you turned on two-step verification.",
  code: "Verification code",
  backupCode: "Backup code",
  trust: "Trust this device for 30 days",
  submit: "Verify",
  submitting: "Verifying…",
  resend: "Send a new code",
  resendIn: (s) => `Send a new code in 0:${String(s).padStart(2, "0")}`,
  resent: "A new code is on its way.",
  useBackup: "Use a backup code",
  useCode: "Use the code we sent",
  back: "Back to sign in",
};

/** A callback may return (or resolve to) an error message; anything else means it worked. */
type Outcome = unknown;

export interface AuthOtpProps {
  layout?: "centered" | "split";
  /** Where the code went, already masked: "c•••@company.com", "+33 6 •• •• •• 42". */
  destination?: string;
  length?: number;
  onVerify?: (code: string, options: { trust: boolean; backup: boolean }) => Outcome;
  /** The resend link; may return an error message. `null` hides it. */
  onResend?: (() => Outcome) | null;
  /** Seconds before the first resend is allowed, and between resends. */
  resendDelay?: number;
  /** Shows the backup-code switch. */
  allowBackup?: boolean;
  onBack?: () => void;
  error?: string;
  brand?: React.ReactNode;
  aside?: React.ReactNode;
  footer?: React.ReactNode;
  labels?: Partial<AuthOtpLabels>;
  /** Visual material & interaction effect applied to the auth surface and controls. */
  effect?: EffectProp;
  className?: string;
}

export function AuthOtp({
  layout = "centered",
  destination = "c•••@halden.io",
  length = 6,
  onVerify,
  onResend = () => {},
  resendDelay = 30,
  allowBackup = true,
  onBack,
  error,
  brand = BRAND,
  aside = ASIDE,
  footer = FOOTER,
  labels: labelsProp,
  effect,
  className,
}: AuthOtpProps) {
  const scopedEffect = effect && effect !== "inherit" ? effect : undefined;
  const l = { ...AUTH_OTP_LABELS, ...labelsProp };
  const id = React.useId();
  const [backup, setBackup] = React.useState(false);
  const [code, setCode] = React.useState("");
  const [trust, setTrust] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [formError, setFormError] = React.useState<string | undefined>(undefined);
  const [notice, setNotice] = React.useState<string | undefined>(undefined);
  const [wait, setWait] = React.useState(resendDelay);

  React.useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const verify = async (value: string) => {
    if (pending) return;
    setPending(true);
    setFormError(undefined);
    setNotice(undefined);
    try {
      const answer = await onVerify?.(value, { trust, backup });
      const message = typeof answer === "string" ? answer : undefined;
      if (message) {
        setFormError(message);
        setCode("");
      }
    } finally {
      setPending(false);
    }
  };

  const resend = async () => {
    setFormError(undefined);
    const answer = await onResend?.();
    const message = typeof answer === "string" ? answer : undefined;
    if (message) setFormError(message);
    else setNotice(l.resent);
    setWait(resendDelay);
  };

  const complete = backup ? code.replace(/[\s-]/g, "").length >= 8 : code.length === length;
  const shownError = formError ?? error;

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
        <AuthTitle>{backup ? l.backupTitle : l.title}</AuthTitle>
        <AuthDescription>{backup ? l.backupDescription : l.description(destination)}</AuthDescription>
      </AuthHeader>

      <form
        data-slot="auth-otp-form"
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (complete) void verify(code);
        }}
      >
        {shownError ? <AuthAlert>{shownError}</AuthAlert> : null}
        {notice && !shownError ? <AuthAlert tone="info">{notice}</AuthAlert> : null}
        {backup ? (
          <Field>
            <FieldLabel htmlFor={`${id}-backup`}>{l.backupCode}</FieldLabel>
            <Input
              id={`${id}-backup`}
              autoFocus
              autoComplete="off"
              spellCheck={false}
              placeholder="xxxxx-xxxxx"
              className="font-mono tracking-[0.2em]"
              value={code}
              disabled={pending}
              onChange={(e) => setCode(e.target.value)}
            />
          </Field>
        ) : (
          <Field>
            <FieldLabel htmlFor={`${id}-code`}>{l.code}</FieldLabel>
            <InputOTP
              id={`${id}-code`}
              autoFocus
              maxLength={length}
              value={code}
              disabled={pending}
              inputMode="numeric"
              pattern="^[0-9]*$"
              aria-invalid={shownError ? true : undefined}
              onChange={setCode}
              onComplete={(value: string) => void verify(value)}
              containerClassName="w-full justify-between"
            >
              <InputOTPGroup className="flex-1">
                {Array.from({ length: Math.ceil(length / 2) }, (_, i) => (
                  <InputOTPSlot
                    key={i}
                    index={i}
                    aria-invalid={shownError ? true : undefined}
                    className="h-12 w-auto flex-1 text-lg"
                  />
                ))}
              </InputOTPGroup>
              <InputOTPSeparator className="text-muted-foreground" />
              <InputOTPGroup className="flex-1">
                {Array.from({ length: Math.floor(length / 2) }, (_, i) => (
                  <InputOTPSlot
                    key={i}
                    index={i + Math.ceil(length / 2)}
                    aria-invalid={shownError ? true : undefined}
                    className="h-12 w-auto flex-1 text-lg"
                  />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </Field>
        )}
        <div className="flex items-center gap-2">
          <Checkbox id={`${id}-trust`} checked={trust} onCheckedChange={(v) => setTrust(v === true)} />
          <Label htmlFor={`${id}-trust`} className="font-normal text-muted-foreground">
            {l.trust}
          </Label>
        </div>
        <AuthSubmit
          pending={pending}
          pendingLabel={l.submitting}
          disabled={pending || !complete}
          {...effectProps(effect)}
          className={effectClass(effect)}
        >
          {l.submit}
        </AuthSubmit>
        <div className="flex flex-col items-center gap-2">
          {onResend && !backup ? (
            wait > 0 ? (
              <span className="text-sm text-muted-foreground tabular-nums">{l.resendIn(wait)}</span>
            ) : (
              <AuthLink onClick={() => void resend()}>{l.resend}</AuthLink>
            )
          ) : null}
          {allowBackup ? (
            <AuthLink
              onClick={() => {
                setBackup((b) => !b);
                setCode("");
                setFormError(undefined);
              }}
            >
              {backup ? l.useCode : l.useBackup}
            </AuthLink>
          ) : null}
        </div>
      </form>

      {onBack ? (
        <AuthLink className="inline-flex items-center gap-1.5 self-center" onClick={onBack}>
          <ArrowLeft aria-hidden className="size-3.5" />
          {l.back}
        </AuthLink>
      ) : null}
    </AuthShell>
  );
}
