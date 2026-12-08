"use client";
/**
 * AnimatedIcon — a status icon that draws itself as the state changes: a
 * spinner while loading, then a ring closing into a check (success) or a
 * cross with a small shake (error). For a submit button, a toast, a step.
 *
 * Props: `state` ("idle" | "loading" | "success" | "error"), `label` (what
 * assistive tech reads; defaults to the state), `className` (size, colour:
 * success and error take the status colours unless you set one).
 */
import * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { useAnime } from "@/registry/motion/lib/anime";

export type AnimatedIconState = "idle" | "loading" | "success" | "error";

export interface AnimatedIconProps extends Omit<React.SVGProps<SVGSVGElement>, "ref"> {
  state?: AnimatedIconState;
  label?: string;
}

const LABELS: Record<AnimatedIconState, string> = {
  idle: "Idle",
  loading: "Loading",
  success: "Done",
  error: "Failed",
};

export function AnimatedIcon({ state = "idle", label, className, ...props }: AnimatedIconProps) {
  const ref = useAnime<SVGSVGElement>(
    (ctx) => {
      const { roles } = ctx;
      const q = <E extends Element>(s: string) => [...ctx.root.querySelectorAll<E>(s)];
      if (state === "loading") {
        ctx.animate(
          q("[data-spin]"),
          { rotate: [0, 360], duration: roles.duration.slower * 2.2, ease: "linear", loop: true },
          { reduced: "skip", whileVisible: true },
        );
        ctx.animate(
          q("[data-arc]"),
          {
            strokeDashoffset: [0, -0.7],
            strokeDasharray: ["0.12 1", "0.45 1"],
            duration: roles.duration.slower * 2,
            ease: "inOut(2)",
            loop: true,
            alternate: true,
          },
          { reduced: "skip", whileVisible: true },
        );
        return;
      }
      if (state !== "success" && state !== "error") return;
      const d = roles.duration.slower;
      const tl = ctx.timeline();
      tl.add(q("[data-ring]"), { strokeDashoffset: [1, 0], duration: d * 1.4, ease: roles.ease.emphasized })
        .add(
          q("[data-mark]"),
          { strokeDashoffset: [1, 0], duration: d, ease: roles.ease.enter, delay: ctx.stagger(d * 0.3) },
          `-=${d * 0.5}`,
        )
        .add(
          ctx.root,
          state === "success"
            ? { scale: [1, 1.12, 1], duration: d * 1.4, ease: roles.ease.standard }
            : { translateX: [0, -3, 3, -2, 2, 0], duration: d * 1.6, ease: "linear" },
          `-=${d * 0.6}`,
        );
    },
    [state],
  );

  const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" } as const;
  const drawn = { pathLength: 1, strokeDasharray: "1 1" };

  return (
    <svg
      ref={ref}
      data-slot="animated-icon"
      data-state={state}
      viewBox="0 0 24 24"
      role="img"
      aria-label={label ?? LABELS[state]}
      className={cn(
        "size-6 shrink-0",
        state === "success" && "text-success",
        state === "error" && "text-destructive",
        className,
      )}
      {...props}
    >
      <React.Fragment key={state}>
        {state === "idle" ? <circle cx="12" cy="12" r="9.5" {...stroke} opacity={0.3} /> : null}
        {state === "loading" ? (
          <g data-spin style={{ transformOrigin: "12px 12px" }}>
            <circle cx="12" cy="12" r="9.5" {...stroke} opacity={0.2} />
            <circle
              data-arc
              cx="12"
              cy="12"
              r="9.5"
              {...stroke}
              pathLength={1}
              strokeDasharray="0.3 1"
              transform="rotate(-90 12 12)"
            />
          </g>
        ) : null}
        {state === "success" || state === "error" ? (
          <>
            <circle data-ring cx="12" cy="12" r="9.5" {...stroke} {...drawn} transform="rotate(-90 12 12)" />
            {state === "success" ? (
              <path data-mark d="M7.5 12.5l3 3 6-6.5" {...stroke} strokeLinejoin="round" {...drawn} />
            ) : (
              <>
                <path data-mark d="M8.5 8.5l7 7" {...stroke} {...drawn} />
                <path data-mark d="M15.5 8.5l-7 7" {...stroke} {...drawn} />
              </>
            )}
          </>
        ) : null}
      </React.Fragment>
    </svg>
  );
}
