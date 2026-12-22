"use client";

/**
 * Landing footer — the end of a marketing page: a last call to action, the links, a newsletter field,
 * the state of the service, and the name of the product written across the whole width.
 *
 *   <LandingFooter brand="Fieldnote" title="Write the next one down." groups={[…]}
 *     primaryAction={{ label: "Start a notebook", href: "/signup" }}
 *     onSubscribe={(email) => api.subscribe(email)} status={{ label: "All systems normal", tone: "done" }} />
 *
 * Props: `brand`, `title`, `description`, `primaryAction`, `secondaryAction`, `groups`
 * (`{ title, links: { label, href, badge? }[] }[]`), `onSubscribe(email)` (may return a promise: the
 * field waits, and shows the message of the error it throws; without it there is no field), `status`,
 * `legal`, `wordmark` (`false` hides the big name). Parts: LandingFooter, LandingNewsletter,
 * LandingWordmark. Stacks with `landing-hero`, `landing-features` and `pricing`.
 */
import * as React from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/registry/base/ui/input-group";
import { Spinner } from "@/registry/base/ui/spinner";
import { type Status, StatusIndicator } from "@/registry/base/ui/status-indicator";
import { ArrowRight, Check } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export interface LandingFooterAction {
  label: string;
  href?: string;
  onClick?: () => void;
}
export interface LandingFooterLink {
  label: string;
  href: string;
  badge?: string;
}
export interface LandingFooterGroup {
  title: string;
  links: LandingFooterLink[];
}

const link =
  "rounded-sm outline-none transition-colors duration-fast hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring";

export interface LandingNewsletterProps extends Omit<React.ComponentProps<"form">, "onSubmit" | "title"> {
  title?: React.ReactNode;
  /** Called with a valid address. A promise that rejects shows its message under the field. */
  onSubscribe: (email: string) => void | Promise<void>;
  labels?: { email?: string; submit?: string; done?: string; error?: string };
}

/** One field: idle, sending, done, refused. The height never changes. */
export function LandingNewsletter({
  title = "One letter a month",
  onSubscribe,
  labels: labelsProp,
  className,
  ...props
}: LandingNewsletterProps) {
  const labels = {
    email: "Your email",
    submit: "Subscribe",
    done: "You are on the list. The next one goes out on the 1st.",
    error: "That did not work. Try again in a moment.",
    ...labelsProp,
  };
  const id = React.useId();
  const [state, setState] = React.useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = React.useState("");
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (state === "sending") return;
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    setState("sending");
    try {
      await onSubscribe(email);
      setState("done");
      setMessage(labels.done);
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error && error.message ? error.message : labels.error);
    }
  };
  return (
    <form
      data-slot="landing-newsletter"
      data-state={state}
      onSubmit={submit}
      className={cn("grid max-w-sm content-start gap-2", className)}
      {...props}
    >
      <label htmlFor={id} className="text-sm font-medium">
        {title}
      </label>
      <InputGroup>
        <InputGroupInput
          id={id}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder={labels.email}
          readOnly={state === "sending" || state === "done"}
          aria-invalid={state === "error" || undefined}
          aria-describedby={`${id}-message`}
          onChange={() => state === "error" && setState("idle")}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton type="submit" size="icon-xs" aria-label={labels.submit} disabled={state === "done"}>
            {state === "sending" ? <Spinner /> : state === "done" ? <Check className="text-success" /> : <ArrowRight />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <p
        id={`${id}-message`}
        role="status"
        className={cn("min-h-8 text-xs text-muted-foreground", state === "error" && "text-destructive")}
      >
        {state === "done" || state === "error" ? message : null}
      </p>
    </form>
  );
}

/** The name across the whole width, its feet cut by the edge of the page. Decoration: hidden from readers. */
export function LandingWordmark({ children, className, ...props }: React.ComponentProps<"svg">) {
  const text = React.useRef<SVGTextElement>(null);
  const [box, setBox] = React.useState("0 -74 560 74");
  // The face depends on the style: the drawing is framed on what it really measures.
  // biome-ignore lint/correctness/useExhaustiveDependencies: another name is another width
  React.useLayoutEffect(() => {
    const node = text.current;
    if (!node?.getBBox) return;
    const measure = () => {
      const { x, width } = node.getBBox();
      if (width) setBox(`${x + 4} -76 ${width - 6} 70`);
    };
    measure();
    let live = true;
    void document.fonts?.ready.then(() => live && measure());
    const root = new MutationObserver(measure);
    root.observe(document.documentElement, { attributes: true, attributeFilter: ["data-skin", "style", "class"] });
    return () => {
      live = false;
      root.disconnect();
    };
  }, [children]);
  return (
    <svg
      aria-hidden
      data-slot="landing-wordmark"
      viewBox={box}
      className={cn(
        "block w-full overflow-hidden text-foreground/[0.07] select-none dark:text-foreground/10",
        className,
      )}
      {...props}
    >
      <text ref={text} fontSize="100" className="type-display fill-current font-heading">
        {children}
      </text>
    </svg>
  );
}

