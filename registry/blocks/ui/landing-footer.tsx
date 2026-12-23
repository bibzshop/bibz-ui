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
 * `legal`, `wordmark` (`false` hides the big name), `picture` (seen through its letters). Parts: LandingFooter, LandingNewsletter,
 * LandingWordmark. Stacks with `landing-hero`, `landing-features` and `pricing`.
 */
import * as React from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/registry/base/ui/input-group";
import { Picture } from "@/registry/base/ui/picture";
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

export interface LandingWordmarkProps extends Omit<React.ComponentProps<"div">, "children"> {
  children: string;
  /** A picture seen through the letters, in the page's render. Without one, the letters are a quiet tint. */
  src?: string;
  /** The same, for a dark page. */
  darkSrc?: string;
}

/** The name across the whole width, its feet cut by the edge of the page. Decoration: hidden from readers. */
export function LandingWordmark({ children, src, darkSrc, className, ...props }: LandingWordmarkProps) {
  const id = React.useId();
  const text = React.useRef<SVGTextElement>(null);
  const [box, setBox] = React.useState({ x: 0, width: 520 });
  // The face depends on the style: the drawing is framed on what it really measures.
  // biome-ignore lint/correctness/useExhaustiveDependencies: another name is another width
  React.useLayoutEffect(() => {
    const node = text.current;
    if (!node?.getBBox) return;
    const measure = () => {
      const { x, width } = node.getBBox();
      if (width) setBox({ x: x + 4, width: width - 6 });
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
  const letters = { fontSize: 100, className: "type-display font-heading" } as const;
  return (
    <div
      aria-hidden
      data-slot="landing-wordmark"
      className={cn("relative w-full overflow-hidden select-none", className)}
      style={{ aspectRatio: `${box.width} / 70` }}
      {...props}
    >
      <svg viewBox={`${box.x} -76 ${box.width} 70`} className="absolute inset-0 size-full">
        <title>{children}</title>
        <text
          ref={text}
          {...letters}
          className={cn(letters.className, src ? "fill-none" : "fill-foreground/[0.07] dark:fill-foreground/10")}
        >
          {children}
        </text>
        {src ? (
          <clipPath id={id} clipPathUnits="objectBoundingBox">
            <text {...letters} transform={`scale(${1 / box.width} ${1 / 70}) translate(${-box.x} 76)`}>
              {children}
            </text>
          </clipPath>
        ) : null}
      </svg>
      {src ? (
        <div className="absolute inset-0 bg-foreground/15" style={{ clipPath: `url(#${id})` }}>
          {[src, darkSrc].map((picture, night) =>
            picture ? (
              <Picture
                key={picture}
                src={picture}
                alt=""
                radius="none"
                className={cn(
                  // Where the picture is light the marks thin out: the tint behind them keeps the letter whole.
                  "size-full after:hidden [&_[data-slot=picture-marks]]:[--picture-paper:transparent]",
                  night ? "hidden dark:block" : darkSrc && "dark:hidden",
                )}
                imageClassName="h-full"
              />
            ) : null,
          )}
        </div>
      ) : null}
    </div>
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
  /** A picture seen through the letters of the wordmark; `darkSrc` for a dark page. */
  picture?: Pick<LandingWordmarkProps, "src" | "darkSrc">;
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
  picture,
  className,
  ...props
}: LandingFooterProps) {
  const action = (item: LandingFooterAction, variant: "default" | "outline") =>
    item.href ? (
      <Button asChild size="xl" variant={variant}>
        <a href={item.href} onClick={item.onClick}>
          {item.label}
        </a>
      </Button>
    ) : (
      <Button size="xl" variant={variant} onClick={item.onClick}>
        {item.label}
      </Button>
    );
  return (
    <footer
      data-slot="landing-footer"
      data-render-role="hero"
      className={cn("@container/landing w-full overflow-hidden text-foreground", className)}
      {...props}
    >
      <div className="mx-auto w-full max-w-6xl px-4 @3xl/landing:px-8">
        {title ? (
          <div
            data-slot="landing-footer-closing"
            className="grid gap-6 border-t border-line pt-14 pb-16 @3xl/landing:grid-cols-[minmax(0,1fr)_auto] @3xl/landing:items-end @3xl/landing:pt-20 @3xl/landing:pb-24"
          >
            <div className="grid gap-5">
              <h2 className="type-display max-w-[16ch] text-[clamp(2.5rem,7.4cqi,5.5rem)] leading-[1] font-heading text-balance">
                {title}
              </h2>
              {description ? (
                <p className="max-w-[46ch] text-pretty text-muted-foreground @3xl/landing:text-lg">{description}</p>
              ) : null}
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

        {wordmark ? (
          <LandingWordmark className="mt-6" {...picture}>
            {brand}
          </LandingWordmark>
        ) : null}
      </div>
    </footer>
  );
}
