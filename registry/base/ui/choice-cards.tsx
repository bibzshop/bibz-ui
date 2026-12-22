"use client";

/**
 * ChoiceCards — rich Hairline-inspired animated selection cards for plans,
 * templates, onboarding steps, and form options. Supports single-select radio
 * and multi-select checkbox modes, icon/media slots, badges, trailing price or
 * meta, spring border highlights, animated checkmark indicators, arrow-key
 * navigation, and material surface effects (`effect`).
 *
 * Props: `type` (`"single"` | `"multiple"`), `value` / `defaultValue` /
 * `onValueChange`, `items` (`ChoiceCardItem[]`), `columns` (`1 | 2 | 3 | 4`),
 * `indicator` (`"check"` inline, or `"notch"`: a ball carved into a corner, the
 * card's outline wrapping around it), `indicatorPosition` (`"top-left"` |
 * `"top-right"`), `effect` (`ComponentEffect`), `disabled`, `name`.
 *
 * Parts: `ChoiceCards`, `ChoiceCard`, `useChoiceCards()`. Use `items` for quick
 * data-driven grids or compose `<ChoiceCard>` children directly.
 *
 *   <ChoiceCards value={plan} onValueChange={setPlan} columns={3} items={plans} />
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import {
  SelectNotchEdge,
  SelectNotchIndicator,
  type SelectNotchPosition,
  SelectNotchShadow,
  selectNotchMask,
} from "@/registry/base/lib/select-notch";
import { Check } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { type ComponentEffect, cn, effectClass, effectProps } from "@/registry/core/lib/utils";

export type ChoiceCardsColumns = 1 | 2 | 3 | 4;
export type ChoiceCardsIndicator = "check" | "notch";

const COLUMNS_CLASS: Record<ChoiceCardsColumns, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
};

export interface ChoiceCardItem {
  value: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Leading icon or media element. */
  icon?: React.ReactNode;
  /** Optional inline pill badge beside the title (e.g. `"Popular"`). */
  badge?: React.ReactNode;
  /** Optional trailing price or metadata readout (e.g. `"$29/mo"`). */
  meta?: React.ReactNode;
  disabled?: boolean;
}

interface ChoiceCardsCommon extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  /** Declarative list of cards; omit to compose `<ChoiceCard>` children directly. */
  items?: readonly ChoiceCardItem[];
  /** Responsive grid column count. Default `2`. */
  columns?: ChoiceCardsColumns;
  /** `"check"`: a box in the header row; `"notch"`: a ball carved into a corner. Default `"check"`. */
  indicator?: ChoiceCardsIndicator;
  /** The corner the notch carves. Default `"top-right"`. */
  indicatorPosition?: SelectNotchPosition;
  /** Material surface modifier applied to each card. */
  effect?: ComponentEffect;
  disabled?: boolean;
  /** Form field name; renders hidden input(s) for native form submission. */
  name?: string;
}

export interface ChoiceCardsSingleProps extends ChoiceCardsCommon {
  type?: "single";
  value?: string;
  defaultValue?: string;
  onValueChange?(value: string): void;
}

export interface ChoiceCardsMultipleProps extends ChoiceCardsCommon {
  type: "multiple";
  value?: string[];
  defaultValue?: string[];
  onValueChange?(value: string[]): void;
}

export type ChoiceCardsProps = ChoiceCardsSingleProps | ChoiceCardsMultipleProps;

interface ChoiceCardsContextValue {
  type: "single" | "multiple";
  isSelected(value: string): boolean;
  toggle(value: string): void;
  select(value: string): void;
  hasAnySelected: boolean;
  firstValue: string | undefined;
  disabled: boolean;
  effect?: ComponentEffect;
  indicator: ChoiceCardsIndicator;
  indicatorPosition: SelectNotchPosition;
  highlightLayoutId: string;
  moveFocus(currentEl: HTMLButtonElement, key: string): void;
}

const ChoiceCardsContext = React.createContext<ChoiceCardsContextValue | null>(null);

function useChoiceCards() {
  const ctx = React.useContext(ChoiceCardsContext);
  if (!ctx) throw new Error("ChoiceCard must be rendered inside <ChoiceCards>.");
  return ctx;
}