export interface LandingFooterProps extends Omit<React.ComponentProps<"footer">, "title"> {
  brand: string;
  /** The last thing the page says. */
  title?: React.ReactNode;
  description?: React.ReactNode;
  primaryAction?: LandingFooterAction;
  secondaryAction?: LandingFooterAction;
  groups?: LandingFooterGroup[];
  onSubscribe?: LandingNewsletterProps["onSubscribe"];
  newsletter?: Pick<LandingNewsletterProps, "title" | "labels">;
  status?: { label: string; tone?: Status; href?: string };
  /** Bottom line, left: the copyright and the legal links. */
  legal?: React.ReactNode;
  wordmark?: boolean;
}

export function LandingFooter({
  brand,
  title,
  description,
  primaryAction,
  secondaryAction,
  groups = [],
  onSubscribe,
  newsletter,
  status,
  legal = `© ${new Date().getFullYear()} ${brand}`,
  wordmark = true,
  className,
  ...props
}: LandingFooterProps) {
  const action = (item: LandingFooterAction, variant: "default" | "outline") =>
    item.href ? (
      <Button asChild size="lg" variant={variant}>
        <a href={item.href} onClick={item.onClick}>
          {item.label}
        </a>
      </Button>
    ) : (
      <Button size="lg" variant={variant} onClick={item.onClick}>
        {item.label}
      </Button>
    );
  return (
    <footer
      data-slot="landing-footer"
      className={cn("@container/landing w-full overflow-hidden text-foreground", className)}
      {...props}
    >
      <div className="mx-auto w-full max-w-6xl px-4 @3xl/landing:px-8">
        {title ? (
          <div
            data-slot="landing-footer-closing"
            className="grid gap-6 border-t border-line pt-14 pb-16 @3xl/landing:grid-cols-[minmax(0,1fr)_auto] @3xl/landing:items-end @3xl/landing:pt-20 @3xl/landing:pb-24"
          >
            <div className="grid gap-4">
              <h2 className="type-display max-w-[16ch] text-[clamp(2.125rem,6cqi,4.5rem)] leading-[1.04] font-heading text-balance">
                {title}
              </h2>
              {description ? <p className="max-w-[46ch] text-pretty text-muted-foreground">{description}</p> : null}
            </div>
            {primaryAction || secondaryAction ? (
              <div className="flex flex-wrap gap-2">
                {primaryAction ? action(primaryAction, "default") : null}
                {secondaryAction ? action(secondaryAction, "outline") : null}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="grid gap-x-12 gap-y-10 border-t border-line py-10 @4xl/landing:grid-cols-[minmax(0,1fr)_18rem]">
          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-x-8 gap-y-8 text-sm @2xl/landing:grid-cols-[repeat(auto-fit,minmax(8rem,1fr))]"
          >
            {groups.map((group) => (
              <div key={group.title}>
                <h3 className="font-medium">{group.title}</h3>
                <ul className="mt-2 text-muted-foreground">
                  {group.links.map((item) => (
                    <li key={item.label} className="flex items-center gap-2">
                      <a href={item.href} className={cn(link, "py-1 pointer-coarse:py-2.5")}>
                        {item.label}
                      </a>
                      {item.badge ? (
                        <Badge variant="soft" size="sm">
                          {item.badge}
                        </Badge>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
          {onSubscribe ? <LandingNewsletter onSubscribe={onSubscribe} {...newsletter} /> : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line py-5 text-xs text-muted-foreground">
          <div className="flex flex-wrap gap-x-4 gap-y-1 [&_a]:rounded-sm [&_a]:outline-none [&_a]:hover:text-foreground [&_a]:focus-visible:ring-2 [&_a]:focus-visible:ring-ring">
            {legal}
          </div>
          {status ? (
            <a href={status.href} className={cn(link, "flex items-center gap-2 py-1")}>
              <StatusIndicator status={status.tone ?? "done"} shape="dot" label="never" />
              {status.label}
            </a>
          ) : null}
        </div>

        {wordmark ? <LandingWordmark className="mt-4">{brand}</LandingWordmark> : null}
      </div>
    </footer>
  );
}
