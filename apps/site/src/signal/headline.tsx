/**
 * The kinetic headline: its letters are not drawn by the browser but cut out
 * of the field, assembling from scattered cells. Until the field is painting
 * (and for good where WebGL is missing) the same letters show as dotted type.
 */
import { type CSSProperties, useRef } from "react";
import { cn } from "@/registry/core/lib/utils";
import { useMedia } from "../hooks";
import { useFieldHeadline, useFieldReady } from "./field";

const DOTTED: CSSProperties = {
  backgroundImage: "radial-gradient(circle at center, var(--primary) 0 36%, transparent 41%)",
  backgroundSize: "0.055em 0.055em",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
};

export function KineticHeadline({
  id,
  wide,
  narrow,
  className,
}: {
  id?: string;
  /** The lines on a wide screen, and on a phone. */
  wide: readonly string[];
  narrow: readonly string[];
  className?: string;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const small = useMedia("(max-width: 639px)");
  const lines = small ? narrow : wide;
  const ready = useFieldReady();
  useFieldHeadline(ref, lines);
  return (
    <h1
      id={id}
      ref={ref}
      aria-label={wide.join(" ")}
      className={cn(
        "flex flex-col justify-center font-extrabold leading-[0.82] tracking-tight type-display",
        className,
      )}
      style={{
        fontSize: small ? "min(36vw, 14svh)" : "min(19.5vw, 30svh)",
        ...(ready ? { color: "transparent" } : DOTTED),
      }}
    >
      {lines.map((line) => (
        <span key={line} className="whitespace-nowrap">
          {line}
        </span>
      ))}
    </h1>
  );
}
