"use client";

import type * as React from "react";
import { Alert, AlertDescription, AlertTitle } from "@/registry/base/ui/alert";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Card } from "@/registry/base/ui/card";
import { Spinner } from "@/registry/base/ui/spinner";
import { ArrowRight, CircleAlert, Info } from "@/registry/core/lib/icons";
/**
 * Auth shell — the frame and the small parts every sign-in, sign-up and
 * verification screen is made of. Adapted from Myne
 * (`packages/ui/src/components/auth/auth-shell.tsx`, `auth-primitives.tsx`,
 * `oauth-button.tsx`): the dither hero, the app brand, the motion and the
 * auth client are gone; brand, artwork and providers come in as slots.
 *
 * Two layouts: `centered` (a card in the middle of the page) and `split`
 * (the form column on the left, an `AuthAside` panel on the right from `lg`;
 * below `lg` the aside is hidden and the form takes the page).
 *
 *   <AuthShell layout="split" brand={<AuthBrand logo={<Logo />} name="Northwind" />}
 *     aside={<AuthAside eyebrow="…" headline="…" />} footer={<AuthFooter>…</AuthFooter>}>
 *     <AuthHeader><AuthTitle>Sign in</AuthTitle><AuthDescription>…</AuthDescription></AuthHeader>
 *     <AuthProviders><AuthProviderButton icon={…}>Continue with SSO</AuthProviderButton></AuthProviders>
 *     <AuthDivider />
 *     <form>… <AuthSubmit pending={pending}>Sign in</AuthSubmit></form>
 *   </AuthShell>
 *
 * Parts: AuthShell (`layout`, `brand`, `aside`, `footer`), AuthBrand (`logo`,
 * `name`, `asChild`), AuthHeader, AuthStep, AuthTitle, AuthDescription,
 * AuthAlert (`tone`), AuthProviders, AuthProviderButton (`icon`, `lastUsed`,
 * `pending`), AuthDivider, AuthSubmit (`pending`, `pendingLabel`), AuthSwitch
 * (the "No account? Sign up" line), AuthAside (`eyebrow`, `headline`,
 * `tagline`, `meta`, `children` as the artwork), AuthFooter.
 */
import { Slot } from "@/registry/core/lib/slot";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

/* ── shell ─────────────────────────────────────────────────────────────── */

export interface AuthShellProps extends React.ComponentProps<"div"> {
  layout?: "centered" | "split";
  /** Top-left mark: usually an `AuthBrand`. */
  brand?: React.ReactNode;
  /** The right panel of the split layout: usually an `AuthAside`. Ignored when centered. */
  aside?: React.ReactNode;
  /** Small print under the form: usually an `AuthFooter`. */
  footer?: React.ReactNode;
  /** Material surface effect modifier applied to the shell card / form surface. */
  effect?: EffectProp;
}

function AuthShell({
  layout = "centered",
  brand,
  aside,
  footer,
  effect,
  className,
  children,
  ...props
}: AuthShellProps) {
  if (layout === "split") {
    return (
      <div
        data-slot="auth-shell"
        data-layout="split"
        className={cn("@container/auth flex min-h-full w-full flex-col bg-background text-foreground", className)}
        {...props}
      >
        <div className="grid flex-1 @3xl/auth:grid-cols-[minmax(0,44fr)_minmax(0,56fr)]">
          <div
            data-slot="auth-shell-main"
            {...effectProps(effect)}
            className={cn(
              "flex min-h-full flex-col px-6 py-8 @sm/auth:px-10 @3xl/auth:border-e @3xl/auth:border-line @6xl/auth:px-16",
              effectClass(effect),
            )}
          >
            {brand ? <div data-slot="auth-shell-brand">{brand}</div> : null}
            <div className="flex flex-1 items-center py-10">
              <div
                data-slot="auth-shell-content"
                className="mx-auto flex w-full max-w-sm flex-col gap-6 @3xl/auth:mx-0"
              >
                {children}
              </div>
            </div>
            {footer}
          </div>
          {aside ? <div className="hidden min-h-full @3xl/auth:block">{aside}</div> : null}
        </div>
      </div>
    );
  }
  return (
    <div
      data-slot="auth-shell"
      data-layout="centered"
      className={cn(
        "@container/auth flex min-h-full w-full flex-col items-center justify-center gap-6 bg-background px-4 py-10 text-foreground",
        className,
      )}
      {...props}
    >
      {brand ? <div data-slot="auth-shell-brand">{brand}</div> : null}
      <Card
        data-slot="auth-shell-content"
        effect={effect}
        // On a phone the page is the card: no frame, and the fields reach the page's margins.
        className="w-full max-w-sm gap-6 px-8 py-8 @max-md/auth:border-0 @max-md/auth:bg-transparent! @max-md/auth:bg-none! @max-md/auth:p-0 @max-md/auth:shadow-none! @max-md/auth:backdrop-filter-none!"
      >
        {children}
      </Card>
      {footer}
    </div>
  );
}

