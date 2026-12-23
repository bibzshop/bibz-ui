/**
 * Auth scene — the visual side of a split sign-in: a landscape framed by the style's own corner and
 * drawn in the page's render (dots, dither, engraving…), with one useful note laid on it.
 *
 *   <AuthLogin layout="split" aside={<AuthScene scene="cabin">“The answer is one search away.”</AuthScene>} />
 *   <AuthScene src="/office.jpg" alt="Our office in Oslo">…</AuthScene>
 *
 * Props: `scene` (`valley` `cabin` `balloon` `lighthouse` `trail`), or `src` and `alt` for your own
 * photo, `tone` (`ink` by default, `color` keeps the photo's colours in the marks), `title`, and
 * children, the note. Without either, the picture stands alone.
 */
import type * as React from "react";

import { Card } from "@/registry/base/ui/card";
import { Picture, type PictureProps } from "@/registry/base/ui/picture";
import { SCENES, type SceneId } from "@/registry/blocks/lib/scenes";
import { cn } from "@/registry/core/lib/utils";

/** For the `AuthShell` around it: the frame is the separation (a rule beside it would be a second one), the small print starts where the form does. */
export const AUTH_SCENE_SHELL =
  "bg-transparent [&_[data-slot=auth-footer]]:justify-start";

export interface AuthSceneProps extends Omit<React.ComponentProps<"aside">, "title"> {
  scene?: SceneId;
  /** Your own photo instead of a scene. */
  src?: string;
  alt?: string;
  tone?: PictureProps["tone"];
  title?: React.ReactNode;
}

export function AuthScene({
  scene = "cabin",
  src,
  alt = "",
  tone,
  title,
  className,
  children,
  ...props
}: AuthSceneProps) {
  return (
    <aside
      data-slot="auth-scene"
      data-render-role="hero"
      className={cn("relative flex h-full min-h-full flex-col justify-end p-3", className)}
      {...props}
    >
      <div className="absolute inset-3">
        <Picture
          src={src ?? SCENES[scene]}
          alt={alt}
          tone={tone}
          loading="eager"
          className="size-full"
          imageClassName="h-full dark:brightness-[.82]"
        />
      </div>
      {title || children ? (
        <Card
          variant="elevated"
          padding="none"
          className="relative m-3 max-w-sm animate-enter gap-1.5 p-5 @6xl/auth:m-5"
          style={{ animationDelay: "160ms" }}
        >
          {title ? <h2 className="type-display text-lg leading-snug font-heading text-balance">{title}</h2> : null}
          {children ? (
            <div className="text-sm leading-relaxed text-pretty text-muted-foreground [&_strong]:font-medium [&_strong]:text-foreground">
              {children}
            </div>
          ) : null}
        </Card>
      ) : null}
    </aside>
  );
}
