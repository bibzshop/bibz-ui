"use client";
/**
 * Error pages — the screens an app shows when something is not there: 404
 * (with a search), 500 (with an error id to copy), offline, maintenance (with
 * the expected return in `notice`) and no access (with "Request access" and the account
 * in use). Built on the library's `empty`; `visual="dither"` swaps the icon
 * for the `dither-empty-state` motif in a terminal-like layout. The copy for
 * each kind is in `ERROR_PAGE_CONTENT`; override any of it by props.
 *
 *   <ErrorPage kind="not-found" onHome={() => navigate("/")} onBack={() => history.back()}
 *     onSearch={(q) => navigate(`/search?q=${q}`)} />
 *   <ErrorPage kind="server-error" errorId={sentryId} onRetry={() => location.reload()} />
 */
import type * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { CopyButton } from "@/registry/base/ui/copy-button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/registry/base/ui/empty";
import { SearchInput } from "@/registry/base/ui/search-input";
import {
  ArrowLeft,
  ExternalLink,
  LockKeyhole,
  NotebookPen,
  OctagonAlert,
  SearchX,
  WifiOff,
  Wrench,
} from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { DitherEmptyState } from "@/registry/fx/ui/dither-empty-state";

// ── Data ────────────────────────────────────────────────────────────────────

export type ErrorPageKind = "not-found" | "server-error" | "offline" | "maintenance" | "forbidden";