function ChoiceCards(props: ChoiceCardsProps) {
  const {
    type = "single",
    items,
    columns = 2,
    indicator = "check",
    indicatorPosition = "top-right",
    effect,
    disabled = false,
    name,
    className,
    children,
    value: _value,
    defaultValue: _defaultValue,
    onValueChange: _onValueChange,
    ...rest
  } = props;

  const isMultiple = type === "multiple";
  const singleProps = props as ChoiceCardsSingleProps;
  const multipleProps = props as ChoiceCardsMultipleProps;

  const [singleValue, setSingleValue] = useControllableState<string>({
    value: isMultiple ? undefined : singleProps.value,
    defaultValue: isMultiple ? "" : (singleProps.defaultValue ?? ""),
    onChange: isMultiple ? undefined : singleProps.onValueChange,
  });

  const [multiValue, setMultiValue] = useControllableState<string[]>({
    value: isMultiple ? multipleProps.value : undefined,
    defaultValue: isMultiple ? (multipleProps.defaultValue ?? []) : [],
    onChange: isMultiple ? multipleProps.onValueChange : undefined,
  });

  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const highlightLayoutId = React.useId();

  const isSelected = React.useCallback(
    (cardValue: string) => (isMultiple ? multiValue.includes(cardValue) : singleValue === cardValue),
    [isMultiple, multiValue, singleValue],
  );

  const select = React.useCallback(
    (cardValue: string) => {
      if (disabled) return;
      if (isMultiple) {
        setMultiValue(multiValue.includes(cardValue) ? multiValue : [...multiValue, cardValue]);
      } else {
        if (singleValue !== cardValue) setSingleValue(cardValue);
      }
    },
    [disabled, isMultiple, multiValue, setMultiValue, singleValue, setSingleValue],
  );

  const toggle = React.useCallback(
    (cardValue: string) => {
      if (disabled) return;
      if (isMultiple) {
        setMultiValue(
          multiValue.includes(cardValue) ? multiValue.filter((v) => v !== cardValue) : [...multiValue, cardValue],
        );
      } else {
        if (singleValue !== cardValue) setSingleValue(cardValue);
      }
    },
    [disabled, isMultiple, multiValue, setMultiValue, singleValue, setSingleValue],
  );

  const moveFocus = React.useCallback(
    (currentEl: HTMLButtonElement, key: string) => {
      const root = rootRef.current;
      if (!root) return;
      const cards = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-slot="choice-card"]:not(:disabled)'));
      if (cards.length === 0) return;
      const idx = cards.indexOf(currentEl);
      if (idx === -1) return;

      let nextIndex = idx;
      if (key === "ArrowRight" || key === "ArrowDown") {
        nextIndex = (idx + 1) % cards.length;
      } else if (key === "ArrowLeft" || key === "ArrowUp") {
        nextIndex = (idx - 1 + cards.length) % cards.length;
      } else if (key === "Home") {
        nextIndex = 0;
      } else if (key === "End") {
        nextIndex = cards.length - 1;
      } else {
        return;
      }

      const target = cards[nextIndex];
      if (!target) return;
      target.focus();
      const targetValue = target.getAttribute("data-value");
      if (!isMultiple && targetValue !== null) {
        select(targetValue);
      }
    },
    [isMultiple, select],
  );

  const firstValue = items?.find((item) => !item.disabled)?.value;
  const hasAnySelected = isMultiple ? multiValue.length > 0 : singleValue !== "";

  return (
    <ChoiceCardsContext.Provider
      value={{
        type,
        isSelected,
        toggle,
        select,
        hasAnySelected,
        firstValue,
        disabled,
        effect,
        indicator,
        indicatorPosition,
        highlightLayoutId,
        moveFocus,
      }}
    >
      <div
        ref={rootRef}
        role={isMultiple ? "group" : "radiogroup"}
        data-slot="choice-cards"
        data-type={type}
        className={cn(
          "grid w-full gap-3",
          // The notch draws its shadow on a layer wider than the card: kept off the page's sideways scroll.
          indicator === "notch" && "max-sm:-mx-3 max-sm:w-[calc(100%+1.5rem)] max-sm:overflow-x-clip max-sm:px-3",
          COLUMNS_CLASS[columns],
          className,
        )}
        {...rest}
      >
        {children ??
          items?.map((item) => (
            <ChoiceCard
              key={item.value}
              value={item.value}
              title={item.title}
              description={item.description}
              icon={item.icon}
              badge={item.badge}
              meta={item.meta}
              disabled={item.disabled}
            />
          ))}
        {name ? (
          isMultiple ? (
            multiValue.map((entry) => <input key={entry} type="hidden" name={name} disabled={disabled} value={entry} />)
          ) : (
            <input type="hidden" name={name} disabled={disabled} value={singleValue} />
          )
        ) : null}
      </div>
    </ChoiceCardsContext.Provider>
  );
}

