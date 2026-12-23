"use client";

import { cva, type VariantProps } from "class-variance-authority";
/**
 * Field — a form field layout: label, control, description and errors.
 * Parts: FieldSet, FieldLegend, FieldGroup, Field (`orientation`), FieldContent, FieldLabel, FieldTitle, FieldDescription, FieldSeparator, FieldError.
 */
import { useMemo } from "react";
import { Label } from "@/registry/base/ui/label";
import { Separator } from "@/registry/base/ui/separator";
import { CircleAlert } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

function FieldSet({ className, ...props }: React.ComponentProps<"fieldset">) {
  return (
    <fieldset
      data-slot="field-set"
      className={cn(
        "flex flex-col gap-6",
        "has-[>[data-slot=checkbox-group]]:gap-3 has-[>[data-slot=radio-group]]:gap-3",
        className,
      )}
      {...props}
    />
  );
}

function FieldLegend({
  className,
  variant = "legend",
  ...props
}: React.ComponentProps<"legend"> & { variant?: "legend" | "label" }) {
  return (
    <legend
      data-slot="field-legend"
      data-variant={variant}
      className={cn(
        "mb-3 data-[variant=label]:text-sm data-[variant=label]:font-medium data-[variant=legend]:text-base",
        variant === "legend" && "type-display",
        className,
      )}
      {...props}
    />
  );
}

function FieldGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-group"
      className={cn(
        "group/field-group @container/field-group flex w-full flex-col gap-6 data-[slot=checkbox-group]:gap-3 [&>[data-slot=field-group]]:gap-4",
        className,
      )}
      {...props}
    />
  );
}

/** Invalid, the control and its message say it in red; the name stays a name. */
const fieldVariants = cva("group/field flex w-full gap-2", {
  variants: {
    orientation: {
      vertical: ["flex-col [&>*:where(:not([popover]))]:w-full [&>.sr-only]:w-auto"],
      horizontal: [
        // The control sits on the first line of its text, whatever its size in the style.
        "flex-row items-center gap-3",
        "[&>[data-slot=field-label]]:flex-auto",
        "has-[>[data-slot=field-content]]:items-start has-[>[role=checkbox],>[role=radio]]:items-start [&>[role=checkbox]]:my-[calc((1.25rem-var(--check-size))/2)] [&>[role=radio]]:my-[calc((1.25rem-var(--check-size))/2)] [&>[role=switch]]:my-[calc((1.25rem-var(--switch-h))/2)]",
      ],
      responsive: [
        "flex-col @md/field-group:flex-row @md/field-group:items-center @md/field-group:gap-3 [&>*:where(:not([popover]))]:w-full @md/field-group:[&>*:where(:not([popover]))]:w-auto [&>.sr-only]:w-auto",
        "@md/field-group:[&>[data-slot=field-label]]:flex-auto",
        "@md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:has-[>[role=checkbox],>[role=radio]]:items-start @md/field-group:[&>[role=checkbox]]:my-[calc((1.25rem-var(--check-size))/2)] @md/field-group:[&>[role=radio]]:my-[calc((1.25rem-var(--check-size))/2)] @md/field-group:[&>[role=switch]]:my-[calc((1.25rem-var(--switch-h))/2)]",
      ],
    },
  },
  defaultVariants: {
    orientation: "vertical",
  },
});

function Field({
  className,
  orientation = "vertical",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof fieldVariants>) {
  return (
    <div
      role="group"
      data-slot="field"
      data-orientation={orientation}
      className={cn(fieldVariants({ orientation }), className)}
      {...props}
    />
  );
}

function FieldContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-content"
      className={cn("group/field-content flex min-w-0 flex-1 flex-col gap-0.5 leading-5", className)}
      {...props}
    />
  );
}

function FieldLabel({ className, ...props }: React.ComponentProps<typeof Label>) {
  return (
    <Label
      data-slot="field-label"
      className={cn(
        "group/field-label peer/field-label flex w-fit gap-2 leading-5 group-data-[disabled=true]/field:opacity-50",
        "has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col has-[>[data-slot=field]]:cursor-pointer has-[>[data-slot=field]]:rounded-[min(var(--field-radius),var(--card-radius),1.25rem)] has-[>[data-slot=field]]:border has-[>[data-slot=field]]:border-input has-[>[data-slot=field]]:bg-field has-[>[data-slot=field]]:transition-[background-color,border-color] has-[>[data-slot=field]]:duration-fast has-[>[data-slot=field]]:hover:border-line-strong [&>*]:data-[slot=field]:p-3.5",
        "has-[>[data-slot=field]]:has-data-[state=checked]:border-primary has-[>[data-slot=field]]:has-data-[state=checked]:bg-[color-mix(in_oklab,var(--field-fill),var(--primary)_7%)]",
        className,
      )}
      {...props}
    />
  );
}

function FieldTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-label"
      className={cn(
        "flex w-fit items-center gap-2 text-sm leading-5 font-medium group-data-[disabled=true]/field:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

function FieldDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="field-description"
      className={cn(
        "text-[0.8125rem] leading-5 font-normal text-pretty text-muted-foreground",
        "[[data-variant=legend]+&]:-mt-1.5",
        "[&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
        className,
      )}
      {...props}
    />
  );
}

function FieldSeparator({
  children,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  children?: React.ReactNode;
}) {
  return (
    <div
      data-slot="field-separator"
      data-content={!!children}
      className={cn("-my-2 flex h-5 items-center gap-3 text-xs text-muted-foreground", className)}
      {...props}
    >
      <Separator className="flex-1" />
      {children && (
        <>
          <span data-slot="field-separator-content">{children}</span>
          <Separator className="flex-1" />
        </>
      )}
    </div>
  );
}

function FieldError({
  className,
  children,
  errors,
  ...props
}: React.ComponentProps<"div"> & {
  errors?: Array<{ message?: string } | undefined>;
}) {
  const content = useMemo(() => {
    if (children) {
      return children;
    }

    if (!errors?.length) {
      return null;
    }

    const uniqueErrors = [...new Map(errors.map((error) => [error?.message, error])).values()];

    if (uniqueErrors?.length === 1) {
      return uniqueErrors[0]?.message;
    }

    return (
      <ul className="ml-4 flex list-disc flex-col gap-1">
        {uniqueErrors.map((error, index) => error?.message && <li key={index}>{error.message}</li>)}
      </ul>
    );
  }, [children, errors]);

  if (!content) {
    return null;
  }

  return (
    <div
      role="alert"
      data-slot="field-error"
      className={cn(
        "flex animate-enter items-start gap-1.5 text-[0.8125rem] leading-5 font-normal text-destructive",
        className,
      )}
      {...props}
    >
      <CircleAlert aria-hidden className="mt-[3px] size-3.5 shrink-0" />
      <div className="min-w-0">{content}</div>
    </div>
  );
}

export {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
};
