"use client";

import { cva, type VariantProps } from "class-variance-authority";
/**
 * InputGroup — an input with addons, text and buttons inside its frame.
 * Parts: InputGroup (`size`), InputGroupAddon (`align`), InputGroupButton, InputGroupText, InputGroupInput, InputGroupTextarea.
 */
import type * as React from "react";
import { type FieldSize, fieldFrame, fieldHeight, fieldPart } from "@/registry/base/lib/field-styles";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Textarea } from "@/registry/base/ui/textarea";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

function InputGroup({
  className,
  size = "default",
  effect,
  ...props
}: React.ComponentProps<"div"> & {
  /** Height of a single-line group, on the scale shared by every control. */
  size?: FieldSize;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  return (
    <div
      data-slot="input-group"
      data-size={size}
      data-field=""
      role="group"
      {...effectProps(effect)}
      className={cn(
        "group/input-group relative flex w-full min-w-0 items-center",
        fieldFrame,
        fieldHeight[size],
        "has-[>textarea]:h-auto has-[>textarea]:rounded-[min(var(--field-radius),var(--card-radius),1.25rem)]",

        // Variants based on alignment.
        "has-[>[data-align=inline-start]]:[&>input]:pl-2",
        "has-[>[data-align=inline-end]]:[&>input]:pr-2",
        "has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:rounded-[min(var(--field-radius),var(--card-radius),1.25rem)] has-[>[data-align=block-start]]:flex-col has-[>[data-align=block-start]]:[&>input]:pb-3",
        "has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:rounded-[min(var(--field-radius),var(--card-radius),1.25rem)] has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-end]]:[&>input]:pt-3",

        effectClass(effect),
        className,
      )}
      {...props}
    />
  );
}

// A button keeps the same distance to the three sides of the frame it sits in, whatever the height.
const inputGroupAddonVariants = cva(
  "flex h-auto cursor-text items-center justify-center gap-2 py-1.5 text-sm text-muted-foreground select-none [&>svg:not([class*='size-'])]:size-4",
  {
    variants: {
      align: {
        "inline-start":
          "order-first pl-3 has-[>button]:pl-[5px] has-[>kbd]:pl-1.5 group-data-[size=lg]/input-group:has-[>button]:pl-[7px] group-data-[size=sm]/input-group:has-[>button]:pl-[3px]",
        "inline-end":
          "order-last pr-3 has-[>button]:pr-[5px] has-[>kbd]:pr-1.5 group-data-[size=lg]/input-group:has-[>button]:pr-[7px] group-data-[size=sm]/input-group:has-[>button]:pr-[3px]",
        "block-start":
          "order-first w-full justify-start px-3 pt-2.5 has-[>button]:pr-2 group-has-[>input]/input-group:pt-2.5 [.border-b]:pb-3",
        "block-end": "order-last w-full justify-start px-3 pt-0 pb-2 has-[>button]:pr-2 [.border-t]:pt-2",
      },
    },
    defaultVariants: {
      align: "inline-start",
    },
  },
);

function InputGroupAddon({
  className,
  align = "inline-start",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof inputGroupAddonVariants>) {
  return (
    <div
      role="group"
      data-slot="input-group-addon"
      data-align={align}
      className={cn(inputGroupAddonVariants({ align }), className)}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("button")) {
          return;
        }
        e.currentTarget.parentElement?.querySelector<HTMLElement>("input, textarea")?.focus();
      }}
      {...props}
    />
  );
}

const inputGroupButtonVariants = cva("flex items-center gap-2 text-sm shadow-none", {
  variants: {
    size: {
      xs: "h-6 gap-1 rounded-[min(var(--field-radius),max(3px,calc(var(--field-radius)-5px)))] px-2 has-[>svg]:px-2 [&>svg:not([class*='size-'])]:size-3.5",
      sm: "h-8 gap-1.5 rounded-[min(var(--field-radius),max(3px,calc(var(--field-radius)-5px)))] px-2.5 has-[>svg]:px-2.5",
      "icon-xs": "size-6 rounded-[min(var(--field-radius),max(3px,calc(var(--field-radius)-5px)))] p-0 has-[>svg]:p-0",
      "icon-sm": "size-8 p-0 has-[>svg]:p-0",
    },
  },
  defaultVariants: {
    size: "xs",
  },
});

function InputGroupButton({
  className,
  type = "button",
  variant = "ghost",
  size = "xs",
  ...props
}: Omit<React.ComponentProps<typeof Button>, "size"> & VariantProps<typeof inputGroupButtonVariants>) {
  return (
    <Button
      type={type}
      data-size={size}
      variant={variant}
      className={cn(inputGroupButtonVariants({ size }), className)}
      {...props}
    />
  );
}

function InputGroupText({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "flex items-center gap-2 text-sm text-muted-foreground [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

function InputGroupInput({ className, ...props }: React.ComponentProps<typeof Input>) {
  return (
    <Input
      data-slot="input-group-control"
      data-field={undefined}
      data-fx-aware={undefined}
      className={cn("h-full flex-1", fieldPart, className)}
      {...props}
    />
  );
}

function InputGroupTextarea({ className, ...props }: React.ComponentProps<typeof Textarea>) {
  return (
    <Textarea
      data-slot="input-group-control"
      data-field={undefined}
      data-fx-aware={undefined}
      className={cn("flex-1 resize-none py-3", fieldPart, className)}
      {...props}
    />
  );
}

export { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, InputGroupText, InputGroupTextarea };