export interface ErrorPageContent {
  code: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const ERROR_PAGE_CONTENT: Record<ErrorPageKind, ErrorPageContent> = {
  "not-found": {
    code: "404",
    title: "We can’t find that page",
    description: "It may have moved, or the link is wrong.",
    icon: SearchX,
  },
  "server-error": {
    code: "500",
    title: "Something went wrong on our side",
    description: "Your work is safe. Try again in a moment.",
    icon: OctagonAlert,
  },
  offline: {
    code: "Offline",
    title: "You’re offline",
    description: "Keep working: your changes are sent when you’re back.",
    icon: WifiOff,
  },
  maintenance: {
    code: "503",
    title: "Back shortly",
    description: "We’re updating the service.",
    icon: Wrench,
  },
  forbidden: {
    code: "403",
    title: "This page is private",
    description: "Ask its owner to share it with you.",
    icon: LockKeyhole,
  },
};

// ── Presentation ────────────────────────────────────────────────────────────

export interface ErrorPageProps extends Partial<Omit<ErrorPageContent, "icon">> {
  kind?: ErrorPageKind;
  /** "icon" (default) or "dither": the `dither-empty-state` motif. */
  visual?: "icon" | "dither";
  icon?: React.ReactNode;
  onHome?: () => void;
  onBack?: () => void;
  onRetry?: () => void;
  /** 404: shows a search field. */
  onSearch?: (query: string) => void;
  /** 403: the primary action. */
  onRequestAccess?: () => void;
  /** 403: "Switch account". */
  onSwitchAccount?: () => void;
  /** 403: the account in use. */
  account?: string;
  /** 500: an id support can trace, with a copy button. */
  errorId?: string;
  /** A status page link, shown on 500 and maintenance. */
  statusHref?: string;
  /** Maintenance: when it ends, e.g. "Back around 14:00 CET". */
  notice?: React.ReactNode;
  /** Extra actions after the built-in ones. */
  actions?: React.ReactNode;
  brand?: React.ReactNode;
  /** Links at the bottom of the page. */
  footer?: React.ReactNode;
  /** Visual material & interaction effect applied to the error screen surfaces and actions. */
  effect?: EffectProp;
  className?: string;
}

export function ErrorPage({
  kind = "not-found",
  visual = "icon",
  code,
  title,
  description,
  icon,
  onHome,
  onBack,
  onRetry,
  onSearch,
  onRequestAccess,
  onSwitchAccount,
  account,
  errorId,
  statusHref = "#status",
  notice,
  actions,
  brand,
  footer,
  effect,
  className,
}: ErrorPageProps) {
  const scopedEffect = effect && effect !== "inherit" ? effect : undefined;
  const content = ERROR_PAGE_CONTENT[kind];
  const Icon = content.icon;
  const text = {
    code: code ?? content.code,
    title: title ?? content.title,
    description: description ?? content.description,
  };

  const buttons = (
    <div data-slot="error-page-actions" className="flex flex-wrap items-center justify-center gap-2">
      {kind === "forbidden" && onRequestAccess ? <Button onClick={onRequestAccess}>Request access</Button> : null}
      {(kind === "server-error" || kind === "offline") && onRetry ? <Button onClick={onRetry}>Try again</Button> : null}
      {onHome ? (
        <Button variant={kind === "not-found" ? "default" : "outline"} onClick={onHome}>
          Go home
        </Button>
      ) : null}
      {onBack ? (
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft aria-hidden />
          Go back
        </Button>
      ) : null}
      {(kind === "server-error" || kind === "maintenance") && statusHref ? (
        <Button variant="ghost" asChild>
          <a href={statusHref}>
            Status page
            <ExternalLink aria-hidden />
          </a>
        </Button>
      ) : null}
      {kind === "forbidden" && onSwitchAccount ? (
        <Button variant="ghost" onClick={onSwitchAccount}>
          Switch account
        </Button>
      ) : null}
      {actions}
    </div>
  );

  const extras = (
    <>
      {kind === "not-found" && onSearch ? (
        <SearchInput
          aria-label="Search"
          placeholder="Search"
          className="w-full max-w-sm"
          onKeyDown={(e) => {
            if (e.key === "Enter") onSearch(e.currentTarget.value);
          }}
        />
      ) : null}
      {kind === "forbidden" && account ? (
        <p className="text-sm text-muted-foreground">
          Signed in as <span className="font-medium text-foreground">{account}</span>
        </p>
      ) : null}
      {kind === "maintenance" && notice ? <p className="text-sm tabular-nums">{notice}</p> : null}
      {kind === "server-error" && errorId ? (
        <div
          data-fx-surface=""
          {...effectProps(effect)}
          className={cn(
            "flex items-center gap-1 rounded-(--field-radius) bg-muted py-0.5 ps-3 pe-0.5 text-xs text-muted-foreground transition-colors duration-base ease-standard",
            effectClass(effect),
          )}
        >
          Reference <span className="font-mono text-foreground">{errorId}</span>
          <CopyButton value={errorId} label="Copy the reference" size="xs" />
        </div>
      ) : null}
    </>
  );

  return (
    <div
      data-slot="error-page"
      data-kind={kind}
      data-effect={scopedEffect}
      className={cn("@container/error flex min-h-full w-full flex-col text-foreground", className)}
    >
      <header className="flex h-14 shrink-0 items-center px-4 @md/error:px-6">
        {brand ?? (
          <span className="flex items-center gap-2 text-sm font-semibold">
            <span className="flex size-7 items-center justify-center rounded-(--button-radius) bg-primary text-primary-foreground">
              <NotebookPen className="size-3.5" />
            </span>
            Fieldnote
          </span>
        )}
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        {visual === "dither" ? (
          <div data-slot="error-page-dither" className="flex w-full max-w-md flex-col gap-6">
            <p className="type-display text-6xl font-semibold tracking-tighter tabular-nums @md/error:text-7xl">
              {text.code}
            </p>
            <DitherEmptyState title={text.title} description={text.description} className="items-start text-base" />
            <div className="flex flex-col items-start gap-4 [&_[data-slot=error-page-actions]]:justify-start">
              {extras}
              {buttons}
            </div>
          </div>
        ) : (
          <Empty className="max-w-lg gap-5 border-0 p-0 md:p-0">
            <EmptyHeader className="max-w-md gap-3">
              {icon || !/^\d+$/.test(text.code) ? (
                <EmptyMedia
                  variant="icon"
                  {...effectProps(effect)}
                  className={cn("size-14 rounded-full [&_svg:not([class*='size-'])]:size-6", effectClass(effect))}
                >
                  {icon ?? <Icon />}
                </EmptyMedia>
              ) : (
                <p
                  aria-hidden
                  className="type-display text-7xl leading-none font-semibold tracking-tighter tabular-nums @md/error:text-9xl"
                >
                  {text.code}
                </p>
              )}
              <EmptyTitle className="text-2xl font-semibold @md/error:text-3xl">{text.title}</EmptyTitle>
              <EmptyDescription className="text-base">{text.description}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent className="max-w-md gap-5">
              {extras}
              {buttons}
            </EmptyContent>
          </Empty>
        )}
      </main>

      <footer className="flex shrink-0 flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-5 text-xs text-muted-foreground [&_a:hover]:text-foreground [&_a:hover]:underline [&_a]:underline-offset-4">
        {footer ?? (
          <>
            <a href="#status">Status</a>
            <a href="#help">Help</a>
            <a href="#contact">Contact</a>
          </>
        )}
      </footer>
    </div>
  );
}