/* ── brand ─────────────────────────────────────────────────────────────── */

function AuthBrand({
  logo,
  name,
  asChild = false,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & { logo?: React.ReactNode; name?: React.ReactNode; asChild?: boolean }) {
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="auth-brand"
      className={cn("flex items-center gap-2.5 type-display text-sm font-heading", className)}
      {...props}
    >
      {children ?? (
        <>
          {logo ? (
            <span
              data-slot="auth-brand-logo"
              className="flex size-8 items-center justify-center rounded-(--button-radius) bg-primary text-primary-foreground [&_svg]:size-4"
            >
              {logo}
            </span>
          ) : null}
          {name}
        </>
      )}
    </Comp>
  );
}

/* ── heading ───────────────────────────────────────────────────────────── */

function AuthHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="auth-header" className={cn("flex flex-col gap-1.5", className)} {...props} />;
}

/** A small kicker above the title: "Step 2 of 3", "Welcome back". */
function AuthStep({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="auth-step"
      className={cn("flex items-center gap-2 text-xs font-medium text-primary", className)}
      {...props}
    />
  );
}

function AuthTitle({ className, ...props }: React.ComponentProps<"h1">) {
  return (
    <h1
      data-slot="auth-title"
      className={cn("type-display text-2xl leading-tight font-heading text-balance", className)}
      {...props}
    />
  );
}

function AuthDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p data-slot="auth-description" className={cn("text-sm text-pretty text-muted-foreground", className)} {...props} />
  );
}

/* ── notices ───────────────────────────────────────────────────────────── */

