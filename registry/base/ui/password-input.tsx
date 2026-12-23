"use client";

/**
 * PasswordInput — a password field with a show/hide toggle, plus two optional
 * parts that read the same value: a strength meter and a requirement checklist.
 *
 * PasswordInput props: the native input's, plus `visible` / `defaultVisible` /
 * `onVisibleChange`, `size`, `showLabel` / `hideLabel` (the toggle's names).
 * PasswordStrength: `value`, `score` (0–4; default `passwordScore(value)`),
 * `labels` (five words, "Too short" → "Strong"), `minLength` (default 8).
 * PasswordRequirements: `value`, `requirements` (`{ label, test(value) }[]`,
 * default `passwordRequirements()`).
 *
 *   <PasswordInput value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
 *   <PasswordStrength value={pw} />
 *   <PasswordRequirements value={pw} />
 */
import type * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import type { FieldSize } from "@/registry/base/lib/field-styles";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/registry/base/ui/input-group";
import { Check, Circle, Eye, EyeOff } from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";

export interface PasswordInputProps extends Omit<React.ComponentProps<"input">, "type" | "size"> {
  /** Height, on the scale shared by every control: 32, 36 or 40 px. */
  size?: FieldSize;
  visible?: boolean;
  defaultVisible?: boolean;
  onVisibleChange?(visible: boolean): void;
  showLabel?: string;
  hideLabel?: string;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function PasswordInput({
  visible: visibleProp,
  defaultVisible = false,
  onVisibleChange,
  showLabel = "Show password",
  hideLabel = "Hide password",
  size,
  effect,
  className,
  disabled,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useControllableState({
    value: visibleProp,
    defaultValue: defaultVisible,
    onChange: onVisibleChange,
  });
  return (
    <InputGroup
      data-slot="password-input"
      data-disabled={disabled || undefined}
      size={size}
      effect={effect}
      className={className}
    >
      <InputGroupInput
        type={visible ? "text" : "password"}
        autoComplete="current-password"
        spellCheck={false}
        autoCapitalize="none"
        disabled={disabled}
        {...props}
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size="icon-xs"
          aria-label={visible ? hideLabel : showLabel}
          disabled={disabled}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}

/**
 * A transparent 0–4 heuristic (from Myne): below `minLength` is 0, then length
 * does most of the work and character variety tops it up. UX feedback, not a
 * policy: the server stays the judge.
 */
function passwordScore(value: string, minLength = 8): number {
  if (value.length < minLength) return 0;
  let score = 1;
  if (value.length >= minLength + 4) score += 1;
  if (value.length >= minLength + 8) score += 1;
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^\w\s]/].filter((re) => re.test(value)).length;
  if (classes >= 3) score += 1;
  return Math.min(4, score);
}

const STRENGTH_LABELS = ["Too short", "Weak", "Fair", "Good", "Strong"] as const;
const STRENGTH_TONES = ["bg-destructive", "bg-destructive", "bg-warning", "bg-success", "bg-success"] as const;

function PasswordStrength({
  value,
  score: scoreProp,
  minLength = 8,
  labels = STRENGTH_LABELS,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  value: string;
  score?: number;
  minLength?: number;
  labels?: readonly [string, string, string, string, string];
}) {
  const score = Math.max(0, Math.min(4, scoreProp ?? passwordScore(value, minLength)));
  const label = labels[score] ?? "";
  return (
    <div
      data-slot="password-strength"
      data-score={value ? score : undefined}
      className={cn("flex items-center gap-3", className)}
      {...props}
    >
      <div
        role="meter"
        aria-label="Password strength"
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={value ? score : 0}
        aria-valuetext={value ? label : undefined}
        className="flex flex-1 gap-1"
      >
        {[1, 2, 3, 4].map((step) => (
          <span
            key={step}
            data-slot="password-strength-segment"
            aria-hidden
            className="h-[max(3px,calc(var(--progress-size)*0.625))] flex-1 overflow-hidden rounded-(--progress-radius) bg-[color-mix(in_oklab,var(--text)_12%,transparent)]"
          >
            <span
              className={cn(
                "block size-full origin-left transition-[scale,background-color] duration-base ease-standard motion-reduced:transition-none rtl:origin-right",
                STRENGTH_TONES[score],
                !(value && step <= Math.max(score, 1)) && "scale-x-0",
              )}
              // The bar fills from the start, one segment after the other.
              style={{ transitionDelay: `${(step - 1) * 40}ms` }}
            />
          </span>
        ))}
      </div>
      <span
        data-slot="password-strength-label"
        aria-live="polite"
        className="w-16 shrink-0 text-end text-xs font-medium text-muted-foreground"
      >
        {value ? label : ""}
      </span>
    </div>
  );
}

export interface PasswordRequirement {
  label: string;
  test(value: string): boolean;
}

/** The usual checklist; `minLength` defaults to 8. */
function passwordRequirements(minLength = 8): PasswordRequirement[] {
  return [
    { label: `At least ${minLength} characters`, test: (v) => v.length >= minLength },
    { label: "A lowercase and an uppercase letter", test: (v) => /[a-z]/.test(v) && /[A-Z]/.test(v) },
    { label: "A number", test: (v) => /\d/.test(v) },
    { label: "A symbol", test: (v) => /[^\w\s]/.test(v) },
  ];
}

function PasswordRequirements({
  value,
  requirements = passwordRequirements(),
  className,
  ...props
}: React.ComponentProps<"ul"> & { value: string; requirements?: readonly PasswordRequirement[] }) {
  return (
    <ul
      data-slot="password-requirements"
      aria-label="Password requirements"
      className={cn("grid gap-1.5 text-xs", className)}
      {...props}
    >
      {requirements.map((requirement) => {
        const met = requirement.test(value);
        return (
          <li
            key={requirement.label}
            data-slot="password-requirement"
            data-met={met}
            className={cn(
              "flex items-center gap-1.5",
              "transition-colors duration-fast",
              met ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {met ? (
              <Check className="size-3.5 shrink-0 animate-enter text-success" strokeWidth={2.5} aria-hidden />
            ) : (
              <Circle className="size-3.5 shrink-0 scale-75 opacity-60" aria-hidden />
            )}
            <span>{requirement.label}</span>
            <span className="sr-only">{met ? "(met)" : "(not met)"}</span>
          </li>
        );
      })}
    </ul>
  );
}

export { PasswordInput, PasswordRequirements, PasswordStrength, passwordRequirements, passwordScore };