export interface ChoiceCardProps extends Omit<React.ComponentProps<"button">, "title" | "value"> {
  value: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  meta?: React.ReactNode;
  /** Override the group's material surface effect for this card. */
  effect?: ComponentEffect;
}

function ChoiceCard({
  value,
  title,
  description,
  icon,
  badge,
  meta,
  effect: effectProp,
  disabled: disabledProp = false,
  className,
  children,
  onClick,
  onKeyDown,
  ...rest
}: ChoiceCardProps) {
  const ctx = useChoiceCards();
  const m = useMotionPreset();
  const selected = ctx.isSelected(value);
  const disabled = ctx.disabled || disabledProp;
  const effect = effectProp ?? ctx.effect;
  const isRadio = ctx.type === "single";
  const notch = ctx.indicator === "notch";
  const position = ctx.indicatorPosition;

  const tabIndex = disabled
    ? -1
    : isRadio
      ? selected || (!ctx.hasAnySelected && (ctx.firstValue === undefined || ctx.firstValue === value))
        ? 0
        : -1
      : 0;

  const cardClassName = notch
    ? cn(
        "group/choice relative flex w-full text-start text-card-foreground outline-none transition-[scale] duration-fast ease-standard active:scale-[0.99] motion-reduced:active:scale-100",
        disabled && "pointer-events-none cursor-not-allowed opacity-50",
        className,
      )
    : cn(
        "group/choice relative flex w-full flex-col justify-between gap-3 rounded-(--card-radius) border border-border bg-card surface-card p-4 text-start text-card-foreground shadow-(--card-shadow) outline-none transition-[border-color,background-color,box-shadow,scale] duration-fast ease-standard",
        "hover:border-primary/40 hover:bg-accent/35 active:scale-[0.99] motion-reduced:active:scale-100",
        "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
        selected && "border-primary/40 bg-linear-to-b from-primary/[0.04] to-primary/[0.04]",
        disabled && "pointer-events-none cursor-not-allowed opacity-50",
        effectClass(effect),
        className,
      );

  const sharedCardProps = {
    type: "button" as const,
    tabIndex,
    disabled,
    "data-slot": "choice-card",
    "data-value": value,
    "data-state": selected ? "checked" : "unchecked",
    "data-disabled": disabled ? "true" : undefined,
    "data-indicator": ctx.indicator,
    ...(notch ? {} : effectProps(effect)),
    onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
      onClick?.(event);
      if (!event.defaultPrevented && !disabled) {
        ctx.toggle(value);
      }
    },
    onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented || disabled) return;
      if (["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"].includes(event.key)) {
        event.preventDefault();
        ctx.moveFocus(event.currentTarget, event.key);
      }
    },
    className: cardClassName,
    ...rest,
  };

  const indicator = notch ? null : <ChoiceCardIndicator selected={selected} isRadio={isRadio} />;
  /* The first row keeps clear of the notch. */
  const clearance = notch ? (position === "top-left" ? "ps-5" : "pe-5") : undefined;

  const body = children ? (
    <div className="relative z-10 flex w-full flex-col gap-2">
      <div className={cn("flex items-start justify-between gap-2", clearance)}>
        <div className="min-w-0 flex-1">{children}</div>
        {indicator}
      </div>
    </div>
  ) : (
    <div className="relative z-10 flex w-full flex-col gap-3">
      {/* Header row: Icon slot + Meta/Checkmark indicator */}
      <div className={cn("flex items-start justify-between gap-2", clearance)}>
        {icon ? (
          <div
            data-slot="choice-card-icon"
            className={cn(
              "inline-flex size-9 shrink-0 items-center justify-center rounded-(--field-radius) border transition-colors [&_svg]:size-4",
              selected
                ? "border-primary/35 bg-primary/12 text-primary"
                : "border-border/70 bg-muted/50 text-muted-foreground group-hover/choice:text-foreground",
            )}
          >
            {icon}
          </div>
        ) : (
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {title ? <span className="text-sm font-semibold leading-snug text-foreground">{title}</span> : null}
            {badge ? (
              <span className="inline-flex items-center rounded-(--badge-radius) border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-2xs font-medium leading-none whitespace-nowrap text-primary">
                {badge}
              </span>
            ) : null}
          </div>
        )}

        <div className="ms-auto flex shrink-0 items-center gap-2">
          {meta ? (
            <span data-slot="choice-card-meta" className="text-xs font-semibold text-foreground tabular-nums">
              {meta}
            </span>
          ) : null}
          {indicator}
        </div>
      </div>

      {/* Body: Title (when icon was rendered above) + Description */}
      <div className="flex flex-col gap-1">
        {icon && title ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-semibold leading-snug text-foreground">{title}</span>
            {badge ? (
              <span className="inline-flex items-center rounded-(--badge-radius) border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-2xs font-medium leading-none whitespace-nowrap text-primary">
                {badge}
              </span>
            ) : null}
          </div>
        ) : null}
        {description ? <p className="text-xs leading-relaxed text-muted-foreground">{description}</p> : null}
      </div>
    </div>
  );

  const innerContent = notch ? (
    <>
      <SelectNotchShadow position={position} className="rounded-(--card-radius) shadow-(--card-shadow)" />
      <div
        data-slot="choice-card-surface"
        {...effectProps(effect)}
        style={selectNotchMask(position)}
        className={cn(
          "relative flex w-full flex-col justify-between gap-3 rounded-(--card-radius) border-border bg-card p-4 shadow-(--card-shadow) transition-[border-color,background-color]",
          "group-hover/choice:border-primary/40 group-hover/choice:bg-accent/35 group-focus-visible/choice:border-ring",
          selected && "border-primary/40 bg-[color-mix(in_oklab,var(--primary)_3%,var(--card))]",
          effectClass(effect),
        )}
      >
        {body}
        <SelectNotchEdge position={position} className="group-focus-visible/choice:[--notch-w:2px]" />
        <AnimatePresence initial={false}>
          {selected ? (
            <motion.span
              key="highlight"
              aria-hidden
              data-slot="choice-card-highlight"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={m.transition.fast}
              className="pointer-events-none absolute inset-0 z-30 rounded-[inherit]"
            >
              <SelectNotchEdge position={position} className="border-primary [--notch-w:2px]" />
            </motion.span>
          ) : null}
        </AnimatePresence>
      </div>
      <SelectNotchIndicator
        position={position}
        selected={selected}
        className="group-hover/choice:border-primary/60 group-focus-visible/choice:ring-2 group-focus-visible/choice:ring-ring/50"
      />
    </>
  ) : (
    <>
      {/* Animated spring border highlight */}
      {isRadio ? (
        selected ? (
          <motion.span
            layoutId={`${ctx.highlightLayoutId}-ring`}
            transition={m.spring.snappy}
            aria-hidden
            data-slot="choice-card-highlight"
            className="pointer-events-none absolute -inset-px rounded-[inherit] border-2 border-primary"
          />
        ) : null
      ) : (
        <AnimatePresence initial={false}>
          {selected ? (
            <motion.span
              key="multi-ring"
              initial={{ opacity: 0, scale: m.scaleEnter }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: m.scaleEnter }}
              transition={m.spring.snappy}
              aria-hidden
              data-slot="choice-card-highlight"
              className="pointer-events-none absolute -inset-px rounded-[inherit] border-2 border-primary"
            />
          ) : null}
        </AnimatePresence>
      )}
      {body}
    </>
  );

  if (isRadio) {
    return (
      <button role="radio" aria-checked={selected} {...sharedCardProps}>
        {innerContent}
      </button>
    );
  }

  return (
    <button role="checkbox" aria-checked={selected} {...sharedCardProps}>
      {innerContent}
    </button>
  );
}

function ChoiceCardIndicator({ selected, isRadio }: { selected: boolean; isRadio: boolean }) {
  const m = useMotionPreset();
  return (
    <span
      aria-hidden
      data-slot="choice-card-indicator"
      className={cn(
        "inline-flex size-5 shrink-0 items-center justify-center border transition-colors",
        isRadio ? "rounded-full" : "rounded-md",
        selected
          ? "border-primary bg-primary text-primary-foreground shadow-xs"
          : "border-input bg-background/80 text-transparent group-hover/choice:border-primary/45",
      )}
    >
      <AnimatePresence initial={false}>
        {selected ? (
          <motion.span
            key="check"
            initial={{ opacity: 0, scale: m.reduced ? 1 : 0.4, rotate: m.reduced ? 0 : -15 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: m.reduced ? 1 : 0.4 }}
            transition={m.spring.snappy}
            className="inline-flex items-center justify-center"
          >
            <Check className="size-3" strokeWidth={2.75} aria-hidden />
          </motion.span>
        ) : null}
      </AnimatePresence>
    </span>
  );
}

export { ChoiceCard, ChoiceCards, useChoiceCards };