/** An error or a notice above the form. `title` is optional; children are the message. */
function AuthAlert({
  tone = "error",
  title,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof Alert>, "variant" | "title"> & {
  tone?: "error" | "info";
  title?: React.ReactNode;
}) {
  return (
    <Alert
      data-slot="auth-alert"
      data-tone={tone}
      variant={tone === "error" ? "destructive" : "default"}
      className={className}
      {...props}
    >
      {tone === "error" ? <CircleAlert aria-hidden /> : <Info aria-hidden />}
      {title ? <AlertTitle>{title}</AlertTitle> : null}
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}

/* ── providers ─────────────────────────────────────────────────────────── */

/** The OAuth and passkey buttons, in one column or two. */
function AuthProviders({ columns = 1, className, ...props }: React.ComponentProps<"div"> & { columns?: 1 | 2 }) {
  return (
    <div
      data-slot="auth-providers"
      className={cn("grid gap-2", columns === 2 && "grid-cols-2", className)}
      {...props}
    />
  );
}

/** A sign-in provider as the templates list them. */
export interface AuthProviderOption {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

export interface AuthProviderButtonProps extends React.ComponentProps<typeof Button> {
  /** The provider's mark, from your own assets (brand marks are not part of the library). */
  icon?: React.ReactNode;
  /** Shows a "Last used" badge: this browser signed in this way last time. */
  lastUsed?: boolean | string;
  pending?: boolean;
  pendingLabel?: string;
}

function AuthProviderButton({
  icon,
  lastUsed,
  pending = false,
  pendingLabel = "Redirecting…",
  variant = "outline",
  className,
  children,
  disabled,
  ...props
}: AuthProviderButtonProps) {
  return (
    <Button
      type="button"
      data-slot="auth-provider-button"
      variant={variant}
      disabled={disabled ?? pending}
      aria-busy={pending || undefined}
      className={cn("relative h-10 w-full gap-2.5 font-normal", className)}
      {...props}
    >
      {pending ? <Spinner /> : icon}
      {pending ? pendingLabel : children}
      {!pending && lastUsed ? (
        <Badge variant="secondary" size="sm" className="pointer-events-none absolute -top-2 end-2 border-line">
          {typeof lastUsed === "string" ? lastUsed : "Last used"}
        </Badge>
      ) : null}
    </Button>
  );
}

function AuthDivider({ className, children = "or", ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="auth-divider"
      className={cn("flex items-center gap-3 text-xs text-muted-foreground", className)}
      {...props}
    >
      <span aria-hidden className="h-px flex-1 bg-border" />
      {children}
      <span aria-hidden className="h-px flex-1 bg-border" />
    </div>
  );
}

/* ── submit ────────────────────────────────────────────────────────────── */

export interface AuthSubmitProps extends React.ComponentProps<typeof Button> {
  pending?: boolean;
  pendingLabel?: React.ReactNode;
  /** The trailing arrow; `false` to drop it. */
  arrow?: boolean;
}

function AuthSubmit({
  pending = false,
  pendingLabel,
  arrow = true,
  className,
  disabled,
  children,
  ...props
}: AuthSubmitProps) {
  return (
    <Button
      type="submit"
      data-slot="auth-submit"
      disabled={disabled ?? pending}
      aria-busy={pending || undefined}
      className={cn("group/submit h-10 w-full", className)}
      {...props}
    >
      {pending ? <Spinner /> : null}
      {pending ? (pendingLabel ?? children) : children}
      {pending || !arrow ? null : (
        <ArrowRight
          aria-hidden
          className="transition-[translate] duration-(--nerve-release) ease-(--nerve-ease-release) group-hover/submit:translate-x-0.5 motion-reduced:transition-none"
        />
      )}
    </Button>
  );
}

/** "No account yet? Sign up": a line of text with a link or a button inside. */
function AuthSwitch({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="auth-switch"
      className={cn(
        "text-center text-sm text-muted-foreground [&_a]:font-medium [&_a]:text-foreground [&_a]:underline-offset-4 [&_a:hover]:underline [&_button]:font-medium [&_button]:text-foreground [&_button]:underline-offset-4 [&_button:hover]:underline",
        className,
      )}
      {...props}
    />
  );
}

/** A quiet text button: "Forgot password?", "Use a backup code", "Resend". */
function AuthLink({ className, asChild = false, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="auth-link"
      {...(asChild ? {} : { type: "button" as const })}
      className={cn(
        "cursor-pointer rounded-[min(var(--button-radius),--spacing(1.5))] text-sm text-muted-foreground underline-offset-4 transition-colors outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

/* ── aside ─────────────────────────────────────────────────────────────── */

/** Registration marks in the corners of the aside, as on Myne's art panel. */
function CornerTicks() {
  const corner = "absolute size-4 border-foreground/25";
  return (
    <div aria-hidden className="pointer-events-none absolute inset-4 z-10">
      <span className={cn(corner, "start-0 top-0 border-s border-t")} />
      <span className={cn(corner, "end-0 top-0 border-e border-t")} />
      <span className={cn(corner, "start-0 bottom-0 border-s border-b")} />
      <span className={cn(corner, "end-0 bottom-0 border-e border-b")} />
    </div>
  );
}

export interface AuthAsideProps extends Omit<React.ComponentProps<"aside">, "title"> {
  eyebrow?: React.ReactNode;
  headline?: React.ReactNode;
  tagline?: React.ReactNode;
  /** Short claims in a strip under the copy. */
  meta?: readonly string[];
  /** A quote, a testimonial, a product shot: anything under the copy. */
  footer?: React.ReactNode;
}

/**
 * The art panel of the split layout. Children are the artwork behind the copy
 * (an image, an `Effect`, a gradient); without them a dotted field in the
 * accent stands in.
 */
function AuthAside({ eyebrow, headline, tagline, meta, footer, className, children, ...props }: AuthAsideProps) {
  return (
    <aside
      data-slot="auth-aside"
      className={cn("relative isolate flex h-full min-h-full flex-col overflow-hidden bg-muted", className)}
      {...props}
    >
      <div data-slot="auth-aside-art" aria-hidden className="absolute inset-0 -z-10">
        {children ?? (
          <div
            className="size-full"
            style={{
              backgroundImage:
                "radial-gradient(circle at center, color-mix(in oklab, var(--primary) 55%, transparent) 0 1.2px, transparent 1.8px)",
              backgroundSize: "14px 14px",
              maskImage: "radial-gradient(ellipse 80% 70% at 70% 30%, black 10%, transparent 75%)",
            }}
          />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-muted via-muted/40 to-transparent" />
      </div>
      <CornerTicks />
      <div className="mt-auto flex flex-col gap-5 p-10 @6xl/auth:p-14">
        {eyebrow ? <p className="text-sm font-medium text-primary">{eyebrow}</p> : null}
        {headline ? (
          <h2 className="type-display max-w-lg text-3xl leading-tight font-heading text-balance @6xl/auth:text-4xl">
            {headline}
          </h2>
        ) : null}
        {tagline ? (
          <p className="max-w-md text-sm leading-relaxed text-pretty text-muted-foreground">{tagline}</p>
        ) : null}
        {meta?.length ? (
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-5 text-xs text-muted-foreground">
            {meta.map((entry) => (
              <li key={entry} className="flex items-center gap-2">
                <span aria-hidden className="size-1 rounded-pill bg-primary" />
                {entry}
              </li>
            ))}
          </ul>
        ) : null}
        {footer}
      </div>
    </aside>
  );
}

/* ── footer ────────────────────────────────────────────────────────────── */

/** Small print and links under the form: terms, privacy, help, the copyright. */
function AuthFooter({ className, ...props }: React.ComponentProps<"footer">) {
  return (
    <footer
      data-slot="auth-footer"
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground [&_a]:underline-offset-4 [&_a:hover]:text-foreground [&_a:hover]:underline",
        className,
      )}
      {...props}
    />
  );
}

export {
  AuthAlert,
  AuthAside,
  AuthBrand,
  AuthDescription,
  AuthDivider,
  AuthFooter,
  AuthHeader,
  AuthLink,
  AuthProviderButton,
  AuthProviders,
  AuthShell,
  AuthStep,
  AuthSubmit,
  AuthSwitch,
  AuthTitle,
};
